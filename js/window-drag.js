(function () {
  'use strict';

  var sequence = 0;
  var nextZ = 30;

  function each(list, fn) {
    Array.prototype.forEach.call(list, fn);
  }

  function bringToFront(win) {
    win.style.zIndex = String(++nextZ);
  }

  function clampPosition(win, left, top) {
    var rect = win.getBoundingClientRect();
    var titlebar = win.querySelector('.titlebar');
    var taskbar = document.querySelector('.taskbar');
    var taskbarHeight = taskbar ? taskbar.getBoundingClientRect().height : 0;
    var maxLeft = Math.max(0, window.innerWidth - rect.width);
    var maxTop = Math.max(0, window.innerHeight - taskbarHeight - (titlebar ? titlebar.offsetHeight : 0));

    win.style.left = Math.max(0, Math.min(left, maxLeft)) + 'px';
    win.style.top = Math.max(0, Math.min(top, maxTop)) + 'px';
    win.style.transform = 'none';
  }

  function position(win) {
    if (win.dataset.positioned === 'true') return;
    var rect = win.getBoundingClientRect();
    var taskbar = document.querySelector('.taskbar');
    var taskbarHeight = taskbar ? taskbar.getBoundingClientRect().height : 0;
    var offset = (sequence++ % 5) * 24;
    clampPosition(
      win,
      (window.innerWidth - rect.width) / 2 + offset,
      (window.innerHeight - taskbarHeight - rect.height) / 2 + offset
    );
    win.dataset.positioned = 'true';
  }

  function makePageWindowFloating(win, rect) {
    var titlebar = win.querySelector('.titlebar');
    var body = win.querySelector('.window-body');
    var taskbar = document.querySelector('.taskbar');
    var taskbarHeight = taskbar ? taskbar.getBoundingClientRect().height : 0;

    win.style.position = 'fixed';
    win.style.left = rect.left + 'px';
    win.style.top = rect.top + 'px';
    win.style.width = Math.min(rect.width, window.innerWidth - 16) + 'px';
    win.style.maxHeight = Math.max(0, window.innerHeight - taskbarHeight - 16) + 'px';
    win.style.overflow = 'hidden';
    win.style.transform = 'none';
    if (body) {
      body.style.minHeight = '0';
      body.style.overflow = 'auto';
    }
    if (titlebar) titlebar.style.flexShrink = '0';
  }

  function init() {
    each(document.querySelectorAll('.window .titlebar'), function (bar) {
      var win = bar.closest('.window');
      var drag = null;

      bar.addEventListener('pointerdown', function (e) {
        if (e.target.closest('.win-btn') || e.button !== 0 || !bar.setPointerCapture) return;
        var rect = win.getBoundingClientRect();
        if (!win.closest('.desktop')) makePageWindowFloating(win, rect);
        drag = {
          pointerId: e.pointerId,
          startX: e.clientX,
          startY: e.clientY,
          left: rect.left,
          top: rect.top
        };
        bringToFront(win);
        bar.setPointerCapture(e.pointerId);
        e.preventDefault();
      });

      bar.addEventListener('pointermove', function (e) {
        if (!drag || drag.pointerId !== e.pointerId) return;
        clampPosition(win, drag.left + e.clientX - drag.startX, drag.top + e.clientY - drag.startY);
      });

      function stopDragging(e) {
        if (!drag || drag.pointerId !== e.pointerId) return;
        drag = null;
      }

      bar.addEventListener('pointerup', stopDragging);
      bar.addEventListener('pointercancel', stopDragging);
      bar.addEventListener('lostpointercapture', function () { drag = null; });
    });

    window.addEventListener('resize', function () {
      each(document.querySelectorAll('.window[data-positioned="true"], .window[style*="position: fixed"]'), function (win) {
        var rect = win.getBoundingClientRect();
        clampPosition(win, rect.left, rect.top);
      });
    });
  }

  window.WindowDrag = {
    bringToFront: bringToFront,
    init: init,
    position: position
  };

  init();
})();
