# Build Modes and Environment Variables

*[中文](./build-modes.md)*

helAxis Desktop ships as a standalone client: **it never talks to a business backend**. Account login, subscriptions and credits, the cloud ability marketplace, and the remote model catalog are gone; see [ADR-0156](../adr/0156-desktop-drops-vetta-serv.md).

The distributor controls the client and local runtime: sessions and agents run locally, while users choose model providers, extension sources, and relay hosts. Workflow integrations are configured by the user.

The built-in ability catalog ships with the app, so browsing and installation work offline. This build does not fetch a marketplace catalog from GitHub. Users can still configure Git/GitHub for project cloning or their own extension sources; those are separate from app updates and the built-in catalog.

---

## Building a package

Windows, macOS, and Linux use the same entry point. It selects the host platform. Automatic updates and installer publication use a distributor-managed HTTPS feed configured through `VETTA_UPDATE_PROVIDER=generic` and `VETTA_UPDATE_URL`.

```bash
cd apps/desktop
bun run dist:opensource
```

To create an unpacked directory for verification:

```bash
bun run dist:opensource -- --target dir
```

Configure a self-hosted update feed in `apps/desktop/.env.opensource`:

```bash
VETTA_UPDATE_PROVIDER=generic
VETTA_UPDATE_URL=https://updates.example.com/desktop/stable
VETTA_HOMEPAGE_URL=https://helaxis.example
VETTA_MAINTAINER_EMAIL=release@helaxis.example
```

Linux packages require your own HTTPS homepage and contact email; they appear in publisher metadata.

Build environments reject `VETTA_SERVER_URL` and `VETTA_SITE_URL`: login, the official marketplace, and the remote model catalog are absent from the bundle, and setting them fails the pre-flight check.

## Environment files

No `.env.*` file is tracked in git. `apps/desktop/.env.example` is the variable index — copy it to `.env.development` and edit.

When packaging, `VETTA_BUILD_ENV=<mode>` selects which `.env.<mode>` to load:

```bash
VETTA_BUILD_ENV=production bun run pack     # reads .env.production
bun run pack:test                           # same as VETTA_BUILD_ENV=test
```

Precedence: **inline on the command line > process environment > `.env.<mode>` > `.env` > code defaults**.

### Reference: a typical `.env.production`

This is an example for a self-hosted generic update feed. Replace the endpoint and bucket with your own:

```bash
VETTA_UPDATE_PROVIDER=generic
VETTA_UPDATE_URL=https://updates.example.com/desktop/stable
VETTA_R2_BUCKET=your-release-bucket
VETTA_R2_PREFIX=desktop/stable
VETTA_TENANT=common
VETTA_SPEECH_INPUT_ENABLED=false
```

### Reference: a typical `.env.test`

```bash
# Self-hosted test feed example.
VETTA_UPDATE_PROVIDER=generic
VETTA_UPDATE_URL=https://updates.example.com/desktop/test
```

---

## Variable reference

### Build-time trimming

| Variable | Description |
| --- | --- |
| `VETTA_SPEECH_INPUT_ENABLED` | `false` excludes the speech models, the Sherpa native runtime and the speech entry point. Enabled by default |
| `VETTA_TENANT` | System-plugin tenant, decides which presets get packaged. See `packages/plugins/tenants.json` |
| `VETTA_BUILD_ENV` | Selects which `.env.<mode>` to load |

### Development toggles

| Variable | Description |
| --- | --- |
| `VETTA_SHOW_UI_THEME` | `true` reveals the "UI theme" section in appearance settings |

### Auto-update

| Variable | Description |
| --- | --- |
| `VETTA_UPDATE_PROVIDER` | `generic`（自托管 HTTPS 更新源） |
| `VETTA_UPDATE_URL` | For `generic`: R2, self-hosted object storage, or any static HTTP/CDN root |
| `VETTA_R2_BUCKET` · `VETTA_R2_PREFIX` | R2 upload target, used only by `publish:updates:r2` |
| `VETTA_HOMEPAGE_URL` · `VETTA_MAINTAINER_EMAIL` | Required distributor-owned homepage and contact email for Linux packages |

The update source is build configuration and is independent of the operating system; switching providers requires no client code changes. Platform details: [macOS](./macos-auto-update.md), [Windows](./windows-auto-update.md).

### Observability

| Variable | Description |
| --- | --- |
| `VETTA_MAIN_SOURCEMAP` | Emit a main-process source map for local stack debugging without uploading |
| `VETTA_TRACING` | Set to `langfuse` to trace agent / LLM / tool calls end to end |
| `VETTA_TRACING_TRACE_NAME` · `LANGFUSE_PUBLIC_KEY` · `LANGFUSE_BASE_URL` | Langfuse configuration |
| `LANGFUSE_TRACING_ENVIRONMENT` · `LANGFUSE_RELEASE` · `OTEL_SERVICE_NAME` | Optional metadata |

---

## Secrets

**Never put these in any `.env` file.** Inject them through the shell environment or CI secrets:

- **Cloudflare R2 upload credentials**: `VETTA_R2_ACCOUNT_ID`, `VETTA_R2_ACCESS_KEY_ID`, `VETTA_R2_SECRET_ACCESS_KEY`
- **macOS signing and notarization**: `CSC_LINK`, `CSC_KEY_PASSWORD`, `APPLE_ID`, `APPLE_TEAM_ID`, `APPLE_API_*`
  CI variants: `MACOS_CERTIFICATE_P12_BASE64`, `MACOS_CERTIFICATE_PASSWORD`, `APPLE_API_KEY_P8_BASE64`, `APPLE_API_KEY_ID`, `APPLE_API_ISSUER`
  Set none of them and you get an unsigned package; to sign, all of them are required. See [apple-code-signing.md](../deploy/apple-code-signing.md)
- **Langfuse**: `LANGFUSE_SECRET_KEY`

`VETTA_REQUIRE_MAC_SIGNATURE=1` is only used by the macOS CI artifact verification step; it is not client configuration.

---

## CI

`.github/workflows/desktop-release.yml` resolves build configuration in the `prepare` job, which uses the `desktop-production` Environment. Precedence:

1. **Actions → desktop-release → Run workflow form** (`workflow_dispatch` only; `default` / empty means no override)
2. **Environment / repository Variables** (when the job sets `environment: desktop-production`, Environment values overlay same-named repository variables)
3. Tag, stable, and test releases require `VETTA_R2_BUCKET` and an HTTPS `VETTA_UPDATE_URL`; the update address is never inferred from source-control coordinates.

**Publishing requires your own R2 bucket and HTTPS update URL.** Configure Settings → Environments → `desktop-production` → Environment variables; credentials stay in Environment secrets:

```
VETTA_UPDATE_PROVIDER = generic
VETTA_UPDATE_URL = https://updates.example.com/desktop/stable
VETTA_R2_BUCKET = your-release-bucket
VETTA_R2_PREFIX = desktop/stable
VETTA_HOMEPAGE_URL = https://helaxis.example
VETTA_MAINTAINER_EMAIL = release@helaxis.example
```

Set the homepage and contact email as `desktop-production` Environment variables; Linux packages display these helAxis publisher details. Configure them in `desktop-test` too, because test builds use that Environment.

Use a separate `desktop-test` environment, bucket prefix, `VETTA_UPDATE_URL_TEST`, and the same publisher metadata for test builds.

The form can override the tenant, speech input, update URL, and channel. **Do not enter R2 keys, certificates, or DSNs into the form** — inject those through Secrets.

The release matrix waits for a dedicated quality job first: the root `bun run check`, quality-script tests, and Desktop packaging contract tests must pass before any platform build starts. Each platform then verifies updater metadata, hashes, blockmaps, and installable contents.

Only private repositories and users granted repository access can download the 30-day Actions artifacts created for build-only runs. Matching tags and `stable` / `test` dispatches publish installers and Android APKs to the configured R2 bucket; update metadata is staged until all desktop platform builds pass, then promoted to the configured HTTPS feed. GitHub Releases are not used for installer downloads or auto-update metadata. The workflow definition must exist on the repository's default branch before its dispatch form appears.
