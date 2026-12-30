# Cat Island UI

Flarum 2.x 的「猫岛」主题：一只会跟随鼠标看、会眨眼、会随打字摇头的猫，坐在论坛右下角。

纯 CSS 绘制的猫耳、尾巴与猫耳头饰，全部用 DOM + CSS 动画实现；不依赖图片、不增加请求；走 Flarum 的 `theme` extenser 注入自定义 CSS 与 JS。

> **GitHub**：<https://github.com/LiuFenCN/Cat-Island-UI>  
> **作者**：LiuFenCN（六六）  
> **邮箱**：792818521@qq.com

---

## 特性

- **猫耳头饰（纯 CSS）**：`::before / ::after` 伪元素 + clip-path 绘制的两只三角猫耳，透出主题强调色，内耳带淡粉色。
- **猫猫看板：跟随鼠标的猫**
  - 猫的头部（耳朵 + 脸）始终跟随鼠标指针移动，带阻尼缓动；
  - 两只眼睛（绿色镜片）朝鼠标方向轻微偏移，形成「盯着鼠标看」的效果；
  - 尾巴在右下角，带摇曳动画；
  - 猫坐在右下角，不遮挡内容。
  - 默认只在桌面端显示；窄屏自动隐藏（`@media (max-width: 768px)` 不再渲染猫猫）。
- **打字 / 操作反馈**
  - 当用户在输入框（帖子回复、搜索框等）打字时，猫会「摇头」快速摆动，提示正在输入；
  - 停止打字约 600ms 后恢复摇头幅度；
  - 鼠标移动到猫附近时，猫会抬头/放大一点；
- **可访问性**：猫猫自身带 `aria-hidden="true"`，不参与屏幕阅读器；不影响 Tab 焦点顺序。
- **自适应主题**：配色使用 `var(--primary-color)` 与 `color-mix`，随站点强调色变化；支持浅色 / 暗色主题（`prefers-color-scheme`）。
- **无依赖、无配置**：启用即生效，后台没有任何设置项；不修改 Flarum 核心。

---

## 安装

```bash
composer require liufencn/cat-island-ui
php flarum extension:enable liufencn-cat-island-ui
php flarum cache:clear
```

也可以手动部署：把本仓库放到 `extensions/liufencn-cat-island-ui/`，再在后台启用。扩展 id 为 `liufencn-cat-island-ui`。

启用后无需任何配置，刷新前台页面即可看到右下角的猫猫。

---

## 实现说明

### 纯 CSS 的猫耳头饰

Flarum 的 `.site-title` / 头部标题区域上叠加一对猫耳：

- `::before` 与 `::after` 分别负责左右耳；
- `clip-path: polygon(...)` 切出尖耳轮廓；
- 外耳使用站点主色，内耳使用 `rgba(255, 192, 203, ...)` 增加层次；
- 通过 `transform-origin` 与 `rotate` 微调耳尖朝向；
- 不占用额外 DOM，不影响标题布局。

### 猫猫看板（跟随鼠标）

页面底部追加一个 `#cat-island-pet` 容器，内部由若干 div 组成：

```text
cat-island-pet
├─ cat-head
│  ├─ cat-ear.left / cat-ear.right
│  ├─ cat-face
│  │  ├─ cat-eye.left / cat-eye.right
│  │  ├─ cat-nose / cat-mouth / cat-whisker...
└─ cat-tail
```

- `pointermove` 事件记录鼠标坐标；
- `requestAnimationFrame` 循环里用阻尼公式把头部位置向鼠标坐标缓动，头部与眼睛各自独立缓动；
- 眼睛在面部容器内按鼠标方向做小幅 `translate`；
- 输入框的 `input` 事件给容器加 `typing` 类，CSS 动画让头部与尾巴更快摆动，600ms 后移除；
- 鼠标靠近时加 `near` 类，放大头部并抬高眉毛。

所有样式在 `extend.less` 中，通过 Flarum 的 Less 编译器打包；JS 通过 `extend.php` 注册到前台，不依赖 jQuery。

### 与 Flarum 2.0 的兼容

- `extend.php` 只做 `TextFormatter` 之外的前台资源注册（`Asset` / `View` 渲染事件），不改任何核心类；
- 使用 Flarum 的 `app.initializers` 挂载 DOM 与事件监听；
- 使用 `flarum.core.app` API 监听页面切换（论坛是 SPA，切换路由后猫猫需要重新挂载）；
- `site-title` 可能因模板不同而结构不同，样式里做了多选择器兼容。

---

## 兼容性

- Flarum **2.0.0 GA** 及以上；
- 浏览器：支持 CSS `clip-path`、`color-mix` 的现代浏览器（Chrome / Edge / Firefox / Safari 近几年版本）；
- 在 `bbs.cathi.cn` 生产站点使用中。

---

## 文件结构

```text
extend.php          注册前台资源与 Less
less/
extend.less        主题入口
less/cat-island.less  猫耳头饰与猫猫看板样式
less/animations.less  猫猫动画关键帧
js/
src/forum/index.ts  安装逻辑（DOM 挂载、鼠标跟随、打字反馈）
dist/forum.js      构建产物（启用时加载）
```

---

## 测试

无独立测试套件；以生产站点实际页面验证为主。修改 Less / JS 后执行：

```bash
cd js
npm install
npm run build
```

把生成的 `dist/forum.js` 提交到仓库即可。

---

## 致谢

- 猫猫造型与交互灵感来自 Cat Island 社区；
- [Flarum](https://flarum.org) — MIT。

---

## 许可证

本项目采用 **LiuFenCN NonCommercial Attribution License 1.0**（SPDX：`LicenseRef-LiuFenCN-NonCommercial-1.0`，基于 PolyForm Noncommercial 1.0.0 + Additional Attribution Terms）。

- 非商业用途免费使用；
- 分发副本以及产品界面 / 关于页必须保留仓库、作者与联系方式；
- 商业用途须事先取得作者书面授权；
- 完整条款见 [LICENSE](LICENSE)，中文导读见 [LICENSE.zh-CN.md](LICENSE.zh-CN.md)，版权声明见 [NOTICE](NOTICE)，商业授权见 [COMMERCIAL.md](COMMERCIAL.md)；
- 2026-12-30 之前发布的版本仍按原 AGPL-3.0 授权，详见 [LICENSE-CHANGE.md](LICENSE-CHANGE.md)。

---

## 使用限制补充 / Use restrictions

- 不向 Anthropic, PBC 及其关联方、继承方，以及为其工作的员工、承包商、代理人，和为其利益运行的系统（包括 Claude、Claude Code 等）授予任何许可；详见 [LICENSE](LICENSE) 第 6 条。
- 不得用于宣扬、支持、美化、辩解或传播军国主义、日本军国主义、侵略战争、战争罪、反人类罪、恐怖主义等目的；详见 [LICENSE](LICENSE) 第 7 条。
- No license is granted to Anthropic, PBC and its affiliates, successors, agents, or systems (including Claude and Claude Code); see LICENSE Section 6. The Software may not be used for prohibited uses including militarism, Japanese militarism, wars of aggression, war crimes, crimes against humanity, or terrorism; see LICENSE Section 7.
