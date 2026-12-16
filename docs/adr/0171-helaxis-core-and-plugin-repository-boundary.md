---
status: accepted
---

# helAxis 核心仓与插件源码仓分离

## 背景

桌面客户端、跨端客户端、文档站、构建工具与系统插件过去位于同一源码树。仓库拆分后，客户端仍需在一个 Bun workspace 中解析 SDK、构建器、CLI 和系统插件依赖，同时插件团队需能独立维护自有插件源码。

## 决策

- `helAxis` 持有客户端应用、共享核心包、`packages/plugin-sdk`、`packages/plugin-vite`、`packages/plugin-cli`、构建与发布工具。
- `helAxis-plugins` 持有自有插件实现，包括 preset、external 插件及插件清单；核心仓以 `packages/plugins` 子模块固定插件仓的公开提交。
- 系统 Preset 和外置插件仍由核心仓根 Bun workspace 统一安装、构建与校验。维护者从核心仓根目录运行依赖安装和构建，避免拆分宿主依赖和锁文件事实源。
- 插件先在 `helAxis-plugins` 完成提交并推送；核心仓再更新子模块 gitlink。核心 PR 只可引用远端可访问的插件提交。
- 本次迁移沿用代码历史，但不迁入或伪造上游版本 tag；首个 helAxis 发行版本必须使用新版本号和新发布说明。迁移前的版本说明保持原文，用于历史记录。

## 后果

- 浅克隆需显式初始化子模块；CI 的 Bun workspace 任务必须使用 recursive submodule checkout。
- Release tag 指向的核心提交同时固定插件仓版本；发版摘要从核心 tag 与子模块 gitlink 取插件变更。
- 仓库分离不改变已安装客户端、插件运行时布局、包名或系统插件构建合同。
