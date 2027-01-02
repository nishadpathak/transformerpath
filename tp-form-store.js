/* TransformerPath: keep a copy of website form submissions in Supabase.
   Netlify Forms remains the primary submission and sends the email alert;
   this never blocks or changes it. Files and the honeypot are not copied. */
(function () {
  'use strict';
  if (window.__TP_FORM_STORE__) return;
  window.__TP_FORM_STORE__ = true;

  var FORMS = ['subscribe', 'event-alerts', 'tender-alerts', 'claim-listing', 'claim-profile',
    'list-company', 'correct-company', 'contact', 'rfq', 'sponsor-enquiry', 'sponsor-booking',
    'partner-signup', 'contribute', 'ecosystem-submission', 'intel-pro-waitlist',
    'urgent-replacement', 'job-posting', 'commissioning-job-post', 'site-feedback',
    'page-feedback', 'learn-access-support', 'tender-alerts-unsubscribe'];
  var cfgPromise = null;

  function readConfig() {
    var c = window.TP_SUPABASE;
    return c && c.url && c.anon ? c : null;
  }

  function loadConfig() {
    if (readConfig()) return Promise.resolve(readConfig());
    if (cfgPromise) return cfgPromise;
    cfgPromise = new Promise(function (resolve) {
      var s = document.createElement('script');
      s.src = '/supabase-config.js';
      s.onload = function () { resolve(readConfig()); };
      s.onerror = function () { resolve(null); };
      (document.head || document.documentElement).appendChild(s);
    });
    return cfgPromise;
  }

  function buildRow(form) {
    var name = form.getAttribute('name') || '';
    if (FORMS.indexOf(name) === -1) return null;
    var data = {};
    var size = 0;
    var bot = false;
    new FormData(form).forEach(function (value, key) {
      if (typeof value !== 'string') return;          // uploaded files stay with Netlify
      if (key === 'bot-field') { if (value) bot = true; return; }
      if (key === 'form-name' || !value) return;
      var v = value.slice(0, 2000);
      size += key.length + v.length;
      if (size > 6000) return;
      data[key] = Object.prototype.hasOwnProperty.call(data, key) ? data[key] + ', ' + v : v;
    });
    if (bot) return null;
    var email = '';
    Object.keys(data).some(function (k) {
      if (/email/i.test(k) && data[k].indexOf('@') > 0) { email = data[k].slice(0, 254); return true; }
      return false;
    });
    return { form_name: name, email: email || null, page_path: location.pathname.slice(0, 300), data: data };
  }

  var last = {};
  function store(form) {
    var row = buildRow(form);
    if (!row) return;
    var key = row.form_name + JSON.stringify(row.data);
    if (last[key] && Date.now() - last[key] < 30000) return;
    last[key] = Date.now();
    loadConfig().then(function (cfg) {
      if (!cfg) return;
      return fetch(String(cfg.url).replace(/\/$/, '') + '/rest/v1/form_submissions', {
        method: 'POST',
        keepalive: true,
        headers: { apikey: cfg.anon, 'Content-Type': 'application/json', Prefer: 'return=minimal' },
        body: JSON.stringify(row)
      });
    }).catch(function () {});
  }

  // Warm the config so a normal (full page) submit can send before leaving.
  document.addEventListener('focusin', function (e) {
    var form = e.target && e.target.form;
    if (form && FORMS.indexOf(form.getAttribute('name') || '') !== -1) loadConfig();
  }, true);
  document.addEventListener('submit', function (e) {
    try { if (e.target && e.target.tagName === 'FORM') store(e.target); } catch (err) {}
  }, true);
})();
