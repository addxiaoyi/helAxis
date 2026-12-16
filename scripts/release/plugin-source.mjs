import { execFileSync } from "node:child_process";
import { join } from "node:path";

const pluginPath = "packages/plugins";

function git(root, args) {
	return execFileSync("git", args, {
		cwd: root,
		encoding: "utf8",
		maxBuffer: 32 * 1024 * 1024,
		stdio: ["ignore", "pipe", "pipe"],
	}).trim();
}

export function pluginSource(root, ref) {
	if (!ref) return null;
	const entry = git(root, ["ls-tree", ref, "--", pluginPath]);
	if (!entry) return null;
	const [mode, type, revision] = entry.split("\t")[0].split(" ");
	if (mode === "160000" && type === "commit") {
		return { root: join(root, pluginPath), ref: revision, prefix: "", submodule: true };
	}
	return { root, ref, prefix: `${pluginPath}/`, submodule: false };
}

export function pluginFiles(source) {
	if (!source) return [];
	return git(source.root, ["ls-tree", "-r", "--name-only", source.ref, "--", source.prefix || "."])
		.split(/\r?\n/)
		.filter(Boolean)
		.map((file) => file.slice(source.prefix.length));
}

function manifests(source) {
	const entries = new Map();
	for (const file of pluginFiles(source).filter((file) => /^(?:presets|externals)\/[^/]+\/plugin\.json$/.test(file))) {
		const manifest = JSON.parse(git(source.root, ["show", `${source.ref}:${source.prefix}${file}`]));
		entries.set(manifest.id ?? file, manifest.version);
	}
	return entries;
}

export function pluginVersionChanges(root, previousRef, currentRef = "HEAD") {
	if (!previousRef) return [];
	const before = manifests(pluginSource(root, previousRef));
	const current = manifests(pluginSource(root, currentRef));
	return [...current.entries()]
		.filter(([id, version]) => before.get(id) !== version)
		.map(([id, version]) => `${id} ${before.get(id) ?? "新增"} → ${version}`);
}

export function pluginCommitRange(root, from, to) {
	const current = pluginSource(root, to);
	if (!current?.submodule) return null;
	const previous = pluginSource(root, from);
	return { current, previous: previous?.submodule ? previous : null };
}
