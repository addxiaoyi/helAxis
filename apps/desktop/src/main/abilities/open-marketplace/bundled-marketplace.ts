import { existsSync, readFileSync } from "node:fs";
import { join, relative, resolve } from "node:path";
import { isPluginApiCompatible, parsePluginManifest } from "@vetta-org/plugin-sdk/manifest";
import { app } from "electron";
import { z } from "zod";
import type {
	BundledMarketplaceOrigin,
	MarketplaceSource,
	OpenMarketplaceAbility,
	OpenMarketplaceMcpRuntimeProgress,
	OpenMarketplaceSnapshot,
} from "../../../preload/api-types/abilities.js";
import type { McpServerConfigData } from "../../../preload/api-types/mcp.js";
import { createAppAssetUrl } from "../../../shared/app-asset-protocol.js";
import { PLUGIN_API_VERSION } from "../../plugins/plugin-api-version.js";
import { loadMarketplaceCatalog } from "./marketplace-catalog.js";
import { isAppVersionCompatible, isValidAppVersion } from "./marketplace-compatibility.js";
import { type MarketplaceAbilityManifest, parseMarketplaceManifest } from "./marketplace-schema.js";
import { BUNDLED_MARKETPLACE_SOURCE_ID } from "./official-marketplace-source.js";
import { installOpenMarketplaceAbilityInDesktop } from "./open-marketplace-production.js";

const catalogEntrySchema = z
	.object({
		slug: z.string().regex(/^[a-z0-9][a-z0-9-]{0,63}$/),
		name: z.string().min(1),
		description: z.string().default(""),
		category: z.string().default(""),
		categoryI18n: z.record(z.string(), z.string()).optional(),
		tags: z.array(z.string()).default([]),
		license: z.string().default(""),
		minAppVersion: z.string().optional(),
		configVersion: z.number().int().positive().default(1),
		detail: z.record(z.string(), z.unknown()).optional(),
	})
	.passthrough();

const catalogIndexSchema = z.array(catalogEntrySchema);
const LOCAL_REPOSITORY = "helaxis://bundled-marketplace";

function bundledMarketplaceAssetUrl(rootDir: string, absolutePath: string): string {
	const path = relative(rootDir, resolve(absolutePath));
	return createAppAssetUrl("marketplace", path);
}

export function bundledMarketplaceSource(now = new Date(0)): MarketplaceSource {
	const timestamp = now.toISOString();
	return {
		id: BUNDLED_MARKETPLACE_SOURCE_ID,
		name: "helAxis",
		type: "bundled",
		enabled: true,
		builtin: true,
		autoUpdate: false,
		priority: 0,
		createdAt: timestamp,
		updatedAt: timestamp,
	};
}

export function bundledMarketplaceRoot(): string {
	return app.isPackaged
		? join(process.resourcesPath, "helaxis-marketplace")
		: join(process.cwd(), ".artifacts", "helaxis-marketplace");
}

function readJson(path: string): unknown {
	return JSON.parse(readFileSync(path, "utf8")) as unknown;
}

function pluginManifest(rootDir: string, slug: string) {
	const path = join(rootDir, "plugins", slug, "plugin.json");
	if (!existsSync(path)) throw new Error(`Bundled marketplace plugin manifest is missing: ${slug}`);
	return parsePluginManifest(readJson(path));
}

function marketplaceManifest(rootDir: string, appVersion: string, hostApiVersion: string) {
	const indexPath = join(rootDir, "marketplace.json");
	if (!existsSync(indexPath)) throw new Error(`Bundled marketplace index is missing: ${indexPath}`);
	const entries = catalogIndexSchema.parse(readJson(indexPath));
	const abilities: MarketplaceAbilityManifest[] = [];
	for (const entry of entries) {
		if (entry.minAppVersion && !isValidAppVersion(entry.minAppVersion)) {
			throw new Error(`Bundled marketplace has an invalid minimum app version: ${entry.slug}`);
		}
		if (entry.minAppVersion && !isAppVersionCompatible(appVersion, entry.minAppVersion)) continue;
		const manifest = pluginManifest(rootDir, entry.slug);
		if (manifest.id !== entry.slug) {
			throw new Error(`Bundled marketplace plugin ID does not match its catalog entry: ${entry.slug}`);
		}
		if (!isPluginApiCompatible(hostApiVersion, manifest.pluginApiVersion)) continue;
		abilities.push({
			type: "plugin",
			slug: entry.slug,
			name: entry.name,
			description: entry.description,
			version: manifest.version,
			configVersion: entry.configVersion,
			license: entry.license,
			author: manifest.author ?? "helAxis",
			icon: manifest.icon ?? "",
			category: entry.category,
			categoryI18n: entry.categoryI18n,
			tags: entry.tags,
			detail: entry.detail ?? {},
			source: { path: `plugins/${entry.slug}` },
			config: {
				api_version: manifest.pluginApiVersion,
				permissions: manifest.permissions ?? [],
				commands: manifest.commands ?? [],
			},
		});
	}
	const manifest = parseMarketplaceManifest({
		schemaVersion: 2,
		name: "helaxis-local",
		displayName: "helAxis",
		marketplaceVersion: appVersion,
		repository: LOCAL_REPOSITORY,
		minAppVersion: "0.0.0",
		abilities,
	});
	return {
		manifest,
		catalog: loadMarketplaceCatalog(rootDir, manifest, (absolutePath) =>
			bundledMarketplaceAssetUrl(rootDir, absolutePath),
		),
	};
}

function toAbility(
	manifest: ReturnType<typeof marketplaceManifest>["manifest"],
	ability: MarketplaceAbilityManifest,
): OpenMarketplaceAbility {
	if (ability.type !== "plugin") throw new Error(`Unsupported bundled marketplace ability type: ${ability.type}`);
	const origin: BundledMarketplaceOrigin = {
		kind: "bundled-marketplace",
		sourceId: BUNDLED_MARKETPLACE_SOURCE_ID,
		marketplace: manifest.name,
		marketplaceVersion: manifest.marketplaceVersion,
	};
	return {
		listed: true,
		slug: ability.slug,
		type: ability.type,
		name: ability.name,
		description: ability.description,
		license: ability.license,
		version: ability.version,
		configVersion: ability.configVersion,
		author: ability.author,
		icon: ability.icon,
		category: ability.category,
		categoryI18n: ability.categoryI18n,
		tags: ability.tags,
		config: ability.config,
		detail: ability.detail,
		origin,
	};
}

export interface BundledMarketplaceWorkerOptions {
	rootDir?: string;
	appVersion: string;
	hostApiVersion?: string;
	now?: () => Date;
}

export class BundledMarketplaceWorker {
	private readonly rootDir: string;
	private readonly hostApiVersion: string;
	private readonly now: () => Date;
	private snapshot: OpenMarketplaceSnapshot | undefined;

	constructor(private readonly options: BundledMarketplaceWorkerOptions) {
		this.rootDir = options.rootDir ?? bundledMarketplaceRoot();
		this.hostApiVersion = options.hostApiVersion ?? PLUGIN_API_VERSION;
		this.now = options.now ?? (() => new Date());
	}

	async list(): Promise<OpenMarketplaceSnapshot> {
		if (this.snapshot) return this.snapshot;
		const { manifest, catalog } = marketplaceManifest(this.rootDir, this.options.appVersion, this.hostApiVersion);
		this.snapshot = {
			sourceId: BUNDLED_MARKETPLACE_SOURCE_ID,
			abilities: catalog.abilities.map((ability) => toAbility(manifest, ability)),
			marketplaceVersion: manifest.marketplaceVersion,
			syncedAt: null,
			stale: false,
		};
		return this.snapshot;
	}

	async listCached(): Promise<OpenMarketplaceSnapshot> {
		return this.list();
	}

	async refresh(): Promise<OpenMarketplaceSnapshot> {
		this.snapshot = undefined;
		return this.list();
	}

	async install(type: "skill" | "plugin", slug: string): Promise<void> {
		if (type !== "plugin") throw new Error(`Bundled marketplace does not contain ${type} abilities`);
		const { manifest, catalog } = marketplaceManifest(this.rootDir, this.options.appVersion, this.hostApiVersion);
		const ability = catalog.abilities.find((candidate) => candidate.type === type && candidate.slug === slug);
		if (!ability) throw new Error(`Bundled marketplace plugin not found: ${slug}`);
		const origin: BundledMarketplaceOrigin = {
			kind: "bundled-marketplace",
			sourceId: BUNDLED_MARKETPLACE_SOURCE_ID,
			marketplace: manifest.name,
			marketplaceVersion: manifest.marketplaceVersion,
		};
		await installOpenMarketplaceAbilityInDesktop(this.rootDir, ability, origin);
	}

	async prepareMcp(
		_slug: string,
		_onProgress?: (progress: OpenMarketplaceMcpRuntimeProgress) => void,
	): Promise<McpServerConfigData> {
		throw new Error("Bundled marketplace does not contain MCP abilities");
	}

	async mcpSetupStatus(): Promise<Record<string, boolean>> {
		return {};
	}
}
