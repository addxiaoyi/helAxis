import { existsSync, mkdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { getVettaHomePath } from "@vetta/action-rpc";
import { atomicWriteJSON } from "@vetta/toolkit/atomic-write";
import type { MarketplaceSource } from "../../../preload/api-types/abilities.js";
import { BUNDLED_MARKETPLACE_SOURCE } from "./official-marketplace-source.js";

const SOURCE_FILE_VERSION = 1;
interface MarketplaceSourceFile {
	version: typeof SOURCE_FILE_VERSION;
	sources: MarketplaceSource[];
	shouldPersistMigration: boolean;
}

export interface MarketplaceSourceStoreOptions {
	filePath?: string;
	now?: () => Date;
	defaultSources?: MarketplaceSource[];
}

function parseSource(value: unknown): MarketplaceSource | null {
	if (value == null || typeof value !== "object" || Array.isArray(value)) return null;
	const source = value as Record<string, unknown>;
	if (
		typeof source.id !== "string" ||
		typeof source.name !== "string" ||
		typeof source.enabled !== "boolean" ||
		typeof source.builtin !== "boolean" ||
		typeof source.autoUpdate !== "boolean" ||
		typeof source.priority !== "number" ||
		typeof source.createdAt !== "string" ||
		typeof source.updatedAt !== "string"
	) {
		return null;
	}
	if (
		!source.name.trim() ||
		!Number.isFinite(source.priority) ||
		!Number.isInteger(source.priority)
	) {
		return null;
	}
	const sourceType = source.type;
	if (sourceType === "bundled") {
		return {
			id: source.id,
			name: source.name.trim(),
			type: "bundled",
			enabled: true,
			builtin: true,
			autoUpdate: false,
			priority: source.priority,
			createdAt: source.createdAt,
			updatedAt: source.updatedAt,
		};
	}
	if (sourceType !== "retired") return null;
	return {
		id: source.id,
		name: "Retired source",
		type: "retired",
		enabled: false,
		builtin: false,
		autoUpdate: false,
		priority: source.priority,
		createdAt: source.createdAt,
		updatedAt: source.updatedAt,
	};
}

function createDefaultSources(now: Date): MarketplaceSource[] {
	const timestamp = now.toISOString();
	return [{ ...BUNDLED_MARKETPLACE_SOURCE, createdAt: timestamp, updatedAt: timestamp }];
}

export class MarketplaceSourceStore {
	private readonly filePath: string;
	private readonly now: () => Date;
	private readonly defaultSources: MarketplaceSource[];

	constructor(options: MarketplaceSourceStoreOptions = {}) {
		this.filePath = options.filePath ?? join(getVettaHomePath(), "open-marketplaces", "sources.json");
		this.now = options.now ?? (() => new Date());
		this.defaultSources = options.defaultSources ?? [BUNDLED_MARKETPLACE_SOURCE];
	}

	list(): MarketplaceSource[] {
		const file = this.readFile();
		const storedSources = file?.sources ?? this.defaultSources.map((source) => ({ ...source, createdAt: this.now().toISOString(), updatedAt: this.now().toISOString() }));
		let restoredBundled = false;
		const sources = storedSources.filter((source) => source.type === "bundled");
		if (!sources.some((source) => source.id === BUNDLED_MARKETPLACE_SOURCE.id)) {
			restoredBundled = true;
			sources.push(...createDefaultSources(this.now()));
		}
		const sorted = sources.sort((left, right) => left.priority - right.priority);
		if (!file || file.shouldPersistMigration || restoredBundled) this.writeFile(sorted);
		return sorted;
	}

	remove(id: string): void {
		const sources = this.list();
		const current = sources.find((source) => source.id === id);
		if (!current) return;
		if (current.type === "bundled") throw new Error("Bundled marketplace sources cannot be removed");
		this.writeFile(sources.filter((source) => source.id !== id));
	}

	private readFile(): MarketplaceSourceFile | null {
		if (!existsSync(this.filePath)) return null;
		try {
			const raw: unknown = JSON.parse(readFileSync(this.filePath, "utf-8"));
			if (raw == null || typeof raw !== "object" || Array.isArray(raw)) return null;
			const file = raw as Record<string, unknown>;
			if (file.version !== SOURCE_FILE_VERSION || !Array.isArray(file.sources)) return null;
			const rawSources = file.sources as unknown[];
			const sources = rawSources.map(parseSource).filter((source): source is MarketplaceSource => source !== null);
			const shouldPersistMigration = sources.length !== rawSources.length || rawSources.some((value) => {
				if (value == null || typeof value !== "object" || Array.isArray(value)) return false;
				const source = value as Record<string, unknown>;
				return source.type === "github" || (source.type === "retired" && (
					source.name !== "Retired source" ||
					source.enabled !== false || source.builtin !== false || source.autoUpdate !== false ||
					"repository" in source || "archiveUrl" in source || "ref" in source || "credentialConfigured" in source
				));
			});
			return { version: SOURCE_FILE_VERSION, sources, shouldPersistMigration };
		} catch {
			return null;
		}
	}

	private writeFile(sources: MarketplaceSource[]): void {
		mkdirSync(dirname(this.filePath), { recursive: true });
		atomicWriteJSON(this.filePath, { version: SOURCE_FILE_VERSION, sources });
	}
}
