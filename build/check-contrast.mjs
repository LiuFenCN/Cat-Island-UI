import { loadThemes, readJson, validateTheme, contrastMatrix } from './lib.mjs';

const primitives = readJson('tokens/primitives.json');
const schema = readJson('tokens/schema.json');
const themes = loadThemes();

let schemaFailed = false;
for (const t of themes) {
  const errs = validateTheme(t, primitives, schema);
  if (errs.length) {
    schemaFailed = true;
    for (const e of errs) console.error('✗ ' + e);
  }
}
if (schemaFailed) {
  console.error('\n令牌结构校验失败，先修令牌再验对比度。');
  process.exit(1);
}

let failed = 0;
let total = 0;
for (const theme of themes) {
  const rows = contrastMatrix(theme, primitives, schema);
  total += rows.length;
  const bad = rows.filter((r) => !r.pass);
  console.log(`\n== ${theme.id} · ${theme.meta.name} ==`);
  for (const mode of ['light', 'dark']) {
    const modeRows = rows.filter((r) => r.mode === mode);
    console.log(`  [${mode}] ${modeRows.length} 项，失败 ${modeRows.filter((r) => !r.pass).length} 项`);
  }
  if (bad.length) {
    for (const r of bad) {
      const ratio = r.ratio === null ? '无法解析/非不透明' : r.ratio.toFixed(2) + ':1';
      console.log(`    ✗ ${r.mode} · ${r.pair}：${ratio}（要求 ≥ ${r.min}:1）`);
    }
    failed += bad.length;
  } else {
    console.log('    ✓ 全部通过');
  }
}
console.log(`\n合计 ${themes.length} 套主题 / ${total} 项断言，失败 ${failed} 项。`);
process.exit(failed ? 1 : 0);