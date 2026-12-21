'use strict';
/* tests/review-hub.test.js — TransformerPath Review (Energy Connects lessons):
 * computed counts/selection/queue bound to the real registers, honest format
 * status, no invented episodes/guests/on-ground claims, wiring present. */
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const { summariseIntel, editorsSelection, coverageQueue, quarterKey, FORMATS } = require('../lib/review-hub');

const ROOT = path.join(__dirname, '..');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
const AS_OF = '2026-12-17';

// Pure logic
assert.strictEqual(quarterKey('2026-12-17'), '2026-Q4');
assert.strictEqual(quarterKey('2026-02-01'), '2026-Q1');
assert.strictEqual(quarterKey(null), null);
const sample = [
  { title: 'A', region: 'GCC', date_iso: '2026-12-16', evidence_grade: 'CONFIRMED', url: 'https://example.com/a' },
  { title: 'B', region: 'GCC', date_iso: '2026-12-10', evidence_grade: 'SUPPORTED' },
  { title: 'C', region: 'Europe', publication_date: '2026-12-15' },
  { title: 'D', region: 'Europe' },
  { title: 'E', region: 'USA', date_iso: '2027-01-05' },
];
const s = summariseIntel(sample, AS_OF);
assert.strictEqual(s.total, 5);
assert.strictEqual(s.dated, 3);
assert.strictEqual(s.undated, 1);
assert.strictEqual(s.futureDated, 1);
assert.strictEqual(s.byQuarter['2026-Q4'], 3);
const sel = editorsSelection(sample, AS_OF, 8);
assert.strictEqual(sel.length, 2, 'one per region, future excluded');
assert.strictEqual(sel[0].title, 'A', 'newest first');
assert.strictEqual(sel[1].evidenceGrade, 'Not graded');
const queue = coverageQueue([
  { name: 'Past', start: '2026-12-01', id: 'past' },
  { name: 'Next', start: '2027-01-11', city: null, country: null, date_status: 'CONFIRMED', id: 'next' },
], AS_OF, 6);
assert.strictEqual(queue.length, 1);
assert.strictEqual(queue[0].name, 'Next');

// Honest format status: nothing claimed live that is not.
const byName = Object.fromEntries(FORMATS.map((f) => [f.name, f]));
assert.ok(/not sending yet/i.test(byName['Daily Brief newsletter'].status));
assert.ok(/No episodes published yet/.test(byName.Conversations.status));
assert.ok(/never ranking/.test(byName['Partner content'].detail));

// Page bound to registers
const intel = JSON.parse(read('data/intel-news.json'));
const stats = JSON.parse(read('data/site-stats.json'));
const html = read('review.html');
const real = summariseIntel(intel, AS_OF);
assert.ok(html.includes('Intel register: ' + real.total + ' items'), 'total bound to register');
assert.ok(html.includes(stats.manufacturers + ' manufacturers across ' + stats.manufacturingCountries), 'census bound to site-stats');
assert.ok(html.includes('Selection rule, disclosed'), 'selection rule disclosed');
assert.ok(html.includes('does not claim on-ground reporting'), 'no fake on-ground claim');
assert.ok(html.includes('No episodes published yet'), 'conversations honest');
assert.ok(html.includes('not a transformer factory or buyer'), 'platform clarifier');
assert.ok(!/14-day refund policy/.test(html), 'no blanket refund phrasing');
assert.strictEqual((html.match(/review-hub:start/g) || []).length, 1, 'single computed block');

// Schema parses, FAQ mirrors visible questions
const blocks = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1]));
assert.ok(blocks.length >= 1, 'JSON-LD parses');
const faq = blocks[0]['@graph'].find((n) => n['@type'] === 'FAQPage');
for (const q of faq.mainEntity) assert.ok(html.includes(q.name), 'visible FAQ: ' + q.name);

// Internal link targets exist
for (const href of ['intel.html', 'intel-archive.html', 'tenders.html', 'events.html', 'subscribe.html', 'sponsor.html', 'directory.html', 'learn.html']) {
  assert.ok(fs.existsSync(path.join(ROOT, href)), 'target exists: ' + href);
}
assert.ok(html.includes('href="/review.html"') || html.includes('canonical" href="https://transformerpath.com/review.html"'), 'self canonical');

// Wiring: sitemap, inbound links, build gate, injector
assert.ok(read('sitemap-core.xml').includes('https://transformerpath.com/review.html'), 'sitemap-core entry');
assert.ok(read('subscribe.html').includes('/review.html'), 'subscribe links Review');
assert.ok(read('sponsor.html').includes('/review.html'), 'sponsor links Review');
assert.ok(read('netlify.toml').includes('node tests/review-hub.test.js'), 'gate wired');
assert.ok(fs.existsSync(path.join(ROOT, 'scripts/inject-review-hub.js')), 'injector present');

console.log('review-hub PASS');
