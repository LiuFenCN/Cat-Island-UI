/*!
 * Cat Island UI v4 · 主题运行时
 * 唯一入口：CathiTheme.set({ theme, mode })
 * 根属性：<html data-cathi-theme="<id>" data-cathi-mode="light|dark">
 * 偏好存储：localStorage['cathi.theme'] = {"theme":"cozy","mode":"system"}
 */
(function () {
  'use strict';

  var THEMES = [
    { id: 'cozy', name: '奶油手账', description: '默认主题。奶油纸张底色、薄荷主色与软糖式圆角，温暖、松弛、有手账感；亮/暗两套。' },
    { id: 'aqua', name: '清透', description: '参考 Apple HIG 的清透气质：中性冷灰底、系统字体、克制的蓝色强调与轻材质；亮/暗两套。' },
    { id: 'lumen', name: '明快', description: '参考 Material 3 的明快气质：紫调主色与柔色容器、大圆角、清晰的层级与强调字重；亮/暗两套。' },
    { id: 'crisp', name: '利落', description: '参考 Fluent 2 的利落气质：灰阶底、清晰描边、紧凑控件与较快的动效节奏；亮/暗两套。' },
    { id: 'rhine', name: '莱茵', description: '工业档案与实验终端气质：暖纸档案纸与深夜墨绿底、信号橙与酸橙绿双强调、0 圆角切角、2px 墨线、硬投影与点阵颗粒；亮/暗两套。' },
  ];
  var THEME_IDS = THEMES.map(function (t) { return t.id; });
  var DEFAULT_THEME = 'cozy';
  var DEFAULT_MODE = 'light';
  var STORAGE_KEY = 'cathi.theme';
  var LINK_ATTR = 'data-cathi-theme-css';

  var root = document.documentElement;
  var mq = typeof window.matchMedia === 'function'
    ? window.matchMedia('(prefers-color-scheme: dark)')
    : null;

  var state = {
    theme: DEFAULT_THEME,
    mode: DEFAULT_MODE,
    resolvedMode: DEFAULT_MODE,
    ready: false,
  };
  // 必须在脚本执行时立即解析（此时 document.currentScript 才是 cathi.js），
  // 不能等到 DOMContentLoaded / 业务脚本调用 init() 时再解析。
  var baseUrl = scriptBase();
  var initPromise = null;
  var loading = Object.create(null); // themeId -> Promise
  var bound = false;

  function warn(msg) {
    if (typeof console !== 'undefined' && console.warn) console.warn('[CathiTheme] ' + msg);
  }

  function scriptBase() {
    if (typeof window.CATHI_THEME_BASE === 'string' && window.CATHI_THEME_BASE) {
      return window.CATHI_THEME_BASE.replace(/\/?$/, '/');
    }
    var cs = document.currentScript;
    if (!cs) {
      var scripts = document.querySelectorAll('script[src*="cathi"]');
      cs = scripts.length ? scripts[scripts.length - 1] : null;
    }
    if (cs && cs.src) {
      try {
        return new URL('./themes/', cs.src).href.replace(/\/?$/, '/');
      } catch (e) {
        return null;
      }
    }
    return null;
  }

  function resolveMode(mode) {
    if (mode === 'dark') return 'dark';
    if (mode === 'system') return mq && mq.matches ? 'dark' : 'light';
    return 'light';
  }

  function normalizeTheme(theme) {
    if (THEME_IDS.indexOf(theme) !== -1) return theme;
    if (theme !== undefined && theme !== null) {
      warn('未知主题 "' + theme + '"，已回退到默认主题 "' + DEFAULT_THEME + '"。可用主题：' + THEME_IDS.join(', '));
    }
    return DEFAULT_THEME;
  }

  function normalizeMode(mode) {
    if (mode === 'light' || mode === 'dark' || mode === 'system') return mode;
    if (mode !== undefined && mode !== null) {
      warn('未知模式 "' + mode + '"，已回退到 "light"。可选：light / dark / system');
    }
    return DEFAULT_MODE;
  }

  function readStore() {
    try {
      var raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      var data = JSON.parse(raw);
      if (data && typeof data === 'object') return data;
    } catch (e) {
      /* localStorage 不可用或数据损坏时忽略 */
    }
    return null;
  }

  function writeStore() {
    try {
      window.localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ theme: state.theme, mode: state.mode })
      );
    } catch (e) {
      /* 隐私模式等场景下写入失败不影响当前会话 */
    }
  }

  function themeHref(id) {
    return baseUrl + id + '.css';
  }

  function findLink(id) {
    var links = document.querySelectorAll('link[rel="stylesheet"]');
    for (var i = 0; i < links.length; i++) {
      var l = links[i];
      if (l.getAttribute(LINK_ATTR) === id) return l;
      var href = l.getAttribute('href') || '';
      if (new RegExp('(^|/)themes/' + id + '\\.css([?#]|$)').test(href)) return l;
    }
    return null;
  }

  function isLoaded(link) {
    try {
      // 同源样式表加载完成后 link.sheet 可访问
      return !!link.sheet;
    } catch (e) {
      return link.dataset && link.dataset.cathiThemeLoaded === '1';
    }
  }

  function ensureThemeCss(id) {
    if (!baseUrl) {
      warn('未找到 cathi.js 的加载地址，无法自动注入主题样式。请把 cathi.js 放在 dist/ 下，或在 cathi.js 之前设置 window.CATHI_THEME_BASE = "/dist/themes/"。');
      return Promise.resolve(false);
    }
    if (loading[id]) return loading[id];

    var existing = findLink(id);
    if (existing) {
      if (isLoaded(existing)) {
        loading[id] = Promise.resolve(true);
        return loading[id];
      }
      loading[id] = new Promise(function (resolve) {
        existing.addEventListener('load', function () { resolve(true); }, { once: true });
        existing.addEventListener('error', function () {
          existing.dataset.cathiThemeLoaded = '0';
          resolve(false);
        }, { once: true });
        // 事件可能已错过，兜底轮询一次
        setTimeout(function () {
          if (isLoaded(existing)) resolve(true);
        }, 50);
      });
      return loading[id];
    }

    var link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = themeHref(id);
    link.setAttribute(LINK_ATTR, id);
    loading[id] = new Promise(function (resolve) {
      link.addEventListener('load', function () {
        link.dataset.cathiThemeLoaded = '1';
        resolve(true);
      }, { once: true });
      link.addEventListener('error', function () {
        warn('主题样式加载失败：' + link.href + '（请检查路径或改用 dist/themes/' + id + '.css）');
        resolve(false);
      }, { once: true });
      document.head.appendChild(link);
    });
    return loading[id];
  }

  function apply() {
    state.resolvedMode = resolveMode(state.mode);
    root.setAttribute('data-cathi-theme', state.theme);
    root.setAttribute('data-cathi-mode', state.resolvedMode);
  }

  function emit() {
    var detail = {
      theme: state.theme,
      mode: state.mode,
      resolvedMode: state.resolvedMode,
      themeInfo: THEMES[THEME_IDS.indexOf(state.theme)] || null,
    };
    try {
      document.dispatchEvent(new CustomEvent('cathi:themechange', { detail: detail }));
    } catch (e) {
      /* 极旧环境无 CustomEvent 时静默 */
    }
  }

  function onSystemChange() {
    if (state.mode !== 'system') return;
    var next = resolveMode('system');
    if (next === state.resolvedMode) return;
    state.resolvedMode = next;
    root.setAttribute('data-cathi-mode', next);
    emit();
  }

  function bindSystem() {
    if (bound || !mq) return;
    bound = true;
    if (typeof mq.addEventListener === 'function') mq.addEventListener('change', onSystemChange);
    else if (typeof mq.addListener === 'function') mq.addListener(onSystemChange);
  }

  /**
   * 切换主题或模式。唯一公开入口。
   * @param {{theme?: string, mode?: 'light'|'dark'|'system'}} next
   * @returns {Promise<{theme:string, mode:string, resolvedMode:string}>}
   */
  function set(next) {
    var opts = next || {};
    var wantTheme = opts.theme === undefined ? state.theme : normalizeTheme(opts.theme);
    var wantMode = opts.mode === undefined ? state.mode : normalizeMode(opts.mode);

    return ensureThemeCss(wantTheme).then(function () {
      state.theme = wantTheme;
      state.mode = wantMode;
      apply();
      writeStore();
      bindSystem();
      emit();
      return get();
    });
  }

  function get() {
    return {
      theme: state.theme,
      mode: state.mode,
      resolvedMode: state.resolvedMode,
    };
  }

  function list() {
    return THEMES.map(function (t) {
      return {
        id: t.id,
        name: t.name,
        description: t.description,
        default: t.id === DEFAULT_THEME,
      };
    });
  }

  function init() {
    if (initPromise) return initPromise;

    var stored = readStore();
    var attrTheme = root.getAttribute('data-cathi-theme') || undefined;
    var attrMode = root.getAttribute('data-cathi-mode') || undefined;
    var theme = stored && stored.theme !== undefined ? stored.theme : attrTheme;
    var mode = stored && stored.mode !== undefined ? stored.mode : attrMode;

    state.theme = normalizeTheme(theme === undefined ? DEFAULT_THEME : theme);
    state.mode = normalizeMode(mode === undefined ? DEFAULT_MODE : mode);
    state.ready = true;

    bindSystem();
    // 先确保样式就绪再落根属性，避免无样式瞬间
    initPromise = ensureThemeCss(state.theme).then(function () {
      apply();
      emit();
      return get();
    });
    return initPromise;
  }

  window.CathiTheme = {
    set: set,
    get: get,
    list: list,
    init: init,
    themes: THEMES.slice(),
    defaultTheme: DEFAULT_THEME,
    storageKey: STORAGE_KEY,
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () { init(); });
  } else {
    init();
  }
})();