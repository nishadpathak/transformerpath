'use strict';
/* Shared Daily Intel / tenders alert bar.
 * Email uses the existing Netlify `subscribe` form. RSS is /intel-feed.xml.
 * Telegram is omitted: the repo has no verified TransformerPath Telegram URL.
 * Copy stays honest: the email edition is not sending yet. */

function html(opts) {
  const o = opts || {};
  const id = o.id || 'tpAlertBarForm';
  const heading = o.heading || 'Daily Intel alerts';
  return '<aside class="tp-alert-bar" data-tp-alert-bar="1" aria-label="' + heading + '">' +
    '<p class="tp-alert-kicker">Alerts</p>' +
    '<h2 class="tp-alert-title">' + heading + '</h2>' +
    '<p class="tp-alert-copy">Daily Intel is published on this site now. The email edition is in preparation and not yet sending. Join the founding list — no confirmation email is sent yet.</p>' +
    '<form class="tp-alert-form" id="' + id + '" name="subscribe" method="POST" data-netlify="true" data-netlify-honeypot="bot-field" data-track-form="newsletter_signup">' +
    '<input type="hidden" name="form-name" value="subscribe">' +
    '<p hidden><label>Leave empty: <input name="bot-field"></label></p>' +
    '<input type="hidden" name="name" value="">' +
    '<input type="hidden" name="company" value="">' +
    '<input type="hidden" name="interest" value="">' +
    '<label class="tp-alert-label" for="' + id + '-email">Email</label>' +
    '<div class="tp-alert-row">' +
    '<input id="' + id + '-email" type="email" name="email" required placeholder="you@company.com" autocomplete="email">' +
    '<button type="submit">Join founding list</button>' +
    '</div>' +
    '<p class="tp-alert-error" hidden>That did not send. Try again, or email <a href="mailto:hello@transformerpath.com">hello@transformerpath.com</a>.</p>' +
    '<p class="tp-alert-thanks" hidden>Thanks — you are on the founding list. No confirmation email is sent yet; the first email will arrive when the email edition launches.</p>' +
    '</form>' +
    '<p class="tp-alert-rss"><a href="/intel-feed.xml">Daily Intel RSS feed</a> · <a href="/subscribe.html">All founding-list fields</a> · <a href="/privacy.html">Privacy</a></p>' +
    '</aside>';
}

const CSS = '.tp-alert-bar{max-width:1100px;margin:16px auto;padding:14px 16px;border:1px solid var(--border,#1e3a5c);border-radius:12px;background:var(--card,rgba(8,18,30,.55));box-sizing:border-box}' +
  '.tp-alert-kicker{margin:0 0 4px;color:var(--amber,#f5a623);font-size:.72rem;font-weight:800;letter-spacing:.08em;text-transform:uppercase}' +
  '.tp-alert-title{margin:0 0 6px;font-size:1.05rem;color:var(--ink,#f8fafc)}' +
  '.tp-alert-copy{margin:0 0 10px;color:var(--muted,#94a3b8);font-size:.9rem;line-height:1.5}' +
  '.tp-alert-label{display:block;font-size:.82rem;font-weight:700;margin:0 0 6px}' +
  '.tp-alert-row{display:flex;flex-wrap:wrap;gap:8px}' +
  '.tp-alert-row input{flex:1 1 12rem;min-width:0;min-height:44px;padding:8px 10px;border-radius:8px;border:1px solid var(--border,#1e3a5c);background:var(--bg,#0d1b2e);color:var(--text,#fff);box-sizing:border-box}' +
  '.tp-alert-row button{min-height:44px;padding:8px 14px;border:0;border-radius:8px;background:#f5a623;color:#0d1b2e;font-weight:800;cursor:pointer}' +
  '.tp-alert-error{margin:8px 0 0;color:#fecaca;font-size:.82rem}' +
  '.tp-alert-thanks{margin:8px 0 0;color:#bbf7d0;font-size:.82rem}' +
  '.tp-alert-rss{margin:10px 0 0;font-size:.84rem}' +
  '.tp-alert-rss a{color:var(--amber,#f5a623);font-weight:700}';

module.exports = { html: html, CSS: CSS };
