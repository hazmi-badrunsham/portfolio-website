/* ============================================================
   app.js: entry point for the portfolio page.
   All content lives in index.html (good for SEO: Google sees it
   straight away, no JSON fetch needed). This just wires up the
   theme toggle and the XP desktop behaviour.
   ============================================================ */
(function () {
  'use strict';

  function init() {
    if (window.Theme) window.Theme.init();
    if (window.Navigation) window.Navigation.init();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
