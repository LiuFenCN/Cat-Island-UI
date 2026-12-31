// Cat Island UI · 文档门禁（零外部依赖）
// 把“文档里写的”与仓库真实结构对齐，避免文档漂移：
// 1) 文件存在与本地 Markdown 链接可达；2) 主题清单 / 页面清单 / 签名令牌键与真实目录一致；
// 3) 对比度断言、回归项、axe 扫描次数、视觉基线、图标与 WA 子集数量与脚本真实值一致；
// 4) 禁止残留已过期的莱茵配色/断言描述；5) CI 工作流、发布脚本与发布文档齐全且命令齐全。
// 用法：npm run docs:check（package.json: "docs:check": "node build/doc-gate.mjs"）
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, readJson } from './lib.mjs';

const failures = [];
let passed = 0;
function ok(name, cond, detail) {
  if (cond) {
    passed++;
    console.log(`✓ ${name}`);
  } else {
    failures.push({ name, detail });
    console.log(`✗ ${name}${detail ? ' — ' + (typeof detail === 'string' ? detail : JSON.stringify(detail)) : ''}`);
  }
}
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');
const exists = (rel) => fs.existsSync(path.join(ROOT, rel));
const countDir = (rel, re) => (exists(rel) ? fs.readdirSync(path.join(ROOT, rel)).filter((f) => re.test(f)).length : 0);

// ---------- 1. 必备文件与本地链接 ----------
const docs = {
  readme: read('README.md'),
  agents: read('AGENTS.md'),
  standard: read('docs/DESIGN-STANDARD-v1.md'),
  components: read('docs/COMPONENTS.md'),
  release: read('docs/RELEASE.md'),
  changelog: read('CHANGELOG.md'),
  benchmark: read('docs/benchmark-analysis-v1.md'),
};
const requiredFiles = [
  'AGENTS.md', 'README.md', 'CHANGELOG.md', 'LICENSE', 'NOTICE',
  'docs/DESIGN-STANDARD-v1.md', 'docs/COMPONENTS.md', 'docs/RELEASE.md', 'docs/benchmark-analysis-v1.md',
  'references/INDEX.md', 'references/README.md',
  'build/doc-gate.mjs', 'build/release-check.mjs',
  '.github/workflows/ci.yml', '.github/workflows/release.yml',
];
const missingFiles = requiredFiles.filter((f) => !exists(f));
ok('必备文档、发布脚本与 CI 工作流齐全', missingFiles.length === 0, missingFiles.join(', '));

function stripCode(md) {
  return md.replace(/```[\s\S]*?```/g, '').replace(/`[^`\n]*`/g, '');
}
function checkLinks(relPath, text) {
  const body = stripCode(text);
  const re = /!?\[[^\]]*\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g;
  const bad = [];
  let m;
  while ((m = re.exec(body))) {
    const target = m[1];
    if (/^(https?:|mailto:|tel:|#|\/)/i.test(target) || target.includes('{{') || target.includes('<')) continue;
    const clean = decodeURIComponent(target.split('#')[0].split('?')[0]);
    if (!clean) continue;
    const abs = path.resolve(path.dirname(path.join(ROOT, relPath)), clean);
    if (!fs.existsSync(abs)) bad.push(`${relPath} → ${target}`);
  }
  return bad;
}
const linkFiles = ['README.md', 'AGENTS.md', 'docs/DESIGN-STANDARD-v1.md', 'docs/COMPONENTS.md', 'docs/RELEASE.md', 'CHANGELOG.md', 'references/INDEX.md'];
const badLinks = linkFiles.flatMap((f) => (exists(f) ? checkLinks(f, read(f)) : []));
ok('文档内本地 Markdown 链接全部可达', badLinks.length === 0, badLinks.join('; '));

// ---------- 2. 主题清单 ----------
const themeDirs = fs.readdirSync(path.join(ROOT, 'themes')).filter((d) => fs.existsSync(path.join(ROOT, 'themes', d, 'theme.json'))).sort();
const themeMetas = themeDirs.map((id) => readJson(`themes/${id}/theme.json`));
const AXES = ['color', 'shape', 'elevation', 'density', 'typography', 'motion', 'surface'];
const themeProblems = [];
for (let i = 0; i < themeDirs.length; i++) {
  const id = themeDirs[i];
  const meta = themeMetas[i];
  if (meta.id !== id) themeProblems.push(`${id}: theme.json id=${meta.id}`);
  const axes = Object.keys(meta.axes || {}).sort();
  if (JSON.stringify(axes) !== JSON.stringify([...AXES].sort())) themeProblems.push(`${id}: 轴不是 7 个（${axes.join(',')}）`);
  if (!exists(`dist/themes/${id}.css`)) themeProblems.push(`${id}: 缺少 dist/themes/${id}.css`);
  for (const [docName, text] of [['README.md', docs.readme], ['AGENTS.md', docs.agents], ['DESIGN-STANDARD', docs.standard]]) {
    if (!text.includes(`\`${id}\``)) themeProblems.push(`${id}: ${docName} 未列出主题`);
  }
  if (!docs.readme.includes(meta.name)) themeProblems.push(`${id}: README 未包含主题名「${meta.name}」`);
}
ok(`主题清单与文档一致（${themeDirs.length} 套 × 7 轴）`, themeProblems.length === 0, themeProblems.join('; '));

// ---------- 3. 组件人格签名键 ----------
const schema = readJson('tokens/schema.json');
const sigKeys = schema.base?.signature?.optional || [];
const sigProblems = [];
for (const [docName, text] of [['README.md', docs.readme], ['AGENTS.md', docs.agents], ['DESIGN-STANDARD', docs.standard]]) {
  if (!text.includes(`${sigKeys.length} 个可选键`)) sigProblems.push(`${docName} 未写明「${sigKeys.length} 个可选键」`);
}
for (const key of sigKeys) {
  if (!docs.standard.includes(`\`${key}\``)) sigProblems.push(`DESIGN-STANDARD 缺少签名键 ${key}`);
  if (!docs.components.includes(key) && key !== 'panel-fill' && key !== 'panel-clip' && key !== 'panel-mark' && key !== 'button-mark' && key !== 'button-hover' && key !== 'button-active' && key !== 'button-case' && key !== 'button-tracking' && key !== 'badge-case' && key !== 'badge-tracking' && key !== 'layout') {
    sigProblems.push(`docs/COMPONENTS.md 未登记签名键 ${key}`);
  }
}
ok(`签名令牌清单与标准一致（${sigKeys.length} 个可选键）`, sigKeys.length === 21 && sigProblems.length === 0, sigProblems.join('; '));

// ---------- 4. 页面清单（playground ↔ 回归 ↔ axe ↔ 文档） ----------
const pages = fs.readdirSync(path.join(ROOT, 'playground')).filter((f) => f.endsWith('.html')).sort();
const verifySrc = read('build/verify-pages.mjs');
const axeSrc = read('build/axe-scan.mjs');
const pageProblems = [];
for (const page of pages) {
  if (!docs.readme.includes(page)) pageProblems.push(`README 未列出 ${page}`);
  if (!docs.agents.includes(page)) pageProblems.push(`AGENTS 未列出 ${page}`);
  if (!verifySrc.includes(`'${page}'`)) pageProblems.push(`verify-pages.mjs 未覆盖 ${page}`);
  if (!axeSrc.includes(`'${page}'`)) pageProblems.push(`axe-scan.mjs 未覆盖 ${page}`);
}
const axePageCount = (axeSrc.match(/file:\s*'[^']+\.html'/g) || []).length;
const axeThemeLine = (axeSrc.match(/const THEMES = \[([^\]]+)\]/) || [])[1] || '';
const axeThemeCount = (axeThemeLine.match(/'[^']+'/g) || []).length;
const axeModes = (axeSrc.match(/const MODES = \[([^\]]+)\]/) || [])[1] || '';
const axeModeCount = (axeModes.match(/'[^']+'/g) || []).length;
const axeScans = axePageCount * axeThemeCount * axeModeCount;
if (axePageCount !== pages.length) pageProblems.push(`axe 页面数 ${axePageCount} ≠ playground ${pages.length}`);
ok(`页面清单一致（${pages.length} 个页面均已纳入回归与 axe）`, pages.length === 11 && pageProblems.length === 0, pageProblems.join('; '));

// ---------- 5. 数量事实：对比度 / 回归 / axe / 基线 / 图标 / WA 子集 ----------
const contrastChecks = themeDirs.length * 2 * 50;
const baselineCount = countDir('tests/visual-baseline', /\.png$/);
const iconCount = countDir('assets/icons/lucide', /\.svg$/);
const vendorSrc = read('build/build-vendor.mjs');
const vendorBlock = (vendorSrc.match(/const COMPONENTS = \[([\s\S]*?)\];/) || [])[1] || '';
const vendorCount = (vendorBlock.match(/'[a-z0-9-]+'/g) || []).length;
const facts = [];
if (!docs.readme.includes(`${contrastChecks} 项`) || !docs.agents.includes(`${contrastChecks} 项`) || !docs.standard.includes(`${contrastChecks} 项`)) facts.push(`对比度应为 ${contrastChecks} 项`);
if (!docs.readme.includes('81 项') || !docs.agents.includes('81 项') || !docs.standard.includes('81 项')) facts.push('回归应为 81 项');
if (!docs.readme.includes(`${axeScans} 次`) || !docs.agents.includes(`${axeScans} 次`) || !docs.standard.includes(`${axeScans} 次`)) facts.push(`axe 应为 ${axeScans} 次`);
if (!docs.readme.includes(`${baselineCount} 张`) || !docs.agents.includes(`${baselineCount} 张`) || !docs.standard.includes(`${baselineCount} 张`)) facts.push(`视觉基线应为 ${baselineCount} 张`);
if (!docs.readme.includes(`${iconCount} 个`) || !docs.agents.includes(`${iconCount} 枚`)) facts.push(`图标应为 ${iconCount} 个/枚`);
if (!docs.readme.includes(`${vendorCount} 个组件`) || !docs.agents.includes(`${vendorCount} 个组件`)) facts.push(`WA 子集应为 ${vendorCount} 个组件`);
if (baselineCount !== 28) facts.push(`基线文件实际 ${baselineCount} 张（期望 28）`);
if (axeScans !== 110) facts.push(`axe 扫描实际 ${axeScans} 次（期望 110）`);
ok(`文档数量事实与脚本一致（${contrastChecks} 对比度 / 81 回归 / ${axeScans} axe / ${baselineCount} 基线 / ${iconCount} 图标 / ${vendorCount} WA 组件）`, facts.length === 0, facts.join('; '));

// ---------- 6. 过期描述拦截 ----------
const stale = [
  { name: '旧莱茵配色 #b34e00 / #ff7500', re: /#b34e00|#ff7500/i },
  { name: '旧莱茵 4px 标题信号条描述', re: /4px 标题信号条|标题 4px|标题信号条为 4px|标题信号条 4px/ },
];
const docTexts = { 'README.md': docs.readme, 'AGENTS.md': docs.agents, 'DESIGN-STANDARD': docs.standard, 'docs/COMPONENTS.md': docs.components, 'docs/RELEASE.md': docs.release };
const staleHits = [];
for (const [docName, text] of Object.entries(docTexts)) {
  for (const s of stale) {
    if (s.re.test(text)) staleHits.push(`${docName}: ${s.name}`);
  }
}
// NOTICE 里也不能继续写旧莱茵配色描述
if (/#b34e00|#ff7500/i.test(read('NOTICE'))) staleHits.push('NOTICE: 旧莱茵配色');
ok('文档与 NOTICE 无过期配色 / 旧断言描述', staleHits.length === 0, staleHits.join('; '));

// ---------- 7. CI 化发布流程 ----------
const pkg = readJson('package.json');
const scripts = pkg.scripts || {};
const scriptProblems = [];
for (const key of ['build', 'check', 'verify', 'axe', 'docs:check', 'release:check']) {
  if (!scripts[key]) scriptProblems.push(`package.json 缺少脚本 ${key}`);
}
const ci = exists('.github/workflows/ci.yml') ? read('.github/workflows/ci.yml') : '';
const rel = exists('.github/workflows/release.yml') ? read('.github/workflows/release.yml') : '';
for (const cmd of ['npm ci', 'npm run build', 'npm run check', 'npm run docs:check', 'npm run verify', 'npm run axe']) {
  if (!ci.includes(cmd)) scriptProblems.push(`ci.yml 缺少「${cmd}」`);
}
if (!ci.includes('windows-latest')) scriptProblems.push('ci.yml 浏览器回归需固定 windows-latest（视觉基线为 Windows Edge 字体栈）');
if (!/tags:\s*\n\s*-\s*['"]?v\*/.test(rel)) scriptProblems.push('release.yml 未监听 v* tag');
if (!rel.includes('./.github/workflows/ci.yml')) scriptProblems.push('release.yml 未复用 ci.yml 门禁');
if (!rel.includes('release-check.mjs')) scriptProblems.push('release.yml 未运行 release-check.mjs');
if (!rel.includes('gh release create')) scriptProblems.push('release.yml 未创建 GitHub Release');
for (const [name, text] of [['ci.yml', ci], ['release.yml', rel]]) {
  if (/\t/.test(text)) scriptProblems.push(`${name} 含 Tab 字符`);
}
ok('package.json 脚本与 CI / Release 工作流齐全且串联门禁', scriptProblems.length === 0, scriptProblems.join('; '));

// ---------- 8. 发布文档与变更记录 ----------
const releaseProblems = [];
for (const kw of ['版本号', 'CHANGELOG.md', 'npm run build', 'npm run check', 'npm run docs:check', 'npm run verify', 'npm run axe', 'v*', '回滚', 'sha256']) {
  if (!docs.release.includes(kw)) releaseProblems.push(`docs/RELEASE.md 缺少「${kw}」`);
}
const version = pkg.version;
if (!new RegExp(`^## \\[?${version.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\]?`, 'm').test(docs.changelog)) releaseProblems.push(`CHANGELOG.md 缺少当前版本 ${version} 条目`);
if (!/## \[Unreleased\]/.test(docs.changelog)) releaseProblems.push('CHANGELOG.md 缺少 [Unreleased] 段');
ok(`发布文档与变更记录完整（当前版本 ${version}）`, releaseProblems.length === 0, releaseProblems.join('; '));

// ---------- 汇总 ----------
console.log(`\n文档门禁：通过 ${passed} 项，失败 ${failures.length} 项`);
if (failures.length) {
  for (const f of failures) console.error(`  ✗ ${f.name}${f.detail ? ' — ' + f.detail : ''}`);
  process.exit(1);
}