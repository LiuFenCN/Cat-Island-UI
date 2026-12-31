# Changelog

本文件记录 Cat Island UI 的正式发布与变更。版本号遵循 [Semantic Versioning](https://semver.org/lang/zh-CN/)：破坏性变更升 major，新增令牌/组件/主题升 minor，修复与文档升 patch。发布流程见 [`docs/RELEASE.md`](./docs/RELEASE.md)。

## [Unreleased]

- **游戏 UI 扩展样板**：新增 `playground/game.html`（战斗 HUD / 小地图 / 技能栏 / 角色装备 / 背包 / 任务日志 / 小队 / 战利品结算弹窗），只引用 `--cathi-*` 语义令牌与 Web Awesome 组件，五套主题按 `--cathi-signature-layout` 分别呈现手账冒险、轻科幻极简、大色块派对、战术终端与工业机甲五种游戏美术和版式结构；共享导航新增「游戏 UI」，`npm run verify` 增至 81 项、28 张视觉基线，`npm run axe` 增至 110 次扫描。
- **海报扩展样板**：新增 `playground/poster.html`（五类独立版式：明星 2:3 人物封面、电影 3:4 院线定档、宣传 16:9 活动主视觉、商品 1:1 电商主图、通知公告 4:5 正式通告），只引用 `--cathi-*` 语义令牌与主题人格签名展示五主题/亮暗海报效果，支持浏览器打印导出；共享导航新增「海报」，`npm run verify` 增至 76 项、25 张视觉基线，`npm run axe` 增至 100 次扫描。
- **主题版式人格**：`base.signature` 新增第 21 个可选键 `layout`（`--cathi-signature-layout`），五套主题分别取 `journal` / `airy` / `expressive` / `blueprint` / `dossier`；海报样板通过 `@container style(...)` 按版式人格重排构图（手账拼贴 / 极简留白 / 大色块叠压 / 工程图纸 / 工业档案），切换主题同时改变布局结构，回归新增五主题版式差异断言。
- **主题预览页版式人格**：`playground/index.html` 增加 `.pg-index` 版式容器，同样按 `--cathi-signature-layout` 重排 Hero、主题卡、统计卡与两栏工作区：cozy 手账拼贴与胶带贴纸、aqua 去框留白与细线圆环、lumen 大色块叠压与错位卡片、crisp 工程网格图纸与卡尺分隔、rhine 切角档案分栏与工业色块；Hero 不再是统一长方形卡片。回归断言扩展为组件 + 页面版式人格校验，更新 4 张 index 视觉基线。

## [4.0.0-alpha.0] - 2026-12-29

### Added

- **设计标准 v4**：语义令牌 `--cathi-*`、七轴主题模型（color / shape / elevation / density / typography / motion / surface）、`base.signature` 20 个组件人格签名键、`typography.font-meta` 元信息字体，以及 `docs/DESIGN-STANDARD-v1.md`、`docs/COMPONENTS.md`、`docs/benchmark-analysis-v1.md`。
- **五套完整主题**：`cozy`（奶油手账，默认）、`aqua`（清透）、`lumen`（明快）、`crisp`（利落）、`rhine`（莱茵工业档案/实验终端风：暖纸 `#f2efe6` / 深夜墨绿 `#0d120c`、信号橙 `#ec5810` / 酸橙绿 `#c7f266`、2px 墨线、12px 切角、硬投影、点阵颗粒、Bahnschrift 900 + Cascadia Mono）；每套含 `theme.json` 与亮/暗完整令牌。
- **组件底座**：Web Awesome Core（MIT）41 个组件子集，按需打包到 `dist/vendor/`，零构建纯 HTML 可直接引用。
- **图标与字体**：Lucide（ISC）65 枚图标合并为 `dist/cathi-icons.svg` 精灵；Nunito / Inter（OFL）拉丁子集自托管为 `dist/cathi-fonts.css` 与 `dist/fonts/*.woff2`。
- **9 个真实页面**：`index`、`components`、`dashboard`、`form-long`、`settings`、`login`、`table`、`dialog-flow`、`release`（发布流程演示页），共享顶栏与主题切换器。
- **自动化质量门禁**：`npm run check`（500 项对比度断言 + 令牌 lint）、`npm run verify`（72 项页面回归 + 22 张视觉基线）、`npm run axe`（90 次 axe-core 扫描，serious/critical 为 0）、`npm run docs:check`（文档门禁）与 `npm run release:check`（发布预检）。
- **CI 化发布流程**：`.github/workflows/ci.yml`（质量门禁 + Windows Edge 真实页面回归/axe）、`.github/workflows/release.yml`（`v*` tag 触发，复用 CI 门禁后校验版本、打包 `cat-island-ui-vX.Y.Z.tar.gz` 与 `sha256` 并创建 GitHub Release）及 `docs/RELEASE.md`。

### Changed

- `rhine` 主题由早期暖炭黑 + 信号橙升级为工业档案/实验终端风，新增面板边框宽度、面板硬投影、按钮悬停/按压投影、表单边框宽度与标题信号条颜色等组件人格签名令牌，五主题组件本体随主题呈现不同设计语言。
- 许可统一为 `AGPL-3.0-only`，第三方组件与字体/图标保留各自原有许可声明（见 [`NOTICE`](./NOTICE)）。

### Fixed

- 修复莱茵主题在暗色下主色对比度不足与标题信号条过细的问题（主色改用酸橙绿 `#c7f266`，信号条 6px）。
- 修复 `release` 发布流程页的校验拦截、失败重试、记录追加与 reset 流程并纳入回归与 axe 扫描。