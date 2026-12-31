/* 预览页共享顶栏：品牌 / 页面导航 / 主题下拉 / 明暗模式。由 shell.js 注入。 */
(function () {
  'use strict';

  var THEMES = [
    { id: 'cozy', name: '奶油手账' },
    { id: 'aqua', name: '清透' },
    { id: 'lumen', name: '明快' },
    { id: 'crisp', name: '利落' },
    { id: 'rhine', name: '莱茵' },
  ];
  var PAGES = [
    { file: 'index.html', href: './', label: '主题预览' },
    { file: 'components.html', href: './components.html', label: '组件' },
    { file: 'dashboard.html', href: './dashboard.html', label: '仪表盘' },
    { file: 'form-long.html', href: './form-long.html', label: '长表单' },
    { file: 'settings.html', href: './settings.html', label: '设置' },
    { file: 'login.html', href: './login.html', label: '登录' },
    { file: 'table.html', href: './table.html', label: '表格' },
    { file: 'dialog-flow.html', href: './dialog-flow.html', label: '弹窗流程' },
    { file: 'release.html', href: './release.html', label: '发布流程' },
    { file: 'poster.html', href: './poster.html', label: '海报' },
    { file: 'game.html', href: './game.html', label: '游戏 UI' },
  ];

  function currentFile() {
    var p = window.location.pathname;
    if (p.endsWith('/')) return 'index.html';
    var seg = p.substring(p.lastIndexOf('/') + 1);
    return seg || 'index.html';
  }

  function nameOf(id) {
    for (var i = 0; i < THEMES.length; i++) if (THEMES[i].id === id) return THEMES[i].name;
    return id;
  }

  var shell = document.querySelector('.pg-shell');
  if (!shell) return;
  var cur = currentFile();

  var header = document.createElement('header');
  header.className = 'pg-topbar';
  header.innerHTML =
    '<a class="pg-brand pg-brand-link" href="./">' +
      '<span class="pg-logo" aria-hidden="true">CI</span>' +
      '<span class="pg-brand-copy">' +
        '<span class="cathi-title-sm">Cat Island UI</span>' +
        '<span class="cathi-caption cathi-muted">v4 · Web Awesome + Cat Island 主题层</span>' +
      '</span>' +
    '</a>' +
    '<nav class="pg-nav" aria-label="页面导航">' +
      PAGES.map(function (p) {
        return '<a href="' + p.href + '"' + (p.file === cur ? ' aria-current="page"' : '') + '>' + p.label + '</a>';
      }).join('') +
    '</nav>' +
    '<div class="pg-topbar-tools">' +
      '<wa-dropdown class="pg-theme-picker">' +
        '<wa-button slot="trigger" appearance="outlined" size="s" aria-label="切换主题">主题：<span id="themePickerLabel">' + nameOf('cozy') + '</span></wa-button>' +
        THEMES.map(function (t) {
          return '<wa-dropdown-item data-theme="' + t.id + '">' + t.name + '（' + t.id + '）</wa-dropdown-item>';
        }).join('') +
      '</wa-dropdown>' +
      '<div class="pg-mode" role="group" aria-label="明暗模式">' +
        '<button type="button" class="pg-chip" data-mode="light" aria-pressed="true">亮色</button>' +
        '<button type="button" class="pg-chip" data-mode="dark" aria-pressed="false">暗色</button>' +
        '<button type="button" class="pg-chip" data-mode="system" aria-pressed="false">跟随系统</button>' +
      '</div>' +
    '</div>';

  shell.insertBefore(header, shell.firstChild);

  var picker = header.querySelector('.pg-theme-picker');
  var label = header.querySelector('#themePickerLabel');
  if (picker) {
    picker.addEventListener('wa-select', function (e) {
      var item = e.detail && e.detail.item;
      if (!item) return;
      var id = item.getAttribute('data-theme');
      if (id && window.CathiTheme) window.CathiTheme.set({ theme: id });
    });
  }

  document.addEventListener('cathi:themechange', function (e) {
    if (e.detail && label) label.textContent = nameOf(e.detail.theme);
  });

  if (window.CathiTheme) {
    window.CathiTheme.init().then(function (ui) {
      if (label) label.textContent = nameOf(ui.theme);
    });
  }
})();