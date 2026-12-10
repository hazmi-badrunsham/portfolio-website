(function () {
  'use strict';

  function showSuccess() {
    var form = document.getElementById('feedback-form');
    var panel = document.getElementById('feedback-success');
    if (form) form.hidden = true;
    if (panel) panel.hidden = false;

    var heading = document.getElementById('feedback-success-title');
    if (heading) heading.focus();
  }

  function init() {
    if (window.Theme && typeof window.Theme.init === 'function') window.Theme.init();

    var closeButton = document.getElementById('close-feedback');
    if (closeButton) {
      closeButton.addEventListener('click', function () {
        window.location.href = '/';
      });
    }

    var form = document.getElementById('feedback-form');
    if (!form) return;

    form.addEventListener('submit', function (event) {
      event.preventDefault();

      var error = document.getElementById('feedback-error');
      var button = document.getElementById('feedback-submit');
      if (error) error.hidden = true;
      if (button) button.disabled = true;

      var trap = form.querySelector('[name="bot-field"]');
      if (trap && trap.value) {
        showSuccess();
        return;
      }

      var payload = new FormData(form);
      payload.delete('bot-field');
      payload.set('form-name', 'client-feedback');

      fetch('/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams(payload).toString()
      })
        .then(function (response) {
          if (!response.ok) throw new Error('HTTP ' + response.status);
          showSuccess();
        })
        .catch(function () {
          if (error) error.hidden = false;
          if (button) button.disabled = false;
        });
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
