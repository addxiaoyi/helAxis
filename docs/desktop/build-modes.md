# 构建模式与环境变量

*[English](./build-modes.en.md)*

helAxis Desktop 只有一种发行形态：**独立客户端，不连接业务服务端**。账号登录、订阅与积分、云端能力市场、远程模型目录这些依赖服务端的能力已经移除，决策记录见 [ADR-0156](../adr/0156-desktop-drops-vetta-serv.md)。

客户端和本地运行能力均由发行方掌控：会话与 Agent 本地运行，用户自选模型 Provider、扩展来源与托管主机；工作流集成由用户自行配置。

系统能力市场从随应用打包的本地目录加载，可离线浏览和安装。扩展包可以随 helAxis 应用本地分发；该构建不从 GitHub 拉取市场目录。
Git/GitHub 仍可作为用户主动配置的项目克隆和个人扩展来源，不参与自动更新或官方市场目录分发。

---

## 打包构建

Windows、macOS、Linux 使用同一个入口；脚本按当前宿主选择平台。桌面客户端更新和安装包发布使用发行方自建的通用 HTTPS 更新源；构建时设置 `VETTA_UPDATE_PROVIDER=generic` 与 `VETTA_UPDATE_URL`。

```bash
cd apps/desktop
bun run dist:opensource
```

需要只生成解压目录用于验证时：

```bash
bun run dist:opensource -- --target dir
```

开发构建可在 `apps/desktop/.env.opensource` 配置自托管更新源：

```bash
VETTA_UPDATE_PROVIDER=generic
VETTA_UPDATE_URL=https://updates.example.com/desktop/stable
VETTA_HOMEPAGE_URL=https://helaxis.example
VETTA_MAINTAINER_EMAIL=release@helaxis.example
```

Linux 包需填写自有 HTTPS 官网和联系邮箱，打包会将这些值写入发行方元数据。

构建环境**不接受** `VETTA_SERVER_URL` / `VETTA_SITE_URL`——登录、官方市场与远程模型目录都不在产物里，配置它们会直接让前置检查失败。

## 环境变量文件

`.env.*` 一律不纳入版本控制。`apps/desktop/.env.example` 是变量索引，复制成 `.env.development` 后按需修改。

打包时用 `VETTA_BUILD_ENV=<mode>` 指定加载哪个 `.env.<mode>`：

```bash
VETTA_BUILD_ENV=production bun run pack     # 读 .env.production
bun run pack:test                           # 等价于 VETTA_BUILD_ENV=test
```

优先级：**命令行内联 > 进程环境变量 > `.env.<mode>` > `.env` > 代码默认值**。

### 参考：典型的 `.env.production`

自建 generic 更新源的示例——请替换成你实际托管的更新端点与存储桶：

```bash
VETTA_UPDATE_PROVIDER=generic
VETTA_UPDATE_URL=https://updates.example.com/desktop/stable
VETTA_R2_BUCKET=your-release-bucket
VETTA_R2_PREFIX=desktop/stable
VETTA_TENANT=common
VETTA_SPEECH_INPUT_ENABLED=false
```

### 参考：典型的 `.env.test`

```bash
# 自建测试更新源示例。
VETTA_UPDATE_PROVIDER=generic
VETTA_UPDATE_URL=https://updates.example.com/desktop/test
```

---

## 变量参考

### 构建期裁剪

| 变量 | 说明 |
| --- | --- |
| `VETTA_SPEECH_INPUT_ENABLED` | `false` 时不打包语音模型、Sherpa 原生运行时与语音入口。缺省开启 |
| `VETTA_TENANT` | 系统插件租户，决定打包哪些 preset 插件。取值见 `packages/plugins/tenants.json` |
| `VETTA_BUILD_ENV` | 指定加载哪个 `.env.<mode>` |

### 开发期开关

| 变量 | 说明 |
| --- | --- |
| `VETTA_SHOW_UI_THEME` | `true` 时在外观设置里显示「界面主题」区段 |

### 自动更新

| 变量 | 说明 |
| --- | --- |
| `VETTA_UPDATE_PROVIDER` | `generic`（自托管 HTTPS 更新源） |
| `VETTA_UPDATE_URL` | `generic` 用，适用于 R2、自建对象存储或静态 HTTPS/CDN 根路径 |
| `VETTA_R2_BUCKET` · `VETTA_R2_PREFIX` | R2 bucket 与更新制品上传路径 |
| `VETTA_HOMEPAGE_URL` · `VETTA_MAINTAINER_EMAIL` | Linux 安装包需要的发行方官网与联系邮箱，不配置时 Linux 打包会报错 |

更新源是构建配置，与操作系统无关。三种平台均使用 generic provider 和发行方托管的 HTTPS feed。平台细节见 [macOS](./macos-auto-update.md) 与 [Windows](./windows-auto-update.md)。

### 可观测性

| 变量 | 说明 |
| --- | --- |
| `VETTA_MAIN_SOURCEMAP` | 仅本地调试 Main 堆栈时单独生成 Source Map |
| `VETTA_TRACING` | 设为 `langfuse` 开启 Agent / LLM / 工具调用全链路 trace |
| `VETTA_TRACING_TRACE_NAME` · `LANGFUSE_PUBLIC_KEY` · `LANGFUSE_BASE_URL` | Langfuse 配置 |
| `LANGFUSE_TRACING_ENVIRONMENT` · `LANGFUSE_RELEASE` · `OTEL_SERVICE_NAME` | 可选元数据 |

---

## 机密变量

**以下变量不要写入任何 `.env` 文件**，只通过 shell 环境或 CI Secret 注入：

- **Cloudflare R2 上传凭据**：`VETTA_R2_ACCOUNT_ID`、`VETTA_R2_ACCESS_KEY_ID`、`VETTA_R2_SECRET_ACCESS_KEY`
- **macOS 签名与公证**：`CSC_LINK`、`CSC_KEY_PASSWORD`、`APPLE_ID`、`APPLE_TEAM_ID`、`APPLE_API_*`
  CI 变体：`MACOS_CERTIFICATE_P12_BASE64`、`MACOS_CERTIFICATE_PASSWORD`、`APPLE_API_KEY_P8_BASE64`、`APPLE_API_KEY_ID`、`APPLE_API_ISSUER`
  一个都不设则产出未签名包；要签名则必须全部齐全。流程见 [apple-code-signing.md](../deploy/apple-code-signing.md)
- **Langfuse**：`LANGFUSE_SECRET_KEY`

`VETTA_REQUIRE_MAC_SIGNATURE=1` 仅供 macOS CI 产物校验步骤使用，不是客户端配置。

---

## CI

`.github/workflows/desktop-release.yml` 在 `prepare` job 解析构建配置，并写入 `desktop-production` Environment。优先级：

1. **Actions → desktop-release → Run workflow 表单**（仅 `workflow_dispatch`；选 `default` 或留空表示不覆盖）
2. **Environment / 仓库 Variables**（job 声明了 `environment: desktop-production` 时，Environment 覆盖同名仓库变量）
3. tag 与 stable/test 发布需配置 `VETTA_R2_BUCKET` 和 HTTPS `VETTA_UPDATE_URL`；系统不会从代码仓库坐标推导发行地址。

Actions secret 仅供授权构建与发布任务访问。开发版 workflow 保留 30 天的私有构建产物，正式用户通过发行方对象存储和 HTTPS feed 获取安装包与更新清单；GitHub Releases 不接收应用安装包、APK、发布图片或更新 metadata。

发布配置放在 Settings → Environments → `desktop-production` → Environment variables：

```
VETTA_UPDATE_PROVIDER = generic
VETTA_UPDATE_URL = https://updates.example.com/desktop/stable
VETTA_R2_BUCKET = your-release-bucket
VETTA_R2_PREFIX = desktop/stable
VETTA_HOMEPAGE_URL = https://helaxis.example
VETTA_MAINTAINER_EMAIL = release@helaxis.example
```

将官网和联系邮箱设置为 `desktop-production` Environment variables；Linux 安装包会展示 helAxis 发行方信息。test 构建切换到 `desktop-test` Environment，该环境也需要配置相同的发行方信息。

test 通道应使用单独的 `desktop-test` environment、bucket prefix、`VETTA_UPDATE_URL_TEST` 和上述发行方官网、联系邮箱。

表单可以覆盖租户、语音开关、更新 URL 和通道。**不要在表单里填 R2 凭据、证书或 DSN**——它们通过 Secrets 注入。

发布矩阵前会先等待独立质量 Job：根 `bun run check`、质量脚本测试、Desktop packaging 合同测试全部通过后才开始平台构建。每个平台构建后还会校验 updater metadata、hash 和 blockmap（macOS 含签名公证）。

匹配 Desktop 版本的 tag，以及 channel 为 `stable` / `test` 的手动运行会将安装包发布至自有 R2 bucket；其他手动构建只保留权限受仓库保护、保留 30 天的 Actions artifacts。各平台生成的更新清单暂存于 `pending/<版本>/`，待全部桌面平台构建成功后由 `desktop-promote` 发布。GitHub Actions 只负责授权 CI 和 R2 发布，不使用 GitHub Releases 作为面向用户的下载或更新渠道。失败重跑方法见 [发版下载与失败恢复](./release-ci.md)。
