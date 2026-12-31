# Cat Island UI 设计标准 v1

> 状态：v1.4（2026-12-31 增补第 21 个签名令牌 **版式人格 `layout`**，五套主题 `journal/airy/expressive/blueprint/dossier` 驱动海报等版式在切主题时改变构图结构；v1.3（2026-12-29 增补**文档门禁 `npm run docs:check`、发布预检 `npm run release:check`、`CHANGELOG.md`、`docs/RELEASE.md` 与 GitHub Actions CI/Release 流水线**；v1.2 增补 20 个 **组件人格签名令牌 `base.signature`** 与 `rhine` 工业档案风重做；v1 基准按 **B′ 方案**：组件底座 = Web Awesome Core）  
> 适用范围：Cat Island UI v4 及之后，所有使用本标准的软件、网站、桌面端、内部工具  
> 效力：本标准是设计与实现的唯一依据。代码、令牌、演示页与本标准冲突时，改代码，不改本标准；要改标准先升版本。

**怎么读这份文档：**

- 先看"它和苹果/谷歌/微软的标准什么关系"：读第 0.1 节；为什么组件底座选 Web Awesome：读 `docs/benchmark-analysis-v1.md` 4.3。
- 让 AI 按本标准开发软件：把仓库丢给 AI（它会先读 `AGENTS.md`），重点读第 0.2 节。
- 只想知道"用什么、怎么搭"：读第 1 章、第 3 章、`docs/COMPONENTS.md`（组件手册）。
- 要设计或实现组件：读第 2、4、5 章；WA 已有组件直接查 `docs/COMPONENTS.md`，WA 缺失的业务组件按第 5.4 节模板写规范、按第 5.7 节验收。
- 要做新主题：读第 3 章、第 6.3 节、附录 B。
- 要接入非 Web 架构（GPUI/cpui 等）：读第 0 章、第 6.2 节。

---

## 0. 先厘清：React、shadcn、Tailwind 与本标准的关系

| 名称 | 是什么 | 解决什么问题 | 和本标准的关系 |
|------|--------|--------------|----------------|
| **React** | 前端渲染框架 | 组件结构如何随数据/状态更新 | 只是一种"渲染架构"，不管长什么样，不包含任何视觉标准 |
| **Tailwind CSS** | 原子化 CSS 工具 | 用 `flex gap-2 p-4` 这类类名直接写样式 | 一种写样式的手段；主题色可通过 CSS 变量接入，但不是必须 |
| **shadcn/ui** | 一套"把源码复制进你项目"的 React 组件集合（Radix 行为 + Tailwind 样式） | 常用交互组件从哪来 | 它是**实现素材**，绑定 React + Tailwind；它本身不是设计标准，也不保证多个主题一致 |
| **Design Token（设计令牌）** | 命名后的设计决策：颜色、间距、圆角、阴影…… | 让"设计值"可被程序读取、生成、校验 | 本标准的核心载体，用 JSON 定义，是跨架构唯一能共用的层 |
| **CSS 变量** | 浏览器运行时可以改的 `--xxx` 值 | Web 端运行时换主题 | Web 端令牌的落地形式，由令牌 JSON 自动生成 |
| **GPUI** | Rust 原生 GPU 渲染 UI 框架（Zed 出品） | 高性能原生桌面界面 | 不用 HTML/CSS，读不了 CSS 文件，但可以读取由同一份令牌 JSON 生成的 Rust 主题结构体 |
| **cpui** | 你侧的另一套界面框架 | 自绘或混合界面 | 若为自绘控件：同 GPUI 走令牌生成适配；若实质是 WebView：直接复用 Web 令牌 |

**结论：前端架构可以同时支持多个，但要分清楚哪层能共用、哪层不能。**

```
① 设计标准（本文件：原则、尺度、状态、验收）   ← 全架构共用，唯一
        ↓
② Design Tokens（JSON 唯一真源，主题包也是 JSON） ← 全架构共用
        ↓ 构建脚本生成
   CSS 变量 / 主题 CSS（含 --wa-* 桥接）/ 未来的 Rust(GPUI) 结构体
        ↓
③ 组件实现（Web: Web Awesome Core 组件 + 主题桥接；GPUI: Rust 组件）
```

- **能共用**：标准、令牌、主题包、组件规范（解剖、状态、键盘、ARIA）、验收用例；Web 端还共用同一套 Web Awesome Core（`<wa-*>`）组件——React / Vue / Svelte / 纯 HTML / Tauri 都直接用，不各写一份。
- **不能共用**：Web 与非 Web 之间的组件代码。GPUI 的按钮和 Web 的 `<wa-button>` 是两份实现，必须各自通过同一份规范验收，但共用 `dist/tokens.json`。
- **代价**：非 Web 架构（GPUI/cpui 自绘）仍要按 Core 清单重实现、重验收；**先做全 Web，GPUI/cpui 等有真实项目用到时再适配**，不做投机性移植。

**为什么不直接把 shadcn 当标准：** 它给的是按需复制的源码，绑定 React + Tailwind，样式写死在组件里；主题通常只换色板，换不了密度、圆角语言、高度表达和动效，迁移到第二个框架或架构就等于全部重来。**为什么用 Web Awesome Core 当组件底座：** 它是 MIT 许可、活跃维护的 Web Components 组件库（前身 Shoelace），跨框架原生可用、行为与无障碍由组件内置、外观通过 CSS 自定义属性（`--wa-*`）和少量 `::part()` 暴露；我们用主题 CSS 把 `--cathi-*` 映射到 `--wa-*`，于是「换一套主题 = 换一整套 UI」而不碰组件代码。把"标准 → 令牌 → 组件"分开，才既能跨架构复用，又能让主题真正换一套 UI。

### 0.1 与 Apple HIG / Material 3 / Fluent 2 的关系

它们是**另一类东西**：真正意义上的设计系统（原则 + 规范 + 官方组件库），可以参考、可以借鉴，但**不作为本标准的底座**。

| 体系 | 本质 | 官方组件库 | 许可与平台限制 | 本标准借鉴什么 |
|------|------|-----------|----------------|----------------|
| **Apple HIG** | 人机界面指南（文档） | SwiftUI / UIKit，仅苹果平台 | 指南可读可学；SF 字体、SF Symbols 等资产有授权限制，不得搬到 Web/Windows | 层级与留白、44pt 触控目标、克制动效、Sheet/Alert 习惯 |
| **Google Material 3** | 完整设计系统：原则 + 令牌 + 组件规范 | Material Web、Jetpack Compose、Flutter | Apache-2.0，可商用、跨平台 | 三层令牌模型、颜色角色、状态层、高度与动效 |
| **Microsoft Fluent 2** | 设计语言 + 令牌 + 组件规范 | Fluent UI React v9、Web Components、WinUI | MIT，跨 Web/Windows | 密度与焦点规范、企业级表单与表格、可访问性细节 |
| 参考：IBM Carbon、GitHub Primer、Adobe Spectrum | 同样是"标准 + 组件库" | 各自开源 | Apache-2.0 / MIT | 数据密集界面、表格、表单 |

两条使用路线，**只允许第二条**：

1. ~~整套采用某一家~~（直接引入它的组件库）：风格被锁死、换主题只剩换色、GPUI/cpui 用不上，多架构又得各选一家，最后回到"几种风格混在一起"。
2. **当参考标准**：用三家的成熟答案校准本标准（对比度、状态层、令牌分层、键盘约定）；想要"像苹果 / 像 Material / 像 Fluent"的界面，**写成主题包**，用第 3 章的七轴与白名单槽位表达（当前 `aqua` / `lumen` / `crisp` 即三家的气质参考）。组件始终只有一套（Web Awesome Core），行为、键盘、无障碍一致。

约束：

- 任何项目不得为了"某种质感"引入第二套组件库（Material Web、Fluent UI、shadcn 等）与本库混用；Web 端唯一组件底座是 `@awesome.me/webawesome`（MIT），详见 `docs/COMPONENTS.md`。
- 主题对外命名用气质词（`cozy` / `aqua` / `lumen` / `crisp` / `rhine`…），不以 Apple、Google、Microsoft 或其产品名命名，不暗示官方背书；可在主题描述里写"参考方向：Apple HIG / Material 3 / Fluent 2 / 工业档案主题的气质"。
- 不复制三家受限制的字体、图标字体与素材；字体用开源字体栈或系统字体回退，图标使用明确开源许可的图标集（如 Lucide，ISC）或内联 SVG。

**参考来源的持续维护：** 以上体系的详细借鉴条目、许可与落地状态统一记在 `references/INDEX.md`（一个来源一个文件，模板见 `references/TEMPLATE.md`）。以后随时可以新增参考：按 `references/README.md` 操作即可——**A 级仅记录**（不动任何东西）、**B 级只影响主题**（只改主题包，不改标准）、**C 级才需要升标准版本**（新增令牌/轴/规范条目）。新增参考不会改动本标准正文，也不会改动已交付的组件。

### 0.2 本项目如何给 AI 使用（AI 接入契约）

本项目的目标用法：**开发任何软件/网站前，把本仓库作为上下文交给 AI（或让 AI 先读 `AGENTS.md`），AI 按本标准搭界面；完成后切换主题只需改根元素一个属性，不改任何业务代码。**

**AI 的读取顺序（强制）：**

1. 仓库根目录 `AGENTS.md`（入口与硬规则、当前状态、接入模板）
2. 本文件第 1、2、3 章（原则、令牌、主题模型）
3. `docs/COMPONENTS.md`（WA 组件用法、变体映射、表单与校验、缺失项与踩坑）
4. 需要新增业务组件时再读第 4、5 章与附录 A；需要看实际效果时 `npm run serve` 打开 `playground/`

**AI 在目标项目中的工作流（强制）：**

1. **接入**：按顺序引入 WA 官方样式 → `dist/cathi-tokens.css` → 当前主题 `dist/themes/<id>.css` → `dist/cathi.css` → `dist/cathi.js`；按需导入 WA 组件 JS（或零构建用 `dist/vendor/webawesome.js`）；根元素写 `data-cathi-theme="<主题id>" data-cathi-mode="light|dark|system"`；`<head>` 内联脚本回写 `localStorage['cathi.theme']` 并改写主题 `<link>` 的 `href` 防闪烁（片段见 `AGENTS.md`）。
2. **搭界面**：交互组件只用 `<wa-*>`（变体用 `variant` / `appearance` / `size`）；排版、布局、表格用 `css/cathi.css` 里的公版类（`.cathi-caption` … `.cathi-display`、`.cathi-stack` / `.cathi-cluster` / `.cathi-section`、`.cathi-table-wrap` / `.cathi-table`、`.cathi-muted` / `.cathi-subtle` / `.cathi-tabular`、`.cathi-glass`）；颜色、间距、圆角、阴影、字号仍一律 `var(--cathi-*)`，不写裸值。
3. **缺组件**：先用 WA 已有组件；WA 没有独立 Table → 用 `.cathi-table`；WA 与 `.cathi-table` 都没有的（EmptyState、DatePicker、FileUpload、CommandPalette 等）在目标项目内用令牌写业务组件，类名前缀 `app-`，禁止修改 `dist/`、WA 组件内部或 `css/cathi.css` 公版规则；若该组件通用，回来按第 5.4 节补规范、按 5.7 验收并登记进 `docs/COMPONENTS.md` 后才进核心库。
4. **换主题验收**：不改任何业务代码，仅切换 `data-cathi-theme` 与 `data-cathi-mode`（或 `CathiTheme.set`），至少两套主题 × 亮/暗通过；跑 `npm run check` 确认对比度与令牌 lint 通过。

**AI 禁止清单：**

- 写死颜色（`#hex`、`rgb()`、颜色名）、标尺外 `px`、时长、z-index、圆角、阴影。
- 复制/引入其他 UI 库（shadcn、Material、Fluent、Bootstrap、Ant Design、Tailwind 的 UI 插件等）的组件与样式。
- 按主题名写覆盖（`[data-cathi-theme="aqua"] wa-button {...}`、`.theme-x .cathi-*`）、改写 `css/cathi.css` 公版规则、修改 WA 内部样式或加 `!important`。
- 用裸 `<button>` 自造按钮（WA 的 native 层会给原生 `<button>` 固定高度与 `nowrap`；要么用 `<wa-button>`，要么按 `playground/preview.css` 的 `.pg-theme-card` 方式显式重置）。
- 省略状态（hover / focus-visible / active / disabled / loading / selected / invalid）或去掉键盘与 ARIA。
- 为了"像苹果/像 Material"改组件结构；这只能通过主题包或已登记槽位实现。
- 用装饰性元素（波浪、Ribbon、角色卡等）冒充核心组件。

**AI 交付前必须自检（写进它的最终回复）：**

- [ ] 没有任何写死颜色/字号/圆角/阴影/时长；全部 `var(--cathi-*)`、`<wa-*>` 公版属性或 `.cathi-*` 公版类。
- [ ] 交互组件用 `<wa-*>`；自定义 `app-*` 交互元素八态齐全，键盘可达，焦点可见。
- [ ] 表单标签可见、错误已关联（`required` + `setCustomValidity`/`reportValidity` 或 `hint`）；图标按钮有 `aria-label`。
- [ ] 图标用 `.cathi-icon` + `dist/cathi-icons.svg#<name>`（Lucide ISC），没有引入 SF Symbols / Material Symbols / Fluent Icons 或收费图标字体；字体用 `dist/cathi-fonts.css` 自托管子集或系统栈，没有收费字体。
- [ ] 切换至少两套主题 × 亮/暗只改根属性，布局不破、对比度达标（`npm run check` 通过）。
- [ ] 320px 宽、长文本、空态、加载态、错误态检查通过。
- [ ] 表格用 `.cathi-table`；没有引用旧 v3 类名（`.cathi-btn` / `.cathi-root` 等）。

**当前状态（重要）：** 截至本版，**Phase 2 与 Phase 3 的图标/字体、业务页面、莱茵主题、axe 自动扫描、视觉基线固化和发布流程页面已落地**：`tokens/`（schema + primitives）、`themes/{cozy,aqua,lumen,crisp,rhine}/{theme.json,tokens.json}`、`build/`（含 `build-assets.mjs` 生成字体与图标精灵、`verify-pages.mjs`、`axe-scan.mjs`）、`dist/`（令牌 CSS、五套主题 CSS、索引、`tokens.json`、`cathi.css`、`cathi.js`、`cathi-fonts.css`、`fonts/*.woff2`、`cathi-icons.svg`、`vendor/` 41 组件子集）、`js/theme.js`、`playground/`（主题预览 + 组件 + 仪表盘 + 长表单 + 设置 + 登录 + 表格 + 弹窗流程 + 发布流程 + 海报扩展样板 + 游戏 UI 扩展样板 11 个页面）、`tests/visual-baseline/`（28 张 PNG）与 `docs/COMPONENTS.md`。图标采用 Lucide（ISC）65 枚 SVG 合并为精灵，字体自托管 Nunito / Inter 拉丁子集（SIL OFL 1.1，中文回退系统字体）；五套主题 × 亮/暗 500 项对比度断言与令牌 lint 均通过；`npm run verify` 通过 81 项真实页面自动化回归（含 28 张截图视觉基线比对、发布流程校验/失败重试/记录追加、海报扩展样板五类独立版式与五主题人格校验、游戏 UI 五主题版式人格与交互校验、五主题组件人格签名），`npm run axe` 完成 11 页 × 5 主题 × 亮/暗共 110 次扫描且 serious/critical 为 0。**Phase 3 仍待做**：文档门禁与正式发布流程（CI 化）。许可为 LiuFenCN NonCommercial Attribution License 1.0（`LICENSE` / `LICENSE.zh-CN.md` / `NOTICE` / `COMMERCIAL.md` / `LICENSE-CHANGE.md` / `package.json` 同步），Lucide 为 ISC，Nunito / Inter 为 OFL。v3 的 `cathi-ui.css` 与 `index.html` 已冻结，不得在新项目中使用。

---

## 1. 总则

### 1.1 三层架构

| 层 | 内容 | 谁维护 | 变更规则 |
|----|------|--------|----------|
| **L1 设计标准** | 本文件：原则、基础尺度、状态机、组件规范、验收清单 | 设计负责人 | 语义化版本；破坏性变更升 major |
| **L2 令牌与主题** | `tokens/`（原始值+语义值）与 `themes/<id>/`（完整主题包） | 设计 + 前端共建 | 只允许引用 L1 定义的令牌名；主题只能改令牌与白名单槽位 |
| **L3 组件与模式** | Web 端 = Web Awesome Core 组件（`<wa-*>`）+ 主题桥接 + `css/cathi.css` 补充类 + 业务 `app-*`；其他架构按清单重实现的组件 | 各架构开发者 | 组件样式只能引用 L2 令牌，禁止写死值 |

两条铁律：

1. **组件只认角色，不认具体值。** 组件 CSS 与主题 CSS 里不出现 `#hex`、`rgb()`、颜色关键字和裸 `px`（仅允许 `0`、`1px` 发丝线、`100%`、视口单位与媒体查询断点）；主题令牌里的颜色值除外（那是主题的定义本身，只允许存在于 `themes/*/tokens.json` 与由它生成的 `dist/themes/*.css`、`dist/cathi-tokens.css` 变量声明中）。
2. **主题只换令牌与白名单槽位，不写组件覆盖。** 禁止 `[data-cathi-theme="aqua"] wa-button { ... }`、`.theme-cozy .cathi-btn { ... }` 这类按主题名覆盖组件样式的写法。
3. **Web 组件底座唯一。** 交互组件来自 `@awesome.me/webawesome`（MIT），不自研基础组件、不引入第二套 UI 库；我们只做令牌桥接（`--cathi-*` → `--wa-*`）与极少量已登记的变量/`::part()` 精修（在 `css/cathi.css`，当前仅 `wa-button::part(base)` 的触屏最小高度与 `wa-card`/浮层圆角变量）。

### 1.2 七条设计原则

1. **语义优先**：颜色按用途命名（`bg-surface`、`text-secondary`），不按色相命名（`cream`、`brown`）。
2. **一套契约，多种皮肤**：行为、解剖结构、状态集合、键盘、无障碍是所有主题共同的契约；外观通过令牌和有限的白名单轴变化。
3. **主题必须完整**：一个主题要么覆盖全部语义令牌与全部形态轴，要么不配叫主题；不允许只换几个颜色的"半套主题"。
4. **状态先于装饰**：先定义完 hover / focus / active / disabled / loading / error，再谈圆角和阴影。装饰性元素（波浪、Ribbon、角色卡）不进核心组件库。
5. **可预期**：4px 基线网格；字号、行高、间距、圆角、时长只取标尺值；长文本、空态、错误态、加载态是一等公民。
6. **可访问是底线**：对比度、焦点可见、键盘可达、减少动效，缺一不验收。
7. **小核心**：核心组件控制在 24 个左右并保持稳定；业务和风格化的东西放模式层或领域包。

---

## 2. 令牌体系

### 2.1 三层令牌

| 层级 | 例子 | 谁能用 |
|------|------|--------|
| **原始值 Primitive** | `color.mint.500 = #18c2b3`、`space.md = 16px`、`radius.3 = 12px` | 只允许主题文件内部引用和构建脚本使用 |
| **语义值 Semantic** | `color.bg.canvas`、`color.action.primary.bg`、`radius.control`、`control.height.md` | **组件只能引用这一层** |
| **组件别名 Component**（可选） | `button.primary.bg = color.action.primary.bg` | 仅当某组件需要独立于通用语义的角色时才新增，需在组件规范中登记 |

### 2.2 命名规则

CSS 变量：`--cathi-{组}-{角色}[-{状态}|-{强调}]`，全小写连字符。

- 颜色：`--cathi-color-{角色}` → 如 `--cathi-color-action-primary-bg-hover`
- 间距：`--cathi-space-{3xs…4xl}`
- 圆角：`--cathi-radius-{control|container|overlay|badge|pill|none}`
- 阴影：`--cathi-shadow-{flat|raised|overlay|modal|press}`
- 文字：`--cathi-text-{role}-{size|line|weight|tracking|case}`，字体族 `--cathi-font-{sans|display|mono}`
- 控件：`--cathi-control-{h|px|font|icon|gap}-{xs|sm|md|lg}`
- 动效：`--cathi-duration-{fast|normal|slow|slower}`、`--cathi-ease-{standard|enter|exit}`
- 层级：`--cathi-layer-{base|sticky|dropdown|overlay|modal|toast|tooltip}`
- 状态叠加：`--cathi-state-hover-bg`、`--cathi-state-press-bg`
- 表面材质：`--cathi-surface-blur`、`--cathi-surface-texture`

### 2.3 语义令牌全集（主题必须全部定义）

#### 颜色（每个模式 light/dark 各自完整定义）

| 角色 | 用途 | 对比度要求 |
|------|------|-----------|
| `bg-canvas` | 页面最底层背景 | — |
| `bg-surface` | 卡片、面板、弹层表面 | 与 canvas 应可区分；可同色，但此时靠描边/阴影区分 |
| `bg-sunken` | 下陷区：输入框底、代码块、分组底 | — |
| `bg-muted` | 弱填充：骨架屏、标签底、中性 hover 底 | — |
| `bg-inverse` | 反色表面：Tooltip、深色徽章 | — |
| `overlay` | 模态遮罩（建议 rgba(0,0,0,.40–.60)） | — |
| `text-primary` | 主文字 | 对 canvas、surface ≥ 7:1 |
| `text-secondary` | 次要文字 | 对 canvas、surface ≥ 4.5:1 |
| `text-tertiary` | 占位符、时间戳、辅助说明 | 对 canvas、surface ≥ 4.5:1 |
| `text-inverse` | 反色表面上的文字 | 对 bg-inverse ≥ 7:1 |
| `text-link` | 链接文字 | 对所在背景 ≥ 4.5:1 |
| `border-subtle` | 分隔线、列表线 | 可见即可，建议 ≥ 1.2:1 |
| `border-default` | 容器描边 | 对 surface ≥ 1.5:1 |
| `border-control` | 表单控件边界、复选框/单选/开关轨道 | 对相邻表面 ≥ 3:1 |
| `border-strong` | 强调、悬停边框 | 对 surface ≥ 3:1 |
| `border-invalid` | 错误边框 | 对相邻表面 ≥ 3:1 |
| `focus-ring` | 焦点环 | 对相邻背景与控件自身 ≥ 3:1 |
| `action-primary-bg` / `-bg-hover` / `-bg-active` | 主操作底色及两态 | — |
| `action-primary-fg` | 主操作文字/图标 | 对 bg ≥ 4.5:1 |
| `action-primary-soft-bg` / `-soft-fg` | 主操作弱化底与文字（选中态、徽章） | fg 对 soft-bg ≥ 4.5:1 |
| `action-neutral-bg` / `-bg-hover` / `-bg-active` / `-fg` / `-border` | 次要操作（中性） | fg 对 bg ≥ 4.5:1；border 对 surface ≥ 3:1 |
| `action-danger-bg` / `-bg-hover` / `-bg-active` / `-fg` | 破坏性操作 | fg 对 bg ≥ 4.5:1 |
| `action-danger-soft-bg` / `-soft-fg` | 危险提示底与文字 | fg 对 soft-bg ≥ 4.5:1 |
| `status-{success|warning|info|danger}-fg` | 状态文字与图标 | 对 soft-bg ≥ 4.5:1 |
| `status-{…}-soft-bg` | 状态浅底 | — |
| `status-{…}-border` | 状态描边 | 对 surface ≥ 1.5:1（若要作为控件错误态则用 border-invalid） |
| `state-hover-bg` / `state-press-bg` | 幽灵/列表/菜单项的中性叠加层 | 建议等效 6–10% / 10–14% 前景色 |
| `state-selected-bg` / `state-selected-fg` | 选中项（列表、菜单、标签） | fg 对 bg ≥ 4.5:1 |
| `disabled-bg` / `disabled-fg` / `disabled-border` | 禁用态 | 豁免 WCAG 对比要求，建议仍 ≥ 2.5:1 |

补充规则：

- **状态不能只靠颜色表达**：错误、成功、选中必须同时有图标或文案（`aria` 状态同步）。
- **不能用纯色叠加 `opacity` 做整组件禁用**，用 `disabled-*` 令牌（避免文字对比和合成失控）；仅图标内部可降透明度。
- 每套主题都必须给出 **亮/暗两套**完整颜色；只做暗色的主题也必须补一套可用的亮色。

#### 间距

| 令牌 | 值 | 典型用途 |
|------|----|----------|
| `--cathi-space-3xs` | 2px | 角标微调、描边内偏移 |
| `--cathi-space-2xs` | 4px | 图标与紧凑文字、徽章内边距 |
| `--cathi-space-xs` | 8px | 同组控件间距、图标与文字 |
| `--cathi-space-sm` | 12px | 列表项内垂直间距、紧凑表单行距 |
| `--cathi-space-md` | 16px | 默认组件间距、默认表单行距 |
| `--cathi-space-lg` | 20px | 卡片内边距（舒适） |
| `--cathi-space-xl` | 24px | 卡片内边距（宽松）、分区间距 |
| `--cathi-space-2xl` | 32px | 区块间距 |
| `--cathi-space-3xl` | 48px | 页面章节间距 |
| `--cathi-space-4xl` | 64px | 营销页大区块 |

#### 圆角（语义角色，由主题的 shape 轴赋值）

| 令牌 | 用于 | 约束 |
|------|------|------|
| `--cathi-radius-control` | 按钮、输入框、选择器、标签页项 | 0–9999px 任意 |
| `--cathi-radius-container` | 卡片、面板、警告条 | ≥ 0；嵌套时内层圆角 ≤ 外层 − 内边距 |
| `--cathi-radius-overlay` | 弹层、下拉、对话框、抽屉、Toast、Tooltip | ≥ 0 |
| `--cathi-radius-badge` | 标签、徽章、小方块 | ≥ 0 |
| `--cathi-radius-pill` | 头像、药丸标签、开关轨道 | 固定 9999px |
| `--cathi-radius-none` | 0 | 固定 0 |

#### 描边

| 令牌 | 值 | 说明 |
|------|----|------|
| `--cathi-border-hairline` | 1px | 默认描边、分隔线 |
| `--cathi-border-emphasis` | 2px | 选中边框、强调框 |
| `--cathi-focus-width` | 2px | 焦点环宽度（不随主题变） |
| `--cathi-focus-offset` | 2px | 焦点环与控件间距（不随主题变） |

#### 高度 / 阴影（角色，由主题的 elevation 轴赋值）

| 令牌 | 用于 |
|------|------|
| `--cathi-shadow-flat` | 无高度（通常为 `none`） |
| `--cathi-shadow-raised` | 卡片、悬停抬起的列表项、吸顶栏 |
| `--cathi-shadow-overlay` | 下拉、Popover、Toast、Tooltip |
| `--cathi-shadow-modal` | Dialog、Drawer |
| `--cathi-shadow-press` | 按下反馈（内阴影、位移或 none） |

#### 文字角色（字号/行高固定，字重/字距/大小写由 typography 轴调整）

| 角色 | 字号 / 行高 | 中性字重 | 用途 |
|------|-------------|----------|------|
| `caption` | 12 / 16 | 500 | 辅助说明、时间戳、角标、xs 控件 |
| `label` | 14 / 20 | 600 | 表单标签、按钮（sm/md）、表头 |
| `body` | 14 / 22 | 400 | 默认正文 |
| `body-lg` | 16 / 26 | 400 | 长文阅读、对话框正文、lg 控件 |
| `title-sm` | 16 / 24 | 600 | 卡片标题、列表分组标题 |
| `title` | 20 / 28 | 700 | 区块标题、页面副标题 |
| `heading` | 24 / 32 | 700 | 页面标题 |
| `display` | 36 / 44 | 800 | 营销首屏、空态大标题（每页最多一处） |

- 字体族：`--cathi-font-sans`（界面默认）、`--cathi-font-display`（默认等于 sans）、`--cathi-font-mono`（代码/数据）、`--cathi-font-meta`（技术元信息：caption、表头、徽章、标签、表单标签；缺省继承 sans）。
- **字号与行高属于不变量**，主题只能改字体族、字重、字距、大小写（见 3.1），避免换主题导致布局崩坏。
- 数字表格、金额、时间用 `font-variant-numeric: tabular-nums`。

**组件人格签名（`base.signature`，可选，v1.1 新增）：** 主题除颜色/圆角/字体外，还可用一组签名令牌改变组件本体的装饰语言，由公版 `css/cathi.css` 统一消费，**不需要也不允许按主题名写选择器**。缺省值保持中性外观，已有自定义主题可完全不填。

| 令牌（`--cathi-signature-*`） | 缺省 | 作用 |
|-------------------------------|------|------|
| `layout` | `journal` | 版式人格：`journal` 手账拼贴 / `airy` 极简留白 / `expressive` 大色块叠压 / `blueprint` 工程图纸 / `dossier` 工业档案；由页面通过 `@container style(--cathi-signature-layout: ...)` 消费，切换主题即切换构图结构 |
| `panel-fill` / `panel-clip` / `panel-mark` | `bg-surface` / `none` / `none` | `wa-card`（默认 `outlined`）与 `.cathi-table-wrap` 的面板底色、切角多边形、角标/纹理背景层 |
| `panel-border-width` / `panel-shadow` | 发丝线 / `none` | 面板边框宽度、切角面板外投影（`filter: drop-shadow(...)` 跟随切角并保持硬边） |
| `button-mark` / `button-shadow` | `none` / `none` | 非 `plain` 按钮 `::part(base)` 的纹理与内描边/硬投影（常态） |
| `button-shadow-hover` / `button-shadow-active` | 同 `button-shadow` | 非 `plain` 按钮 hover / active 时的投影变化（配合位移反馈做出硬边抬起/压回） |
| `button-hover` / `button-active` | `none` / `none` | 桥接到 `--wa-button-transform-hover/active` 的位移/缩放反馈 |
| `button-case` / `button-tracking` | `none` / `0` | 按钮文字大小写与字距 |
| `field-accent` / `field-border-width` | `none` / 发丝线 | 表单控件外框（base/combobox）的强调内阴影与边框宽度 |
| `badge-case` / `badge-tracking` | `none` / `0` | `wa-badge` / `wa-tag` 的大小写与字距 |
| `heading-rule` / `heading-pad` / `heading-color` | `0px` / `0px` / 主强调色 | `.cathi-heading` / `.cathi-display` 左侧信号条粗细、左内边距与颜色 |

#### 控件尺寸（由 density 轴赋值，下表为 comfortable 基准）

| 尺寸 | 高度 | 水平内边距 | 文字角色 | 图标 |
|------|------|-----------|----------|------|
| `xs` | 28 | 8 | caption | 16 |
| `sm` | 32 | 12 | label | 16 |
| `md`（默认） | 40 | 16 | label | 20 |
| `lg` | 48 | 20 | body-lg | 24 |

对应的令牌：`--cathi-control-h-{xs|sm|md|lg}`、`--cathi-control-px-*`、`--cathi-control-font-*`、`--cathi-control-icon-*`、`--cathi-control-gap`（图标与文字间距，固定 8px）。

#### 动效

| 令牌 | 参考值 |
|------|--------|
| `--cathi-duration-fast` | 120ms（hover、按下、焦点） |
| `--cathi-duration-normal` | 200ms（弹层进出、展开收起） |
| `--cathi-duration-slow` | 320ms（抽屉、大面积过渡） |
| `--cathi-duration-slower` | 480ms（仅限大表面进出，可选） |
| `--cathi-ease-standard` | `cubic-bezier(.2, 0, 0, 1)` |
| `--cathi-ease-enter` | `cubic-bezier(0, 0, .2, 1)` |
| `--cathi-ease-exit` | `cubic-bezier(.4, 0, 1, 1)` |

#### 层级

| 令牌 | 值 | 用于 |
|------|----|------|
| `--cathi-layer-base` | 0 | 常规内容 |
| `--cathi-layer-sticky` | 100 | 吸顶/吸底栏 |
| `--cathi-layer-dropdown` | 1000 | 下拉、Popover、自动完成 |
| `--cathi-layer-overlay` | 1100 | 遮罩 |
| `--cathi-layer-modal` | 1200 | Dialog、Drawer |
| `--cathi-layer-toast` | 1300 | Toast |
| `--cathi-layer-tooltip` | 1400 | Tooltip |

### 2.4 主题包

**目录结构（已落地）：**

```
themes/<id>/
  theme.json      # 元信息、7 轴取值、槽位白名单（现有五套主题 slots 均为 {}）
  tokens.json     # base（与模式无关）+ modes.light / modes.dark（各自完整）
```

**`theme.json`（实际示例）：**

```json
{
  "schema": "cathi-theme/1",
  "id": "cozy",
  "name": "奶油手账",
  "description": "默认主题。奶油纸张底色、薄荷主色与软糖式圆角，温暖、松弛、有手账感；亮/暗两套。",
  "version": "1.0.0",
  "standard": "^1",
  "axes": {
    "color": "warm cream / mint / amber accents",
    "shape": "soft",
    "elevation": "tactile",
    "density": "comfortable",
    "typography": "round",
    "motion": "playful",
    "surface": "paper"
  },
  "slots": {},
  "modes": ["light", "dark"]
}
```

**`tokens.json`（实际结构，节选）：**

```json
{
  "schema": "cathi-tokens/1",
  "base": {
    "radius": { "control": "12px", "container": "18px", "overlay": "20px", "badge": "8px" },
    "control": {
      "h": { "xs": "28px", "sm": "32px", "md": "40px", "lg": "48px" },
      "px": { "xs": "8px", "sm": "12px", "md": "16px", "lg": "20px" }
    },
    "density": { "pad-card": "20px", "gap-stack": "16px", "gap-section": "32px" },
    "typography": {
      "font-sans": "\"Nunito\", \"PingFang SC\", \"Microsoft YaHei\", \"Noto Sans SC\", sans-serif",
      "font-display": "…", "font-mono": "…", "font-meta": "…",
      "weights": { "caption": 600, "label": 700, "body": 400, "title": 700, "display": 900 },
      "tracking": {}, "case": {}
    },
    "signature": {
      "panel-fill": "var(--cathi-color-bg-surface)", "panel-clip": "none", "panel-mark": "none",
      "panel-border-width": "var(--cathi-border-hairline)", "panel-shadow": "none",
      "button-mark": "none", "button-shadow": "none", "button-shadow-hover": "none", "button-shadow-active": "none",
      "button-hover": "none", "button-active": "none", "button-case": "none", "button-tracking": "0",
      "field-accent": "none", "field-border-width": "var(--cathi-border-hairline)",
      "badge-case": "none", "badge-tracking": "0",
      "heading-rule": "0px", "heading-pad": "0px", "heading-color": "var(--cathi-color-action-primary-bg)"
    },
    "motion": {
      "duration-fast": "140ms", "duration-normal": "220ms", "duration-slow": "360ms", "duration-slower": "480ms",
      "ease-standard": "cubic-bezier(0.2, 0, 0, 1)", "ease-enter": "…", "ease-exit": "…"
    },
    "surface": { "blur": "0px", "texture": "radial-gradient(...) 0 0 / 12px 12px" }
  },
  "modes": {
    "light": {
      "color": { "bg-canvas": "#f6f1e1", "bg-surface": "#fffdf6", "…": "全部 54 个颜色角色（扁平键，如 action-primary-bg）" },
      "shadow": { "raised": "…", "overlay": "…", "modal": "…", "press": "…" },
      "surface": { "texture": "可选覆盖" }
    },
    "dark": { "color": { "…": "必须同样完整，54 个角色一个不少" }, "shadow": { "…": "…" } }
  }
}
```

简化写法约定：`base` 与 `modes.<mode>` 中的扁平键由构建脚本加前缀生成 CSS 变量——`color["action-primary-bg"]` → `--cathi-color-action-primary-bg`；`base.radius.control` → `--cathi-radius-control`；`base.control.h.md` → `--cathi-control-h-md`；`base.density.pad-card` → `--cathi-density-pad-card`；`base.signature.panel-clip` → `--cathi-signature-panel-clip`。字体族 `font-sans/font-display/font-mono/font-meta` 生成 `--cathi-font-*`。文字角色字号/行高来自 `tokens/primitives.json`，字重/字距/大小写来自主题 `base.typography`。完整合法键表见 `tokens/schema.json`。

**运行时切换（Web，已由 `js/theme.js` 实现）：**

```html
<html data-cathi-theme="cozy" data-cathi-mode="system">
```

```js
// 唯一入口；mode = 'light' | 'dark' | 'system'
await CathiTheme.set({ theme: 'aqua', mode: 'dark' });
CathiTheme.get();   // { theme, mode, resolvedMode }
CathiTheme.list();  // 五套主题元信息 + default 标记
document.addEventListener('cathi:themechange', (e) => console.log(e.detail));
```

要求（实现状态）：

- `<head>` 内一段内联脚本在首屏绘制前回写 `localStorage['cathi.theme']`（键值 `{"theme":"cozy","mode":"system"}`），并改写默认主题 `<link>` 的 `href`，避免闪白/闪错主题（完整片段见 `AGENTS.md`）。
- `mode: 'system'` 跟随 `prefers-color-scheme` 并监听变化，根属性 `data-cathi-mode` 始终落到解析后的 `light | dark`；用户手动选 light/dark 后不再跟随，直到重新选回 system。
- 主题切换只改根元素属性并用 `<link>` 注入 `themes/<id>.css`，不重挂载组件，不刷新页面；不额外做过渡动画（直接瞬切）。
- 构建时 schema 校验缺角色/缺模式/非法键直接失败；运行时遇到未知主题回退到 `cozy`、未知模式回退 `light`，并 `console.warn`。
- 切换成功后写入 `localStorage['cathi.theme']`，派发 `cathi:themechange`（detail: `{ theme, mode, resolvedMode, themeInfo }`）。

---

## 3. 主题模型：主题 = 完整设计语言

### 3.1 七个可调轴与不变量

| 轴 | 控制什么 | 参考取值 | 令牌载体 |
|----|----------|----------|----------|
| **color** | 全部语义颜色（亮/暗各一套） | 任意，满足 2.3 对比度 | `tokens.color` |
| **shape** | 控件/容器/浮层/徽章的圆角语言、描边粗细 | `crisp` 利落 / `soft` 柔和 / `round` 圆润 / `editorial` 硬朗编辑 | `radius-control/container/overlay/badge`、`border-*` |
| **elevation** | 高度与按压反馈的表达方式 | `soft` 柔和投影 / `tactile` 硬边按压 / `flat` 纯描边 / `glass` 玻璃半透明 | `shadow-*`、`surface-blur`、`surface-alpha` |
| **density** | 控件高度、内边距、组件间距 | `compact` / `comfortable` / `airy` | `control-*`、`pad-card`、`gap-stack`、`gap-section` |
| **typography** | 字体族、字重档、字距、大小写 | `neutral` / `strong` / `round` / `editorial` | `font-*` + 文字角色 `weight/tracking/case` |
| **motion** | 时长与缓动曲线 | `brisk` / `standard` / `playful` | `duration-*`、`ease-*` |
| **surface** | 表面材质：纯色、纸纹、点阵、玻璃 | `solid` / `paper` / `dot` / `glass` | `surface-texture`、`surface-blur`、`surface-alpha` |
| **signature（组件人格）** | 组件本体的装饰签名：版式人格（`journal/airy/expressive/blueprint/dossier`）、面板纹理/切角/角标、按钮纹理与按压、表单强调条、徽章大小写、标题信号条 | 见 2.3 表；五套主题各自完整配置 | `base.signature.*`（可选，跨轴补充，不改变结构与行为） |

**参考档位速查：**

| 档位 | shape 圆角（control/container/overlay/badge） | density（xs/sm/md/lg 高度） | motion（fast/normal/slow） |
|------|-----------------------------------------------|------------------------------|-----------------------------|
| crisp | 6 / 10 / 12 / 4 | compact：24 / 28 / 36 / 44 | brisk：100 / 150 / 220ms |
| soft | 12 / 16 / 20 / 8 | comfortable：28 / 32 / 40 / 48 | standard：120 / 200 / 320ms |
| round | 9999 / 24 / 28 / 9999 | airy：32 / 36 / 44 / 52 | playful：140 / 220 / 360ms |
| editorial | 2 / 2 / 4 / 2 | — | — |

**主题不得更改的不变量：**

- 文字角色名与字号/行高（12–36 的 8 级阶梯）。
- 间距标尺数值（2/4/8/12/16/20/24/32/48/64）。
- 交互组件八态齐全（见 5.3）。
- 焦点环存在且可见：宽度 2px、偏移 2px、对比度 ≥ 3:1。
- 对比度门槛（2.3 节表格）。
- 最小点击区域：精细指针 ≥ 24×24px，粗略指针（触屏）≥ 44×44px。
- 层级 z-index 顺序。
- `prefers-reduced-motion` 下动效退化为瞬时或仅透明度变化。
- 状态不靠颜色单一表达。

### 3.2 结构变体白名单（themeSlots）

主题可以轻微改变某些组件的"样子"，但必须走白名单，不能写 CSS 覆盖：

1. 每个组件的规范里必须列出 `themeSlots` 表（槽位名、可选值、默认值），没有列出的部分主题不得触碰。
2. 槽位只能控制**可选装饰或某个部件的呈现形式**，不得改变：DOM 阅读顺序、必填文字标签、ARIA 角色、键盘行为、状态集合、最小点击区域。
3. 未知槽位值一律忽略并回落到默认值。
4. 组件实现通过 `data-cathi-slot-*` 属性读取槽位，禁止按主题 id 写选择器。

v1 规划槽位（**Phase 1 尚未启用**：现有五套主题 `theme.json` 的 `slots` 均为 `{}`，Web Awesome 组件也不读取 `data-cathi-slot-*`；以下为 Phase 2 之后若需要结构变体时的白名单草案）：

| 组件 | 槽位 | 可选值 | 默认 | 说明 |
|------|------|--------|------|------|
| Window（桌面窗口壳） | `chrome` | `dots` / `plain` / `none` | `dots` | `none` 仅当窗口控制由系统标题栏提供 |
| Checkbox | `indicator` | `check` / `fill` | `check` | 勾号 vs 填充方块 |
| Tabs | `indicator` | `underline` / `pill` / `enclosed` | `underline` | 选中项的指示方式 |
| Switch | `thumb` | `knob` / `bar` | `knob` | 圆形滑块 vs 条形滑块 |
| Progress | `track` | `solid` / `striped` / `segmented` | `solid` | 轨道装饰（不得移除百分比文案/aria） |

其余组件默认**无结构槽位**：只通过 shape/density/elevation/typography/motion/surface 令牌变化。

### 3.3 主题红线

主题包禁止：

- 只定义部分令牌或只做亮色（缺角色 = 构建失败）。
- 在主题 CSS 里写组件类名覆盖（`.cathi-btn` 等），只能输出变量。
- 隐藏或移除组件的必需槽位（标签、关闭按钮的可访问名称、错误文案）。
- 用背景图/纹理降低文字对比度到门槛以下；纹理层必须位于内容之下且提供纯色降级。
- 修改组件的行为、键盘映射、ARIA。
- 依赖 `backdrop-filter` 才能读清内容：玻璃主题必须提供不支持模糊时的不透明降级色。

### 3.4 五套主题对照（已落地，验证模型能表达"不同 UI"）

| 轴 | cozy 奶油手账（默认） | aqua 清透（参考 Apple HIG） | lumen 明快（参考 Material 3） | crisp 利落（参考 Fluent 2） | rhine 莱茵（参考工业档案气质） |
|----|------------------------|------------------------------|-------------------------------|------------------------------|----------------------------------|
| color | 奶油底、可可字、薄荷主色 + 樱粉琥珀辅助 | 冷灰中性底、系统蓝强调（亮 `#0b6bd8` / 暗 `#3b8eff`） | 紫调主色（亮 `#6750a4` / 暗 `#cfbcff`）、柔色容器 | 灰阶底、信号蓝（亮 `#0f6cbd` / 暗 `#4aa3f0`） | 暖纸档案 `#f2efe6` / 深夜墨绿 `#0d120c`；信号橙 `#ec5810`（亮）/ 酸橙绿 `#c7f266`（暗主色与全局点色） |
| shape | soft：12/18/20/8 | 10/16/20/6 | 18/20/24/9999 | crisp：6/10/12/4 | hard-edge：0/0/0/0 硬角 + 面板 12px 切角 |
| elevation | tactile：硬边偏移 + 按压内陷 | soft：轻投影、克制层级 | tonal：染色调阴影 | flat/line：描边 + 轻阴影 | hard-offset-shadow：0 圆角硬投影，面板 4px、弹层 6~10px 硬偏移 |
| density | comfortable（28/32/40/48） | regular（控件内边距 10/14/18/22） | regular（控件内边距 10/14/18/24） | compact（24/28/36/44） | compact（26/30/40/48） |
| typography | round：Nunito + 中文栈 | neutral：系统字体栈 | strong：Inter / Roboto 栈 | compact：Segoe UI 栈 | industrial：Bahnschrift/DIN 900 展示 + 中文黑体正文 + Cascadia Mono 等宽微字（caption/label 大写宽字距） |
| motion | playful：140/220/360ms | soft：轻柔缓动 | standard：Material 式缓动 | brisk：100/150/220/320ms | brisk：90/150/230/340ms，无回弹硬切缓动 |
| surface | paper：极淡点阵纸纹 | blur 16px 轻材质 | solid / 柔色容器 | solid + 清晰描边 | dot-grain：5~6px 点阵颗粒（亮色墨点 / 暗色酸橙微点） |
| signature（组件人格） | 手账拼贴版式（胶带/贴纸/居中堆叠）+ 顶部手账胶带条 + 面板点阵；按钮顶部 2px 高光 + 底部内阴影 + 按压缩放 | 极简留白版式（细线/空心圆/左对齐）+ 半透明毛玻璃卡片（blur 16px）+ 顶部 72px 柔光；按钮 1px 高光 + 轻位移 | 大色块叠压版式（巨型圆盘/超大标题/通栏色条）+ 紫调 tonal 面板 + 右上角径向光晕；按钮无纹理、按压缩放 | 工程图纸版式（网格底纹/双栏规格/描边框）+ 面板左上 30px 信号蓝细条；按钮底部 2px 强调线 + 1px 内描边 | 工业档案版式（满版分栏/硬边色块/信息条/方章）+ 2px 墨线切角面板 + 12px 切角 + 橙色角标 + 4px 硬投影；按钮 2px 内描边 + 4px 硬投影（hover 位移 -2px 阴影增至 6px、active 压回 1px）+ 大写宽字距；表单 4px 橙/酸橙左强调条 + 2px 边框；徽章等宽大写；标题 6px 酸橙信号条 |
| 典型感受 | 手账、贴纸、柔软 | 清透、系统原生感 | 明快、层次鲜明 | 终端、仪表、克制 | 技术档案、实验终端、工业协议感 |

同一个 `<wa-button>` 在五套主题下：结构、状态、键盘、无障碍完全一致；高度随 density 变（40 / 40 / 40 / 36 / 40），圆角随 shape 变（12 / 10 / 18 / 6 / 0），配色/描边/阴影/字体/动效随各轴变，**装饰签名随 `base.signature` 变**（例如莱茵的 2px 墨线切角卡片、硬投影按钮、等宽元信息与酸橙信号条，cozy 的手账胶带条与按压反馈）。这就是"主题 = 完整设计语言"的落地方式。`aurora` 玻璃主题作为未来候选，尚未制作。

### 3.5 新主题制作流程（已落地工具链）

1. 在 `themes/<new-id>/` 新建 `theme.json`（照抄一份现有主题修改：id、name、description、7 个轴取值、`slots: {}`、`modes: ["light","dark"]`）与 `tokens.json`。
2. 填 `tokens.json`：`base` 写 radius / control / density / typography / motion / surface；`modes.light` 与 `modes.dark` 各自写全 54 个颜色角色（扁平键）、4 个 shadow（raised/overlay/modal/press）及可选的 surface.texture 覆盖。直接复用 `tokens/schema.json` 的键名，不得自创。
3. 把主题 id 加进 `build/lib.mjs` 的 `ORDER`（决定索引顺序与默认主题后的展示顺序）与 `js/theme.js` 的 `THEMES`（名称与描述）。
4. 跑 `npm run build && npm run check`：schema 校验 + 50 项/模式对比度断言（共 5 主题×2 模式×50=500 项）+ 令牌 lint，必须全绿；不通过就改令牌值，不改断言门槛。
5. 在 `playground/`（`npm run serve` 打开 `http://127.0.0.1:4173/playground/`）里用**真实页面**而非组件陈列页验收：五套主题各亮/暗、320px 宽、长文本、弹窗与表单；过附录 B 清单。
6. 主题 CSS（`dist/themes/<id>.css`）与 `dist/themes/index.json` 由构建自动生成，不手写、不手改；新主题合并前在 `README.md` 主题表补一行。

---

## 4. 基础标准（Foundations）

### 4.1 网格与间距

- 基础单位 **4px**；布局节奏用 **8px** 倍数；1px 只用于描边/发丝分隔。
- 组件内部、组件之间、区块之间必须取第 2.3 节间距标尺，不写 10px、14px、18px 这类标尺外数值（`control-px` 等由令牌表统一给值，组件内不手写）。
- 对齐优先于对称；同一表单内标签宽度一致，同一列表内尾部操作右对齐。

### 4.2 布局与断点

| 断点 | 宽度 | 列数 | 沟槽 | 页边距 |
|------|------|------|------|--------|
| xs | < 640 | 4 | 16 | 16 |
| sm | ≥ 640 | 8 | 16 | 24 |
| md | ≥ 768 | 8 | 20 | 24 |
| lg | ≥ 1024 | 12 | 24 | 32 |
| xl | ≥ 1280 | 12 | 24 | 32（内容居中） |
| 2xl | ≥ 1536 | 12 | 24 | 32（内容居中） |

容器宽度：表单/设置正文最大 **720px**；文章正文最大 **680px**；常规内容 **1200px**；宽屏数据页 **1400px**；营销首屏可全宽但文字区不超过 1200px。

**三种外壳（Shell）：**

1. **AppShell**：侧栏（默认 240px，可拖到 200–280px；可折叠为 64px 图标轨） + 顶栏（48px，舒适密度 56px） + 内容区。
2. **SettingsShell**：二级导航（180–240px） + 正文（最大 720px），窄屏（< 768）退化为顶部下拉或返回式二级页。
3. **Auth / Marketing**：单列居中，最大 400px（登录）或 1200px（营销）。

**可调分栏（SplitPane）规则**（三栏/两栏/侧栏通用）：

- 每一栏只要不是固定图标轨，都可拖拽调宽，除非该栏内容低于 200px 或主区将低于 360px。
- 拖拽热区宽 8px（视觉分隔线 1px）；悬停/拖拽时显示强调色。
- 键盘可达：聚焦分隔条后 `←/→` 每次 ±8px，`Shift + ←/→` ±32px，`Home/End` 到最小/最大，`Enter` 或双击恢复默认宽度。
- 宽度按"页面/布局标识"持久化到本地；窗口变窄时按比例收缩，不低于最小宽度；窗口恢复时不自动改回默认。
- 布局宽度属于用户偏好，切换主题不得重置。

### 4.3 色彩使用

- 遵循 **60/30/10**：约 60% 中性背景/表面，30% 文字与描边，10% 主色与状态色。
- 主色只用于：主按钮、选中态、链接/强调、焦点环（可由主题指定与主色不同的 focus-ring）。同一屏主按钮原则上不超过 1 个（同一表单区 1 个）。
- 状态色（成功/警告/信息/危险）只表达状态，不做装饰性大色块。
- 文字不直接放在 busy 背景图上；需要时加遮罩或用 surface 卡片承载。

### 4.4 文字与内容

- 字体族默认 `sans`；中文回退顺序：`"PingFang SC", "Microsoft YaHei", "Noto Sans SC", sans-serif`（随主题在 `font-sans` 里定义完整栈）；等宽用于代码、ID、金额列对齐。
- 每行长度：中文 40–48 字，拉丁 65–75 字符；正文不两端对齐。
- 截断规则：列表项/元信息可单行省略并配 `title` 或 Tooltip；标题最多两行；**主要内容不得无提示截断**。
- 日期：数据与表格用 `2026-12-29`；正文可用 `12月29日`；相对时间仅用于动态流且悬停显示绝对时间。金额右对齐、千分位、两位小数；单位紧随其后且不与数字换行。
- 按钮文案：动词或动词+宾语（"保存更改""删除项目"），2–8 字，不带句号；确认弹窗主按钮写具体动作（"删除"），不写"确定"。
- 错误文案结构：发生了什么 + 为什么 + 下一步怎么办（"保存失败：网络已断开，请检查连接后重试"），不甩错误码而已。
- 空态：一句说明 + 一个主要动作（可选插图，属模式层，不属核心组件）。
- 加载：预计 < 300ms 不显示加载态；首屏用 Skeleton 保持版式，按钮用内联 Spinner 并保持宽度。

### 4.5 形状与层级

- 圆角只用语义角色令牌；嵌套时内圆角 ≤ 外圆角 − 内边距，最小 0。
- 高度只表达真实层级：静态卡片 flat 或 raised；浮层 overlay；模态 modal；不要为了好看叠加第四层阴影。
- 卡片默认不使用大面积渐变；主题纹理仅允许在 `bg-canvas` 或卡片底色上以低对比呈现，且内容对比度仍达标。
- 分隔优先用留白（12–24px），其次分隔线/表面色差，再次卡片边框；一屏内不要同时用三种以上分隔方式。

### 4.6 图标与字体资源

- **图标集**：统一使用 Lucide（ISC，线性风格，全开源免费），由 `build/build-assets.mjs` 合并为 `dist/cathi-icons.svg` 精灵（65 枚常用图标，名称清单 `dist/cathi-icons.json`）；写法：`<svg class="cathi-icon cathi-icon--sm" aria-hidden="true"><use href="/cathi-ui/cathi-icons.svg#search"></use></svg>`。不得引入 SF Symbols、Material Symbols、Fluent Icons 等受限制资产或收费图标字体。
- 尺寸用 `.cathi-icon--xs|sm|md|lg`（映射 `--cathi-control-icon-*`：16 / 20 / 24）；线性图标 stroke 使用 `currentColor`，随文字颜色与主题变化。
- 图标与文字基线视觉居中（用 flex 居中对齐，不靠 margin 微调）。
- 图标按钮（无文字）必须有 `aria-label`，悬停显示 Tooltip 文案；纯装饰图标 `aria-hidden="true"`。
- 图标不单独承担状态含义（错误/成功必须配文字或至少 Tooltip + aria）。
- **字体**：只允许开源免费字体自托管或系统字体栈。`dist/cathi-fonts.css` 托管 Nunito（200–1000，cozy 首选）与 Inter（100–900，lumen 首选）的可变拉丁子集（`dist/fonts/*.woff2`，SIL OFL 1.1），中文回退 `PingFang SC / Microsoft YaHei / Noto Sans SC`；`aqua` 与 `crisp` 使用系统字体栈。字体不随主题切换重新下载，首屏只加载拉丁子集。
- 新增图标：放入 `assets/icons/lucide/*.svg` 后运行 `npm run assets`（或 `npm run build`），自动重写精灵与清单。

### 4.7 动效

- 只动 `transform`、`opacity`、`background-color`、`color`、`box-shadow`；不对 `width/height/top/left` 做动画（抽屉、折叠面板用 transform 或 `grid-template-rows` 技巧，并在规范中说明）。
- 时长：hover/press/focus 用 fast；弹层/展开收起用 normal；抽屉/大表面用 slow。
- 进入用 `ease-enter`，离开用 `ease-exit`，常态过渡用 `ease-standard`；回弹曲线只允许出现在小元素（按钮按压、弹出层缩放 0.98→1），不用于位移大的元素。
- `prefers-reduced-motion: reduce`：所有时长降为 0.01ms，禁止位移、缩放、循环动画；仅保留瞬时状态变化或 ≤ 120ms 透明度过渡。

### 4.8 无障碍（WCAG 2.2 AA 基线）

- 对比度：正文 4.5:1（主文字目标 7:1），大号文字（≥ 24px 或 ≥ 19px 加粗）3:1，UI 边界与图形 3:1，焦点环 3:1。
- 焦点：只用 `:focus-visible` 显示焦点环；禁止 `outline: none` 而无替代；焦点环用双色环（内圈 surface 色 + 外圈 focus-ring，或 ring + offset）保证在按钮自身底色上也可见。
- 键盘：Tab 顺序符合视觉顺序；`Enter/Space` 激活；`Esc` 关闭最上层浮层；复合组件（Tabs、Menu、Select、RadioGroup）用方向键移动、`Home/End` 到首尾；Select/菜单支持首字母/输入法跳转（type-ahead）；Dialog 焦点陷阱并在关闭后回到触发元素；禁用项跳过焦点。
- 弹层：Dialog 用 `role="dialog"` + `aria-modal="true"` + `aria-labelledby`；破坏性确认用 `role="alertdialog"`；初始焦点落在第一个可操作项或取消按钮（破坏性操作默认焦点在取消）。
- 表单：每个控件有可见标签（或 `aria-label`）；错误由 `aria-describedby` 关联到控件并设 `aria-invalid="true"`；必填有文字或 `required`；帮助文字在控件下方且始终可见（不放在 placeholder 里充当标签）。
- 动态消息：Toast 用 `role="status"` + `aria-live="polite"`，错误用 `role="alert"`；自动消失时间 ≥ 5s，悬停/聚焦暂停，重要错误不自动消失。
- 其他：不以颜色为唯一信息渠道；200% 缩放不丢内容；320px 宽无横向滚动（表格可局部横向滚动）；触屏目标 44×44；闪烁不超过 3 次/秒。

### 4.9 响应式与输入方式

- 密度（compact/comfortable/airy）与断点无关；移动端不自动降密度，而是由主题决定。
- 指针为 coarse（触屏）时：所有控件最小点击区 44×44（视觉高度可小，用透明 padding/伪元素扩大），hover 样式不触发，按下反馈替代悬停提示。
- 移动端适配规则：侧栏 → 底部 TabBar 或抽屉；Dialog → 底部 Sheet（宽度 < 640 时大对话框强制转 Sheet）；表格 → 横向滚动或卡片列表（由使用场景决定，不自动魔法转换）；Tooltip 在触屏改为点击触发或直接内联说明。
- 至少验证 320 / 768 / 1024 / 1440 四个宽度。

---

## 5. 组件标准

### 5.1 组件分层

| 层 | 内容 | 依赖 | 分发 |
|----|------|------|------|
| **Core 核心** | 交互组件直接用 Web Awesome Core（`<wa-*>`）：按钮、表单、卡片、徽章、Callout、Tab、Dropdown、Dialog、Toast、Tooltip 等 70+ 组件；我们只维护主题桥接（`--cathi-*` → `--wa-*`） | 只依赖令牌与 WA 组件 | `@awesome.me/webawesome` + 本仓库 `dist/` |
| **公版补充** | WA 未覆盖、但所有项目都用得上的基础样式：`.cathi-table` / `.cathi-table-wrap`（含 `--sticky` / `.cathi-cell-check` / `.cathi-sort`）、`.cathi-empty*`、`.cathi-glass`、文字角色 8 类（`.cathi-caption` … `.cathi-display`）、布局工具（`.cathi-stack` / `.cathi-cluster` / `.cathi-section`）、`.cathi-muted` / `.cathi-subtle` / `.cathi-tabular` / `.cathi-visually-hidden` | 只依赖令牌 | `dist/cathi.css` |
| **Patterns / 业务** | WA 与公版都没有的组合或业务组件（DatePicker、FileUpload、CommandPalette、设置行等），类名 `app-*`，放在目标项目内；通用后再回仓登记进 `docs/COMPONENTS.md` | Core + 令牌 | 目标项目 / 后续独立入口 |
| **Domains 领域** | 具体业务的组件（如 Formisle 商城作品卡、订单行） | Core + 自己的域令牌（如 `--formisle-price`） | 各自领域包 |

v3 里的角色卡、雷达图、数字键盘、关系条、便签、Ribbon、波浪分隔线、图标网格、时间显示**全部移出 Core**，归入 Patterns/装饰层，不再计入组件库核心承诺。

### 5.2 组件对照清单（v4 Phase 2）

**已接入并在 `playground/` 验收过的 WA 组件（41 个已打包；其中 24 个扩展组件在 `playground/components.html` 与真实页面里验证）**

| 需求 | 标签 | 关键用法与主题要点 |
|------|------|--------------------|
| Button / IconButton | `<wa-button>` | `variant`（brand/neutral/success/warning/danger）× `appearance`（accent 实心 / filled 柔色 / filled-outlined / outlined / plain 幽灵）× `size`（WA `xs/s/m/l`，我们映射为 `xs/sm/md/lg`，别名 `sm/md/lg` 亦兼容）；`loading` / `disabled` 原生属性；纯图标按钮写 `aria-label` 并配 `<wa-tooltip>`（按需导入） |
| Card | `<wa-card>` | 槽位 `header` / 默认 / `footer` / `media`；圆角 `radius-container`，内边距 `density-pad-card` |
| Input | `<wa-input>` | `label` / `hint` / `value` / `type` / `required` / `with-clear` / `password-toggle` / `readonly` / `disabled`；校验用原生约束或 `setCustomValidity` + `reportValidity` |
| Textarea | `<wa-textarea>` | 初始内容用 `value` 属性（不是标签内文字）；`rows` / `label` / `hint` / `maxlength` |
| Select | `<wa-select>` + `<wa-option>` | 子项必须是 `<wa-option value="…">`；`with-clear` / `required` / `disabled` |
| Switch / Checkbox | `<wa-switch>` / `<wa-checkbox>` | `checked` / `disabled` / 可选 `hint`；Checkbox 支持 `indeterminate` |
| Badge / Tag | `<wa-badge>` / `<wa-tag>` | `variant`（brand/neutral/success/warning/danger）；Tag 支持 `with-remove` / `pill` |
| Callout（Alert） | `<wa-callout>` | `variant`（brand/neutral/success/warning/danger）；正文默认插槽；对应原 Alert 的信息/成功/警告/危险 |
| Progress | `<wa-progress-bar>` | `value`（0–100）或 `indeterminate` |
| Tabs | `<wa-tab-group>` + `<wa-tab slot="nav" panel="x">` + `<wa-tab-panel name="x">` | 默认方向键导航由 WA 内置 |
| DropdownMenu | `<wa-dropdown>` + `<wa-dropdown-item>` | 触发器放 `slot="trigger"`；项支持 `variant="danger"` / `checked` / `disabled` / `type="checkbox"` / 子菜单 |
| Dialog / Drawer | `<wa-dialog>` / `<wa-drawer>` | `open` 属性/属性切换；`label` 可访问名称；`light-dismiss` 点遮罩关闭；`slot="footer"`；事件 `wa-show/wa-after-show/wa-hide/wa-after-hide`；焦点陷阱与恢复由 WA 内置；Drawer 用 `placement` |
| 扩展组件（Phase 2） | 见 `docs/COMPONENTS.md` 4.5 | checkbox-group、radio/radio-group、number-input、time-input、tag-input、slider、details、accordion(+item)、skeleton、spinner、breadcrumb(+item)、button-group、avatar、pagination、divider、toast(+item)、tooltip、popover、drawer |

**可按需导入的 WA 组件**（已随 `@awesome.me/webawesome` 安装，尚未在预览页逐一验收；导入 `@awesome.me/webawesome/dist/components/<tag>/<tag>.js`，接入前实测主题与无障碍）：`carousel`（+`carousel-item`）、`color-picker`、`copy-button`、`format-bytes`、`format-date`、`format-number`、`lightbox`、`markdown`、`number-ticker`、`otp-input`、`page`、`progress-ring`、`qr-code`、`rating`、`relative-time`、`scroller`、`split-panel`、`stepper`（+`step`）、`timeline`（+`timeline-item`）、`tree`（+`tree-item`）、`zoomable-frame`。完整清单一律以 `node_modules/@awesome.me/webawesome/dist/components/` 为准，不要凭记忆写标签。

**WA 未覆盖、需要补充或自建**

| 需求 | 方案 | 现状 |
|------|------|------|
| Table（排序、选中行、空态、加载态、粘性表头） | 基础表格 `.cathi-table-wrap` + `.cathi-table`；增强 `.cathi-table--sticky` / `.cathi-cell-check` / `.cathi-sort`，交互用语义化 `<table>` + WA 组件组合 | Phase 2 已在 `playground/table.html` 验收（搜索、筛选、排序、多选、分页、空态、骨架屏加载态、抽屉添加） |
| EmptyState | 公版模式 `.cathi-empty` + `__icon` / `__title` / `__desc` / `__actions` | Phase 2 已公版化并在表格页/设置页验收 |
| DatePicker / FileUpload / CommandPalette | 项目内 `app-*` 或复用无样式逻辑库；WA 只有 `time-input`、`format-date`、`known-date` 等日期辅助组件，不是完整 DatePicker | 未实现 |
| Icon 资源 | Lucide（ISC）65 枚 SVG 合并为 `dist/cathi-icons.svg` 精灵，`.cathi-icon` + `<use href="...#name">`；名称见 `dist/cathi-icons.json`；`<wa-icon>` 需按 WA 文档配置图标库后再用 | Phase 3 已落地并纳入回归 |
| Font 资源 | `dist/cathi-fonts.css` 自托管 Nunito / Inter 拉丁子集（SIL OFL 1.1），中文回退系统字体 | Phase 3 已落地并纳入回归 |
| 复杂表单 Field 包装 | WA 表单组件自带 `label` / `hint` / 校验消息；跨字段布局用 `app-*` 组合 `.cathi-stack` | 用 WA 内置即可 |

**Phase 2/3 已完成**：真实页面 11 个（`index.html`、`components.html`、`dashboard.html`、`form-long.html`、`settings.html`、`login.html`、`table.html`、`dialog-flow.html`、`release.html`、`poster.html`、`game.html`）、41 个 WA 组件子集、表格与空态公版样式、图标/字体自托管、五套主题（含 `rhine`）、`npm run verify` 81 项自动化回归（含五主题组件人格签名与 28 张视觉基线）、`npm run axe` 110 次无障碍扫描。**Phase 3 仍待做**：文档门禁与正式发布流程（CI 化）。许可：LiuFenCN NonCommercial Attribution License 1.0（PolyForm Noncommercial 1.0.0 + Additional Attribution Terms）。

### 5.3 交互组件八态标准

Web Awesome 组件已内置下表的交互状态与无障碍语义（通过 `variant` / `appearance` / `disabled` / `loading` / `checked` / `required` / `setCustomValidity` 等原生属性触发）；**新建 `app-*` 业务交互组件或覆盖任何状态时，必须逐项满足下表，缺项不验收**：

| 状态 | 触发 | 必须满足 | 令牌 |
|------|------|----------|------|
| **default** | 静止 | 文字/控件对比度达标；视觉边界清晰 | 各组件基础令牌 |
| **hover** | 仅精细指针悬停 | 有可感知但不刺眼的变化；不位移布局；不只在触屏出现 | `action-*-bg-hover` / `state-hover-bg` |
| **focus-visible** | 键盘聚焦或程序聚焦且非鼠标点击 | 2px 焦点环 + 2px 偏移；≥ 3:1；形状跟随控件圆角 | `focus-ring`、`focus-width`、`focus-offset` |
| **active / pressed** | 按下瞬间 | 有即时反馈（底色加深/内陷/1px 下移，≤ 1px 位移） | `action-*-bg-active` / `shadow-press` |
| **disabled** | 不可用 | 不响应事件、不可聚焦（原生 `disabled`，或自定义组件 `aria-disabled` 且移出 tab 序）；光标 `not-allowed`（若可悬停提示原因更好） | `disabled-bg/fg/border` |
| **loading** | 异步中 | 尺寸与文字不变（锁宽，不跳动）；阻止重复点击；Spinner 替换前导图标或覆盖在文字前；`aria-busy="true"` | 同 default + Spinner |
| **selected / checked** | 选中态（可切换组件） | 底色 + 指示符双通道，不仅靠颜色；同步 `aria-selected`/`aria-checked`/`aria-pressed` | `state-selected-bg/fg` |
| **invalid / error** | 校验失败 | 边框变 `border-invalid` + 图标/文字提示；`aria-invalid="true"` 并关联错误消息；不抖动来提示 | `border-invalid`、`status-danger-fg` |

补充：Input 类组件还要定义 **readonly**（可聚焦可选文本、不可编辑，外观低于 disabled 的灰度）；可切换类组件（Switch、ToggleButton）的选中态与 pressed 区分。

### 5.4 组件规范模板（每个组件都必须填满）

```
### 组件名 ComponentName
- 目的 / 非目标：
- 解剖 Anatomy（带必需/可选标记与槽位顺序）：
- 变体 Variants：
- 尺寸 Sizes（对应令牌，不写裸值）：
- 状态 States（八态逐项）：
- 令牌契约（用到的全部语义令牌列表）：
- 行为 Behavior（指针、键盘映射、异步/受控/非受控、边界情况）：
- 无障碍 A11y（角色、属性、标签、焦点管理、屏幕阅读器播报）：
- 内容规范（文案长度、大小写、标点）：
- 主题轴与槽位（哪些轴影响它，有哪些 themeSlots，默认值）：
- Do / Don't：
- 验收用例（键盘、焦点、长文本、溢出、禁用、加载）：
```


### 5.5 完整示例：Button（`<wa-button>`）

- **目的**：触发即时动作或提交。**非目标**：页面跳转用链接（`<wa-button href="…">` 或 `<a>` + 链接令牌）；纯图标按钮用 `<wa-button>` + 图标 + `aria-label` + `<wa-tooltip>`。
- **实现**：Web 端一律 `<wa-button>`（WA 提供原生 button 语义、键盘、焦点、加载/禁用态）；不手写 `.cathi-btn`，不在 `app-*` 里重造按钮。
- **变体映射**（原设计语义 → WA 写法）：

| 语义 | WA 写法 | 令牌来源（主题桥接后） |
|------|---------|------------------------|
| primary 主操作 | `variant="brand"`（默认 `appearance="accent"` 实心） | `action-primary-bg/fg` |
| secondary 次要操作 | `variant="neutral" appearance="filled-outlined"` 或 `outlined` | `action-neutral-bg/fg/border` |
| ghost 低权重 | `appearance="plain"` | 透明 + `text-secondary`，hover `state-hover-bg` |
| danger 破坏性 | `variant="danger"`（实心 / `outlined` / `plain` 按需） | `action-danger-*` |
| link 文字内导航 | 优先用 `<a>` + `--cathi-color-text-link`；或 `variant="brand" appearance="plain"` | `text-link` |

- **尺寸**：WA `size="xs" | "s" | "m" | "l"`（默认 `m`），在 `css/cathi.css` 中映射到 `--cathi-control-h|px|font|icon-{xs,sm,md,lg}`；别名 `sm / md / lg` 同样生效；触屏（coarse pointer）下 `wa-button::part(base)` 自动保证 `min-height: var(--cathi-control-h-lg)`（≥44px）。
- **状态**：
  - default / hover / focus-visible / active：由 WA 内置状态层 + 主题桥接变量实现（focus 环 `--cathi-focus-width/offset` = 2px/2px，`--wa-color-focus` = `focus-ring`）。
  - disabled：`disabled` 属性（WA 阻止事件与聚焦，视觉走 `disabled-*` 令牌，由主题桥接）。
  - loading：`loading` 属性（WA 显示内置加载指示并阻止重复点击；需要固定宽度避免跳动时在业务里用令牌设 `min-width`，不改公版）。
  - selected / invalid：不适用于 Button。
- **无障碍**：WA 使用原生 `<button>` 语义；纯图标必须 `aria-label`；loading/disabled 的可访问状态由 WA 维护；对比度由 `npm run check` 的 500 项断言保证。
- **内容**：2–8 字动词短语，无句号；loading 时文案不变；对话框主按钮用具体动作（"保存更改"），不用"确定/提交"。
- **主题轴与槽位**：shape → `radius-control`；density → `control-h/px/font/icon`；elevation → `shadow-raised`/`shadow-press`；motion → `duration-fast`、`ease-standard`；color → 上述映射。**无结构槽位**。
- **Do / Don't**：一屏一个 `variant="brand"` + 实心主操作；不要用 `disabled` 替代校验错误；不要并排放两个主操作；不要用裸 `<button>` 做按钮（WA native 层会固定高度与 `nowrap`；自定义原生按钮见 `docs/COMPONENTS.md` 4.1）。

### 5.6 完整示例：Dialog（`<wa-dialog>`）

- **目的**：要求用户聚焦完成一项决策或填写。**非目标**：非阻断信息用 `<wa-callout>` / Toast；侧边上下文用 `<wa-drawer>` / `<wa-popover>`。
- **实现**：`<wa-dialog id="…" label="邀请成员" light-dismiss>`；通过 `el.open = true / false` 开关；正文放默认插槽；底部操作放 `<div slot="footer" class="cathi-cluster">`；事件 `wa-show` / `wa-after-show` / `wa-hide` / `wa-after-hide`。WA 内置焦点陷阱、Esc 关闭、`light-dismiss` 点遮罩关闭、关闭后焦点还给触发元素、背景 inert；不要自造 `role="dialog"` 或手写焦点陷阱。
- **解剖**：WA 提供 Header（标题来自 `label` 属性 + 内置关闭按钮）、Body（默认插槽）、Footer（`slot="footer"`，取消在左、确认在右，右对齐）。标题必须在视觉上可见，`label` 必填且 4–12 字说清决策（"删除这个项目？"）。
- **尺寸与样式**：宽度按内容设（`max-width` 用令牌或断点，不写死像素）；`css/cathi.css` 已把 `wa-dialog` 面板圆角设为 `radius-overlay`；内边距 `density-pad-card`、区间距 `gap-stack`（用 `.cathi-stack` / `.cathi-cluster`）；层级由 WA 浮层 + `--cathi-layer-*` 令牌约定。
- **状态与行为**：打开/关闭；初始焦点落在第一个可聚焦元素或关闭按钮；**破坏性确认（删除/清空）不得把初始焦点放在破坏性按钮上**，主按钮写 `variant="danger"`；异步提交：主按钮 `loading`，失败在 Body 顶部放 `<wa-callout variant="danger">` 或字段级错误，不关闭弹窗；动效时长走 `duration-fast` / `duration-normal`（WA 动效 + 主题 `--wa-transition-*` 桥接），`prefers-reduced-motion` 由 WA 降级。
- **无障碍**：`label` 必填（WA 生成可访问名称）；`aria-modal` / 焦点管理 / 关闭按钮 `aria-label` 由 WA 内置；不要移除 WA 的 Header 关闭按钮。
- **内容**：正文说明后果；主按钮用具体动词（"删除项目" / "发送邀请"）；危险操作用 `variant="danger"`；取消在左、确认在右。
- **主题轴与槽位**：shape → `radius-overlay`；elevation → `shadow-modal`；density → `pad-card`、`gap-stack`；motion → `duration-normal`；surface → Scrim（`bg-overlay`）。**无结构槽位**。
- **Do / Don't**：不要一打开就聚焦破坏性按钮；不要用 Dialog 放长表单（> 6 个字段改用独立页或 Drawer）；不要在 Dialog 上再叠 Toast 表达同一次操作的结果（按钮状态 + 关闭即可）。

### 5.7 组件完成定义（DoD）

**A. 直接使用 WA 组件（业务项目，无需逐个重写规范）**——满足以下即算完成：

- [ ] 用了 `docs/COMPONENTS.md` 登记过的 `<wa-*>` 用法与属性，没有裸 `<button>` / 自造同类组件。
- [ ] 页面 `app-*` 样式通过访问检查：无写死颜色/标尺外 px/圆角/阴影/时长/`!important`/按主题名选择器（`npm run check` 的 lint 规则同样约束业务 CSS，可按 `build/lint-tokens.mjs` 的方式接入）。
- [ ] 纯图标按钮有 `aria-label`；表单有可见标签（`label` 属性或插槽）与错误关联（`hint` + `setCustomValidity`/`reportValidity` 或 `required`）。
- [ ] 长文本、空态、加载态、错误态、320px 宽、触屏 44px 点击区检查通过。
- [ ] 至少 2 套完整主题 × 亮/暗 切换只改根属性不破版（推荐默认 `cozy` + 至少一套差异最大的主题，如 `crisp` 或 `aqua`）。
- [ ] `prefers-reduced-motion` 下无多余位移动画。

**B. 新增 `app-*` 业务组件 / 未来回仓进核心**——在上列基础上还要满足：

- [ ] 规范按 5.4 模板填满，含 themeSlots 表（无则写"无"）。
- [ ] 八态齐全并有截图（default / hover / focus-visible / active / disabled / loading / selected / invalid 适用项）。
- [ ] 键盘映射逐项实测通过；焦点顺序与恢复正确；屏幕阅读器名称/角色/状态正确。
- [ ] 全仓五套主题 × 亮/暗 均通过。
- [ ] 自动化：令牌 lint、对比度矩阵；回仓核心还需补 axe、键盘 e2e、视觉基线测试。
- [ ] `docs/COMPONENTS.md` 有可运行示例（真实交互，不是静态截图）。

---

## 6. 工程与治理

### 6.1 仓库结构（v4 Phase 1 实际）

```
Cat-Island-UI/
  AGENTS.md                      ← AI 入口与硬规则（先读这个）
  README.md                      ← 对外说明与接入快速开始
  docs/
    DESIGN-STANDARD-v1.md        ← 本文件（标准）
    COMPONENTS.md                ← 组件手册（WA 用法、变体映射、缺失项、踩坑）
    benchmark-analysis-v1.md     ← Apple HIG / Material 3 / Fluent 2 对标与 B′ 选型
  tokens/
    schema.json                  # 合法令牌契约（54 色角色、base/mode 分区）
    primitives.json              # 原始值（间距、8 个文字角色、描边、焦点、层级、断点）
  themes/<id>/                   # cozy / aqua / lumen / crisp / rhine
    theme.json                   # 7 轴 + 槽位白名单（现有主题为 {}）+ 元信息
    tokens.json                  # base + modes.light / modes.dark 完整令牌
  build/
    lib.mjs                      # 主题加载（ORDER = cozy,aqua,lumen,crisp,rhine）、颜色与对比度工具
    build-tokens.mjs             # 生成 dist/ 令牌 CSS、主题 CSS、themes/index.json、tokens.json
    build-vendor.mjs             # esbuild 打包 WA 18 组件子集到 dist/vendor/
    check-contrast.mjs           # 每个主题 × 模式 50 项对比度断言（共 500 项）
    lint-tokens.mjs              # 令牌 lint（css/ 与 dist/themes/）
    serve.mjs                    # 零依赖静态预览服务器（127.0.0.1:4173）
  dist/                          # 生成物，不手改；业务项目直接引用
    cathi-tokens.css             # 间距/圆角/文字角色/控件/动效等基础令牌（结构化变量）
    themes/{cozy,aqua,lumen,crisp,rhine}.css   # 每套主题亮/暗色板 + shadow + --wa-* 桥接 + WA 精修
    themes/index.json            # 主题列表（供选择器读取）
    tokens.json                  # 合并后的令牌（预览页色卡等程序读取）
    cathi.css                    # 基础排版、文字角色类、布局工具、WA 精修、.cathi-table
    cathi.js                     # 主题运行时（CathiTheme）
    vendor/webawesome.js         # WA 18 组件子集单文件（ESM）
    vendor/webawesome.css        # WA 官方样式
  css/cathi.css                  # dist/cathi.css 的源文件
  js/theme.js                    # dist/cathi.js 的源文件
  playground/                    # 主题预览页（index.html + preview.css + preview.js）
  references/                    # 外部参考来源档案（增量维护，开发 UI 时不必读）
  cathi-ui.css / index.html / formisle/   # 旧版 v3，已冻结归档
```

Phase 2/3 已完成：`build/verify-pages.mjs`（Edge/Chromium CDP 真实页面回归 + 截图 + `tests/visual-baseline/` 基线比对）、`build/axe-scan.mjs`（axe-core 110 次扫描，serious/critical 为 0）与 `assets/`（Lucide 图标、Nunito/Inter 字体及许可）。仍**尚未建立**：`docs` 的组件单页示例、`gpui/` 适配层、`domains/formisle/` 迁移、v3 移入 `ARCHIVE-v3/`、CI 化文档门禁与正式发布流程。

### 6.2 构建与接入

**唯一真源是 `tokens/`、`themes/*/tokens.json` 与 `css/cathi.css`、`js/theme.js`**；`dist/` 全部由 `npm run build` 生成，不手改。`npm run check` 校验 schema + 对比度 + 令牌 lint。

Web 接入（样式顺序：WA 官方样式 → `cathi-tokens.css` → 当前主题 → `cathi.css`；`cathi.js` 在 `</body>` 前或 defer）：

```html
<link rel="stylesheet" href="/cathi-ui/vendor/webawesome.css">
<link rel="stylesheet" href="/cathi-ui/cathi-tokens.css">
<link id="cathi-theme-css" rel="stylesheet" href="/cathi-ui/themes/cozy.css">
<link rel="stylesheet" href="/cathi-ui/cathi.css">
<!-- 可选：零构建时引入打包好的 WA 组件；有打包工具则按需 import 组件 JS -->
<script type="module" src="/cathi-ui/vendor/webawesome.js"></script>
<script src="/cathi-ui/cathi.js"></script>
```

业务页面（`app-*`）样式只允许这样写：

```css
/* 业务组件：只引用语义令牌；交互状态补齐；不按主题名覆盖 */
.app-empty {
  display: grid;
  gap: var(--cathi-space-sm);
  justify-items: center;
  padding: var(--cathi-space-3xl) var(--cathi-space-lg);
  border-radius: var(--cathi-radius-container);
  background: var(--cathi-color-bg-surface);
  color: var(--cathi-color-text-secondary);
  box-shadow: var(--cathi-shadow-raised);
}
.app-empty__action:focus-visible {
  outline: var(--cathi-focus-width) solid var(--cathi-color-focus-ring);
  outline-offset: var(--cathi-focus-offset);
}
```

主题 CSS 的桥接职责（由 `build-tokens.mjs` 生成，不手写）：在每套主题的亮/暗块里把 `--cathi-*` 映射到 `--wa-color-surface/text/variant-*`、`--wa-form-control-*`、`--wa-font-*`、`--wa-space-*`、`--wa-border-radius-*`、`--wa-shadow-*`、`--wa-focus-ring-*`、`--wa-transition-*` 等；WA 的 `success/warning/info` 实心按钮上的文字色按亮度自动选 `#ffffff` / `#111111`。

GPUI/cpui 接入（未来，有项目需求时再落地）：不新增生成器前，直接读取 `dist/tokens.json`（`base` + `modes.light/dark.color`）映射为 Rust 结构体；组件按 `docs/COMPONENTS.md` 的组件契约与 5.4 规范逐项重写，验收清单与 Web 共用（键盘映射、状态、对比度数值）。**Phase 1 未生成 `gpui/cathi_theme.rs`，不要引用不存在的文件。**

### 6.3 质量门禁

**当前已实现（本地一条龙：`npm run build && npm run check && npm run docs:check && npm run verify && npm run axe`，发布前再跑 `npm run release:check`）**：

1. **Schema 校验**：主题包缺角色、缺模式、非法键、非法轴取值 → 失败（`build/lib.mjs` validateTheme 调用 `tokens/schema.json`）。
2. **对比度矩阵**：每套主题 × 亮/暗 50 项断言（5×2×50=500 项），全部通过才算过。
3. **令牌 lint**（`build/lint-tokens.mjs`）：检查 `css/*.css` 与 `dist/themes/*.css`——禁止 `#hex`、`rgb()/hsl()`、颜色关键字、`!important`、按主题名覆盖（`[data-cathi-theme=...] wa-*` / `.theme-*` 覆盖）、裸 px（白名单：`0`、`1px`、`100%`、视口单位、媒体查询断点）、写死圆角/阴影/时长/z-index、未登记令牌；`dist/themes/*.css` 只允许输出 CSS 变量（与 `:root` 选择器）。
4. **构建验证**：`npm run build` 重新生成 `dist/` 全部产物并通过 `build-vendor.mjs` 打包 WA 子集；CI 在 `dist/` 已跟踪时用 `git diff --exit-code -- dist` 确认产物与源码同步。
5. **页面回归与组件签名断言**：`npm run verify`（Edge/Chromium CDP，81 项，含五主题组件人格签名检查：五套主题的面板背景/按钮纹理/元信息字体互不相同，莱茵启用切角、等宽字体与 6px 标题信号条；其余四主题标题信号条为 0px；海报样板与游戏 UI 样板另断言五套主题的 `--cathi-signature-layout` 与版式结构（grid/columns/display/position/圆角/切角）互不相同），并对 28 张截图与 `tests/visual-baseline/` 做像素比对（确认视觉变更后用 `npm run verify:update-baseline` 重写基线；基线在 Windows + Edge 下生成，CI 浏览器任务固定 `windows-latest`）。
6. **a11y 自动扫描**：`npm run axe`（`build/axe-scan.mjs`，CDP + axe-core）：11 个真实页面 × 5 主题 × 亮/暗共 110 次，serious/critical 违规为 0 才通过，报告写入 `.trash_tmp/axe/report.json`。
7. **文档门禁**：`npm run docs:check`（`build/doc-gate.mjs`）：必备文档与本地 Markdown 链接可达；主题清单（5 套 × 7 轴）、11 个页面（playground ↔ 回归 ↔ axe ↔ 文档）、21 个签名令牌键与标准一致；500/81/110/28/65/41 等数量事实与仓库真实文件一致；拦截旧莱茵配色与旧 4px 信号条描述；校验 CI/Release 工作流与发布文档关键词齐全。
8. **发布预检与 CI 化发布流程**：`npm run release:check`（`build/release-check.mjs`）校验 `package.json` 版本号、`CHANGELOG.md` 当前版本条目、`dist/` 产物与 AGPL/第三方许可声明，`--tag vX.Y.Z` 校验 tag 与版本一致、`--notes` 提取 Release Notes；`.github/workflows/ci.yml`（`quality`：`npm ci` → `build` → `check` → `docs:check`；`browser`（windows-latest）：`verify` → `axe`，失败上传 `.trash_tmp/` 诊断）；`.github/workflows/release.yml`（`v*` tag 触发，复用 `ci.yml` 门禁后预检、打包 `cat-island-ui-v<version>.tar.gz` 与 `sha256`、`gh release create --verify-tag`）。完整步骤见 `docs/RELEASE.md`；`playground/release.html` 仍只是业务演示页，不代表真实发布流水线。

**仍需补齐（人工验收/后续阶段）**：

9. **键盘 e2e**：Dialog、Drawer、Dropdown、Select、Tabs 等完整键盘脚本（Playwright）。
10. **主题完整 showcase**：新主题合并前必须在 playground 多类真实页面出图并过附录 B。

### 6.4 版本、弃用与许可

- **版本**：标准用语义化版本。破坏性（令牌改名、状态集合变化、槽位契约变化）升 major；新增令牌/组件升 minor；文档澄清升 patch。主题包声明 `"standard": "^1"`。
  - **v1.1（2026-12-29）**：新增可选 `base.signature`（14 个组件人格签名令牌）与 `typography.font-meta`；登记 `wa-button` / `wa-input` / `wa-select` / `wa-textarea` 的公版 `::part()` 规则；`wa-card` 默认 `outlined` 与 `.cathi-table-wrap` 消费面板签名；页面回归增至 72 项并接入 22 张视觉基线；新增 `npm run axe`（90 次扫描）与发布流程页 `playground/release.html`。
- **v1.2（2026-12-29）**：`base.signature` 扩至 20 个可选键（面板边框宽度与外投影 `panel-border-width`/`panel-shadow`、按钮悬停/按压投影 `button-shadow-hover`/`button-shadow-active`、表单边框宽度 `field-border-width`、标题信号条颜色 `heading-color`）；登记 `wa-button::part(base)` 的 `:hover`/`:active` 投影规则；`rhine` 主题按工业档案/实验终端方向重做（暖纸 `#f2efe6` / 深夜墨绿 `#0d120c`、信号橙 `#ec5810` / 酸橙绿 `#c7f266`、0 圆角+12px 切角、2px 墨线、4px 硬投影、点阵颗粒、Bahnschrift 900 展示 + Cascadia Mono 微字），五主题签名回归断言同步更新（莱茵标题信号条 6px），22 张视觉基线重生成。
- **v1.3（2026-12-29）**：新增文档门禁 `npm run docs:check`（`build/doc-gate.mjs`）与发布预检 `npm run release:check`（`build/release-check.mjs`）；新增 `CHANGELOG.md`、`docs/RELEASE.md`、`.github/workflows/ci.yml`（quality + windows-latest 浏览器任务）与 `.github/workflows/release.yml`（`v*` tag 触发，复用 CI 门禁后校验版本、打包归档与 sha256 并创建 GitHub Release）；`package.json` 增加 `docs:check` / `release:check` 脚本；修复质量门禁中莱茵标题信号条旧 4px 描述为 6px。
- **v1.4（2026-12-31）**：`base.signature` 增至 21 个可选键，新增 `layout` 版式人格（cozy=`journal`、aqua=`airy`、lumen=`expressive`、crisp=`blueprint`、rhine=`dossier`）；`playground/poster.html` 五类海报在五套主题下通过 `@container style(--cathi-signature-layout: ...)` 切换构图骨架（手账拼贴 / 极简留白 / 大色块叠压 / 工程图纸 / 工业档案），切换主题不再只换颜色与圆角；回归新增五主题版式结构差异断言，海报视觉基线与移动端排布同步更新。
- **组件底座**：`@awesome.me/webawesome` 3.x（MIT），升级前先跑 `npm run build && npm run check` 并在 `playground/` 回归；主题桥接所用 `--wa-*` 变量名以该版本为准。
- **组件成熟度**：WA 组件跟随上游；本仓库的 `app-*` 业务组件与公版补充类为 `experimental`（API 可变）→ 回仓登记进 `docs/COMPONENTS.md` 后为 `stable` → `deprecated` 至少保留一个小版本。
- **v3 冻结**：`cathi-ui.css` 与旧 `index.html` 不再加功能，只修严重安全问题；新项目禁止引用。
- **许可已统一为 LiuFenCN NonCommercial Attribution License 1.0**：`LICENSE` / `LICENSE.zh-CN.md` / `COMMERCIAL.md` / `LICENSE-CHANGE.md` 在仓库根、`NOTICE` 记录版权与第三方声明、`package.json` 同步；Web Awesome 为 MIT，`dist/vendor/` 内第三方依赖保留原声明；字体各自遵循其开源许可。不复制不兼容来源的代码与素材。

### 6.5 v3 → v4 迁移映射

| v3 内容 | v4 去向 | 处理 |
|---------|---------|------|
| `.cathi-btn` | `<wa-button>` | `primary`→`variant="brand"`；`secondary`→`variant="neutral" appearance="outlined"`；`ghost`→`appearance="plain"`；`danger`→`variant="danger"`；彩色变体不再保留为核心变体 |
| `.cathi-card` | `<wa-card>` | 槽位 `header` / 默认 / `footer` / `media` |
| `.cathi-tag`、`.cathi-badge` | `<wa-tag>` / `<wa-badge>` | `variant` 语义化；tag 可关闭用 `with-remove`（行为按需接） |
| `.cathi-input`、`.cathi-search-bar` | `<wa-input>` | `label`/`hint`/`with-clear`/`password-toggle`；搜索栏用 `<wa-input type="search">` 组合 |
| `.cathi-switch` | `<wa-switch>` | 标签放默认插槽；`checked`/`disabled` |
| `.cathi-progress` | `<wa-progress-bar>` | `value` / `indeterminate` |
| `.cathi-tabs` | `<wa-tab-group>` + `<wa-tab>` + `<wa-tab-panel>` | 键盘由 WA 内置 |
| `.cathi-toast` | `<wa-toast>` / `<wa-toast-item>`（按需导入） | 静态样式迁移为 WA 组件 + 主题桥接 |
| `.cathi-numpad`（数字键盘）、`.cathi-radio-pills`、`.cathi-list`、`.cathi-settings-panel`、`.cathi-sidebar-nav`、`.cathi-breadcrumb`、`.cathi-task-item`、`.cathi-action-bar` | 组合模式 / `app-*` 业务组件 | 不再属于核心库；用 WA 组件 + 令牌组合（面包屑可导入 `<wa-breadcrumb>`） |
| `.cathi-ribbon`、`.cathi-wave-divider`、`.cathi-note`、`.cathi-radar`、`.cathi-char-card`、`.cathi-keypad`、`.cathi-icon-grid`、`.cathi-relation-bar`、`.cathi-time-display`、`.cathi-window` | Patterns / 装饰层（目标项目自建 `app-*` 或归档） | 保留 v3 实现供参考，但移出核心承诺 |
| `.cathi-theme-dark` | `[data-cathi-mode="dark"]` + 主题 CSS | 由主题包生成，不再手写覆盖 |
| `formisle/*` | `domains/formisle/`（Phase 2+ 可选迁移） | 重写选择器为只引用令牌；Phase 1 未迁移 |
| `index.html` 陈列式 demo | `playground/` 主题预览页 | 单页真实版式预览（Hero/表单/按钮矩阵/表格/Tab/Dialog/主题切换器）；更多真实页面见 Phase 2 |

---

## 7. 路线图（B′ 方案落地进度）

| 阶段 | 交付 | 状态 |
|------|------|------|
| **Phase 0 标准冻结** | 本文件评审、确定 B′ 方案（Web Awesome Core + 主题层）与主题方向 | ✅ 已认可（2026-12-29） |
| **Phase 1 令牌与主题引擎** | `tokens/`、`themes/{cozy,aqua,lumen,crisp,rhine}`、构建脚本、500 项对比度断言与令牌 lint、`dist/`、`js/theme.js`、`css/cathi.css`、`playground/` 主题预览、`docs/COMPONENTS.md`、AGENTS/README/标准/对标文档更新 | ✅ 已落地（预览经真实浏览器验证五主题亮/暗、移动端、弹窗、主题持久化/系统模式/未知主题回退；`rhine` 为后续新增） |
| **Phase 2 真实页面与组件扩展** | 设置页/登录页/列表表格页/弹窗流程四类页面验收；按需导入并验收更多 WA 组件；EmptyState 等缺失组件公版化；图标与字体自托管；仪表盘/长表单/发布流程页面；组件人格签名令牌；`npm run verify` 81 项自动化回归；axe 110 次扫描；28 张视觉基线固化；文档门禁与 CI 化正式发布流程 | ✅ 已落地（Phase 3 剩余项已全部补齐） |
| **Phase 3 真实产品试点** | 接入一个真实项目（网站或软件），按问题修订标准到 v1.3 | ⏳ 待开始 |
| **Phase 4 其他架构** | GPUI/cpui 读取 `dist/tokens.json` 的结构体生成 + 按真实需求移植组件 | ⏳ 有真实项目再做 |
| **Phase 5 收尾** | 主题槽位（如需结构变体）、`formisle` 迁移、v3 移入 `ARCHIVE-v3/`、键盘 e2e 补全（发布门禁与变更说明已在 Phase 2 落地） | ⏳ 待开始 |

---

## 附录 A：组件规范模板（空白，复制填写）

```
### 
- 目的 / 非目标：
- 解剖：
- 变体：
- 尺寸：
- 状态（default / hover / focus-visible / active / disabled / loading / selected / invalid）：
- 令牌契约：
- 行为与键盘：
- 无障碍：
- 内容规范：
- 主题轴与 themeSlots：
- Do / Don't：
- 验收用例：
```

## 附录 B：主题验收清单

- [ ] `theme.json` 通过 schema；7 个轴取值合法；`modes` 含 light 与 dark。
- [ ] `tokens.json` 两套模式角色齐全（54 个颜色角色 + shadow + surface 覆盖；对照 `tokens/schema.json` 勾选）。
- [ ] 对比度矩阵全部通过（`npm run check` 输出该主题两模式各 50 项全过）。
- [ ] shape：WA 按钮、输入框、卡片、弹窗、徽章、Tag 六处圆角视觉协调；嵌套圆角不内大外小。
- [ ] elevation：卡片/下拉/弹窗层级一眼可分；按压有反馈且不引起布局跳动。
- [ ] density：四档按钮高度下，文字不裁切、图标不挤、表单行距舒适。
- [ ] typography：8 个文字角色在亮/暗、卡片/页面底色上均可读；中文与数字混排正常；表格数字对齐（`.cathi-tabular`）。
- [ ] motion：按快/常/慢检查进入/离开/悬停；开启"减少动态效果"后无位移无循环。
- [ ] surface：纹理/玻璃不影响文字对比度；关闭模糊（不支持时）仍有可读降级。
- [ ] playground 五主题各亮/暗截图；11 个真实页面（含仪表盘、长表单、发布流程、海报扩展样板、游戏 UI 扩展样板）均纳入 `npm run verify` 截图与 `tests/visual-baseline/` 基线；字体加载与 Lucide 图标精灵可用；`npm run axe` 无 serious/critical。
- [ ] 长文本、320px 宽、200% 缩放、触屏 44px 点击区检查通过。
- [ ] 至少一个 2 倍时长停留确认无闪烁、无 FOUC、无焦点丢失（含首屏防闪烁脚本回写主题 `<link>`）。
- [ ] 与另外四套主题并排看：明显是"另一个 UI"，但组件行为、状态、无障碍完全一致。

## 附录 C：v3 现状诊断（代码依据）

| # | 问题 | 证据 |
|---|------|------|
| 1 | 没有统一设计语言，同一文件混用多种来源风格 | `cathi-ui.css` 注释显示 NookPhone、Splatoon、macOS、iOS、PortaOS、callai、性格卡等至少 6 种参考，各自定义圆角/阴影/描边 |
| 2 | 主题只是局部换色 | 仅 `.cathi-theme-dark`（约第 972 行）覆盖部分变量；大量组件用固定色/固定阴影/固定白底 |
| 3 | 只有"展示态" | 34 个章节中无统一状态规范；无 Dialog/DropdownMenu/Select/Tooltip 等行为组件；Toast 只有静态样式 |
| 4 | 无分层 | 基础组件与角色卡/雷达图/数字键盘/波浪装饰/商城组件平级堆叠；`formisle/` 直接依赖全局类名 |
| 5 | 无令牌约束机制 | 单个 1114 行 CSS、无构建、无 lint、无测试；demo 为单页陈列，无真实页面 |
| 6 | 消费与治理缺失 | 无 npm/CDN/版本/变更说明；demo 页内样式写死裸值（`index.html` 的 `.swatch` 用 `#fff`）；只有单页陈列，无真实页面与交互流程 |
| 7 | 许可冲突 | 已解决：全仓统一为 LiuFenCN NonCommercial Attribution License 1.0（LICENSE / LICENSE.zh-CN.md / COMMERCIAL.md / NOTICE / package.json），第三方组件保留原许可声明 |

## 附录 D：术语表

| 术语 | 含义 |
|------|------|
| Design Token | 有名字的设计决策值，可被程序消费；本标准分原始值/语义值/组件别名三层 |
| 语义令牌 | 按用途命名的令牌（如 `action-danger-bg`），组件只能引用这层 |
| 主题包 | 一套完整设计语言的代码化表达：元信息 + 七轴取值 + 亮/暗两套完整令牌 + 槽位白名单 |
| 轴（Axis） | 主题允许变化的维度：color / shape / elevation / density / typography / motion / surface |
| themeSlots | 组件规范中登记的、允许主题切换的结构/呈现槽位白名单 |
| 八态 | default / hover / focus-visible / active / disabled / loading / selected / invalid |
| DoD | Definition of Done，组件完成定义（5.7） |
| FOUC | 首屏样式/主题闪烁；由 `<head>` 内联脚本回写主题属性与主题 `<link>` 避免 |
| Web Awesome Core | `@awesome.me/webawesome`（MIT）的 Web Components 组件库（`<wa-*>`），是 Cat Island UI v4 在 Web 端的唯一交互组件底座，不重写、不 fork |
| 主题桥接 | 由构建脚本生成在每套主题 CSS 中的 `--cathi-*` → `--wa-*` 变量映射，让 WA 组件跟随主题换肤 |
| `app-*` | 目标项目内用令牌编写的业务/补充组件类名前缀；不修改库公版 |
| B′ 方案 | 以 Web Awesome Core 为组件底座 + `--cathi-*` 语义令牌与主题层 + 跨框架共享组件的已认可方案（见 `benchmark-analysis-v1.md`） |
| type-ahead | 下拉/菜单中键入首字符快速定位选项的键盘行为 |
| roving tabindex | 复合组件内仅一个子项可 Tab 聚焦、方向键在子项间移动焦点的模式 |
