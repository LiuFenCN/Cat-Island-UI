// Cat Island UI · axe 无障碍自动扫描（零依赖 CDP + axe-core）
// 覆盖：11 个真实页面 × 5 套主题 × 亮/暗（110 次扫描）
// 门槛：serious / critical 违规为 0；minor / moderate 只汇报不拦门禁
// 用法：npm run axe（可用 EDGE_PATH、CATHI_AXE_PORT、CATHI_BASE_URL、
//       CATHI_AXE_PAGES=index,release CATHI_AXE_THEMES=cozy,rhine 做局部扫描）
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PORT = Number(process.env.CATHI_AXE_PORT || 4184);
const BASE = process.env.CATHI_BASE_URL || `http://127.0.0.1:${PORT}`;
const OUT_DIR = path.join(ROOT, '.trash_tmp', 'axe');
fs.mkdirSync(OUT_DIR, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const PAGES = [
  { id: 'index', file: 'index.html' },
  { id: 'components', file: 'components.html' },
  { id: 'dashboard', file: 'dashboard.html' },
  { id: 'form-long', file: 'form-long.html' },
  { id: 'settings', file: 'settings.html' },
  { id: 'login', file: 'login.html' },
  { id: 'table', file: 'table.html' },
  { id: 'dialog-flow', file: 'dialog-flow.html' },
  { id: 'release', file: 'release.html' },
  { id: 'poster', file: 'poster.html' },
  { id: 'game', file: 'game.html' },
];
const THEMES = ['cozy', 'aqua', 'lumen', 'crisp', 'rhine'];
const MODES = ['light', 'dark'];
const pageFilter = (process.env.CATHI_AXE_PAGES || '').split(',').map((s) => s.trim()).filter(Boolean);
const themeFilter = (process.env.CATHI_AXE_THEMES || '').split(',').map((s) => s.trim()).filter(Boolean);
const pageList = PAGES.filter((p) => !pageFilter.length || pageFilter.includes(p.id));
const themeList = THEMES.filter((t) => !themeFilter.length || themeFilter.includes(t));
const axeSource = fs.readFileSync(path.join(ROOT, 'node_modules', 'axe-core', 'axe.min.js'), 'utf8');

const browserCandidates = [
  process.env.EDGE_PATH,
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
  '/usr/bin/microsoft-edge',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
  '/usr/bin/chromium-browser',
].filter(Boolean);
const BROWSER = browserCandidates.find((p) => fs.existsSync(p));
if (!BROWSER) {
  console.error('未找到 Edge/Chrome/Chromium，可用 EDGE_PATH 指定浏览器路径。');
  process.exit(1);
}

let serverProc = null;
if (!process.env.CATHI_BASE_URL) {
  serverProc = spawn(process.execPath, [path.join(ROOT, 'build', 'serve.mjs')], {
    cwd: ROOT,
    env: { ...process.env, PORT: String(PORT) },
    stdio: 'ignore',
  });
}
async function waitServer() {
  for (let i = 0; i < 80; i++) {
    try {
      const r = await fetch(BASE + '/playground/');
      if (r.ok) return;
    } catch (e) {
      /* 继续等 */
    }
    await sleep(150);
  }
  throw new Error('预览服务不可达：' + BASE);
}

let ws;
let proc;
const userDir = fs.mkdtempSync(path.join(os.tmpdir(), 'cathi-axe-'));
let seq = 0;
const pending = new Map();
let send;

async function launch() {
  await waitServer();
  proc = spawn(BROWSER, [
    '--headless=new',
    '--disable-gpu',
    '--no-first-run',
    '--remote-debugging-port=0',
    `--user-data-dir=${userDir}`,
    '--window-size=1440,1000',
    'about:blank',
  ], { stdio: 'ignore' });
  let dbgPort = null;
  const portFile = path.join(userDir, 'DevToolsActivePort');
  for (let i = 0; i < 120; i++) {
    if (fs.existsSync(portFile)) {
      const txt = fs.readFileSync(portFile, 'utf8').trim().split(/\r?\n/);
      if (txt[0]) { dbgPort = Number(txt[0]); break; }
    }
    await sleep(200);
  }
  if (!dbgPort) throw new Error('浏览器未返回调试端口');
  const targets = await (await fetch(`http://127.0.0.1:${dbgPort}/json/list`)).json();
  const page = targets.find((t) => t.type === 'page' && t.url === 'about:blank') || targets.find((t) => t.type === 'page');
  ws = new WebSocket(page.webSocketDebuggerUrl);
  send = (method, params = {}) => new Promise((resolve, reject) => {
    const id = ++seq;
    pending.set(id, { resolve, reject });
    ws.send(JSON.stringify({ id, method, params }));
  });
  ws.addEventListener('message', (ev) => {
    const msg = JSON.parse(ev.data);
    if (msg.id && pending.has(msg.id)) {
      const { resolve, reject } = pending.get(msg.id);
      pending.delete(msg.id);
      if (msg.error) reject(new Error(JSON.stringify(msg.error))); else resolve(msg.result);
    }
  });
  await new Promise((res, rej) => {
    ws.addEventListener('open', res, { once: true });
    ws.addEventListener('error', rej, { once: true });
  });
  await send('Page.enable');
  await send('Runtime.enable');
}

async function evaluate(expression, awaitPromise = false) {
  const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise });
  if (r.exceptionDetails) {
    throw new Error((r.exceptionDetails.exception?.description || r.exceptionDetails.text) + ' :: ' + expression.slice(0, 120));
  }
  return r.result.value;
}

async function waitReady() {
  let st = null;
  for (let i = 0; i < 100; i++) {
    await sleep(200);
    try {
      st = await evaluate(`(() => {
        const tags = new Set([...document.querySelectorAll('*')].map((e) => e.tagName.toLowerCase()).filter((t) => t.startsWith('wa-')));
        return { ready: document.readyState, missing: [...tags].filter((t) => !customElements.get(t)) };
      })()`);
    } catch (e) {
      st = null;
    }
    if (st && st.ready === 'complete' && st.missing.length === 0) break;
  }
  if (!st || st.ready !== 'complete' || st.missing.length) {
    throw new Error('页面未就绪：' + JSON.stringify(st));
  }
  await evaluate(`(window.CathiTheme ? CathiTheme.init() : Promise.resolve()).then(() => true)`, true);
  // 冻结过渡与动画（含 Web Awesome 组件 shadow DOM），避免在主题/明暗切换的中间帧上做颜色对比度采样（工具层稳定性，不影响业务样式）
  await evaluate(`(() => {
    if (document.getElementById('cathi-axe-freeze')) return true;
    const css = '*,*::before,*::after{transition-duration:0ms!important;animation-duration:0ms!important;animation-delay:0ms!important;}';
    const s = document.createElement('style');
    s.id = 'cathi-axe-freeze';
    s.textContent = css;
    document.head.appendChild(s);
    const seen = new Set();
    const walk = (root) => {
      if (!root || seen.has(root)) return;
      seen.add(root);
      if (root !== document && root.nodeType === 11) {
        const inner = document.createElement('style');
        inner.textContent = css;
        root.appendChild(inner);
      }
      const els = root.querySelectorAll ? root.querySelectorAll('*') : [];
      els.forEach((el) => { if (el.shadowRoot) walk(el.shadowRoot); });
    };
    walk(document);
    return true;
  })()`);
  await sleep(250);
}

const report = {
  generatedAt: new Date().toISOString(),
  standard: 'WCAG 2.2 AA (axe-core default rules)',
  pages: pageList.map((p) => p.id),
  themes: themeList,
  modes: MODES,
  scans: [],
  summary: { totalScans: 0, seriousCritical: 0, moderate: 0, minor: 0, byRule: {} },
};
const seen = new Set();
const severe = [];
let failed = false;

try {
  await launch();
  for (const page of pageList) {
    await send('Page.navigate', { url: `${BASE}/playground/${page.file}` });
    await waitReady();
    await evaluate(axeSource);
    for (const theme of themeList) {
      for (const mode of MODES) {
        await evaluate(`CathiTheme.set({ theme: ${JSON.stringify(theme)}, mode: ${JSON.stringify(mode)} })`, true);
        await sleep(260);
        const res = await evaluate(`axe.run(document, { resultTypes: ['violations'] }).then((r) => r.violations.map((v) => ({
          id: v.id, impact: v.impact, help: v.help, helpUrl: v.helpUrl,
          nodes: v.nodes.slice(0, 8).map((n) => ({ target: n.target, html: (n.html || '').slice(0, 180), failureSummary: n.failureSummary }))
        })))`, true);
        const counts = { serious: 0, critical: 0, moderate: 0, minor: 0 };
        for (const v of res) {
          const impact = v.impact || 'minor';
          counts[impact] = (counts[impact] || 0) + 1;
          report.summary.byRule[v.id] = (report.summary.byRule[v.id] || 0) + 1;
          if (impact === 'serious' || impact === 'critical') {
            report.summary.seriousCritical += 1;
            const key = `${v.id}|${v.help}|${JSON.stringify(v.nodes[0]?.target)}`;
            if (!seen.has(key)) {
              seen.add(key);
              severe.push({
                page: page.id,
                theme,
                mode,
                rule: v.id,
                impact,
                help: v.help,
                helpUrl: v.helpUrl,
                nodes: v.nodes.slice(0, 3),
              });
            }
          } else if (impact === 'moderate') {
            report.summary.moderate += 1;
          } else {
            report.summary.minor += 1;
          }
        }
        report.summary.totalScans += 1;
        report.scans.push({ page: page.id, theme, mode, violations: res.length, counts });
        const bad = counts.serious + counts.critical;
        console.log(`${bad ? '✗' : '✓'} ${page.id} · ${theme}/${mode} — ${res.length} 类违规（serious ${counts.serious} / critical ${counts.critical} / moderate ${counts.moderate} / minor ${counts.minor}）`);
        for (const v of res.filter((x) => x.impact === 'serious' || x.impact === 'critical')) {
          console.log(`    · [${v.impact}] ${v.id} — ${v.help} @ ${v.nodes[0]?.target?.join(' ') || ''}`);
        }
      }
    }
  }
} catch (e) {
  failed = true;
  console.error('axe 扫描异常：' + (e && e.stack || e));
} finally {
  try { ws && ws.close(); } catch {}
  try { proc && proc.kill(); } catch {}
  try { serverProc && serverProc.kill(); } catch {}
}

fs.writeFileSync(path.join(OUT_DIR, 'report.json'), JSON.stringify({ ...report, severe }, null, 2));
if (severe.length) {
  fs.writeFileSync(path.join(OUT_DIR, 'violations.json'), JSON.stringify(severe, null, 2));
}
console.log(`\n合计 ${report.summary.totalScans} 次扫描：serious/critical ${report.summary.seriousCritical}，moderate ${report.summary.moderate}，minor ${report.summary.minor}；报告：.trash_tmp/axe/report.json`);
if (report.summary.seriousCritical > 0) {
  console.log(`发现 ${severe.length} 类严重/关键问题，明细：.trash_tmp/axe/violations.json`);
}
if (failed || report.summary.seriousCritical > 0) process.exit(1);