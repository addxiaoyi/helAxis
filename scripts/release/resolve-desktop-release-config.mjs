import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

/**
 * Resolve the publisher-hosted desktop distribution configuration.
 *
 * Precedence for a workflow_dispatch run:
 *   form input (when not empty / not "default") → Environment/repo vars → built-in default
 * Tag / other events ignore form inputs so a production tag cannot be steered by stale UI state.
 *
 * Secrets never belong here. This module only resolves non-secret build and publish settings.
 */

const CHANNELS = new Set(["default", "stable", "test"]);
const FLAGS = new Set(["true", "false"]);
const CHANNEL_SEGMENTS = new Set(["stable", "test", "beta", "prod", "production"]);
const VERSION_PATTERN = /^\d+\.\d+\.\d+$/;

/**
 * @param {unknown} value
 * @returns {string}
 */
export function normalizeToken(value) {
	if (value == null) return "";
	if (typeof value === "boolean") return value ? "true" : "false";
	return String(value).trim();
}

/**
 * @param {...unknown} values
 * @returns {string}
 */
export function firstExplicit(...values) {
	for (const value of values) {
		const token = normalizeToken(value);
		if (token && token !== "default") return token;
	}
	return "";
}

/**
 * @param {string} value
 * @param {string} nextSegment
 */
export function replaceLastPathSegment(value, nextSegment) {
	const trimmed = normalizeToken(value);
	if (!trimmed) return "";
	try {
		const url = new URL(trimmed);
		const parts = url.pathname.split("/").filter(Boolean);
		if (parts.length === 0) return trimmed;
		const last = parts.at(-1) ?? "";
		if (!CHANNEL_SEGMENTS.has(last.toLowerCase())) return trimmed;
		parts[parts.length - 1] = nextSegment;
		url.pathname = `/${parts.join("/")}`;
		return url.toString().replace(/\/$/, "");
	} catch {
		const parts = trimmed.split("/").filter((part, index) => part.length > 0 || index === 0);
		if (parts.length === 0) return trimmed;
		const last = parts.at(-1) ?? "";
		if (!CHANNEL_SEGMENTS.has(last.toLowerCase())) return trimmed;
		parts[parts.length - 1] = nextSegment;
		return parts.join("/");
	}
}

/**
 * @param {string} flag
 * @param {string} name
 */
function parseFlag(flag, name) {
	if (!flag) return "";
	if (!FLAGS.has(flag)) {
		throw new Error(`${name} must be true, false, or default (received ${JSON.stringify(flag)})`);
	}
	return flag;
}

/**
 * @param {object} request
 * @param {string} [request.eventName]
 * @param {string} [request.refType]
 * @param {Record<string, unknown>} [request.inputs]
 * @param {Record<string, unknown>} [request.vars]
 */
export function resolveDesktopReleaseConfig(request = {}) {
	const eventName = normalizeToken(request.eventName) || "workflow_dispatch";
	const refType = normalizeToken(request.refType);
	const inputs = request.inputs ?? {};
	const vars = request.vars ?? {};
	const acceptInputs = eventName === "workflow_dispatch";

	const pick = (inputKey, varKeys, fallback = "") => {
		const inputValue = acceptInputs ? inputs[inputKey] : "";
		const varValues = (Array.isArray(varKeys) ? varKeys : [varKeys]).map((key) => vars[key]);
		return firstExplicit(inputValue, ...varValues) || fallback;
	};

	const speechInput = parseFlag(pick("speech_input", "VETTA_SPEECH_INPUT_ENABLED"), "speech_input");

	const channel = pick("channel", "VETTA_RELEASE_CHANNEL", "default");
	if (!CHANNELS.has(channel)) {
		throw new Error(`channel must be default, stable, or test (received ${JSON.stringify(channel)})`);
	}
	if (eventName !== "workflow_dispatch" && channel === "test") {
		throw new Error("the test channel is only available through workflow_dispatch");
	}
	const buildVersion = pick("build_version", "VETTA_TEST_BUILD_VERSION");
	if (buildVersion && channel !== "test") {
		throw new Error("build_version is only allowed for the test channel");
	}
	if (buildVersion && !VERSION_PATTERN.test(buildVersion)) {
		throw new Error(`build_version must be a semantic desktop version (received ${JSON.stringify(buildVersion)})`);
	}
	const shouldPublish =
		(eventName === "push" && refType === "tag") ||
		(eventName === "workflow_dispatch" && (channel === "test" || channel === "stable"));

	const tenant = pick("tenant", "VETTA_TENANT");
	const notes = acceptInputs ? normalizeToken(inputs.notes).replaceAll(/\s+/g, " ") : "";

	let updateUrl = pick("update_url", "VETTA_UPDATE_URL");
	let r2Bucket = pick("r2_bucket", "VETTA_R2_BUCKET");
	let r2Prefix = pick("r2_prefix", "VETTA_R2_PREFIX");

	if (channel === "test") {
		updateUrl = firstExplicit(acceptInputs ? inputs.update_url : "", vars.VETTA_UPDATE_URL_TEST, replaceLastPathSegment(updateUrl, "test"), updateUrl);
		r2Prefix = firstExplicit(acceptInputs ? inputs.r2_prefix : "", vars.VETTA_R2_PREFIX_TEST, replaceLastPathSegment(r2Prefix, "test"), r2Prefix);
	} else if (channel === "stable") {
		updateUrl = firstExplicit(acceptInputs ? inputs.update_url : "", vars.VETTA_UPDATE_URL_STABLE, updateUrl);
		r2Prefix = firstExplicit(acceptInputs ? inputs.r2_prefix : "", vars.VETTA_R2_PREFIX_STABLE, r2Prefix);
	}
	if (shouldPublish && !r2Bucket) {
		throw new Error("VETTA_R2_BUCKET is required for a release; configure your own release bucket");
	}
	if (shouldPublish && !updateUrl) {
		throw new Error("VETTA_UPDATE_URL is required for a release; configure your own update feed");
	}

	return {
		buildVersion,
		channel,
		notes,
		r2Bucket,
		r2Prefix,
		shouldPublish,
		speechInput,
		tenant,
		updateProvider: updateUrl ? "generic" : "",
		updateUrl,
	};
}

/**
 * @param {ReturnType<typeof resolveDesktopReleaseConfig>} config
 */
export function toWorkflowOutput(config) {
	return [
		`build_version=${config.buildVersion}`,
		`channel=${config.channel}`,
		`notes=${config.notes}`,
		`r2_bucket=${config.r2Bucket}`,
		`r2_prefix=${config.r2Prefix}`,
		`should_publish=${config.shouldPublish}`,
		`speech_input=${config.speechInput}`,
		`tenant=${config.tenant}`,
		`update_provider=${config.updateProvider}`,
		`update_url=${config.updateUrl}`,
	].join("\n");
}

/**
 * @param {ReturnType<typeof resolveDesktopReleaseConfig>} config
 */
export function toWorkflowEnv(config) {
	const entries = [
		["VETTA_DESKTOP_BUILD_VERSION", config.buildVersion],
		["VETTA_RELEASE_PUBLISH", config.shouldPublish ? "true" : "false"],
		["VETTA_TENANT", config.tenant],
		["VETTA_SPEECH_INPUT_ENABLED", config.speechInput],
		["VETTA_UPDATE_PROVIDER", config.updateProvider],
		["VETTA_UPDATE_URL", config.updateUrl],
		["VETTA_R2_BUCKET", config.r2Bucket],
		["VETTA_R2_PREFIX", config.r2Prefix],
	];
	return entries
		.filter(([, value]) => value !== "")
		.map(([key, value]) => `${key}=${value}`)
		.join("\n");
}

/**
 * @param {ReturnType<typeof resolveDesktopReleaseConfig>} config
 */
export function toSummaryMarkdown(config) {
	const rows = [
		["build_version", config.buildVersion || "(package version)"],
		["channel", config.channel],
		["tenant", config.tenant || "(unset)"],
		["speech_input", config.speechInput || "(unset)"],
		["should_publish", config.shouldPublish ? "true" : "false"],
		["update_provider", config.updateProvider],
		["update_url", config.updateUrl || "(unset)"],
		["r2_bucket", config.r2Bucket || "(unset)"],
		["r2_prefix", config.r2Prefix || "(unset)"],
	];
	const body = rows.map(([key, value]) => `| ${key} | \`${value}\` |`).join("\n");
	const notes = config.notes ? `\n\nNotes: ${config.notes}` : "";
	return `### Desktop release config\n\n| Key | Value |\n| --- | --- |\n${body}${notes}\n`;
}

function readRequestFromEnv(env = process.env) {
	return {
		eventName: env.EVENT_NAME,
		refType: env.REF_TYPE,
		inputs: {
			build_version: env.INPUT_BUILD_VERSION,
			channel: env.INPUT_CHANNEL,
			notes: env.INPUT_NOTES,
			r2_bucket: env.INPUT_R2_BUCKET,
			r2_prefix: env.INPUT_R2_PREFIX,
			speech_input: env.INPUT_SPEECH_INPUT,
			tenant: env.INPUT_TENANT,
			update_url: env.INPUT_UPDATE_URL,
		},
		vars: {
			VETTA_TEST_BUILD_VERSION: env.VAR_TEST_BUILD_VERSION,
			VETTA_R2_BUCKET: env.VAR_R2_BUCKET,
			VETTA_R2_PREFIX: env.VAR_R2_PREFIX,
			VETTA_R2_PREFIX_STABLE: env.VAR_R2_PREFIX_STABLE,
			VETTA_R2_PREFIX_TEST: env.VAR_R2_PREFIX_TEST,
			VETTA_RELEASE_CHANNEL: env.VAR_RELEASE_CHANNEL,
			VETTA_SPEECH_INPUT_ENABLED: env.VAR_SPEECH_INPUT,
			VETTA_TENANT: env.VAR_TENANT,
			VETTA_UPDATE_URL: env.VAR_UPDATE_URL,
			VETTA_UPDATE_URL_STABLE: env.VAR_UPDATE_URL_STABLE,
			VETTA_UPDATE_URL_TEST: env.VAR_UPDATE_URL_TEST,
		},
	};
}

function readConfigFromOutputs(env = process.env) {
	return {
		buildVersion: normalizeToken(env.OUTPUT_BUILD_VERSION),
		channel: normalizeToken(env.OUTPUT_CHANNEL) || "default",
		notes: normalizeToken(env.OUTPUT_NOTES),
		r2Bucket: normalizeToken(env.OUTPUT_R2_BUCKET),
		r2Prefix: normalizeToken(env.OUTPUT_R2_PREFIX),
		shouldPublish: normalizeToken(env.OUTPUT_SHOULD_PUBLISH) === "true",
		speechInput: normalizeToken(env.OUTPUT_SPEECH_INPUT),
		tenant: normalizeToken(env.OUTPUT_TENANT),
		updateProvider: normalizeToken(env.OUTPUT_UPDATE_PROVIDER),
		updateUrl: normalizeToken(env.OUTPUT_UPDATE_URL),
	};
}

function main(argv = process.argv.slice(2), env = process.env, io = console) {
	const exportEnv = argv.includes("--export-env");
	const workflowOutput = argv.includes("--workflow-output");
	const fromOutputs = argv.includes("--from-outputs");
	const summary = argv.includes("--summary");
	const config = fromOutputs ? readConfigFromOutputs(env) : resolveDesktopReleaseConfig(readRequestFromEnv(env));

	if (exportEnv) {
		const text = toWorkflowEnv(config);
		if (text) io.log(text);
		return;
	}
	if (workflowOutput) {
		io.log(toWorkflowOutput(config));
		return;
	}
	if (summary) {
		io.log(toSummaryMarkdown(config));
		return;
	}
	io.log(JSON.stringify(config, null, 2));
}

function isExecutedDirectly() {
	const invoked = process.argv[1];
	if (!invoked) return false;
	return fileURLToPath(import.meta.url).toLowerCase() === resolve(invoked).toLowerCase();
}

if (isExecutedDirectly()) {
	try {
		main();
	} catch (error) {
		console.error(error instanceof Error ? error.message : error);
		process.exitCode = 1;
	}
}
