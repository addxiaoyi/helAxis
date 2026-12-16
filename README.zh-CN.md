<p align="center">
  <img src="docs/assets/banner.webp" alt="helAxis（执枢）">
</p>

<h1 align="center">helAxis（执枢）</h1>

<p align="center">
  面向真实工作的开源桌面 AI Agent——本地优先、可扩展，由你掌控。
</p>

<p align="center">
  <a href="apps/docs-site/content/docs/index.mdx">文档</a> ·
  <a href="LICENSE">Apache-2.0 许可</a> ·
  macOS、Windows 与 Linux
</p>

<p align="center">
  <a href="README.md">English</a> ·
  <b>简体中文</b> ·
  <a href="apps/docs-site/content/docs/getting-started/index.mdx">快速开始</a> ·
  <a href="CONTRIBUTING.zh-CN.md">参与贡献</a>
</p>

---

helAxis（执枢）把模型、项目文件、本机工具和可复用能力放进同一个桌面工作区。它适用于编码、文档、数据、研究、创意生产和可重复工作流，同时让工作继续发生在你选择的环境中。

它不只是聊天界面：helAxis 能理解工作区、在可见的权限边界内调用工具、交付真实文件，并保留可供检查的执行过程。

## 为什么选择 helAxis

| | 对你意味着什么 |
|---|---|
| **本地优先的工作区** | 项目、会话、文件与执行过程留在你选择的环境中。 |
| **自带模型** | 通过 BYOK 连接受支持的 Provider、OpenAI 兼容端点或本地推理服务。 |
| **真实工具与产物** | 在同一条任务流中处理代码、文档、表格、媒体、命令和生成文件。 |
| **过程可检查** | 工具调用、计划、权限、进度、结果和恢复路径都有记录。 |
| **方法可复用** | 使用技能、MCP、插件、主题、知识库、批量任务和自动化持续积累能力。 |
| **开放的客户端栈** | 桌面端、CLI、SDK、插件系统、主题、移动端与 IM 网关由本仓库和配套插件仓库共同开发。 |

## 从这里开始

| 我想要…… | 从这里开始 |
|---|---|
| 使用桌面应用 | 从发行方获取与系统匹配的客户端，然后完成[安装与首次设置](apps/docs-site/content/docs/getting-started/index.mdx)。 |
| 跑通一个真实任务 | 跟随[第一个任务教程](apps/docs-site/content/docs/getting-started/first-task.mdx)。 |
| 理解产品能力 | 阅读[使用指南](apps/docs-site/content/docs/product/overview.mdx)和[安全与数据边界](apps/docs-site/content/docs/reference/security-and-data.mdx)。 |
| 开发扩展 | 在[技能、MCP、插件、主题、SDK、RPC 与 CLI](apps/docs-site/content/docs/developers/overview.mdx)之间选择正确入口。 |
| 参与代码开发 | 阅读 [`QUICKSTART.zh-CN.md`](QUICKSTART.zh-CN.md) 与 [`CONTRIBUTING.zh-CN.md`](CONTRIBUTING.zh-CN.md)。 |

### 从源码运行

需要 **Bun 1.3+** 与 **Node.js 20+**。

```bash
git clone --recurse-submodules https://github.com/addxiaoyi/helAxis.git
cd helAxis
bun install
cd apps/desktop
bun run dev
```

开发应用默认使用 `~/.vetta-dev`，不会改动正式安装版位于 `~/.vetta` 的数据。仓库根目录的 `bun run dev` 只监听核心库，不会启动 Electron。完整环境准备与检查命令见 [`QUICKSTART.zh-CN.md`](QUICKSTART.zh-CN.md)。

核心仓维护 `packages/plugin-sdk`、`packages/plugin-vite` 与 `packages/plugin-cli`。插件实现、系统 Preset 和 marketplace 源码由 [`helAxis-plugins`](https://github.com/addxiaoyi/helAxis-plugins) 子模块维护，挂载在 `packages/plugins`。已有克隆请在安装依赖前运行 `git submodule update --init --recursive`。插件在核心仓根 workspace 中开发和构建，以正确解析宿主包依赖。

## 可以用它做什么

- **在项目和会话中工作。** 把任务历史、文件、上下文、产物和执行详情放在一起。
- **使用本机与外部工具。** 运行命令、检查文件、连接 MCP 服务，并显式批准敏感操作。
- **处理专业产物。** 预览和处理源码、PDF、Office 文件、表格、图片、音视频、SVG 与生成式 UI。
- **放大已经跑通的任务。** 用批量任务处理多个目录，或把稳定流程交给自动化定时执行。
- **复用组织知识。** 建立本地知识库，安装可复用的技能。
- **离开电脑也能继续。** 使用受支持的 IM 桥接、Webhook、通知、快捷输入和桌面原生集成。

公开文档持续维护当前任务指南与截图：[浏览全部产品能力](apps/docs-site/content/docs/product/overview.mdx)。

## Git 与代码审阅

看 Agent 改了什么、写提交信息、提交代码，都不用离开会话。

<p align="center">
  <img src="docs/assets/git-graph.webp" alt="helAxis 的 Git 面板，左侧是对话，中间是提交图，右侧是某次提交的文件和差异">
</p>

- **AI 写提交信息。** 点提交框里的 ✨，helAxis 根据改动写好提交信息。它先遵守项目 `AGENTS.md` / `CLAUDE.md` 里的要求，再参考你自己的模板，并贴合最近几条提交的风格。生成时随时能停，写完还能手改，用哪个模型可以在设置里选，也不会在侧栏多出一个会话。
- **逐轮审阅。** 只看上一轮改动的文件，可以逐个撤回或恢复，也可以针对某几行写意见，再一次性发给 Agent。
- **日常 Git 操作都在一个面板里。** 暂存、丢弃、处理冲突、提交、修补上一次提交、拉取和推送。切分支和提交也可以直接在会话顶栏完成。
- **提交图。** 浏览本地和远端分支，点开任意提交查看文件和差异。右键可以建分支、检出或 reset，检出和 reset 会先让你确认。

暂不支持只暂存文件里的一部分改动，需要时请用内置终端。

## 远程开发

把 SSH 主机上的目录当作项目打开。Agent 的命令、文件修改和搜索都在那台机器上执行，模型密钥和会话历史留在你的电脑上。

<p align="center">
  <img src="docs/assets/remote-development.webp" alt="helAxis 中的远程项目，左侧是对话和远端终端，右侧是端口映射面板">
</p>

- **沿用现有的 SSH 配置。** 终端里 `ssh 主机` 能连上，helAxis 就能连上。可以从 `~/.ssh/config` 导入别名，跳板机照常可用。
- **把远端端口映射到本机。** 端口映射面板列出远端正在运行的服务，带进程名、命令行和启动时间。点一下就能映射，并在内置浏览器里预览；也可以终止占着端口的进程。
- **终端直接开在远端。** 会话终端打开就在远端项目目录，Git 面板也直接操作远端仓库。
- **后台任务不中断。** 只要 helAxis 的小程序能在远端运行，Agent 启动的开发服务器在断线后会继续跑。

远端需要是 Linux 或 macOS，本机用 macOS、Windows、Linux 都能连接。远程项目没有沙盒，命令以登录账号的权限执行。详见[远程主机上的项目](apps/docs-site/content/docs/core/workspaces-and-sessions.mdx)和[平台支持](apps/docs-site/content/docs/reference/compatibility.mdx)。

## helAxis Design

helAxis Design 是桌面端自带的设计画布。说清楚要哪些页面，helAxis 就把它们并排画在画布上。每个画框都是真实的 React 页面，不是图片。

<p align="center">
  <img src="docs/assets/design-gallery.webp" width="49%" alt="helAxis Design 画廊，展示可选的现成风格">
  <img src="docs/assets/design-canvas.webp" width="49%" alt="helAxis Design 设计画布，左侧是对话，右侧选中了一个落地页画框">
</p>

- **不只画 App 界面。** 手机、手表和桌面界面，落地页、幻灯片、海报都能做，同一份设计里可以混排不同尺寸。
- **指着哪里改哪里。** 选中一个画框或某个元素，直接说怎么改；也可以把备注钉在画布上，让 helAxis 逐条处理。
- **能点着走一遍。** 切到交互模式，按预设机型尺寸点击真实链接，在页面之间跳转。
- **随时回到旧版本。** helAxis 每完成一次修改就存一个版本，恢复旧版本时，当前内容也会先存下来。
- **方便带走。** 可导出图片、PDF 和渲染图，也可以发 `.vetdz` 分享包。设计稿本身是一个装着源码的 `.vetd` 目录，可以放进 Git。

点侧栏的 **设计**，从空白设计或现成风格开始。详见 [helAxis Design 使用指南](apps/docs-site/content/docs/product/design.mdx)。

### 多设备设计

helAxis Design 也能做多设备设计，画框按各自的屏幕尺寸来。

**手表**

<p align="center">
  <img src="docs/assets/design-watch-sleep.webp" width="49%" alt="用 helAxis Design 设计的手表睡眠概览页面">
  <img src="docs/assets/design-watch-recorder.webp" width="49%" alt="用 helAxis Design 设计的手表会议录音页面">
</p>

**iPad 与 iPhone**

<p align="center">
  <img src="docs/assets/design-ipad-meeting.webp" width="72%" alt="helAxis Design 交互模式下的 iPad 会议详情页面">
  <img src="docs/assets/design-iphone-community.webp" width="25%" alt="用 helAxis Design 设计的 iPhone 社区应用首页">
</p>

### Logo 设计

这是 helAxis 的应用标志：以 H 形枢纽表达贯通、连接与掌控。

<p align="center">
  <img src="apps/docs-site/public/images/helaxis-mark.webp" width="160" alt="helAxis 执枢标志：深色底上的白色 H 形枢纽">
</p>

## 自动化与批量任务

一个任务在普通会话里跑通之后，可以让它定时执行，也可以一次用到很多个目录上。

<p align="center">
  <img src="apps/docs-site/public/images/product/batch-tasks.webp" width="80%" alt="helAxis 批量任务页面，300 个目录排队，3 个同时运行">
</p>

**自动化：一个任务，按时执行**

- **时间随你定。** 可以只执行一次，也可以每隔几分钟、每小时、每天、每周、每月执行，或者写 cron 表达式。
- **新会话或接着聊。** 每次可以新建会话，也可以在同一个会话里接着运行，保留上下文。
- **结果发到聊天里。** 可以发到 Claw 对话，也可以通过 Webhook 发给群机器人。
- **执行情况有记录。** 历史里能看到成功、失败、跳过和错过的执行，点开就是对应的会话。

**批量任务：一份提示词，处理很多目录**

- **每个目录一个独立会话。** 提示词、模型和超时只设一次，同时跑几个由你定。
- **检查文件是否真的生成。** 写明每个目录必须产出哪些文件，文件齐了才算完成。
- **只重跑失败的。** 重置失败的目录，已完成的不受影响。

自动化在你的电脑上执行，需要 helAxis 开着、电脑没有睡眠。错过的执行会记录下来，但不会补跑。详见[自动化](apps/docs-site/content/docs/product/automation.mdx)和[批量任务](apps/docs-site/content/docs/product/batch-tasks.mdx)指南。

## 插件系统

插件可以给 helAxis 增加新的页面、面板和 Agent 工具。点侧栏的 **能力** 就能找到，技能、MCP 连接器和套装也在这里。

<p align="center">
  <img src="docs/assets/abilities.webp" width="49%" alt="helAxis 能力页，列出可以添加的插件、技能和连接器">
  <img src="docs/assets/plugin-detail.webp" width="49%" alt="Memory 插件详情页，可以停用、重载、查看权限和移除">
</p>

- **不只扩展对话。** 插件可以增加整页视图、活动面板和底部面板、文件预览、消息卡片和顶栏按钮。
- **给 Agent 加本事。** 插件可以注册工具和 Hook，也可以自带技能、MCP 服务、智能体和团队，还能接入模型、图像、视频和 OCR 服务。
- **权限由你批准。** 插件要声明自己需要什么权限，启用时由你授权，之后也能随时查看。
- **可以用自己的来源。** 把 GitHub 仓库添加为能力来源，私有仓库也行；也可以直接导入 `.vettapkg` 文件。

Git、helAxis Design 和内置浏览器本身也是插件。想自己写一个，不需要 helAxis 源码，用这条命令创建工程：

```bash
npx @vetta-org/plugin-cli init --id my-plugin --name "My Plugin"
```

后续步骤见[创建第一个插件](apps/docs-site/content/docs/plugins/getting-started.mdx)。

## 扩展模型

helAxis 提供不同重量的扩展入口，简单流程不必被做成完整插件：

| 扩展 | 适合做什么 | 指南 |
|---|---|---|
| **技能** | 让 Agent 遵循可重复的领域方法或工作流。 | [能力管理](apps/docs-site/content/docs/product/abilities.mdx) |
| **MCP** | 通过标准协议连接外部工具与数据。 | [MCP 连接器](apps/docs-site/content/docs/product/mcp.mdx) |
| **插件** | 扩展桌面 UI、文件、消息、工具与宿主动作。 | [插件开发](apps/docs-site/content/docs/plugins/overview.mdx) |
| **主题** | 替换视觉系统并提供主题专属页面。 | [主题开发](apps/docs-site/content/docs/themes/overview.mdx) |
| **SDK / RPC / CLI** | 在其他应用或进程中嵌入、驱动 Agent。 | [开发与集成路径](apps/docs-site/content/docs/developers/overview.mdx) |

插件通过 `plugin.json` 声明能力；高权限操作由宿主授权，并在运行时再次检查。插件运行在桌面渲染进程中，应被视为经过策展的代码，而不是任意代码沙箱。分发插件前请阅读[插件信任与权限模型](apps/docs-site/content/docs/plugins/manifest-and-permissions.mdx)。

## 本地运行与网络服务

helAxis 桌面端无需注册账号或使用订阅服务。模型请求发往你配置的端点，凭据保存在本地。要把推理留在本机，可在「设置 → 模型」中配置本地模型服务。选择云模型时，费用和配额由对应服务商决定。

更新来源由发行构建配置；helAxis 默认不内置能力市场，可按需添加自己的目录。设计模板目录和手机远程控制中继仍依赖外部服务。要独立发行，请配置自有更新和模板来源，并在桌面与手机端使用自建中继地址。

本地优先不等于完全没有网络流量。模型 Provider、MCP、插件、Webhook、IM 和更新源分别形成自己的数据边界。使用前请阅读：

- [安全与数据边界](apps/docs-site/content/docs/reference/security-and-data.mdx)
- [配置与数据路径](apps/docs-site/content/docs/reference/configuration-paths.mdx)
- [构建模式与环境变量](docs/desktop/build-modes.md)
- [安全策略](SECURITY.md)

## 仓库结构

本仓库是 Bun/TypeScript Monorepo，同时包含 Kotlin 与 Go 应用。依赖从应用指向可复用包，`packages/*` 不反向依赖 `apps/*`。

| 范围 | 职责 |
|---|---|
| [`apps/desktop`](apps/desktop) | Electron 桌面宿主与渲染层 |
| [`apps/cli-host`](apps/cli-host) | Coding Agent 的 CLI 宿主 |
| [`apps/docs-site`](apps/docs-site) | Next.js 文档站；部署时通过 `DOCS_SITE_URL` 配置正式站点域名 |
| [`apps/mobile/client-apple`](apps/mobile/client-apple) | Swift/SwiftUI 原生 iOS 客户端 |
| [`apps/mobile/client-android`](apps/mobile/client-android) | Kotlin Multiplatform Android 客户端（冻结在协议 v1） |
| [`apps/im-gateway`](apps/im-gateway) | Go 编写的 IM 旁路网关 |
| [`packages/ai`](packages/ai) · [`packages/agent`](packages/agent) | Provider 抽象与 Agent Loop |
| [`packages/coding-agent`](packages/coding-agent) · `packages/runtime-*` | 产品组合、运行时合同、工具、存储、MCP 与宿主适配 |
| [`packages/plugins`](packages/plugins) · [`packages/themes`](packages/themes) | 扩展 SDK、内置扩展与主题 |

架构细节与公共集成合同见[开发者架构文档](apps/docs-site/content/docs/developers/architecture.mdx)和 [`docs/adr/`](docs/adr/)。

## 开发与贡献

统一使用 Bun 和仓库脚本；不要在这个 Monorepo 中运行裸 `bun test`。

```bash
bun run check:quick              # 检查改动文件与架构边界
bun run check                    # 完整 lint、类型和架构守卫
bun run test:pkg <package-name>  # 定向包测试
bun run test:changed             # 运行当前 diff 影响的测试
```

Pull Request 发往 **`dev`** 分支。贡献地图、测试要求与评审门槛见 [`CONTRIBUTING.zh-CN.md`](CONTRIBUTING.zh-CN.md)，架构和 Agent 协作规则见 [`AGENTS.md`](AGENTS.md)。

问题和早期想法请使用当前发行方维护的讨论渠道；安全漏洞请通过发行方提供的安全渠道私下报告。

## 文档导航

- [用户与产品指南](apps/docs-site/content/docs/product/overview.mdx)
- [插件开发](apps/docs-site/content/docs/plugins/overview.mdx)
- [主题开发](apps/docs-site/content/docs/themes/overview.mdx)
- [SDK、RPC、CLI 与架构](apps/docs-site/content/docs/developers/overview.mdx)
- [故障排查](apps/docs-site/content/docs/troubleshooting.mdx)
- [`QUICKSTART.zh-CN.md`](QUICKSTART.zh-CN.md)：仓库环境准备
- [`CONTRIBUTING.zh-CN.md`](CONTRIBUTING.zh-CN.md)：参与贡献
- [`docs/adr/`](docs/adr/)：架构决策记录

文档站同时提供 [`llms.txt`](apps/docs-site/app/llms.txt/route.ts)、[`llms-full.txt`](apps/docs-site/app/llms-full.txt/route.ts)，以及每个页面的 Markdown 版本，方便 Agent 获取内容。

## 致谢与许可

helAxis 建立在广泛的开源生态之上，包括 pi、Codex CLI、MCP、Electron、React、Bun、models.dev，以及 [`NOTICE`](NOTICE) 中列出的项目。第三方清单、原始版权声明和授权要求以该文件为准。

本项目采用 [Apache-2.0](LICENSE) 许可。

## 贡献者

感谢每一位为这个项目做出贡献的人。参与开发请从 [`CONTRIBUTING.zh-CN.md`](CONTRIBUTING.zh-CN.md) 开始。
