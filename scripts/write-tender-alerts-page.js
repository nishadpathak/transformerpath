#!/usr/bin/env node
'use strict';
/* Writes tender-alerts.html (free alert signup + verified open tenders) from
 * data/tender-alerts-open.json. Header and footer are copied from
 * subscribe.html. Signups go to Netlify Forms; nothing is emailed to
 * subscribers by this page. --check exits 1 if the committed page is stale. */
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
const data = JSON.parse(read('data/tender-alerts-open.json'));
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const base = read('subscribe.html');
const URL_ = 'https://transformerpath.com/tender-alerts.html';
const TITLE = 'Free Transformer Tender Alerts — TransformerPath';
const DESC = 'Sign up free for transformer tender alerts by country, and see open tenders with closing dates and links to the official notice.';
const htmlTag = (base.match(/<html[^>]*>/) || ['<html lang="en">'])[0];
const headerStart = base.indexOf('<body');
const heroStart = base.indexOf('<section', headerStart);
const footerStart = base.indexOf('<footer');
if (headerStart < 0 || heroStart < 0 || footerStart < 0) throw new Error('subscribe.html layout changed');
const assets = (base.match(/<link[^>]+rel="(?:icon|stylesheet|apple-touch-icon|manifest)"[^>]*>/g) || []).join('\n');
const header = base.slice(headerStart, heroStart);
const footer = base.slice(footerStart);

const countries = Array.from(new Set(data.tenders.map((t) => t.country).concat(
  ['United Arab Emirates', 'Qatar', 'Kuwait', 'Oman', 'Bahrain', 'India']))).sort();
const checks = ['All countries'].concat(countries).map((c) =>
  '<label class="ta-c"><input type="checkbox" data-country value="' + esc(c) + '"> ' + esc(c) + '</label>').join('');
const rows = data.tenders.slice().sort((a, b) => Date.parse(a.closes_at) - Date.parse(b.closes_at)).map((t) =>
  '<li class="ta-row" data-closes="' + esc(t.closes_at) + '"><b>' + esc(t.closes) + '</b><span>' + esc(t.country) + ' · ' + esc(t.buyer) + '</span><span>' + esc(t.title) + '</span><a href="' + esc(t.url) + '" target="_blank" rel="noopener">' + esc(t.source) + '</a></li>').join('\n');
const checked = new Date(data.checked + 'T00:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

const html = `<!DOCTYPE html>
${htmlTag}
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${TITLE}</title>
<meta name="description" content="${DESC}">
<link rel="canonical" href="${URL_}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="TransformerPath">
<meta property="og:title" content="${TITLE}">
<meta property="og:description" content="${DESC}">
<meta property="og:url" content="${URL_}">
<meta property="og:image" content="https://transformerpath.com/brand/og-image.png">
<meta name="robots" content="index,follow">
<meta name="theme-color" content="#0d1b2e">
${assets}
<style>
.ta-wrap{max-width:860px;margin:0 auto;padding:28px 18px}
.ta-card{background:var(--card);border:1px solid var(--border);border-radius:12px;padding:24px;margin:20px 0}
.ta-card input[type=email],.ta-card input[type=text]{width:100%;padding:10px 12px;border:1px solid var(--border);border-radius:8px;font:inherit;margin:6px 0 14px}
.ta-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(190px,1fr));gap:6px;margin:8px 0 14px}
.ta-c{display:flex;gap:8px;align-items:center}
.ta-card .ta-c input{width:auto;flex:none;margin:0}
.ta-card .ta-c{justify-content:flex-start;text-align:left;font-weight:400}
.ta-card legend{margin-bottom:4px}
.ta-list{list-style:none;padding:0;margin:0}
.ta-row{display:grid;gap:3px;padding:12px 0;border-bottom:1px solid var(--border)}
.ta-row[hidden]{display:none}
.ta-note{color:var(--muted);font-size:.86rem}
</style>
</head>
${header}<main class="ta-wrap">
<h1>Free transformer tender alerts</h1>
<p>Tell us which countries you bid in and we will email you the tenders that match, with closing dates and official notice links. Free. Alerts go out weekly, on Mondays. No confirmation email is sent when you sign up.</p>

<div class="ta-card">
<form name="tender-alerts" method="POST" data-netlify="true" data-netlify-honeypot="bot-field" data-track-form="tender_alert_submit_attempt" id="alertForm">
<input type="hidden" name="form-name" value="tender-alerts"><p hidden><label>Leave empty: <input name="bot-field"></label></p>
<label for="ta-email"><b>Email *</b></label>
<input type="email" id="ta-email" name="email" required placeholder="you@company.com">
<fieldset style="border:0;padding:0;margin:0"><legend><b>Countries of interest *</b></legend><div class="ta-grid">${checks}</div></fieldset>
<label for="ta-other">Other countries</label>
<input type="text" id="ta-other" name="other_countries" maxlength="200">
<input type="hidden" name="countries" id="ta-countries">
<label class="ta-c" style="align-items:flex-start"><input type="checkbox" name="consent" value="yes" required> <span>Email me tender alerts for these countries. I can unsubscribe at any time. See the <a href="/privacy.html">privacy policy</a>.</span></label>
<p><button type="submit" class="submit-btn btn btn-amber">Get tender alerts</button></p>
<p id="alertError" role="alert" style="display:none;color:#b91c1c"></p>
</form>
<p id="alertDone" role="status" style="display:none">You are signed up. No confirmation email is sent; alerts go out on Mondays.</p>
</div>

<h2>Open tenders</h2>
<p class="ta-note">Read on the official source on ${checked}. Times are as the buyer states them. A tender leaves this list once it closes. Check the notice for changes and eligibility before you bid. The <a href="/tenders.html">full tender board</a> has more records.</p>
<ul class="ta-list">
${rows}
</ul>
<p id="noneOpen" hidden>None of the listed tenders is still open. See the <a href="/tenders.html">full tender board</a>.</p>

<div class="ta-card" id="unsubscribe">
<h2>Unsubscribe</h2>
<form name="tender-alerts-unsubscribe" method="POST" data-netlify="true" data-netlify-honeypot="bot-field" id="unsubForm">
<input type="hidden" name="form-name" value="tender-alerts-unsubscribe"><p hidden><label>Leave empty: <input name="bot-field"></label></p>
<label for="ta-un">Email to remove</label>
<input type="email" id="ta-un" name="email" required>
<button type="submit" class="btn btn-outline">Unsubscribe</button>
<p id="unsubError" role="alert" style="display:none;color:#b91c1c"></p>
</form>
<p id="unsubDone" role="status" style="display:none">Done. This address will be removed before any further alert.</p>
</div>
</main>
<script>
(function () {
  var open = 0;
  Array.prototype.forEach.call(document.querySelectorAll('.ta-row'), function (r) {
    if (Date.parse(r.getAttribute('data-closes')) <= Date.now()) r.hidden = true; else open++;
  });
  if (!open) document.getElementById('noneOpen').hidden = false;
  function wire(formId, doneId, errorId, before) {
    var f = document.getElementById(formId), err = document.getElementById(errorId);
    function fail(msg) { err.textContent = msg; err.style.display = 'block'; }
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      err.style.display = 'none';
      if (before) { var msg = before(f); if (msg) return fail(msg); }
      var btn = f.querySelector('button[type="submit"]');
      btn.disabled = true;
      fetch('/', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams(new FormData(f)).toString() })
        .then(function (r) {
          if (!r.ok) throw new Error('Failed');
          if (window.TP_NOTIFY) window.TP_NOTIFY(f);
          f.style.display = 'none'; document.getElementById(doneId).style.display = 'block';
        })
        .catch(function () { btn.disabled = false; fail('That did not send. Try again, or email hello@transformerpath.com.'); });
    });
  }
  wire('alertForm', 'alertDone', 'alertError', function (f) {
    var picked = Array.prototype.map.call(f.querySelectorAll('[data-country]:checked'), function (c) { return c.value; });
    var other = f.other_countries.value.trim();
    if (other) picked.push(other);
    f.countries.value = picked.join(', ');
    return picked.length ? '' : 'Pick at least one country.';
  });
  wire('unsubForm', 'unsubDone', 'unsubError');
})();
</script>
<script src="form-notify.js" defer></script>
${footer}`;

const out = path.join(ROOT, 'tender-alerts.html');
if (process.argv.includes('--check')) {
  if (!fs.existsSync(out) || fs.readFileSync(out, 'utf8') !== html) { console.error('tender-alerts.html is out of date: run node scripts/write-tender-alerts-page.js'); process.exit(1); }
} else {
  fs.writeFileSync(out, html);
  console.log('wrote tender-alerts.html');
}
