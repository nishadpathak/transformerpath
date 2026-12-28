'use strict';
/* Event-alerts capture form (edition pages + events hub).
 *
 * Capture ONLY. The form is a Netlify Form named "event-alerts" — the same
 * capture machinery as the Daily Brief founding list on subscribe.html
 * (static-HTML form, data-netlify, POST to '/'), which Netlify registers
 * by parsing static HTML at deploy time. Edition pages are generated
 * static HTML, so the form registers from them exactly as it does from
 * subscribe.html; the hub copy is injected into events.html by
 * scripts/apply-events-hub-2026-12-26.js.
 *
 * HONEST COPY RULE: alert emails are NOT sending yet (sending waits on
 * the Resend unblock, the same rail the Daily Brief waits on). The copy
 * says alerts are being prepared and have not started, and that no
 * confirmation email is sent yet — mirroring subscribe.html's wording.
 * It must never promise a send date or a confirmation email.
 *
 * Field set is identical on hub and edition pages (email, region,
 * event_id) so Netlify sees one consistent form definition.
 */
const REGIONS = ['Middle East', 'Europe', 'Asia', 'Americas', 'Africa', 'Oceania'];

function esc(s) {
  return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;')
    .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

/* opts: { region (preselect), eventId (hidden, '' on the hub),
 *         heading, compact } */
function alertsFormHtml(opts) {
  opts = opts || {};
  const region = REGIONS.indexOf(opts.region) >= 0 ? opts.region : '';
  const eventId = /^[a-z0-9-]+$/.test(String(opts.eventId || '')) ? String(opts.eventId) : '';
  const heading = opts.heading || 'Event alerts';
  const options = ['<option value="">All regions</option>'].concat(REGIONS.map(function (r) {
    return '<option value="' + esc(r) + '"' + (r === region ? ' selected' : '') + '>' + esc(r) + '</option>';
  })).join('');
  const formId = 'eventAlertsForm' + (eventId ? '-' + eventId : '-hub');
  const okId = formId + '-ok';
  const errId = formId + '-err';
  return '<section class="event-alerts card" aria-labelledby="' + esc(formId) + '-title" ' +
    'style="margin:16px 0;padding:16px 18px;border:1px solid var(--border);border-radius:10px;background:var(--card)">' +
    '<h2 id="' + esc(formId) + '-title" style="margin:0 0 8px">' + esc(heading) + '</h2>' +
    '<p style="margin:0 0 12px">Email alerts for new and changed transformer industry events' +
    (region ? ' in ' + esc(region) : '') + ' are being prepared and have not started sending yet. ' +
    'Join the list now and we will email you when event alerts launch. No confirmation email is sent yet.</p>' +
    '<form name="event-alerts" method="POST" data-netlify="true" data-netlify-honeypot="bot-field" ' +
    'data-track-form="event_alerts_signup" id="' + esc(formId) + '">' +
    '<input type="hidden" name="form-name" value="event-alerts">' +
    '<input type="hidden" name="event_id" value="' + esc(eventId) + '">' +
    '<p hidden><label>Leave empty: <input name="bot-field"></label></p>' +
    '<div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center">' +
    '<label>Email <input type="email" name="email" required placeholder="you@company.com" ' +
    'style="padding:9px 12px;border:1px solid var(--border);border-radius:8px;background:var(--bg);color:var(--text)"></label>' +
    '<label>Region <select name="region" style="padding:9px 12px;border:1px solid var(--border);border-radius:8px;background:var(--bg);color:var(--text)">' +
    options + '</select></label>' +
    '<button type="submit" class="btn btn-amber btn-sm">Join the alerts list</button>' +
    '</div></form>' +
    '<p id="' + esc(okId) + '" style="display:none;margin:12px 0 0"><strong>You are on the list.</strong> ' +
    'Event alerts have not started yet \u2014 we will email you when they launch.</p>' +
    '<p id="' + esc(errId) + '" style="display:none;margin:12px 0 0">Submission failed. Please try again or email ' +
    '<a href="mailto:hello@transformerpath.com">hello@transformerpath.com</a>.</p>' +
    '<script>(function(){var f=document.getElementById(' + JSON.stringify(formId) + ');if(!f)return;' +
    'f.addEventListener("submit",function(e){e.preventDefault();if(!f.checkValidity()){f.reportValidity();return;}' +
    'var btn=f.querySelector("button[type=\\"submit\\"]");if(btn)btn.disabled=true;' +
    'var err=document.getElementById(' + JSON.stringify(errId) + ');if(err)err.style.display="none";' +
    'fetch("/",{method:"POST",headers:{"Content-Type":"application/x-www-form-urlencoded"},' +
    'body:new URLSearchParams(new FormData(f)).toString()})' +
    '.then(function(r){if(!r.ok)throw new Error("Failed");f.style.display="none";' +
    'document.getElementById(' + JSON.stringify(okId) + ').style.display="block";})' +
    '.catch(function(){if(btn)btn.disabled=false;if(err)err.style.display="block";});});})();</script>' +
    '</section>';
}

module.exports = { alertsFormHtml, REGIONS };
