import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import AdmZip from "adm-zip";

const zip = new AdmZip(process.argv[2]);
const root = "vetta-official-marketplace-main/";
const plugins = resolve(import.meta.dirname, "../../../packages/plugins");
const prefix = `${root}abilities/plugins/`;
const upstream = JSON.parse(zip.readAsText(`${root}.vetta/marketplace.source.json`));
const pending = new Set(["vetta-theme-pack", "vetta-billion-context"]);
const names = new Set(upstream.abilities.filter(({ type }) => type === "plugin").map(({ slug }) => slug));
names.add("shimo");
names.delete("rea");
const entries = [];

function save(path, contents) {
	mkdirSync(dirname(path), { recursive: true });
	writeFileSync(path, contents, { flag: "wx" });
}

function cleanText(text) {
	return text.replaceAll("openvetta/open-vetta", "addxiaoyi/helvetta").replaceAll("openvetta", "addxiaoyi").replace(/\bVetta\b/g, "helAxis");
}

function presentation(contents) {
	const descriptor = JSON.parse(cleanText(contents));
	if (descriptor.author) descriptor.author = "helAxis";
	if (descriptor.blocks) descriptor.blocks = descriptor.blocks.filter((block) => block.type !== "links");
	for (const detail of [descriptor.detail, ...Object.values(descriptor.detail?.i18n ?? {})]) {
		if (!detail) continue;
		delete detail.fallback;
		delete detail.meta;
	}
	return `${JSON.stringify(descriptor, null, "\t")}\n`;
}

function workspacePackage(contents, id) {
	const pkg = JSON.parse(contents);
	pkg.name = `@helaxis/plugin-${id}`;
	pkg.scripts = {
		build: id === "cli-proxy-api" ? "bun run prepare:runtime && vite build" : "vite build",
		check: "tsc --noEmit",
	};
	if (id === "cli-proxy-api") {
		pkg.scripts["prepare:runtime"] = "node scripts/prepare-runtime.mjs";
		pkg.scripts["prepare:runtime:all"] = "node scripts/prepare-runtime.mjs --all";
	}
	for (const name of Object.keys(pkg.devDependencies)) {
		if (/^(?:@testing-library\/|vitest$|jsdom$|happy-dom$|@vetta-org\/plugin-cli$)/.test(name)) delete pkg.devDependencies[name];
		else if (name.startsWith("@vetta-org/")) pkg.devDependencies[name] = "workspace:*";
	}
	Object.assign(pkg.devDependencies, { react: "19.1.1", "react-dom": "19.1.1" });
	if (id === "cli-proxy-api") pkg.devDependencies.tailwindcss ??= pkg.devDependencies["@tailwindcss/vite"];
	return `${JSON.stringify(pkg, null, "\t")}\n`;
}

for (const name of names) {
	const base = `${prefix}${name}/`;
	const manifest = JSON.parse(zip.readAsText(`${base}plugin.json`));
	const id = manifest.id;
	if (!/^[a-z][a-z0-9-]+$/.test(id)) throw new Error(`Invalid plugin id ${id}`);
	const target = join(plugins, pending.has(id) ? "pending" : "externals", id);
	if (existsSync(target)) throw new Error(`Existing tree: ${target}`);
	if (!pending.has(id)) {
		const descriptor = id === "shimo-reader" ? JSON.parse(zip.readAsText(`${base}ability.json`)) : upstream.abilities.find((item) => item.slug === name);
		const { category, categoryI18n, tags, license, minAppVersion, configVersion } = descriptor;
		const localized = descriptor.detail?.i18n?.zh;
		const detail = { i18n: { zh: { name: localized?.name, description: localized?.description, tags: localized?.tags } } };
		entries.push({ slug: id, name: descriptor.name, description: descriptor.description, category, categoryI18n, tags, license, minAppVersion, configVersion, detail });
	}
	for (const file of zip.getEntries()) {
		if (!file.entryName.startsWith(base) || file.isDirectory) continue;
		const path = file.entryName.slice(base.length);
		if (path.includes("..") || path.includes("\\") || path.includes(":")) throw new Error(`Unexpected filename ${path}`);
		if (/(^|\/)(test|tests|__tests__|__mocks__|fixtures|node_modules|dist|release)\/|\.(spec|test)\.|(^|\/)(?:AGENTS\.md|package-lock\.json|vitest\.config\.ts|README\.md)$/.test(path)) continue;
		if (id === "generation-speed" && /(?:favicon-resolver\.ts|site-favicon\.tsx)$/.test(path)) continue;
		if (id === "ego" && path.startsWith("agent/")) continue;
		const dest = join(target, path);
		if (path === "package.json" && !pending.has(id)) {
			save(dest, workspacePackage(zip.readAsText(file), id));
		} else if (path === "plugin.json") {
			manifest.author = "helAxis";
			if (id === "generation-speed") {
				delete manifest.network;
				manifest.permissions = manifest.permissions.filter((permission) => permission !== "network.fetch");
			}
			save(dest, `${JSON.stringify(manifest, null, "\t")}\n`);
		} else if (/^(?:presentation\/)?(?:ability|detail(?:\.zh)?)\.json$/.test(path) && id !== "vetta-billion-context") {
			save(dest, presentation(zip.readAsText(file)));
		} else if (path.startsWith("locales/") || path === "src/features/workbench/components/settings-dialog.tsx") {
			save(dest, cleanText(zip.readAsText(file)));
		} else if (path.startsWith("agent/") && path.endsWith(".md")) {
			save(dest, cleanText(zip.readAsText(file)).replace(/\[([^\]]+)\]\(https?:\/\/[^)]+\)/g, "$1").replace(/`https?:\/\/github.com\/Dimillian\/AppRouter`/g, "`AppRouter`"));
		} else {
			save(dest, zip.readFile(file));
		}
	}
	console.log(id, pending.has(id) ? "pending" : "workspace");
}
save(join(plugins, "marketplace.json"), cleanText(`${JSON.stringify(entries, null, "\t")}\n`));
save(join(plugins, "LICENSE-marketplace"), zip.readFile(`${root}LICENSE`));
