'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const test = require('node:test');
const read = (name) => fs.readFileSync(name, 'utf8');
const rfq = read('rfq.html');
const sm = rfq.match(/function repairDetails\(\)\{[\s\S]*?\n  \}(?=\n  function applyPath)/);
assert.ok(sm, 'the existing RFQ contains one repair scope formatter');

test('repair scope is stored in the existing private details field and never requested in the URL', () => {
  const entries = {
    fld_details: 'Leak inspection needed',
    fld_repair_location: 'On site',
    fld_repair_work: 'Oil service or leak repair',
    fld_repair_testing: '  Provider supplies\n  a test report ',
  };
  let mode = 'repair';
  const format = vm.runInNewContext('(' + sm[0] + ')', {requestPath: () => mode, val: id => entries[id] || ''});
  assert.equal(format(), 'Leak inspection needed\n\nRepair and service scope\nWork location: On site\nWork needed: Oil service or leak repair\nTesting and return-to-service report: Provider supplies a test report');
  mode = 'equipment';
  assert.equal(format(), 'Leak inspection needed');
  assert.match(rfq, /if\(isRepair\)\{ data\.set\('details',repairDetails\(\)\); repairPending=true; \}/);
  assert.match(rfq, /details: repairDetails\(\), deadline:/);
  assert.match(rfq, /id="repair-scope" hidden disabled/);
  assert.match(rfq, /!isRepair && !hasNumber/);
  assert.match(read('build-services.js'), /request=repair&amp;company=.*#part-rfq-form/);
  assert.doesNotMatch(read('build-services.js'), /[?&]fld_repair_/);
});

test('repair follows private storage and does not call the automated manufacturer reviewer', () => {
  const flow = rfq.slice(rfq.indexOf('    stored.then(function(){'));
  const manual = flow.indexOf('if(isRepair)');
  const done = flow.indexOf('        return;', manual);
  const automated = flow.indexOf('reviewRequest()');
  assert.ok(manual > 0 && done > manual && automated > done, 'manual scope returns before the public-manufacturer workflow');
  assert.match(flow.slice(manual, done), /repairStored=true;[\s\S]*no provider was contacted/i);
  assert.doesNotMatch(flow.slice(manual, done), /reviewRequest|runMatching|saveRfq/);
  assert.match(rfq, /if\(repairStored \|\| repairPending\) return;/);
  assert.match(rfq, /if\(!document\.getElementById\('fld_consent'\)\.checked\)/);
});

test('buyer entry copy distinguishes TP review from independent supplier contact', () => {
  assert.match(read('compare.html'), /Send your requirements to TransformerPath for review/);
  assert.doesNotMatch(read('compare.html'), /directly to verified suppliers/);
  assert.match(read('buyers-guide.html'), /do not forward the form automatically/);
  assert.doesNotMatch(read('buyers-guide.html'), /issue targeted RFQs directly to qualified OEMs/i);
});
