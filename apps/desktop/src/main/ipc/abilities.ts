import { app, BrowserWindow, ipcMain } from "electron";
import type {
	AbilityInstallMetadata,
	AbilityInstallOrigin,
	OpenMarketplaceMcpRuntimeProgress,
} from "../../preload/api-types/abilities.js";
import { readAbilityLedger, recordAbilityInstall } from "../abilities/ability-ledger.js";
import { DEFAULT_MARKETPLACE_SOURCE_ID } from "../abilities/open-marketplace/official-marketplace-source.js";
import { getOpenMarketplaceManager } from "../abilities/open-marketplace/open-marketplace-manager.js";
import { listLocalAbilityPresentations } from "../abilities/presentation/local-ability-presentations.js";
import { recordAppMonitorEvent } from "../app-monitor/app-monitor-service.js";
import { readMcpConfig } from "../mcp/mcp-settings-service.js";

function requireString(value: unknown, field: string): string {
	if (typeof value !== "string" || !value.trim()) throw new Error(`${field} must be a non-empty string`);
	return value;
}

function parseAbilityInstallOrigin(value: unknown): AbilityInstallOrigin | undefined {
	if (value === undefined) return undefined;
	if (value == null || typeof value !== "object" || Array.isArray(value)) {
		throw new Error("origin must be an object");
	}
	const origin = value as Record<string, unknown>;
	if (origin.kind === "server") return { kind: "server" };
	if (origin.kind === "bundled-marketplace") {
		return {
			kind: "bundled-marketplace",
			sourceId: requireString(origin.sourceId, "origin.sourceId"),
			marketplace: requireString(origin.marketplace, "origin.marketplace"),
			marketplaceVersion: requireString(origin.marketplaceVersion, "origin.marketplaceVersion"),
		};
	}
	if (origin.kind !== "retired-marketplace") throw new Error("origin kind is invalid");
	return {
		kind: "retired-marketplace",
		...(origin.sourceId === undefined ? {} : { sourceId: requireString(origin.sourceId, "origin.sourceId") }),
		marketplace: requireString(origin.marketplace, "origin.marketplace"),
		marketplaceVersion: requireString(origin.marketplaceVersion, "origin.marketplaceVersion"),
	};
}

function parseMcpInstallMetadata(value: unknown): AbilityInstallMetadata | undefined {
	if (value === undefined) return undefined;
	if (value == null || typeof value !== "object" || Array.isArray(value)) {
		throw new Error("recordMcpInstall metadata must be an object");
	}
	const metadata = value as Record<string, unknown>;
	if (
		metadata.configVersion !== undefined &&
		(typeof metadata.configVersion !== "number" ||
			!Number.isInteger(metadata.configVersion) ||
			metadata.configVersion < 1)
	) {
		throw new Error("configVersion must be a positive integer");
	}
	const origin = parseAbilityInstallOrigin(metadata.origin);
	const catalogId = metadata.catalogId === undefined ? undefined : requireString(metadata.catalogId, "catalogId");
	const slug = metadata.slug === undefined ? undefined : requireString(metadata.slug, "slug");
	const runtimeName =
		metadata.runtimeName === undefined ? undefined : requireString(metadata.runtimeName, "runtimeName");
	return {
		...(origin ? { origin } : {}),
		...(typeof metadata.configVersion === "number" ? { configVersion: metadata.configVersion } : {}),
		...(catalogId ? { catalogId } : {}),
		...(slug ? { slug } : {}),
		...(runtimeName ? { runtimeName } : {}),
	};
}

export function registerAbilitiesIpc(): () => void {
	const openMarketplace = getOpenMarketplaceManager(app.getVersion());
	const unsubscribeFromUpdates = openMarketplace.subscribeToUpdates(() => {
		for (const win of BrowserWindow.getAllWindows()) {
			if (!win.isDestroyed()) win.webContents.send("vetta:abilities:open-marketplaces-updated");
		}
	});
	// 一次性下发全量台账；读取时顺带剔除漂移条目（ADR-0049）。
	ipcMain.handle("vetta:abilities:get-ledger", () => readAbilityLedger());
	ipcMain.handle("vetta:abilities:list-local-presentations", () => listLocalAbilityPresentations());
	ipcMain.handle("vetta:abilities:list-open-marketplace", async () => {
		const { source: _source, ...snapshot } = await openMarketplace.listSource(DEFAULT_MARKETPLACE_SOURCE_ID);
		return snapshot;
	});
	ipcMain.handle("vetta:abilities:refresh-open-marketplace", async () => {
		const { source: _source, ...snapshot } = await openMarketplace.refreshSource(DEFAULT_MARKETPLACE_SOURCE_ID);
		return snapshot;
	});
	ipcMain.handle("vetta:abilities:list-open-marketplaces", () => openMarketplace.list());
	ipcMain.handle("vetta:abilities:refresh-open-marketplaces", () => openMarketplace.refresh());
	ipcMain.handle(
		"vetta:abilities:install-open-ability",
		async (_event, type: unknown, slug: unknown, sourceId: unknown) => {
			if ((type !== "skill" && type !== "plugin") || typeof slug !== "string" || !slug.trim()) {
				throw new Error("installOpenAbility requires a skill/plugin type and non-empty slug");
			}
			const resolvedSourceId = sourceId === undefined ? undefined : requireString(sourceId, "sourceId");
			await openMarketplace.install(type, slug, resolvedSourceId);
		},
	);
	ipcMain.handle("vetta:abilities:prepare-open-mcp-ability", (event, slug: unknown, sourceId: unknown) => {
		const resolvedSourceId = sourceId === undefined ? undefined : requireString(sourceId, "sourceId");
		const progress = (payload: OpenMarketplaceMcpRuntimeProgress): void => {
			if (!event.sender.isDestroyed()) event.sender.send("vetta:abilities:mcp-runtime-progress", payload);
		};
		return openMarketplace.prepareMcp(requireString(slug, "slug"), resolvedSourceId, progress);
	});
	ipcMain.handle("vetta:abilities:get-open-mcp-setup-status", () => openMarketplace.mcpSetupStatus());
	ipcMain.handle("vetta:abilities:remove-open-mcp-runtime", (_event, slug: unknown, sourceId: unknown) => {
		const resolvedSourceId =
			sourceId === undefined ? DEFAULT_MARKETPLACE_SOURCE_ID : requireString(sourceId, "sourceId");
		return openMarketplace.removeMcpRuntime(requireString(slug, "slug"), resolvedSourceId);
	});

	// 市场 MCP 装完后补记台账：mcp.json 由渲染层整份覆写，主进程无从得知市场版本。
	// 只接受确实已写进 mcp.json 的 server，避免渲染层写出幽灵条目。
	ipcMain.handle(
		"vetta:abilities:record-mcp-install",
		async (_event, runtimeName: unknown, version: unknown, metadata: unknown) => {
			if (typeof runtimeName !== "string" || typeof version !== "string") {
				throw new Error("recordMcpInstall requires runtimeName and version strings");
			}
			if (!runtimeName.trim() || !version.trim()) return;
			const parsedMetadata = parseMcpInstallMetadata(metadata);
			if (parsedMetadata?.runtimeName && parsedMetadata.runtimeName !== runtimeName) {
				throw new Error("metadata.runtimeName must match runtimeName");
			}
			const config = await readMcpConfig();
			if (!config.mcpServers[runtimeName]) return;
			const previous = readAbilityLedger()[`mcp:${runtimeName}`];
			recordAbilityInstall("mcp", runtimeName, version, {
				...parsedMetadata,
				runtimeName,
			});
			if (parsedMetadata?.origin?.kind === "bundled-marketplace") {
				const origin = parsedMetadata.origin;
				recordAppMonitorEvent(
					{
						type: "resource.lifecycle",
						resourceKind: "mcp",
						resourceId: runtimeName,
						operation: previous ? "updated" : "installed",
						source: "market",
					},
					{
						version,
						installMode: "marketplace",
						artifactKind: "snapshot-source",
						...(origin.sourceId ? { marketplaceSourceId: origin.sourceId } : {}),
						marketplaceName: origin.marketplace,
						marketplaceVersion: origin.marketplaceVersion,
					},
				);
			}
		},
	);

	return () => {
		unsubscribeFromUpdates();
		ipcMain.removeHandler("vetta:abilities:get-ledger");
		ipcMain.removeHandler("vetta:abilities:list-local-presentations");
		ipcMain.removeHandler("vetta:abilities:record-mcp-install");
		ipcMain.removeHandler("vetta:abilities:list-open-marketplace");
		ipcMain.removeHandler("vetta:abilities:refresh-open-marketplace");
		ipcMain.removeHandler("vetta:abilities:list-open-marketplaces");
		ipcMain.removeHandler("vetta:abilities:refresh-open-marketplaces");
		ipcMain.removeHandler("vetta:abilities:get-open-mcp-setup-status");
		ipcMain.removeHandler("vetta:abilities:install-open-ability");
		ipcMain.removeHandler("vetta:abilities:prepare-open-mcp-ability");
		ipcMain.removeHandler("vetta:abilities:remove-open-mcp-runtime");
	};
}
