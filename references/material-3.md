# Google Material Design 3

- **slug**：material-3
- **类型**：设计系统（原则 + 令牌 + 组件规范 + 官方组件库）
- **许可与可用范围**：Material 组件与令牌以 Apache-2.0 开源，可商用；Material 名称、Logo 等品牌资产受商标保护，不得暗示官方背书
- **链接**：https://m3.material.io/
- **获取日期**：2026-12-29
- **一句话是什么**：谷歌的跨平台设计系统，以三层令牌（reference / system / component）、颜色角色、状态层、高度与动效物理为核心

## 借鉴什么（具体到条目）

- 令牌分层：reference → system → component，对应《标准》2.1 原始值 → 语义值 → 组件别名
- 颜色角色成对出现（如 primary / on-primary）→ 对应 `action-*-bg` 与 `action-*-fg` 的对比度契约
- 状态层（hover/press/focus 用前景色叠加层）→ 对应 `state-hover-bg` / `state-press-bg` / 禁用令牌
- 高度（elevation levels）与统一动效曲线 → 对应 `shadow-*` 五角色与 `duration/ease` 令牌
- 触控态交互组件八态齐全、状态不只靠颜色 → 对应《标准》5.3

## 映射到本系统

| 借鉴点 | 落到哪里 |
|--------|----------|
| 三层令牌 | 规范 2.1 |
| 颜色角色与对比度 | 规范 2.3 颜色表 |
| 状态叠加层 | token：`--cathi-state-hover-bg`、`--cathi-state-press-bg` |
| 高度层级 | 轴：elevation；token：`--cathi-shadow-*` |
| 动效曲线时长 | 轴：motion；规范 4.7 |
| 气泡/药丸形状语言 | 轴：shape（`round` 档） |

## 明确不采纳什么（及原因）

- 不直接引入 Material Web / Compose / Flutter 组件库作底座：会锁定 Material 外观与组件 API，主题切换退化为换色，且 GPUI/cpui 无法复用。
- 不使用 Material 品牌名与 Logo 命名主题或宣传。
- 不采用其"大圆角 + 大色块"的默认风格作为本标准默认主题：默认主题需与现有治愈系资产延续。

## 影响级别

- [ ] A 仅记录
- [x] B 影响主题（已用于 `lumen` 主题的参考方向）
- [ ] C 影响标准（体系方法已在 v1 映射）

## 落地状态

- 已写入标准 v1（令牌分层、颜色角色、状态层、高度、动效）；已用于主题 `lumen`（明快，参考 Material 3 气质，亮/暗已落地并通过对比度校验）；组件库未引入