'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const read = file => fs.readFileSync(path.join(__dirname, '..', file), 'utf8');

const entries = [
  ['learn/repair-path/index.html', 'retrofit-review', /Residual fluid acceptance.*Warranty changes/s],
  ['guides/dissolved-gas-analysis/index.html', 'sample-provenance', /Sample ID.*Laboratory method.*Comparison basis/s],
  ['guides/dissolved-gas-analysis/index.html', 'moisture-evidence', /Measured oil moisture.*Relative saturation.*Estimated paper moisture/s],
  ['learn/repair-path/components/index.html', 'pressure-oil-level-evidence', /Observed signal.*Suspected explanations.*Confirmed qualified finding/s],
  ['learn/repair-path/components/index.html', 'cooling-availability-record', /Last verified availability.*Signed operating limit status/s],
  ['engineer-track/module-3.html', 'energisation-event-review', /Fictional training event.*Relay report.*Protection engineer handover/s]
];

for (const [page, id, fields] of entries) {
  const html = read(page);
  const record = html.match(new RegExp('<section [^>]*id="' + id + '"[^>]*>([\\s\\S]*?)<\\/section>'));
  assert.ok(record, page + ' includes ' + id);
  assert.ok(fields.test(record[1]), id + ' includes distinct evidence fields');
  assert.ok(html.includes('/learn/repair-path/evidence-records.css'));
  assert.ok(html.includes('/learn/repair-path/evidence-records.js'));
  assert.ok(html.includes('href="#' + id + '"'), id + ' has an in-page link');
  assert.ok(!/<form[\s>]|type="(?:submit|file)"/i.test(record[1]), id + ' never submits/uploads');
  assert.ok(/<button type="button" data-print-service-record hidden>/.test(record[1]));
}
const knowledge = read('build-knowledge.js');
assert.ok(knowledge.includes('guides/dissolved-gas-analysis/#moisture-evidence'));
assert.ok(knowledge.includes('learn/repair-path/components/#cooling-availability-record'));
assert.ok(read('build-laboratories.js').includes('href="/guides/dissolved-gas-analysis/#sample-provenance"'));
const script = read('learn/repair-path/evidence-records.js');
assert.ok(!/\b(?:localStorage|sessionStorage|indexedDB|fetch|sendBeacon|XMLHttpRequest)\b/.test(script));
assert.ok(!/\binnerHTML\b/.test(script), 'print mirrors use textContent');
assert.ok(script.includes('Trend not scored'));
assert.ok(script.includes('does not clear the asset'));
assert.ok(script.includes('does not calculate an allowed load'));
assert.ok(read('engineer-track/module-3.html').includes('field-diagnostics-report-template.txt'));
console.log('PASS: six linked printable diagnostics records, privacy scope and existing module worksheet.');
