import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

export function readJson(relPath) {
  return JSON.parse(fs.readFileSync(path.join(ROOT, relPath), 'utf8'));
}

export function writeFile(relPath, content) {
  const abs = path.join(ROOT, relPath);
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, content, 'utf8');
}

/** 读取全部主题包，cozy 永远排第一（默认主题）。 */
export function loadThemes() {
  const themesDir = path.join(ROOT, 'themes');
  const ids = fs
    .readdirSync(themesDir, { withFileTypes: true })
    .filter((d) => d.isDirectory() && fs.existsSync(path.join(themesDir, d.name, 'theme.json')))
    .map((d) => d.name);
  const themes = ids.map((id) => ({
    id,
    dir: `themes/${id}`,
    meta: readJson(`themes/${id}/theme.json`),
    tokens: readJson(`themes/${id}/tokens.json`),
  }));
  const ORDER = ['cozy', 'aqua', 'lumen', 'crisp', 'rhine'];
  themes.sort((a, b) => {
    const ia = ORDER.indexOf(a.id);
    const ib = ORDER.indexOf(b.id);
    if (ia !== -1 && ib !== -1) return ia - ib;
    if (ia !== -1) return -1;
    if (ib !== -1) return 1;
    return a.id.localeCompare(b.id);
  });
  return themes;
}

export function parseColor(value) {
  if (typeof value !== 'string') return null;
  const v = value.trim();
  const hex = v.match(/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/);
  if (hex) {
    let h = hex[1];
    if (h.length === 3) h = h.split('').map((c) => c + c).join('');
    return {
      r: parseInt(h.slice(0, 2), 16),
      g: parseInt(h.slice(2, 4), 16),
      b: parseInt(h.slice(4, 6), 16),
      a: 1,
    };
  }
  const rgb = v.match(/^rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)(?:[,/\s]+([\d.]+))?\s*\)$/i);
  if (rgb) {
    return {
      r: Number(rgb[1]),
      g: Number(rgb[2]),
      b: Number(rgb[3]),
      a: rgb[4] === undefined ? 1 : Number(rgb[4]),
    };
  }
  return null;
}

export function luminance(c) {
  const toLin = (u8) => {
    const s = u8 / 255;
    return s <= 0.04045 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * toLin(c.r) + 0.7152 * toLin(c.g) + 0.0722 * toLin(c.b);
}

/** 两个不透明颜色（或把 alpha 合成到白色底）的 WCAG 对比度；半透明色先与白色合成，仅用于参考。 */
export function contrast(fg, bg) {
  const lumA = luminance(fg);
  const lumB = luminance(bg);
  const hi = Math.max(lumA, lumB);
  const lo = Math.min(lumA, lumB);
  return (hi + 0.05) / (lo + 0.05);
}

export function isOpaque(c) {
  return c && c.a >= 0.999;
}

export function bestOn(bg) {
  const white = { r: 255, g: 255, b: 255, a: 1 };
  const ink = { r: 17, g: 17, b: 17, a: 1 };
  return contrast(white, bg) >= contrast(ink, bg) ? '#ffffff' : '#111111';
}

/** 校验单个主题包；返回错误字符串数组。 */
export function validateTheme(theme, primitives, schema) {
  const errors = [];
  const { id, meta, tokens } = theme;
  const err = (m) => errors.push(`[${id}] ${m}`);

  // theme.json
  if (meta.schema !== 'cathi-theme/1') err('theme.json schema 必须是 cathi-theme/1');
  if (meta.id !== id) err(`theme.json id (${meta.id}) 与目录名 (${id}) 不一致`);
  for (const k of ['name', 'description', 'version', 'standard']) {
    if (!meta[k]) err(`theme.json 缺字段 ${k}`);
  }
  const axes = ['color', 'shape', 'elevation', 'density', 'typography', 'motion', 'surface'];
  if (!meta.axes) err('theme.json 缺 axes');
  else {
    for (const a of axes) {
      if (!meta.axes[a]) err(`theme.json axes 缺 ${a}`);
    }
    for (const a of Object.keys(meta.axes)) {
      if (!axes.includes(a)) err(`theme.json axes 出现未知轴 ${a}`);
    }
  }
  if (!Array.isArray(meta.modes) || !meta.modes.includes('light') || !meta.modes.includes('dark')) {
    err('theme.json modes 必须包含 light 与 dark');
  }
  if (meta.slots && typeof meta.slots !== 'object') err('theme.json slots 必须是对象');
  if (meta.slots) {
    const knownSlots = {
      window: ['dots', 'plain', 'none'],
      checkbox: ['check', 'fill'],
      tabs: ['underline', 'pill', 'enclosed'],
      switch: ['knob', 'bar'],
      progress: ['solid', 'striped', 'segmented'],
    };
    for (const [comp, slotMap] of Object.entries(meta.slots)) {
      if (!knownSlots[comp]) {
        err(`theme.json slots 出现未登记组件 ${comp}`);
        continue;
      }
      for (const [slot, val] of Object.entries(slotMap || {})) {
        if (!knownSlots[comp].includes(val)) {
          err(`theme.json slots.${comp}.${slot} 取值 ${val} 不在白名单 ${knownSlots[comp].join('/')}`);
        }
      }
    }
  }

  // tokens.json
  if (tokens.schema !== 'cathi-tokens/1') err('tokens.json schema 必须是 cathi-tokens/1');
  const base = tokens.base || {};
  const bsch = schema.base;

  for (const k of Object.keys(base)) {
    if (!(k in bsch)) err(`tokens.base 出现未知分区 ${k}`);
  }
  // radius
  if (!base.radius) err('tokens.base 缺 radius');
  else {
    for (const k of bsch.radius) if (!base.radius[k]) err(`tokens.base.radius 缺 ${k}`);
    for (const k of Object.keys(base.radius)) if (!bsch.radius.includes(k)) err(`tokens.base.radius 出现未知键 ${k}`);
  }
  // control
  if (!base.control) err('tokens.base 缺 control');
  else {
    for (const axis of ['h', 'px']) {
      if (!base.control[axis]) err(`tokens.base.control 缺 ${axis}`);
      else {
        for (const s of bsch.control[axis]) if (!base.control[axis][s]) err(`tokens.base.control.${axis} 缺 ${s}`);
        for (const s of Object.keys(base.control[axis])) {
          if (!bsch.control[axis].includes(s)) err(`tokens.base.control.${axis} 出现未知尺寸 ${s}`);
        }
      }
    }
    for (const k of Object.keys(base.control)) {
      if (!['h', 'px'].includes(k)) err(`tokens.base.control 出现未知键 ${k}（icon/gap 由 primitives 提供）`);
    }
  }
  // density
  if (!base.density) err('tokens.base 缺 density');
  else {
    for (const k of bsch.density) if (!base.density[k]) err(`tokens.base.density 缺 ${k}`);
    for (const k of Object.keys(base.density)) if (!bsch.density.includes(k)) err(`tokens.base.density 出现未知键 ${k}`);
  }
  // typography
  const ty = base.typography || {};
  if (!base.typography) err('tokens.base 缺 typography');
  else {
    for (const k of Object.keys(ty)) {
      if (!bsch.typography.required.includes(k) && !bsch.typography.optional.includes(k)) {
        err(`tokens.base.typography 出现未知键 ${k}`);
      }
    }
    for (const k of bsch.typography.required) if (!ty[k]) err(`tokens.base.typography 缺 ${k}`);
    if (ty['font-meta'] !== undefined && typeof ty['font-meta'] !== 'string') {
      err('tokens.base.typography.font-meta 必须是字符串');
    }
    const roles = primitives.textRoleOrder;
    for (const mapName of ['weights', 'tracking', 'case']) {
      const m = ty[mapName];
      if (!m) continue;
      if (typeof m !== 'object') {
        err(`tokens.base.typography.${mapName} 必须是对象`);
        continue;
      }
      for (const [role, val] of Object.entries(m)) {
        if (!roles.includes(role)) err(`tokens.base.typography.${mapName} 出现未知文字角色 ${role}`);
        if (mapName === 'weights') {
          if (typeof val !== 'number' || val < 100 || val > 900 || val % 1 !== 0) {
            err(`tokens.base.typography.weights.${role} 必须是 100–900 的整数`);
          }
        } else if (mapName === 'case') {
          if (!['none', 'uppercase', 'lowercase', 'capitalize'].includes(val)) {
            err(`tokens.base.typography.case.${role} 取值 ${val} 非法`);
          }
        } else if (typeof val !== 'string') {
          err(`tokens.base.typography.tracking.${role} 必须是字符串`);
        }
      }
    }
  }
  // motion
  if (!base.motion) err('tokens.base 缺 motion');
  else {
    for (const k of bsch.motion) if (!base.motion[k]) err(`tokens.base.motion 缺 ${k}`);
    for (const k of Object.keys(base.motion)) if (!bsch.motion.includes(k)) err(`tokens.base.motion 出现未知键 ${k}`);
  }
  // surface
  if (!base.surface) err('tokens.base 缺 surface');
  else {
    for (const k of Object.keys(base.surface)) {
      if (!['blur', 'texture'].includes(k)) err(`tokens.base.surface 出现未知键 ${k}`);
    }
    if (!base.surface.blur) err('tokens.base.surface 缺 blur');
  }
  // signature（可选：组件人格令牌，全部为字符串）
  if (base.signature !== undefined) {
    if (!base.signature || typeof base.signature !== 'object' || Array.isArray(base.signature)) {
      err('tokens.base.signature 必须是对象');
    } else {
      const allowedSig = bsch.signature?.optional || [];
      for (const [k, v] of Object.entries(base.signature)) {
        if (!allowedSig.includes(k)) err(`tokens.base.signature 出现未知键 ${k}`);
        if (typeof v !== 'string' || !v.trim()) err(`tokens.base.signature.${k} 必须是非空字符串`);
      }
    }
  }

  // modes
  if (!tokens.modes) err('tokens.json 缺 modes');
  else {
    for (const k of Object.keys(tokens.modes)) {
      if (!['light', 'dark'].includes(k)) err(`tokens.modes 出现未知模式 ${k}`);
    }
    for (const mode of ['light', 'dark']) {
      const m = tokens.modes[mode];
      if (!m) {
        err(`tokens.modes 缺 ${mode}`);
        continue;
      }
      const c = m.color || {};
      for (const role of schema.colorRoles) {
        if (c[role] === undefined) err(`modes.${mode}.color 缺角色 ${role}`);
      }
      for (const role of Object.keys(c)) {
        if (!schema.colorRoles.includes(role)) err(`modes.${mode}.color 出现未登记角色 ${role}`);
        if (role !== 'overlay' && role !== 'state-hover-bg' && role !== 'state-press-bg') {
          const parsed = parseColor(c[role]);
          if (!parsed) err(`modes.${mode}.color.${role} 不是可解析的 hex/rgb 颜色：${c[role]}`);
        }
      }
      const sh = m.shadow || {};
      for (const k of schema.mode.shadow) if (sh[k] === undefined) err(`modes.${mode}.shadow 缺 ${k}`);
      for (const k of Object.keys(sh)) if (!schema.mode.shadow.includes(k)) err(`modes.${mode}.shadow 出现未知键 ${k}`);
      if (m.surface) {
        for (const k of Object.keys(m.surface)) {
          if (!['texture'].includes(k)) err(`modes.${mode}.surface 出现未知键 ${k}`);
        }
      }
    }
  }
  return errors;
}

/** 对比度检查矩阵。返回 [{theme, mode, pair, ratio, min, pass}] */
export function contrastMatrix(theme, primitives, schema) {
  const results = [];
  const push = (mode, pair, fgName, bgName, min) => {
    const colors = theme.tokens.modes[mode].color;
    const fg = parseColor(colors[fgName]);
    const bg = parseColor(colors[bgName]);
    if (!fg || !bg || !isOpaque(fg) || !isOpaque(bg)) {
      results.push({ theme: theme.id, mode, pair, ratio: null, min, pass: false });
      return;
    }
    const ratio = contrast(fg, bg);
    results.push({ theme: theme.id, mode, pair, ratio, min, pass: ratio + 1e-9 >= min });
  };

  for (const mode of ['light', 'dark']) {
    // 主文字 / 次要文字 / 三级文字 / 链接
    for (const bg of ['bg-canvas', 'bg-surface']) {
      push(mode, `text-primary on ${bg}`, 'text-primary', bg, 7);
      push(mode, `text-secondary on ${bg}`, 'text-secondary', bg, 4.5);
      push(mode, `text-tertiary on ${bg}`, 'text-tertiary', bg, 4.5);
      push(mode, `text-link on ${bg}`, 'text-link', bg, 4.5);
    }
    push(mode, 'text-inverse on bg-inverse', 'text-inverse', 'bg-inverse', 7);

    // 描边
    push(mode, 'border-default on bg-surface', 'border-default', 'bg-surface', 1.5);
    for (const bg of ['bg-canvas', 'bg-surface']) {
      push(mode, `border-control on ${bg}`, 'border-control', bg, 3);
      push(mode, `border-strong on ${bg}`, 'border-strong', bg, 3);
      push(mode, `border-invalid on ${bg}`, 'border-invalid', bg, 3);
      push(mode, `focus-ring on ${bg}`, 'focus-ring', bg, 3);
      push(mode, `border-focus on ${bg}`, 'border-focus', bg, 3);
      push(mode, `action-primary-bg on ${bg}`, 'action-primary-bg', bg, 3);
      push(mode, `action-neutral-border on ${bg}`, 'action-neutral-border', bg, 3);
      push(mode, `action-primary-soft-fg on ${bg}`, 'action-primary-soft-fg', bg, 4.5);
      push(mode, `action-danger-soft-fg on ${bg}`, 'action-danger-soft-fg', bg, 4.5);
    }

    // 主操作
    for (const st of ['action-primary-bg', 'action-primary-bg-hover', 'action-primary-bg-active']) {
      push(mode, `action-primary-fg on ${st}`, 'action-primary-fg', st, 4.5);
    }
    push(mode, 'action-primary-soft-fg on action-primary-soft-bg', 'action-primary-soft-fg', 'action-primary-soft-bg', 4.5);

    // 中性操作
    for (const st of ['action-neutral-bg', 'action-neutral-bg-hover', 'action-neutral-bg-active']) {
      push(mode, `action-neutral-fg on ${st}`, 'action-neutral-fg', st, 4.5);
    }
    push(mode, 'action-neutral-border on bg-surface', 'action-neutral-border', 'bg-surface', 3);

    // 危险操作
    for (const st of ['action-danger-bg', 'action-danger-bg-hover', 'action-danger-bg-active']) {
      push(mode, `action-danger-fg on ${st}`, 'action-danger-fg', st, 4.5);
    }
    push(mode, 'action-danger-soft-fg on action-danger-soft-bg', 'action-danger-soft-fg', 'action-danger-soft-bg', 4.5);

    // 状态
    for (const st of ['success', 'warning', 'info', 'danger']) {
      push(mode, `status-${st}-fg on soft-bg`, `status-${st}-fg`, `status-${st}-soft-bg`, 4.5);
      push(mode, `status-${st}-border on bg-surface`, `status-${st}-border`, 'bg-surface', 1.5);
    }

    // 选中 / 禁用（禁用为建议值 2.5）
    push(mode, 'state-selected-fg on state-selected-bg', 'state-selected-fg', 'state-selected-bg', 4.5);
    push(mode, 'disabled-fg on disabled-bg (建议)', 'disabled-fg', 'disabled-bg', 2.5);
  }
  return results;
}