// Cat Island UI · 发布预检（零外部依赖）
// 校验：包版本号 / 发布 tag（vX.Y.Z）/ CHANGELOG 当前版本条目 / dist 产物 / 许可声明 / 主题产物。
// 用法：
//   npm run release:check               本地校验（无 tag 时只查版本、变更记录与产物）
//   node build/release-check.mjs --tag v4.0.0-alpha.0   发布流水线校验 tag 与 package.json 一致
//   node build/release-check.mjs --tag v4.0.0-alpha.0 --notes   输出该版本的 GitHub Release 说明
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, readJson } from './lib.mjs';

const args = process.argv.slice(2);
const tagArgIndex = args.indexOf('--tag');
const tag = tagArgIndex >= 0 ? args[tagArgIndex + 1] : process.env.GITHUB_REF_NAME || '';
const notesOnly = args.includes('--notes');
const pkg = readJson('package.json');
const version = pkg.version;
const changelog = fs.readFileSync(path.join(ROOT, 'CHANGELOG.md'), 'utf8');
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

function sectionFor(changelogText, ver) {
  const lines = changelogText.split(/\r?\n/);
  const head = new RegExp(`^## \\[?${esc(ver)}\\]?(?:\\s|$)`);
  const start = lines.findIndex((l) => head.test(l));
  if (start < 0) return null;
  let end = lines.findIndex((l, i) => i > start && /^## \[?/.test(l));
  if (end < 0) end = lines.length;
  return lines.slice(start, end).join('\n').trim();
}
const section = sectionFor(changelog, version);
if (notesOnly) {
  if (!section) {
    console.error(`✗ CHANGELOG.md 中没有 ${version} 的条目`);
    process.exit(1);
  }
  const lines = section.split(/\r?\n/);
  lines[0] = `### Cat Island UI ${tag || 'v' + version}（${version}）`;
  process.stdout.write(lines.join('\n') + '\n');
  process.exit(0);
}

const failures = [];
let passed = 0;
function ok(name, cond, detail) {
  if (cond) {
    passed++;
    console.log(`✓ ${name}`);
  } else {
    failures.push({ name, detail });
    console.log(`✗ ${name}${detail ? ' — ' + detail : ''}`);
  }
}
const existsNonEmpty = (rel) => {
  const abs = path.join(ROOT, rel);
  return fs.existsSync(abs) && fs.statSync(abs).size > 0;
};

// 1. 版本与 tag
ok('package.json 版本号符合 SemVer（含预发布）', /^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/.test(version), version);
if (tag) {
  ok(`发布 tag 与 package.json 版本一致（tag=${tag}，version=${version}）`, tag === `v${version}`, `期望 v${version}`);
} else {
  console.log(`· 未传入 --tag / GITHUB_REF_NAME：跳过 tag 一致性校验（本地预检，版本 ${version}）`);
}
ok('CHANGELOG.md 包含当前版本条目且含变更条目', !!section && /^[-*] /m.test(section), section ? '' : `缺少 ## [${version}]`);
ok('CHANGELOG.md 保留 [Unreleased] 段', /^## \[Unreleased\]/m.test(changelog));

// 2. 核心产物
const core = [
  'dist/cathi-tokens.css', 'dist/cathi.css', 'dist/cathi.js', 'dist/cathi-fonts.css',
  'dist/cathi-icons.svg', 'dist/cathi-icons.json', 'dist/tokens.json',
  'dist/themes/index.json', 'dist/vendor/webawesome.js', 'dist/vendor/webawesome.css',
];
const themeDirs = fs.readdirSync(path.join(ROOT, 'themes')).filter((d) => fs.existsSync(path.join(ROOT, 'themes', d, 'theme.json'))).sort();
for (const id of themeDirs) core.push(`dist/themes/${id}.css`);
const fontDir = path.join(ROOT, 'dist', 'fonts');
const fonts = fs.existsSync(fontDir) ? fs.readdirSync(fontDir).filter((f) => f.endsWith('.woff2')) : [];
const missing = core.filter((f) => !existsNonEmpty(f));
ok('dist 核心产物与主题 CSS 齐全', missing.length === 0, missing.join(', '));
ok('自托管字体产物齐全（≥2 个 woff2）', fonts.length >= 2, fonts.join(', '));

// 3. 许可与声明
const licenseText = fs.readFileSync(path.join(ROOT, 'LICENSE'), 'utf8');
const notice = fs.readFileSync(path.join(ROOT, 'NOTICE'), 'utf8');
ok(
  'LICENSE 为 LiuFenCN NonCommercial Attribution 1.0 且 package.json 协议一致',
  pkg.license === 'LicenseRef-LiuFenCN-NonCommercial-1.0' &&
    /LiuFenCN NonCommercial Attribution License 1\.0/.test(licenseText) &&
    /PolyForm Noncommercial License 1\.0\.0/.test(licenseText) &&
    existsNonEmpty('LICENSE.zh-CN.md') && existsNonEmpty('COMMERCIAL.md') && existsNonEmpty('LICENSE-CHANGE.md')
);
const noticeProblems = [];
for (const kw of ['LiuFenCN NonCommercial Attribution License 1.0', 'Web Awesome', 'Lucide', 'SIL Open Font License']) {
  if (!notice.includes(kw)) noticeProblems.push(kw);
}
ok('NOTICE 保留新许可与第三方许可声明', noticeProblems.length === 0, noticeProblems.join(', '));

console.log(`\n发布预检：通过 ${passed} 项，失败 ${failures.length} 项（版本 ${version}${tag ? '，tag ' + tag : ''}）`);
if (failures.length) {
  for (const f of failures) console.error(`  ✗ ${f.name}${f.detail ? ' — ' + f.detail : ''}`);
  process.exit(1);
}