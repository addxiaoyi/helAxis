<p align="center">
  <img src="docs/assets/banner.webp" alt="helAxis">
</p>

<h1 align="center">helAxis</h1>

<p align="center">
  An open-source desktop AI agent for real work — local-first, extensible, and under your control.
</p>

<p align="center">
  <a href="apps/docs-site/content/docs/index.mdx">Documentation</a> ·
  <a href="LICENSE">Apache-2.0 license</a> ·
  macOS, Windows, and Linux
</p>

<p align="center">
  <b>English</b> ·
  <a href="README.zh-CN.md">简体中文</a> ·
  <a href="apps/docs-site/content/docs/getting-started/index.mdx">Get started</a> ·
  <a href="CONTRIBUTING.md">Contributing</a>
</p>

---

helAxis brings models, project files, local tools, and reusable capabilities into one desktop workspace. Use it for coding, documents, data, research, creative work, and repeatable workflows without giving up control of the environment where the work happens.

It is more than a chat interface: helAxis can inspect a workspace, use tools with visible permission boundaries, produce real files, and keep the execution trail available for review.

## Why helAxis

| | What it means |
|---|---|
| **Local-first workspace** | Projects, sessions, files, and execution live in the environment you choose. |
| **Bring your own models** | Connect supported providers, OpenAI-compatible endpoints, or local inference through BYOK. |
| **Real tools and artifacts** | Work with code, documents, spreadsheets, media, commands, and generated files in one task flow. |
| **Reviewable execution** | Tool calls, plans, permissions, progress, results, and recovery paths remain visible. |
| **Reusable workflows** | Extend the agent with skills, MCP servers, plugins, themes, knowledge, batch tasks, and automation. |
| **Open client stack** | The desktop app, CLI, SDK, plugin system, themes, mobile client, and IM gateway are developed across this repository and the companion plugin repository. |

## Start here

| I want to… | Start with |
|---|---|
| Use the desktop app | Get a build from its distributor, then follow [installation and first setup](apps/docs-site/content/docs/getting-started/index.mdx). |
| Complete a real task | Follow the [first-task walkthrough](apps/docs-site/content/docs/getting-started/first-task.mdx). |
| Understand the product | Read the [product guide](apps/docs-site/content/docs/product/overview.mdx) and [security and data boundaries](apps/docs-site/content/docs/reference/security-and-data.mdx). |
| Build an extension | Choose between [skills, MCP, plugins, themes, SDK, RPC, and CLI](apps/docs-site/content/docs/developers/overview.mdx). |
| Contribute code | Read [`QUICKSTART.md`](QUICKSTART.md) and [`CONTRIBUTING.md`](CONTRIBUTING.md). |

### Run from source

Requires **Bun 1.3+** and **Node.js 20+**.

```bash
git clone --recurse-submodules https://github.com/addxiaoyi/helAxis.git
cd helAxis
bun install
cd apps/desktop
bun run dev
```

The development app uses `~/.vetta-dev` by default, keeping installed-app data in `~/.vetta` untouched. Root-level `bun run dev` watches core libraries; it does not launch Electron. See [`QUICKSTART.md`](QUICKSTART.md) for the complete setup and validation commands.

The core repository owns Plugin SDK, Vite tooling, and CLI under `packages/plugin-sdk`, `packages/plugin-vite`, and `packages/plugin-cli`. Plugin implementations, presets, and marketplace source live in the [`helAxis-plugins`](https://github.com/addxiaoyi/helAxis-plugins) submodule mounted at `packages/plugins`. For an existing checkout, run `git submodule update --init --recursive` before installing dependencies. Build plugins through the core root workspace so host-package dependencies resolve consistently.

## What you can do

- **Work in projects and sessions.** Keep task history, files, context, artifacts, and execution details together.
- **Use local and external tools.** Run commands, inspect files, connect MCP services, and approve sensitive operations explicitly.
- **Handle professional artifacts.** Preview and work with source code, PDF, Office files, spreadsheets, images, audio, video, SVG, and generated UI.
- **Scale a proven task.** Run the same workflow across directories with batch tasks, or schedule it as an automation.
- **Reuse organizational knowledge.** Build local knowledge bases and install reusable skills or scenarios.
- **Keep working away from the desk.** Use supported IM bridges, webhooks, notifications, quick entry, and native desktop integrations.

The public documentation has the current task guides and screenshots: [browse all product capabilities](apps/docs-site/content/docs/product/overview.mdx).

## Git and code review

Review what the agent changed, write the commit message, and commit without leaving the session.

<p align="center">
  <img src="docs/assets/git-graph.webp" alt="Git panel in helAxis with the conversation on the left, the commit graph in the middle, and a commit's files and diff on the right">
</p>

- **AI commit messages.** Click ✨ in the commit box and helAxis writes the message from your diff. It follows the rules in the project's `AGENTS.md` / `CLAUDE.md` first, then your own template, and matches the style of recent commits. Stop it at any time or edit the result, and pick the model it uses in settings. It never adds a session to your sidebar.
- **Review each turn.** See only the files changed in the last turn. Revert or restore them one by one, comment on specific lines, and send all your comments back to the agent at once.
- **Everyday Git in one panel.** Stage, discard, resolve conflicts, commit, amend, pull, and push. Switch branches and commit from the session's top bar too.
- **Commit graph.** Browse local and remote branches, and open any commit to see its files and diffs. Right-click to create a branch, check out, or reset; checkout and reset ask for confirmation first.

Staging only part of a file is not supported yet; use the built-in terminal for that.

## Remote development

Open a folder on an SSH host as a project. The agent's commands, file edits, and searches run on that machine, while model keys and session history stay on your computer.

<p align="center">
  <img src="docs/assets/remote-development.webp" alt="Remote project in helAxis with the conversation and a remote terminal on the left and the port mapping panel on the right">
</p>

- **Uses your existing SSH setup.** If `ssh host` works in your terminal, helAxis can connect. Import aliases from `~/.ssh/config`; jump hosts keep working.
- **Map remote ports to your computer.** The port mapping panel lists services running on the host with their process, command line, and start time. Map one with a click and preview it in the built-in browser, or stop the process holding a port.
- **A terminal on the host.** The session terminal opens in the remote project folder, and the Git panel works on the remote repository.
- **Background tasks keep running.** Dev servers the agent starts survive a dropped connection when helAxis's small helper can run on the host.

Remote hosts need Linux or macOS; you can connect from macOS, Windows, or Linux. Remote projects have no sandbox, so commands run with the permissions of your login account. See [projects on a remote host](apps/docs-site/content/docs/core/workspaces-and-sessions.mdx#projects-on-a-remote-host) and [platform support](apps/docs-site/content/docs/reference/compatibility.mdx).

## helAxis Design

helAxis Design is the design canvas built into the desktop app. Describe the screens you need, and helAxis lays them out side by side. Every frame is a real React page rather than a picture.

<p align="center">
  <img src="docs/assets/design-gallery.webp" width="49%" alt="helAxis Design gallery with ready-made styles">
  <img src="docs/assets/design-canvas.webp" width="49%" alt="helAxis Design canvas with the conversation on the left and a selected landing page frame on the right">
</p>

- **Design more than app screens.** Make mobile, watch, and desktop interfaces, landing pages, slides, and posters, and mix sizes in one design.
- **Point at what to change.** Select a frame or a single element and say what you want, or pin notes on the canvas for helAxis to work through.
- **Click through it.** Switch to interaction mode to follow real links between screens at preset device sizes.
- **Go back to any version.** helAxis saves a version after each change it completes, and restoring one keeps your current state too.
- **Take it with you.** Export images, PDF, or mockups, or send a `.vetdz` share file. The design itself is a `.vetd` folder of source files that can live in Git.

Open **Design** in the sidebar to start from a blank design or a ready-made style. See the [helAxis Design guide](apps/docs-site/content/docs/product/design.mdx).

### Designs for every device

helAxis Design also covers multi-device work, with frames sized for each screen.

**Watch**

<p align="center">
  <img src="docs/assets/design-watch-sleep.webp" width="49%" alt="Sleep summary screen on a watch, designed in helAxis Design">
  <img src="docs/assets/design-watch-recorder.webp" width="49%" alt="Meeting recorder screen on a watch, designed in helAxis Design">
</p>

**iPad & iPhone**

<p align="center">
  <img src="docs/assets/design-ipad-meeting.webp" width="72%" alt="Meeting details on an iPad in helAxis Design interaction mode">
  <img src="docs/assets/design-iphone-community.webp" width="25%" alt="Community app home screen on an iPhone, designed in helAxis Design">
</p>

### Logos

This is the helAxis app mark: an H-shaped pivot that brings the product together.

<p align="center">
  <img src="apps/docs-site/public/images/helaxis-mark.webp" width="160" alt="helAxis product mark: a white H-shaped pivot on a charcoal background">
</p>

## Automation and batch tasks

Once a task works in a normal session, put it on a schedule or run it across many folders.

<p align="center">
  <img src="apps/docs-site/public/images/product/batch-tasks.webp" width="80%" alt="Batch Tasks in helAxis with 300 folders queued and three running at once">
</p>

**Automation: one task, on a schedule**

- **Pick when it runs.** Once, every few minutes, hourly, daily, weekly, monthly, or with a cron expression.
- **Start fresh or keep the context.** Each run can open a new session or continue in the same one.
- **Get the result where you chat.** Send it to a Claw conversation or a group bot webhook.
- **Check what happened.** The run history shows successes, failures, and skipped or missed runs, and opens the session behind each run.

**Batch tasks: one prompt, many folders**

- **Every folder gets its own session.** Set the prompt, model, and timeout once, and choose how many run at the same time.
- **Check for real files.** List the files each folder must end up with; a task only counts as done when they exist.
- **Rerun only the failures.** Reset the failed folders without touching the finished ones.

Automations run on your computer, so helAxis must be open and the computer awake. Missed runs are recorded but not made up later. See the [automation](apps/docs-site/content/docs/product/automation.mdx) and [batch task](apps/docs-site/content/docs/product/batch-tasks.mdx) guides.

## Plugins

Plugins add new pages, panels, and agent tools to helAxis. Find them under **Capabilities** in the sidebar, next to skills, MCP connectors, and bundles.

<p align="center">
  <img src="docs/assets/abilities.webp" width="49%" alt="Abilities page in helAxis listing plugins, skills, and connectors to add">
  <img src="docs/assets/plugin-detail.webp" width="49%" alt="Detail page of the Memory plugin with buttons to disable, reload, review permissions, and remove it">
</p>

- **Change more than the chat.** A plugin can add a full page, an activity or bottom panel, file previews, message cards, and top bar buttons.
- **Give the agent new abilities.** Plugins can register tools and hooks, and bundle skills, MCP servers, agents, and teams. They can also connect model, image, video, and OCR services.
- **You approve the permissions.** Each plugin declares what it needs. You grant permissions when you enable it and can review them later.
- **Use your own sources.** Add a GitHub repository as an ability source, including private ones, or import a `.vettapkg` file.

Git, helAxis Design, and the built-in browser are plugins too. To write your own, see [Build a plugin from any directory](#build-a-plugin-from-any-directory).

## Extension model

helAxis exposes several extension levels so a simple workflow does not need to become a full plugin:

| Extension | Use it for | Guide |
|---|---|---|
| **Skill** | Teach the agent a repeatable method or domain workflow. | [Abilities](apps/docs-site/content/docs/product/abilities.mdx) |
| **MCP** | Connect external tools and data over a standard protocol. | [MCP connectors](apps/docs-site/content/docs/product/mcp.mdx) |
| **Plugin** | Extend the desktop UI, files, messages, tools, and host actions. | [Plugin development](apps/docs-site/content/docs/plugins/overview.mdx) |
| **Theme** | Replace the visual system and provide theme-specific pages. | [Theme development](apps/docs-site/content/docs/themes/overview.mdx) |
| **SDK / RPC / CLI** | Embed or drive the agent from another application or process. | [Developer paths](apps/docs-site/content/docs/developers/overview.mdx) |

### Build a plugin from any directory

You do not need this repository, or a helAxis source checkout, to build a plugin. Nor does an agent:

```bash
npx @vetta-org/plugin-cli init --id my-plugin --name "My Plugin"
cd my-plugin && npm install
npx vetta-plugin-cli docs        # where the manual is, and which SDK version it documents
npm run install:vetta            # build, package, install into the running desktop app
npx vetta-plugin-cli watch       # hot reload: the host loads the plugin from this directory
```

`init` also writes an `AGENTS.md`, so **any** coding agent — Claude Code, Cursor, or helAxis's own —
picks the project up without host-side setup. The plugin manual ships inside
`@vetta-org/plugin-sdk`, so the contract an agent reads is the contract the project compiles
against; `docs` locates it rather than anyone hard-coding a `node_modules` path.

To publish several abilities from one repository, scaffold a marketplace:

```bash
npx @vetta-org/plugin-cli init hub --name my-market \
  --repository https://github.com/me/my-market --min-app-version 0.55.0
```

That lays down the index, the `abilities/` layout, a repository-level `AGENTS.md`, and CI running
`vetta-plugin-cli sync --check`, which keeps `.vetta/marketplace.json` reconciled with each ability
package. Development commands always act on the nearest ability directory, so working inside a
marketplace is identical to working on a standalone plugin.

Plugins declare capabilities in `plugin.json`; privileged operations are authorized by the host and checked again at runtime. Plugins run inside the desktop renderer and should be treated as curated code, not as an arbitrary-code sandbox. Read the [plugin trust and permission model](apps/docs-site/content/docs/plugins/manifest-and-permissions.mdx) before distributing one.

## Local use and network services

helAxis Desktop requires no account or subscription service. Model requests go to the endpoint you configure, and credentials stay in local storage. To run inference on your machine, configure a local model server under **Settings → Models**. Cloud providers set their own prices and quotas.

Update checks use the repository or URL configured in the build environment. helAxis ships without a default marketplace; you can add your own catalog. The design-template catalog and phone remote-control relay still use configured external services. To distribute a standalone build, configure your own update and template sources and set the relay address on desktop and mobile.

Local-first does not mean zero network traffic. Model providers, MCP servers, plugins, webhooks, IM integrations, and update sources can each create their own data boundary. Review:

- [Security and data boundaries](apps/docs-site/content/docs/reference/security-and-data.mdx)
- [Configuration paths](apps/docs-site/content/docs/reference/configuration-paths.mdx)
- [Build modes and environment variables](docs/desktop/build-modes.en.md)
- [Security policy](SECURITY.md)

## Repository map

This is a Bun/TypeScript monorepo with additional Swift, Kotlin and Go applications. Dependencies point from applications toward reusable packages; `packages/*` never depend on `apps/*`.

| Area | Responsibility |
|---|---|
| [`apps/desktop`](apps/desktop) | Electron desktop host and renderer |
| [`apps/cli-host`](apps/cli-host) | CLI host for the coding agent |
| [`apps/docs-site`](apps/docs-site) | Next.js documentation site; set `DOCS_SITE_URL` to its production origin |
| [`apps/mobile/client-apple`](apps/mobile/client-apple) | Native iOS client in Swift/SwiftUI (pairs with the desktop over LAN or relay, end-to-end encrypted) |
| [`apps/mobile/client-android`](apps/mobile/client-android) | Kotlin Multiplatform Android client (frozen at protocol v1, kept for reference) |
| [`apps/im-gateway`](apps/im-gateway) | Go IM sidecar gateway |
| [`packages/ai`](packages/ai) · [`packages/agent`](packages/agent) | Provider abstraction and the agent loop |
| [`packages/coding-agent`](packages/coding-agent) · `packages/runtime-*` | Product composition, runtime contracts, tools, storage, MCP, and host adapters |
| [`packages/plugins`](packages/plugins) · [`packages/themes`](packages/themes) | Extension SDKs, presets, and themes |

Architecture details and public integration contracts live in the [developer documentation](apps/docs-site/content/docs/developers/architecture.mdx) and [`docs/adr/`](docs/adr/).

## Develop and contribute

Use Bun and the repository scripts; do not run bare `bun test` in this monorepo.

```bash
bun run check:quick              # changed-file lint and architecture guards
bun run check                    # full lint, types, and architecture guards
bun run test:pkg <package-name>  # focused package tests
bun run test:changed             # tests affected by the current diff
```

Pull requests target the **`dev`** branch. The contribution map, test expectations, and review bar are in [`CONTRIBUTING.md`](CONTRIBUTING.md). Architecture and Agent collaboration rules are in [`AGENTS.md`](AGENTS.md).

For questions and early ideas, use the discussion channel maintained with your distribution. Report vulnerabilities privately through its security-reporting channel.

## Documentation

- [User and product guides](apps/docs-site/content/docs/product/overview.mdx)
- [Plugin development](apps/docs-site/content/docs/plugins/overview.mdx)
- [Theme development](apps/docs-site/content/docs/themes/overview.mdx)
- [SDK, RPC, CLI, and architecture](apps/docs-site/content/docs/developers/overview.mdx)
- [Troubleshooting](apps/docs-site/content/docs/troubleshooting.mdx)
- [`QUICKSTART.md`](QUICKSTART.md) for repository setup
- [`CONTRIBUTING.md`](CONTRIBUTING.md) for contributions
- [`docs/adr/`](docs/adr/) for architecture decisions

The documentation site also publishes [`llms.txt`](apps/docs-site/app/llms.txt/route.ts), [`llms-full.txt`](apps/docs-site/app/llms-full.txt/route.ts), and a Markdown representation of each page for Agent consumption.

## Credits and license

helAxis builds on work from the wider open-source ecosystem, including pi, Codex CLI, MCP, Electron, React, Bun, models.dev, and the projects listed in [`NOTICE`](NOTICE). The complete third-party inventory, original notices, and licensing requirements live there.

Licensed under [Apache-2.0](LICENSE).

## Contributors

Thanks to everyone who has contributed to this project. To contribute, start with [`CONTRIBUTING.md`](CONTRIBUTING.md).
