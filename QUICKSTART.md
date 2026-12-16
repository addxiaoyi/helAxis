# Quickstart

<p align="center"><b>English</b> · <a href="QUICKSTART.zh-CN.md">简体中文</a></p>

Two ways in: install a build, or run the desktop app from this repository.

## Use the app

Installers for macOS, Windows, and Linux:

Get a build from the distribution channel supplied by its maintainer.

After install, the setup wizard walks through model configuration (BYOK) and permissions. Product guides are maintained in [`apps/docs-site/content/docs/`](apps/docs-site/content/docs/).

A source checkout produces the **lite** build: no helAxis login, no subscription, and keys stay on your machine. Build modes are documented in [Build Modes](docs/desktop/build-modes.en.md).

### NixOS

With flakes enabled, run or install the official x86_64 AppImage from the repository root.

```bash
nix run .#vetta          # Run once
nix profile add .#vetta  # Install with a desktop menu entry (Nix 2.30+)
```

On Nix versions before 2.30, install with `nix profile install .#vetta`.

To register `.vettapkg` files and `vetta://` links system-wide, add the helAxis flake input maintained for your distribution to your NixOS configuration.

For updates, follow the installation and flake update instructions provided by your distributor.

## Develop from source

Requires **Bun 1.3+** and **Node 20+**. macOS, Windows, and Linux are supported.

```bash
git clone --recurse-submodules https://github.com/addxiaoyi/helAxis.git
cd helAxis
bun install
```

For an existing checkout, run `git submodule update --init --recursive` before installing dependencies. The pinned `packages/plugins` source submodule belongs to [`helAxis-plugins`](https://github.com/addxiaoyi/helAxis-plugins); plugin implementations build through the core root workspace. The SDK, Vite tooling, and CLI stay in this repository under `packages/plugin-sdk`, `packages/plugin-vite`, and `packages/plugin-cli`.

### Desktop app

```bash
cd apps/desktop
bun run dev
```

That starts the Vite renderer, the theme dev server, and Electron together. The process uses `~/.vetta-dev`, so your installed-app data in `~/.vetta` is left alone.

| Command | Data root | When to use it |
|---|---|---|
| `bun run dev` | `~/.vetta-dev` | Default sandbox |
| `bun run dev:home` | `~/.vetta` | You want the dev build to read and write real user data |

`bun run dev` **at the repository root** only watches core libraries. It does not launch the app.

### Documentation site

```bash
bun run --cwd apps/docs-site dev
```

Opens on `http://127.0.0.1:4321`. Public docs live in `apps/docs-site/content/docs/`.

### Checks you will actually run

```bash
bun run check:quick        # Biome + architecture guards on changed files
bun run check              # lint + types + guards, before a PR
bun run test:pkg ai        # one package; `bun run test:pkg --list` shows names
```

Do not run bare `bun test`. On Windows it is the wrong runner; use `bun scripts/quality/run-vitest.mjs --run <file>` or `bun run test:pkg`.

Packaging, environment variables, and the lite/full flag: [Build Modes](docs/desktop/build-modes.en.md). Contribution map and PR bar: [CONTRIBUTING.md](CONTRIBUTING.md).
