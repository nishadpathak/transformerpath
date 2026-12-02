'use strict';
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const path = require('node:path');
const { fields, inspect, worksheet } = require('../tools/quote-comparison/workbench.js');

const BASE = path.resolve(__dirname, '..');
const read = (...names) => readFileSync(path.join(BASE, ...names), 'utf8');
const tool = read('tools', 'quote-comparison', 'index.html');
const js = read('tools', 'quote-comparison', 'workbench.js');
assert.match(tool, /connect-src 'none'; form-action 'none'/);
assert.doesNotMatch(tool, /analytics|https?:\/\/|<form\b/i);
assert.doesNotMatch(js, /localStorage|sessionStorage|sendBeacon|\bfetch\s*\(/);
assert.match(read('buyers-guide.html'), /href="\/tools\/quote-comparison\//);
assert.match(read('rfq.html'), /href="\/tools\/quote-comparison\//);
assert.match(tool, /href="\/rfq.html#part-rfq-form"/);
assert.match(read('rfq.html'), /id="part-rfq-form"/);

const all = { records: { request: 'RFQ r3, River site', 'quote-a': 'A r2', 'quote-b': 'B r9' }, lines: {}, followup: '' };
const empty = inspect({ records: {}, lines: {} });
assert.equal(empty.findings.length, 3 + fields.length * 3);
assert.equal(empty.differences.length, 0);
for (const field of fields) {
  all.lines[field.id] = { requirement: 'Buyer requirement', a: { value: '  same    scope  ', source: 'p. 4' }, b: { value: 'SAME scope', source: 'p. 10' } };
}
assert.deepEqual(inspect(all), { findings: [], differences: [] });
all.lines['site-date'].b.value = '';
all.lines['site-date'].b.source = '';
all.lines['delivered-price'].a.value = 'USD 65,000 DAP';
all.lines['delivered-price'].b.value = 'CAD 65,000 FOB';
all.lines.fat.a.source = ' ';
all.followup = 'Buyer to confirm delivery to River site.';
const varied = inspect(all);
assert.equal(varied.findings.length, 2);
assert.match(varied.findings[0], /On-site delivery date, Quote B: value not entered; quote page or clause not entered/);
assert.match(varied.findings[1], /Factory acceptance testing \(FAT\), Quote A: quote page or clause not entered/);
assert.deepEqual(varied.differences, ['Total delivered price and currency']);
const text = worksheet(all);
assert.match(text, /Quote B: CAD 65,000 FOB/);
assert.match(text, /Quote B: \[not entered\]/);
assert.match(text, /Buyer to confirm delivery to River site/);
assert.match(text, /No recommendation, technical verification, supplier matching or consent to share/);
console.log('Quote handoff, missing quote evidence, gap check, local privacy and plain-text export passed.');
