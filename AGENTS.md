# AGENTS.md — Cat Island UI 给 AI 的入口

你在本项目或任何接入项目里开发 UI 之前，先读完本文件，再读 [`docs/DESIGN-STANDARD-v1.md`](./docs/DESIGN-STANDARD-v1.md)（下称《标准》）与 [`docs/COMPONENTS.md`](./docs/COMPONENTS.md)。

本仓库是 **Cat Island UI v4**：**设计标准 + 语义令牌（`--cathi-*`）+ 五套可切换的完整设计语言主题 + Web Awesome Core 组件底座**。一套组件、一套 HTML，换主题只换根属性。

## 现在是什么状态（2026-12-31，Phase 2 与 Phase 3 全部落地：主题/图标/字体/axe/视觉基线/发布流程页/海报与游戏 UI 扩展样板/文档门禁/CI 化发布流程）

- **已建立**：
  - `tokens/`：`schema.json`（合法令牌清单）、`primitives.json`（间距/文字角色/描边/焦点/层级/控件映射）。
  - `themes/<id>/`：`cozy`（奶油手账，默认）、`aqua`（清透，参考 Apple HIG 气质）、`lumen`（明快，参考 Material 3 气质）、`crisp`（利落，参考 Fluent 2 气质）、`rhine`（莱茵，参考莱茵生命工业档案/实验终端气质：暖纸 `#f2efe6`/深夜墨绿 `#0d120c`、信号橙 `#ec5810`/酸橙绿 `#c7f266`、0 圆角+切角、2px 墨线、硬投影、点阵颗粒）；每套含 `theme.json`（7 轴 + 槽位白名单）与 `tokens.json`（亮/暗完整令牌）。
  - `build/`：`build-tokens.mjs`（生成令牌 CSS / 主题 CSS / `tokens.json` / 索引）、`build-vendor.mjs`（打包 Web Awesome 子集，已扩到 41 个组件）、`check-contrast.mjs`（500 项对比度断言）、`lint-tokens.mjs`（令牌引用/裸样式检查）、`serve.mjs`（本地预览服务）、`build-assets.mjs`（拷贝自托管字体并生成 Lucide 图标精灵 `cathi-icons.svg` / 清单）、`verify-pages.mjs`（真实页面自动化回归：Edge/Chromium CDP，81 项检查，含五主题组件与页面版式人格签名断言与 28 张截图视觉基线比对）、`axe-scan.mjs`（axe-core 无障碍自动扫描：11 页 × 5 主题 × 亮/暗共 110 次，serious/critical 为 0 才通过）、`doc-gate.mjs`（文档门禁：文档与主题/页面/签名键/数量事实/链接/CI 流程一致）、`release-check.mjs`（发布预检：版本号/tag/CHANGELOG/dist 产物/许可）。
  - `dist/`：构建产物，可直接被业务项目引用（`cathi-tokens.css`、`themes/*.css`、`cathi.css`、`cathi.js`、`cathi-fonts.css`、`fonts/*.woff2`、`cathi-icons.svg`、`cathi-icons.json`、`tokens.json`、`vendor/`）。
  - `css/cathi.css`：文档基础样式 + 8 个文字角色类 + 少量布局工具 + WA 组件的令牌级精修 + `.cathi-table` 系列（`--sticky` 粘性表头、`.cathi-cell-check` 选择列、`.cathi-sort` 排序指示）+ `.cathi-empty*` 空态模式 + `.cathi-icon` 图标尺寸类 + `.cathi-visually-hidden`。组件风格由 `base.signature` 组件人格签名令牌（21 个可选键 `--cathi-signature-*`：版式人格/面板纹理/切角/边框宽度/硬投影、按钮纹理与悬停按压投影、表单强调条与边框宽度、徽章大小写、标题信号条粗细与颜色）与 `--cathi-font-meta` 等宽元信息字体驱动；已登记的 `::part()` 规则见 `docs/COMPONENTS.md`。
  - `css/cathi-fonts.css` 与 `assets/`：Nunito / Inter 可变字体拉丁子集（OFL）自托管，`assets/icons/lucide/` 保存 65 个 Lucide 图标 SVG（ISC）。
  - `js/theme.js`：主题运行时 `CathiTheme`。
  - `playground/`：共享顶栏 `shell.js` + 11 个页面——`index.html`（主题预览：五主题独立页面版式人格——手账拼贴 / 极简留白 / 大色块叠压 / 工程网格 / 工业档案分栏）、`components.html`（24 个扩展组件验收）、`dashboard.html`（仪表盘：统计卡/趋势图/任务进度/最近活动/时间范围/刷新加载）、`form-long.html`（长表单：分区字段/实时完成度/校验/提交/清空）、`settings.html`（设置页）、`login.html`（登录页）、`table.html`（成员列表页）、`dialog-flow.html`（弹窗/抽屉/异步流程）、`release.html`（发布流程：质量门禁/确认弹窗/进度/失败重试/发布记录）、`poster.html`（海报扩展样板：明星 2:3 / 电影 3:4 / 宣传 16:9 / 商品 1:1 / 通知公告 4:5 五类独立版式 × 五主题人格签名，支持打印导出）、`game.html`（游戏 UI 扩展样板：战斗 HUD / 小地图 / 技能栏 / 角色装备 / 背包 / 任务日志 / 小队 / 战利品弹窗，按 `--cathi-signature-layout` 呈现五套不同游戏美术与版式人格）。
  - `tests/visual-baseline/`：28 张页面/主题/移动端基线 PNG，由 `npm run verify` 比对、`npm run verify:update-baseline` 更新。
  - `docs/COMPONENTS.md`：组件用法、变体映射、WA 缺失项说明。
- **默认主题**：`cozy`；未指定模式时用 `data-cathi-mode="system"`。
- **组件来源**：全部交互组件来自 **Web Awesome Core**（`@awesome.me/webawesome`，MIT，Web Components，`<wa-*>`）。我们**不自研基础组件**，只做：`--cathi-*` 语义令牌 → `--wa-*` 变量的桥接、基础排版与工具类、WA 未覆盖元素的补充（`.cathi-table*` / `.cathi-empty*` / `.cathi-glass`）。
- **已冻结，禁止在新项目中使用或扩展**：旧版 v3 的 `cathi-ui.css`、根目录 `index.html`、`formisle/`（陈列式样式，无状态/无行为，只作归档参考）。
- **`references/` 只是设计输入档案，开发 UI 时不必读**；要新增参考来源按 `references/README.md` 分级登记到 `INDEX.md`，不直接改标准/组件。
- **许可**：本仓库以 **LiuFenCN NonCommercial Attribution License 1.0** 授权（基于 PolyForm Noncommercial 1.0.0 + Additional Attribution Terms，SPDX：`LicenseRef-LiuFenCN-NonCommercial-1.0`；`LICENSE`、`LICENSE.zh-CN.md`、`COMMERCIAL.md`、`LICENSE-CHANGE.md` 在仓库根，版权与第三方声明在 `NOTICE`，`package.json` 同步）。非商业免费使用，须在副本与产品 UI/关于页展示仓库、作者 LiuFenCN（六六）与邮箱 792818521@qq.com；商业用途需书面授权；2026-12-30 前版本仍为 AGPL-3.0。Web Awesome 为 MIT，Lucide 为 ISC，Nunito / Inter 为 SIL OFL 1.1（许可原文在 `assets/` 对应目录与 `NOTICE`）；`dist/vendor/` 内第三方依赖保留原声明；新增依赖/素材时不得移除其原许可声明。
- **Phase 3 已完成**：图标使用 Lucide（ISC）65 枚 SVG 合并为单个精灵 `dist/cathi-icons.svg`（`#名称` 引用）；字体自托管 Nunito / Inter 拉丁子集（OFL，中文回退系统字体）；新增 `dashboard.html`、`form-long.html`、`release.html`、`poster.html`、`game.html` 页面并纳入回归；axe 自动扫描 `npm run axe`（11 页 × 5 主题 × 亮/暗，110 次，serious/critical 为 0）；视觉基线 `tests/visual-baseline/`（28 张 PNG，`npm run verify` 像素比对、`--update-baseline` 更新）；文档门禁 `npm run docs:check`（`build/doc-gate.mjs`）；CI 化正式发布流程 `.github/workflows/ci.yml` + `.github/workflows/release.yml`（`v*` tag 触发，校验版本/tag/CHANGELOG、打包归档与 sha256 并创建 GitHub Release），说明见 `docs/RELEASE.md`、`CHANGELOG.md`。
- **后续阶段**：真实产品试点（见标准路线图 Phase 3）；不要假装已接入真实项目。

## 硬规则（任何项目、任何框架都适用）

1. **只用语义令牌**：颜色 `var(--cathi-color-*)`、间距 `var(--cathi-space-*)`、圆角 `var(--cathi-radius-control|container|overlay|badge|pill|none)`、阴影 `var(--cathi-shadow-*)`、字号/字重/行高用 `--cathi-text-<role>-*`（8 个文字角色）、控件尺寸 `--cathi-control-h|px|font|icon-*`、动效 `var(--cathi-duration-*)` / `var(--cathi-ease-*)`、层级 `var(--cathi-layer-*)`。**禁止** `#hex`、`rgb()/hsl()`、颜色关键字、标尺外 `px`、写死圆角/阴影/时长/z-index。
2. **唯一组件底座**：交互组件写 `<wa-button>`、`<wa-input>`、`<wa-dialog>` 等；**不要**引入 shadcn、MUI、Bootstrap、Fluent UI、Ant Design 等第二套 UI 库来"借质感"。想要不同质感 → 写成主题包（七轴：color / shape / elevation / density / typography / motion / surface）。
3. **主题只通过根属性切换**：`<html data-cathi-theme="<id>" data-cathi-mode="light|dark|system">`；JS 唯一入口 `CathiTheme.set({ theme, mode })`。切换主题**不改任何业务代码**；禁止按主题名写样式覆盖（禁止 `[data-cathi-theme="aqua"] wa-button {...}`、`.theme-aqua ...`）。
4. **不覆盖公版样式、不用 `!important`**：需要微调组件时只设 `--wa-*` / `--cathi-*` 变量或在 `docs/COMPONENTS.md` 登记过的 `::part()` 规则；业务组件类名用 `app-` 前缀，只引用令牌，不改 `css/cathi.css` 里的公版规则。
5. **交互八态**：WA 组件使用原生属性：`disabled`、`loading`、`variant`、`appearance`、`size`、`checked`/`selected`；表单校验用 `required` / `setCustomValidity()` / `reportValidity()` 触发 WA 的 invalid 状态。自定义交互元素必须补齐 default / hover / focus-visible / active / disabled / loading / selected / invalid（按需），焦点环 `2px` + `2px` 偏移且对比度 ≥ 3:1，键盘可达，触屏点击区 ≥ 44px。
6. **无障碍是底线（WCAG 2.2 AA）**：可见标签（`label` 属性或插槽）、纯图标按钮 `aria-label`、错误提示与控件关联（WA 的 `hint` + `setCustomValidity`）、弹层焦点陷阱与恢复（WA `dialog`/`drawer` 自带）、尊重 `prefers-reduced-motion`（WA 组件自带降级；业务动效在 `prefers-reduced-motion: reduce` 下把时长降为 `0ms`）。
7. **缺组件时**：先查 `docs/COMPONENTS.md` 与 Web Awesome 组件清单；WA 没有独立 Table → 用 `.cathi-table`；WA 也没有的（如 EmptyState、日期选择器、文件上传、命令面板）在目标项目内用令牌写 `app-*` 业务组件，通用后再回仓登记进 `docs/COMPONENTS.md` 才进核心。装饰性元素（波浪、Ribbon、角色卡等）不属于核心组件。
8. **跨端**：Web 端（React / Vue / Svelte / 纯 HTML / Tauri WebView）共享同一套 `<wa-*>` + `--cathi-*`；非 Web 架构（GPUI / cpui）只共享《标准》与 `dist/tokens.json`，按《标准》逐项重实现并通过同一验收，不能直接吃 CSS。
9. **图标与字体**：图标只用 `.cathi-icon` + `dist/cathi-icons.svg#<name>`（Lucide ISC，禁止引入 SF Symbols / Material Symbols / Fluent Icons 等受限制资产或图标字体）；字体只通过 `dist/cathi-fonts.css` 自托管开源子集或主题系统字体栈，不得使用收费字体。

## 在目标项目里怎么接入

### 有构建工具（Vite / React / Vue / Svelte 等，推荐）

```bash
npm i @awesome.me/webawesome
# 把本仓库 dist/ 拷到自己项目的静态资源目录（例如 public/cathi-ui/），或发成内部包
# 业务代码按需导入组件（只导入用到的）：
# import '@awesome.me/webawesome/dist/components/button/button.js';
# import '@awesome.me/webawesome/dist/components/input/input.js';
```

```html
<html lang="zh-CN" data-cathi-theme="cozy" data-cathi-mode="system">
  <head>
    <!-- 1) 样式顺序：WA 官方样式 → 基础令牌 → 当前主题 → cathi 基础与精修 -->
    <!-- 打包工具里：import '@awesome.me/webawesome/dist/styles/webawesome.css'; -->
    <link rel="stylesheet" href="/cathi-ui/vendor/webawesome.css" />
    <link rel="stylesheet" href="/cathi-ui/cathi-tokens.css" />
    <link id="cathi-theme-css" rel="stylesheet" href="/cathi-ui/themes/cozy.css" />
    <!-- 自托管开源字体（Nunito / Inter 拉丁子集，中文回退系统字体） -->
    <link rel="stylesheet" href="/cathi-ui/cathi-fonts.css" />

    <!-- 2) 首屏前回写主题，防闪烁：同时切好主题 CSS 的 href -->
    <script>
      (function () {
        try {
          var t = JSON.parse(localStorage.getItem('cathi.theme') || '{}');
          var r = document.documentElement;
          if (t.theme) {
            r.dataset.cathiTheme = t.theme;
            var l = document.getElementById('cathi-theme-css');
            if (l) {
              l.href = l.href.replace(/themes\/[a-z0-9-]+\.css/, 'themes/' + t.theme + '.css');
              l.setAttribute('data-cathi-theme-css', t.theme);
            }
          }
          if (t.mode === 'system') {
            r.dataset.cathiMode = matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
          } else if (t.mode) {
            r.dataset.cathiMode = t.mode;
          }
        } catch (e) {}
      })();
    </script>

    <link rel="stylesheet" href="/cathi-ui/cathi.css" />
  </head>
  <body>
    <wa-button variant="brand">保存更改</wa-button>
    <wa-input label="昵称" hint="显示在主页与评论区" value="林晚"></wa-input>
    <!-- 图标：Lucide 精灵，名字见 dist/cathi-icons.json；装饰性图标 aria-hidden，独立按钮配 aria-label -->
    <svg class="cathi-icon cathi-icon--sm" aria-hidden="true"><use href="/cathi-ui/cathi-icons.svg#search"></use></svg>

    <!-- 3) 主题运行时（经典脚本，非 module）：负责 CathiTheme.set / get / 切换时注入主题 CSS -->
    <script src="/cathi-ui/cathi.js"></script>
    <script>
      // 切换主题/模式（唯一入口）
      // CathiTheme.set({ theme: 'aqua', mode: 'dark' });
    </script>
  </body>
</html>
```

- **零构建纯 HTML**：可直接用 `dist/vendor/webawesome.js`（ESM，已打包 41 个组件）+ `dist/vendor/webawesome.css` + `dist/cathi-fonts.css` + `dist/cathi-icons.svg`；需要更多组件时要么重新 `npm run vendor` 加组件，要么用官方 `dist-cdn/webawesome.loader.js`（组件多时首屏请求较多），要么接打包工具。
- **React 19**：可直接写 `<wa-button variant="brand">`（自定义元素按属性传参即可，事件用 ref 监听，如 `wa-show` / `change`）；React 18 及以下用 `@awesome.me/webawesome/dist/react/<component>` 官方包装或 ref + 手动挂监听。不需要 Tailwind。
- **主题 CSS 路径**：`CathiTheme` 默认相对 `cathi.js` 所在目录找 `themes/<id>.css`；如放到别处，在加载 `cathi.js` 之前设置 `window.CATHI_THEME_BASE = '/cathi-ui/themes/'`。
- 运行 `npm run serve` 后访问 `http://127.0.0.1:4173/playground/` 可看完整预览（11 个页面）。改令牌、主题、图标或字体后跑 `npm run build && npm run check`（仅重建资源可用 `npm run assets`）；改了页面或组件后另跑 `npm run verify`（81 项检查，含视觉基线比对；需本机有 Edge/Chrome/Chromium，可用 `EDGE_PATH` 指定）；无障碍跑 `npm run axe`（110 次扫描，serious/critical 为 0 才通过）；文档或数量事实变化后跑 `npm run docs:check`；发布前跑 `npm run release:check`（流程见 `docs/RELEASE.md`）；视觉变更经确认后用 `npm run verify:update-baseline` 更新 `tests/visual-baseline/`。

## 交付前自检（必须写进最终回复）

- [ ] 无写死颜色 / 标尺外 px / 圆角 / 阴影 / 时长 / z-index；全部走令牌或 `<wa-*>` / `.cathi-*` 公版类。
- [ ] 交互组件用 `<wa-*>`（不要用裸 `<button>`；WA 的 native 层会给裸 `<button>` 固定高度与 `nowrap`，自定义原生按钮需重置 `height/min-height/white-space/justify-content`）。
- [ ] 图片/图标按钮有 `aria-label`；表单标签可见、错误已关联；Dialog/Drawer 关闭后焦点回到触发按钮。
- [ ] 至少两套主题 × 亮/暗只改根属性可切换，布局不破、对比度达标（`npm run check` 通过；改页面后 `npm run verify` 通过，含视觉基线；`npm run axe` 无 serious/critical）。
- [ ] 320px 宽、长文本、空态、加载态、错误态通过。
- [ ] 图标用 `.cathi-icon` + `dist/cathi-icons.svg#<name>`（有 `aria-label` 或 `aria-hidden`）；字体用 `cathi-fonts.css` 或系统栈，未引入收费字体/图标。
- [ ] 表格用 `.cathi-table`（增强件：`.cathi-table--sticky` / `.cathi-cell-check` / `.cathi-sort`）；空态用 `.cathi-empty*`；没有用旧 v3 类名（`.cathi-btn` / `.cathi-root` 等已废弃）。

## 文件地图

| 路径 | 内容 |
|------|------|
| `AGENTS.md` | 本文件：AI 入口与硬规则 |
| `CHANGELOG.md` | 版本变更记录（发布时移到对应版本标题，Release Notes 来源） |
| `.github/workflows/` | CI 与发布流水线：`ci.yml`（quality + windows-latest 浏览器回归/axe）、`release.yml`（`v*` tag 触发发布） |
| `docs/DESIGN-STANDARD-v1.md` | 设计标准 v1（唯一依据） |
| `docs/COMPONENTS.md` | 组件用法、变体映射、WA 缺失项与补充规则 |
| `docs/RELEASE.md` | 发布流程：版本号规则、发布前门禁、CI 化发布步骤、产物、回滚 |
| `docs/benchmark-analysis-v1.md` | Apple HIG / Material 3 / Fluent 2 对标分析（含选型结论 B′） |
| `tokens/` | `schema.json` 合法令牌清单、`primitives.json` 原始值 |
| `themes/<id>/` | 主题包：`theme.json`（7 轴 + 槽位）+ `tokens.json`（亮/暗完整令牌） |
| `css/cathi.css` | 基础排版、文字角色、布局工具、WA 桥接精修、`.cathi-table*`、`.cathi-empty*`、`.cathi-icon*` |
| `css/cathi-fonts.css` | 自托管字体 `@font-face`（Nunito / Inter 拉丁子集） |
| `assets/` | 图标与字体源文件及各自许可：`icons/lucide/*.svg`（ISC）、`fonts/*.woff2`（OFL） |
| `js/theme.js` | 主题运行时源码（构建时拷贝为 `dist/cathi.js`） |
| `build/` | 生成与校验脚本：`build-tokens.mjs`、`build-vendor.mjs`、`build-assets.mjs`、`check-contrast.mjs`、`lint-tokens.mjs`、`serve.mjs`、`verify-pages.mjs`、`axe-scan.mjs`、`doc-gate.mjs`、`release-check.mjs` |
| `tests/visual-baseline/` | 视觉基线 PNG（28 张，`npm run verify` 比对，`npm run verify:update-baseline` 更新） |
| `dist/` | 构建产物：`cathi-tokens.css`、`themes/*.css`、`themes/index.json`、`cathi.css`、`cathi.js`、`cathi-fonts.css`、`fonts/*.woff2`、`cathi-icons.svg`、`cathi-icons.json`、`tokens.json`、`vendor/` |
| `playground/` | 预览与真实页面：`index.html`、`components.html`、`dashboard.html`、`form-long.html`、`settings.html`、`login.html`、`table.html`、`dialog-flow.html`、`release.html`、`poster.html`、`game.html`、`shell.js`、`preview.css`、`preview.js` |
| `references/INDEX.md` | 外部参考来源档案（增量维护，AI 开发时不必读） |
| `cathi-ui.css`、`index.html`、`formisle/` | 旧版 v3，已冻结，仅归档参考 |