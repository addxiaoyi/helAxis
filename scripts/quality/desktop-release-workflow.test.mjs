import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const workflow = readFileSync(join(import.meta.dirname, "../../.github/workflows/desktop-release.yml"), "utf8");
const packagedWorkflow = readFileSync(
	join(import.meta.dirname, "../../.github/workflows/desktop-packaged.yml"),
	"utf8",
);
const upgradeWorkflow = readFileSync(
	join(import.meta.dirname, "../../.github/workflows/desktop-upgrade-e2e.yml"),
	"utf8",
);

const require = createRequire(join(import.meta.dirname, "../../apps/desktop/package.json"));
const { parse } = require("yaml");
const jobs = parse(workflow).jobs;
const packagedJobs = parse(packagedWorkflow).jobs;
function actionSteps(name) {
	return parse(readFileSync(join(import.meta.dirname, `../../.github/actions/${name}/action.yml`), "utf8")).runs.steps;
}

describe("Desktop release workflow contracts", () => {
	it("downloads packaging inputs directly instead of restoring Actions caches", () => {
		expect(actionSteps("install-bun-dependencies").some((step) => step.uses?.startsWith("actions/cache"))).toBe(
			false,
		);
		expect(workflow).not.toContain("actions/cache");
		expect(workflow).not.toContain("desktop-download-cache");
		expect(workflow).not.toContain("prepare-desktop-resources");
		for (const job of [jobs.quality, jobs.build]) {
			const setupGo = job.steps.find((step) => step.uses === "actions/setup-go@v5");
			expect(setupGo.with.cache).toBe(false);
		}
	});

	it("publishes each platform's installers as soon as it is built", () => {
		expect(jobs.build.strategy["fail-fast"]).toBe(false);
		expect(Object.keys(jobs)).toEqual(["prepare", "quality", "build", "android", "promote"]);
		expect(workflow).not.toContain("release-build-");
		expect(workflow).not.toContain("test:e2e:packaged");
		expect(workflow).not.toContain("merge:updates:mac");
		const buildSteps = jobs.build.steps;
		const index = (name) => buildSteps.findIndex((step) => step.name === name);
		const build = index("Build updater artifacts");
		const verify = index("Verify updater artifacts");
		const verifyLinuxPackages = index("Verify Linux package publisher metadata");
		const rename = index("Name macOS update metadata per architecture");
		const renameWindows = index("Name Windows update metadata per architecture");
		const upload = index("Upload installers and update metadata as a private workflow artifact");
		expect(build).toBeLessThan(verify);
		expect(verifyLinuxPackages).toBeGreaterThan(verify);
		expect(verifyLinuxPackages).toBeLessThan(rename);
		expect(buildSteps[verifyLinuxPackages].if).toContain("runner.os == 'Linux'");
		expect(buildSteps[verifyLinuxPackages].run).toBe("node scripts/verify-linux-packages.mjs");
		expect(buildSteps[verifyLinuxPackages].env.VETTA_HOMEPAGE_URL).toBe("$" + "{{ vars.VETTA_HOMEPAGE_URL }}");
		expect(buildSteps[verifyLinuxPackages].env.VETTA_MAINTAINER_EMAIL).toBe(
			"$" + "{{ vars.VETTA_MAINTAINER_EMAIL }}",
		);
		expect(verify).toBeLessThan(rename);
		expect(rename).toBeLessThan(upload);
		expect(verify).toBeLessThan(renameWindows);
		expect(renameWindows).toBeLessThan(upload);
		expect(buildSteps[renameWindows].run).toContain("latest-win-$" + "{{ matrix.winArch }}.yml");
		expect(buildSteps[upload].if).toContain("needs.prepare.outputs.should-publish != 'true'");
		expect(buildSteps[upload].with.name).toBe("desktop-$" + "{{ matrix.platform }}");
		expect(buildSteps[verify].if).toContain("runner.os != 'Windows'");
		expect(jobs.build.permissions).toEqual({ contents: "read" });
	});

	// 构建任务只上传安装包与暂存清单；清单上线集中在 desktop-promote。
	it("never publishes update metadata from a platform build", () => {
		const buildSteps = jobs.build.steps;
		const r2 = buildSteps.find((step) => step.name === "Publish installers to R2 and stage update metadata");
		expect(r2.if).toContain("needs.prepare.outputs.should-publish == 'true'");
		expect(r2.run).toBe("node scripts/publish-update-artifacts-r2.mjs --stage-metadata");
		expect(workflow).not.toContain("publish:updates:r2");
		expect(workflow).not.toContain("verify-update-feed");
		expect(workflow).not.toContain("gh release");
		expect(workflow).not.toContain("publish-github-installers");
	});

	// 上线清单会让用户开始收到新版本：全部平台成功后自动调用，也保留手动入口，
	// 并与构建使用同一套 R2 目标解析。
	it("promotes staged update metadata through one reusable workflow", () => {
		const promote = parse(
			readFileSync(join(import.meta.dirname, "../../.github/workflows/desktop-promote.yml"), "utf8"),
		);
		expect(Object.keys(promote.on).sort()).toEqual(["workflow_call", "workflow_dispatch"]);
		for (const trigger of ["workflow_call", "workflow_dispatch"]) {
			expect(promote.on[trigger].inputs.version.required).toBe(true);
			expect(promote.on[trigger].inputs.dry_run.default).toBe(false);
		}
		expect(promote.jobs.promote.concurrency.group).toBe("desktop-promote-$" + "{{ inputs.channel }}");
		const steps = promote.jobs.promote.steps;
		const resolve = steps.find((step) => step.name === "Resolve R2 update target");
		expect(resolve.env.INPUT_CHANNEL).toBe("$" + "{{ inputs.channel }}");
		expect(resolve.env.VAR_RELEASE_CHANNEL).toBe("$" + "{{ vars.VETTA_RELEASE_CHANNEL }}");
		expect(resolve.run).toContain("resolve-desktop-release-config.mjs --export-env");
		const run = steps.find((step) => step.name === "Promote staged update metadata");
		expect(run.run).toContain("node scripts/promote-update-metadata-r2.mjs");
		expect(run.run).toContain("--dry-run");
		expect(promote.permissions).toEqual({ contents: "read" });
		expect(JSON.stringify(steps)).not.toContain("github.token");
		expect(JSON.stringify(promote)).not.toContain("github.event.inputs");
	});

	it("promotes automatically only after every platform build succeeds", () => {
		expect(jobs.promote.needs).toEqual(["prepare", "build"]);
		expect(jobs.promote.uses).toBe("./.github/workflows/desktop-promote.yml");
		expect(jobs.promote.if).toContain("needs.prepare.outputs.should-publish == 'true'");
		expect(jobs.promote.if).toContain("needs.prepare.outputs.should-publish == 'true'");
		expect(jobs.promote.if).toContain("github.event.inputs.auto_promote != 'false'");
		expect(jobs.promote.if).not.toContain("always()");
		expect(jobs.promote.if).not.toContain("failure()");
		expect(jobs.promote.with.version).toBe("$" + "{{ needs.prepare.outputs.release-version }}");
		expect(jobs.promote.with.channel).toBe("$" + "{{ needs.prepare.outputs.channel }}");
		expect(jobs.promote.secrets).toBe("inherit");
		expect(jobs.promote.permissions).toEqual({ contents: "read" });
		expect(parse(workflow).on.workflow_dispatch.inputs.auto_promote.default).toBe(true);
	});

	it("keeps installers and the Android APK in private Actions artifacts", () => {
		const desktopArtifact = jobs.build.steps.find(
			(step) => step.name === "Upload installers and update metadata as a private workflow artifact",
		);
		expect(desktopArtifact.with.name).toBe("desktop-$" + "{{ matrix.platform }}");
		expect(desktopArtifact.with["retention-days"]).toBe(30);
		const androidArtifact = jobs.android.steps.find(
			(step) => step.name === "Upload signed APK as a private workflow artifact",
		);
		expect(androidArtifact.with.name).toBe("apk");
		expect(androidArtifact.with["retention-days"]).toBe(30);
		expect(workflow).not.toContain("gh release");
		expect(workflow).not.toContain("release upload");
	});

	it("runs quality and packaging tests before the platform matrix", () => {
		expect(workflow).toContain("  quality:");
		expect(workflow).toMatch(/run: bun run check:full\r?\n/);
		expect(workflow).toContain("run: bun run test:quality");
		expect(workflow).toContain("run: bun run verify:desktop:contracts");
		expect(workflow).toContain("run: bun run test:desktop:packaging");
		expect(workflow).toContain("needs: [prepare, quality]");
	});

	it("downloads and verifies the pinned Windows sandbox release before packaging", () => {
		const sandboxSteps = actionSteps("prepare-windows-sandbox");
		expect(sandboxSteps).toHaveLength(1);
		const [download] = sandboxSteps;
		expect(download.env.SANDBOX_REPOSITORY).toBe("$" + "{{ github.repository_owner }}/codex");
		expect(download.env.SANDBOX_TAG).toMatch(/^vetta-sandbox-v\d+\.\d+\.\d+$/);
		expect(download.env.SANDBOX_COMMIT).toMatch(/^[0-9a-f]{40}$/);
		expect(download.env.SANDBOX_ARCHIVE_SHA256).toMatch(/^[0-9a-f]{64}$/);
		expect(download.run).toContain("SHA-256 mismatch");
		expect(download.run).toContain("$manifest.commit -ne $env:SANDBOX_COMMIT");
		expect(download.run).toContain("--capabilities --json");
		expect(JSON.stringify(sandboxSteps)).not.toMatch(/cargo|rust-toolchain|actions\/checkout/);

		for (const buildSteps of [jobs.build.steps, packagedJobs.smoke.steps]) {
			const sandbox = buildSteps.findIndex((step) => step.uses === "./.github/actions/prepare-windows-sandbox");
			expect(sandbox).toBeGreaterThanOrEqual(0);
			expect(buildSteps[sandbox].if).toBe("runner.os == 'Windows'");
			expect(sandbox).toBeLessThan(buildSteps.findIndex((step) => step.name === "Set up Bun"));
		}
	});

	it("keeps the pull-request packaged E2E matrix cross-platform", () => {
		expect(packagedWorkflow).toContain("runner: windows-latest");
		expect(packagedWorkflow).toContain("runner: macos-latest");
		expect(packagedWorkflow).toContain("runner: ubuntu-latest");
		expect(packagedWorkflow).toContain("bun run test:e2e:packaged");
		expect(packagedWorkflow).toContain("xvfb-run --auto-servernum");
	});

	it("installs Linux bubblewrap build dependencies in packaged and release builds", () => {
		for (const workflowSource of [packagedWorkflow, workflow]) {
			expect(workflowSource).toContain("Install Linux packaging dependencies");
			expect(workflowSource).toContain("if: runner.os == 'Linux'");
			expect(workflowSource).toContain("build-essential libcap-dev meson ninja-build pkg-config xz-utils");
		}
	});

	it("builds and uploads all Linux release formats", () => {
		expect(workflow).toContain("command: dist:linux");
		expect(workflow).toContain("pkg-config xz-utils rpm");
		expect(workflow).toContain("apps/desktop/release/*.AppImage");
		expect(workflow).toContain("apps/desktop/release/*.deb");
		expect(workflow).toContain("apps/desktop/release/*.rpm");
	});

	it("keeps pull-request Linux packaging on the AppImage smoke target", () => {
		expect(packagedWorkflow).toContain("command: dist:linux:test");
		const desktopPackage = JSON.parse(
			readFileSync(join(import.meta.dirname, "../../apps/desktop/package.json"), "utf8"),
		);
		expect(desktopPackage.scripts["dist:linux:test"]).toContain("dist:linux:appimage");
	});

	it("builds and uploads all Windows release formats", () => {
		expect(workflow).toContain("command: dist:win");
		expect(workflow).toContain("apps/desktop/release/*.exe");
		expect(workflow).toContain("apps/desktop/release/*.msi");
		expect(workflow).toContain("apps/desktop/release/*.zip");

		const desktopPackage = JSON.parse(
			readFileSync(join(import.meta.dirname, "../../apps/desktop/package.json"), "utf8"),
		);
		expect(desktopPackage.scripts["dist:win"]).toBe("bun run package:win");
		expect(desktopPackage.scripts["package:win"]).toMatch(/--platform win$/);
	});

	it("keeps pull-request Windows packaging on the unpacked smoke target", () => {
		expect(packagedWorkflow).toContain("build-command: pack:win:test");
		const desktopPackage = JSON.parse(
			readFileSync(join(import.meta.dirname, "../../apps/desktop/package.json"), "utf8"),
		);
		expect(desktopPackage.scripts["pack:win:test"]).toContain("pack:win");
	});

	it("installs the Electron audio runtime required by Ubuntu 24.04", () => {
		const packagedSmokeJob = packagedWorkflow.split("\n  smoke:\n")[1];
		expect(packagedSmokeJob).toBeDefined();
		expect(packagedSmokeJob).toContain("Install Linux Electron runtime dependencies");
		expect(packagedSmokeJob).toContain("libasound2t64");
	});

	it("installs the IM gateway Go toolchain from its module declaration", () => {
		const packagedSmokeJob = packagedWorkflow.split("\n  smoke:\n")[1];
		const releaseBuildJob = workflow.split("\n  build:\n")[1];
		for (const jobSource of [packagedSmokeJob, releaseBuildJob]) {
			expect(jobSource).toBeDefined();
			expect(jobSource).toContain("Set up Go for IM gateway");
			expect(jobSource).toContain("uses: actions/setup-go@v5");
			expect(jobSource).toContain("go-version-file: apps/im-gateway/go.mod");
		}
		expect(packagedSmokeJob).toContain("cache-dependency-path: apps/im-gateway/go.sum");
	});

	it("uses the same publish jobs for tagged stable and dispatched test/stable releases", () => {
		expect(workflow).toContain("build_version:");
		expect(workflow).toContain("should-publish: $" + "{{ steps.config.outputs.should_publish }}");
		expect(workflow).toContain("needs.prepare.outputs.should-publish == 'true'");
		expect(workflow).toContain("'desktop-test'");
		expect(workflow).toContain("environment: $" + "{{");
		expect(workflow).toContain("'desktop-production' }}");
		expect(workflow).toContain("OUTPUT_BUILD_VERSION");
		expect(workflow).toContain("REQUIRE_RELEASE_SIGNATURE");
		expect(workflow).toContain("needs.prepare.outputs.should-publish == 'true'");
		expect(jobs.build.permissions).toEqual({ contents: "read" });
		expect(jobs.android.permissions).toEqual({ contents: "read" });
	});

	// im-gateway 的 sidecar 由 prepare-pack.js 交叉编译进发布包，但它的 Go 测试
	// 既不在 `bun run check` 里，im-gateway.yml 也不 gate 本流水线。少了这道门禁，
	// 测试失败的 sidecar 会被静默打包发布。
	it("gates the release on the IM gateway Go tests", () => {
		const qualityJob = workflow.slice(workflow.indexOf("\n  quality:"), workflow.indexOf("\n  build:"));
		expect(qualityJob).toContain("go test ./...");
		expect(qualityJob).toContain("working-directory: apps/im-gateway");
		expect(qualityJob).toContain("go-version-file: apps/im-gateway/go.mod");
	});

	it("builds each Windows architecture on a matching hosted runner", () => {
		const windowsBuilds = jobs.build.strategy.matrix.include.filter((entry) => entry.winArch);
		expect(windowsBuilds.map(({ runner, command, winArch }) => ({ runner, command, winArch }))).toEqual([
			{ runner: "windows-latest", command: "dist:win", winArch: "x64" },
			{ runner: "windows-11-arm", command: "dist:win:arm64", winArch: "arm64" },
		]);
	});

	it("builds each macOS architecture on a matching hosted runner", () => {
		expect(workflow).toContain("runs-on: $" + "{{ matrix.runner }}");
		expect(workflow).toContain("runner: macos-26\n");
		expect(workflow).toContain("runner: macos-26-intel\n");
		expect(workflow).not.toContain("vetta-mac");
	});

	it("allows enough wall clock for signing and notarizing both macOS architectures", () => {
		const buildJob = workflow.slice(workflow.indexOf("\n  build:"));
		const timeout = Number(buildJob.match(/timeout-minutes: (\d+)/)?.[1]);
		expect(timeout).toBeGreaterThanOrEqual(120);
	});

	it("publishes installer files and update metadata exclusively to the configured object store", () => {
		expect(workflow).toContain("Publish installers to R2 and stage update metadata");
		expect(workflow).toContain("Publish signed Android APK to R2");
		expect(workflow).toContain("node scripts/publish-update-artifacts-r2.mjs --stage-metadata");
		expect(workflow).not.toContain("publish-github-installers");
		expect(workflow).not.toContain("gh release");
		expect(parse(workflow).jobs.promote.needs).toEqual(["prepare", "build"]);
	});

	it("keeps offline release notes as an artifact instead of a hosted release", () => {
		expect(workflow).toContain("node scripts/release/release-notes.mjs --check");
		expect(workflow).not.toContain("gh release");
		// 正文缺失要在质量阶段就失败，而不是等平台矩阵签名公证跑完。
		const qualityJob = workflow.slice(workflow.indexOf("\n  quality:"), workflow.indexOf("\n  build:"));
		expect(qualityJob).toContain("node scripts/release/release-notes.mjs --check");
	});

	it("builds Android with its own version and publishes the APK to the object store", () => {
		const android = jobs.android;
		expect(android.needs).toEqual(["prepare", "quality"]);
		expect(android.if).toBe(
			"needs.prepare.outputs.should-publish == 'true' && needs.prepare.outputs.channel != 'test'",
		);
		expect(android.environment).toBe("desktop-production");
		expect(android.permissions).toEqual({ contents: "read" });
		const steps = android.steps;
		const index = (name) => steps.findIndex((step) => step.name === name);
		const prepare = steps[index("Prepare Android release signing")];
		expect(prepare.env).not.toHaveProperty("RELEASE_VERSION");
		for (const name of [
			"VETTA_ANDROID_KEYSTORE_BASE64",
			"VETTA_ANDROID_KEYSTORE_PASSWORD",
			"VETTA_ANDROID_KEY_ALIAS",
			"VETTA_ANDROID_KEY_PASSWORD",
		]) {
			expect(prepare.env[name]).toBe(`${"$"}{{ secrets.${name} }}`);
		}
		expect(steps.find((step) => step.uses === "gradle/actions/setup-gradle@v4").with["cache-disabled"]).toBe(true);
		expect(steps[index("Test Android host logic")].run).toContain(":shared:testAndroidHostTest");
		expect(steps[index("Build signed Android release APK")].run).toContain(
			"-PvettaSplitApks=true :androidApp:assembleRelease",
		);
		expect(steps[index("Verify and name signed Android APK")].run).toContain('apksigner" verify');
		const artifact = steps[index("Upload signed APK as a private workflow artifact")];
		expect(artifact.with.path).toBe("$" + "{{ env.VETTA_ANDROID_APK_PATH }}");
		const publish = steps[index("Publish signed Android APK to R2")];
		expect(publish.env.RELEASE_VERSION).toBe("$" + "{{ needs.prepare.outputs.release-version }}");
		expect(publish.run).toContain("publish-android-apk-r2.mjs");
		expect(index("Test Android host logic")).toBeLessThan(index("Build signed Android release APK"));
		expect(index("Build signed Android release APK")).toBeLessThan(index("Verify and name signed Android APK"));
		expect(index("Verify and name signed Android APK")).toBeLessThan(
			index("Upload signed APK as a private workflow artifact"),
		);
		expect(index("Upload signed APK as a private workflow artifact")).toBeLessThan(
			index("Publish signed Android APK to R2"),
		);
		expect(steps[index("Clean Android signing key")].if).toBe("always()");
		const gradle = readFileSync(
			join(import.meta.dirname, "../../apps/mobile/client-android/androidApp/build.gradle.kts"),
			"utf8",
		);
		expect(gradle).toContain('signingConfig = signingConfigs.getByName("release")');
		expect(gradle).toContain('it.name == "preReleaseBuild"');
		expect(gradle).toContain("dependsOn(validateVettaReleaseSigning)");
		expect(gradle).toContain('providers.gradleProperty("vettaAndroidVersionName")');
		expect(gradle).toContain('providers.gradleProperty("vettaAndroidVersionCode")');
		expect(gradle).toContain('include(providers.gradleProperty("vettaAndroidAbi").get())');
		expect(
			readFileSync(join(import.meta.dirname, "../../apps/mobile/client-android/gradle.properties"), "utf8"),
		).toMatch(/^vettaAndroidAbi=arm64-v8a\r?$/m);
		expect(gradle).toContain('providers.gradleProperty("vettaSplitApks").orElse("false")');
		expect(gradle).not.toContain("VETTA_ANDROID_VERSION_NAME");
	});

	it("provides an isolated test-channel workflow for real install and restart upgrades", () => {
		expect(upgradeWorkflow).toContain("baseline_version:");
		expect(upgradeWorkflow).toContain("candidate_version:");
		expect(upgradeWorkflow).toContain("environment: desktop-test");
		expect(upgradeWorkflow).toContain("bun run test:e2e:upgrade");
		expect(upgradeWorkflow).toContain("xvfb-run --auto-servernum");
		expect(upgradeWorkflow).toContain("upgrade-e2e-diagnostics");
	});
});
