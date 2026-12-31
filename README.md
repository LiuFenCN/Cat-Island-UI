# Cat Island UI

> **v4（Phase 3 已完成：图标/字体、axe 扫描、视觉基线、发布流程页、文档门禁与 CI 化发布流程）**：一套设计标准 + 语义令牌 `--cathi-*` + 五套可切换的完整设计语言主题 + Web Awesome Core 组件底座（`<wa-*>`，MIT，已打包 41 个组件）+ 自托管开源字体与 Lucide 图标精灵，附 11 个真实页面（含海报与游戏 UI 扩展样板）、81 项自动化回归、110 次 axe 扫描、28 张视觉基线与 `v*` tag 触发的 GitHub Release 流水线。
>
> 给 AI 或新项目开发 UI 前，先读 [`AGENTS.md`](./AGENTS.md)、[`docs/DESIGN-STANDARD-v1.md`](./docs/DESIGN-STANDARD-v1.md)、[`docs/COMPONENTS.md`](./docs/COMPONENTS.md)；发布流程见 [`docs/RELEASE.md`](./docs/RELEASE.md)；变更记录见 [`CHANGELOG.md`](./CHANGELOG.md)；对标分析见 [`docs/benchmark-analysis-v1.md`](./docs/benchmark-analysis-v1.md)；外部参考来源档案见 [`references/INDEX.md`](./references/INDEX.md)。

## 这是什么

- **设计标准**（`docs/DESIGN-STANDARD-v1.md`）：令牌命名、主题模型、基础尺度、组件规范、无障碍与验收清单。
- **令牌与主题**：`tokens/` 是合法令牌契约与原始值；`themes/<id>/` 是五套主题包，每套含 7 轴（color / shape / elevation / density / typography / motion / surface）与亮/暗完整令牌。
- **主题运行时**：`js/theme.js`（产物 `dist/cathi.js`）。唯一入口 `CathiTheme.set({ theme, mode })`，写入 `localStorage['cathi.theme']`，只改 `<html data-cathi-theme data-cathi-mode>`，自动注入对应主题 CSS，触发 `cathi:themechange` 事件；系统模式跟随 `prefers-color-scheme`。
- **组件底座**：Web Awesome Core（`@awesome.me/webawesome`，Web Components）。我们通过主题 CSS 把 `--cathi-*` 桥接到 `--wa-*` 变量，组件本身不重写；跨 React / Vue / Svelte / 纯 HTML / Tauri 共享同一套 `<wa-*>`。
- **补充样式**（`css/cathi.css`）：文档排版、8 个文字角色类（`.cathi-caption` … `.cathi-display`）、布局工具（`.cathi-stack` / `.cathi-cluster` / `.cathi-section`）、`.cathi-glass`、`.cathi-table` 系列（含 `--sticky` 粘性表头 / `.cathi-cell-check` / `.cathi-sort`，WA 无独立 Table）、`.cathi-empty*` 空态模式、`.cathi-icon*` 图标尺寸类，以及 WA 组件的变量级精修。
- **图标与字体（自托管、全开源免费）**：`dist/cathi-icons.svg` 汇集 65 个 Lucide 图标（ISC，`<use href="...#search">`，清单见 `dist/cathi-icons.json`）；`dist/cathi-fonts.css` 自托管 Nunito / Inter 可变字体拉丁子集（OFL，中文回退系统字体）。字体与图标的源文件及许可在 `assets/`。
- **预览与真实页面**（`playground/`）：共享顶栏 `shell.js` + 11 个页面——`index.html`（主题预览：五主题独立页面版式人格——手账拼贴 / 极简留白 / 大色块叠压 / 工程网格 / 工业档案分栏）、`components.html`（24 个扩展组件验收）、`dashboard.html`（仪表盘：统计卡/趋势图/任务进度/最近活动/时间范围/刷新加载）、`form-long.html`（长表单：分区字段/实时完成度/校验/提交/清空）、`settings.html`（设置页）、`login.html`（登录页）、`table.html`（成员列表：搜索/筛选/排序/多选/分页/空态/骨架屏）、`dialog-flow.html`（弹窗校验/危险确认/抽屉/异步发布流程）、`release.html`（发布流程：质量门禁、确认弹窗、进度、失败重试与发布记录）、`poster.html`（海报扩展样板：五类独立版式——明星 2:3 人物封面、电影 3:4 院线定档、宣传 16:9 活动主视觉、商品 1:1 电商主图、通知公告 4:5 正式通告；只引用语义令牌与主题人格签名，切换五主题/亮暗即呈现不同海报气质，支持浏览器打印导出）、`game.html`（游戏 UI 扩展样板：战斗 HUD/小地图/技能栏/角色装备/背包/任务日志/小队与战利品弹窗，按版式人格呈现手账冒险、轻科幻极简、大色块派对、战术终端、工业机甲五种游戏美术）。

### 五套主题（切换只改根属性）

| id | 名称 | 气质（参考） | 圆角 | 密度 | 界面字体 |
|----|------|--------------|------|------|----------|
| `cozy`（默认） | 奶油手账 | 奶油纸张底、薄荷主色、手账感；点阵纸纹 | 12/18/20/8 | comfortable | Nunito + 中文栈 |
| `aqua` | 清透 | Apple HIG：冷灰中性底、系统字体、克制的蓝色强调、轻材质 | 10/16/20/6 | regular | 系统字体栈 |
| `lumen` | 明快 | Material 3：紫调主色、柔色容器、大圆角、强调字重 | 18/20/24/9999 | regular | Inter / Roboto 栈 |
| `crisp` | 利落 | Fluent 2：灰阶底、清晰描边、紧凑控件、更快动效 | 6/10/12/4 | compact | Segoe UI 栈 |
| `rhine` | 莱茵 | 莱茵生命工业档案/实验终端气质：暖纸 `#f2efe6` / 深夜墨绿 `#0d120c`、信号橙 `#ec5810` / 酸橙绿 `#c7f266`、0 圆角+切角、2px 墨线、4px 硬投影、点阵颗粒 | 0/0/0/0 | compact | Bahnschrift 900 / 中文黑体栈 + Cascadia Mono 微字 |

每套主题都有亮/暗两套完整令牌（54 个颜色角色 + 阴影 + 表面纹理），并通过 50 项/模式对比度断言（5 主题 × 2 模式 × 50 = 500 项）。除颜色/圆角/字体外，每套主题还带一组**组件人格签名令牌**（`base.signature` 21 个可选键：版式人格 `layout`、面板纹理/切角/边框宽度/硬投影、按钮纹理/悬停按压投影、表单强调条与边框宽度、徽章大小写、标题信号条粗细与颜色），让 `<wa-card>`、`<wa-button>`、`<wa-input>` 等同一套组件在各主题下呈现不同设计语言，而不是只换颜色；`--cathi-signature-layout` 也驱动海报样板、游戏 UI 样板与设计系统预览页在五套主题下切换到不同构图版式（手账拼贴 / 极简留白 / 大色块叠压 / 工程图纸 / 工业档案）。

## 快速开始

### 看预览

```bash
npm install
npm run build
npm run serve     # 打开 http://127.0.0.1:4173/playground/
```

### 接入业务项目（有构建工具，推荐）

```bash
npm i @awesome.me/webawesome
# 把 dist/ 拷到业务的静态资源目录（如 public/cathi-ui/）
```

```html
<html lang="zh-CN" data-cathi-theme="cozy" data-cathi-mode="system">
  <head>
    <!-- WA 官方样式（或通过打包工具 import '@awesome.me/webawesome/dist/styles/webawesome.css'） -->
    <link rel="stylesheet" href="/cathi-ui/vendor/webawesome.css" />
    <link rel="stylesheet" href="/cathi-ui/cathi-tokens.css" />
    <link id="cathi-theme-css" rel="stylesheet" href="/cathi-ui/themes/cozy.css" />
    <link rel="stylesheet" href="/cathi-ui/cathi-fonts.css" />
    <link rel="stylesheet" href="/cathi-ui/cathi.css" />
  </head>
  <body>
    <wa-button variant="brand">保存更改</wa-button>
    <wa-input label="昵称" value="林晚" hint="显示在主页与评论区" with-clear></wa-input>
    <svg class="cathi-icon cathi-icon--sm" aria-hidden="true"><use href="/cathi-ui/cathi-icons.svg#search"></use></svg>

    <script src="/cathi-ui/cathi.js"></script>
    <script>
      // 切换主题/模式（唯一入口）
      // CathiTheme.set({ theme: 'aqua', mode: 'dark' });
    </script>
  </body>
</html>
```

- 组件 JS 按需导入：`import '@awesome.me/webawesome/dist/components/button/button.js';` 等；零构建纯 HTML 可用 `dist/vendor/webawesome.js`（已打包 41 个组件）。
- React 19 可直接写 `<wa-*>`；React 18 及以下用官方 `@awesome.me/webawesome/dist/react/...` 包装或 ref 监听事件。
- **防闪烁**：在 `<head>` 中、主题 `<link>` 之后放一段同步脚本，从 `localStorage['cathi.theme']` 回写 `data-cathi-theme` / `data-cathi-mode` 并改写主题 `<link>` 的 `href`（完整片段见 `AGENTS.md`「在目标项目里怎么接入」）。
- 旧 v3 的 `cathi-ui.css`、根目录 `index.html`、`formisle/` **已冻结**，不要用于新项目。

## 常用脚本

| 命令 | 作用 |
|------|------|
| `npm run build` | 生成 `dist/`：`cathi-tokens.css`、`themes/{cozy,aqua,lumen,crisp,rhine}.css`、`themes/index.json`、`tokens.json`、`cathi.css`、`cathi.js`、`cathi-fonts.css`、`fonts/*.woff2`、`cathi-icons.svg`、`cathi-icons.json`；并打包 Web Awesome 子集到 `dist/vendor/` |
| `npm run vendor` | 只重打包 Web Awesome 子集（改 `build/build-vendor.mjs` 的组件列表后运行） |
| `npm run assets` | 只重建字体与图标资源（`dist/fonts/`、`cathi-fonts.css`、`cathi-icons.svg/json`） |
| `npm run check` | 500 项对比度断言 + 令牌 lint（禁止写死颜色/裸样式/`!important`/按主题名覆盖；`dist/themes` 只允许输出变量） |
| `npm run verify` | 真实页面自动化回归（本机 Edge/Chrome/Chromium CDP）：11 个页面 × 主题切换 × 390px/320px 布局 × 表单校验/弹窗焦点恢复/表格筛选排序分页/空态/加载态 + 仪表盘时段切换/刷新 + 长表单进度/校验/提交/清空 + 发布流程校验/失败重试/记录追加 + 海报扩展样板五类独立版式与五主题人格校验 + 游戏 UI 五主题版式人格与技能/装备/背包/战利品弹窗交互 + 字体/图标资源检查 + 莱茵主题切换 + 五主题组件与页面版式人格签名 + 28 张截图与 `tests/visual-baseline/` 像素比对，共 81 项；可用 `EDGE_PATH`、`CATHI_BASE_URL` 覆盖 |
| `npm run verify:update-baseline` | 重跑页面回归并重写 `tests/visual-baseline/` 下的 28 张视觉基线（仅在确认视觉变更符合预期后使用） |
| `npm run axe` | axe-core 无障碍自动扫描：11 个页面 × 5 主题 × 亮/暗共 110 次，serious/critical 为 0 才通过；报告写入 `.trash_tmp/axe/report.json`；可用 `CATHI_AXE_PAGES`、`CATHI_AXE_THEMES` 局部扫描 |
| `npm run docs:check` | 文档门禁：校验必备文档与本地链接、主题/页面/签名令牌键与仓库一致、对比度/回归/axe/基线/图标/WA 子集数量事实、过期配色描述、CI 与发布文档齐全 |
| `npm run release:check` | 发布预检：校验 `package.json` 版本号、`CHANGELOG.md` 当前版本条目、`dist/` 产物与许可声明；带 `--tag vX.Y.Z` 时校验 tag 与版本一致，`--notes` 输出 Release Notes |
| `npm run serve` | 零依赖静态服务器，默认 `http://127.0.0.1:4173/` |

正式发布由 `v*` tag 触发 `.github/workflows/release.yml`：复用 `.github/workflows/ci.yml` 全量门禁后校验版本、打包 `cat-island-ui-v<version>.tar.gz` 与 `sha256` 并创建 GitHub Release；步骤、产物与回滚见 [`docs/RELEASE.md`](./docs/RELEASE.md)。

## 目录结构

```text
AGENTS.md                  AI 入口与硬规则
CHANGELOG.md               版本变更记录（Release Notes 来源）
.github/workflows/ci.yml   质量门禁 + Windows Edge 页面回归/axe
.github/workflows/release.yml  v* tag 触发的发布校验、归档与 GitHub Release
docs/
  DESIGN-STANDARD-v1.md    设计标准（唯一依据）
  COMPONENTS.md            组件手册（WA 用法、变体映射、缺失项、踩坑）
  RELEASE.md               发布流程（版本号、门禁、CI、产物、回滚）
  benchmark-analysis-v1.md Apple HIG / Material 3 / Fluent 2 对标分析（含莱茵主题参考）
tokens/                    schema.json、primitives.json
themes/<id>/               theme.json（7 轴 + 槽位）、tokens.json（亮/暗完整令牌）
css/cathi.css              基础排版、文字角色、布局工具、WA 精修、.cathi-table*、.cathi-empty*、.cathi-icon*
css/cathi-fonts.css        自托管字体 @font-face（Nunito / Inter 拉丁子集）
assets/                    图标与字体源文件及许可（icons/lucide/*.svg ISC、fonts/*.woff2 OFL）
js/theme.js                主题运行时
build/                     构建、打包、资源生成、对比度、lint、预览服务器、页面回归（verify-pages.mjs）、axe 扫描（axe-scan.mjs）、文档门禁（doc-gate.mjs）、发布预检（release-check.mjs）
tests/visual-baseline/     视觉基线 PNG（npm run verify 逐像素比对，npm run verify:update-baseline 更新）
dist/                      构建产物（业务项目直接引用）
playground/                预览与真实页面（index / components / dashboard / form-long / settings / login / table / dialog-flow / release / poster / game + shell.js + preview.css + preview.js）
references/                外部参考来源档案（增量维护）
cathi-ui.css / index.html / formisle/   旧版 v3，已冻结归档
```

## 许可

本项目采用 **LiuFenCN NonCommercial Attribution License 1.0**（SPDX：`LicenseRef-LiuFenCN-NonCommercial-1.0`，基于 PolyForm Noncommercial 1.0.0 + Additional Attribution Terms）。

- 非商业用途免费使用；分发副本以及产品界面 / 关于页必须保留仓库、作者与联系方式；
- 商业用途须事先取得作者书面授权；
- 完整条款见 [`LICENSE`](./LICENSE)，中文导读见 [`LICENSE.zh-CN.md`](./LICENSE.zh-CN.md)，版权声明见 [`NOTICE`](./NOTICE)，商业授权见 [`COMMERCIAL.md`](./COMMERCIAL.md)；
- 2026-12-30 之前发布的版本仍按原 AGPL-3.0 授权，详见 [`LICENSE-CHANGE.md`](./LICENSE-CHANGE.md)；
- 组件底座 [Web Awesome Core](https://github.com/shoelace-style/webawesome) 为 MIT 许可；`dist/vendor/` 内的第三方依赖保留各自原有许可声明；
- 自托管字体 Nunito、Inter 遵循 SIL Open Font License 1.1（许可原文在 `assets/fonts/`），图标集 Lucide 遵循 ISC（`assets/icons/lucide/LICENSE`），详见 [`NOTICE`](./NOTICE)。旧版 v3 归档目录（`cathi-ui.css`、根目录 `index.html`、`formisle/`）同样适用本仓库当前许可，其中历史上游许可声明按其原条款保留；早期旧架构说明另见 [`README-CATHI-UI.md`](./README-CATHI-UI.md)。

## 使用限制补充 / Use restrictions

- 不向 Anthropic, PBC 及其关联方、继承方，以及为其工作的员工、承包商、代理人，和为其利益运行的系统（包括 Claude、Claude Code 等）授予任何许可；详见 [`LICENSE`](./LICENSE) 第 6 条。
- 不得用于宣扬、支持、美化、辩解或传播军国主义、日本军国主义、侵略战争、战争罪、反人类罪、恐怖主义等目的；详见 [`LICENSE`](./LICENSE) 第 7 条。
- No license is granted to Anthropic, PBC and its affiliates, successors, agents, or systems (including Claude and Claude Code); see LICENSE Section 6. The Software may not be used for prohibited uses including militarism, Japanese militarism, wars of aggression, war crimes, crimes against humanity, or terrorism; see LICENSE Section 7.