# 快速开始

<p align="center"><a href="QUICKSTART.md">English</a> · <b>简体中文</b></p>

两条路：安装现成构建，或从本仓库跑桌面应用。

## 直接使用

macOS、Windows、Linux 安装包：

从项目发行方提供的渠道获取客户端安装包。

安装后，引导会带你配置模型（BYOK）和权限。产品文档维护在 [`apps/docs-site/content/docs/`](apps/docs-site/content/docs/)。

从源码检出得到的是 **lite** 构建：无 helAxis 登录、无订阅，密钥留在本机。构建模式见[构建模式](docs/desktop/build-modes.md)。

### NixOS

启用 flakes 后，可在仓库根目录运行或安装官方 x86_64 AppImage。

```bash
nix run .#vetta          # 临时运行
nix profile add .#vetta  # 安装并添加应用菜单入口（Nix 2.30 及以上）
```

使用 Nix 2.30 之前的版本时，请用 `nix profile install .#vetta` 安装。

要在系统中注册 `.vettapkg` 文件和 `vetta://` 链接，请在 NixOS 配置中添加发行方维护的 helAxis flake 输入。

更新方式请参考发行方提供的安装包与 flake 配置说明。

## 从源码开发

需要 **Bun 1.3+** 和 **Node 20+**。支持 macOS、Windows、Linux。

```bash
git clone --recurse-submodules https://github.com/addxiaoyi/helAxis.git
cd helAxis
bun install
```

已有克隆请先运行 `git submodule update --init --recursive` 再安装依赖。`packages/plugins` 是 [`helAxis-plugins`](https://github.com/addxiaoyi/helAxis-plugins) 的固定版本源码子模块，插件通过核心仓根 workspace 构建。SDK、Vite 构建工具与 CLI 保留在本仓的 `packages/plugin-sdk`、`packages/plugin-vite` 和 `packages/plugin-cli`。

### 桌面应用

```bash
cd apps/desktop
bun run dev
```

会同时启动 Vite renderer、主题开发服务器和 Electron。数据目录是 `~/.vetta-dev`，不会动已安装应用的 `~/.vetta`。

| 命令 | 数据根 | 什么时候用 |
|---|---|---|
| `bun run dev` | `~/.vetta-dev` | 默认沙箱 |
| `bun run dev:home` | `~/.vetta` | 希望开发构建读写真实用户数据 |

仓库**根目录**的 `bun run dev` 只监视核心库，不会启动应用。

### 文档站

```bash
bun run --cwd apps/docs-site dev
```

默认 `http://127.0.0.1:4321`。公开文档在 `apps/docs-site/content/docs/`。

### 实际会跑的检查

```bash
bun run check:quick        # 对改动文件跑 Biome + 架构守卫
bun run check              # 开 PR 前：lint + 类型 + 守卫
bun run test:pkg ai        # 单包；`bun run test:pkg --list` 查看包名
```

不要直接跑 `bun test`。Windows 上会用错 runner；请用 `bun scripts/quality/run-vitest.mjs --run <file>` 或 `bun run test:pkg`。

打包、环境变量和 lite/full 开关：[构建模式](docs/desktop/build-modes.md)。贡献地图和 PR 门槛：[CONTRIBUTING.zh-CN.md](CONTRIBUTING.zh-CN.md)。
