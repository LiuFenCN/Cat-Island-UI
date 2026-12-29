import fs from 'node:fs';
import path from 'node:path';
import { ROOT, readJson, loadThemes } from './lib.mjs';

const primitives = readJson('tokens/primitives.json');
const schema = readJson('tokens/schema.json');
const themes = loadThemes();

let errors = [];
const err = (m) => errors.push(m);

// ---------- 1. 汇总所有合法令牌名 ----------
const known = new Set();
for (const k of Object.keys(primitives.space)) known.add(`--cathi-space-${k}`);
for (const role of primitives.textRoleOrder) {
  for (const part of ['size', 'line', 'weight', 'tracking', 'case']) known.add(`--cathi-text-${role}-${part}`);
}
for (const k of Object.keys(primitives.border)) known.add(`--cathi-border-${k}`);
for (const k of Object.keys(primitives.focus)) known.add(`--cathi-focus-${k}`);
for (const k of Object.keys(primitives.layers)) known.add(`--cathi-layer-${k}`);
for (const k of Object.keys(primitives.radiusInvariants)) known.add(`--cathi-radius-${k}`);
for (const s of ['xs', 'sm', 'md', 'lg']) {
  known.add(`--cathi-control-font-${s}`);
  known.add(`--cathi-control-icon-${s}`);
}
known.add('--cathi-control-gap');
for (const role of schema.colorRoles) known.add(`--cathi-color-${role}`);
for (const k of ['flat', 'raised', 'overlay', 'modal', 'press']) known.add(`--cathi-shadow-${k}`);
for (const k of ['control', 'container', 'overlay', 'badge']) known.add(`--cathi-radius-${k}`);
for (const s of ['xs', 'sm', 'md', 'lg']) {
  known.add(`--cathi-control-h-${s}`);
  known.add(`--cathi-control-px-${s}`);
}
for (const k of ['pad-card', 'gap-stack', 'gap-section']) known.add(`--cathi-density-${k}`);
for (const k of ['sans', 'display', 'mono', 'meta']) known.add(`--cathi-font-${k}`);
for (const k of ['duration-fast', 'duration-normal', 'duration-slow', 'duration-slower', 'ease-standard', 'ease-enter', 'ease-exit']) {
  known.add(`--cathi-${k}`);
}
known.add('--cathi-surface-blur');
known.add('--cathi-surface-texture');
for (const k of schema.base.signature?.optional || []) known.add(`--cathi-signature-${k}`);

// ---------- 2. 校验 tokens/*.json 与主题包 ----------
const walkJson = (obj, file, trail = []) => {
  if (obj === null || typeof obj !== 'object') return;
  for (const [k, v] of Object.entries(obj)) {
    if (k.startsWith('--') && !known.has(k)) err(`[${file}] 出现未登记令牌 ${trail.concat(k).join('.')}`);
    walkJson(v, file, trail.concat(k));
  }
};
for (const f of ['tokens/schema.json', 'tokens/primitives.json']) {
  try {
    walkJson(readJson(f), f);
  } catch (e) {
    err(`[${f}] 读取失败：${e.message}`);
  }
}
for (const theme of themes) {
  const tokens = theme.tokens;
  // 主题 tokens 中自身声明的自定义令牌：检查键名能否映射到合法 --cathi-* 名
  const base = tokens.base;
  for (const k of Object.keys(base.radius || {})) {
    if (!known.has(`--cathi-radius-${k}`)) err(`[themes/${theme.id}] 未登记 radius.${k}`);
  }
  for (const k of Object.keys(base.density || {})) {
    if (!known.has(`--cathi-density-${k}`)) err(`[themes/${theme.id}] 未登记 density.${k}`);
  }
  for (const k of Object.keys(base.motion || {})) {
    if (!known.has(`--cathi-${k}`)) err(`[themes/${theme.id}] 未登记 motion.${k}`);
  }
  for (const mode of ['light', 'dark']) {
    for (const k of Object.keys(tokens.modes[mode].shadow || {})) {
      if (!known.has(`--cathi-shadow-${k}`)) err(`[themes/${theme.id}] 未登记 shadow.${k}`);
    }
  }
  const style = theme.meta.slots && Object.keys(theme.meta.slots).length ? '' : '';
  void style;
}

// ---------- 3. 校验 css/*.css（组件只写语义层） ----------
const cssDir = path.join(ROOT, 'css');
const cssFiles = [];
const collectCss = (dir) => {
  if (!fs.existsSync(dir)) return;
  for (const d of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, d.name);
    if (d.isDirectory()) collectCss(p);
    else if (d.name.endsWith('.css')) cssFiles.push(p);
  }
};
collectCss(cssDir);

const stripComments = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '');
for (const abs of cssFiles) {
  const rel = path.relative(ROOT, abs).replace(/\\/g, '/');
  const raw = fs.readFileSync(abs, 'utf8');
  const src = stripComments(raw);

  if (/#[0-9a-fA-F]{3,8}\b/.test(src)) err(`[${rel}] 出现写死 hex 颜色`);
  if (/\b(?:rgb|rgba|hsl|hsla|oklch|oklab|lab|lch)\(/i.test(src)) err(`[${rel}] 出现写死颜色函数（应使用令牌 / var）`);
  if (/!important/.test(src)) err(`[${rel}] 禁止 !important`);
  if (/\.cathi-theme-|\[data-cathi-theme/.test(src)) err(`[${rel}] 禁止按主题名写样式覆盖`);
  if (/\bz-index\s*:\s*\d/.test(src)) err(`[${rel}] 禁止写死 z-index（使用 --cathi-layer-*）`);

  // 裸 px 白名单：0px / 1px（发丝线）；其余必须走令牌
  const pxMatches = [...src.matchAll(/(?<![\w.-])(\d*\.?\d+)px\b/g)];
  for (const m of pxMatches) {
    if (m[1] !== '0' && m[1] !== '1') err(`[${rel}] 出现标尺外 px：${m[0]}`);
  }
  // 禁止写死圆角 / 时长
  if (/border-radius\s*:\s*\d/.test(src)) err(`[${rel}] 禁止写死圆角数值`);
  if (/(?:transition|animation)[^;]*\b\d+m?s\b/.test(src)) err(`[${rel}] 禁止写死动效时长`);

  // 引用的 --cathi-* 必须已登记
  const refs = [...src.matchAll(/var\(\s*(--cathi-[a-z0-9-]+)/g)];
  for (const m of refs) {
    if (!known.has(m[1])) err(`[${rel}] 引用了未登记令牌 ${m[1]}`);
  }
}

// ---------- 4. 校验 dist/themes/*.css 只输出变量 ----------
const distThemes = path.join(ROOT, 'dist', 'themes');
if (fs.existsSync(distThemes)) {
  for (const f of fs.readdirSync(distThemes).filter((n) => n.endsWith('.css'))) {
    const rel = `dist/themes/${f}`;
    const raw = fs.readFileSync(path.join(distThemes, f), 'utf8');
    const src = stripComments(raw);
    const declLines = src
      .split('\n')
      .map((l) => l.trim())
      .filter((l) => l && !l.startsWith('@') && l !== '}' && !l.endsWith('{') && !l.endsWith(','));
    for (const l of declLines) {
      if (!/^(--[a-z0-9-]+:|color-scheme:)/.test(l)) {
        err(`[${rel}] 主题 CSS 只允许输出自定义属性与 color-scheme，发现：${l.slice(0, 60)}`);
        break;
      }
    }
    // 生成的主题里用到的 --cathi-* 必须已登记
    for (const m of src.matchAll(/var\(\s*(--cathi-[a-z0-9-]+)/g)) {
      if (!known.has(m[1])) err(`[${rel}] 引用了未登记令牌 ${m[1]}`);
    }
  }
}

if (errors.length) {
  console.error(`✗ 令牌 lint 失败 ${errors.length} 项：`);
  for (const e of errors) console.error('  - ' + e);
  process.exit(1);
}
console.log(`✓ 令牌 lint 通过：${cssFiles.length} 个样式文件、${themes.length} 套主题，令牌引用全部合法。`);