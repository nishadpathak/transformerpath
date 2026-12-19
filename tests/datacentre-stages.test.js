'use strict';
/* Data-centre stage records: every stage dated and sourced, campus MW apart from
 * transformer MVA, already-bought marker with its basis, energised records off the
 * active list, the AEP Ohio record named for the Lyka substation, and Teesworks first. */
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const D = require('../lib/datacentre-stages');
const ROOT = path.join(__dirname, '..');
const data = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/datacentre-stages.json'), 'utf8'));

assert.deepStrictEqual(D.validate(data), [], 'stage data breaks the rules');
assert.strictEqual(data.records.length, 10, 'the ten tested records');
const by = Object.fromEntries(data.records.map((r) => [r.id, r]));

// Findings from the ten-record test.
for (const id of ['datagrid-makarewa', 'al-dhafra-gas-plant']) {
  assert.ok(by[id].already_bought, id + ' carries the already-bought marker');
  assert.strictEqual(by[id].watch, 'equipment_bought');
}
assert.strictEqual(by['datagrid-makarewa'].already_bought.basis, 'stated');
assert.strictEqual(by['al-dhafra-gas-plant'].already_bought.basis, 'inferred');
assert.strictEqual(D.ordered(data.records.filter(D.isActive))[0].id, 'teesside-node-a', 'Teesworks moves to the top');
assert.ok(!D.isActive(by['comed-franklin-park']), 'Franklin Park is energised and off the active list');
assert.ok(/Lyka/.test(by['aep-ohio-lyka'].name) && !/New Albany/.test(by['aep-ohio-lyka'].name), 'AEP record named for Lyka');
assert.strictEqual(by['datagrid-makarewa'].campus_mw.planned, 300);
assert.strictEqual(by['datagrid-makarewa'].transformer.units, 4);
assert.strictEqual(by['uae-us-ai-campus'].transformer.mva, null, 'no MVA without a source');

// The rules catch their bad cases.
const clone = () => JSON.parse(JSON.stringify(data));
let bad = clone(); bad.records[0].stages[0].source = 'not a link';
assert.ok(D.validate(bad).some((e) => /https source/.test(e)), 'stage without a source fails');
bad = clone(); bad.records[1].transformer = { mva: 5000, units: null, label: 'x', source: 'https://example.com/' };
assert.ok(D.validate(bad).some((e) => /keep them apart/.test(e)), 'MVA copied from campus MW fails');
bad = clone(); bad.records[1].transformer = { mva: 100, units: null, label: null, source: null };
assert.ok(D.validate(bad).some((e) => /source and a label/.test(e)), 'unsourced MVA fails');
bad = clone(); bad.records.find((r) => r.id === 'comed-franklin-park').watch = 'watch';
assert.ok(D.validate(bad).some((e) => /leave the active list/.test(e)), 'energised record on the active list fails');
bad = clone(); delete bad.records.find((r) => r.id === 'datagrid-makarewa').already_bought;
assert.ok(D.validate(bad).some((e) => /no already_bought marker/.test(e)), 'already-bought watch without marker fails');
bad = clone(); bad.records.find((r) => r.id === 'aep-ohio-lyka').name = 'AEP Ohio New Albany substation';
assert.ok(D.validate(bad).some((e) => /Lyka/.test(e)), 'the New Albany name on the Lyka source fails');

// Undated records are held back from the page.
bad = clone(); bad.records.push({ id: 'undated', name: 'Undated campus', country: 'X', owner: 'Y', call: 'Z', watch: 'watch', stages: [{ stage: 'announced', date: null, note: 'n', source: 'https://example.com/', source_label: 'l' }] });
assert.strictEqual(D.summary(bad).heldBack, 1);
assert.ok(!D.render(bad).includes('Undated campus'), 'undated record held back');

// Page.
const html = D.render(data);
assert.ok(html.indexOf('National Grid Teesside Node A') < html.indexOf('PIF and Google Cloud'), 'Teesworks listed before watch-only records');
assert.ok(html.indexOf('ComEd Franklin Park') > html.indexOf('Energised, no longer on the active list'), 'Franklin Park under energised');
assert.ok(/Already bought/.test(html) && /stated by the source/.test(html) && /our reading of the source/.test(html));
assert.ok(!/New Albany/.test(html.replace(/listed as “New Albany”/, '')), 'New Albany only in the correction note');
assert.ok(/TransformerPath Team/.test(html), 'credited to the TransformerPath Team');
const committed = fs.readFileSync(path.join(ROOT, 'data-centre-stages/index.html'), 'utf8');
assert.strictEqual(committed, html, 'data-centre-stages/index.html is out of date');
console.log('datacentre-stages: PASS', JSON.stringify(D.summary(data)));

// Substation capacity is never shown as a transformer rating, and a stage
// skipped by the sources is not called unreached once a later stage is reported.
{
  const dsT = require('../lib/datacentre-stages');
  const dataT = JSON.parse(require('fs').readFileSync(require('path').join(__dirname, '..', 'data/datacentre-stages.json'), 'utf8'));
  const tees = dataT.records.find((r) => r.id === 'teesside-node-a');
  require('assert').strictEqual(tees.transformer.mva, null, 'Teesside transformer MVA is not stated by a source');
  require('assert').strictEqual(tees.substation.mva, 1440, 'Teesside substation capacity kept apart');
  const htmlT = dsT.render(dataT);
  require('assert').ok(/Substation capacity<\/dt>/.test(htmlT), 'substation capacity has its own row');
  require('assert').ok(/No source found for this stage/.test(htmlT), 'earlier unreported stages are not called unreached');
  const bad = JSON.parse(JSON.stringify(dataT));
  bad.records[0].transformer = { mva: 1440, units: null, label: 'x', source: 'https://example.com/' };
  require('assert').ok(dsT.validate(bad).some((e) => /copies substation capacity/.test(e)), 'transformer MVA copying substation capacity is refused');
  console.log('datacentre stages: substation and skipped-stage checks PASS');
}
