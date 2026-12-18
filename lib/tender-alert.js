'use strict';
/* Tender change alerts, written as a short change record:
 *   1. previous deadline  2. new deadline  3. official amendment
 *   4. what the bidder needs to check
 * When two sources disagree the record lists both and picks neither.
 * data/tender-alert-trial.json holds the ten-notice format trial; one record
 * is rendered as the public sample at /tender-watch/sample/. Nothing is sold. */
const ORIGIN = 'https://transformerpath.com';
const PATH = '/tender-watch/sample/';
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const ZONES = { '+01:00': 'CET', '+08:00': 'Beijing time', '+05:30': 'IST', '-05:00': 'EST', '-03:00': 'Brasília time' };

function esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
/* Local time as the notice states it, with its zone named. */
function when(at) {
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):\d{2}([+-]\d{2}:\d{2})$/.exec(at || '');
  if (!m) return null;
  return Number(m[3]) + ' ' + MONTHS[Number(m[2]) - 1] + ' ' + m[1] + ', ' + m[4] + ':' + m[5] + ' ' + (ZONES[m[6]] || 'UTC' + m[6]);
}
function day(d) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(d || '');
  return m ? Number(m[3]) + ' ' + MONTHS[Number(m[2]) - 1] + ' ' + m[1] : null;
}
function deadlineText(x) {
  if (!x) return null;
  if (x.at) return when(x.at);
  if (x.date) return day(x.date) + (x.time_note ? ' (' + x.time_note + ')' : '');
  return null;
}

/* The four parts, with a plain line for anything not on file. */
function changeRecord(r) {
  const prev = deadlineText(r.previous);
  const next = deadlineText(r.next);
  const a = r.amendment;
  return {
    id: r.id,
    previous: prev ? prev + ' (' + r.previous.source + ')' : 'Not on file. Read the original notice before relying on this change.',
    next: next ? next + (r.next.opening_at ? '; public opening ' + when(r.next.opening_at) : '') : 'Not on file.',
    amendment: a ? a.ref + (a.published ? ', published ' + day(a.published) : '') + (a.reason ? '. Stated reason: “' + a.reason + '”' : '') : 'No amendment on file.',
    checks: (r.checks || []).length ? r.checks.slice() : ['Nothing beyond the notice itself.'],
    conflicts: (r.conflicts || []).map((c) => ({ a: c.a, b: c.b, note: c.note })),
    complete: !!(prev && next && a && a.url),
    changed: !!a
  };
}

function validate(data) {
  const errors = [];
  if (!data || !Array.isArray(data.records)) return ['no records'];
  if (data.records.length < 10) errors.push('the format trial needs 10 notices');
  const ids = new Set();
  for (const r of data.records) {
    const at = r.id || '(no id)';
    if (!r.id || ids.has(r.id)) errors.push(at + ': id missing or repeated');
    ids.add(r.id);
    for (const k of ['notice', 'buyer', 'country', 'status']) if (!r[k]) errors.push(at + ': ' + k + ' missing');
    if (!['open', 'deadline_passed'].includes(r.status)) errors.push(at + ': status must be open or deadline_passed (awards are kept apart)');
    if (!deadlineText(r.next)) errors.push(at + ': new deadline missing or unreadable');
    if (r.previous && !deadlineText(r.previous)) errors.push(at + ': previous deadline unreadable');
    if (r.previous && !/^https:\/\//.test(r.previous.source_url || '')) errors.push(at + ': previous deadline needs its source link');
    if (r.amendment && !/^https:\/\//.test(r.amendment.url || '')) errors.push(at + ': amendment needs an official link');
    for (const c of r.conflicts || []) if (!c.a || !c.b) errors.push(at + ': a conflict names both sources');
    const text = JSON.stringify(r).toLowerCase();
    if (/subcontract(s|ing)? (is|are) (available|on offer)|subcontracting opportunit/.test(text)) errors.push(at + ': do not infer subcontracts');
  }
  const s = data.records.find((r) => r.id === data.sample);
  if (!s) errors.push('sample record missing');
  else {
    if (!changeRecord(s).complete) errors.push('the public sample needs all four parts on file');
    if (s.status !== 'open') errors.push('the public sample must be an open bid');
    if ((s.conflicts || []).length) errors.push('the public sample has an unresolved conflict');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(s.checked || '')) errors.push('the public sample needs the day it was checked on the official site');
  }
  return errors;
}

/* Trial outcome: how the format coped with each kind of notice. */
function trialSummary(data) {
  const recs = data.records.map(changeRecord);
  return {
    notices: recs.length,
    changed: recs.filter((r) => r.changed).length,
    complete: recs.filter((r) => r.complete).length,
    missingPrevious: data.records.filter((r) => r.amendment && !r.previous).length,
    conflicts: recs.filter((r) => r.conflicts.length).length
  };
}

function render(data, opts) {
  const o = opts || {};
  const r = data.records.find((x) => x.id === data.sample);
  const c = changeRecord(r);
  const d = data.sample_detail;
  const title = 'Sample tender alert: PSE Package IV deadline moved to 29 January 2027';
  const desc = 'A sample change record for PSE’s 410 kV autotransformer lot: the previous and new deadline, the official TED amendment and what a bidder needs to check.';
  const ld = { '@context': 'https://schema.org', '@graph': [
    { '@type': 'WebPage', '@id': ORIGIN + PATH + '#page', name: title, url: ORIGIN + PATH, dateModified: r.checked, description: desc, publisher: { '@type': 'Organization', name: 'TransformerPath Team', url: ORIGIN + '/' } },
    { '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'Tenders', item: ORIGIN + '/tenders.html' }, { '@type': 'ListItem', position: 2, name: 'Sample tender alert', item: ORIGIN + PATH }] }
  ] };
  const css = '.wrap{max-width:880px;margin:0 auto;padding:28px 16px 72px}.wrap p,.wrap li{line-height:1.6}.card{background:var(--card);border:1px solid var(--border);border-radius:12px;padding:16px 18px;margin:14px 0}' +
    '.ta-note{border-left:4px solid var(--accent);padding:10px 14px;background:var(--card);border-radius:8px}.ta-rec{display:grid;grid-template-columns:minmax(0,190px) minmax(0,1fr);gap:8px 16px;margin:0}.ta-rec dt{font-weight:700}.ta-rec dd{margin:0;overflow-wrap:anywhere}.ta-meta{color:var(--muted);font-size:.88rem}' +
    '@media(max-width:560px){.ta-rec{grid-template-columns:1fr}.ta-rec dd{margin-bottom:8px}}';
  const body = '<main class="wrap" id="main">' +
    '<p><a href="/tenders.html">← Transformer tenders</a></p>' +
    '<h1>' + esc(title) + '</h1>' +
    '<p class="ta-note">This is a sample of a 30-day tender watch we are testing. It is not on sale, nothing here is a subscription, and no payment is taken.</p>' +
    '<section class="card" aria-labelledby="ta-change"><h2 id="ta-change">What changed</h2>' +
    '<p class="ta-meta">' + esc(r.notice) + '. Buyer: ' + esc(r.buyer) + ', ' + esc(r.country) + '. Open bid, not an award.</p>' +
    '<dl class="ta-rec">' +
    '<dt>1. Previous deadline</dt><dd>' + esc(c.previous) + ' · <a href="' + esc(r.previous.source_url) + '" rel="noopener" target="_blank">original notice</a></dd>' +
    '<dt>2. New deadline</dt><dd><strong>' + esc(c.next) + '</strong></dd>' +
    '<dt>3. Official amendment</dt><dd>' + esc(c.amendment) + ' · <a href="' + esc(r.amendment.url) + '" rel="noopener" target="_blank">amendment on TED</a>. The latest notice, ' + esc(r.amendment.latest_ref) + ' of ' + esc(day(r.amendment.latest_published)) + ', keeps this date: <a href="' + esc(r.amendment.latest_url) + '" rel="noopener" target="_blank">latest notice on TED</a>.</dd>' +
    '<dt>4. What to check</dt><dd><ul>' + c.checks.map((x) => '<li>' + esc(x) + '</li>').join('') + '</ul></dd>' +
    '</dl><p class="ta-meta">Sources: ' + esc(r.agreement) + ' Read on TED on ' + esc(day(r.checked)) + '.</p></section>' +
    '<section class="card"><h2>What is included</h2><p>' + esc(d.procedure) + '</p><ul>' + d.included.map((x) => '<li>' + esc(x) + '</li>').join('') + '</ul></section>' +
    '<section class="card"><h2>Who can bid</h2><ul>' + d.who.map((x) => '<li>' + esc(x) + '</li>').join('') + '</ul></section>' +
    '<section class="card"><h2>How to bid</h2><ul>' + d.how.map((x) => '<li>' + esc(x) + '</li>').join('') + '</ul><p>Official source: <a href="' + esc(r.amendment.latest_url) + '" rel="noopener" target="_blank">TED notice ' + esc(r.amendment.latest_ref.replace('TED ', '')) + '</a> and the buyer’s platform, <a href="' + esc(d.official_url) + '" rel="noopener" target="_blank">przetargi.pse.pl</a>. The official documents govern; this summary does not replace them.</p></section>' +
    '<section class="card"><h2>How each alert is written</h2><p>Every alert has the same four parts: the previous deadline, the new deadline, the official amendment and what a bidder needs to check. If two sources give different dates, the alert shows both and says which is newer; it does not quietly pick one. Awarded contracts are kept apart from open bids.</p>' +
    '<ul><li><a href="/tenders.html">All transformer tenders</a></li><li><a href="/directory/supplier-search/">Find European suppliers by kV and MVA</a></li></ul>' +
    '<p class="ta-meta">Prepared by the TransformerPath Team.</p></section></main>';
  return '<!DOCTYPE html>\n<html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1">\n' +
    '<title>' + esc(title) + ' | TransformerPath</title>\n<meta name="description" content="' + esc(desc) + '">\n' +
    '<link rel="canonical" href="' + ORIGIN + PATH + '">\n<meta property="og:type" content="article"><meta property="og:site_name" content="TransformerPath">\n' +
    '<meta property="og:title" content="' + esc(title) + '">\n<meta property="og:description" content="' + esc(desc) + '">\n<meta property="og:url" content="' + ORIGIN + PATH + '">\n<meta property="og:image" content="' + ORIGIN + '/brand/og-image.png">\n' +
    '<meta name="robots" content="index,follow"><link rel="stylesheet" href="/style.css?v=14"><link rel="stylesheet" href="/tp-nav.css?v=14">\n<link rel="icon" type="image/svg+xml" href="/brand/favicon.svg"><meta name="theme-color" content="#0d1b2e">\n' +
    '<style>' + css + '</style>\n<script type="application/ld+json">' + JSON.stringify(ld).replace(/</g, '\\u003c') + '</script>\n<script src="/consent.js" defer></script></head><body>\n<a class="skip-link" href="#main">Skip to content</a>\n' +
    body +
    (o.footer || '<footer><div class="container"><nav class="tp-legal" aria-label="Policies"><a href="/privacy.html">Privacy</a> <a href="/terms.html">Terms</a> <a href="/contact.html">Contact</a></nav><p style="margin:8px 0 0;color:var(--muted);font-size:.85rem">&#169; 2026 TransformerPath. All rights reserved.</p></div></footer>') +
    '\n</body></html>\n';
}

module.exports = { PATH, when, changeRecord, validate, trialSummary, render };
