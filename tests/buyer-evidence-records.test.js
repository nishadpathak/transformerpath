'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { assets, evidenceRecord } = require('../lib/buyer-evidence-records');

const records = {
  'delivery-route': 'logistics.html',
  'building-access': 'learn/installation-path/index.html',
  'containment-handover': 'learn/installation-path/index.html',
  'storage-custodian': 'knowledge/transformer-storage.html',
  'spare-deployment': 'request-urgent.html',
  'disposal-evidence': 'recycling.html'
};
for (const [key, file] of Object.entries(records)) {
  const markup = evidenceRecord(key);
  const page = fs.readFileSync(file, 'utf8');
  assert.ok(page.includes(markup), file + ' must include the current ' + key + ' worksheet');
  assert.ok(page.includes(assets), file + ' must include local worksheet assets');
  assert.equal((markup.match(/<label /g) || []).length, (markup.match(/ data-evidence-value/g) || []).length);
  assert.equal((markup.match(/<form\b|\bname=|data-netlify| data-track|type="submit"/g) || []).length, 0,
    'Private worksheet controls must not be submitted or tracked');
  assert.match(markup, /data-evidence-print/);
  assert.match(markup, /data-evidence-clear/);
  if (key === 'spare-deployment') assert.ok(page.indexOf(markup) < page.indexOf('<form name="urgent-replacement"'));
}
assert.throws(() => evidenceRecord('toString'), /Unknown buyer evidence record/);
console.log('Buyer evidence records: six correctly generated local-only worksheets');
