import { join } from "node:path";
import type {
	MarketplaceSource,
	OpenMarketplaceCatalog,
	OpenMarketplaceMcpRuntimeProgress,
	OpenMarketplaceSnapshot,
	OpenMarketplaceSourceSnapshot,
} from "../../../preload/api-types/abilities.js";
import type { McpServerConfigData } from "../../../preload/api-types/mcp.js";
import { getApplicationCacheService } from "../../cache/application-cache-service.js";
import { getAppLogger } from "../../logger.js";
import { bundledMarketplaceSource, BundledMarketplaceWorker } from "./bundled-marketplace.js";
import { MarketplaceSourceStore } from "./marketplace-source-store.js";
import { DEFAULT_MARKETPLACE_SOURCE_ID } from "./official-marketplace-source.js";
import { removeRetiredMarketplaceCredentials } from "./retired-marketplace-credentials.js";

const log = getAppLogger("open-marketplace");

interface MarketplaceWorker {
	list(): Promise<OpenMarketplaceSnapshot>;
	listCached(): Promise<OpenMarketplaceSnapshot>;
	refresh(): Promise<OpenMarketplaceSnapshot>;
	install(type: "skill" | "plugin", slug: string): Promise<void>;
	prepareMcp(
		slug: string,
		onProgress?: (progress: OpenMarketplaceMcpRuntimeProgress) => void,
	): Promise<McpServerConfigData>;
	mcpSetupStatus(): Promise<Record<string, boolean>>;
}

type MarketplaceWorkerFactory = (
	source: MarketplaceSource,
	cacheRoot: string,
	onBackgroundUpdate: () => void,
) => MarketplaceWorker;

export interface OpenMarketplaceManagerOptions {
	appVersion: string;
	store?: MarketplaceSourceStore;
	cacheRoot?: string;
	workerFactory?: MarketplaceWorkerFactory;
	includeBundled?: boolean;
}

export class OpenMarketplaceManager {
	private readonly store: MarketplaceSourceStore;
	private readonly cacheRoot: string;
	private readonly workerFactory: MarketplaceWorkerFactory;
	private readonly workers = new Map<string, MarketplaceWorker>();
	private readonly appVersion: string;
	private readonly includeBundled: boolean;
	private readonly updateListeners = new Set<(sourceId: string) => void>();

	constructor(options: OpenMarketplaceManagerOptions) {
		const marketplaceCache = getApplicationCacheService().namespace("marketplace");
		this.store = options.store ?? new MarketplaceSourceStore();
		this.appVersion = options.appVersion;
		this.includeBundled = options.includeBundled ?? options.store === undefined;
		this.cacheRoot = options.cacheRoot ?? marketplaceCache.rootDir;
		this.workerFactory = options.workerFactory ?? (() => new BundledMarketplaceWorker({ appVersion: this.appVersion }));
	}

	subscribeToUpdates(listener: (sourceId: string) => void): () => void {
		this.updateListeners.add(listener);
		return () => this.updateListeners.delete(listener);
	}

	listSources(): MarketplaceSource[] {
		return this.sources();
	}

	async list(): Promise<OpenMarketplaceCatalog> {
		return this.collect(false);
	}

	async refresh(): Promise<OpenMarketplaceCatalog> {
		return this.collect(true);
	}

	async listSource(id: string, forceRefresh = false): Promise<OpenMarketplaceSourceSnapshot> {
		const source = this.requireSource(id);
		if (source.type !== "bundled") throw new Error("Marketplace source is retired");
		const worker = this.workerFor(source);
		const snapshot = forceRefresh
			? await worker.refresh()
			: source.autoUpdate
				? await worker.list()
				: await worker.listCached();
		return { ...snapshot, source };
	}

	async refreshSource(id: string): Promise<OpenMarketplaceSourceSnapshot> {
		if (this.requireSource(id).type !== "bundled") {
			throw new Error("Marketplace source is retired");
		}
		return this.listSource(id, true);
	}

	async install(type: "skill" | "plugin", slug: string, sourceId = DEFAULT_MARKETPLACE_SOURCE_ID): Promise<void> {
		const source = this.requireSource(sourceId);
		if (source.type !== "bundled") throw new Error("Marketplace source is retired");
		if (!source.enabled) throw new Error(`Marketplace source is disabled: ${sourceId}`);
		await this.workerFor(source).install(type, slug);
	}

	async prepareMcp(
		slug: string,
		sourceId = DEFAULT_MARKETPLACE_SOURCE_ID,
		onProgress?: (progress: OpenMarketplaceMcpRuntimeProgress) => void,
	): Promise<McpServerConfigData> {
		const source = this.requireSource(sourceId);
		if (source.type !== "bundled") throw new Error("Marketplace source is retired");
		if (!source.enabled) throw new Error(`Marketplace source is disabled: ${sourceId}`);
		const worker = this.workerFor(source);
		return onProgress ? worker.prepareMcp(slug, onProgress) : worker.prepareMcp(slug);
	}

	/**
	 * 各源里声明了安装后步骤的 MCP 能力的完成情况，键为 `sourceId:slug`。
	 * 只读本地标志文件，禁用的源直接跳过。
	 */
	async mcpSetupStatus(): Promise<Record<string, boolean>> {
		const status: Record<string, boolean> = {};
		for (const source of this.sources()) {
			if (source.type !== "bundled" || !source.enabled) continue;
			try {
				for (const [slug, completed] of Object.entries(await this.workerFor(source).mcpSetupStatus())) {
					status[`${source.id}:${slug}`] = completed;
				}
			} catch (error) {
				log.error("Marketplace setup status could not be read", { sourceId: source.id }, error);
			}
		}
		return status;
	}

	async removeMcpRuntime(slug: string, sourceId = DEFAULT_MARKETPLACE_SOURCE_ID): Promise<void> {
		const { removeOpenMarketplaceMcpRuntimeInDesktop } = await import("./open-marketplace-production.js");
		await removeOpenMarketplaceMcpRuntimeInDesktop(sourceId, slug);
	}

	private async collect(forceRefresh: boolean): Promise<OpenMarketplaceCatalog> {
		const sources = this.sources();
		const enabled = sources.filter((source) => source.type === "bundled" && source.enabled).sort((left, right) => left.priority - right.priority);
		const settled = await Promise.allSettled(
			enabled.map(async (source) => {
				const worker = this.workerFor(source);
				const snapshot = forceRefresh
					? await worker.refresh()
					: source.autoUpdate
						? await worker.list()
						: await worker.listCached();
				return { ...snapshot, source } satisfies OpenMarketplaceSourceSnapshot;
			}),
		);
		const snapshots: OpenMarketplaceSourceSnapshot[] = [];
		const failedSourceIds: string[] = [];
		for (const [index, result] of settled.entries()) {
			const source = enabled[index];
			if (!source) continue;
			if (result.status === "rejected") {
				log.error(
					"marketplace source collection failed",
					{
						sourceId: source.id,
						sourceName: source.name,
						operation: forceRefresh ? "refresh" : "list",
					},
					result.reason,
				);
				failedSourceIds.push(source.id);
				continue;
			}
			snapshots.push(result.value);
			if (result.value.error) failedSourceIds.push(source.id);
		}
		return {
			sources,
			snapshots,
			abilities: snapshots.flatMap((snapshot) => snapshot.abilities),
			failedSourceIds,
		};
	}

	private requireSource(id: string): MarketplaceSource {
		const source = this.sources().find((item) => item.id === id);
		if (!source) throw new Error(`Marketplace source not found: ${id}`);
		return source;
	}

	private sources(): MarketplaceSource[] {
		const sources = this.store.list();
		if (!this.includeBundled) return sources.filter((source) => source.type === "bundled");
		const bundled = bundledMarketplaceSource();
		return [bundled, ...sources.filter((source) => source.id !== bundled.id)].sort(
			(left, right) => left.priority - right.priority,
		);
	}

	private notifyUpdated(sourceId: string): void {
		for (const listener of this.updateListeners) listener(sourceId);
	}

	private workerFor(source: MarketplaceSource): MarketplaceWorker {
		if (source.type !== "bundled") throw new Error("Only bundled marketplace sources can be opened");
		const existing = this.workers.get(source.id);
		if (existing) return existing;
		const cacheRoot = join(this.cacheRoot, source.id);
		const worker = this.workerFactory(source, cacheRoot, () => {
			this.notifyUpdated(source.id);
		});
		this.workers.set(source.id, worker);
		return worker;
	}
}

let desktopOpenMarketplaceManager: OpenMarketplaceManager | undefined;

export function getOpenMarketplaceManager(appVersion: string): OpenMarketplaceManager {
	if (!desktopOpenMarketplaceManager) {
		removeRetiredMarketplaceCredentials();
		desktopOpenMarketplaceManager = new OpenMarketplaceManager({ appVersion });
	}
	return desktopOpenMarketplaceManager;
}
