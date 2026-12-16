function requireValue(env, key, provider) {
	const value = env[key]?.trim();
	if (!value) {
		throw new Error(`[update-publish] ${key} is required when VETTA_UPDATE_PROVIDER=${provider}`);
	}
	return value;
}

function normalizeHttpUrl(rawUrl) {
	const url = new URL(rawUrl);
	if (url.protocol !== "https:" && url.protocol !== "http:") {
		throw new Error("[update-publish] VETTA_UPDATE_URL must use http or https");
	}
	return url.toString().replace(/\/+$/, "");
}

export function resolveUpdatePublishConfig(env = process.env) {
	const configuredProvider = env.VETTA_UPDATE_PROVIDER?.trim().toLowerCase();
	const provider = configuredProvider || (env.VETTA_UPDATE_URL?.trim() ? "generic" : undefined);
	if (!provider) return undefined;
	if (provider !== "generic") throw new Error(`[update-publish] unsupported VETTA_UPDATE_PROVIDER=${provider}; use generic`);
	return {
		provider: "generic",
		url: normalizeHttpUrl(requireValue(env, "VETTA_UPDATE_URL", provider)),
		useMultipleRangeRequest: true,
	};
}
