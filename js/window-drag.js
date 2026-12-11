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
    var left = Math.max(0, Math.min(rect.left, window.innerWidth - 180));
    var top = Math.max(0, Math.min(rect.top, window.innerHeight - taskbarHeight - (titlebar ? titlebar.offsetHeight : 0)));

    win.style.position = 'fixed';
    win.style.left = left + 'px';
    win.style.top = top + 'px';
    win.style.width = Math.min(rect.width, window.innerWidth - left) + 'px';
    win.style.maxHeight = Math.max(0, window.innerHeight - taskbarHeight - top - 8) + 'px';
    win.style.overflow = 'hidden';
    win.style.transform = 'none';
    win.dataset.dragFloating = 'true';
    if (body) {
      body.style.minHeight = '0';
      body.style.overflow = 'auto';
    }
    if (titlebar) titlebar.style.flexShrink = '0';
  }

  function preparePageWindowResize(win, rect) {
    if (win.closest('.desktop') || win.dataset.resizePrepared === 'true') return;
    var body = win.querySelector('.window-body');
    win.style.width = rect.width + 'px';
    win.style.height = rect.height + 'px';
    win.style.overflow = 'hidden';
    win.dataset.resizePrepared = 'true';
    if (body) {
      body.style.minHeight = '0';
      body.style.overflow = 'auto';
    }
  }

  function resizeBounds(win) {
    var rect = win.getBoundingClientRect();
    var titlebar = win.querySelector('.titlebar');
    var taskbar = document.querySelector('.taskbar');
    var taskbarHeight = taskbar ? taskbar.getBoundingClientRect().height : 0;
    var titlebarHeight = titlebar ? titlebar.offsetHeight : 34;
    var minWidth = Math.min(260, window.innerWidth);
    var minHeight = Math.min(160, Math.max(1, window.innerHeight - taskbarHeight - titlebarHeight - 8));
    var left = Math.max(0, Math.min(rect.left, window.innerWidth - minWidth));
    var pageFlow = !win.closest('.desktop') && win.dataset.dragFloating !== 'true';
    var top = pageFlow
      ? rect.top
      : Math.max(0, Math.min(rect.top, window.innerHeight - taskbarHeight - titlebarHeight - minHeight));

    return {
      left: left,
      top: top,
      minWidth: minWidth,
      maxWidth: Math.max(minWidth, window.innerWidth - left),
      minHeight: minHeight,
      maxHeight: pageFlow
        ? Math.max(rect.height, window.innerHeight * 2)
        : Math.max(minHeight, window.innerHeight - taskbarHeight - top - 8)
    };
  }

  function resizeWindow(win, width, height) {
    var bounds = resizeBounds(win);
    win.style.width = Math.max(bounds.minWidth, Math.min(width, bounds.maxWidth)) + 'px';
    win.style.height = Math.max(bounds.minHeight, Math.min(height, bounds.maxHeight)) + 'px';
  }

  function addResizeHandle(win) {
    var title = win.querySelector('.window-title');
    var handle = document.createElement('button');
    var drag = null;
    handle.type = 'button';
    handle.className = 'window-resize-handle';
    handle.setAttribute('aria-label', 'Resize ' + (title ? title.textContent.trim() : 'window'));
    handle.setAttribute('aria-keyshortcuts', 'ArrowUp ArrowDown ArrowLeft ArrowRight');
    handle.title = 'Drag to resize; use arrow keys when focused';
    handle.innerHTML = '<svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.4" aria-hidden="true"><path d="M3 11 11 3M7 11l4-4M11 7v4H7"/></svg>';

    handle.addEventListener('pointerdown', function (e) {
      if (e.button !== 0 || !handle.setPointerCapture) return;
      var rect = win.getBoundingClientRect();
      preparePageWindowResize(win, rect);
      rect = win.getBoundingClientRect();
      drag = {
        pointerId: e.pointerId,
        startX: e.clientX,
        startY: e.clientY,
        width: rect.width,
        height: rect.height
      };
      bringToFront(win);
      handle.setPointerCapture(e.pointerId);
      e.preventDefault();
    });

    handle.addEventListener('pointermove', function (e) {
      if (!drag || drag.pointerId !== e.pointerId) return;
      resizeWindow(
        win,
        drag.width + e.clientX - drag.startX,
        drag.height + e.clientY - drag.startY
      );
    });

    function stopResizing(e) {
      if (!drag || drag.pointerId !== e.pointerId) return;
      drag = null;
    }

    handle.addEventListener('pointerup', stopResizing);
    handle.addEventListener('pointercancel', stopResizing);
    handle.addEventListener('lostpointercapture', function () { drag = null; });
    handle.addEventListener('keydown', function (e) {
      var rect = win.getBoundingClientRect();
      var width = rect.width;
      var height = rect.height;
      if (e.key === 'ArrowRight') width += 16;
      else if (e.key === 'ArrowLeft') width -= 16;
      else if (e.key === 'ArrowDown') height += 16;
      else if (e.key === 'ArrowUp') height -= 16;
      else return;
      e.preventDefault();
      preparePageWindowResize(win, rect);
      if (!win.closest('.desktop')) rect = win.getBoundingClientRect();
      resizeWindow(win, width, height);
      bringToFront(win);
    });

    win.appendChild(handle);
  }

  function init() {
    each(document.querySelectorAll('.window'), addResizeHandle);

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
      each(document.querySelectorAll('.window[data-positioned="true"], .window[data-resize-prepared="true"], .window[style*="position: fixed"]'), function (win) {
        var rect = win.getBoundingClientRect();
        var bounds = resizeBounds(win);
        if (rect.width > bounds.maxWidth) win.style.width = bounds.maxWidth + 'px';
        if (!win.closest('.desktop') && win.dataset.dragFloating !== 'true') return;
        if (rect.height > bounds.maxHeight) win.style.height = bounds.maxHeight + 'px';
        rect = win.getBoundingClientRect();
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
