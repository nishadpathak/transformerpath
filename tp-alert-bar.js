(function () {
  'use strict';
  function bind(form) {
    if (!form || form.getAttribute('data-tp-alert-bound') === '1') return;
    form.setAttribute('data-tp-alert-bound', '1');
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (window.TP_NOTIFY) window.TP_NOTIFY(form);
      if (!form.checkValidity()) { form.reportValidity(); return; }
      var btn = form.querySelector('button[type="submit"]');
      var err = form.querySelector('.tp-alert-error');
      var thanks = form.querySelector('.tp-alert-thanks');
      if (btn) btn.disabled = true;
      if (err) err.hidden = true;
      fetch('/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams(new FormData(form)).toString()
      }).then(function (r) {
        if (!r.ok) throw new Error('Failed');
        if (btn) btn.style.display = 'none';
        if (thanks) thanks.hidden = false;
      }).catch(function () {
        if (btn) btn.disabled = false;
        if (err) err.hidden = false;
      });
    });
  }
  function boot() {
    document.querySelectorAll('.tp-alert-bar form').forEach(bind);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
