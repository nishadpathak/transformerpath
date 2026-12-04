'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const html = fs.readFileSync(path.join(__dirname, '..', 'test-report.html'), 'utf8');
const generator = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(x => x[1]).find(x => x.includes('function downloadTestReportPDF'));
assert.match(html, /id="ovResult"><option>Not assessed<\/option>/);
assert.match(html, /id="dResult"><option>Not recorded<\/option>/);
const values = {tSerial:'SIM-UNIT-321', ovResult:'Not assessed', dResult:'Not recorded', rRefT:'75', llLoss:'0'};
let blob;
vm.runInNewContext(generator + '\ndownloadTestReportPDF();', {
  document: {getElementById: id => ({value: values[id] || ''}), createElement: () => ({click(){}}), body: {appendChild(){}}},
  URL: {createObjectURL: b => {blob = b; return 'blob:fixture';}}, Blob, Date, setTimeout(){}
});
blob.text().then(text => {
  assert.ok(text.includes('DRAFT TRANSFORMER TEST REPORT'));
  assert.ok(text.includes('SIM-UNIT-321') && text.includes('Not assessed'));
  assert.ok(text.includes('Not recorded / 75 degC') && text.includes('0 kW / Not recorded'));
  assert.ok(!text.includes('( kW /') && !text.includes('( degC /'));
  console.log('Draft PDF keeps absent evidence explicit and preserves operator-entered zero.');
}).catch(err => { console.error(err); process.exitCode = 1; });
