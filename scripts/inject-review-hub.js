#!/usr/bin/env node
/* scripts/inject-review-hub.js — regenerate the computed block of
 * review.html from data/intel-news.json + data/events.json.
 * Idempotent: replaces only between the review-hub markers. */
'use strict';
const fs = require('fs');
const path = require('path');
const { summariseIntel, editorsSelection, coverageQueue, FORMATS } = require('../lib/review-hub');

const ROOT = path.join(__dirname, '..');
const AS_OF = '2026-12-17';
const esc = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

function rows(obj) {
  return Object.entries(obj).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .map(([k, v]) => '        <tr><td>' + esc(k) + '</td><td>' + v + '</td></tr>').join('\n');
}

function buildBlock() {
  const intel = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/intel-news.json'), 'utf8'));
  const events = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/events.json'), 'utf8'));
  const stats = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/site-stats.json'), 'utf8'));
  const s = summariseIntel(intel, AS_OF);
  const selection = editorsSelection(intel, AS_OF, 8);
  const queue = coverageQueue(events, AS_OF, 6);
  const quarters = Object.entries(s.byQuarter).sort()
    .map(([k, v]) => '        <tr><td>' + esc(k) + '</td><td>' + v + '</td></tr>').join('\n');

  return [
    '<!-- review-hub:start -->',
    '    <p class="rev-stamp">Review data as of ' + AS_OF + ' · Intel register: ' + s.total + ' items (' + s.dated + ' dated on or before the as-of date, ' + s.undated + ' undated, ' + s.futureDated + ' future-dated and excluded from the counts below) · Directory census ' + esc(stats.updated) + ': ' + stats.manufacturers + ' manufacturers across ' + stats.manufacturingCountries + ' manufacturing countries.</p>',
    '',
    '    <h2>2026 in review, so far</h2>',
    '    <p>The Intel register holds <strong>' + s.total + ' sourced items</strong>. Dated items by quarter:</p>',
    '    <table class="rev-table"><thead><tr><th scope="col">Quarter</th><th scope="col">Dated Intel items</th></tr></thead><tbody>',
    quarters,
    '    </tbody></table>',
    '    <div class="rev-cols">',
    '      <div><h3>Items by region</h3><table class="rev-table"><thead><tr><th scope="col">Region</th><th scope="col">Items</th></tr></thead><tbody>',
    rows(s.byRegion),
    '      </tbody></table></div>',
    '      <div><h3>Items by evidence grade</h3><table class="rev-table"><thead><tr><th scope="col">Evidence grade</th><th scope="col">Items</th></tr></thead><tbody>',
    rows(s.byEvidence),
    '      </tbody></table></div>',
    '    </div>',
    '',
    '    <h2>Editor&rsquo;s selection</h2>',
    '    <p>Selection rule, disclosed: the most recent dated Intel item from each region, newest first. Inclusion is a curation rule, not an endorsement of any company named, and payment never buys a place here.</p>',
    '    <ul class="rev-selection">',
    ...selection.map((i) => '      <li><strong>' + esc(i.region) + '</strong> · ' + esc(i.date) + ' · ' + esc(i.evidenceGrade) + ' — ' + esc(i.title) + (i.url ? ' <a href="' + esc(i.url) + '" rel="noopener">Source</a>' : '') + '</li>'),
    '    </ul>',
    '    <p>Full register: <a href="/intel.html">Daily Intel</a> · <a href="/intel-archive.html">Intel archive</a> · <a href="/tenders.html">Tenders</a>.</p>',
    '',
    '    <h2>Event coverage desk</h2>',
    '    <p>For each tracked edition the desk publishes a sourced <strong>preview</strong> before the event, a <strong>roundup</strong> during it where primary sources allow, and a <strong>post-event summary</strong> only when a source-backed summary exists — never invented attendance, exhibitor or announcement figures. TransformerPath does not claim on-ground reporting unless an item says so. Next editions in the coverage queue:</p>',
    '    <table class="rev-table"><thead><tr><th scope="col">Edition</th><th scope="col">Starts</th><th scope="col">Place</th><th scope="col">Date status</th></tr></thead><tbody>',
    ...queue.map((e) => '        <tr><td>' + (e.slug ? '<a href="/events/' + esc(e.slug) + '/">' + esc(e.name) + '</a>' : esc(e.name)) + '</td><td>' + esc(e.start) + '</td><td>' + esc([e.city, e.country].filter(Boolean).join(', ') || 'Not stated') + '</td><td>' + esc(e.dateStatus) + '</td></tr>'),
    '    </tbody></table>',
    '    <p>All tracked editions: <a href="/events.html">Events calendar</a>.</p>',
    '',
    '    <h2>Formats and their honest status</h2>',
    '    <table class="rev-table"><thead><tr><th scope="col">Format</th><th scope="col">Status</th><th scope="col">What it is</th></tr></thead><tbody>',
    ...FORMATS.map((f) => '        <tr><td><a href="' + esc(f.href) + '">' + esc(f.name) + '</a></td><td>' + esc(f.status) + '</td><td>' + esc(f.detail) + '</td></tr>'),
    '    </tbody></table>',
    '<!-- review-hub:end -->',
  ].join('\n');
}

const pagePath = path.join(ROOT, 'review.html');
const html = fs.readFileSync(pagePath, 'utf8');
const block = buildBlock();
const next = html.replace(/<!-- review-hub:start -->[\s\S]*?<!-- review-hub:end -->/, block);
if (next === html && !html.includes('review-hub:start')) {
  console.error('review.html: review-hub markers not found');
  process.exit(1);
}
fs.writeFileSync(pagePath, next);
console.log('review.html: computed block regenerated as of ' + AS_OF);
