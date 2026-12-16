import { describe, expect, it } from "vitest";
import {
	firstExplicit,
	replaceLastPathSegment,
	resolveDesktopReleaseConfig,
	toWorkflowEnv,
	toWorkflowOutput,
} from "./resolve-desktop-release-config.mjs";

describe("firstExplicit", () => {
	it("skips empty, default, and whitespace tokens", () => {
		expect(firstExplicit("", "default", "  ", "true")).toBe("true");
	});
});

describe("replaceLastPathSegment", () => {
	it("rewrites a URL channel segment", () => {
		expect(replaceLastPathSegment("https://releases.example.com/desktop/stable", "test")).toBe(
			"https://releases.example.com/desktop/test",
		);
	});

	it("rewrites a plain prefix", () => {
		expect(replaceLastPathSegment("desktop/stable", "test")).toBe("desktop/test");
	});

	it("leaves unrelated paths alone", () => {
		expect(replaceLastPathSegment("desktop/artifacts", "test")).toBe("desktop/artifacts");
	});
});

describe("resolveDesktopReleaseConfig", () => {
	it("defaults a fork tag to self-hosted object storage", () => {
		const config = resolveDesktopReleaseConfig({
			eventName: "push",
			refType: "tag",
			vars: { VETTA_R2_BUCKET: "release-bucket", VETTA_UPDATE_URL: "https://updates.example.com/desktop/stable" },
		});

		expect(config).toMatchObject({
			channel: "default",
			r2Bucket: "release-bucket",
			shouldPublish: true,
			updateProvider: "generic",
			updateUrl: "https://updates.example.com/desktop/stable",
		});
	});

	it("uses only Environment and repository variables on a tag", () => {
		const config = resolveDesktopReleaseConfig({
			eventName: "push",
				inputs: { channel: "test", update_url: "https://updates.example.com/desktop/test" },
			vars: {
				VETTA_RELEASE_CHANNEL: "stable",
				VETTA_R2_BUCKET: "release-bucket",
				VETTA_R2_PREFIX: "desktop/stable",
				VETTA_UPDATE_URL: "https://updates.example.com/desktop/stable",
			},
		});

		expect(config).toMatchObject({
			channel: "stable",
			shouldPublish: true,
			updateProvider: "generic",
			updateUrl: "https://updates.example.com/desktop/stable",
		});
	});

	it("lets workflow dispatch inputs override configuration variables", () => {
		const config = resolveDesktopReleaseConfig({
			eventName: "workflow_dispatch",
				inputs: {
				channel: "test",
				update_url: "https://test.example.com/desktop/stable",
				r2_prefix: "desktop/stable",
			},
			vars: {
				VETTA_RELEASE_CHANNEL: "stable",
				VETTA_R2_BUCKET: "release-bucket",
				VETTA_R2_PREFIX: "desktop/stable",
				VETTA_UPDATE_URL: "https://updates.example.com/desktop/stable",
			},
		});

		expect(config.channel).toBe("test");
		expect(config.updateUrl).toBe("https://test.example.com/desktop/stable");
		expect(config.r2Prefix).toBe("desktop/test");
	});

	it("marks only tag pushes and explicit stable or test dispatches for publication", () => {
		expect(resolveDesktopReleaseConfig({ eventName: "workflow_dispatch", inputs: { channel: "stable" } })).toMatchObject({
			shouldPublish: true,
		});
		expect(resolveDesktopReleaseConfig({ eventName: "workflow_dispatch", inputs: { channel: "test" } })).toMatchObject({
			shouldPublish: true,
		});
		expect(resolveDesktopReleaseConfig({ eventName: "workflow_dispatch", inputs: { channel: "default" } })).toMatchObject({
			shouldPublish: false,
		});
		expect(resolveDesktopReleaseConfig({ eventName: "push", refType: "branch", vars: {} })).toMatchObject({
			shouldPublish: false,
		});
	});

	it("rejects invalid channels and version overrides", () => {
		expect(() => resolveDesktopReleaseConfig({ inputs: { channel: "nightly" } })).toThrow(/channel must be/);
		expect(() => resolveDesktopReleaseConfig({ inputs: { channel: "stable", build_version: "0.5.47" } })).toThrow(
			/only allowed for the test channel/,
		);
		expect(() => resolveDesktopReleaseConfig({ inputs: { channel: "test", build_version: "0.5" } })).toThrow(
			/semantic desktop version/,
		);
		expect(() => resolveDesktopReleaseConfig({ eventName: "push", vars: { VETTA_RELEASE_CHANNEL: "test" } })).toThrow(
			/only available through workflow_dispatch/,
		);
	});

	it("prefers dedicated test feed and prefix variables", () => {
		const config = resolveDesktopReleaseConfig({
			eventName: "workflow_dispatch",
			inputs: { channel: "test" },
			vars: {
				VETTA_R2_BUCKET: "release-bucket",
				VETTA_R2_PREFIX: "desktop/stable",
				VETTA_R2_PREFIX_TEST: "desktop/candidates",
				VETTA_UPDATE_URL: "https://updates.example.com/desktop/stable",
				VETTA_UPDATE_URL_TEST: "https://test.example.com/desktop/candidates",
			},
		});

		expect(config.updateUrl).toBe("https://test.example.com/desktop/candidates");
		expect(config.r2Prefix).toBe("desktop/candidates");
	});

	it("requires a bucket and feed before publishing", () => {
		expect(() => resolveDesktopReleaseConfig({ eventName: "push", refType: "tag" })).toThrow(/VETTA_R2_BUCKET/);
		expect(() => resolveDesktopReleaseConfig({
			eventName: "push",
			refType: "tag",
			vars: { VETTA_R2_BUCKET: "release-bucket" },
		})).toThrow(/VETTA_UPDATE_URL/);
	});

	it("forwards only configured values to workflow environments", () => {
		const config = resolveDesktopReleaseConfig({
			eventName: "workflow_dispatch",
			inputs: {
				channel: "test",
				build_version: "0.5.47",
				notes: "candidate build",
			},
			vars: {
				VETTA_R2_BUCKET: "release-bucket",
				VETTA_R2_PREFIX: "desktop/test",
				VETTA_UPDATE_URL: "https://updates.example.com/desktop/test",
			},
		});

		expect(toWorkflowEnv(config)).toContain("VETTA_UPDATE_PROVIDER=generic");
		expect(toWorkflowEnv(config)).toContain("VETTA_UPDATE_URL=https://updates.example.com/desktop/test");
		expect(toWorkflowEnv(config)).toContain("VETTA_DESKTOP_BUILD_VERSION=0.5.47");
		expect(toWorkflowOutput(config)).toContain("should_publish=true");
		expect(toWorkflowOutput(config)).toContain("notes=candidate build");
		expect(toWorkflowEnv(config)).not.toContain("VETTA_OPEN_MARKETPLACE_REPOSITORY=");
	});
});
