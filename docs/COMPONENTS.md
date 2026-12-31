# 组件手册 v1（v4 · Phase 2/3）

> 适用：Cat Island UI v4 · Web Awesome Core 3.x + Cat Island 主题层。
> 阅读顺序：先读 [`AGENTS.md`](../AGENTS.md) → [`docs/DESIGN-STANDARD-v1.md`](./DESIGN-STANDARD-v1.md) → 本文件。
> 本文件只记录**已经验证过**的用法；WA 的完整 API 以包内 `node_modules/@awesome.me/webawesome/dist/llms.txt` 与 `custom-elements.json` 为准。

## 1. 组件从哪来、怎么加载

- 全部交互组件来自 **`@awesome.me/webawesome`**（MIT，Web Components，标签 `<wa-*>`），不自研基础组件。
- 有打包工具：按需导入组件 JS，例如
  `import '@awesome.me/webawesome/dist/components/button/button.js';`
  并引入官方样式 `@awesome.me/webawesome/dist/styles/webawesome.css`，再引入 `dist/cathi-tokens.css`、`dist/themes/<id>.css`、`dist/cathi-fonts.css`、`dist/cathi.css`。
- 零构建纯 HTML：用 `dist/vendor/webawesome.js` + `dist/vendor/webawesome.css`（当前打包了 41 个组件：button、button-group、card、input、select、option、textarea、switch、checkbox、checkbox-group、radio、radio-group、badge、tag、tag-input、callout、tab-group、tab、tab-panel、progress-bar、spinner、skeleton、slider、number-input、time-input、avatar、details、divider、breadcrumb、breadcrumb-item、pagination、tooltip、popover、dropdown、dropdown-item、dialog、drawer、accordion、accordion-item、toast、toast-item）。需要其它组件时把组件名加进 `build/build-vendor.mjs` 的 `COMPONENTS` 后 `npm run vendor`，或使用官方 `dist-cdn/webawesome.loader.js` / 打包工具。
- 样式加载顺序固定：**WA 官方样式 → `cathi-tokens.css` → 当前主题 CSS（`themes/<id>.css`）→ `cathi-fonts.css` → `cathi.css`**。主题 CSS 由 `CathiTheme` 在切换时按需注入。字体文件相对 `cathi-fonts.css` 位于 `./fonts/`，图标精灵 `cathi-icons.svg` 与 `cathi.css` 同级，部署 `dist/` 时整套拷贝。

## 2. 令牌桥接（我们的主题如何落到 WA 组件）

主题 CSS 会把 `--cathi-*` 映射成 WA 变量，组件本体不需要改：

| WA 变量组 | 来自 `--cathi-*` |
|-----------|------------------|
| `--wa-color-surface-{default,raised,lowered,border}` | `bg-canvas`、`bg-surface`、`bg-sunken`、`border-default` |
| `--wa-color-text-{normal,quiet,link}` | `text-primary`、`text-secondary`、`text-link` |
| `--wa-color-focus` | `focus-ring` |
| `--wa-color-<variant>-fill-{loud,normal,quiet}` / `on-*` / `border-*` | `brand` → `action-primary-*`；`neutral` → `bg-inverse`/`bg-muted`/`action-neutral-*`；`danger` → `action-danger-*` / `border-invalid`；`success|warning|info` → `status-*-*`（`info` 仅用于我们自己的样式，WA 无 info 变体） |
| `--wa-form-control-*` | `bg-surface`、`border-control`、`radius-control`、`control-h-md`、`control-px-md`、文字角色 `label/body/caption` |
| `--wa-border-radius-{s,m,l}` / `--wa-panel-border-radius` | `radius-badge` / `radius-control` / `radius-container`（面板默认容器，浮层在 `cathi.css` 改为 `radius-overlay`） |
| `--wa-shadow-{s,m,l}` | `shadow-raised` / `shadow-overlay` / `shadow-modal` |
| `--wa-focus-ring-width/offset` | `--cathi-focus-width` / `--cathi-focus-offset`（2px / 2px） |
| `--wa-transition-{fast,normal,slow,easing}` | `duration-fast/normal/slow`、`ease-standard` |
| `--wa-font-family-*`、`--wa-font-weight-*` | `font-sans/display/mono/meta`、文字角色字重 |
| `--wa-button-transform-hover/active` | `--cathi-signature-button-hover` / `--cathi-signature-button-active`（按钮按压缩放/位移） |
| `--wa-color-surface-default` | 取 `bg-surface`（此前误取 `bg-canvas`，导致卡片与页面底色不分层），面板签名再由 `--cathi-signature-panel-fill` 覆盖 |

限制：
- 不要直接修改 WA 组件内部样式；需要按主题变化时只改主题 `tokens.json` 里对应角色的值。
- 我们的 `css/cathi.css` 只做变量级精修与已登记的 `::part()`。**已登记的 `css/cathi.css` 公版 `::part()` 规则**（新增前须在本文件登记并跑 `npm run check`）：
  - `wa-button::part(base)`：触屏最小高度；非 `appearance="plain"` 按钮叠加 `--cathi-signature-button-mark`（纹理）与 `--cathi-signature-button-shadow`（内描边/硬投影），并在 `:hover` / `:active` 分别应用 `--cathi-signature-button-shadow-hover` / `--cathi-signature-button-shadow-active`（供硬投影主题做抬起/压回反馈；配合 `--wa-button-transform-hover/active`）。
  - `wa-input::part(base)`、`wa-textarea::part(base)`、`wa-select::part(combobox)`：叠加 `--cathi-signature-field-accent`（左侧强调条内阴影）；`wa-input`/`wa-select`/`wa-textarea`/`wa-number-input`/`wa-time-input` 的 `--wa-form-control-border-width` 走 `--cathi-signature-field-border-width`。
  - `wa-input::part(label)`、`wa-textarea::part(label)`、`wa-select::part(label)`：元信息字体 `--cathi-font-meta` + caption 大小写/字距。
- **组件人格签名（`base.signature`，主题级可选令牌）如何落到组件**（均由 `cathi.css` 统一消费，不按主题名写覆盖）：
  - `wa-card[appearance="outlined"]`（WA 默认反射为 `outlined`）与 `.cathi-table-wrap`：`background: var(--cathi-signature-panel-mark), var(--cathi-signature-panel-fill)` + `clip-path: var(--cathi-signature-panel-clip)` + `filter: var(--cathi-signature-panel-shadow)`；边框宽度取 `--cathi-signature-panel-border-width`；`@supports (backdrop-filter)` 时叠 `blur(var(--cathi-surface-blur))`（非玻璃主题 blur 为 0px）。`appearance="plain"` 的卡片保持透明，不受面板签名影响。
  - `wa-badge` / `wa-tag`：字体 `--cathi-font-meta`，大小写/字距走 `--cathi-signature-badge-*`。
  - `.cathi-caption`、`.cathi-table th`、表单标签：字族 `--cathi-font-meta`；表头/标签同时取 caption 的大小写/字距。
  - `.cathi-heading` / `.cathi-display`：左信号条 `border-inline-start: var(--cathi-signature-heading-rule) solid var(--cathi-signature-heading-color)` + `padding-inline-start: var(--cathi-signature-heading-pad)`。
- 业务页面不要隐藏控件的可见 label 来换取排版：需要左右两栏说明时，让左侧标题与控件可见 `label` 各自成句（参考 `playground/settings.html` 的“邮件摘要 / 摘要频率”），避免 `label-title-only` 与读屏名称缺失。

## 3. 变体与尺寸约定

WA 变体：`variant="brand" | "neutral" | "success" | "warning" | "danger"`（默认 `neutral`）。
WA 外观：`appearance="accent"`（默认实心）`| "filled"`（柔色填充）`| "filled-outlined"` `| "outlined"` `| "plain"`（幽灵）。

- `brand`：主操作，使用 `action-primary-*`（实心 / 柔色 / 描边 / 幽灵）。
- `neutral`：次要操作，实心为 `bg-inverse` + `text-inverse`，柔色/幽灵为 `bg-muted` + `text-primary`，描边为 `action-neutral-border`。
- `danger`：破坏性操作，实心 `action-danger-bg/fg`，柔色/幽灵 `action-danger-soft-*`。
- `success / warning`：状态操作，实心 `status-*-fg` + 自动对比色文字，柔色/幽灵 `status-*-soft-bg/fg`。
- 按钮尺寸：WA 写 `size="xs" | "s" | "m" | "l"`（默认 `m`），在 `cathi.css` 中映射为我们的 `xs / sm / md / lg` 高度与水平内边距；`size="sm"`/`"md"`/`"lg"` 作为别名也可用。图标建议尺寸 `16 / 16 / 20 / 24`（`--cathi-control-icon-*`）。
- 表单控件（`wa-input`/`wa-select`/`wa-textarea` 等）当前默认高度取 `--cathi-control-h-md`（40px；`crisp` 紧凑主题为 36px）。Phase 1 未为每个表单控件写 `size` 的逐档高度映射，默认档即标准档。

## 4. 已接入并验证的组件速查

### 4.1 按钮 `<wa-button>`

```html
<wa-button variant="brand">保存更改</wa-button>
<wa-button variant="brand" appearance="outlined">描边</wa-button>
<wa-button variant="brand" appearance="plain">幽灵</wa-button>
<wa-button variant="danger" appearance="outlined">删除账号</wa-button>
<wa-button size="s">小号</wa-button>
<wa-button loading>保存中</wa-button>
<wa-button disabled>已禁用</wa-button>
```

- 主文字放在默认插槽；`slot="start"` / `slot="end"` 放图标（建议内联 SVG）。
- 状态：`disabled`、`loading` 为 WA 原生属性；hover / focus-visible / active 由 WA 内置 + 令牌接管。
- **不要用裸 `<button>` 画按钮**：WA 的 `native.css` 会给所有原生 `<button>` 固定 `height: var(--wa-form-control-height)` 与 `white-space: nowrap`。如果确实要用原生按钮做自定义卡片/选项，必须像 `playground/preview.css` 的 `.pg-theme-card` 那样显式重置 `height: auto; min-height: 0; white-space: normal; justify-content: flex-start;`。

### 4.2 表单

```html
<wa-input label="昵称" value="林晚" hint="显示在主页与评论区" with-clear></wa-input>
<wa-input label="邮箱" type="email" value="lin@example.com" hint="用于接收通知"></wa-input>
<wa-input label="密码" type="password" password-toggle></wa-input>

<wa-select label="界面语言" value="zh-CN" hint="保存后立即生效">
  <wa-option value="zh-CN">简体中文</wa-option>
  <wa-option value="en">English</wa-option>
</wa-select>

<wa-textarea label="个人简介" rows="3" value="喜欢把界面做得安静一点。"></wa-textarea>

<wa-switch checked>自动同步主题</wa-switch>
<wa-checkbox checked>接收产品更新邮件</wa-checkbox>
```

要点：
- 标签与提示优先用 `label` / `hint` 属性（或对应插槽），保证可见标签与可访问名称；必填加 `required`。`with-clear` 显示清空按钮（input / select），`password-toggle` 显示密码可见切换；WA 没有 `clearable` 属性。
- **`wa-textarea` 的初始内容用 `value` 属性**（不要写标签内文字）；`wa-select` 的子项必须是 `<wa-option value="...">`。
- 校验：使用原生约束（`required`、`type="email"`、`minlength` 等）或 `el.setCustomValidity('错误文案')` 后调用 `el.reportValidity()`；清除用 `el.setCustomValidity('')`。WA 会进入 invalid / user-invalid 状态，错误色来自危险/无效令牌。错误文案要同时可被读屏关联（WA 的 `hint`/校验消息会挂在控件上；必要时补 `aria-describedby`）。
- 状态：`disabled`、`readonly`、`required`、`checked`（switch/checkbox）均用原生属性。

### 4.3 展示

```html
<wa-card>
  <div slot="header">卡片标题</div>
  <p class="cathi-body">卡片正文</p>
  <div slot="footer"><wa-button appearance="plain">操作</wa-button></div>
</wa-card>

<wa-badge variant="brand">新</wa-badge>
<wa-badge variant="success">已通过</wa-badge>
<wa-tag>设计系统</wa-tag>

<wa-callout variant="success">保存成功。新主题已经应用到当前页面。</wa-callout>
<wa-callout variant="warning">该主题仍在打磨中。</wa-callout>
<wa-callout variant="danger">令牌校验失败：缺少必需的颜色角色。</wa-callout>
<wa-callout variant="brand">提示：主题只通过根属性与令牌切换。</wa-callout>

<wa-progress-bar value="72"></wa-progress-bar>
```

- `wa-card`：槽位 `header` / 默认 / `footer` / `media`；内边距由 `--cathi-density-pad-card` 驱动，圆角 `radius-container`。默认 `appearance="outlined"` 的面板底色/纹理/切角/边框宽度/投影来自主题 `base.signature`（`panel-fill` / `panel-mark` / `panel-clip` / `panel-border-width` / `panel-shadow`）；`appearance="plain"` 保持透明无面板签名。
- `wa-badge` / `wa-tag`：`brand / neutral / success / warning / danger`。字族取 `--cathi-font-meta`，大小写/字距由 `--cathi-signature-badge-*` 驱动；我们令牌里的 `status-info-*` 留给自建 `app-*` 信息条使用，WA 无 `info` 变体。
- `wa-progress-bar` 用 `value`（0–100）。

### 4.4 导航与浮层

```html
<wa-tab-group>
  <wa-tab slot="nav" panel="all">全部</wa-tab>
  <wa-tab slot="nav" panel="mentions">提及我的</wa-tab>
  <wa-tab-panel name="all">…</wa-tab-panel>
  <wa-tab-panel name="mentions">…</wa-tab-panel>
</wa-tab-group>

<wa-dropdown>
  <wa-button slot="trigger" appearance="outlined" size="s">筛选</wa-button>
  <wa-dropdown-item>全部成员</wa-dropdown-item>
  <wa-dropdown-item>管理员</wa-dropdown-item>
</wa-dropdown>

<wa-dialog id="inviteDialog" label="邀请成员" light-dismiss>
  <p class="cathi-body">弹窗正文</p>
  <div slot="footer" class="cathi-cluster">
    <wa-button variant="brand">发送邀请</wa-button>
    <wa-button appearance="plain">取消</wa-button>
  </div>
</wa-dialog>
<script>
  document.getElementById('inviteDialog').open = true; // 打开；关闭设为 false
</script>
```

- `wa-dialog`：用 `open` 属性/属性切换显隐；`label` 必填（可访问名称）；`light-dismiss` 允许点遮罩关闭；事件 `wa-show` / `wa-after-show` / `wa-hide` / `wa-after-hide`；`slot="footer"` 放操作按钮。关闭后 WA 会把焦点还给触发元素（保持这个默认行为）。
- `wa-dropdown` 的触发器放 `slot="trigger"`；菜单项用 `<wa-dropdown-item>`。**监听 `wa-select` 事件**（`e.detail.item` 是被选项，事件冒泡且穿透 Shadow DOM），不要用 `click` 委托猜项——键盘选择与程序化 click 都应走同一路径。
- `wa-drawer`：与 `wa-dialog` 同一套 `open` / `label` / `light-dismiss` / `slot="footer"` / 事件 / 焦点恢复；`placement="start|end|top|bottom"`。
- `wa-tooltip` / `wa-popover`：默认插槽是提示文本/浮层内容，用 `for="triggerId"` 绑定触发元素；`wa-tooltip` 只放短文本，需要按钮/表单时用 `wa-popover`。
- 其它已随包提供、可按需导入的 WA 组件（尚未逐一在预览页验收；以 `node_modules/@awesome.me/webawesome/dist/components/` 目录为准）：`carousel`（+`carousel-item`）、`color-picker`、`copy-button`、`format-bytes`、`format-date`、`format-number`、`lightbox`（+`lightbox-item`）、`markdown`、`number-ticker`、`otp-input`、`page`、`progress-ring`、`qr-code`、`rating`、`relative-time`、`scroller`、`split-panel`、`stepper`（+`step`）、`timeline`（+`timeline-item`）、`tree`（+`tree-item`）、`zoomable-frame`；另有若干工具类组件（`animation`、`animated-image`、`ambiance`、`comparison`、`counter`、`include`、`popup`、`code-highlighter` 等，按需查 `dist/llms.txt`）。导入路径：`@awesome.me/webawesome/dist/components/<tag>/<tag>.js`，接入前先在目标页面实测主题与无障碍。

### 4.5 Phase 2 扩展验证的组件（`playground/components.html`）

| 组件 | 标签 | 已验证关键 API |
|------|------|----------------|
| 复选组 / 单选组 | `<wa-checkbox-group>` / `<wa-radio-group>` + `<wa-radio>` | `label` / `hint` / `orientation` / `required`；单选组用 `value` 双向取值 |
| 数字输入 | `<wa-number-input>` | `value` / `min` / `max` / `step` / `label` / `hint` / `without-steppers`；`value` 为 number |
| 时间输入 | `<wa-time-input>` | `value`（`HH:mm`）/ `with-clear` / `with-now` / `label` / `readonly` / `required` |
| 标签输入 | `<wa-tag-input>` | `value` 为字符串数组；`delimiter` / `max-tags` / `min-tags` / `allow-duplicates` / `with-clear` |
| 滑块 | `<wa-slider>` | `min-value` / `max-value` / `value` / `step` / `range` / `with-tooltip` |
| 手风琴 / 折叠 | `<wa-accordion>`（`mode` / `appearance` / `heading-level`）+ `<wa-accordion-item label expanded>`；`<wa-details summary open name>` | 单/多展开由 `wa-accordion` 的 `mode` 控制 |
| 骨架屏 / 加载圈 | `<wa-skeleton effect="sheen" class="…">` / `<wa-spinner>` | 尺寸用 class 设 width/height；`wa-skeleton` 无尺寸属性 |
| 面包屑 | `<wa-breadcrumb>` + `<wa-breadcrumb-item href>` | 分隔符由 WA 内部渲染 |
| 按钮组 | `<wa-button-group orientation="horizontal|vertical">` | 内放 `<wa-button>` 自动拼接圆角 |
| 头像 | `<wa-avatar image label initials shape="circle|square|rounded">` | 尺寸用 CSS 变量 `--size`（如 `.pg-avatar-sm { --size: var(--cathi-space-2xl); }`）；无 `size` 属性 |
| 分页 | `<wa-pagination total page-size page sibling-count boundary-count with-summary label>` | 监听 `wa-page-change`，`e.detail.page` / `e.detail.pageSize`；改 `page`/`total` 后用事件驱动数据刷新 |
| 分割线 | `<wa-divider with-label label-placement>` | — |
| Toast | `<wa-toast placement>` + `toast.create(message, { variant, duration })` | 内部生成 `<wa-toast-item>`；`variant: success | warning | danger | neutral` |
| 表单值读取 | `wa-input` / `wa-select` / `wa-textarea` 未设值或清空后 `.value` 可能是 `null` / `undefined`（不一定是空字符串） | 程序化读取先做空值保护（如 `el && el.value != null ? String(el.value) : ""`），不要直接 `.trim()`；校验前先赋值并等约 180ms 让 validity 同步 |
| 浮层 | `<wa-tooltip for="id">` / `<wa-popover for="id">` | 见 4.4 |

### 4.6 图标与字体（自托管开源资源）

- **图标**：Lucide（ISC）65 枚线性图标，构建时由 `build/build-assets.mjs` 合并为 `dist/cathi-icons.svg`（每个 `<symbol id="名称">`，`viewBox="0 0 24 24"`，stroke 用 `currentColor`）。装饰性图标加 `aria-hidden="true"`，纯图标按钮加 `aria-label`；尺寸用 `.cathi-icon`（1em）或 `--xs/sm/md/lg`（映射 `--cathi-control-icon-*`）。
- **字体**：`css/cathi-fonts.css` 定义 `Nunito`（200–1000）与 `Inter`（100–900）可变字体，仅拉丁子集（`dist/fonts/*.woff2`，SIL OFL 1.1），中文回退主题栈里的 `PingFang SC / Microsoft YaHei / Noto Sans SC`。`cozy` 首选 Nunito，`lumen` 首选 Inter/Roboto，`aqua` 与 `crisp` 用系统字体栈。
- **新增图标**：把 SVG 放进 `assets/icons/lucide/`，运行 `npm run assets`（或 `npm run build`），自动重写精灵与 `dist/cathi-icons.json`。不得引入 SF Symbols / Material Symbols / Fluent Icons 或收费字体。

## 5. WA 未覆盖 / 不预设的部分

| 需求 | 处理方式 |
|------|----------|
| **表格 Table** | 公版 `.cathi-table-wrap` + `.cathi-table`（亮/暗、hover、`aria-selected` 已适配），Phase 2 增强：`.cathi-table--sticky`（粘性表头）、`.cathi-cell-check`（选择列宽）、`.cathi-sort`（排序按钮，`data-dir="asc|desc|none"` 自动显示箭头，同时把 `th[aria-sort]` 设为 `ascending/descending/none`）。排序/选择/分页行为在页面里用语义化 `<table>` + WA 组件组合，参考 `playground/table.html`。 |
| **空态 EmptyState** | 公版模式 `.cathi-empty` + `__icon` / `__title` / `__desc` / `__actions`（见 `playground/table.html`），注意 `.cathi-empty[hidden]` 已显式隐藏。 |
| **日期选择 / 文件上传 / 命令面板** | WA 无对应组件（`known-date` 只是日期展示/解析类组件，不是完整 DatePicker）；按《标准》5.x 在项目内用令牌自建 `app-*` 组件或复用成熟无样式逻辑库，不自带第二套外观库。 |
| **图标** | 已落地：65 个 Lucide 图标（ISC）合并为 `dist/cathi-icons.svg` 精灵，用 `<svg class="cathi-icon cathi-icon--xs|sm|md|lg" aria-hidden="true"><use href="/cathi-ui/cathi-icons.svg#search"></use></svg>` 引用；名称清单见 `dist/cathi-icons.json`，源文件与许可在 `assets/icons/lucide/`。`<wa-icon name="...">` 需先按 WA 文档配置图标库，未配置时不要依赖它。 |
| **Toast** | 已接入：`<wa-toast>` + `toast.create()`（见 4.5），配色由桥接令牌接管。 |

## 6. 业务自定义组件约定（`app-*`）

当 WA 没有需要的组件时，在目标项目内写，不修改本仓库公版：

1. 类名统一 `app-` 前缀；颜色/间距/圆角/阴影/动效**只引用 `--cathi-*`**，不出现 `#hex`、`rgb()`、颜色关键字、写死圆角与时长、标尺外 `px`（`1px` 发丝线、`0` 除外）。
2. 交互元素补齐八态：`:hover`、`:focus-visible`（`outline: var(--cathi-focus-width) solid var(--cathi-color-focus-ring); outline-offset: var(--cathi-focus-offset);`）、`:active`、`:disabled`、`[aria-busy="true"]` / loading、`[aria-selected="true"]`、`[aria-invalid="true"]`。
3. 需要按主题变化时，**不要写 `[data-cathi-theme="x"] .app-xxx`**，而是复用已有语义角色或按《标准》3.5 提议新增令牌。
4. 验收清单见 `AGENTS.md`「交付前自检」。

## 7. 令牌校验命令

```bash
npm run build     # 生成 dist/（令牌、主题 CSS、tokens.json、vendor 子集、字体、图标精灵、拷贝 cathi.css/cathi.js）
npm run assets    # 只重建字体与图标资源
npm run check     # 对比度 500 项断言 + 令牌 lint（css/ 与 dist/themes/）
npm run verify    # 真实页面回归（Edge/Chromium CDP，11 个页面，81 项；含五主题组件人格签名、海报与游戏 UI 扩展样板与 28 张视觉基线比对；可用 EDGE_PATH、CATHI_BASE_URL 覆盖）
npm run verify:update-baseline  # 确认视觉变更后重写 tests/visual-baseline/ 基线
npm run axe       # axe-core 自动扫描（11 页面 × 5 主题 × 亮/暗 = 110 次，serious/critical 为 0 才通过；报告在 .trash_tmp/axe/report.json）
npm run serve     # 打开 http://127.0.0.1:4173/playground/
```

新增令牌或修改 `css/cathi.css` 后必须跑 `npm run check`；`lint-tokens.mjs` 会拒绝未登记令牌、写死颜色、`!important`、按主题名覆盖、写死圆角/时长/z-index、标尺外 `px`。修改 `playground/` 页面、`build/build-vendor.mjs` 或资源后跑 `npm run build && npm run check && npm run verify && npm run axe`。

## 8. 真实场景页面（Phase 2/3 验收页）

| 页面 | 覆盖场景 |
|------|----------|
| `playground/index.html` | 五主题 × 亮/暗/跟随系统、表单、按钮、状态、成员表、Tabs、邀请弹窗 |
| `playground/components.html` | 4.5 扩展组件、Toast、Tooltip、Popover、Drawer、表单校验 |
| `playground/dashboard.html` | 统计卡、纯令牌柱状趋势图、时间范围切换（7/30/90 天）、刷新 loading + `aria-busy`、任务进度、最近活动表格、快捷操作、Lucide 图标 |
| `playground/form-long.html` | 四分区混合字段长表单（input/select/radio-group/number-input/tag-input/date/time/textarea/checkbox/switch）、实时完成度与 checklist、空提交拦截列出缺失项、提交 loading/成功 Callout、保存草稿、清空 |
| `playground/settings.html` | 外观（主题下拉 + 明暗单选）、账户、通知、偏好、危险区删除确认、Toast |
| `playground/login.html` | 邮箱/密码校验、密码显示切换、loading、错误 Callout、成功 Callout、SSO/通行密钥演示 |
| `playground/table.html` | 搜索、状态筛选、空态、排序、全选/行选、批量栏、刷新骨架屏、分页、添加成员抽屉、行内操作 `wa-select` |
| `playground/dialog-flow.html` | 编辑弹窗校验/loading/焦点恢复、危险确认、抽屉、异步发布（loading → 失败 → 重试成功） |
| `playground/release.html` | 发布流程：版本/通道/主题范围/发布说明校验、6 项质量门禁、确认弹窗与焦点恢复、步骤进度、模拟上传失败与重试、成功追加发布记录、重置流程 |
| `playground/poster.html` | 海报扩展样板：五类独立版式——明星 2:3 人物封面、电影 3:4 院线定档、宣传 16:9 活动主视觉、商品 1:1 电商主图、通知公告 4:5 正式通告；各自构图，只吃语义令牌与主题人格签名（圆角/切角/纹理/显示字体/信号条随主题变化），支持亮暗与浏览器打印导出 |

`playground/shell.js` 负责注入共享顶栏与主题下拉/明暗 chips；主题切换仍只走 `CathiTheme.set`。`build/verify-pages.mjs` 的截图输出在 `.trash_tmp/verify/`（已 gitignore），并通过 pixelmatch 与 `tests/visual-baseline/` 逐张比对；`build/axe-scan.mjs` 的扫描报告输出在 `.trash_tmp/axe/`（已 gitignore）。