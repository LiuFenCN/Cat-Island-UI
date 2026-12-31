# 发布流程（Release）

本文件说明 Cat Island UI v4 的版本号规则、发布前门禁、CI 化正式发布步骤、产物与回滚方式。发布由 Git tag 触发，**本地不手动覆盖已发布产物**，一切以 `.github/workflows/release.yml` 在干净 runner 上的结果为准。

## 1. 版本号规则

- 遵循 SemVer：`MAJOR.MINOR.PATCH`，预发布追加 `-alpha.N` / `-beta.N` / `-rc.N`。
- `package.json` 的 `version` 是唯一版本源；Git tag 固定为 `v<version>`（例如 `4.0.0-alpha.0` ↔ `v4.0.0-alpha.0`）。
- 破坏性变更（令牌改名、状态集合变化、槽位契约变化）升 major；新增令牌/组件/主题升 minor；修复与文档升 patch。
- 主题包 `theme.json` 的 `"standard": "^1"` 与设计标准版本对应，不跟随库版本。

## 2. 发布前本地预检

```bash
npm ci
npm run build           # 重建 dist/（令牌、主题、WA 子集、字体与图标）
npm run check           # 500 项对比度断言 + 令牌 lint
npm run docs:check      # 文档门禁：主题/页面/签名键/数量事实/链接/CI 与发布文档一致
npm run verify          # 81 项真实页面回归 + 28 张视觉基线像素比对
npm run axe             # 110 次 axe-core 无障碍扫描，serious/critical 必须为 0
npm run release:check   # 版本号、CHANGELOG、dist 产物与许可声明预检
```

- `npm run verify` 与 `npm run axe` 会自动启动本地预览服务（端口 4183 / 4184）；也可先 `npm run serve` 后设置 `CATHI_BASE_URL=http://127.0.0.1:4173` 复用。
- 需要指定浏览器时设置 `EDGE_PATH`。
- **视觉基线策略**：`tests/visual-baseline/` 的 28 张 PNG 在 Windows + Microsoft Edge 下生成（依赖 Bahnschrift / Cascadia Mono / 微软雅黑等系统字体栈与抗锯齿），因此 CI 的浏览器任务固定在 `windows-latest`。只有确认视觉变更符合预期后，才在本地运行 `npm run verify:update-baseline` 重写基线并把 PNG 与代码一起提交；**CI 与发布流水线从不自动更新基线**。
- 文档门禁会把文档里的主题数、页面数、签名令牌键、对比度/回归/axe/基线/图标/WA 子集数量与仓库真实文件对齐；改动这些数量时同步改文档与 `build/doc-gate.mjs` 的期望值。

## 3. 正式发布步骤（CI 化）

1. 在 `CHANGELOG.md` 的 `[Unreleased]` 下整理变更；发布时把内容移到新的 `## [<version>] - YYYY-MM-DD` 标题下，并保留空的 `[Unreleased]` 段。
2. 更新 `package.json` 的 `version`。
3. 提交并推送 `main`，确认 `.github/workflows/ci.yml` 全绿：
   - `quality`（ubuntu-latest）：`npm ci` → `npm run build` → `dist/` 已跟踪时 `git diff --exit-code -- dist` → `npm run check` → `npm run docs:check`。
   - `browser`（windows-latest，needs quality）：`npm ci` → `npm run build` → `npm run verify` → `npm run axe`；失败时上传 `.trash_tmp/` 诊断产物。
4. 打 tag 并推送：

   ```bash
   git tag v4.0.0-alpha.0
   git push origin v4.0.0-alpha.0
   ```

5. `.github/workflows/release.yml` 被 `v*` tag 触发：
   - `gate` 复用 `ci.yml` 全量门禁（`workflow_call`）。
   - `release` 在干净 runner 上 `npm ci` → `npm run build` → `node build/release-check.mjs --tag "$GITHUB_REF_NAME"` 校验版本/tag/CHANGELOG/产物/许可 → 生成 Release Notes → 打包归档与 `sha256` → `gh release create` 创建 GitHub Release（`contents: write`）。
6. 在 GitHub Releases 页面复核说明、归档与校验和；`--verify-tag` 保证只有已推送的 tag 才能创建 Release。

## 4. 发布产物

- `cat-island-ui-v<version>.tar.gz`：包含 `dist/`（可直接被业务项目引用）、`tokens/`、`themes/`、`css/`、`js/`、`docs/`、`README.md`、`AGENTS.md`、`CHANGELOG.md`、`LICENSE`、`NOTICE`。
- `cat-island-ui-v<version>.sha256`：归档校验和，下载后执行 `sha256sum -c` 校验。
- 消费方只需拷贝 `dist/`（或按需取 `tokens/` 与主题源码）；接入方式见 [`README.md`](../README.md) 与 [`AGENTS.md`](../AGENTS.md)。

## 5. 预设脚本

| 命令 | 作用 |
|------|------|
| `npm run docs:check` | 文档门禁（`build/doc-gate.mjs`）：文档与主题/页面/签名键/数量事实/链接/CI 流程一致 |
| `npm run release:check` | 发布预检（`build/release-check.mjs`）：版本号、CHANGELOG、dist 产物、许可声明；带 `--tag vX.Y.Z` 时校验 tag 与版本一致 |
| `node build/release-check.mjs --tag vX.Y.Z --notes` | 从 `CHANGELOG.md` 提取该版本条目作为 Release Notes |

## 6. 回滚与热修

- **未发布前**：删除本地与远端 tag 即可；不产生 Release 与归档。
- **已发布后发现非破坏性问题**：不移动或重写已发布 tag，直接修复并发布新的 patch / 预发布版本（如 `4.0.0-alpha.1`）。
- **已发布后需要撤回**：在 GitHub Releases 将对应 Release 标记为 pre-release 或删除，并在新的 `CHANGELOG.md` 条目说明原因；必要时同步撤销下游的 `dist/` 拷贝。
- 禁止用 `git push --force` 改写已发布 tag，避免下游校验和与归档不一致。