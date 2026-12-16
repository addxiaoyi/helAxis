# 仓库迁移说明

## 仓库职责

- [`helAxis`](https://github.com/addxiaoyi/helAxis) 保存客户端产品代码、桌面与移动应用、CLI 宿主、文档站、共享运行时和构建/发布工具。
- [`helAxis-plugins`](https://github.com/addxiaoyi/helAxis-plugins) 保存自有插件实现、系统 preset、外置插件与插件市场目录源。
- Plugin SDK、Vite 构建工具和插件 CLI 供核心宿主依赖，归 `helAxis` 的 `packages/plugin-sdk`、`packages/plugin-vite` 与 `packages/plugin-cli` 所有。
- `packages/plugins` 是插件仓子模块挂载点。子模块保持独立 Git 历史，核心仓通过 gitlink 固定一个已推送的插件仓提交。

## 开发与构建

```bash
git clone --recurse-submodules https://github.com/addxiaoyi/helAxis.git
cd helAxis
bun install
bun run build
```

现有克隆通过 `git submodule update --init --recursive` 初始化插件源码。新增/更新插件时，先在 `helAxis-plugins` 提交并推送，再在核心仓更新 `packages/plugins` 子模块；从核心根 workspace 运行安装、构建与质量检查。不要把插件仓本身当成独立 Bun workspace 或在核心仓复制插件源文件。

## 发布历史

迁移保留既有发布说明正文，已发布内容不因换仓改写。原上游版本 tag 不导入 helAxis：它们指向旧仓提交，无法代表迁移后的核心仓与插件 gitlink。首个 helAxis 发行需推进到新的桌面版本号、编写对应的新双语发布说明，并由核心 `main` 提交创建 helAxis tag；迁移本身不创建 release tag。

完整边界决策见 [ADR-0171](adr/0171-helaxis-core-and-plugin-repository-boundary.md)。
