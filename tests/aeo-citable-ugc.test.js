'use strict';
/* AEO citable-core blocks + selective UGC moderation gate.
 * Supplied errors corrected, not copied: tenders are 267/16 open (not
 * 272/17), census is 2026-12-15 (not a "16 Dec baseline"), refund is
 * conditional (not a blanket "14-day refund policy"), and
 * EventCompleted is not a schema.org EventStatusType value. */
const fs = require('fs');
const assert = require('assert');
const citable = require('../lib/citable-core');
const { evaluateUgcSubmission, LABELS } = require('../lib/ugc-moderation');

const read = (f) => fs.readFileSync(f, 'utf8');
const stats = JSON.parse(read('data/site-stats.json'));

// Every hub: exactly one block, directly below H1, 40-65 words, boundary.
for (const [rel, inner] of Object.entries(citable.BLOCKS)) {
  const html = read(rel);
  assert.strictEqual((html.match(/citable-core:start/g) || []).length, 1, rel + ' one citable block');
  const h1End = html.indexOf('</h1>');
  const blockAt = html.indexOf('citable-core:start');
  assert(h1End !== -1 && blockAt > h1End && blockAt - h1End < 40, rel + ' block directly below H1');
  const words = citable.wordCount(inner);
  assert(words >= 40 && words <= 65, rel + ' citable words 40-65, got ' + words);
  assert(inner.includes('not a product certification'), rel + ' non-certification boundary');
  assert(inner.includes('To confirm'), rel + ' To-confirm boundary');
  assert(!/Learn more/.test(inner), rel + ' descriptive anchors only');
  assert(html.includes(inner), rel + ' source matches registry (run inject-citable-core)');
  // Cluster link targets exist on disk.
  for (const m of inner.matchAll(/href="(\/[^"#]+)"/g)) {
    const target = m[1].endsWith('/') ? m[1].slice(1) + 'index.html' : m[1].slice(1);
    assert(fs.existsSync(target), rel + ' link target exists: ' + m[1]);
  }
  // Supplied-error absence.
  for (const bad of ['272 tenders', '14-day refund policy', 'EventCompleted', '16 Dec 2026 baseline']) {
    assert(!inner.includes(bad), rel + ' no supplied error: ' + bad);
  }
  assert(!/[“”‘’]/.test(inner), rel + ' no smart quotes');
}

// Counts/prices bound to registers, not hard-coded stale figures.
assert.strictEqual(citable.CENSUS, stats.updated, 'census date bound to site-stats');
assert(citable.BLOCKS['tenders.html'].includes(stats.tenders + ' transformer tenders'), 'tender count bound');
assert(citable.BLOCKS['tenders.html'].includes(stats.openTenders + ' open'), 'open count bound');
assert(citable.BLOCKS['markets.html'].includes(stats.manufacturers + ' manufacturers'), 'census bound');
assert.strictEqual(citable.price('csv_tenders'), '$99');
assert.strictEqual(citable.price('learning'), '$199');
assert.strictEqual(citable.price('engineering_pro'), '$599');
assert(citable.BLOCKS['pricing.html'].includes('conditional'), 'conditional refund in pricing block');

// Stamp is idempotent and survives regeneration (build-seo-pass wiring).
const sample = '<h1>X</h1><p>body</p>';
const once = citable.stamp(sample, 'intel.html');
assert.strictEqual(citable.stamp(once, 'intel.html'), once, 'stamp idempotent');
assert.strictEqual(citable.stamp(sample, 'nope.html'), sample, 'stamp no-op off-hub');
assert(read('build-seo-pass.js').includes('citableCore.stamp'), 'dist stamp wired');
assert(read('netlify.toml').includes('tests/aeo-citable-ugc.test.js'), 'gate wired');

// UGC gate verdicts.
assert.strictEqual(evaluateUgcSubmission({ type: 'rfq', reviewed: true, anonymised: true }).verdict, 'publish-labelled');
assert.strictEqual(evaluateUgcSubmission({ type: 'rfq', reviewed: true, anonymised: true }).label, LABELS.rfq);
assert.strictEqual(evaluateUgcSubmission({ type: 'rfq' }).verdict, 'review');
assert(evaluateUgcSubmission({ type: 'rfq' }).missing.includes('anonymisation/redaction'), 'rfq missing named');
assert.strictEqual(evaluateUgcSubmission({ type: 'rfq', reviewed: true, anonymised: true, publicContact: true }).verdict, 'reject');
assert.strictEqual(evaluateUgcSubmission({ type: 'correction' }).verdict, 'park', 'correction source required');
assert.strictEqual(evaluateUgcSubmission({ type: 'correction', hasSource: true }).verdict, 'review');
assert.strictEqual(evaluateUgcSubmission({ type: 'directory', hasSource: true, reviewed: true }).verdict, 'publish-labelled');
assert.strictEqual(evaluateUgcSubmission({ type: 'article', label: 'sponsored', reviewed: true }).verdict, 'publish-labelled');
assert.strictEqual(evaluateUgcSubmission({ type: 'article', label: 'sponsored', reviewed: true }).label, 'Sponsored');
assert.strictEqual(evaluateUgcSubmission({ type: 'article', reviewed: true }).verdict, 'review', 'label required');
assert.strictEqual(evaluateUgcSubmission({ type: 'article', label: 'contributed', reviewed: true, claimsVerified: true }).verdict, 'reject', 'unverified-as-verified rejected');
assert.strictEqual(evaluateUgcSubmission({ type: 'article', label: 'sponsored', reviewed: true, claimsEndorsement: true }).verdict, 'reject');
assert.strictEqual(evaluateUgcSubmission({ type: 'workspace' }).verdict, 'private');
assert.strictEqual(evaluateUgcSubmission({ type: 'workspace', wantsPublic: true }).verdict, 'reject');
assert.strictEqual(evaluateUgcSubmission({ type: 'correction', hasSource: true, reviewed: true, paidStatusInfluences: true }).verdict, 'reject', 'payment never influences');
assert.strictEqual(evaluateUgcSubmission({}).verdict, 'park', 'empty input no-guess');
assert(evaluateUgcSubmission({}).missing.includes('type'), 'empty missing named');
assert.strictEqual(evaluateUgcSubmission({ type: 'comment' }).verdict, 'park', 'unknown type parked');

// Visible labels mirror the gate.
const rfq = read('rfq.html');
assert(rfq.includes(LABELS.rfq), 'rfq per-card provenance label');
assert(rfq.includes('buyer-stated, not verified engineering'), 'rfq board intro note');
const contribute = read('contribute.html');
assert(contribute.includes('data-ugc-moderation="1"'), 'contribute moderation table');
for (const t of ['RFQ inquiry', 'Correction / directory submission', 'Workspace revision', 'never influences a moderation outcome']) {
  assert(contribute.includes(t), 'contribute table: ' + t);
}
assert(read('docs/aeo-ugc-policy.md').includes('Selective UGC'), 'policy doc');

console.log('aeo-citable-ugc: PASS');
