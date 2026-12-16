#!/usr/bin/env node

import { createReadStream, statSync } from "node:fs";
import { createRequire } from "node:module";
import { basename, join, posix, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { readAndroidReleaseConfig } from "./prepare-android-release.mjs";
import { repoRoot } from "../quality/lib.mjs";

const requireDesktop = createRequire(join(repoRoot, "apps/desktop/package.json"));
const { PutObjectCommand, S3Client } = requireDesktop("@aws-sdk/client-s3");

function requireEnv(env, name) {
	const value = env[name]?.trim();
	if (!value) throw new Error(`[publish-android-r2] missing ${name}`);
	return value;
}

function resolvePublishTarget(env) {
	const accountId = requireEnv(env, "VETTA_R2_ACCOUNT_ID");
	const accessKeyId = requireEnv(env, "VETTA_R2_ACCESS_KEY_ID");
	const secretAccessKey = requireEnv(env, "VETTA_R2_SECRET_ACCESS_KEY");
	const bucket = requireEnv(env, "VETTA_R2_BUCKET");
	const prefix = requireEnv(env, "VETTA_R2_PREFIX").split("/").map((part) => part.trim()).filter(Boolean).join("/");
	return {
		client: new S3Client({
			region: "auto",
			endpoint: `https://${accountId}.r2.cloudflarestorage.com`,
			credentials: { accessKeyId, secretAccessKey },
		}),
		bucket,
		prefix,
	};
}

export async function publishAndroidApkR2(filePath, { env = process.env } = {}) {
	const releaseVersion = requireEnv(env, "RELEASE_VERSION");
	if (!/^\d+\.\d+\.\d+$/.test(releaseVersion)) {
		throw new Error("[publish-android-r2] RELEASE_VERSION must be a semantic version");
	}
	const { versionName, abi } = readAndroidReleaseConfig();
	const fileName = `Vetta-${releaseVersion}-${versionName}-${abi}.apk`;
	if (basename(filePath) !== `Vetta-${abi}.apk`) {
		throw new Error(`[publish-android-r2] expected staged APK Vetta-${abi}.apk`);
	}
	const details = statSync(filePath);
	if (!details.isFile()) throw new Error("[publish-android-r2] APK path is not a file");
	const target = resolvePublishTarget(env);
	const key = posix.join(target.prefix, "android", fileName);
	await target.client.send(
		new PutObjectCommand({
			Bucket: target.bucket,
			Key: key,
			Body: createReadStream(resolve(filePath)),
			ContentLength: details.size,
			ContentType: "application/vnd.android.package-archive",
			CacheControl: "public, max-age=31536000, immutable",
		}),
	);
	console.log(`[publish-android-r2] uploaded ${key}`);
	return { key };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
	const filePath = process.argv[2];
	if (!filePath || process.argv.length !== 3) {
		console.error("Usage: publish-android-apk-r2.mjs <staged-apk>");
		process.exitCode = 1;
	} else {
		await publishAndroidApkR2(filePath).catch((error) => {
			console.error(error instanceof Error ? error.message : String(error));
			process.exitCode = 1;
		});
	}
}
