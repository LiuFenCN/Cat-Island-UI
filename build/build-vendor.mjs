// 把预览/零构建接入用到的 Web Awesome 子集打成单文件：
// - dist/vendor/webawesome.js  （ESM，仅包含下列组件及其依赖）
// - dist/vendor/webawesome.css （官方样式 + 默认主题，@import 全部内联）
// 有打包工具（Vite/Webpack/Rspack 等）的业务项目无需本产物，直接从 npm 按需 import 即可。
import * as esbuild from 'esbuild';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from './lib.mjs';

const COMPONENTS = [
  // 基础与表单
  'button',
  'button-group',
  'card',
  'input',
  'select',
  'option',
  'textarea',
  'switch',
  'checkbox',
  'checkbox-group',
  'radio',
  'radio-group',
  'slider',
  'number-input',
  'time-input',
  'tag-input',
  // 展示与反馈
  'badge',
  'tag',
  'avatar',
  'callout',
  'details',
  'divider',
  'skeleton',
  'spinner',
  'progress-bar',
  'toast',
  'toast-item',
  'tooltip',
  // 导航与浮层
  'tab-group',
  'tab',
  'tab-panel',
  'breadcrumb',
  'breadcrumb-item',
  'pagination',
  'dropdown',
  'dropdown-item',
  'popover',
  'dialog',
  'drawer',
  'accordion',
  'accordion-item',
];

const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'node_modules/@awesome.me/webawesome/package.json'), 'utf8'));
const banner = `/*! Web Awesome Core ${pkg.version} subset (MIT) — https://webawesome.com/license */`;

const outDir = path.join(ROOT, 'dist', 'vendor');
fs.mkdirSync(outDir, { recursive: true });

const jsEntry = COMPONENTS.map(
  (name) => `import '@awesome.me/webawesome/dist/components/${name}/${name}.js';`
).join('\n');

await esbuild.build({
  stdin: {
    contents: jsEntry,
    resolveDir: ROOT,
    sourcefile: 'cathi-vendor-entry.js',
    loader: 'js',
  },
  bundle: true,
  format: 'esm',
  target: ['chrome105', 'safari16', 'firefox110', 'edge105'],
  minify: true,
  treeShaking: true,
  legalComments: 'inline',
  banner: { js: banner },
  outfile: path.join(outDir, 'webawesome.js'),
  logLevel: 'warning',
});

await esbuild.build({
  entryPoints: [path.join(ROOT, 'node_modules/@awesome.me/webawesome/dist/styles/webawesome.css')],
  bundle: true,
  minify: true,
  target: ['chrome105', 'safari16', 'firefox110', 'edge105'],
  legalComments: 'inline',
  banner: { css: banner },
  loader: { '.woff2': 'file', '.woff': 'file', '.ttf': 'file', '.svg': 'dataurl', '.png': 'dataurl' },
  outfile: path.join(outDir, 'webawesome.css'),
  logLevel: 'warning',
});

const kb = (f) => (fs.statSync(path.join(outDir, f)).size / 1024).toFixed(1);
console.log(`✓ 已打包 Web Awesome 子集（${COMPONENTS.length} 个组件）：webawesome.js ${kb('webawesome.js')} KB，webawesome.css ${kb('webawesome.css')} KB`);