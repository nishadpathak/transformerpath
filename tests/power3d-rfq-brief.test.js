'use strict';
const fs = require('fs');
const path = require('path');
const assert = require('assert');
const html = fs.readFileSync(path.join(__dirname, '..', 'power3d.html'), 'utf8');

// Inspector + brief UI present
for (const id of ['part-rating', 'part-std', 'part-lead', 'btn-part-rfq', 'btn-rfq', 'tp-brief-out']) {
  assert(html.includes(`id="${id}"`), `missing #${id}`);
}
// To-confirm discipline, no invented rating/lead time in brief
assert(html.includes("rating.textContent='To confirm'"));
assert(html.includes("'Lead time / spec: To confirm'"));
assert(html.includes('illustrative only, not your specification'));
assert(html.includes('not a product certification'));
assert(html.includes('not a transformer factory or buyer'));
// Standards mapping from supplied explorer, completed
for (const std of ['IEC 60137', 'IEC 60214', 'IEC 60076-2', 'IEC 60076-1']) {
  assert(html.includes(std), `missing ${std}`);
}
// Uses existing RFQ modal + vendored three, not unpkg CDN
assert(html.includes('openRfqReadinessBriefModal'));
assert(!html.includes('unpkg.com'), 'must not load three from unpkg CDN');
assert(html.includes('vendor/three.min.js'));
// Brief download, nothing sent
assert(html.includes('transformerpath-rfq-brief.txt'));
console.log('power3d-rfq-brief OK');
