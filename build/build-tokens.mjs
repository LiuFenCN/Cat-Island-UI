import fs from 'node:fs';
import path from 'node:path';
import {
  ROOT,
  loadThemes,
  readJson,
  writeFile,
  validateTheme,
  parseColor,
  bestOn,
} from './lib.mjs';

const primitives = readJson('tokens/primitives.json');
const schema = readJson('tokens/schema.json');
const themes = loadThemes();

// ---------- 1. 校验 ----------
let failed = false;
for (const t of themes) {
  const errs = validateTheme(t, primitives, schema);
  if (errs.length) {
    failed = true;
    for (const e of errs) console.error('✗ ' + e);
  }
}
if (failed) {
  console.error('\n令牌校验失败，构建中止。');
  process.exit(1);
}

// ---------- 2. dist/cathi-tokens.css（不变量） ----------
const lines = [];
lines.push('/* 由 build/build-tokens.mjs 生成，勿手改。 */');
lines.push('/* Cat Island UI v4 · 基础令牌（不随主题变） */');
lines.push(':root {');
const spaceOrder = ['3xs', '2xs', 'xs', 'sm', 'md', 'lg', 'xl', '2xl', '3xl', '4xl'];
for (const k of spaceOrder) lines.push(`  --cathi-space-${k}: ${primitives.space[k]};`);
lines.push('');
for (const role of primitives.textRoleOrder) {
  const t = primitives.text[role];
  lines.push(`  --cathi-text-${role}-size: ${t.size};`);
  lines.push(`  --cathi-text-${role}-line: ${t.line};`);
  lines.push(`  --cathi-text-${role}-weight: ${t.weight};`);
  lines.push(`  --cathi-text-${role}-tracking: 0;`);
  lines.push(`  --cathi-text-${role}-case: none;`);
}
lines.push('');
lines.push(`  --cathi-border-hairline: ${primitives.border.hairline};`);
lines.push(`  --cathi-border-emphasis: ${primitives.border.emphasis};`);
lines.push(`  --cathi-focus-width: ${primitives.focus.width};`);
lines.push(`  --cathi-focus-offset: ${primitives.focus.offset};`);
lines.push('');
for (const [k, v] of Object.entries(primitives.layers)) lines.push(`  --cathi-layer-${k}: ${v};`);
lines.push('');
for (const [k, v] of Object.entries(primitives.radiusInvariants)) lines.push(`  --cathi-radius-${k}: ${v};`);
lines.push('');
for (const size of ['xs', 'sm', 'md', 'lg']) {
  const role = primitives.control.fontRole[size];
  lines.push(`  --cathi-control-font-${size}: var(--cathi-text-${role}-size);`);
  lines.push(`  --cathi-control-icon-${size}: ${primitives.control.icon[size]};`);
}
lines.push(`  --cathi-control-gap: ${primitives.control.gap};`);
lines.push('}');
writeFile('dist/cathi-tokens.css', lines.join('\n') + '\n');

// ---------- 3. 主题 CSS ----------
function effectiveTypography(base) {
  const ty = base.typography || {};
  const weights = {};
  const tracking = {};
  const textCase = {};
  for (const role of primitives.textRoleOrder) {
    weights[role] = ty.weights?.[role] ?? primitives.text[role].weight;
    tracking[role] = ty.tracking?.[role] ?? '0';
    textCase[role] = ty.case?.[role] ?? 'none';
  }
  return { weights, tracking, case: textCase };
}

function cathiVars(theme, mode) {
  const base = theme.tokens.base;
  const m = theme.tokens.modes[mode];
  const ty = effectiveTypography(base);
  const out = [];
  const line = (s) => out.push(s);

  // 颜色
  for (const [role, value] of Object.entries(m.color)) {
    line(`  --cathi-color-${role}: ${value};`);
  }
  line('');
  // 阴影
  for (const [k, v] of Object.entries(m.shadow)) line(`  --cathi-shadow-${k}: ${v};`);
  line('');
  // 圆角
  for (const [k, v] of Object.entries(base.radius)) line(`  --cathi-radius-${k}: ${v};`);
  line('');
  // 控件高度与内边距
  for (const s of ['xs', 'sm', 'md', 'lg']) {
    line(`  --cathi-control-h-${s}: ${base.control.h[s]};`);
    line(`  --cathi-control-px-${s}: ${base.control.px[s]};`);
  }
  line('');
  // 密度
  for (const [k, v] of Object.entries(base.density)) line(`  --cathi-density-${k}: ${v};`);
  line('');
  // 字体
  line(`  --cathi-font-sans: ${base.typography['font-sans']};`);
  line(`  --cathi-font-display: ${base.typography['font-display']};`);
  line(`  --cathi-font-mono: ${base.typography['font-mono']};`);
  line(`  --cathi-font-meta: ${base.typography['font-meta'] ?? 'var(--cathi-font-sans)'};`);
  for (const role of primitives.textRoleOrder) {
    line(`  --cathi-text-${role}-weight: ${ty.weights[role]};`);
    line(`  --cathi-text-${role}-tracking: ${ty.tracking[role]};`);
    line(`  --cathi-text-${role}-case: ${ty.case[role]};`);
  }
  line('');
  // 动效
  for (const [k, v] of Object.entries(base.motion)) {
    if (k.startsWith('duration-')) line(`  --cathi-${k}: ${v};`);
    if (k.startsWith('ease-')) line(`  --cathi-${k}: ${v};`);
  }
  line('');
  // 表面材质
  line(`  --cathi-surface-blur: ${base.surface.blur ?? '0px'};`);
  line(`  --cathi-surface-texture: ${m.surface?.texture ?? base.surface.texture ?? 'none'};`);
  line('');
  // 组件人格签名（装饰/构件层，驱动组件在同一个结构下呈现不同风格）
  const sig = base.signature || {};
  const sigDefaults = {
    'layout': 'journal',
    'panel-fill': 'var(--cathi-color-bg-surface)',
    'panel-clip': 'none',
    'panel-mark': 'none',
    'panel-border-width': 'var(--cathi-border-hairline)',
    'panel-shadow': 'none',
    'button-mark': 'none',
    'button-shadow': 'none',
    'button-shadow-hover': sig['button-shadow'] ?? 'none',
    'button-shadow-active': sig['button-shadow'] ?? 'none',
    'button-hover': 'none',
    'button-active': 'none',
    'button-case': 'none',
    'button-tracking': '0',
    'field-accent': 'none',
    'field-border-width': 'var(--cathi-border-hairline)',
    'badge-case': 'none',
    'badge-tracking': '0',
    'heading-rule': '0',
    'heading-pad': '0',
    'heading-color': 'var(--cathi-color-action-primary-bg)',
  };
  for (const [k, def] of Object.entries(sigDefaults)) {
    line(`  --cathi-signature-${k}: ${sig[k] ?? def};`);
  }
  return out;
}

function waBridge(theme, mode) {
  const base = theme.tokens.base;
  const c = theme.tokens.modes[mode].color;
  const out = [];
  const v = (name, value) => out.push(`  ${name}: ${value};`);
  const cv = (role) => `var(--cathi-color-${role})`;

  // 基础语义
  v('--wa-color-surface-default', cv('bg-surface'));
  v('--wa-color-surface-raised', cv('bg-surface'));
  v('--wa-color-surface-lowered', cv('bg-sunken'));
  v('--wa-color-surface-border', cv('border-default'));
  v('--wa-color-text-normal', cv('text-primary'));
  v('--wa-color-text-quiet', cv('text-secondary'));
  v('--wa-color-text-link', cv('text-link'));
  v('--wa-color-overlay-modal', cv('overlay'));
  v('--wa-color-overlay-media', 'color-mix(in srgb, var(--cathi-color-bg-inverse) 78%, transparent)');
  v('--wa-color-overlay-inline', cv('state-hover-bg'));
  v('--wa-color-shadow', 'color-mix(in srgb, var(--cathi-color-bg-inverse) 26%, transparent)');
  v('--wa-color-focus', cv('focus-ring'));
  out.push('');

  // 变体映射
  const solidOn = (role) => {
    const parsed = parseColor(c[role]);
    return parsed ? bestOn(parsed) : '#ffffff';
  };
  const variants = {
    neutral: {
      'fill-loud': cv('bg-inverse'),
      'on-loud': cv('text-inverse'),
      'fill-normal': cv('bg-muted'),
      'on-normal': cv('text-primary'),
      'fill-quiet': cv('bg-muted'),
      'on-quiet': cv('text-primary'),
      'border-loud': cv('action-neutral-border'),
      'border-normal': cv('border-default'),
      'border-quiet': cv('border-subtle'),
    },
    brand: {
      'fill-loud': cv('action-primary-bg'),
      'on-loud': cv('action-primary-fg'),
      'fill-normal': cv('action-primary-soft-bg'),
      'on-normal': cv('action-primary-soft-fg'),
      'fill-quiet': cv('action-primary-soft-bg'),
      'on-quiet': cv('action-primary-soft-fg'),
      'border-loud': cv('action-primary-bg'),
      'border-normal': cv('action-primary-bg'),
      'border-quiet': cv('action-primary-soft-bg'),
    },
    danger: {
      'fill-loud': cv('action-danger-bg'),
      'on-loud': cv('action-danger-fg'),
      'fill-normal': cv('action-danger-soft-bg'),
      'on-normal': cv('action-danger-soft-fg'),
      'fill-quiet': cv('action-danger-soft-bg'),
      'on-quiet': cv('action-danger-soft-fg'),
      'border-loud': cv('action-danger-bg'),
      'border-normal': cv('border-invalid'),
      'border-quiet': cv('action-danger-soft-bg'),
    },
  };
  for (const st of ['success', 'warning', 'info']) {
    variants[st] = {
      'fill-loud': cv(`status-${st}-fg`),
      'on-loud': solidOn(`status-${st}-fg`),
      'fill-normal': cv(`status-${st}-soft-bg`),
      'on-normal': cv(`status-${st}-fg`),
      'fill-quiet': cv(`status-${st}-soft-bg`),
      'on-quiet': cv(`status-${st}-fg`),
      'border-loud': cv(`status-${st}-border`),
      'border-normal': cv(`status-${st}-border`),
      'border-quiet': cv(`status-${st}-soft-bg`),
    };
  }
  for (const [variant, map] of Object.entries(variants)) {
    for (const [slot, value] of Object.entries(map)) {
      v(`--wa-color-${variant}-${slot}`, value);
    }
  }
  out.push('');
  // 全局默认（neutral）
  for (const kind of ['fill', 'on', 'border']) {
    for (const tone of ['loud', 'normal', 'quiet']) {
      v(`--wa-color-${kind}-${tone}`, `var(--wa-color-neutral-${kind}-${tone})`);
    }
  }
  out.push('');

  // 字体
  v('--wa-font-family-body', 'var(--cathi-font-sans)');
  v('--wa-font-family-heading', 'var(--cathi-font-display)');
  v('--wa-font-family-code', 'var(--cathi-font-mono)');
  v('--wa-font-family-longform', 'var(--cathi-font-sans)');
  v('--wa-font-weight-normal', '400');
  v('--wa-font-weight-semibold', '600');
  v('--wa-font-weight-bold', '700');
  v('--wa-font-weight-body', 'var(--cathi-text-body-weight)');
  v('--wa-font-weight-heading', 'var(--cathi-text-heading-weight)');
  v('--wa-font-weight-action', 'var(--cathi-text-label-weight)');
  v('--wa-font-weight-code', '400');
  v('--wa-font-weight-longform', 'var(--cathi-text-body-weight)');
  out.push('');

  // 形状 / 描边
  v('--wa-border-style', 'solid');
  v('--wa-border-width-s', 'var(--cathi-border-hairline)');
  v('--wa-border-width-m', 'var(--cathi-border-emphasis)');
  v('--wa-border-width-l', 'var(--cathi-border-emphasis)');
  v('--wa-border-radius-s', 'var(--cathi-radius-badge)');
  v('--wa-border-radius-m', 'var(--cathi-radius-control)');
  v('--wa-border-radius-l', 'var(--cathi-radius-container)');
  v('--wa-border-radius-pill', 'var(--cathi-radius-pill)');
  v('--wa-panel-border-radius', 'var(--cathi-radius-container)');
  v('--wa-panel-border-width', 'var(--cathi-border-hairline)');
  v('--wa-panel-border-style', 'solid');
  out.push('');

  // 表单
  v('--wa-form-control-background-color', cv('bg-surface'));
  v('--wa-form-control-border-color', cv('border-control'));
  v('--wa-form-control-border-style', 'solid');
  v('--wa-form-control-border-width', 'var(--cathi-border-hairline)');
  v('--wa-form-control-border-radius', 'var(--cathi-radius-control)');
  v('--wa-form-control-activated-color', cv('action-primary-bg'));
  v('--wa-form-control-label-color', cv('text-primary'));
  v('--wa-form-control-label-font-weight', 'var(--cathi-text-label-weight)');
  v('--wa-form-control-label-line-height', 'var(--cathi-text-label-line)');
  v('--wa-form-control-value-color', cv('text-primary'));
  v('--wa-form-control-value-font-weight', 'var(--cathi-text-body-weight)');
  v('--wa-form-control-value-line-height', 'var(--cathi-text-body-line)');
  v('--wa-form-control-value-font-size', 'var(--cathi-text-body-size)');
  v('--wa-form-control-hint-color', cv('text-secondary'));
  v('--wa-form-control-hint-font-weight', 'var(--cathi-text-caption-weight)');
  v('--wa-form-control-hint-line-height', 'var(--cathi-text-caption-line)');
  v('--wa-form-control-hint-font-size', 'var(--cathi-text-caption-size)');
  v('--wa-form-control-placeholder-color', cv('text-tertiary'));
  v('--wa-form-control-height', 'var(--cathi-control-h-md)');
  v('--wa-form-control-padding-inline', 'var(--cathi-control-px-md)');
  out.push('');

  // 间距
  v('--wa-space-3xs', 'var(--cathi-space-3xs)');
  v('--wa-space-2xs', 'var(--cathi-space-2xs)');
  v('--wa-space-xs', 'var(--cathi-space-xs)');
  v('--wa-space-s', 'var(--cathi-space-sm)');
  v('--wa-space-m', 'var(--cathi-space-md)');
  v('--wa-space-l', 'var(--cathi-space-xl)');
  v('--wa-space-xl', 'var(--cathi-space-2xl)');
  v('--wa-space-2xl', 'var(--cathi-space-2xl)');
  v('--wa-space-3xl', 'var(--cathi-space-3xl)');
  v('--wa-space-4xl', 'var(--cathi-space-4xl)');
  out.push('');

  // 阴影
  v('--wa-shadow-s', 'var(--cathi-shadow-raised)');
  v('--wa-shadow-m', 'var(--cathi-shadow-overlay)');
  v('--wa-shadow-l', 'var(--cathi-shadow-modal)');
  out.push('');

  // 焦点 / 动效 / 按钮按压签名
  v('--wa-focus-ring-style', 'solid');
  v('--wa-focus-ring-width', 'var(--cathi-focus-width)');
  v('--wa-focus-ring-offset', 'var(--cathi-focus-offset)');
  v('--wa-transition-fast', 'var(--cathi-duration-fast)');
  v('--wa-transition-normal', 'var(--cathi-duration-normal)');
  v('--wa-transition-slow', 'var(--cathi-duration-slow)');
  v('--wa-transition-easing', 'var(--cathi-ease-standard)');
  v('--wa-button-transform-hover', 'var(--cathi-signature-button-hover)');
  v('--wa-button-transform-active', 'var(--cathi-signature-button-active)');
  return out;
}

function block(selectors, theme, mode) {
  const out = [];
  out.push(`${selectors.join(',\n')} {`);
  out.push(`  color-scheme: ${mode};`);
  out.push(...cathiVars(theme, mode));
  out.push('');
  out.push('  /* --- Web Awesome bridge --- */');
  out.push(...waBridge(theme, mode));
  out.push('}');
  return out.join('\n');
}

const index = [];
for (const theme of themes) {
  const id = theme.id;
  const out = [];
  out.push('/* 由 build/build-tokens.mjs 生成，勿手改。 */');
  out.push(`/* 主题：${theme.meta.name} (${id}) v${theme.meta.version} */`);
  out.push('');

  const isDefault = id === 'cozy';
  const lightSel = isDefault
    ? [':root:not([data-cathi-theme])', `:root[data-cathi-theme="${id}"]:not([data-cathi-mode="dark"])`]
    : [` :root[data-cathi-theme="${id}"]:not([data-cathi-mode="dark"])`.trim()];
  const darkSel = isDefault
    ? [':root:not([data-cathi-theme])[data-cathi-mode="dark"]', `:root[data-cathi-theme="${id}"][data-cathi-mode="dark"]`]
    : [` :root[data-cathi-theme="${id}"][data-cathi-mode="dark"]`.trim()];
  const sysSel = isDefault
    ? [':root:not([data-cathi-theme])[data-cathi-mode="system"]', `:root[data-cathi-theme="${id}"][data-cathi-mode="system"]`]
    : [` :root[data-cathi-theme="${id}"][data-cathi-mode="system"]`.trim()];

  out.push(block(lightSel, theme, 'light'));
  out.push('');
  out.push(block(darkSel, theme, 'dark'));
  out.push('');
  out.push('@media (prefers-color-scheme: dark) {');
  out.push(block(sysSel, theme, 'dark').split('\n').map((l) => (l ? '  ' + l : l)).join('\n'));
  out.push('}');
  out.push('');
  writeFile(`dist/themes/${id}.css`, out.join('\n'));

  index.push({
    id,
    name: theme.meta.name,
    description: theme.meta.description,
    version: theme.meta.version,
    axes: theme.meta.axes,
    modes: theme.meta.modes,
    default: isDefault,
  });
}

writeFile('dist/themes/index.json', JSON.stringify(index, null, 2) + '\n');

// ---------- 4. dist/tokens.json（解析后的完整令牌，供文档 / 跨端生成） ----------
const resolved = {};
for (const theme of themes) {
  const base = theme.tokens.base;
  const ty = effectiveTypography(base);
  const modes = {};
  for (const mode of ['light', 'dark']) {
    const m = theme.tokens.modes[mode];
    const flat = {};
    for (const [k, v] of Object.entries(m.color)) flat[`color.${k}`] = v;
    for (const [k, v] of Object.entries(m.shadow)) flat[`shadow.${k}`] = v;
    for (const [k, v] of Object.entries(base.radius)) flat[`radius.${k}`] = v;
    for (const s of ['xs', 'sm', 'md', 'lg']) {
      flat[`control.h.${s}`] = base.control.h[s];
      flat[`control.px.${s}`] = base.control.px[s];
      flat[`control.font.${s}`] = `var(--cathi-text-${primitives.control.fontRole[s]}-size)`;
      flat[`control.icon.${s}`] = primitives.control.icon[s];
    }
    flat['control.gap'] = primitives.control.gap;
    for (const [k, v] of Object.entries(base.density)) flat[`density.${k}`] = v;
    flat['font.sans'] = base.typography['font-sans'];
    flat['font.display'] = base.typography['font-display'];
    flat['font.mono'] = base.typography['font-mono'];
    flat['font.meta'] = base.typography['font-meta'] ?? 'var(--cathi-font-sans)';
    for (const role of primitives.textRoleOrder) {
      flat[`text.${role}.size`] = primitives.text[role].size;
      flat[`text.${role}.line`] = primitives.text[role].line;
      flat[`text.${role}.weight`] = ty.weights[role];
      flat[`text.${role}.tracking`] = ty.tracking[role];
      flat[`text.${role}.case`] = ty.case[role];
    }
    for (const k of ['duration-fast', 'duration-normal', 'duration-slow', 'duration-slower', 'ease-standard', 'ease-enter', 'ease-exit']) {
      flat[k.replace('-', '.')] = base.motion[k];
    }
    flat['surface.blur'] = base.surface.blur ?? '0px';
    flat['surface.texture'] = m.surface?.texture ?? base.surface.texture ?? 'none';
    flat['signature'] = base.signature || {};
    modes[mode] = flat;
  }
  resolved[theme.id] = {
    meta: theme.meta,
    modes,
  };
}
writeFile(
  'dist/tokens.json',
  JSON.stringify(
    {
      schema: 'cathi-resolved/1',
      primitives: {
        space: primitives.space,
        border: primitives.border,
        focus: primitives.focus,
        layers: primitives.layers,
        radius: primitives.radiusInvariants,
      },
      themes: resolved,
    },
    null,
    2
  ) + '\n'
);

// ---------- 5. 拷贝基础样式与运行时 ----------
const copy = (from, to) => {
  const src = path.join(ROOT, from);
  if (!fs.existsSync(src)) {
    console.error(`✗ 缺少源文件 ${from}`);
    process.exit(1);
  }
  writeFile(to, fs.readFileSync(src, 'utf8'));
};
copy('css/cathi.css', 'dist/cathi.css');
copy('js/theme.js', 'dist/cathi.js');

console.log(`✓ 已生成 ${themes.length} 套主题：${themes.map((t) => t.id).join(', ')}`);
console.log('  dist/cathi-tokens.css, dist/themes/*.css, dist/themes/index.json, dist/tokens.json, dist/cathi.css, dist/cathi.js');