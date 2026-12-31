# 对标分析 v1：Apple HIG / Material 3 / Fluent 2 有什么，我们要做什么

> 日期：2026-12-29｜用途：为 Cat Island UI v4 第一次建设划定范围（标准层、令牌层、组件层各做哪些项）  
> 相关：`docs/DESIGN-STANDARD-v1.md`、`references/INDEX.md`

## 结论先行

1. **你的理解基本正确，补一个关键点**：我们有一套“默认标准风格”（`cozy`，治愈系）；Apple HIG、Material 3、Fluent 2 各自是一整套设计语言，可以做成我们的**主题包**（`aqua` / `lumen` / `crisp`）；此外还有 `rhine`（莱茵），参考公开社区项目的工业档案气质。它们不只是“主题风格”——每一家都是“标准 + 令牌 + 组件库”三件套，我们**只把它们的视觉语言做成主题，不引入它们的组件库**。
2. **组件不自研（B′ 方案，已认可）**：Web 端交互组件底座采用 **Web Awesome Core**（`@awesome.me/webawesome`，MIT，Web Components，`<wa-*>`，70+ 组件），跨 React / Vue / Svelte / 纯 HTML / Tauri 共享同一套组件；我们只做 `--cathi-*` → `--wa-*` 的主题桥接、基础排版/文字角色、`.cathi-table` 等少量补充，以及业务 `app-*` 组件。原“25 项 P0 自研 + 6 个共享行为引擎”的计划已被取代（见下方 B′ 决策与新 4.3），行为、键盘、无障碍、浮层焦点管理由 Web Awesome 内置。
3. **三家对比后，标准 v1 在“规范层”已经不缺大块**（原则、颜色、排版、间距、形状、高度、动效、八态、无障碍都有）。按 B′ 落地后，真正缺的实货已补齐为：令牌 JSON、五套主题包、构建与对比度/lint 门禁、主题运行时、组件手册与主题预览页；剩余缺口是**真实页面回归**（设置/登录/列表表格/弹窗流程）、更多 WA 组件逐个验收、缺失组件（Table 交互、EmptyState、DatePicker、FileUpload、CommandPalette）与工程化测试。

---

## 0. B′ 决策与 Phase 1 落地状态（2026-12-29）

**决策链**：用户提出「标准默认风格 + 多主题（参考 Apple HIG / Material 3 / Fluent 2）+ 跨框架共享组件」→ 评估自研跨框架组件、React 性能、成熟项目后，用户认可 **B′：Web Awesome Core + Cat Island 主题层**。

- **为什么是 Web Awesome Core**：MIT 许可、活跃维护（Shoelace 继任者）、原生 Web Components 跨框架零封装、主题通过 `--wa-*` CSS 变量与 `::part()` 暴露、组件覆盖广（70+，含 dialog/drawer/dropdown/popover/tooltip/tabs/toast/表单全套）；相比停更的 Fluent Web Components、维护弱的 Material Web、已进入 sunset 的 Shoelace，以及绑定 React/Tailwind 的 shadcn/Radix，最符合「一次开发、跨框架共享、可整套换肤」。
- **不选的路**：自研全部组件（设计与维护风险大）、shadcn（绑定 React+Tailwind，换主题仅色板）、直接引入 Material Web / Fluent UI 组件（各自锁定风格且拖入第二套库）。
- **落地方式**：`themes/<id>/tokens.json` 的真源令牌 → `build/build-tokens.mjs` 生成每套主题 CSS（亮/暗色板 + 把 `--cathi-*` 映射到 `--wa-color-*`、`--wa-form-control-*`、`--wa-font-*`、`--wa-space-*`、`--wa-border-radius-*`、`--wa-shadow-*`、`--wa-focus-ring-*`、`--wa-transition-*` 等）；`dist/cathi.js`（`CathiTheme`）负责根属性切换与主题 CSS 按需注入；`dist/vendor/webawesome.{js,css}` 用 esbuild 打包 41 个常用组件子集（零构建可用），有构建工具的业务项目按需 `import '@awesome.me/webawesome/dist/components/<tag>/<tag>.js'`。
- **已交付并验证**：`tokens/`（schema + primitives）、`themes/{cozy,aqua,lumen,crisp,rhine}`（各亮/暗，54 色角色 + 4 阴影 + surface 覆盖）、`build/`（build-tokens / build-vendor / build-assets / check-contrast / lint-tokens / serve / verify-pages / axe-scan）、`dist/`（含 41 组件 WA 子集、自托管字体与 Lucide 图标精灵）、`css/cathi.css`（基础排版、8 文字角色、布局工具、WA 精修、`.cathi-table`、`.cathi-empty`、`.cathi-icon`）、`css/cathi-fonts.css`、`js/theme.js`、`playground/`（11 个预览与真实页面，含海报与游戏 UI 扩展样板）、`tests/visual-baseline/`（28 张基线）、`docs/COMPONENTS.md`、`AGENTS.md`、`README.md` 与本文件。`npm run build`、`npm run check`（500 项对比度断言 + lint）通过；`npm run verify` 通过 81 项 Edge/Chromium CDP 真实页面回归（主题切换、390px/320px 布局、表单/弹窗/表格/仪表盘/长表单/发布流程、海报扩展样板、游戏 UI 扩展样板、字体与图标资源、莱茵主题亮/暗、五主题组件人格签名、28 张截图视觉基线比对）；`npm run axe` 完成 110 次扫描且 serious/critical 为 0。
- **已完成**：图标 Lucide（ISC，65 枚合并为 `dist/cathi-icons.svg`）与字体 Nunito / Inter 拉丁子集自托管（OFL）；仪表盘、长表单与发布流程三个业务场景页面及回归；axe 扫描与视觉基线固化（`tests/visual-baseline/`）。
- **仍待办**：文档门禁与 CI 化正式发布流程。许可已拍板为 LiuFenCN NonCommercial Attribution License 1.0。

---

## 1. 三个体系各自装了什么

### 1.1 Apple Human Interface Guidelines（HIG）

- **是什么**：苹果各平台的人机界面指南，文档型标准；官方组件库是 SwiftUI / UIKit（仅苹果平台，Web 无官方实现）。
- **标准层内容**：设计原则（Clarity / Deference / Depth）、无障碍、外观与深浅色、品牌、颜色、图标（SF Symbols）、布局、材质（Materials）、动效、隐私、排版、写作；再按平台（iOS / iPadOS / macOS / tvOS / watchOS / visionOS）给组件与模式的用法。
- **组件层清单（HIG 组件库按类别，跨平台可用性不同）**：
  - **Bars**：导航栏、标签栏（Tab bar）、工具栏、搜索栏、状态栏、侧边栏、路径控件（macOS）。
  - **Views & Layout**：列表与表格、集合视图、框（Boxes）、标签、分栏视图、Tab 视图、Outline 视图、Lockups。
  - **Controls**：按钮、下拉按钮、弹出式按钮、分段控件（Segmented control）、滑块、步进器、开关（Toggles）、文本框、选择器（Pickers）、日期/时间选择器、页码控件、仪表（Gauges）。
  - **Menus & Actions**：菜单、上下文菜单、编辑菜单、Dock 菜单、菜单栏（macOS）、操作表（Action sheet）、提示框（Alerts）。
  - **Navigation & Search**：导航栏、标签栏、侧边栏、路径控件、Token 字段。
  - **Presentation**：Sheet、Popover、Panel、Window、Alert、Action sheet。
  - **Inputs**：屏幕键盘、指针/触控手势、数码表冠等。
  - **System experiences**：小组件、通知、实时活动、App 图标、Watch 表盘、Top Shelf 等（平台特性，不属于通用 Web 组件）。
- **主要许可约束**：指南可读可学；SF 字体、SF Symbols、系统控件外观属于 Apple 资产，不能直接搬到 Web/Windows。
- **作为主题怎么映射**：shape 圆润（连续圆角、分段控件胶囊）、elevation 用材质/半透明与克制阴影、density comfortable、typography 系统字体栈（近似，不搬 SF）、motion 克制的弹性曲线、surface 可含毛玻璃；白名单槽位可用分段控件风格、Sheet 式弹层、开关样式、窗口标题栏（`chrome: dots`）。
- **不采纳**：SwiftUI/UIKit 代码、SF 资产、平台专属控件（Watch 表盘、Top Shelf、Action button 等）。

### 1.2 Google Material Design 3（M3 / M3 Expressive）

- **是什么**：开源设计系统，官网结构为“基础（Foundations）+ 组件（Components）+ 样式/令牌”，官方实现有 Material Web、Jetpack Compose Material3、Flutter Material。Apache-2.0 可商用；名称/Logo 受商标保护。
- **标准层内容**：
  - 颜色：色调调色板（tonal palettes）+ 颜色角色（primary / on-primary / primary-container / surface / outline 等）+ 动态取色；
  - 排版：display / headline / title / body / label 五组 × 大中小 = 15 个文字角色；
  - 形状：XS–XL 形状刻度（约 4 / 8 / 12 / 16 / 28）；
  - 高度：0–5 级，同时有阴影高度与色调高度；
  - 交互状态层（hover / focus / pressed / dragged / disabled 的状态叠加）；
  - 动效：时长/缓动令牌与转场模式（M3 Expressive 进一步加形体与弹性动效）；
  - 布局：compact / medium / expanded / large / extra-large 五档窗口断点；
  - 另有密度、无障碍、图标（Material Symbols）、写作规范。
- **组件层清单（官网 `m3.material.io/components` 分类）**：
  - **Action（操作）**：Buttons、Button groups、Extended FAB、FAB、FAB menu、Icon buttons、Segmented buttons、Split buttons；
  - **Date & time**：Date pickers、Time pickers；
  - **Loading & progress**：Loading indicator、Progress indicators；
  - **Navigation（导航）**：Navigation bar、Navigation drawer、Navigation rail、Bottom sheets、Side sheets；
  - **Containment / Communication（容器与信息）**：App bars、Badges、Cards、Carousel、Dialogs、Divider、Lists、Menus、Snackbar、Tooltips；
  - **Selection（选择）**：Checkbox、Chips、Radio button、Sliders、Switch；
  - **Text input（文本输入）**：Text fields、Search、Toolbars。
  - 合计约 30+ 项。
- **作为主题怎么映射**：shape 采用 pill 按钮与大圆角卡片（`round` 或自定义 12/16/28）；elevation 用色调表面 + 中低阴影；density comfortable/airy；typography 圆润粗标题；motion 弹性/表现力曲线；color 允许容器色（primary-container 等）——在本标准里用 `action-primary-soft-bg`、`bg-muted`、`surface` 阶梯表达。
- **不采纳**：Material 组件代码、FAB/Carousel 这类强 Material 特征的组件进核心库（要就放模式层）；不用 Material 名称/Logo 命名主题。

### 1.3 Microsoft Fluent 2

- **是什么**：微软跨平台设计语言，官方组件库是 Fluent UI React v9（MIT）、Fluent UI Web Components v3、WinUI 3（Windows）。名称/品牌受商标保护。
- **标准层内容**：完整令牌体系（颜色色阶、字体排印、间距、圆角、阴影高度、描边、动效曲线）、主题（Web 亮/暗、Teams 主题、高对比主题）、焦点与键盘交互规范（Fluent 体系里的 Tabster 键盘导航）、密度、RTL、无障碍、内容与模式。
- **组件层清单（Fluent 2 官网 Web / React 版，约 50 个）**：
  - Accordion、Avatar（含 AvatarGroup）、Badge、Breadcrumb、Button（含 Compound / Menu / Split / Toggle Button）、Card、Carousel、Checkbox、Color Picker、Combobox、DataGrid、Dialog、Divider、Drawer、Dropdown、Field、Image、InfoLabel / InfoButton、Input、Label、Link、List、Menu、MessageBar、Nav、Overflow、Persona、Popover、ProgressBar、RadioGroup、Rating、SearchBox、Select、Skeleton、Slider、SpinButton、Spinner、SwatchPicker、Switch、Table、TabList、Tag / TagPicker / InteractionTag、TeachingPopover、Text、Textarea、Toast、Toolbar、Tooltip、Tree；新版另有 Calendar / DatePicker / TimePicker。
- **作为主题怎么映射**：shape crisp 小圆角（4–8）、elevation 低阴影+清晰描边、density compact、typography 系统 UI 字体栈、motion brisk、surface solid、focus 用清晰 2px 描边；槽位可用 Tabs 下划线指示、Checkbox 填充方块等。
- **不采纳**：Fluent UI React / Web Components 代码、WinUI 控件、DataGrid/Tree 这类重型组件首版不做。

---

## 2. 标准层横向对比（对照我们的 v1）

| 维度 | Apple HIG | Material 3 | Fluent 2 | 我们的标准 v1 现状 |
|------|-----------|------------|----------|--------------------|
| 设计原则 | Clarity / Deference / Depth | 表达力 + 可用性、个性化 | 自然、一致、可访问 | ✅ 已有 7 条（1.2 节） |
| 颜色 | 语义色 + 动态色 + 系统色 | 色调调色板 + 颜色角色对（primary / on-primary…） | 品牌色阶 + 中性阶 + 语义色 | ✅ 语义角色表 + 对比度门槛（2.3）；❌ 各主题调色板未建 |
| 排版 | Dynamic Type、SF 字阶 | 15 个文字角色（5 组 × 3 档） | 字号/行高/字重令牌阶梯 | ✅ 8 个文字角色（2.3）；❌ 各主题字体栈未定 |
| 间距与网格 | 栏距、安全区、布局边距 | 4/8dp 网格 + 窗口断点 | 4px 间距阶梯 + 布局 | ✅ 间距标尺与断点（2.3、4.2） |
| 布局 | 平台自适应（Size Class） | compact→extra-large 五档 | 响应式栅格 | ✅ 六档断点 + 三种 Shell + SplitPane（4.2） |
| 形状 | 连续圆角、胶囊 | XS–XL 五档形状刻度 | 小圆角刻度 | ✅ `radius-*` 语义角色 + shape 轴（2.3、3.1） |
| 高度/材质 | Materials（半透明/模糊） | 0–5 级（阴影 + 色调） | 阴影阶梯 + 描边 | ✅ `shadow-*` 角色 + elevation/surface 轴（2.3、3.1） |
| 动效 | 克制、物理感 | 令牌化时长曲线 + 转场模式 | 曲线/时长令牌 | ✅ 时长/曲线令牌 + 规范（2.3、4.7） |
| 图标 | SF Symbols | Material Symbols | Fluent System Icons | ⚠️ 尺寸与线宽已定（4.6）；❌ 图标集未选（建议 Lucide，ISC） |
| 交互状态 | 平台控件状态 | 状态层（hover/focus/pressed/dragged） | 焦点/键盘/状态齐全 | ✅ 八态标准（5.3） |
| 无障碍 | 顶级详尽 | 完整基线 | 完整 + 高对比主题 | ✅ WCAG 2.2 AA 基线（4.8） |
| 内容与文案 | 有专门写作指南 | 有内容设计 | 有 | ✅ 简要规则（4.4），够首版用 |
| 组件规范 | 每个组件一节（分平台） | 每个组件一节（解剖/状态/规格） | 每个组件一节 + 代码示例 | ⚠️ 模板 + Button / Dialog 两个示例；其余 23 项待写 |
| 主题与模式 | 亮/暗 + 平台外观 | 亮/暗 + 动态色 | 亮/暗 + 高对比 + 多品牌 | ✅ 主题模型（第 3 章，七轴）；❌ 主题包未建 |
| 多架构复用 | 仅 Apple | 官方多端实现，但各端独立 | React / Web Components / WinUI 各一套 | ✅ 令牌 JSON 生成 CSS/Rust 的方案（0、6.2） |

**结论**：标准层“写规则”的部分 v1 已覆盖约 90%；对标能补的是三件小事——**图标集选型**、**每个组件的详细规范（随组件一起写）**、**变更记录**。真正的大头在下一层。

---

## 3. 组件层横向对比（存在矩阵 → 我们的取舍）

图例：✓ 有（含明显变体）；△ 以其他形式存在（变体/组合/模式）；— 官方无或不属于通用组件；**我们的档位**：P0 首版必做（25 项内）／P1 后续／P2 模式层或暂缓／— 不做。

| 类别 | 组件 | HIG | M3 | Fluent v9 | 我们的档位 |
|------|------|-----|----|-----------|-----------|
| 操作 | Button（多强调级） | ✓ | ✓ | ✓ | **P0**（primary/secondary/ghost/danger/link） |
| 操作 | IconButton | ✓ | ✓ | ✓ | **P0** |
| 操作 | ToggleButton / SegmentedControl | ✓ | ✓（Segmented / Button group） | ✓（Toggle/Compound/Split） | P1（SegmentedControl） |
| 操作 | SplitButton | — | ✓ | ✓ | P1 |
| 操作 | FAB / Extended FAB | — | ✓ | — | —（M3 强特征，模式层可选） |
| 操作 | Link | ✓ | △（文本按钮） | ✓（Link） | **P0**（Button `link` 变体） |
| 表单 | Field（标签+控件+帮助+错误） | ✓ | ✓ | ✓ | **P0** |
| 表单 | Input | ✓ | ✓（Text fields） | ✓ | **P0** |
| 表单 | Textarea | ✓ | ✓（Text fields 多行） | ✓ | **P0** |
| 表单 | SearchBox | ✓（Search bar） | ✓（Search） | ✓ | **P0**（Input 的 search 变体） |
| 表单 | Checkbox（含半选） | ✓ | ✓ | ✓ | **P0** |
| 表单 | RadioGroup | ✓ | ✓ | ✓ | **P0** |
| 表单 | Switch | ✓（Toggles） | ✓ | ✓ | **P0** |
| 表单 | Select / Dropdown | ✓（Pop-up button） | ✓（Menus 暴露式下拉） | ✓（Dropdown / Select） | **P0** |
| 表单 | Slider | ✓ | ✓ | ✓ | P1 |
| 表单 | Combobox / Autocomplete | ✓（Combo box） | ✓ | ✓ | P1 |
| 表单 | DatePicker / TimePicker | ✓（Pickers） | ✓ | ✓（Calendar/DatePicker） | P1 |
| 表单 | SpinButton（数字步进） | ✓（Steppers） | — | ✓ | P1 |
| 展示 | Card | ✓（Boxes） | ✓ | ✓ | **P0** |
| 展示 | Badge | ✓（角标） | ✓ | ✓ | **P0** |
| 展示 | Tag / Chip | ✓（Token field） | ✓（Chips） | ✓（Tag / TagPicker） | **P0**（Tag；TagPicker P2） |
| 展示 | Avatar / Persona | △（系统组件） | — | ✓ | **P0**（Avatar） |
| 展示 | Divider | ✓ | ✓ | ✓ | **P0**（Separator） |
| 展示 | List / ListItem | ✓ | ✓ | ✓ | P1（ListItem） |
| 展示 | Table | ✓（Lists and tables） | △（列表/数据网格） | ✓（Table + DataGrid） | **P0**（Table；DataGrid P1） |
| 展示 | Tree | ✓（Outline view） | — | ✓ | 不做（首版） |
| 展示 | Carousel | ✓（Collection） | ✓ | ✓ | 不做 |
| 反馈 | Alert / MessageBar / Banner | ✓（Alerts） | —（Banner 旧版） | ✓（MessageBar） | **P0**（Alert） |
| 反馈 | Toast / Snackbar | —（系统提示） | ✓（Snackbar） | ✓（Toast） | **P0**（Toast） |
| 反馈 | Progress | ✓ | ✓（Progress / Loading indicator） | ✓（ProgressBar） | P1 |
| 反馈 | Skeleton | — | —（官方少） | ✓ | **P0** |
| 反馈 | Spinner | ✓（Activity indicator） | ✓（Loading indicator） | ✓ | **P0** |
| 反馈 | Tooltip | ✓ | ✓ | ✓ | **P0** |
| 浮层 | Dialog | ✓（Alerts / Sheets） | ✓ | ✓ | **P0** |
| 浮层 | Drawer / Sheet | ✓（Sheet / Panel） | ✓（Bottom / Side sheets） | ✓（Drawer） | **P0** |
| 浮层 | Popover | ✓ | ✓（与菜单共用） | ✓ | **P0** |
| 浮层 | DropdownMenu / Menu | ✓（Menus） | ✓（Menus） | ✓ | **P0** |
| 浮层 | ContextMenu | ✓ | — | ✓（Menu 右键） | P1 |
| 导航 | Tabs | ✓（Tab bars / Tab view） | ✓（Tabs） | ✓（TabList） | **P0** |
| 导航 | Accordion | ✓（Disclosure） | — | ✓ | P1 |
| 导航 | Breadcrumb | ✓（Path control） | — | ✓ | P1 |
| 导航 | Pagination | ✓（Page control） | — | —（由 Table 生态补） | **P0** |
| 导航 | Sidebar / Nav | ✓ | ✓（Navigation rail/drawer） | ✓（Nav） | P1 |
| 导航 | App bar / Toolbar | ✓（Toolbar） | ✓（App bars / Toolbars） | ✓（Toolbar） | P1 |
| 桌面 | Window chrome（标题栏） | ✓（macOS） | — | ✓（WinUI） | P2（模式层） |
| 数据 | EmptyState | — | — | — | **P0**（三家都不提供，但真实页面必需） |
| 命令 | CommandPalette | — | — | △ | P1 |

**怎么读这张表：**

- 三家都有 ✓ 的项（Button、Field、Input、Checkbox、Radio、Switch、Select、Card、Badge、Divider、Table、Alert/Toast、Dialog、Menu、Tabs、Tooltip…）就是**行业共识的刚需**，全部进入 P0，一家都绕不开。
- 只有某一家有的强特征（FAB、Carousel、DataGrid、Tree、ColorPicker、SwatchPicker、Rating）不进核心：要么放 P1，要么做成模式/领域组件，避免默认主题被某一家绑架。
- 三家都没有但我们真实页面需要的（EmptyState、Skeleton 在 Apple/M3 官网未单列、Pagination 在 M3/Fluent 列表里不单列），照做。

---

## 4. 第一次建设要做哪些项（工作分解）

### 4.1 标准层（4 项，小）

| # | 项 | 状态 | 说明 |
|---|----|------|------|
| S1 | 《标准》正文 v1 | ✅ 已完成 | `docs/DESIGN-STANDARD-v1.md`（含七轴主题模型、八态、DoD） |
| S2 | 图标集选型与图标规范落地 | ✅ 已完成 | **Lucide**（ISC，线性、主题中立，不搬 SF Symbols / Material Symbols / Fluent Icons）；65 枚 SVG 合并为 `dist/cathi-icons.svg` 精灵，`.cathi-icon` 尺寸 xs/sm/md/lg（16/20/24），规范见《标准》4.6 |
| S3 | 变更记录 + 版本号约定 | ⬜ 待补 | 标准文档末尾加“变更记录”，minor 版本记录新增的令牌/轴/规范条目 |
| S4 | 许可统一 | ✅ 已拍板 | 全仓统一为 LiuFenCN NonCommercial Attribution License 1.0：`LICENSE` / `LICENSE.zh-CN.md` / `COMMERCIAL.md` / `LICENSE-CHANGE.md`、`NOTICE` 记录版权与第三方声明，`package.json` 同步；Web Awesome 与 `dist/vendor/` 第三方依赖保留原许可声明 |

### 4.2 令牌与主题层（Phase 1，6 项）

| # | 项 | 产出 | 验收 |
|---|----|------|------|
| T1 | 令牌 Schema + 原始值表 | `tokens/schema.json`、`tokens/primitives.json` | 校验脚本可拦住缺角色/非法轴 |
| T2 | 主题包 × 5（各含亮/暗） | `themes/{cozy,aqua,lumen,crisp,rhine}/{theme.json,tokens.json,preview.png}` | 每套 2 模式，全部语义角色齐全 |
| T3 | 构建脚本 | `build/build-tokens.mjs` → `dist/cathi-tokens.css`、`dist/themes/*.css`、`dist/tokens.json` | 改 JSON 重跑即生效；无手写第二份 |
| T4 | 对比度校验脚本 | `build/check-contrast.mjs` | 2.3 节全部 ≥ 项通过；不过不让构建 |
| T5 | 主题运行时 | `js/theme.js` → `dist/cathi.js`：`CathiTheme.set/get/list`、system 监听、localStorage、按需加载主题 CSS、防闪烁 | 切换只改根属性，无刷新、无 FOUC |
| T6 | 主题预览页 | `playground/themes.html` | 5 主题 × 亮/暗 一屏切换，展示同一组组件 |

**五套主题与它们的参考来源：**

| 主题 id | 定位（对外名称） | 参考来源 | shape | elevation | density | typography | motion | surface |
|---------|------------------|----------|-------|-----------|---------|------------|--------|---------|
| `cozy` | **默认标准** · 奶油手账 | 延续 v3 治愈系资产 | soft 12/16/20 | tactile | comfortable | round（Nunito） | playful | paper |
| `aqua` | 清透 · 苹果气质 | Apple HIG（只借气质） | soft 偏大 / 连续圆角感 | soft + 轻材质 | comfortable | neutral（系统字体栈） | 克制弹簧 | 可选 glass |
| `lumen` | 明快 · Material 气质 | Material 3 | 大圆角 / pill | tonal + 中阴影 | comfortable | strong | expressive | solid |
| `crisp` | 利落 · Fluent 气质 | Fluent 2 | crisp 4–8 | 低阴影 + 描边 | compact | neutral | brisk | solid |
| `rhine` | 莱茵 · 工业档案气质 | 公开社区项目的莱茵生命工业档案风格（只借气质，不搬素材） | editorial 4/6/8/2 | flat + 硬边轻阴影 | compact | technical（Bahnschrift / Inter） | brisk 无回弹 | archive-grid 档案网格 |

> 全部不以 Apple / Google / Microsoft 或其产品命名；`rhine` 为气质词且不暗示官方背书，`theme.json` 的 `description` 里注明“参考方向”。五套都是“完整设计语言”，不是简单换色；`rhine` 不含任何《明日方舟》/《终末地》/Hypergryph 的图像、角色、音频或第三方代码素材。

### 4.3 核心组件层（原自研计划 → 已被 B′ 取代）

> **状态说明（2026-12-29）**：本节 B1–B6 与 26 行自研清单为 B′ 拍板前的原计划，保留作对照与验收口径参考，**不再按此自研**。实际落地：
> - 共享行为引擎 B1–B5（定位、浮层、焦点管理、键盘集合、Toast 队列）→ 由 Web Awesome Core 组件内置；
> - 原 P0 组件 → 用 WA 对应组件：Button/IconButton→`wa-button`、Field/Input→`wa-input`（label/hint/校验内置）、Textarea→`wa-textarea`、Checkbox→`wa-checkbox`、RadioGroup→`wa-radio-group`、Switch→`wa-switch`、Select→`wa-select`、Card→`wa-card`、Badge/Tag→`wa-badge`/`wa-tag`、Avatar→`wa-avatar`（按需导入）、Separator→`wa-divider`（按需导入）、Alert→`wa-callout`、Toast→`wa-toast`、Tooltip→`wa-tooltip`、Skeleton/Spinner→`wa-skeleton`/`wa-spinner`、Dialog→`wa-dialog`、Drawer→`wa-drawer`、DropdownMenu→`wa-dropdown`、Popover→`wa-popover`、Tabs→`wa-tab-group`、Pagination→`wa-pagination`；
> - **Phase 2 已导入并验证 41 个**：Phase 1 的 18 个（button、card、input、select、option、textarea、switch、checkbox、badge、tag、callout、tab-group、tab、tab-panel、progress-bar、dropdown、dropdown-item、dialog）+ Phase 2 扩展的 23 个（button-group、checkbox-group、radio、radio-group、slider、number-input、time-input、tag-input、avatar、details、divider、skeleton、spinner、toast、toast-item、tooltip、breadcrumb、breadcrumb-item、pagination、popover、drawer、accordion、accordion-item），用法见 `docs/COMPONENTS.md`；
> - **仍需我们补的**：Table（WA 无独立 Table → `.cathi-table` 系列公版样式，Phase 2 已加粘性表头/选择列/排序与 `table.html` 参考实现）、EmptyState（`.cathi-empty*` 已公版化）、DatePicker、FileUpload、CommandPalette（WA 只有 `time-input`/`format-date` 等日期辅助组件）；
> - 完整用法与属性映射见 `docs/COMPONENTS.md`，不在此重复。

**以下为原自研计划（存档，不再执行）**

**共享行为引擎（原计划）**

| # | 模块 | 服务于 | 工作量 |
|---|------|--------|--------|
| B1 | 定位引擎（锚点定位、翻转、避让、滚动跟随） | Popover、Tooltip、DropdownMenu、Select | L |
| B2 | 浮层管理（遮罩、滚动锁、Esc、点外关闭、z-index 栈） | Dialog、Drawer、Popover、Menu | M |
| B3 | 焦点管理（focus trap、初始焦点、关闭后归还） | Dialog、Drawer、Menu、Select | M |
| B4 | 键盘集合导航（roving tabindex、方向键、Home/End、type-ahead） | Tabs、RadioGroup、Menu、Select | M |
| B5 | Toast 队列 + 屏幕阅读器播报 | Toast | S |
| B6 | 主题运行时（即 T5） | 全局 | S |

**25 项 P0 组件（按依赖顺序；工作量：S ≤ 半天，M ≈ 1 天，L ≈ 2 天量级）**

| 序 | 组件 | 参考对照 | 我们的关键差异/要求 | 量 |
|----|------|----------|----------------------|----|
| 1 | Button | 三家皆有 | 5 变体 × 4 尺寸 × 八态；loading 锁宽；link 变体兼作 Link | M |
| 2 | IconButton | 三家皆有 | 强制 `aria-label` + Tooltip | S |
| 3 | Field | 三家皆有 | 统一 label/帮助/错误关联，所有表单控件都套它 | S |
| 4 | Input | 三家皆有 | 文本/搜索/密码/清除/前后缀；readonly | M |
| 5 | Textarea | 三家皆有 | 自动增高限高；同 Input 状态集 | S |
| 6 | Checkbox | 三家皆有 | 未选/已选/半选三态 | M |
| 7 | RadioGroup | 三家皆有 | roving tabindex + 方向键 | M |
| 8 | Switch | 三家皆有 | `role="switch"`；立即生效语义 | S |
| 9 | Select | 三家皆有 | 自定义 listbox、type-ahead、移动端 Sheet 承载 | L |
| 10 | Card | 三家皆有 | header/body/footer 插槽；可点击卡不嵌套交互元素 | S |
| 11 | Badge | 三家皆有 | 数字/状态点 | S |
| 12 | Tag | M3 Chips / Fluent Tag | 可关闭、可选 | S |
| 13 | Avatar | Fluent Persona / HIG | 图片/首字母/图标回退 + 状态点 | S |
| 14 | Separator | 三家皆有 | 水平/垂直，装饰性 `role="none"` | S |
| 15 | Alert | Fluent MessageBar / HIG | 四类状态 + 操作插槽 + 可关闭 | S |
| 16 | Toast | M3 Snackbar / Fluent Toast | 队列最多 3 条、不抢焦点、`aria-live` | M |
| 17 | Tooltip | 三家皆有 | 延时、仅悬停/聚焦、不可交互 | M |
| 18 | Skeleton / Spinner | 三家皆有 | Skeleton 匹配版式；Spinner 三尺寸 | S |
| 19 | Dialog | 三家皆有 | 焦点陷阱、破坏性用 `alertdialog`、窄屏转 Sheet | L |
| 20 | Drawer / Sheet | M3 Sheets / Fluent Drawer | 四边可选；与 Dialog 共用浮层/焦点引擎 | M |
| 21 | DropdownMenu | 三家皆有 | 键盘导航、分组、勾选/单选菜单项、危险项 | L |
| 22 | Popover | 三家皆有 | 非模态、点外关闭；与定位引擎共用 | M |
| 23 | Tabs | 三家皆有 | 自动激活 + 方向键 + 槽位 `indicator` | M |
| 24 | Table | HIG / M3 / Fluent | 排序表头、选中行、空/加载态、粘性表头、横滚容器 | L |
| 25 | Pagination | HIG / Fluent | 上一页/下一页/页码，`aria-current="page"` | S |
| 26 | EmptyState | 三家无，自加 | 标题 + 说明 + 一个主操作（可无） | S |

> 计数口径：《标准》5.2 中 Badge/Tag 与 Skeleton/Spinner 各计 1 项，故总数为 25 项；本表为拆分展示列了 26 行。

### 4.4 文档、示例与质量门禁（现状对照）

| # | 项 | 产出 | 状态（2026-12-29） |
|---|----|------|--------------------|
| D1 | 组件手册 | `docs/COMPONENTS.md`：WA 组件导入方式、变体/外观/尺寸映射、表单与校验、导航浮层、WA 缺失项、`app-*` 约定与踩坑（裸 `<button>` 被 WA native 层固定高度/nowrap、`wa-textarea` 用 `value` 属性等） | ✅ 已完成（针对 WA，不是按旧 P0 类名手册） |
| D2 | 组件陈列 / 主题预览 | `playground/index.html`：Hero、统计卡、表单卡、按钮矩阵、Callout/Badge/Tag、`.cathi-table`、Dropdown、Dialog、Tab 通知偏好、五主题切换卡片与亮/暗/跟随系统 chip | ✅ 主题预览页已完成；另有 `playground/components.html`（24 个扩展组件验收）、`playground/dashboard.html`、`playground/form-long.html` |
| D3 | 真实页面 | 设置页、登录页、列表/表格页、弹窗流程、仪表盘、长表单、发布流程 | ✅ 已完成 11 页：`index.html`、`components.html`、`dashboard.html`、`form-long.html`、`settings.html`、`login.html`、`table.html`、`dialog-flow.html`、`release.html`、`poster.html`、`game.html` |
| D4 | 令牌 lint | `build/lint-tokens.mjs`：检查 `css/*.css` 与 `dist/themes/*.css` 的写死颜色/裸 px/`!important`/主题名覆盖/未登记令牌；`dist/themes` 只许输出变量 | ✅ 已完成并接入 `npm run check` |
| D5 | 无障碍与键盘脚本 | axe（CDP）遍历真实页面；Dialog/Menu/Select/Tabs 键盘脚本 | ✅ `npm run axe`（`build/axe-scan.mjs`）覆盖 11 页 × 5 主题 × 亮/暗共 110 次，serious/critical 为 0；CDP 回归覆盖 Dialog/Drawer 焦点恢复、Esc 关闭、表单校验；更完整的键盘 e2e 脚本仍待补 |
| D6 | 视觉基线 | 组件 × 状态 × 主题 × 模式截图 | ✅ `npm run verify` 输出 28 张页面/主题/移动端截图并与 `tests/visual-baseline/` 像素比对；`npm run verify:update-baseline` 更新基线 |

### 4.5 首版不做（P1/后续，明确边界）

- **组件**：Slider、Combobox、DatePicker/TimePicker、SpinButton、Accordion、Breadcrumb、Sidebar/Nav、Toolbar、Progress、SegmentedControl、SplitButton、List/ListItem、DataGrid、Tree、Carousel、Rating、ColorPicker、CommandPalette、ContextMenu。
- **模式层**：SplitPane、Settings 模式、WindowChrome、Formisle 领域组件。
- **适配层**：React 封装、GPUI/cpui 生成器与移植。
- **理由**：先把 25 项 P0 × 5 主题 × 亮/暗 跑通，证明“换主题像换了一个 UI”，再扩面。

---

## 5. 首版执行顺序（原建议，已被 B′ 取代）

> **2026-12-29 更新**：实际执行顺序已按 B′ 改为：Phase 1（令牌、主题、构建/对比度/lint、主题运行时、`css/cathi.css`、WA 18 组件子集、`playground/`、`docs/COMPONENTS.md`、文档更新）→ Phase 2（真实页面与更多 WA 组件验收、缺失组件补充、自动化测试）。最新路线图以 `docs/DESIGN-STANDARD-v1.md` 第 7 章为准；以下为原建议存档。

1. **Phase 1**：S2/S4 拍板 → T1–T6（令牌、主题 × 亮暗、构建/对比度脚本、主题运行时、主题预览页）。  
   完成标志：主题预览页里同一组组件在 cozy / aqua / lumen / crisp / rhine × 亮/暗 间即时切换，对比度全过。
2. **Phase 2A 行为引擎**：B1–B5（定位、浮层、焦点、键盘集合、toast 队列）。
3. **Phase 2B 静态与表单组件**：1–18（Button → Skeleton/Spinner），边做边写 D1。
4. **Phase 2C 浮层与数据组件**：19–26（Dialog → EmptyState）。
5. **Phase 2D 验收**：D2–D6，真实页面 × 5 主题出图；通过后把 `AGENTS.md` 的“当前状态”改为“已可用”，把 v3 移入 `ARCHIVE-v3/`。

---

## 6. 需要你拍板（更新：2026-12-29）

| # | 事项 | 状态 / 默认方案 |
|---|------|-----------------|
| 1 | 主题阵容与命名 | ✅ 已定：默认 `cozy`（奶油手账）；参考主题 `aqua`（HIG 气质）、`lumen`（Material 3 气质）、`crisp`（Fluent 2 气质）、`rhine`（莱茵工业档案气质）；均亮/暗两态；已全部落地 |
| 2 | 组件底座 | ✅ 已定（B′）：**Web Awesome Core**（`@awesome.me/webawesome`，MIT）+ `--cathi-*` 主题层，跨框架共享 `<wa-*>` |
| 3 | 许可 | ✅ **已拍板为 LiuFenCN NonCommercial Attribution License 1.0**：`LICENSE` / `LICENSE.zh-CN.md` / `COMMERCIAL.md` / `LICENSE-CHANGE.md`、`NOTICE`、`package.json` 已统一；Web Awesome（MIT）与 `dist/vendor/` 内第三方依赖保留原许可声明 |
| 4 | 图标集 | ✅ 已定为 **Lucide**（ISC），65 枚 SVG 合并为 `dist/cathi-icons.svg` 精灵，`.cathi-icon` 尺寸 16/20/24；不引入三家受限制的图标资产，也不用收费字体/图标 |

后续按 `docs/DESIGN-STANDARD-v1.md` 第 7 章路线图推进：Phase 2 真实页面与组件扩展 → Phase 3 真实产品试点 → Phase 4 非 Web 架构。

---

## 参考链接

- Apple HIG 全部组件：https://developer.apple.com/design/human-interface-guidelines/components/all-components
- Apple HIG 总入口：https://developer.apple.com/design/human-interface-guidelines/
- Material 3 组件：https://m3.material.io/components/
- Material 3 总入口：https://m3.material.io/
- Fluent 2 Web / React 组件：https://fluent2.microsoft.design/components/web/react/
- Fluent 2 总入口：https://fluent2.microsoft.design/
- Fluent UI React v9 组件文档：https://react.fluentui.dev/
- Fluent UI React v9 npm 包（MIT，依赖即分包清单）：https://www.npmjs.com/package/@fluentui/react-components