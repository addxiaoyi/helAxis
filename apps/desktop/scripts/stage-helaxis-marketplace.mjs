import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { join, resolve } from "node:path";

const desktopRoot = resolve(import.meta.dirname, "..");
const repositoryRoot = resolve(desktopRoot, "../..");
const pluginsRoot = join(repositoryRoot, "packages", "plugins");
const externalsRoot = join(pluginsRoot, "externals");
const entriesPath = join(pluginsRoot, "marketplace.json");

function buildPlugin(slug) {
	const pluginRoot = join(externalsRoot, slug);
	if (!existsSync(join(pluginRoot, "package.json"))) throw new Error(`Marketplace plugin is missing: ${slug}`);
	const result = spawnSync("bun", ["run", "build"], { cwd: pluginRoot, stdio: "inherit", shell: process.platform === "win32", windowsHide: true });
	if (result.error) throw result.error;
	if (result.status !== 0) throw new Error(`Marketplace plugin build failed: ${slug}`);
}

function copyIfPresent(source, target) {
	if (existsSync(source)) cpSync(source, target, { recursive: true });
}

function stagePlugin(sourceRoot, targetRoot) {
	mkdirSync(targetRoot, { recursive: true });
	for (const name of [
		"plugin.json",
		"ability.json",
		"detail.json",
		"detail.zh.json",
		"package.json",
		"LICENSE",
		"upstream.json",
		"dist",
		"assets",
		"presentation",
		"agent",
		"locales",
		"mcp",
		"scripts",
		"service",
	]) copyIfPresent(join(sourceRoot, name), join(targetRoot, name));
}

export function buildBundledMarketplace(outputRoot, logPrefix = "build-marketplace") {
	const entries = JSON.parse(readFileSync(entriesPath, "utf8"));
	if (!Array.isArray(entries)) throw new Error("packages/plugins/marketplace.json must contain an array");
	rmSync(outputRoot, { recursive: true, force: true });
	mkdirSync(join(outputRoot, "plugins"), { recursive: true });
	for (const entry of entries) {
		if (typeof entry?.slug !== "string") throw new Error("Marketplace entry slug is invalid");
		buildPlugin(entry.slug);
		stagePlugin(join(externalsRoot, entry.slug), join(outputRoot, "plugins", entry.slug));
		console.log(`[${logPrefix}] staged ${entry.slug}`);
	}
	writeFileSync(join(outputRoot, "marketplace.json"), `${JSON.stringify(entries, null, "\t")}\n`);
	copyIfPresent(join(pluginsRoot, "LICENSE-marketplace"), join(outputRoot, "LICENSE-marketplace"));
}

if (process.argv[1] && resolve(process.argv[1]) === resolve(import.meta.filename)) {
	buildBundledMarketplace(join(desktopRoot, ".artifacts", "helaxis-marketplace"));
}
