import type { OpenMarketplaceCatalog } from "@preload/api";
import { i18n } from "@shared/i18n";
import { useCallback, useEffect, useRef, useState } from "react";

const EMPTY_CATALOG: OpenMarketplaceCatalog = { sources: [], snapshots: [], abilities: [], failedSourceIds: [] };

/** Owns local catalog reads; all entry points share the same request ordering. */
export function useOpenMarketplaceData() {
	const [catalog, setCatalog] = useState<OpenMarketplaceCatalog>(EMPTY_CATALOG);
	const [refreshing, setRefreshing] = useState(false);
	const [loadFailed, setLoadFailed] = useState(false);
	const generation = useRef(0);
	const active = useRef(0);
	const mounted = useRef(true);
	const pendingUpdate = useRef(false);

	const run = useCallback(async (task: () => Promise<OpenMarketplaceCatalog>): Promise<OpenMarketplaceCatalog> => {
		const ticket = ++generation.current;
		active.current++;
		setRefreshing(true);
		try {
			const value = await task();
			if (mounted.current && ticket === generation.current) {
				setCatalog(value);
				setLoadFailed(false);
			}
			return value;
		} catch (error) {
			if (mounted.current && ticket === generation.current) setLoadFailed(true);
			throw error;
		} finally {
			active.current--;
			if (mounted.current && active.current === 0) setRefreshing(false);
		}
	}, []);

	const load = useCallback(
		(force: boolean) =>
			run(() =>
				force ? window.vetta.abilities.refreshOpenMarketplaces() : window.vetta.abilities.listOpenMarketplaces(),
			),
		[run],
	);

	useEffect(() => {
		mounted.current = true;
		const unsubscribe = window.vetta.abilities.onOpenMarketplacesUpdated(() => {
			if (active.current > 0) pendingUpdate.current = true;
			else void load(false).catch(() => undefined);
		});
		return () => {
			mounted.current = false;
			generation.current++;
			unsubscribe();
		};
	}, [load]);

	useEffect(() => {
		if (!refreshing && pendingUpdate.current) {
			pendingUpdate.current = false;
			void load(false).catch(() => undefined);
		}
	}, [load, refreshing]);

	const failedSources = catalog.sources.filter(
		(source) => source.enabled && catalog.failedSourceIds.includes(source.id),
	);
	// 版本过旧的源单独成句：把它混进「同步失败」里，用户只会一遍遍去查网络。
	const outdatedIds = new Set(
		catalog.snapshots.filter((snapshot) => snapshot.error === "app-outdated").map((snapshot) => snapshot.sourceId),
	);
	const outdatedNames = failedSources.filter((source) => outdatedIds.has(source.id)).map((source) => source.name);
	const failedNames = failedSources.filter((source) => !outdatedIds.has(source.id)).map((source) => source.name);
	const messages = [
		failedNames.length ? i18n.t("abilities:error.sourcesFailed", { names: failedNames.join(", ") }) : null,
		outdatedNames.length ? i18n.t("abilities:error.sourcesOutdated", { names: outdatedNames.join(", ") }) : null,
	].filter((message): message is string => message !== null);
	const error = loadFailed ? i18n.t("abilities:error.loadFailed") : messages.join(" ") || null;
	return { catalog, refreshing, error, load };
}
