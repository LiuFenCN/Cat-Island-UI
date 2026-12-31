// Cat Island UI · Phase 3 页面回归（零依赖，Edge/Chromium CDP）
// 覆盖：11 个预览/真实页面 × 主题切换 × 390px/320px 布局 × 表单校验 × 弹窗焦点恢复 × 表格筛选/排序/分页/空态/加载态
//       + 仪表盘时间段切换/刷新加载态 + 长表单实时完成度/校验/提交/清空 + 发布流程校验/失败重试/记录追加 + 自托管字体与 Lucide 图标精灵
//       + 海报扩展样板（明星 2:3 / 电影 3:4 / 宣传 16:9 / 商品 1:1 / 通知 4:5 五类版式 × 五主题人格）
//       + 游戏 UI 扩展样板（HUD / 技能栏 / 角色 / 背包 / 任务 / 战利品弹窗 × 五主题游戏美术与版式人格）
//       + 视觉基线像素比对（默认 tests/visual-baseline/；用 npm run verify:update-baseline 重写基线）
// 用法：npm run verify（可用环境变量 EDGE_PATH 指定浏览器、CATHI_BASE_URL 指定已启动的服务）
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { PNG } from 'pngjs';
import pixelmatch from 'pixelmatch';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT_DIR = path.join(ROOT, '.trash_tmp', 'verify');
const BASELINE_DIR = path.join(ROOT, 'tests', 'visual-baseline');
const UPDATE_BASELINE = process.argv.includes('--update-baseline');
const DIFF_THRESHOLD = 0.002; // 单张截图允许的差异像素比例上限（0.2%）
fs.mkdirSync(OUT_DIR, { recursive: true });
fs.mkdirSync(BASELINE_DIR, { recursive: true });
const PORT = Number(process.env.CATHI_VERIFY_PORT || 4183);
const BASE = process.env.CATHI_BASE_URL || `http://127.0.0.1:${PORT}`;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const results = [];
const visualResults = [];
function check(name, ok, detail) {
  results.push({ name, ok: !!ok });
  console.log(`${ok ? '✓' : '✗'} ${name}${detail !== undefined && detail !== '' ? ' — ' + (typeof detail === 'string' ? detail : JSON.stringify(detail)) : ''}`);
}

function compareBaseline(name, shotPath) {
  const basePath = path.join(BASELINE_DIR, name);
  const shotBuf = fs.readFileSync(shotPath);
  if (UPDATE_BASELINE) {
    fs.writeFileSync(basePath, shotBuf);
    visualResults.push({ name, ok: true, status: 'updated' });
    return;
  }
  if (!fs.existsSync(basePath)) {
    visualResults.push({ name, ok: false, status: 'missing' });
    return;
  }
  const baseBuf = fs.readFileSync(basePath);
  if (shotBuf.equals(baseBuf)) {
    visualResults.push({ name, ok: true, status: 'same', diffPixels: 0, ratio: 0 });
    return;
  }
  let imgA;
  let imgB;
  try {
    imgA = PNG.sync.read(shotBuf);
    imgB = PNG.sync.read(baseBuf);
  } catch (e) {
    visualResults.push({ name, ok: false, status: 'unreadable', error: String(e) });
    return;
  }
  if (imgA.width !== imgB.width || imgA.height !== imgB.height) {
    visualResults.push({ name, ok: false, status: 'size', expected: `${imgB.width}x${imgB.height}`, actual: `${imgA.width}x${imgA.height}` });
    return;
  }
  const diff = new PNG({ width: imgA.width, height: imgA.height });
  const diffPixels = pixelmatch(imgA.data, imgB.data, diff.data, imgA.width, imgA.height, { threshold: 0.12, includeAA: false });
  const total = imgA.width * imgA.height;
  const ratio = total ? diffPixels / total : 0;
  if (ratio > DIFF_THRESHOLD) {
    const diffName = name.replace(/\.png$/, '.diff.png');
    fs.writeFileSync(path.join(OUT_DIR, diffName), PNG.sync.write(diff));
    visualResults.push({ name, ok: false, status: 'diff', diffPixels, ratio, diffFile: `.trash_tmp/verify/${diffName}` });
  } else {
    visualResults.push({ name, ok: true, status: 'close', diffPixels, ratio });
  }
}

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
await waitServer();

const userDir = fs.mkdtempSync(path.join(os.tmpdir(), 'cathi-cdp-'));
const proc = spawn(
  BROWSER,
  [
    '--headless=new',
    '--disable-gpu',
    '--hide-scrollbars',
    '--no-first-run',
    '--no-default-browser-check',
    '--remote-debugging-port=0',
    `--user-data-dir=${userDir}`,
    '--window-size=1440,1000',
    'about:blank',
  ],
  { stdio: ['ignore', 'ignore', 'ignore'] }
);

let ws = null;
let send = null;
let evaluate = null;
let logs = [];
let pageErrors = [];
let seq = 0;

try {
  const portFile = path.join(userDir, 'DevToolsActivePort');
  let dbgPort = null;
  for (let i = 0; i < 100; i++) {
    if (fs.existsSync(portFile)) {
      const txt = fs.readFileSync(portFile, 'utf8').trim().split(/\r?\n/);
      if (txt[0]) {
        dbgPort = Number(txt[0]);
        break;
      }
    }
    await sleep(200);
  }
  if (!dbgPort) throw new Error('无法获取 DevTools 端口');

  const targets = await (await fetch(`http://127.0.0.1:${dbgPort}/json/list`)).json();
  const pageTarget = targets.find((t) => t.type === 'page');
  if (!pageTarget) throw new Error('没有可用的 page target');

  ws = new WebSocket(pageTarget.webSocketDebuggerUrl);
  const pending = new Map();
  send = (method, params = {}) =>
    new Promise((resolve, reject) => {
      const id = ++seq;
      pending.set(id, { resolve, reject });
      ws.send(JSON.stringify({ id, method, params }));
    });

  ws.addEventListener('message', (ev) => {
    const msg = JSON.parse(ev.data);
    if (msg.id && pending.has(msg.id)) {
      const { resolve, reject } = pending.get(msg.id);
      pending.delete(msg.id);
      if (msg.error) reject(new Error(JSON.stringify(msg.error)));
      else resolve(msg.result);
      return;
    }
    if (msg.method === 'Runtime.consoleAPICalled') {
      const text = msg.params.args.map((a) => a.value ?? a.description ?? '').join(' ');
      const line = `[console.${msg.params.type}] ${text}`;
      logs.push(line);
      if (msg.params.type === 'error') pageErrors.push(line);
    }
    if (msg.method === 'Runtime.exceptionThrown') {
      const d = msg.params.exceptionDetails;
      const line = `[exception] ${d.text} ${d.exception?.description || ''}`;
      logs.push(line);
      pageErrors.push(line);
    }
    if (msg.method === 'Log.entryAdded') {
      const e = msg.params.entry;
      const line = `[log.${e.level}] ${e.text} ${e.url || ''}`;
      if (e.level === 'error') {
        logs.push(line);
        pageErrors.push(line);
      }
    }
  });

  await new Promise((resolve, reject) => {
    ws.addEventListener('open', resolve, { once: true });
    ws.addEventListener('error', reject, { once: true });
  });

  await send('Page.enable');
  await send('Runtime.enable');
  await send('Log.enable');

  evaluate = async (expression, awaitPromise = false) => {
    const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise });
    if (r.exceptionDetails) {
      throw new Error((r.exceptionDetails.exception?.description || r.exceptionDetails.text) + ' :: ' + expression.slice(0, 120));
    }
    return r.result.value;
  };

  const setViewport = async (width, height) => {
    await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: width < 600 });
    await sleep(150);
  };

  const goto = async (page) => {
    logs = [];
    pageErrors = [];
    await setViewport(1440, 1000);
    await send('Page.navigate', { url: `${BASE}/playground/${page}` });
    let st = null;
    for (let i = 0; i < 100; i++) {
      await sleep(200);
      try {
        st = await evaluate(`(() => {
          const tags = new Set([...document.querySelectorAll('*')].map((e) => e.tagName.toLowerCase()).filter((t) => t.startsWith('wa-')));
          const missing = [...tags].filter((t) => !customElements.get(t));
          return { ready: document.readyState, path: location.pathname, missing };
        })()`);
      } catch (e) {
        st = null;
      }
      if (st && st.ready === 'complete' && st.missing.length === 0) break;
    }
    if (!st || st.ready !== 'complete' || st.missing.length) {
      throw new Error(`页面未就绪：${page} — ${JSON.stringify(st)}`);
    }
    await evaluate(`(window.CathiTheme ? CathiTheme.init() : Promise.resolve()).then(() => true)`, true);
    await sleep(350);
  };

  const setTheme = async (theme, mode) => {
    await evaluate(`CathiTheme.set({ theme: ${JSON.stringify(theme)}, mode: ${JSON.stringify(mode)} })`, true);
    await sleep(420);
  };

  const shoot = async (name, width, height) => {
    await setViewport(width, height || 900);
    await sleep(120);
    const h = height || (await evaluate(`Math.max(document.documentElement.scrollHeight, document.body.scrollHeight)`));
    await setViewport(width, Math.min(Math.max(h, 900), 4200));
    await evaluate(`window.scrollTo(0, 0); new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r(true))))`, true);
    await sleep(180);
    // 用已放大到整页高度的视口直接截屏（captureBeyondViewport: false），
    // 避免 Chromium 在 captureBeyondViewport 下对 sticky 顶栏/内容做分块合成时出现重复拼接的偶发假差异。
    const { data } = await send('Page.captureScreenshot', { format: 'png', fromSurface: true, captureBeyondViewport: false });
    const shotPath = path.join(OUT_DIR, name);
    fs.writeFileSync(shotPath, Buffer.from(data, 'base64'));
    compareBaseline(name, shotPath);
    await setViewport(1440, 1000);
    await sleep(120);
  };

  const checkNoOverflow = async (label) => {
    const probe = async (width) => {
      await setViewport(width, 900);
      await sleep(80);
      return evaluate(`(() => {
        const nav = document.querySelector('.pg-nav');
        const links = [...document.querySelectorAll('.pg-nav a')];
        return {
          sw: document.documentElement.scrollWidth,
          iw: window.innerWidth,
          navMax: links.length ? Math.max(...links.map((a) => a.getBoundingClientRect().right)) : 0,
          navOverflow: nav ? nav.scrollWidth - nav.clientWidth : 0,
        };
      })()`);
    };
    const r390 = await probe(390);
    const r320 = await probe(320);
    const ok = (r) => r.sw <= r.iw + 1 && r.navMax <= r.iw + 1 && r.navOverflow <= 1;
    check(
      `${label} 390px/320px 无页面横向溢出且导航完整可见`,
      ok(r390) && ok(r320),
      `390: scrollWidth=${r390.sw} navRight=${Math.round(r390.navMax)} navOverflow=${r390.navOverflow}; 320: scrollWidth=${r320.sw} navRight=${Math.round(r320.navMax)} navOverflow=${r320.navOverflow}`
    );
    await setViewport(1440, 1000);
    await sleep(80);
  };

  const checkThemeRoundTrip = async (label) => {
    const before = await evaluate(
      `({ bg: getComputedStyle(document.body).backgroundColor, primary: getComputedStyle(document.documentElement).getPropertyValue('--cathi-color-action-primary-bg').trim() })`
    );
    await setTheme('aqua', 'dark');
    const aqua = await evaluate(
      `({ theme: document.documentElement.dataset.cathiTheme, mode: document.documentElement.dataset.cathiMode, bg: getComputedStyle(document.body).backgroundColor })`
    );
    await setTheme('crisp', 'light');
    const crisp = await evaluate(
      `({ theme: document.documentElement.dataset.cathiTheme, mode: document.documentElement.dataset.cathiMode, bg: getComputedStyle(document.body).backgroundColor })`
    );
    await setTheme('cozy', 'light');
    check(
      `${label} 主题切换只改根属性且配色变化`,
      aqua.theme === 'aqua' && aqua.mode === 'dark' && crisp.theme === 'crisp' && crisp.mode === 'light' && aqua.bg !== crisp.bg,
      `${before.bg} → ${aqua.bg} → ${crisp.bg}`
    );
  };

  const checkNoErrors = (label) => {
    check(`${label} 无控制台错误`, pageErrors.length === 0, pageErrors.slice(0, 3).join(' | '));
  };

  const pressKey = async (key, code, vk) => {
    await send('Input.dispatchKeyEvent', { type: 'rawKeyDown', key, code, windowsVirtualKeyCode: vk, nativeVirtualKeyCode: vk });
    await send('Input.dispatchKeyEvent', { type: 'keyUp', key, code, windowsVirtualKeyCode: vk, nativeVirtualKeyCode: vk });
  };

  // =====================================================================
  // 1. index.html
  // =====================================================================
  await goto('index.html');
  let info = await evaluate(`(() => {
    const nav = [...document.querySelectorAll('.pg-nav a')].map((a) => a.textContent.trim());
    return { nav, brand: !!document.querySelector('.pg-brand-link'), picker: !!document.querySelector('.pg-theme-picker'), current: (document.querySelector('.pg-nav a[aria-current="page"]') || {}).textContent };
  })()`);
  check('index 共享顶栏含 11 个页面导航', info.nav.length === 11 && info.brand && info.picker, `${info.nav.join(' / ')}`);
  check('index 当前导航高亮「主题预览」', (info.current || '').trim() === '主题预览', info.current);

  const assetInfo = await evaluate(
    `(async () => {
      await document.fonts.ready;
      await Promise.all([
        document.fonts.load('16px "Nunito"', 'Cat Island UI'),
        document.fonts.load('16px "Inter"', 'Cat Island UI'),
      ]);
      const r = await fetch('/dist/cathi-icons.svg');
      const txt = await r.text();
      return {
        css: getComputedStyle(document.body).fontFamily,
        nunito: document.fonts.check('16px "Nunito"', 'Cat Island'),
        inter: document.fonts.check('16px "Inter"', 'Cat Island'),
        svgOk: r.ok,
        symbols: (txt.match(/<symbol /g) || []).length,
        fontFaces: document.fonts.size,
      };
    })()`,
    true
  );
  check(
    'index 自托管字体（Nunito/Inter）与 Lucide 图标精灵可用',
    assetInfo.nunito && assetInfo.inter && assetInfo.svgOk && assetInfo.symbols >= 60 && assetInfo.fontFaces >= 2 && /Nunito/.test(assetInfo.css),
    assetInfo
  );

  await setTheme('cozy', 'light');
  await shoot('index-cozy-light.png', 1440);
  await setTheme('aqua', 'dark');
  await shoot('index-aqua-dark.png', 1440);
  await setTheme('rhine', 'light');
  await shoot('index-rhine-light.png', 1440);
  const rhineLight = await evaluate(`({
    root: document.documentElement.dataset.cathiTheme,
    mode: document.documentElement.dataset.cathiMode,
    label: document.getElementById('themePickerLabel').textContent,
    bg: getComputedStyle(document.body).backgroundColor,
    primary: getComputedStyle(document.documentElement).getPropertyValue('--cathi-color-action-primary-bg').trim(),
  })`);
  const signatures = {};
  for (const t of ['cozy', 'aqua', 'lumen', 'crisp', 'rhine']) {
    await setTheme(t, 'light');
    signatures[t] = await evaluate(`(() => {
      const cs = getComputedStyle;
      const card = document.querySelector('wa-card');
      const btn = [...document.querySelectorAll('wa-button')].find((b) => b.getAttribute('appearance') !== 'plain');
      const base = btn && btn.shadowRoot && btn.shadowRoot.querySelector('[part~="base"]');
      const cap = document.querySelector('.cathi-caption');
      const display = document.querySelector('.cathi-display');
      const hero = document.querySelector('.pg-hero');
      const heroCs = cs(hero);
      const heroMeta = cs(document.querySelector('.pg-hero-meta'));
      const themeGrid = cs(document.querySelector('.pg-theme-grid'));
      const statsGrid = cs(document.querySelector('.pg-section--stats'));
      const workGrid = cs(document.querySelector('.pg-section--work'));
      const indexEl = document.querySelector('.pg-index');
      return {
        panel: card ? cs(card).backgroundImage + '|' + cs(card).backgroundColor + '|' + cs(card).clipPath : '',
        button: base ? cs(base).backgroundImage + '|' + cs(base).boxShadow : '',
        meta: cap ? cs(cap).fontFamily : '',
        rule: display ? cs(display).borderInlineStartWidth : '',
        layout: indexEl ? cs(indexEl).getPropertyValue('--cathi-signature-layout').trim() : '',
        structure: indexEl ? [
          heroCs.display,
          heroCs.gridTemplateColumns,
          heroCs.borderLeftStyle,
          heroCs.backgroundColor,
          heroCs.clipPath,
          heroMeta.flexDirection,
          heroMeta.transform,
          themeGrid.gridTemplateColumns,
          statsGrid.gridTemplateColumns,
          workGrid.gridTemplateColumns,
        ].join('|') : '',
        bare: heroCs.backgroundColor === 'rgba(0, 0, 0, 0)' && heroCs.borderLeftWidth === '0px' && heroCs.boxShadow === 'none',
        clip: heroCs.clipPath,
      };
    })()`);
  }
  await setTheme('rhine', 'light');
  const rhineSig = signatures.rhine;
  check(
    '组件与页面版式人格签名：五主题面板/按钮/元信息/页面构图均不同，莱茵启用切角、等宽字体与标题信号条，清透 Hero 去框留白',
    new Set(Object.values(signatures).map((s) => s.panel)).size === 5 &&
      new Set(Object.values(signatures).map((s) => s.button)).size === 5 &&
      new Set(Object.values(signatures).map((s) => s.meta)).size === 5 &&
      new Set(Object.values(signatures).map((s) => s.structure)).size === 5 &&
      Object.values(signatures).map((s) => s.layout).join(',') === 'journal,airy,expressive,blueprint,dossier' &&
      signatures.aqua.bare && signatures.rhine.clip !== 'none' &&
      /polygon/.test(rhineSig.panel) && /Cascadia Mono/.test(rhineSig.meta) && rhineSig.rule === '6px' &&
      ['cozy', 'aqua', 'lumen', 'crisp'].every((t) => signatures[t].rule === '0px'),
    signatures
  );
  await setTheme('rhine', 'dark');
  await shoot('index-rhine-dark.png', 1440);
  const rhineDark = await evaluate(`({
    mode: document.documentElement.dataset.cathiMode,
    bg: getComputedStyle(document.body).backgroundColor,
    primary: getComputedStyle(document.documentElement).getPropertyValue('--cathi-color-action-primary-bg').trim(),
  })`);
  check(
    'rhine（莱茵）亮/暗切换：暖纸档案 ↔ 深夜墨绿、信号橙/酸橙主色与标签生效',
    rhineLight.root === 'rhine' && rhineLight.mode === 'light' && rhineLight.label === '莱茵' && rhineDark.mode === 'dark' &&
      rhineLight.bg !== rhineDark.bg && /#ec5810/i.test(rhineLight.primary) && /#c7f266/i.test(rhineDark.primary),
    { light: rhineLight, dark: rhineDark }
  );
  await setTheme('cozy', 'light');

  await checkThemeRoundTrip('index');
  await checkNoOverflow('index');

  // 顶栏主题下拉（真实鼠标：点触发按钮 → 点菜单项）
  const triggerRect = await evaluate(`(() => {
    const btn = document.querySelector('.pg-theme-picker wa-button');
    const r = btn.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  })()`);
  await send('Input.dispatchMouseEvent', { type: 'mousePressed', x: triggerRect.x, y: triggerRect.y, button: 'left', clickCount: 1 });
  await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: triggerRect.x, y: triggerRect.y, button: 'left', clickCount: 1 });
  await sleep(450);
  const pickerOpen = await evaluate(`(() => {
    const dd = document.querySelector('.pg-theme-picker');
    const item = dd.querySelector('wa-dropdown-item[data-theme="lumen"]');
    const r = item.getBoundingClientRect();
    return { open: dd.open, x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height };
  })()`);
  let pickUi = { open: pickerOpen.open, w: pickerOpen.w, h: pickerOpen.h };
  if (pickerOpen.open && pickerOpen.w > 0 && pickerOpen.h > 0) {
    await send('Input.dispatchMouseEvent', { type: 'mousePressed', x: pickerOpen.x, y: pickerOpen.y, button: 'left', clickCount: 1 });
    await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: pickerOpen.x, y: pickerOpen.y, button: 'left', clickCount: 1 });
    await sleep(700);
    const afterPick = await evaluate(`({
      ui: CathiTheme.get(),
      label: document.getElementById('themePickerLabel').textContent,
      root: document.documentElement.dataset.cathiTheme,
      open: document.querySelector('.pg-theme-picker').open,
    })`);
    pickUi = { open: pickerOpen.open, ...afterPick };
  }
  check('顶栏下拉真实点击切到 lumen（明快），根属性与标签同步', pickUi.open === false && pickUi.ui && pickUi.ui.theme === 'lumen' && pickUi.root === 'lumen' && pickUi.label === '明快', pickUi);
  await setTheme('cozy', 'light');

  // 弹窗焦点陷阱 + Esc 关闭 + 焦点恢复
  const dlgOpen = await evaluate(
    `(async () => {
      const btn = document.getElementById('openInvite');
      btn.focus();
      btn.click();
      await new Promise((r) => setTimeout(r, 450));
      const d = document.getElementById('inviteDialog');
      const inside = d.shadowRoot && d.shadowRoot.activeElement ? d.shadowRoot.activeElement.tagName : null;
      const activeInDialog = (() => { let a = document.activeElement; while (a) { if (a === d) return true; a = a.shadowRoot && a.shadowRoot.activeElement ? a.shadowRoot.activeElement : null; } return false; })();
      return { open: d.open, inside, activeInDialog };
    })()`,
    true
  );
  check('index 邀请弹窗打开且焦点进入弹层', dlgOpen.open === true && (dlgOpen.inside || dlgOpen.activeInDialog), dlgOpen);
  await pressKey('Escape', 'Escape', 27);
  await sleep(650);
  const dlgClosed = await evaluate(`({ open: document.getElementById('inviteDialog').open, active: document.activeElement && document.activeElement.id })`);
  check('index Esc 关闭弹窗并把焦点还给触发按钮', dlgClosed.open === false && dlgClosed.active === 'openInvite', dlgClosed);
  await checkNoErrors('index');

  // =====================================================================
  // 2. components.html
  // =====================================================================
  await goto('components.html');
  const compTags = await evaluate(
    `(() => {
      const want = ['checkbox-group','radio-group','radio','number-input','time-input','tag-input','slider','details','accordion','accordion-item','skeleton','spinner','progress-bar','breadcrumb','breadcrumb-item','button-group','avatar','pagination','tooltip','popover','drawer','toast','toast-item','divider'];
      return { missing: want.filter((t) => !customElements.get('wa-' + t)), total: want.length - want.filter((t) => !customElements.get('wa-' + t)).length };
    })()`
  );
  check('components 扩展 WA 组件全部注册', compTags.missing.length === 0, compTags);

  await setTheme('aqua', 'dark');
  await shoot('components-aqua-dark.png', 1440);
  await setTheme('cozy', 'light');
  await shoot('components-cozy-light.png', 1440);

  await checkThemeRoundTrip('components');
  await checkNoOverflow('components');

  // Toast
  const toastInfo = await evaluate(
    `(async () => {
      const btn = document.getElementById('toastBtn');
      btn.focus();
      btn.click();
      await new Promise((r) => setTimeout(r, 350));
      const items = [...document.querySelectorAll('#pageToast wa-toast-item')];
      return { count: items.length, text: items.map((i) => i.textContent.trim()).join('|') };
    })()`,
    true
  );
  check('components Toast 可触发并显示文案', toastInfo.count >= 1 && /已保存主题偏好/.test(toastInfo.text), toastInfo);

  // Drawer
  const drawerRes = await evaluate(
    `(async () => {
      const btn = document.getElementById('drawerTrigger');
      btn.focus();
      btn.click();
      await new Promise((r) => setTimeout(r, 450));
      const d = document.getElementById('compDrawer');
      const opened = d.open;
      document.getElementById('drawerCancel').click();
      await new Promise((r) => setTimeout(r, 650));
      return { opened, closed: !d.open, active: document.activeElement && document.activeElement.id };
    })()`,
    true
  );
  check('components Drawer 打开、取消关闭并恢复焦点', drawerRes.opened && drawerRes.closed && drawerRes.active === 'drawerTrigger', drawerRes);

  // Popover
  const popRes = await evaluate(
    `(async () => {
      const btn = document.getElementById('popoverTrigger');
      btn.click();
      await new Promise((r) => setTimeout(r, 300));
      const p = document.querySelector('wa-popover');
      const opened = p.open;
      document.getElementById('popoverClose').click();
      await new Promise((r) => setTimeout(r, 300));
      return { opened, closed: !p.open };
    })()`,
    true
  );
  check('components Popover 可打开与关闭', popRes.opened && popRes.closed, popRes);

  // Tooltip（真实鼠标悬停）
  const tipRect = await evaluate(`(() => { const r = document.getElementById('tooltipTrigger').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; })()`);
  await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: tipRect.x, y: tipRect.y, button: 'none', pointerType: 'mouse' });
  await sleep(500);
  const tipOpen = await evaluate(`document.querySelector('wa-tooltip').open`);
  await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 5, y: 5, button: 'none', pointerType: 'mouse' });
  await sleep(300);
  check('components Tooltip 悬停显示', tipOpen === true, `open=${tipOpen}`);

  // 表单校验：空 → 失败；填对 → 通过
  const formRes = await evaluate(
    `(async () => {
      const form = document.getElementById('validatedForm');
      const submit = form.querySelector('wa-button[type="submit"]');
      const name = document.getElementById('vName');
      const email = document.getElementById('vEmail');
      const callout = document.getElementById('validatedCallout');
      submit.click();
      await new Promise((r) => setTimeout(r, 250));
      const first = { hidden: callout.hidden, variant: callout.getAttribute('variant'), text: callout.textContent, nameValid: name.validity.valid, emailValid: email.validity.valid };
      name.value = '林晚';
      name.dispatchEvent(new Event('input', { bubbles: true }));
      name.dispatchEvent(new Event('change', { bubbles: true }));
      email.value = 'lin@example.com';
      email.dispatchEvent(new Event('input', { bubbles: true }));
      email.dispatchEvent(new Event('change', { bubbles: true }));
      await new Promise((r) => setTimeout(r, 100));
      submit.click();
      await new Promise((r) => setTimeout(r, 300));
      const second = { hidden: callout.hidden, variant: callout.getAttribute('variant'), text: callout.textContent, nameValid: name.validity.valid, emailValid: email.validity.valid };
      return { first, second };
    })()`,
    true
  );
  check('components 表单空提交被拦住并显示错误', formRes.first.hidden === false && formRes.first.variant === 'danger' && formRes.first.nameValid === false && formRes.first.emailValid === false, formRes.first);
  check('components 表单填写合法后提交通过', formRes.second.hidden === false && formRes.second.variant === 'success' && formRes.second.nameValid === true && formRes.second.emailValid === true, formRes.second);
  await checkNoErrors('components');

  // =====================================================================
  // 3. dashboard.html
  // =====================================================================
  await goto('dashboard.html');
  await setTheme('cozy', 'light');
  await shoot('dashboard-cozy-light.png', 1440);
  await setTheme('crisp', 'dark');
  await shoot('dashboard-crisp-dark.png', 1440);
  await setTheme('cozy', 'light');

  const dashInit = await evaluate(`(() => {
    const icon = document.querySelector('.pg-stat-icon .cathi-icon');
    const r = icon.getBoundingClientRect();
    return {
      cards: document.querySelectorAll('.pg-stat-card').length,
      bars: document.querySelectorAll('#visitChart .pg-chart-bar').length,
      label: document.getElementById('chartBadge').textContent.trim(),
      aria: document.getElementById('visitChart').getAttribute('aria-label'),
      tasks: document.querySelectorAll('.pg-task-row wa-progress-bar').length,
      iconW: r.width,
      iconH: r.height,
    };
  })()`);
  check(
    'dashboard 初始渲染 4 张统计卡 + 7 根柱状图 + 4 条任务进度 + 图标可见',
    dashInit.cards === 4 && dashInit.bars === 7 && dashInit.tasks === 4 && /近 7 天/.test(dashInit.label) && /周一/.test(dashInit.aria) && dashInit.iconW > 0 && dashInit.iconH > 0,
    dashInit
  );

  const dashPeriod = await evaluate(
    `(async () => {
      const sel = document.getElementById('periodSelect');
      sel.value = '30d';
      sel.dispatchEvent(new Event('change', { bubbles: true }));
      await new Promise((r) => setTimeout(r, 150));
      return {
        bars: document.querySelectorAll('#visitChart .pg-chart-bar').length,
        badge: document.getElementById('chartBadge').textContent.trim(),
        visits: document.getElementById('statVisits').textContent.trim(),
        aria: document.getElementById('visitChart').getAttribute('aria-label'),
      };
    })()`,
    true
  );
  check(
    'dashboard 切换近 30 天更新统计值、柱状图与 aria-label',
    dashPeriod.bars === 5 && /近 30 天/.test(dashPeriod.badge) && dashPeriod.visits === '36,420' && /第 1 周/.test(dashPeriod.aria),
    dashPeriod
  );

  const dashRefresh = await evaluate(
    `(async () => {
      const btn = document.getElementById('refreshDash');
      btn.click();
      await new Promise((r) => setTimeout(r, 100));
      const loading = { loading: btn.loading === true, busy: document.getElementById('dashRoot').getAttribute('aria-busy') };
      await new Promise((r) => setTimeout(r, 800));
      return {
        loading,
        after: {
          loading: btn.loading,
          busy: document.getElementById('dashRoot').getAttribute('aria-busy'),
          toast: [...document.querySelectorAll('#pageToast wa-toast-item')].map((i) => i.textContent.trim()).join('|'),
        },
      };
    })()`,
    true
  );
  check(
    'dashboard 刷新进入 loading/aria-busy 并恢复提示 Toast',
    dashRefresh.loading.loading && dashRefresh.loading.busy === 'true' && dashRefresh.after.loading === false && dashRefresh.after.busy === null && /数据已刷新/.test(dashRefresh.after.toast),
    dashRefresh
  );

  await checkThemeRoundTrip('dashboard');
  await checkNoOverflow('dashboard');
  await checkNoErrors('dashboard');

  // =====================================================================
  // 4. form-long.html
  // =====================================================================
  await goto('form-long.html');
  await setTheme('cozy', 'light');
  await shoot('form-long-cozy-light.png', 1440);
  await setTheme('aqua', 'dark');
  await shoot('form-long-aqua-dark.png', 1440);
  await setTheme('cozy', 'light');

  const formInit = await evaluate(`(() => {
    const c = document.getElementById('formCallout');
    return {
      pct: document.getElementById('progressPercent').textContent.trim(),
      progress: document.getElementById('formProgress').value,
      checks: document.querySelectorAll('#formChecklist li').length,
      done: [...document.querySelectorAll('#formChecklist li')].filter((li) => li.getAttribute('data-done') === 'true').length,
      hidden: c.hidden,
    };
  })()`);
  check('form-long 初始完成度 0% 且 5 项检查未完成、无提示', formInit.pct === '0%' && formInit.progress === 0 && formInit.checks === 5 && formInit.done === 0 && formInit.hidden === true, formInit);

  const formEmpty = await evaluate(
    `(async () => {
      const btn = document.getElementById('submitForm');
      btn.click();
      await new Promise((r) => setTimeout(r, 250));
      const c = document.getElementById('formCallout');
      const call = c.querySelector('wa-callout');
      return {
        hidden: c.hidden,
        variant: call && call.getAttribute('variant'),
        text: c.textContent.trim(),
        loading: btn.loading,
        valid: ['fName', 'fOwner', 'fStart', 'fDesc', 'fAgree'].map((id) => document.getElementById(id).validity && document.getElementById(id).validity.valid),
      };
    })()`,
    true
  );
  check(
    'form-long 空表单提交被拦截并列出全部缺失项',
    formEmpty.hidden === false && formEmpty.variant === 'danger' && /项目名称/.test(formEmpty.text) && /负责人/.test(formEmpty.text) && /开始日期/.test(formEmpty.text) && /项目说明/.test(formEmpty.text) && /确认信息/.test(formEmpty.text) && formEmpty.loading === false && formEmpty.valid.every((v) => v === false),
    formEmpty
  );

  const formFill = await evaluate(
    `(async () => {
      const setVal = (id, v) => {
        const el = document.getElementById(id);
        el.value = v;
        el.dispatchEvent(new Event('input', { bubbles: true }));
        el.dispatchEvent(new Event('change', { bubbles: true }));
      };
      setVal('fName', '主题商店');
      setVal('fOwner', 'lin');
      setVal('fStart', '2026-12-30');
      setVal('fDesc', '建立主题商店的浏览、预览与安装流程，覆盖五套主题。');
      const agree = document.getElementById('fAgree');
      agree.checked = true;
      agree.dispatchEvent(new Event('change', { bubbles: true }));
      await new Promise((r) => setTimeout(r, 220));
      return {
        pct: document.getElementById('progressPercent').textContent.trim(),
        progress: document.getElementById('formProgress').value,
        done: [...document.querySelectorAll('#formChecklist li')].map((li) => li.getAttribute('data-done')),
        nameValid: document.getElementById('fName').validity.valid,
        ownerValid: document.getElementById('fOwner').validity.valid,
        startValid: document.getElementById('fStart').validity.valid,
        descValid: document.getElementById('fDesc').validity.valid,
        agreeValid: agree.validity.valid,
      };
    })()`,
    true
  );
  check(
    'form-long 填写必填项后完成度 100% 且校验通过',
    formFill.pct === '100%' && formFill.progress === 100 && formFill.done.every((d) => d === 'true') && formFill.nameValid && formFill.ownerValid && formFill.startValid && formFill.descValid && formFill.agreeValid,
    formFill
  );

  const formSubmit = await evaluate(
    `(async () => {
      const btn = document.getElementById('submitForm');
      btn.click();
      await new Promise((r) => setTimeout(r, 120));
      const loadingNow = btn.loading === true && btn.disabled === true;
      await new Promise((r) => setTimeout(r, 900));
      const c = document.getElementById('formCallout');
      const call = c.querySelector('wa-callout');
      return {
        loadingNow,
        hidden: c.hidden,
        variant: call && call.getAttribute('variant'),
        text: c.textContent.trim(),
        loading: btn.loading,
        toast: [...document.querySelectorAll('#pageToast wa-toast-item')].map((i) => i.textContent.trim()).join('|'),
      };
    })()`,
    true
  );
  check(
    'form-long 提交进入 loading 后显示成功 Callout 与 Toast',
    formSubmit.loadingNow && formSubmit.loading === false && formSubmit.hidden === false && formSubmit.variant === 'success' && /已提交/.test(formSubmit.text) && /立项申请已提交/.test(formSubmit.toast),
    formSubmit
  );

  const formClear = await evaluate(
    `(async () => {
      document.getElementById('clearForm').click();
      await new Promise((r) => setTimeout(r, 250));
      const c = document.getElementById('formCallout');
      return {
        pct: document.getElementById('progressPercent').textContent.trim(),
        progress: document.getElementById('formProgress').value,
        name: document.getElementById('fName').value,
        owner: document.getElementById('fOwner').value,
        hidden: c.hidden,
        doneFalse: [...document.querySelectorAll('#formChecklist li')].every((li) => li.getAttribute('data-done') === 'false'),
      };
    })()`,
    true
  );
  check(
    'form-long 清空后回到 0% 并隐藏提示',
    formClear.pct === '0%' && formClear.progress === 0 && formClear.name === '' && !formClear.owner && formClear.hidden === true && formClear.doneFalse,
    formClear
  );

  await checkThemeRoundTrip('form-long');
  await checkNoOverflow('form-long');
  await checkNoErrors('form-long');

  // =====================================================================
  // 5. settings.html
  // =====================================================================
  await goto('settings.html');
  await setTheme('cozy', 'light');
  await shoot('settings-cozy-light.png', 1440);
  await setTheme('crisp', 'dark');
  await shoot('settings-crisp-dark.png', 1440);
  await setTheme('cozy', 'light');

  const settingsTheme = await evaluate(
    `(async () => {
      const sel = document.getElementById('themeSelect');
      sel.value = 'crisp';
      sel.dispatchEvent(new Event('change', { bubbles: true }));
      await new Promise((r) => setTimeout(r, 450));
      const t1 = document.documentElement.dataset.cathiTheme;
      const mode = document.getElementById('modeGroup');
      mode.value = 'dark';
      mode.dispatchEvent(new Event('change', { bubbles: true }));
      await new Promise((r) => setTimeout(r, 450));
      return {
        theme: document.documentElement.dataset.cathiTheme,
        mode: document.documentElement.dataset.cathiMode,
        selectValue: sel.value,
        radioValue: mode.value,
        state: document.getElementById('settingsThemeState').textContent,
        afterSelect: t1,
      };
    })()`,
    true
  );
  check('settings 主题下拉与模式单选驱动根属性', settingsTheme.theme === 'crisp' && settingsTheme.mode === 'dark' && settingsTheme.afterSelect === 'crisp' && /利落/.test(settingsTheme.state), settingsTheme);
  await setTheme('cozy', 'light');

  const delRes = await evaluate(
    `(async () => {
      const open = document.getElementById('openDelete');
      open.focus();
      open.click();
      await new Promise((r) => setTimeout(r, 450));
      const d = document.getElementById('deleteDialog');
      const input = document.getElementById('deleteConfirm');
      const confirm = document.getElementById('deleteConfirmBtn');
      const opened = d.open;
      const disabledFirst = confirm.disabled;
      input.value = '删除';
      input.dispatchEvent(new Event('input', { bubbles: true }));
      await new Promise((r) => setTimeout(r, 150));
      const enabledAfter = !confirm.disabled;
      document.getElementById('deleteCancelBtn').click();
      await new Promise((r) => setTimeout(r, 650));
      return { opened, disabledFirst, enabledAfter, closed: !d.open, active: document.activeElement && document.activeElement.id };
    })()`,
    true
  );
  check('settings 删除确认需输入“删除”才可提交，取消后恢复焦点', delRes.opened && delRes.disabledFirst && delRes.enabledAfter && delRes.closed && delRes.active === 'openDelete', delRes);

  const settingsSave = await evaluate(
    `(async () => {
      document.getElementById('saveSettings').click();
      await new Promise((r) => setTimeout(r, 300));
      const items = [...document.querySelectorAll('#pageToast wa-toast-item')].map((i) => i.textContent.trim());
      return items.join('|');
    })()`,
    true
  );
  check('settings 保存出现 Toast', /设置已保存/.test(settingsSave), settingsSave);
  await checkThemeRoundTrip('settings');
  await checkNoOverflow('settings');
  await checkNoErrors('settings');

  // =====================================================================
  // 4. login.html
  // =====================================================================
  await goto('login.html');
  await setTheme('lumen', 'light');
  await shoot('login-lumen-light.png', 1440);
  await setTheme('cozy', 'light');

  const loginRes = await evaluate(
    `(async () => {
      const form = document.getElementById('loginForm');
      const submit = document.getElementById('loginSubmit');
      const email = document.getElementById('loginEmail');
      const password = document.getElementById('loginPassword');
      const err = document.getElementById('loginError');
      const ok = document.getElementById('loginOk');
      email.value = 'bad-email';
      email.dispatchEvent(new Event('input', { bubbles: true }));
      submit.click();
      await new Promise((r) => setTimeout(r, 200));
      const invalid = { emailValid: email.validity.valid, errHidden: err.hidden, okHidden: ok.hidden };
      email.value = 'lin@example.com';
      email.dispatchEvent(new Event('input', { bubbles: true }));
      password.value = 'cathi-demo-2026';
      password.dispatchEvent(new Event('input', { bubbles: true }));
      await new Promise((r) => setTimeout(r, 100));
      submit.click();
      await new Promise((r) => setTimeout(r, 120));
      const loadingNow = submit.loading === true;
      await new Promise((r) => setTimeout(r, 1100));
      const done = { okHidden: ok.hidden, loading: submit.loading, disabled: submit.disabled, okText: ok.textContent };
      email.value = 'blocked@example.com';
      email.dispatchEvent(new Event('input', { bubbles: true }));
      submit.click();
      await new Promise((r) => setTimeout(r, 250));
      const blocked = { errHidden: err.hidden, okHidden: ok.hidden, errText: err.textContent };
      return { invalid, loadingNow, done, blocked };
    })()`,
    true
  );
  check('login 非法邮箱提交保持错误态', loginRes.invalid.emailValid === false && loginRes.invalid.errHidden === true && loginRes.invalid.okHidden === true, loginRes.invalid);
  check('login 合法提交进入 loading 后显示成功', loginRes.loadingNow && loginRes.done.okHidden === false && loginRes.done.loading === false && loginRes.done.disabled === false, loginRes.done);
  check('login 模拟服务端拒绝显示错误 Callout', loginRes.blocked.errHidden === false && loginRes.blocked.okHidden === true && /不正确|锁定/.test(loginRes.blocked.errText), loginRes.blocked);
  await checkThemeRoundTrip('login');
  await checkNoOverflow('login');
  await checkNoErrors('login');

  // =====================================================================
  // 5. table.html
  // =====================================================================
  await goto('table.html');
  await setTheme('cozy', 'light');
  await shoot('table-cozy-light.png', 1440);
  await setTheme('crisp', 'dark');
  await shoot('table-crisp-dark.png', 1440);
  await setTheme('cozy', 'light');

  const tableInit = await evaluate(`(() => {
    const rows = [...document.querySelectorAll('#memberBody tr')];
    const pager = document.getElementById('pager');
    return { rows: rows.length, summary: document.getElementById('tableSummary').textContent, total: pager.total, page: pager.page, pageSize: pager.pageSize, emptyDisplay: getComputedStyle(document.getElementById('emptyState')).display };
  })()`);
  check('table 初始渲染 5 行 + 分页总数 12 + 空态不可见', tableInit.rows === 5 && tableInit.total === 12 && tableInit.page === 1 && /共 12 条/.test(tableInit.summary) && tableInit.emptyDisplay === 'none', tableInit);

  const tableFilter = await evaluate(
    `(async () => {
      const search = document.getElementById('tableSearch');
      search.value = 'zzz-no-match';
      search.dispatchEvent(new Event('input', { bubbles: true }));
      await new Promise((r) => setTimeout(r, 200));
      const empty = { emptyHidden: document.getElementById('emptyState').hidden, wrapHidden: document.querySelector('#tableRegion .cathi-table-wrap').hidden, summary: document.getElementById('tableSummary').textContent };
      document.getElementById('emptyClear').click();
      await new Promise((r) => setTimeout(r, 250));
      const afterClear = { emptyHidden: document.getElementById('emptyState').hidden, rows: document.querySelectorAll('#memberBody tr').length };
      const status = document.getElementById('statusFilter');
      status.value = 'online';
      status.dispatchEvent(new Event('change', { bubbles: true }));
      await new Promise((r) => setTimeout(r, 250));
      const online = { rows: document.querySelectorAll('#memberBody tr').length, summary: document.getElementById('tableSummary').textContent };
      document.getElementById('clearFilters').click();
      await new Promise((r) => setTimeout(r, 200));
      return { empty, afterClear, online };
    })()`,
    true
  );
  check('table 搜索无结果进入空态，清除后恢复', tableFilter.empty.emptyHidden === false && tableFilter.empty.wrapHidden === true && tableFilter.afterClear.emptyHidden === true && tableFilter.afterClear.rows === 5, tableFilter.empty);
  check('table 状态筛选 online 只剩 4 人', tableFilter.online.rows === 4 && /共 4 条/.test(tableFilter.online.summary), tableFilter.online);

  const tableSort = await evaluate(
    `(async () => {
      const btn = document.querySelector('.cathi-sort[data-sort="role"]');
      const f = () => ({ dir: btn.getAttribute('data-dir'), aria: btn.closest('th').getAttribute('aria-sort'), firstRole: document.querySelector('#memberBody tr td:nth-child(3)').textContent.trim() });
      btn.click();
      await new Promise((r) => setTimeout(r, 150));
      const asc = f();
      btn.click();
      await new Promise((r) => setTimeout(r, 150));
      const desc = f();
      btn.click();
      await new Promise((r) => setTimeout(r, 150));
      const none = f();
      return { asc, desc, none };
    })()`,
    true
  );
  check('table 表头排序 asc/desc/none 与 aria-sort 同步', tableSort.asc.dir === 'asc' && tableSort.asc.aria === 'ascending' && tableSort.desc.dir === 'desc' && tableSort.desc.aria === 'descending' && tableSort.none.dir === 'none' && tableSort.none.aria === 'none', tableSort);

  const tableSelect = await evaluate(
    `(async () => {
      const cb = document.querySelector('#memberBody wa-checkbox[data-id]');
      cb.checked = true;
      cb.dispatchEvent(new Event('change', { bubbles: true }));
      await new Promise((r) => setTimeout(r, 120));
      const one = {
        ariaSelected: cb.closest('tr').getAttribute('aria-selected'),
        bulkHidden: document.getElementById('bulkBar').hidden,
        bulkCount: document.getElementById('bulkCount').textContent,
      };
      const all = document.getElementById('selectAll');
      all.checked = true;
      all.dispatchEvent(new Event('change', { bubbles: true }));
      await new Promise((r) => setTimeout(r, 150));
      const five = { bulkCount: document.getElementById('bulkCount').textContent };
      document.getElementById('bulkClear').click();
      await new Promise((r) => setTimeout(r, 150));
      const cleared = { bulkHidden: document.getElementById('bulkBar').hidden, selectedRows: document.querySelectorAll('#memberBody tr[aria-selected="true"]').length };
      return { one, five, cleared };
    })()`,
    true
  );
  check('table 行选择与全选联动批量操作栏', tableSelect.one.ariaSelected === 'true' && tableSelect.one.bulkHidden === false && tableSelect.one.bulkCount === '已选 1 项' && tableSelect.five.bulkCount === '已选 5 项' && tableSelect.cleared.bulkHidden === true && tableSelect.cleared.selectedRows === 0, tableSelect);

  const tableLoading = await evaluate(
    `(async () => {
      document.getElementById('refreshBtn').click();
      await new Promise((r) => setTimeout(r, 80));
      const rows = [...document.querySelectorAll('#memberBody tr')];
      const loading = { rows: rows.length, allHidden: rows.every((r) => r.getAttribute('aria-hidden') === 'true'), summary: document.getElementById('tableSummary').textContent };
      await new Promise((r) => setTimeout(r, 900));
      const after = { rows: document.querySelectorAll('#memberBody tr').length, hasSkeleton: !!document.querySelector('#memberBody wa-skeleton') };
      return { loading, after };
    })()`,
    true
  );
  check('table 刷新进入骨架屏加载态并恢复', tableLoading.loading.rows === 5 && tableLoading.loading.allHidden && /正在加载/.test(tableLoading.loading.summary) && tableLoading.after.rows === 5 && tableLoading.after.hasSkeleton === false, tableLoading.loading);

  const tablePager = await evaluate(
    `(async () => {
      const pager = document.getElementById('pager');
      pager.page = 2;
      pager.dispatchEvent(new CustomEvent('wa-page-change', { detail: { page: 2, pageSize: 5 } }));
      await new Promise((r) => setTimeout(r, 180));
      const p2 = document.getElementById('tableSummary').textContent;
      pager.page = 1;
      pager.dispatchEvent(new CustomEvent('wa-page-change', { detail: { page: 1, pageSize: 5 } }));
      await new Promise((r) => setTimeout(r, 180));
      return { p2, p1: document.getElementById('tableSummary').textContent };
    })()`,
    true
  );
  check('table 分页切到第 2 页显示第 6–10 条', /第 6–10 条/.test(tablePager.p2) && /第 1–5 条/.test(tablePager.p1), tablePager);

  const tableAdd = await evaluate(
    `(async () => {
      const open = document.getElementById('addMemberBtn');
      open.focus();
      open.click();
      await new Promise((r) => setTimeout(r, 450));
      const d = document.getElementById('addDrawer');
      const opened = d.open;
      document.getElementById('addSubmit').click();
      await new Promise((r) => setTimeout(r, 200));
      const stayed = d.open && document.getElementById('addName').validity.valid === false;
      const name = document.getElementById('addName');
      const email = document.getElementById('addEmail');
      name.value = '许澄';
      name.dispatchEvent(new Event('input', { bubbles: true }));
      email.value = 'xu@example.com';
      email.dispatchEvent(new Event('input', { bubbles: true }));
      await new Promise((r) => setTimeout(r, 100));
      document.getElementById('addSubmit').click();
      await new Promise((r) => setTimeout(r, 500));
      const after = {
        closed: !d.open,
        summary: document.getElementById('tableSummary').textContent,
        firstRow: document.querySelector('#memberBody tr td:nth-child(2)').textContent.replace(/\\s+/g, ' ').trim(),
      };
      return { opened, stayed, after };
    })()`,
    true
  );
  check('table 添加成员抽屉校验并新增到列表第 1 行', tableAdd.opened && tableAdd.stayed && tableAdd.after.closed && /共 13 条/.test(tableAdd.after.summary) && /许澄/.test(tableAdd.after.firstRow), tableAdd);

  const tableAction = await evaluate(
    `(async () => {
      const item = [...document.querySelectorAll('#memberBody tr')].find((r) => r.textContent.includes('林晚')).querySelector('wa-dropdown-item[data-action="view"]');
      item.click();
      await new Promise((r) => setTimeout(r, 300));
      return [...document.querySelectorAll('#pageToast wa-toast-item')].map((i) => i.textContent.trim()).join('|');
    })()`,
    true
  );
  check('table 行内操作菜单触发 wa-select 并提示', /林晚/.test(tableAction), tableAction);

  await checkThemeRoundTrip('table');
  await checkNoOverflow('table');
  await checkNoErrors('table');

  // =====================================================================
  // 6. dialog-flow.html
  // =====================================================================
  await goto('dialog-flow.html');
  await setTheme('cozy', 'dark');
  await shoot('dialog-flow-cozy-dark.png', 1440);
  await setTheme('cozy', 'light');

  const editRes = await evaluate(
    `(async () => {
      const open = document.getElementById('openEdit');
      open.focus();
      open.click();
      await new Promise((r) => setTimeout(r, 450));
      const d = document.getElementById('editDialog');
      const name = document.getElementById('editName');
      const save = document.getElementById('editSave');
      const opened = d.open;
      name.value = '';
      name.dispatchEvent(new Event('input', { bubbles: true }));
      await new Promise((r) => setTimeout(r, 180));
      save.click();
      await new Promise((r) => setTimeout(r, 200));
      const invalidStayed = d.open && name.validity.valid === false && save.loading === false;
      const invalidDetail = { open: d.open, value: name.value, valid: name.validity.valid, loading: save.loading, msg: name.validationMessage };
      name.value = '林晚';
      name.dispatchEvent(new Event('input', { bubbles: true }));
      await new Promise((r) => setTimeout(r, 100));
      save.click();
      await new Promise((r) => setTimeout(r, 120));
      const loadingNow = save.loading === true;
      await new Promise((r) => setTimeout(r, 1000));
      const closed = !d.open;
      await new Promise((r) => setTimeout(r, 500));
      return { opened, invalidStayed, invalidDetail, loadingNow, closed, active: document.activeElement && document.activeElement.id };
    })()`,
    true
  );
  check('dialog-flow 编辑弹窗：校验拦截 → 保存 loading → 关闭并恢复焦点', editRes.opened && editRes.invalidStayed && editRes.loadingNow && editRes.closed && editRes.active === 'openEdit', editRes);

  const delFlow = await evaluate(
    `(async () => {
      const open = document.getElementById('openDelete');
      open.focus();
      open.click();
      await new Promise((r) => setTimeout(r, 450));
      const d = document.getElementById('deleteDialog');
      const opened = d.open;
      document.getElementById('deleteCancel').click();
      await new Promise((r) => setTimeout(r, 650));
      return { opened, closed: !d.open, active: document.activeElement && document.activeElement.id };
    })()`,
    true
  );
  check('dialog-flow 危险确认取消后关闭并恢复焦点', delFlow.opened && delFlow.closed && delFlow.active === 'openDelete', delFlow);

  const drawerFlow = await evaluate(
    `(async () => {
      const open = document.getElementById('openPreview');
      open.focus();
      open.click();
      await new Promise((r) => setTimeout(r, 450));
      const d = document.getElementById('previewDrawer');
      const opened = d.open;
      document.getElementById('previewApply').click();
      await new Promise((r) => setTimeout(r, 650));
      return { opened, closed: !d.open, active: document.activeElement && document.activeElement.id };
    })()`,
    true
  );
  check('dialog-flow 预览抽屉打开、应用后关闭并恢复焦点', drawerFlow.opened && drawerFlow.closed && drawerFlow.active === 'openPreview', drawerFlow);

  const publishRes = await evaluate(
    `(async () => {
      const open = document.getElementById('openPublish');
      open.focus();
      open.click();
      await new Promise((r) => setTimeout(r, 450));
      const d = document.getElementById('publishDialog');
      const start = document.getElementById('publishStart');
      const fail = document.getElementById('simulateFail');
      const callout = document.getElementById('publishCallout');
      const progress = document.getElementById('publishProgress');
      const opened = d.open;
      fail.checked = true;
      start.click();
      await new Promise((r) => setTimeout(r, 120));
      const loading = start.loading === true;
      await new Promise((r) => setTimeout(r, 2200));
      const failed = { variant: callout.getAttribute('variant'), hidden: callout.hidden, text: callout.textContent, btnText: start.textContent.trim(), disabled: start.disabled, progress: progress.value };
      fail.checked = false;
      start.click();
      await new Promise((r) => setTimeout(r, 2200));
      const done = { variant: callout.getAttribute('variant'), hidden: callout.hidden, text: callout.textContent, btnText: start.textContent.trim(), disabled: start.disabled, progress: progress.value };
      return { opened, loading, failed, done };
    })()`,
    true
  );
  check('dialog-flow 发布：loading → 失败错误 Callout → 重试成功', publishRes.opened && publishRes.loading && publishRes.failed.variant === 'danger' && publishRes.failed.disabled === false && publishRes.failed.progress === 100 && /失败/.test(publishRes.failed.text) && publishRes.done.variant === 'success' && publishRes.done.disabled === true && publishRes.done.progress === 100 && /成功/.test(publishRes.done.text), publishRes);

  await checkThemeRoundTrip('dialog-flow');
  await checkNoOverflow('dialog-flow');
  await checkNoErrors('dialog-flow');

  // =====================================================================
  // 7. release.html
  // =====================================================================
  await goto('release.html');
  await setTheme('cozy', 'dark');
  await shoot('release-cozy-dark.png', 1440);
  await setTheme('cozy', 'light');

  const releaseGate = await evaluate(
    `(async () => {
      const version = document.getElementById('releaseVersion');
      const notes = document.getElementById('releaseNotes');
      const submit = document.getElementById('releaseSubmit');
      const dialog = document.getElementById('releaseConfirm');
      const callout = document.getElementById('releaseCallout');
      const step1 = document.querySelector('#releaseSteps [data-step="1"]');
      version.value = '4.1';
      version.dispatchEvent(new Event('input', { bubbles: true }));
      await new Promise((r) => setTimeout(r, 120));
      submit.click();
      await new Promise((r) => setTimeout(r, 300));
      const invalidBlocked = !dialog.open && callout.getAttribute('variant') === 'danger' && step1.getAttribute('data-state') === 'current';
      const invalidText = callout.textContent;
      version.value = '4.1.0-beta.1';
      version.dispatchEvent(new Event('input', { bubbles: true }));
      notes.value = '发布流程页面与无障碍门禁。';
      notes.dispatchEvent(new Event('input', { bubbles: true }));
      await new Promise((r) => setTimeout(r, 120));
      submit.focus();
      submit.click();
      await new Promise((r) => setTimeout(r, 450));
      const opened = dialog.open;
      const summary = {
        version: document.getElementById('confirmVersion').textContent,
        channel: document.getElementById('confirmChannel').textContent,
        themes: document.getElementById('confirmThemes').textContent,
        notes: document.getElementById('confirmNotes').textContent
      };
      document.getElementById('releaseConfirmCancel').click();
      await new Promise((r) => setTimeout(r, 650));
      const cancelled = !dialog.open;
      const active = document.activeElement && document.activeElement.id;
      return { invalidBlocked, invalidText, opened, summary, cancelled, active };
    })()`,
    true
  );
  check(
    'release 发布信息校验拦截，确认弹窗可取消并恢复焦点',
    releaseGate.invalidBlocked &&
      releaseGate.opened &&
      releaseGate.summary.version === 'v4.1.0-beta.1' &&
      /beta/.test(releaseGate.summary.channel) &&
      /5 套/.test(releaseGate.summary.themes) &&
      releaseGate.cancelled &&
      releaseGate.active === 'releaseSubmit',
    releaseGate
  );

  const releaseFlow = await evaluate(
    `(async () => {
      const submit = document.getElementById('releaseSubmit');
      const dialog = document.getElementById('releaseConfirm');
      const fail = document.getElementById('releaseFail');
      const callout = document.getElementById('releaseCallout');
      const progress = document.getElementById('releaseProgress');
      const badge = document.getElementById('releaseBadge');
      const history = document.getElementById('releaseHistory');
      const step4 = document.querySelector('#releaseSteps [data-step="4"]');
      submit.click();
      await new Promise((r) => setTimeout(r, 450));
      const reopened = dialog.open;
      fail.checked = true;
      document.getElementById('releaseConfirmGo').click();
      await new Promise((r) => setTimeout(r, 120));
      const loading = submit.loading === true && submit.disabled === true;
      await new Promise((r) => setTimeout(r, 2000));
      const failed = {
        variant: callout.getAttribute('variant'),
        text: callout.textContent,
        badge: badge.textContent,
        btnText: submit.textContent.trim(),
        disabled: submit.disabled,
        progress: progress.value,
        step4: step4.getAttribute('data-state'),
        rows: history.children.length
      };
      fail.checked = false;
      submit.click();
      await new Promise((r) => setTimeout(r, 450));
      const reopenedAfterFail = dialog.open;
      document.getElementById('releaseConfirmGo').click();
      await new Promise((r) => setTimeout(r, 2000));
      const done = {
        variant: callout.getAttribute('variant'),
        text: callout.textContent,
        badge: badge.textContent,
        btnText: submit.textContent.trim(),
        disabled: submit.disabled,
        progress: progress.value,
        firstRow: history.children[0] ? history.children[0].textContent : '',
        rows: history.children.length
      };
      document.getElementById('releaseReset').click();
      await new Promise((r) => setTimeout(r, 250));
      const reset = {
        version: document.getElementById('releaseVersion').value,
        progress: progress.value,
        badge: badge.textContent,
        btnText: submit.textContent.trim(),
        disabled: submit.disabled,
        step1: document.querySelector('#releaseSteps [data-step="1"]').getAttribute('data-state'),
        step5: document.querySelector('#releaseSteps [data-step="5"]').getAttribute('data-state')
      };
      return { reopened, loading, failed, reopenedAfterFail, done, reset };
    })()`,
    true
  );
  check(
    'release 发布：loading → 失败重试 → 成功追加记录 → 重置流程',
    releaseFlow.reopened &&
      releaseFlow.loading &&
      releaseFlow.failed.variant === 'danger' &&
      /失败/.test(releaseFlow.failed.text) &&
      releaseFlow.failed.badge === '失败' &&
      releaseFlow.failed.btnText === '重新发布' &&
      releaseFlow.failed.disabled === false &&
      releaseFlow.failed.progress === 80 &&
      releaseFlow.failed.step4 === 'error' &&
      releaseFlow.failed.rows === 3 &&
      releaseFlow.reopenedAfterFail &&
      releaseFlow.done.variant === 'success' &&
      /成功/.test(releaseFlow.done.text) &&
      releaseFlow.done.badge === '已发布' &&
      releaseFlow.done.btnText === '已发布' &&
      releaseFlow.done.disabled === true &&
      releaseFlow.done.progress === 100 &&
      /v4\.1\.0-beta\.1/.test(releaseFlow.done.firstRow) &&
      releaseFlow.done.rows === 4 &&
      releaseFlow.reset.version === '4.0.0-alpha.1' &&
      releaseFlow.reset.progress === 0 &&
      releaseFlow.reset.badge === '草稿' &&
      releaseFlow.reset.btnText === '开始发布' &&
      releaseFlow.reset.disabled === false &&
      releaseFlow.reset.step1 === 'current' &&
      releaseFlow.reset.step5 === 'todo',
    releaseFlow
  );

  await checkThemeRoundTrip('release');
  await checkNoOverflow('release');
  await checkNoErrors('release');

  // =====================================================================
  // 8. poster.html（海报扩展样板）
  // =====================================================================
  await goto('poster.html');
  await setTheme('cozy', 'light');
  await shoot('poster-cozy-light.png', 1440);
  await setTheme('rhine', 'dark');
  await shoot('poster-rhine-dark.png', 1440);
  await setTheme('cozy', 'light');

  const posterInfo = await evaluate(`(async () => {
    const main = document.getElementById('posterIdol');
    const label = document.getElementById('posterThemeName');
    const nav = document.querySelector('.pg-nav a[aria-current="page"]');
    const printBtn = document.getElementById('posterPrint');
    const posters = [...document.querySelectorAll('.pg-poster')];
    const types = posters.map((p) => p.dataset.posterType || '').join(',');
    const ratios = posters.map((p) => {
      const r = p.getBoundingClientRect();
      return r.width && r.height ? +(r.width / r.height).toFixed(2) : 0;
    });
    const out = {};
    for (const t of ['cozy', 'aqua', 'lumen', 'crisp', 'rhine']) {
      await CathiTheme.set({ theme: t, mode: 'light' });
      await new Promise((r) => setTimeout(r, 160));
      const cs = getComputedStyle(main);
      const body = main.querySelector('.pg-poster-body');
      const figure = main.querySelector('.pg-idol-figure');
      const promo = document.querySelector('#posterPromo .pg-promo-body');
      const product = document.querySelector('#posterProduct .pg-product-body');
      const movie = document.querySelector('#posterMovie .pg-movie-body');
      out[t] = {
        label: label ? label.textContent.trim() : '',
        radius: cs.borderTopLeftRadius,
        clip: cs.clipPath,
        bg: cs.backgroundColor,
        font: getComputedStyle(document.querySelector('.pg-idol-name')).fontFamily,
        border: cs.borderTopWidth,
        layout: getComputedStyle(main).getPropertyValue('--cathi-signature-layout').trim(),
        structure: [
          getComputedStyle(body).display,
          getComputedStyle(body).gridTemplateColumns,
          getComputedStyle(promo).display,
          getComputedStyle(product).display,
          getComputedStyle(movie).display,
          figure ? Math.round(figure.getBoundingClientRect().left) : 0,
        ].join('|'),
      };
    }
    await CathiTheme.set({ theme: 'cozy', mode: 'light' });
    return {
      theme: main ? 'ok' : 'missing',
      count: posters.length,
      types,
      ratios,
      nav: nav ? nav.textContent.trim() : '',
      print: !!printBtn,
      out,
    };
  })()`, true);
  check(
    'poster 五类独立版式齐备（明星/电影/宣传/商品/通知）、高度互不相同、导航高亮「海报」、切换五主题时外观与版式人格随之变化',
    posterInfo.theme === 'ok' && posterInfo.count === 5 && posterInfo.types === 'idol,movie,promo,product,notice' &&
      new Set(posterInfo.ratios).size === 5 && posterInfo.nav === '海报' && posterInfo.print &&
      posterInfo.out.cozy.label === '奶油手账' && posterInfo.out.rhine.label === '莱茵' &&
      new Set(Object.values(posterInfo.out).map((v) => v.bg)).size === 5 &&
      new Set(Object.values(posterInfo.out).map((v) => v.font)).size >= 4 &&
      posterInfo.out.cozy.radius !== posterInfo.out.crisp.radius &&
      posterInfo.out.rhine.clip !== 'none' && posterInfo.out.rhine.border === '2px' &&
      new Set(Object.values(posterInfo.out).map((v) => v.layout)).size === 5 &&
      new Set(Object.values(posterInfo.out).map((v) => v.structure)).size === 5 &&
      posterInfo.out.cozy.layout === 'journal' && posterInfo.out.aqua.layout === 'airy' &&
      posterInfo.out.lumen.layout === 'expressive' && posterInfo.out.crisp.layout === 'blueprint' &&
      posterInfo.out.rhine.layout === 'dossier',
    posterInfo
  );

  await checkThemeRoundTrip('poster');
  await checkNoOverflow('poster');
  await checkNoErrors('poster');

  // =====================================================================
  // 9. game.html（游戏界面扩展样板）
  // =====================================================================
  await goto('game.html');
  await setTheme('cozy', 'light');
  await shoot('game-cozy-light.png', 1440);
  await setTheme('rhine', 'dark');
  await shoot('game-rhine-dark.png', 1440);
  await setTheme('cozy', 'light');

  const gameInfo = await evaluate(`(async () => {
    const stage = document.querySelector('.pg-game-stage');
    const nav = document.querySelector('.pg-nav a[aria-current="page"]');
    const label = document.getElementById('gameThemeName');
    const out = {};
    for (const t of ['cozy', 'aqua', 'lumen', 'crisp', 'rhine']) {
      await CathiTheme.set({ theme: t, mode: 'light' });
      await new Promise((r) => setTimeout(r, 160));
      const cs = getComputedStyle(stage);
      const skills = getComputedStyle(document.querySelector('.pg-skill'));
      const lower = getComputedStyle(document.querySelector('.pg-game-lower'));
      const quest = getComputedStyle(document.querySelector('.pg-hud-quest'));
      const item = getComputedStyle(document.querySelector('.pg-game-item'));
      out[t] = {
        label: label ? label.textContent.trim() : '',
        radius: cs.borderTopLeftRadius,
        clip: cs.clipPath,
        filter: cs.filter,
        border: cs.borderTopWidth,
        bg: cs.backgroundColor,
        skillRadius: skills.borderTopLeftRadius,
        itemRadius: item.borderTopLeftRadius,
        questRadius: quest.borderTopLeftRadius,
        layout: cs.getPropertyValue('--cathi-signature-layout').trim(),
        structure: [
          cs.gridTemplateColumns,
          lower.gridTemplateColumns,
          quest.position,
          getComputedStyle(document.querySelector('.pg-hud-skills')).flexWrap,
          skills.borderTopLeftRadius,
        ].join('|'),
      };
    }
    await CathiTheme.set({ theme: 'cozy', mode: 'light' });
    return {
      theme: stage ? 'ok' : 'missing',
      nav: nav ? nav.textContent.trim() : '',
      out,
    };
  })()`, true);
  check(
    'game 五主题各有独立游戏版式人格（HUD 边框/切角/技能形状/场景色/面板栅格随之变化）',
    gameInfo.theme === 'ok' && gameInfo.nav === '游戏 UI' &&
      gameInfo.out.cozy.label === '奶油手账' && gameInfo.out.rhine.label === '莱茵' &&
      new Set(Object.values(gameInfo.out).map((v) => v.layout)).size === 5 &&
      new Set(Object.values(gameInfo.out).map((v) => v.structure)).size === 5 &&
      new Set(Object.values(gameInfo.out).map((v) => v.radius)).size >= 4 &&
      new Set(Object.values(gameInfo.out).map((v) => v.skillRadius)).size >= 3 &&
      new Set(Object.values(gameInfo.out).map((v) => v.itemRadius)).size >= 4 &&
      new Set(Object.values(gameInfo.out).map((v) => v.bg)).size >= 4 &&
      gameInfo.out.cozy.layout === 'journal' && gameInfo.out.aqua.layout === 'airy' &&
      gameInfo.out.lumen.layout === 'expressive' && gameInfo.out.crisp.layout === 'blueprint' &&
      gameInfo.out.rhine.layout === 'dossier' &&
      gameInfo.out.rhine.clip !== 'none' && gameInfo.out.rhine.filter !== 'none' &&
      gameInfo.out.rhine.border === '2px' && gameInfo.out.cozy.clip === 'none' &&
      gameInfo.out.aqua.questRadius !== gameInfo.out.crisp.questRadius,
    gameInfo
  );

  const gameUi = await evaluate(
    `(async () => {
      const skills = [...document.querySelectorAll('.pg-skill')];
      skills[1].click();
      const skill = {
        status: document.getElementById('gameSkillStatus').textContent,
        pressed: skills.map((b) => b.getAttribute('aria-pressed')).join(','),
      };
      const slots = [...document.querySelectorAll('.pg-game-slot')];
      slots[1].click();
      const slot = {
        pressed: slots.map((b) => b.getAttribute('aria-pressed')).join(','),
        equipped: slots.map((b) => b.classList.contains('is-equipped')).join(','),
      };
      const items = [...document.querySelectorAll('.pg-game-item')];
      items[2].click();
      const item = {
        detail: document.getElementById('gameItemDetail').textContent,
        pressed: items.filter((b) => b.getAttribute('aria-pressed') === 'true').length,
      };
      const open = document.getElementById('gameLootOpen');
      open.focus();
      open.click();
      await new Promise((r) => setTimeout(r, 450));
      const d = document.getElementById('gameLootDialog');
      const activeInDialog = (() => { let a = document.activeElement; while (a) { if (a === d) return true; a = a.shadowRoot && a.shadowRoot.activeElement ? a.shadowRoot.activeElement : null; } return false; })();
      return { skill, slot, item, dialogOpen: d.open, activeInDialog };
    })()`,
    true
  );
  await pressKey('Escape', 'Escape', 27);
  await sleep(650);
  const gameClosed = await evaluate(`({ open: document.getElementById('gameLootDialog').open, active: document.activeElement && document.activeElement.id })`);
  check(
    'game 技能/装备/背包与战利品弹窗可交互，Esc 关闭后焦点回到触发按钮',
    /星辉护盾/.test(gameUi.skill.status) && gameUi.skill.pressed === 'false,true,false,false' &&
      gameUi.slot.pressed === 'false,true,false,false' && gameUi.slot.equipped === 'false,true,false,false' &&
      /旧灯塔钥匙/.test(gameUi.item.detail) && gameUi.item.pressed === 1 &&
      gameUi.dialogOpen === true && gameUi.activeInDialog === true &&
      gameClosed.open === false && gameClosed.active === 'gameLootOpen',
    { ...gameUi, gameClosed }
  );

  await checkThemeRoundTrip('game');
  await checkNoOverflow('game');
  await checkNoErrors('game');

  // 手机竖版截图（真实页面抽查）
  await goto('table.html');
  await setTheme('cozy', 'light');
  await shoot('table-390.png', 390, 1600);
  await goto('settings.html');
  await shoot('settings-390.png', 390, 2400);
  await goto('dashboard.html');
  await setTheme('cozy', 'light');
  await shoot('dashboard-390.png', 390, 1900);
  await goto('form-long.html');
  await shoot('form-long-390.png', 390, 2600);
  await goto('release.html');
  await setTheme('cozy', 'light');
  await shoot('release-390.png', 390, 2400);
  await goto('poster.html');
  await setTheme('cozy', 'light');
  await shoot('poster-390.png', 390, 4200);
  await goto('game.html');
  await setTheme('cozy', 'light');
  await shoot('game-390.png', 390);

  // 视觉基线汇总：普通模式要求全部一致；--update-baseline 会先重写基线再通过
  const visualBad = visualResults.filter((v) => !v.ok);
  const visualDetail = UPDATE_BASELINE
    ? { updated: visualResults.length, dir: 'tests/visual-baseline/' }
    : {
        total: visualResults.length,
        passed: visualResults.length - visualBad.length,
        failed: visualBad.map((v) => ({ name: v.name, status: v.status, ratio: v.ratio, diffFile: v.diffFile, expected: v.expected, actual: v.actual })),
        maxRatio: Math.max(0, ...visualResults.map((v) => v.ratio || 0)),
      };
  check(
    UPDATE_BASELINE ? `视觉基线已更新：${visualResults.length} 张截图` : `视觉基线：${visualResults.length} 张截图与 tests/visual-baseline/ 一致`,
    visualBad.length === 0,
    visualDetail
  );
} catch (e) {
  console.error('回归脚本异常：', e);
  results.push({ name: '脚本异常', ok: false });
} finally {
  try {
    if (send) await send('Browser.close');
  } catch (e) {
    /* ignore */
  }
  try {
    ws && ws.close();
  } catch (e) {
    /* ignore */
  }
  try {
    proc.kill();
  } catch (e) {
    /* ignore */
  }
  if (serverProc) {
    try {
      serverProc.kill();
    } catch (e) {
      /* ignore */
    }
  }
  await sleep(600);
  try {
    fs.rmSync(userDir, { recursive: true, force: true });
  } catch (e) {
    /* ignore */
  }
  const passed = results.filter((r) => r.ok).length;
  const failed = results.length - passed;
  console.log(`\n合计 ${results.length} 项检查：通过 ${passed}，失败 ${failed}；截图目录：.trash_tmp/verify/`);
  if (failed > 0) {
    for (const r of results.filter((x) => !x.ok)) console.log('  ✗ ' + r.name);
    process.exitCode = 1;
  }
}