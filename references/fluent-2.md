# Microsoft Fluent 2

- **slug**：fluent-2
- **类型**：设计语言（原则 + 令牌 + 组件规范 + Fluent UI React v9 / Web Components / WinUI）
- **许可与可用范围**：Fluent UI 组件与图标以 MIT 开源，可商用；名称与品牌受商标保护
- **链接**：https://fluent2.microsoft.design/
- **获取日期**：2026-12-29
- **一句话是什么**：微软的跨平台设计语言，强调自然、一致、可访问，对密度、焦点与桌面端细节有完整规范

## 借鉴什么（具体到条目）

- 密度档位（compact / comfortable / airy 的思路）→ 对应《标准》density 轴与三档控制高度表
- 键盘与焦点规范（清晰的 focus-visible、键盘地图、复合组件 roving tabindex）→ 对应 4.8 与 5.3
- 企业级表单与数据表格的细节（字段标签、错误关联、表头排序、粘性表头）→ 对应 P0 的 Field / Input / Select / Table 规范要点
- 桌面窗口壳（WindowChrome 模式）与标题栏思路 → Patterns 层，不进核心组件

## 映射到本系统

| 借鉴点 | 落到哪里 |
|--------|----------|
| 密度档位 | 轴：density；token：`--cathi-control-h-*` 等 |
| 焦点与键盘约定 | 规范 4.8、5.3 |
| 表单与表格要点 | 组件清单 5.2（Field / Input / Select / Table） |
| 桌面窗口模式 | Patterns 层（P1/P2 清单） |

## 明确不采纳什么（及原因）

- 不引入 Fluent UI React / Web Components 作底座：与 React 深度绑定，且外观为微软风格，无法同时支持 GPUI/cpui 与"任意主题"。
- 不使用 Fluent 名称与图标命名主题。
- 不采用其默认 Segoe 字体栈作为跨平台默认字体。

## 影响级别

- [ ] A 仅记录
- [x] B 影响主题（已用于 `crisp` 主题的参考方向）
- [ ] C 影响标准（密度与焦点约定已在 v1 映射）

## 落地状态

- 已写入标准 v1（density、焦点/键盘约定）；已用于主题 `crisp`（利落，参考 Fluent 2 气质，亮/暗已落地并通过对比度校验）；组件库未引入