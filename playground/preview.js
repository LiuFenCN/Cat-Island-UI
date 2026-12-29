(function () {
  'use strict';

  var themeCards = Array.prototype.slice.call(document.querySelectorAll('.pg-theme-card'));
  var modeBtns = Array.prototype.slice.call(document.querySelectorAll('.pg-chip[data-mode]'));
  var themeState = document.getElementById('themeState');
  var heroThemeName = document.getElementById('heroThemeName');
  var heroModeName = document.getElementById('heroModeName');

  function themeInfo(id) {
    var list = window.CathiTheme && window.CathiTheme.themes ? window.CathiTheme.themes : [];
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return { id: id, name: id };
  }

  function sync(ui) {
    var info = themeInfo(ui.theme);
    themeCards.forEach(function (card) {
      card.setAttribute('aria-pressed', String(card.getAttribute('data-theme') === ui.theme));
    });
    modeBtns.forEach(function (btn) {
      btn.setAttribute('aria-pressed', String(btn.getAttribute('data-mode') === ui.mode));
    });
    var resolved = ui.resolvedMode === 'dark' ? '暗色' : '亮色';
    var modeLabel = ui.mode === 'system' ? '跟随系统（' + resolved + '）' : resolved;
    if (themeState) themeState.textContent = '当前：' + info.name + ' · ' + modeLabel;
    if (heroThemeName) heroThemeName.textContent = info.name;
    if (heroModeName) heroModeName.textContent = modeLabel;
  }

  themeCards.forEach(function (card) {
    card.addEventListener('click', function () {
      if (window.CathiTheme) window.CathiTheme.set({ theme: card.getAttribute('data-theme') });
    });
  });

  modeBtns.forEach(function (btn) {
    btn.addEventListener('click', function () {
      if (window.CathiTheme) window.CathiTheme.set({ mode: btn.getAttribute('data-mode') });
    });
  });

  document.addEventListener('cathi:themechange', function (e) {
    if (e && e.detail) sync(e.detail);
  });

  // 主题色卡小样：直接读取构建产物 dist/tokens.json，避免预览页写死颜色
  if (typeof window.fetch === 'function') {
    fetch('/dist/tokens.json')
      .then(function (res) {
        return res.ok ? res.json() : null;
      })
      .then(function (data) {
        if (!data || !data.themes) return;
        themeCards.forEach(function (card) {
          var id = card.getAttribute('data-theme');
          var theme = data.themes[id];
          if (!theme) return;
          // dist/tokens.json 里每个模式是扁平键：color.bg-canvas、color.bg-surface……
          var c = theme.modes.light;
          var sw = card.querySelector('.pg-theme-swatch');
          if (!sw) return;
          sw.style.setProperty('--sw-1', c['color.bg-canvas']);
          sw.style.setProperty('--sw-2', c['color.bg-surface']);
          sw.style.setProperty('--sw-3', c['color.action-primary-bg']);
          sw.style.setProperty('--sw-4', c['color.text-primary']);
          Array.prototype.forEach.call(sw.children, function (el, i) {
            el.style.backgroundColor = 'var(--sw-' + (i + 1) + ')';
          });
        });
      })
      .catch(function () {
        /* 预览小样失败不影响主题切换 */
      });
  }

  // 邀请弹窗
  var dialog = document.getElementById('inviteDialog');
  var openBtn = document.getElementById('openInvite');
  var cancelBtn = document.getElementById('cancelInvite');
  var confirmBtn = document.getElementById('confirmInvite');
  if (openBtn && dialog) {
    openBtn.addEventListener('click', function () {
      dialog.open = true;
    });
  }
  if (cancelBtn && dialog) {
    cancelBtn.addEventListener('click', function () {
      dialog.open = false;
    });
  }
  if (confirmBtn && dialog) {
    confirmBtn.addEventListener('click', function () {
      dialog.open = false;
    });
  }

  if (window.CathiTheme) {
    window.CathiTheme.init().then(sync);
  }
})();