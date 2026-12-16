import { BrowserWindow, net } from "electron";
import { getAppLogger } from "../../logger.js";
import { getDesktopModelSettingsService } from "../model-settings-host.js";
import type { ModelDefinition, ModelsConfig } from "../model-settings-service.js";
import { getPresetProvider, PRESET_PROVIDERS, type PresetProviderDef, presetCatalogId } from "./catalog.js";
import { type PresetError, toPresetError } from "./errors.js";
import { fetchPresetModels, type PresetModelsResult } from "./fetch.js";
import {
	enrichModelsFromCatalog,
	fetchModelsDevCatalog,
	getCachedModelsDevCatalog,
	type ModelsDevCatalog,
	rememberModelsDevCatalog,
	writeModelsDevCatalogCache,
} from "./models-dev.js";
import { MODELS_DEV_SNAPSHOT } from "./models-dev-snapshot.generated.js";

const presetLog = getAppLogger("preset-providers");

const FETCH_TIMEOUT_MS = 15_000;
/** 后台同步间隔:12 小时。上游模型目录变动没那么快,再密就是白烧流量。 */
const AUTO_SYNC_INTERVAL_MS = 12 * 60 * 60 * 1000;

/** 下发给渲染层的预设目录条目(内置,不含 key)。 */
export interface PresetProviderInfo {
	id: string;
	displayName: string;
	api: string;
	baseUrl: string;
	icon: string;
	/** 由外部程序接入并管理(如 Magpie),Vetta 里只展示,不能启用。 */
	managedBy?: "magpie";
	/** 公共目录里该家的模型(免 key 可见)。填 key 后由账号实际可用的 /models 结果取代。 */
	catalogModels: ModelDefinition[];
}

export interface PresetProvidersResult {
	providers: PresetProviderInfo[];
	/** 公共目录最近一次拉取失败的原因。仅在退到随包快照时给出——有实拉数据就不打扰。 */
	catalogError?: PresetError;
	/** 当前目录数据来自哪里,便于排查「模型怎么和线上对不上」。 */
	catalogSource: "live" | "snapshot";
	/** 当前目录数据的抓取时间(ISO)。 */
	catalogFetchedAt?: string;
}

export async function listPresetProviders(): Promise<PresetProvidersResult> {
	const catalog = await getCachedModelsDevCatalog();
	const snapshot = isSnapshot(catalog);
	return {
		catalogSource: snapshot ? "snapshot" : "live",
		catalogFetchedAt: catalog?.fetchedAt,
		// 只有退到快照且确实拉失败过才提示:平时用快照(还没轮到刷新)不该报错。
		...(snapshot && catalogLastError ? { catalogError: catalogLastError } : {}),
		providers: PRESET_PROVIDERS.map((def) => ({
			id: def.id,
			displayName: def.displayName,
			api: def.api,
			baseUrl: def.baseUrl,
			icon: def.icon,
			...(def.managedBy ? { managedBy: def.managedBy } : {}),
			catalogModels: catalogModelsFor(catalog, def),
		})),
	};
}

function catalogModelsFor(catalog: ModelsDevCatalog | null, def: PresetProviderDef): ModelDefinition[] {
	const entries = catalog?.providers[presetCatalogId(def)];
	if (!entries) return [];
	const models = Object.values(entries)
		.filter((entry) => def.isChatModel(entry.model.id))
		.map((entry) => entry.model);
	return enrichModelsFromCatalog(catalog, presetCatalogId(def), models);
}

export async function refreshPresetCatalog(): Promise<{
	ok: boolean;
	error?: PresetError;
	elapsedMs: number;
	modelCount: number;
}> {
	const started = Date.now();
	const catalog = await downloadCatalog();
	const elapsed = Date.now() - started;
	const modelCount = catalog
		? Object.values(catalog.providers).reduce((sum, models) => sum + Object.keys(models).length, 0)
		: 0;
	if (!catalog || catalogLastError) {
		const error = catalogLastError ?? { code: "network" as const };
		presetLog.warn(`手动刷新 models.dev 目录失败（${elapsed}ms）：${error.code} ${error.detail ?? ""}`);
		return { ok: false, error, elapsedMs: elapsed, modelCount };
	}
	presetLog.info(`手动刷新 models.dev 目录成功（${elapsed}ms，${modelCount} 个模型）`);
	for (const win of BrowserWindow.getAllWindows()) {
		if (!win.isDestroyed()) win.webContents.send("vetta:models:presets-updated");
	}
	return { ok: true, elapsedMs: elapsed, modelCount };
}

/** 单飞:并发调用共用同一次网络请求。 */
let catalogInFlight: Promise<ModelsDevCatalog | null> | null = null;
let catalogLastError: PresetError | null = null;

async function downloadCatalog(): Promise<ModelsDevCatalog | null> {
	if (catalogInFlight) return catalogInFlight;

	catalogInFlight = (async () => {
		const controller = new AbortController();
		const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
		try {
			const fresh = await fetchModelsDevCatalog(net.fetch, Date.now(), controller.signal);
			rememberModelsDevCatalog(fresh);
			catalogLastError = null;
			writeModelsDevCatalogCache(fresh);
		} catch (err) {
			catalogLastError = toPresetError(err, FETCH_TIMEOUT_MS);
			presetLog.warn("拉取 models.dev 目录失败，改用缓存：", err);
		} finally {
			clearTimeout(timer);
			catalogInFlight = null;
		}
		// 拉失败时同样退到快照,别让下游拿着 null 去补元数据(那会连价格都没有)。
		return getCachedModelsDevCatalog();
	})();
	return catalogInFlight;
}

/** 用的是不是随包快照——快照的 fetchedAt 是生成时刻,与实拉数据一模一样,只能按引用认。 */
function isSnapshot(catalog: ModelsDevCatalog | null): boolean {
	return catalog === MODELS_DEV_SNAPSHOT;
}

/**
 * 拉取某预设服务商的模型列表,并用 models.dev 目录补齐价格/上下文等接口不返回的字段。
 * 只读不写——由渲染层拿到结果后连同 key 一起落盘,避免主进程与渲染层各写一次 models.json。
 *
 * apiKey 缺省时读 models.json 里已保存的 key(手动刷新场景)。
 */
export async function refreshPresetModels(
	providerId: string,
	apiKey?: string,
	baseUrl?: string,
): Promise<PresetModelsResult> {
	const preset = getPresetProvider(providerId);
	if (!preset) return { models: [], error: { code: "unknown-provider", params: { provider: providerId } } };

	let key = apiKey?.trim();
	let url = baseUrl?.trim();
	if (!key || !url) {
		const saved = (await getDesktopModelSettingsService().getConfig()).providers[providerId];
		key = key || saved?.apiKey?.trim();
		// 用户改过地址（如 Magpie 换端口）时以已保存的为准，否则回到内置默认。
		url = url || saved?.baseUrl?.trim();
	}
	const def = url ? { ...preset, baseUrl: url } : preset;
	if (!key) return { models: [], error: { code: "missing-key" } };
	if (def.id === "magpie" && !isLocalMagpieGateway(def.baseUrl)) {
		return { models: [], error: { code: "invalid-gateway" } };
	}

	const controller = new AbortController();
	const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
	let result: PresetModelsResult;
	try {
		result = await fetchPresetModels(def, key, net.fetch, controller.signal, FETCH_TIMEOUT_MS);
	} finally {
		clearTimeout(timer);
	}
	if (result.models.length === 0) return result;

	const catalog = await getCachedModelsDevCatalog();
	// `/models` 是该账号可用模型的事实源；models.dev 只补元数据，不能按第三方 family
	// 或发布日期把服务商明确返回的档位、预览版或账号专属模型删掉。
	const models = enrichModelsFromCatalog(catalog, presetCatalogId(def), result.models);
	return { ...result, models };
}

function isLocalMagpieGateway(address: string): boolean {
	return URL.canParse(address) && /^https?:\/\/(?:127\.0\.0\.1|localhost|\[::1\])(?::\d+)?\/v1\/?$/.test(address);
}

/** models.json 里由预设采纳而来、且填了 key 的条目。 */
function adoptedPresetIds(config: ModelsConfig): string[] {
	return Object.entries(config.providers)
		.filter(([id, provider]) => {
			if (provider.source !== "template") return false;
			if (provider.disabled) return false;
			if (!provider.apiKey?.trim()) return false;
			return Boolean(getPresetProvider(provider.templateId ?? id));
		})
		.map(([id]) => id);
}

/**
 * 后台同步所有已启用的预设服务商的模型列表并写回 models.json。
 * 单个失败静默跳过(保留本地快照),不影响其它服务商。
 */
export async function syncAdoptedPresets(): Promise<void> {
	const service = getDesktopModelSettingsService();
	const config = await service.getConfig();
	const ids = adoptedPresetIds(config);
	if (ids.length === 0) return;

	const results = await Promise.all(
		ids.map(async (id) => {
			const templateId = config.providers[id]?.templateId ?? id;
			const result = await refreshPresetModels(
				templateId,
				config.providers[id]?.apiKey,
				config.providers[id]?.baseUrl,
			);
			return { id, result };
		}),
	);

	// 重新读一次:同步期间渲染层可能改过配置,不能拿旧快照整体覆盖。
	const latest = await service.getConfig();
	let changed = false;
	const syncedAt = new Date().toISOString();
	for (const { id, result } of results) {
		const provider = latest.providers[id];
		const original = config.providers[id];
		if (!provider || provider.source !== "template" || provider.disabled) continue;
		if (provider.apiKey !== original?.apiKey || provider.baseUrl !== original?.baseUrl) continue;
		if (result.error || result.models.length === 0) {
			presetLog.warn(
				`同步预设服务商 ${id} 模型失败：${result.error?.code ?? "empty"} ${result.error?.detail ?? ""}`,
			);
			continue;
		}
		latest.providers[id] = { ...provider, models: result.models, modelsSyncedAt: syncedAt };
		changed = true;
	}
	if (changed) await service.replaceConfig(latest);
}

/** 启动时同步一次,之后每 12 小时一次。返回清理函数。 */
export function startPresetModelsAutoSync(): () => void {
	const run = (): void => {
		void syncAdoptedPresets().catch((err) => {
			presetLog.warn("预设模型自动同步失败：", err);
		});
	};
	run();
	const timer = setInterval(run, AUTO_SYNC_INTERVAL_MS);
	return () => clearInterval(timer);
}
