import assert from "node:assert/strict";
import test from "node:test";
import { resolveUpdatePublishConfig } from "./resolve-update-publish-config.mjs";

test("leaves updates disabled when a source is omitted", () => {
	assert.equal(resolveUpdatePublishConfig({}), undefined);
});

test("allows an explicit update URL to override the stable default", () => {
	assert.deepEqual(
		resolveUpdatePublishConfig({
			VETTA_UPDATE_URL: "https://releases.example.com/desktop/test/",
		}),
		{
			provider: "generic",
			url: "https://releases.example.com/desktop/test",
			useMultipleRangeRequest: true,
		},
	);
});

test("rejects an unsupported update provider", () => {
	assert.throws(() => resolveUpdatePublishConfig({ VETTA_UPDATE_PROVIDER: "none" }), /use generic/);
});

test("rejects GitHub release updates", () => {
	assert.throws(
		() => resolveUpdatePublishConfig({ VETTA_UPDATE_PROVIDER: "github" }),
		/unsupported VETTA_UPDATE_PROVIDER=github/,
	);
});
