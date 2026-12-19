'use strict';
/* Four fixes from the 19 Dec 2026 site audit. Each one is a build check so
 * the same problem cannot come back unnoticed.
 *  1. A locked Learn lesson shows access recovery before the unlock button.
 *  2. The STEP 2027 5% code stays off every page until the organiser confirms it.
 *  3. The Quote Equalizer never ranks a quote whose loss figure is blank.
 *  4. A closed, cancelled or awarded procedure never reads "Tendering". */
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');

function walk(dir, out) {
  for (const name of fs.readdirSync(path.join(root, dir))) {
    if (name === 'node_modules' || name === 'dist' || name.startsWith('.')) continue;
    const rel = dir ? dir + '/' + name : name;
    const st = fs.statSync(path.join(root, rel));
    if (st.isDirectory()) walk(rel, out);
    else if (name.endsWith('.html')) out.push(rel);
  }
  return out;
}
const pages = walk('', []);

/* 1. Learn recovery first */
const ch2 = read('learn/design/chapter-2/index.html');
const gate = ch2.slice(ch2.indexOf('id="tp-chapter-gate"'), ch2.indexOf('</div></div>', ch2.indexOf('id="tp-chapter-gate"')));
assert.ok(gate.indexOf('learn.html#access-help') > 0, 'chapter gate links to access recovery');
assert.ok(gate.indexOf('learn.html#access-help') < gate.indexOf('/checkout/'), 'recovery comes before the 199 dollar unlock');
assert.ok(/Already paid\? Get back in first/.test(gate));
const cg = read('course-gate.js');
const lock = cg.slice(cg.indexOf('function lock()'));
assert.ok(lock.indexOf('learn.html#access-help') < lock.indexOf('pricing.html'), 'course gate shows recovery before plans');

/* 2. STEP code off until verified */
const step = require('../lib/event-step-spotlight');
if (!step.STEP_PROMO_CODE_VERIFIED) {
  const hits = pages.filter((f) => /data-step-code=|step-code-chip|>TRANSFORMERPATH</.test(read(f)));
  assert.deepStrictEqual(hits, [], 'unverified STEP code still shown on: ' + hits.join(', '));
}

/* 3. Quote Equalizer: blank loss is not quoted and never wins */
const QE = require('../tools/quote-equalizer/app.js');
const r = QE.rankQuotes([{ name: 'Blank', price: 1, p0: null, pk: null }, { name: 'Full', price: 500000, p0: 10, pk: 50 }], 8000, 3000);
assert.strictEqual(QE.winner(r), 'Full');
assert.strictEqual(r[r.length - 1].name, 'Blank');

/* 4. Closed procedures do not read "Tendering" */
const tenders = JSON.parse(read('data/tenders.json')).tenders;
const OPEN_LIKE = new Set(['UNDATED', 'OPEN', 'CLOSING_SOON']);
const stale = tenders.filter((t) => OPEN_LIKE.has(t.status) &&
  (/\b(awards|cancels?|cancell?ed|closed|scrapped|withdrawn)\b/i.test(t.full_title || t.title || '') ||
   /\bcloses\s+(?:the|its|a|an|tasks?|lots?|parts?|procurements?|tenders?|bidding)\b/i.test(t.full_title || t.title || '')));
assert.deepStrictEqual(stale.map((t) => t.title), [], 'closed or cancelled notices still shown as tendering');
const src = read('build-tenders.js');
/* Future deadlines in a headline ("closes 30 April", "closes Friday") stay open. */
const closesRule = /\\bcloses\\s\+\(\?:the\|its/.test(src);
assert.ok(closesRule, 'a headline saying a tender closes on a future date is not marked closed');
const today = new Date().toISOString().slice(0, 10);
const projects = JSON.parse(read('data/projects.json')).projects;
const slug = (s) => String(s).toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '');
for (const p of projects) {
  if (String(p.status).toLowerCase() !== 'tendering') continue;
  const due = String(p.bid_deadline || p.expected || '').slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(due) || due >= today) continue;
  const html = pages.filter((f) => f.startsWith('projects/') && f.endsWith('/index.html'))
    .map((f) => read(f)).find((h) => h.includes('<h1>' + p.project.replace(/&/g, '&amp;')) || slug(h).includes(slug(p.project)));
  if (!html) continue;
  assert.ok(!/<b>Status<\/b> Tendering</.test(html), p.project + ': bid deadline ' + due + ' passed but page says Tendering');
  assert.ok(/Tender closed, status under review/.test(html), p.project + ': passed deadline shows as tender closed');
}

console.log('audit-fixes-19dec: PASS (Learn recovery first, STEP code off, blank loss not ranked, closed tenders not Tendering)');
