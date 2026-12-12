#!/usr/bin/env node
'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const html = fs.readFileSync(path.join(__dirname, '../learn/repair-path/index.html'), 'utf8');
const section = html.match(/<section[^>]*\bid="used-transformer-handover"[^>]*>([\s\S]*?)<\/section>/)?.[1];
assert.ok(section, 'used-transformer handover checklist is on canonical Repair Path');
assert.match(html, /<a[^>]+href="#used-transformer-handover"[^>]*>Used-transformer handover checklist<\/a>/);
assert.match(html, /@media print[\s\S]*#used-transformer-handover:target/);
assert.equal((section.match(/<li>/g) || []).length, 6);
for (const label of ['Unit identity', 'Prior assembly and custody', 'Transport records', 'Signed receipt', 'Inspection and test records', 'Open items and disposition owner']) {
  assert.ok(section.includes('<strong>' + label + ':</strong>'), label + ' stays visible to the reader');
}
assert.match(section, /serial.*purchase order/i);
assert.match(section, /report ID and revision/i);
assert.match(section, /person or team responsible, due date and controlled decision reference/i);
assert.match(section, /does not by itself prove fitness for service or authorize energization/);
assert.match(section, /Records only/);
assert.match(section, /No records are entered on or sent to TransformerPath/);
assert.doesNotMatch(section, /<(form|input|textarea|select|script|iframe)\b|contenteditable|mailto:/i);
assert.match(section, /https:\/\/pscdocs\.utah\.gov\/electric\/20docs\/2003505\/A-7\.08_Procedure_SP-TRF-INST_Transformer_Installation\.pdf#page=4/);
assert.match(section, /https:\/\/banningca\.gov\/DocumentCenter\/View\/9826\/Att-2-City-Of-Banning_3-Rev-Spec#page=5/);
assert.equal((html.match(/<article[^>]+data-stop=/g) || []).length, 4, 'the existing exercise stays at four stations');
console.log('PASS — visible, source-linked, six-step records-only checklist without a form or data channel');
