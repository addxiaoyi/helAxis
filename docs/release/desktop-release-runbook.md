# helAxis 桌面端发布手册

本手册记录发布方控制的安装包、对象存储和应用内自动更新流程。GitHub Actions 负责授权 CI 构建与检查，GitHub Releases 不参与用户文件分发。

## 实现入口

- [Desktop 发布 workflow](../../.github/workflows/desktop-release.yml)
- [对象存储清单晋级 workflow](../../.github/workflows/desktop-promote.yml)
- [通道与发布配置解析器](../../scripts/release/resolve-desktop-release-config.mjs)
- [配置合同测试](../../scripts/release/resolve-desktop-release-config.test.mjs)
- [发布 workflow 合同测试](../../scripts/quality/desktop-release-workflow.test.mjs)
- [应用更新 feed 构建契约](../../apps/desktop/scripts/resolve-update-publish-config.mjs)
- [R2 清单晋级脚本](../../apps/desktop/scripts/promote-update-metadata-r2.mjs)
- [实际安装升级 workflow](../../.github/workflows/desktop-upgrade-e2e.yml)
- [桌面打包说明](../../apps/desktop/scripts/README.md)
- [更新状态机手册](../desktop/windows-auto-update.md)
- [macOS 更新与签名手册](../desktop/macos-auto-update.md)
- [许可证与分发渠道决策](../adr/0170-desktop-distribution-uses-private-ci-and-self-hosted-releases.md)

## 分发边界

- 桌面应用、APK 和发布说明图片由 helAxis 与发行方托管域名分发。GitHub Releases 停止承载用户下载文件，但已安装的 GitHub-fed 客户端仍可能向原 GitHub release 请求更新信息。
- GitHub Actions 负责 workflow 编排与构建；build-only Actions artifact 仅限仓库获准用户访问，保存 30 天。
- R2 对象存储用作桌面安装包、APK 和自动更新清单的永久源；构建与晋级通过 Secrets 访问写 API。
- 更新客户端读取配置时打包进去的 `generic` HTTPS feed；运行时不从 GitHub 仓库推导更新域名。
- GitHub Releases 无用户分发职责。Git tag、源码检出、Actions、依赖下载与用户明确配置的 Git/MCP/GitHub 服务独立保留。
- 当前 workflow 删除 GitHub 用户下载后，旧版本仍按安装包内原有的 GitHub 或旧 generic 地址轮询。GitHub 更新发布与 GitHub 产品下载是不同的边界；现有的发行 workflow 已禁用该渠道，发布说明里需说明这一限制。更新签名或来源没有运行时迁移开关。迁移细则见下方“旧客户端更新源迁移”。
- 仓库既有的许可证、作者和上游 notices 不随托管地址迁移而改变。本次渠道隔离不改变代码使用权，也不构成由 Apache-2.0 重新授权为闭源商业软件的结论。

## 旧客户端更新源迁移

新客户端的 `app-update.yml` 从安装包读取发行方 HTTPS generic feed；已安装的旧客户端继续使用**构建进其原始安装包**的更新配置，不会读取新 feed 配置、当前 Git 仓库设置或 DNS 中其他发布端点。

| 旧安装包的更新源 | 自动迁移条件 | 若保留旧通道不可接受 |
| --- | --- | --- |
| GitHub Releases | 旧客户端必须还能访问其安装包绑定的仓库；只能沿用旧 Release 更新路径发布一个指向新 HTTPS feed 的过渡安装包。此步骤需要对旧仓库有实际发布权限，不能由 R2 的文件替代。 | 通过发行方单独控制的官网/安装包页面或其他可达通道发布当前签名安装包，通知旧用户手动安装。停止旧 Release 后，仍停留在旧版本的安装需手动迁移。 |
| 旧 generic feed | 必须确认旧 hostname、DNS、bucket 与写入凭据仍由发行方合法控制；在原 feed 发布过渡包并保留旧清单和文件，直到客户升级。 | 先从发行方控制的页面分发新安装包，并明确声明无法继续自动升级的旧版本。不得复用或假定仍有权控制上游域名。 |

正式切换顺序：①从曾发布的各平台旧安装包及相应 tag 确认实际 `app-update.yml` 和签名身份；②分别确认 GitHub legacy updater 及旧 generic hostname 的权属和可用凭据；③确保发行方 HTTPS feed 已可公开读取其版本清单、安装包和增量文件；④按上表选择旧源 bridge build 或人工安装迁移；⑤使用旧版真实安装包确认 bridge 升级完成后写入新 feed，并在每个平台分别验证新版本能读到 release metadata；⑥决定并记录迁移窗口，窗口结束后再停用经授权保留的旧通道，并从发行方官网保留直接下载入口。

本仓库当前已拒绝 GitHub updater provider，桌面发布 workflow 也不再向 GitHub Releases 上传安装包；因此 **GitHub-fed bridge build 不是当前工作流可发布的更新**。只有发行方实际取得旧 Release 的仓库权限、签名能力并专门恢复该 legacy 发布路径后，GitHub-fed 客户端才可能收到自动 bridge；否则使用手动安装。

Generic-fed bridge 只在旧 endpoint 仍由发行方合法控制，并且其上传权限、签名及旧 updater 清单文件都可用时成立。过渡版本沿用的 updater 与**新的**目标 feed 要在构建时确定，再依授权把同一已签名版本发布到仍受控的旧 endpoint。过渡版本不能覆盖原版本化文件，也不能跳过现有 Windows、macOS 签名要求或 Linux feed/package 验证。没有完成旧安装包/权限盘点和真实升级验证前，不退役旧 generic endpoint，不发布要求旧 GitHub Release access 的更新。此次迁移**不为任何旧域名或 GitHub 仓库宣称所有权**。

发行方尚未将官方 homepage、联系邮箱、stable/test HTTPS feed 的最终 hostname 配置在当前工作区环境中；现有 `*.invalid` 地址只用于自动化测试，不是发布配置。

## 构建依赖与运行时外连

以下下载属于**构建或能力按需准备**，与产品更新 feed 不同。迁到发行方域名之前保留现有上游、可用功能、版本锁定及来源校验；不要把用户主动配置的 Git / MCP / 自定义 Marketplace 地址误归类为 helAxis 下载通道。

| 资源 | 触发与现状 | 发行方托管步骤 |
| --- | --- | --- |
| Node.js / Python | 打包时从 `apps/desktop/src/main/runtimes/manifest.json` 下载；Node 首选 npmmirror，Python 的兜底源为 GitHub。桌面安装时包含本机平台 Node/Python 包，运行时仍能按需补装 runtime。 | 同版本、同平台维护自己的归档镜像及 manifest 地址；替换前分别验证打包使用、安装时解压和按需补装。保留 archive 可读性、版本与签名校验及原 license；镜像未完整前不移除当前 fallback。 |
| MinGit | 仅 Windows 缺少系统 Git、用户触发托管 Git 安装时下载；manifest 优先 `registry.npmmirror.com`、GitHub 后备，并在解压前比对固定 `sha256`。 | 以版本、架构、文件名设发行方 HTTPS 镜像条目；保留每平台的现有 SHA-256 验证，并让人工安装与系统 Git 优先行为不变。只有所有包存在并通过验证后才能取消备用来源。 |
| `fd` / `rg` | coding-tool 不存在于 `PATH` 时按需访问 GitHub Releases API 查询 `latest`，然后下载对应平台归档；版本未固定为 helAxis release。 | 先给每个工具、平台和架构选定并测试过的版本，建立发行方 runtime index 与归档目录，让最新版本可控发布；切换 metadata/download 到该 index，保留 offline、系统 PATH 优先、归档解压和可执行文件定位行为。不要用静态重定向代替版本索引。 |
| Windows sandbox | Windows 发布和 `desktop-packaged` CI 在打包时从当前仓库所属 owner 的 `codex` 仓库 GitHub Release 取得仓库指定版本；当前脚本检查归档与每个二进制的 SHA-256、提交 manifest 和 host capability。 | 将指定同版 release 包迁到发行方存储，改 `.github/actions/prepare-windows-sandbox/action.yml` 下载地址；保留提交版本、归档/二进制校验和 capabilities 检查，验证两个 Windows 架构后再切换。 |
| Linux bubblewrap | Linux 打包脚本 `apps/desktop/scripts/prepare-bwrap.js` 按版本从 GitHub 下载源码后编译并打入 Linux 包；跳过变量仅供显式构建场景。 | 先将对应源码归档和完整 LGPL-2.0-or-later 对应源代码放在发行方可长期获取的位置；将构建下载地址改为该只读镜像，验证目标架构编译和 Linux 沙盒运行。 |
| npm / pip registries | Runtime manager 使用 Node/npm 与 Python/pip，默认配置的源是 `registry.npmmirror.com` 和 `pypi.tuna.tsinghua.edu.cn`，并非 helAxis 自有源。 | 若要求移除运行时第三方 registry 依赖，先建覆盖所需包及文件版本的自有 registry/proxy，明确新装依赖需要访问什么服务，再替换 `manifest.json` 中 `mirrors` 项；不要假设换 DNS/CDN 能提供完整 registry 语义。 |

`manifest.json` 中的来源属于上游/第三方地址，应用更新 feed 属于另一个渠道；替换地址不会替代各自锁版本、校验、许可和兼容性责任。切换前应从干净的构建环境完成目标平台打包、断开备用源后测试预置安装及所有按需安装入口；切换结果记录在发行 runbook 中。最终镜像 hostname 仍待发行方决定，本轮没有改成虚构域名。

## Workflow

发版解析器由一个稳定事实源控制发布判断：

| 设置 | 语义 |
| --- | --- |
| 触发器 | 匹配 `v<package-version>` tag 或手动 `workflow_dispatch` |
| `channel=default` | 只构建；可选下载私有 Actions artifact |
| `channel=test` | 发布候选到隔离的 `desktop-test` 对象路径 |
| `channel=stable` | 发布稳定版本到 `desktop-production` 对象路径 |
| `build_version` | 仅 `test` 使用；tag 和 stable 版本来自桌面 `package.json` |
| 更新地址 | 由 `VETTA_UPDATE_URL` 提供 HTTPS feed；没有默认公网域名 |

发布图：

```mermaid
flowchart LR
    A[v<package-version> tag 或 workflow_dispatch] --> P[prepare]
    P --> Q[质量、发布说明、packaging tests]
    Q --> B[Windows ×2 / macOS ×2 / Linux]
    Q --> M[Android Release APK]
    B --> AR[build-only 私有 Actions artifact]
    M --> MR[Android 私有 Actions artifact]
    B -->|正式发布| R[R2 版本化桌面安装包和 pending metadata]
    M -->|正式 stable 发布| RA[R2 android/ APK]
    R -->|所有桌面平台成功| U[desktop-promote 发布 generic HTTPS metadata]
```

发布前，quality job 按序运行 `bun run check:full`、`bun run test:quality`、Desktop packaging tests、发布说明格式检查和 IM gateway Go tests。macOS 正式产物执行签名和公证。

各平台先在 Actions runner 验证制品，再把版本化安装包与 blockmap 上传到 `VETTA_R2_PREFIX`，把更新清单留在 `pending/<version>/`。每个桌面平台成功后只上传动作产物，不使客户端 feed 可见。全部桌面 matrix 成功后，`desktop-promote` 合并 Windows/macOS 元数据、核对它引用的文件与远程版本，再公布公开 HTTPS feed。

Android 发版使用独立版本号和固定签名，APK 写入 `<prefix>/android/`；构建 artifact 另供获准用户临时下载。test 和 build-only 不运行 Android R2 发布 job。

## GitHub Environments

| Environment | 作用 | 建议约束 |
| --- | --- | --- |
| `desktop-production` | stable 更新源、R2 和签名材料 | 为发布配置 required reviewers；设置 production R2 secrets |
| `desktop-test` | 隔离的 test feed 与 R2 prefix | 单独 test bucket/path 和 HTTPS URL，不复用 stable metadata |

Variables 提供非敏感值，如 `VETTA_RELEASE_CHANNEL`、`VETTA_TENANT`、`VETTA_SPEECH_INPUT_ENABLED`、`VETTA_R2_BUCKET`、`VETTA_R2_PREFIX`、`VETTA_UPDATE_URL`。可选 `VETTA_R2_PREFIX_STABLE`、`VETTA_R2_PREFIX_TEST`、`VETTA_UPDATE_URL_STABLE` 和 `VETTA_UPDATE_URL_TEST` 应分别与每个发行路径对应。

发布 Secrets 为 `VETTA_R2_ACCOUNT_ID`、`VETTA_R2_ACCESS_KEY_ID` 与 `VETTA_R2_SECRET_ACCESS_KEY`。production macOS 签名使用 `MACOS_CERTIFICATE_P12_BASE64`、`MACOS_CERTIFICATE_PASSWORD`、`APPLE_API_KEY_P8_BASE64`、`APPLE_API_KEY_ID`、`APPLE_API_ISSUER` 与 `APPLE_TEAM_ID`。Android 签名使用 `VETTA_ANDROID_KEYSTORE_BASE64`、`VETTA_ANDROID_KEYSTORE_PASSWORD`、`VETTA_ANDROID_KEY_ALIAS` 和 `VETTA_ANDROID_KEY_PASSWORD`。令牌和签名材料不得写入 Variables、workflow inputs 或文档。

## 发布操作

1. 核对 `apps/desktop/package.json`、`bun.lock` 和 `.github/release-notes/v<version>.md` 的版本号一致。release notes 在 English / 中文段落保留面向用户的文本，`Full Changelog` 记本地相邻版本范围。
2. 配置 `VETTA_R2_BUCKET`、对应的 `VETTA_R2_PREFIX` 与 `VETTA_UPDATE_URL`。先在 test feed 验证再配置 stable。
3. 合并完成后创建与 `package.json` 版本一致的 `v<version>` tag。release workflow 忽略 tag 上残留的 dispatch 输入，读取 production Environment 配置。
4. `workflow_dispatch` 的 build-only 使用 `channel=default`，制品作为私有 30 日 Actions artifact；发布 test 或 stable 时在提交的工作流页面显式选通道，并检查 job summary 里的 `should_publish`、bucket、prefix 与 URL。
5. 确认所有平台 build 成功后 `desktop-promote` 完成公网更新 feed 检查。安装包上传、APK 上传、metadata 晋级、旧客户端真的完成自动升级分别是独立证据。

正式版本使用 desktop `package.json` 的版本号。`build_version` 只能用于 test；test 候选版本高于测试基线，stable 永远与 desktop package version 相同。其他以 `v*` 命名的仓库 tag 经 prepare 阶段跳过 desktop 构建。

## 真实升级验证

真实安装升级使用 `desktop-upgrade-e2e`。先通过 `desktop-release` 构建并发布 test 基线和高一版本的 candidate，检查两个版本化安装包均保存在 test prefix，并确认公开 `VETTA_UPDATE_URL_TEST` 路径能读到与 prefix 对应的更新 metadata。之后在 `desktop-upgrade-e2e` 选择相同的 `baseline_version`、`candidate_version`；`update_url` 可留空使用 Environment 的 `VETTA_UPDATE_URL_TEST`。

workflow 在 Windows、macOS 和 Linux 安装真实基线包，通过应用 updater 执行 `check → download → install → quit → restart`，并从新进程检查 candidate 版本。桌面升级 E2E 使用测试时应避免部署真正用户的 production feed；只有用户提供隔离的测试授权后才运行可能发布制品的任务。

Run 中应能看到这些证据：

- candidate package metadata 的 `version` 与 updater 新版本一致。
- manifest 引用的 installer、blockmap、size 和 SHA-512 与公开文件一致。
- test feed metadata 的 URL 和 R2 key 使用同一 test prefix。
- E2E 记录真实旧版进程退出、新版重启和版本确认。

CI Artifact 的存在只证明 workflow 保存了内部文件；它不代表用户下载域可见，也不代表 R2 `PutObject` 或 `desktop-promote` 发布成功。HTTP 200、APK 上传和真实签名安装也分别是独立证明。

## 发布故障恢复

原 workflow run 的 **Re-run failed jobs** 使用相同提交和 workflow 定义；源码修复则需要新提交与新 run。构建 matrix 关闭 fail-fast，各平台独立完成验证。

| 失败阶段 | 处理 |
| --- | --- |
| `quality` | 修复质量、packaging、Go 或 release notes 错误并用包含修复的 workflow run 发布 |
| `build <platform>` | 重跑对应平台；R2 中相同的不可变版本化安装包跳过，不同文件拒绝覆盖 |
| `android` | 检查 Android 版本、keystore 与签名后重跑；APK 使用含桌面和 Android 版本的独立对象名 |
| `promote` | 确认 Windows、macOS 双架构及 Linux 的 staging metadata 和 R2 credentials，再在原 workflow 中重跑 |

更新清单必须最后上传；不得为了清除失败而将 `latest*.yml` 提前公开。R2 已发布后出现不可修复错误时，保留线上版本并发一个更高版本的修复包，不使用同一版本号覆盖安装包。

## 维护约定

- 保持 workflow、配置解析器、配置测试、workflow 合同测试与本手册同步。
- 不通过删除 CI、停用质量步骤或降低测试要求来更换公开下载源。
- 不将 Pages、GitHub Releases 或 Actions artifact 当作永久公开安装包源。
- 变更 updater 结构时，运行 `bun run test:quality`、定向 Desktop packaging tests 和 `bun run check:quick`。
- 发布说明图片在 `apps/desktop/resources/release-notes/images/v<version>/` 本地校验并随应用打包；Release body、外部 URL 和远程附件均不再作为依赖。
- 不把 R2 Secret、Access Key、Apple/Android 签名材料、Cookie 或用户数据写入日志、说明和 CI summary。

闭源发布计划需单独评估 Apache-2.0、`NOTICE` 和每个打包依赖/插件/资产的许可证及版权归属。此分发手册不移除任何授权声明，也不承诺这些依赖都允许专有再分发；使用正式分发之前应先由相关权利人或顾问确认授权范围。

审查入口：[闭源发行许可核对清单](./closed-source-distribution.md)。
