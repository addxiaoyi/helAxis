# helAxis 闭源分发许可核对清单

本清单用于划分要核实的材料，不作法律意见，也不表示所有权人已批准改变产品许可。现有 `LICENSE` 标注 Apache License 2.0，`NOTICE` 同时记录上游衍生代码、内置二进制、模型和插件目录；**删除 GitHub 产品下载或更名不能替代各授权人的许可，也不能移除有效的许可证与 NOTICE 文本**。

## 每次发行前

- [ ] 从**最终各平台安装包**导出实际文件清单与软件依赖清单；覆盖默认 `tenants.json` 选择的 system plugins、内置 14 项 Marketplace 插件、运行时 `vendor`、沙盒/sidecar、`resources` 与 `extraResources`。不要以源码中存在但没有打入该安装包的 `externals` 或 `pending` 目录推定其已发布。
- [ ] 对照每个已打包文件与准确版本的依赖 manifest、LICENSE/COPYING、上游 NOTICE、模型与图片/图标/字体许可；确认 `packages/plugins/marketplace.json` 的 license 字段有与实际发布内容一致的许可文件。Marketplace staged plugin 只在源码提供时复制单个 `LICENSE`；没有该文件时先查清著作权和原授权再确定能否发行。
- [ ] 将根目录 Apache-2.0 `LICENSE`、适用的完整第三方 `NOTICE` 及单项 MIT/BSD 等许可正文、版权行与修改标注实际放进每种最终发行包或其**随安装包离线可访问**的法律/致谢页面；repo 根目录的 `LICENSE` 和 `NOTICE` 当前没有明确的 `extraResources` stage mapping，源码留存不等于已随产品交付。
- [ ] 核验 Apache-2.0 第三方作品的著作权行、NOTICE、显著修改说明、必要源代码声明与商标约束；只对权利人确实拥有或已另行取得专有授权的自有代码拟定闭源许可。保留仍然属于原上游的 `NOTICE` 和 provenance，不删除上游许可要求的 attribution。
- [ ] 对闭源发行中的每个重写、改编、供应链归档和从旧仓库迁入的插件，保存可佐证著作权、贡献授权和许可链的依据；原开源仓库的许可证不自动授予 helAxis 对他人著作权进行专有授权的权利。
- [ ] 确认执行 **LGPL-2.0-or-later** 的 bubblewrap 对应版本源码及构建/修改信息可由最终用户获得，且该独立二进制的分发方式满足适用的 LGPL 条件；以实际随包二进制和来源为依据，另请顾问复核。
- [ ] 对 PP-OCRv5 模型及字典、PSF CPython、Node、Windows sandbox、内置插件 archives、npm 原生工具和图标资源分别附上实际随包版本对应的第三方许可与来源；不以 README 的许可证标签替代逐文件审查。
- [ ] 检查 `catalog/THIRD-PARTY-NOTICES.md` 列出的 MIT 与 CC-BY-4.0 设计内容及其可见署名，确认其 notice 和授权文字实际随插件、ASAR/resource 或离线法律页面打包；核对 `images` / `photos` 及 catalog preview 的图片来源及各自 reuse 条件，不能从风格说明、旧目录结构或单个 LICENSE 推断图片可分发。

## 尚未核实的组件

- 当前打包的 14 个 Marketplace entry 都有 `license` 字段，但其中 12 项 workspace plugin folder 没有独立顶层 `LICENSE` 或 `NOTICE`；打包脚本会从 plugin folder 按白名单复制单个 `LICENSE`，不会一并 stage 发行包目录中的根 LICENSE，也不会递归扫描依赖的 NOTICE。已看到的具体来源包括 LobeHub provider icon MIT（`cli-proxy-api/assets/providers/LOBE-ICONS-LICENSE`）、MIT 兼 Apache 表述的 `xiaohongshu-mcp` runtime、随锁文件 Pin 的 CLIProxyAPI native artifacts 以及 npm transitive licenses；都要按**实际发布的 target platform archive/文件**逐项核对，而不能只信一个总标签。
- 默认 12 个 system preset 的 plugin manifest 未声明 license，插件 `.vettapkg` staging 文件单独读取 ZIP 后没有因此自动附加根 `LICENSE`。仅凭 `tenants.json`、`plugin.json` 和源码目录无法判定每个 preset/license 及其依赖、icons、font、images 的实际可发行权。
- `NOTICE` 将 Cowart 指为不随 app 发布，但仍要对照默认选用的各 platform package artifact、插件源和实际 staged resources 判断；仓库的目录排除声明不是产物内容的证明。

## 明确的例外与阻塞

- `packages/plugins/pending/vetta-billion-context` 当前不属于 `packages/plugins/marketplace.json` 或 production system-plugin selection；若未来打包其 `billion-context` / `acp-kernel` service，必须保留该目录声明的额外产品可见归属及原项目链接，不能为“去外链”将产品要求的署名替换掉，也应核对 service archive 内的每个依赖许可。
- `NOTICE` 以 helAxis 标识产品并列明 pi、Codex、bubblewrap、PaddleOCR、python-build-standalone、Node、taste-skill 与 Hallmark。逐一核对这些内容在当前发行包中是否仍适用，并保留必要的上游来源与 attribution。
- `LICENSE` 本身是 Apache-2.0 全文；Apache-2.0 允许满足其条件的 object distribution，但不会自动把已有贡献、衍生作品、商业插件、服务或素材的著作权转给 helAxis。整体闭源授权和品牌替换需由实际权利人及法律顾问确认。
- 此工作区没有构建完成的 Linux `.deb` / `.rpm` 或可安装 Desktop distribution；`.github/workflows/desktop-packaged.yml` 使用的 `helaxis.invalid` 和 `updates.helaxis.invalid` 是 smoke-test 地址。真实 package、运行时 network、third-party notices 和旧 generic feed 归属均需在有发行方域名、凭据和授权的目标环境再次核验。

最终由发行方逐项填写随包证据与版本，并由相应的权利人或法律顾问确认结论后，再把该清单用于专有发布审批。仅构建成功或 CI 检查绿色不足以证明专有发布权。
