#!/usr/bin/env node
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { reviewNotes } = require('../guides/transformer-inquiry/specification-evidence.js');
assert.match(reviewNotes({ 'site-frequency': '50', 'offer-frequency': '60' })[0], /unresolved exception/);
assert.match(reviewNotes({ 'site-frequency': '60', 'offer-frequency': '' })[0], /not recorded/);
assert.match(reviewNotes({ 'site-frequency': 'other', 'offer-frequency': 'both' })[0], /exact written rating/);
assert.deepEqual(reviewNotes({ 'site-frequency': '60', 'offer-frequency': 'both' }), []);
assert.match(reviewNotes({ direction: 'reverse' })[0], /written OEM/);
assert.match(reviewNotes({ direction: 'unclear' })[0], /unclear/);
assert.match(reviewNotes({ 'criterion-sound': 'power', 'offer-sound': 'pressure' })[0], /quantities differ/);
assert.match(reviewNotes({ 'criterion-sound': '', 'offer-sound': 'power' })[0], /incomplete/);
assert.deepEqual(reviewNotes({ 'criterion-sound': 'pressure', 'offer-sound': 'pressure' }), []);
const read = (path) => fs.readFileSync(path, 'utf8');
const partial = read('content/engineering-guides/specification-evidence.html');
const winding = read('content/engineering-guides/simultaneous-winding-duty.html');
const inquiry = read('guides/transformer-inquiry/index.html');
const vector = read('guides/vector-group-and-paralleling/index.html');
const calc = read('calculator.html');
const script = read('guides/transformer-inquiry/specification-evidence.js');
assert(inquiry.includes(partial), 'checked-in inquiry includes same content as the source partial');
assert(vector.includes(winding), 'checked-in vector guide includes same worked example as the source partial');
assert(!/<form|<input[^>]+type="file"/i.test(partial), 'no form or file-upload fields');
assert(!/\b(?:fetch|localStorage|sessionStorage|sendBeacon|XMLHttpRequest|innerHTML)\b/.test(script), 'does not send, store or render entries as markup');
assert(!/\b(?:approve|approved|pass|passed)\b/i.test(reviewNotes({ direction: 'reverse', 'site-frequency': '50', 'offer-frequency': '60', 'criterion-sound': 'power', 'offer-sound': 'pressure' }).join(' ')), 'review notes never report a pass or approval');
for (const field of ['spec-site-elevation','spec-site-ambient','spec-site-enclosure','spec-site-duty','spec-site-oem-rating','spec-site-insulation']) {
  assert(inquiry.includes('id="' + field + '"') && calc.includes('id="' + field + '"'), 'workbench and inquiry both record ' + field);
}
assert(calc.includes('href="#site-duty-evidence"') && calc.includes('id="site-duty-evidence"'), 'discoverable workbench addendum');
assert(inquiry.includes('href="#specification-evidence"'), 'discoverable enquiry worksheet');
assert(vector.includes('href="/guides/transformer-inquiry/#specification-evidence"'), 'worked example links to worksheet');
console.log('Specification evidence worksheet regression tests passed');
