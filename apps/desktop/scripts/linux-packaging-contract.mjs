export const LINUX_RELEASE_TARGETS = Object.freeze(["AppImage", "deb", "rpm"]);

export const LINUX_RELEASE_EXTENSIONS = Object.freeze([".AppImage", ".deb", ".rpm"]);

const LINUX_PACKAGE_ENV_KEYS = Object.freeze({
	homepage: "VETTA_HOMEPAGE_URL",
	maintainerEmail: "VETTA_MAINTAINER_EMAIL",
});

export const LINUX_PACKAGE_METADATA = Object.freeze({
	author: Object.freeze({
		name: "helAxis",
	}),
	license: "Apache-2.0",
	vendor: "helAxis",
});

export function resolveLinuxPackageMetadata(env = process.env) {
	const homepage = env[LINUX_PACKAGE_ENV_KEYS.homepage]?.trim();
	if (!homepage) throw new Error(`${LINUX_PACKAGE_ENV_KEYS.homepage} is required for Linux packages`);
	let homepageUrl;
	try {
		homepageUrl = new URL(homepage);
	} catch {
		throw new Error(`${LINUX_PACKAGE_ENV_KEYS.homepage} must be a valid HTTPS URL`);
	}
	if (homepageUrl.protocol !== "https:" || homepageUrl.username || homepageUrl.password) {
		throw new Error(`${LINUX_PACKAGE_ENV_KEYS.homepage} must be an HTTPS URL without credentials`);
	}
	if (homepageUrl.hostname === "github.com" || homepageUrl.hostname.endsWith(".github.com") || homepageUrl.hostname.endsWith(".github.io")) {
		throw new Error(`${LINUX_PACKAGE_ENV_KEYS.homepage} must be a distributor-owned website, not GitHub`);
	}

	const maintainerEmail = env[LINUX_PACKAGE_ENV_KEYS.maintainerEmail]?.trim();
	if (!maintainerEmail) throw new Error(`${LINUX_PACKAGE_ENV_KEYS.maintainerEmail} is required for Linux packages`);
	if (!/^[^\s<>@]+@[^\s<>@]+\.[^\s<>@]+$/.test(maintainerEmail)) {
		throw new Error(`${LINUX_PACKAGE_ENV_KEYS.maintainerEmail} must be a valid email address`);
	}

	return {
		author: { name: LINUX_PACKAGE_METADATA.author.name, email: maintainerEmail },
		homepage: homepageUrl.toString(),
		maintainer: `${LINUX_PACKAGE_METADATA.vendor} <${maintainerEmail}>`,
	};
}
