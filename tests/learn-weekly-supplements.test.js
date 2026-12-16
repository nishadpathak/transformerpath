'use strict';
const assert = require('assert');
const CH = require('../functions/lib/masterclass-chapters');
const { SUPPLEMENTS, withSupplement } = require('../functions/lib/masterclass-supplements');

// Supplements exist for the three deepened chapters and are substantive.
for (const id of ['fireenv', 'inrush', 'stresscontrol']) {
  assert.ok(CH[id], id + ' chapter exists');
  const words = SUPPLEMENTS[id].replace(/<[^>]+>/g, ' ').split(/\s+/).filter(Boolean).length;
  assert.ok(words >= 350, id + ' supplement >=350 words, got ' + words);
  const out = withSupplement(id, CH[id].html);
  assert.ok(out.includes('Self-check'), id + ' has self-check');
  assert.ok(out.includes('RFQ'), id + ' has RFQ lines');
  assert.ok(out.indexOf('Self-check') < out.indexOf('mc-go-deeper'), id + ' supplement before go-deeper');
  assert.strictEqual((out.match(/<\/section>/g) || []).length, 1, id + ' single section close');
}
// No PDH/faculty claims, no long quoted passages (original content only).
const all = Object.values(SUPPLEMENTS).join(' ').replace(/<[^>]+>/g, ' ');
assert.ok(!/\bPDH\b|continuing education credit|\bCEU\b/i.test(all), 'no PDH/CEU claim');
assert.ok(!/faculty|professor/i.test(all), 'no faculty claim');
assert.ok(!/"[^"]{120,}"/.test(all.replace(/&ldquo;|&rdquo;/g, '')), 'no long quoted passage');
// Chapters without supplements and unknown ids pass through unchanged.
assert.strictEqual(withSupplement('construction', CH.construction.html), CH.construction.html);
assert.strictEqual(withSupplement('nope', '<p>x</p>'), '<p>x</p>');
console.log('learn-weekly-supplements: ok');
