---
status: accepted
---

# 桌面端发布使用私有 CI 与发行方托管更新源

本 ADR 接续并取代 [`ADR-0156`](./0156-desktop-drops-vetta-serv.md) 中
“内置 GitHub Releases 更新源、R2 仅作过渡”的历史方案；自 0.6.49 起，
应用更新和永久软件分发由发行方的 generic HTTPS feed 提供。

## 背景

Desktop 发布工作流曾同时把安装包、Android APK、更新清单与版本介绍上传到 GitHub Releases。
GitHub 仓库承担了用户下载与应用自动更新入口，因此应用分发与源码托管共享同一外部渠道。
发行方需要独立控制用户可访问的更新站点，并将桌面安装包、移动安装包与 GitHub Releases 隔离。

## 决策

- GitHub Actions 保留代码检出、质量检查、跨平台构建、签名校验和短期内部构建产物。
- GitHub Releases 不再用于安装包、更新清单、APK、图片或用户更新入口。
- 桌面 electron-updater 使用配置为 `generic` 的发行方 HTTPS 更新源；构建发布与清单上线都写入发行方对象存储。
- Android APK 上传至发行方对象存储的 `android/` 前缀；短期 CI 构建产物仍受 GitHub 仓库权限保护。
- 双语发布说明与图片随应用离线打包；`Full Changelog` 保存版本范围，不引用 GitHub compare 页面。
- GitHub 源码、Actions 工作流、用户主动配置的 Git/Marketplace/MCP 集成以及下载依赖的上游地址仍按各自职责工作；这项决策只关闭 GitHub Releases 作为产品分发渠道。

## 备选方案

- 删除 GitHub Actions：会同时失去现有的多平台构建、质量检查和签名自动化，超出解除用户下载渠道绑定的范围。
- 把公开 Release 改为仅创建隐藏或草稿的 GitHub Release：仍将安装包与版本 metadata 交给 GitHub Releases API，不满足分发渠道隔离。
- 在所有文档中删除 GitHub 提及：会破坏仍然明确支持的 Git 仓库、用户市场来源、MCP OAuth 与 GitHub Actions 集成。

## 后果

正式发布需要发行方提供 R2 bucket、HTTPS 更新源及上传 Secret；没有这些配置时，发布工作流会在准备阶段失败。
构建成功后的 GitHub Actions 产物按保留期限清理，只服务于仓库授权成员，不取代发行方的永久下载入口。
已经安装旧版、只检查 GitHub Releases 的客户端无法自动发现新的 generic 更新源；在新的 feed 配置发布前，
发行方必须给旧版用户提供一次人工下载迁移，或明确保留旧渠道的过渡方案。

## 闭源边界

本决策不修改 Apache-2.0、`NOTICE` 或供应链许可证信息，也不重新授权现有衍生代码。
项目许可证和第三方材料是否允许未来专有分发，需要权利人及法律顾问单独确认；关闭 GitHub Releases
不改变原有开源授权义务。
