/* ============================================================
   navigation.js: start menu, desktop shortcuts,
   window controls (minimize / close / restore), taskbar windows,
   and active-window state.
   ============================================================ */
(function () {
  'use strict';

  var SECTION_IDS = ['about', 'services', 'projects', 'experience', 'contact'];
  var TASKBAR_ICONS = {
    about: 'i-user',
    services: 'i-toolbox',
    projects: 'i-folder',
    experience: 'i-briefcase',
    contact: 'i-mail'
  };
  var menu, menuBtn;

  function $(id) { return document.getElementById(id); }

  function each(list, fn) { Array.prototype.forEach.call(list, fn); }

  /* ---------- Start menu ---------- */

  function openMenu(open) {
    menu.hidden = !open;
    menuBtn.setAttribute('aria-expanded', String(open));
    if (open) {
      var first = menu.querySelector('.start-item');
      if (first) first.focus({ preventScroll: true });
    }
  }

  function initStartMenu() {
    menu = $('start-menu');
    menuBtn = $('start-btn');
    if (!menu || !menuBtn) return;

    menuBtn.addEventListener('click', function (e) {
      e.stopPropagation();
      openMenu(menu.hidden);
    });

    document.addEventListener('pointerdown', function (e) {
      if (!menu.hidden && !menu.contains(e.target) && !menuBtn.contains(e.target)) openMenu(false);
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !menu.hidden) {
        openMenu(false);
        menuBtn.focus();
      }
    });

    var restore = $('restore-all');
    if (restore) {
      restore.addEventListener('click', function () {
        SECTION_IDS.forEach(function (id) {
          var win = $(id);
          if (win) {
            win.classList.remove('is-closed');
            setMinimized(win, false);
            if (window.WindowDrag) window.WindowDrag.position(win);
            setActive(win);
          }
        });
        openMenu(false);
      });
    }
  }

  /* ---------- Windows ---------- */

  function windowTitle(win) {
    var t = win.querySelector('.window-title');
    return t ? t.textContent.trim() : 'window';
  }

  function setMinimized(win, minimized) {
    win.classList.toggle('is-minimized', minimized);
    var btn = win.querySelector('.win-btn[data-action="minimize"]');
    if (btn) {
      btn.setAttribute('aria-pressed', String(minimized));
      btn.setAttribute('aria-label', (minimized ? 'Restore ' : 'Minimize ') + windowTitle(win));
    }
    syncTaskbar();
  }

  function setActive(win) {
    each(document.querySelectorAll('.window.is-active'), function (w) {
      if (w !== win) w.classList.remove('is-active');
    });
    if (win) {
      win.classList.add('is-active');
      if (window.WindowDrag) window.WindowDrag.bringToFront(win);
    }
    syncTaskbar();
  }

  function createTaskbarButton(win, list) {
    var title = windowTitle(win);
    var icon = TASKBAR_ICONS[win.id];
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'task-btn';
    btn.setAttribute('data-target', win.id);
    btn.setAttribute('aria-label', 'Show ' + title);
    btn.title = title;
    btn.innerHTML = '<svg class="icon-sm" aria-hidden="true"><use href="#' + icon + '"></use></svg><span></span>';
    btn.querySelector('span').textContent = title;
    btn.addEventListener('click', function () {
      if (win.classList.contains('is-minimized')) {
        setMinimized(win, false);
        setActive(win);
      } else if (win.classList.contains('is-active')) {
        setMinimized(win, true);
      } else {
        setMinimized(win, false);
        setActive(win);
      }
    });
    list.appendChild(document.createElement('li')).appendChild(btn);
    return btn;
  }

  function syncTaskbar() {
    var list = $('task-list');
    if (!list) return;

    SECTION_IDS.forEach(function (id) {
      var win = $(id);
      if (!win) return;
      var btn = list.querySelector('[data-target="' + id + '"]');

      if (win.classList.contains('is-closed')) {
        if (btn) btn.closest('li').remove();
        return;
      }

      if (!btn) btn = createTaskbarButton(win, list);
      var minimized = win.classList.contains('is-minimized');
      var active = win.classList.contains('is-active') && !minimized;
      btn.classList.toggle('is-active', active);
      btn.classList.toggle('is-minimized', minimized);
      btn.setAttribute('aria-pressed', String(active));
      btn.setAttribute('aria-label', minimized ? 'Restore ' + windowTitle(win) : 'Show ' + windowTitle(win));
    });

    list.hidden = list.children.length === 0;
  }

  function goTo(id) {
    var win = $(id);
    if (!win) return;
    win.classList.remove('is-closed');
    setMinimized(win, false);
    if (window.WindowDrag) window.WindowDrag.position(win);
    setActive(win);
    if (menu && !menu.hidden) openMenu(false);
    win.focus({ preventScroll: true });
  }

  function initTargets() {
    each(document.querySelectorAll('[data-target]'), function (el) {
      el.addEventListener('click', function (e) {
        e.preventDefault();
        var id = el.getAttribute('data-target');
        goTo(id);
        if (history.replaceState) history.replaceState(null, '', '#' + id);
      });
    });
  }

  function initWindowControls() {
    var desktop = $('desktop');
    if (!desktop) return;

    SECTION_IDS.forEach(function (id) {
      var win = $(id);
      if (win) win.setAttribute('tabindex', '-1');
    });

    desktop.addEventListener('click', function (e) {
      var btn = e.target.closest('.win-btn');
      if (!btn) return;
      var win = btn.closest('.window');
      if (!win) return;
      var action = btn.getAttribute('data-action');
      if (action === 'minimize') {
        setMinimized(win, !win.classList.contains('is-minimized'));
      } else if (action === 'close') {
        win.classList.add('is-closed');
        win.classList.remove('is-active');
        syncTaskbar();
        if (window.location.hash === '#' + win.id && history.replaceState) {
          history.replaceState(null, '', window.location.pathname + window.location.search);
        }
      }
    });

    // Double-click a title bar to minimize/restore.
    desktop.addEventListener('dblclick', function (e) {
      var bar = e.target.closest('.titlebar');
      if (!bar || e.target.closest('.win-btn')) return;
      var win = bar.closest('.window');
      if (win) setMinimized(win, !win.classList.contains('is-minimized'));
    });

    // Clicking inside a window makes it active.
    desktop.addEventListener('pointerdown', function (e) {
      var win = e.target.closest('.window');
      if (win) setActive(win);
    });
  }

  function init() {
    var desktop = $('desktop');
    if (desktop) desktop.classList.add('has-focus');
    initStartMenu();
    initTargets();
    initWindowControls();
    initClock();
    var initialTarget = window.location.hash.slice(1);
    if (SECTION_IDS.indexOf(initialTarget) !== -1) goTo(initialTarget);
  }

  function initClock() {
    var clock = $('clock');
    if (!clock) return;

    function tick() {
      var now = new Date();
      clock.textContent = now.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
      clock.title = now.toLocaleDateString('en-US', {
        weekday: 'long', year: 'numeric', month: 'long', day: 'numeric'
      });
      clock.dateTime = now.toISOString();
    }

    tick();
    window.setInterval(tick, 15000);
  }

  window.Navigation = { init: init };
})();
