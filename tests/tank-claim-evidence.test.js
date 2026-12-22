'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const source = fs.readFileSync('build-knowledge.js', 'utf8');
const guide = fs.readFileSync('knowledge/transformer-rfq-specification.html', 'utf8');
const other = fs.readFileSync('knowledge/transformer-failure-investigation.html', 'utf8');
assert.match(source, /a\.slug === 'transformer-rfq-specification' \? tankClaimEvidence\(\) : ''/);
assert.doesNotMatch(other, /id="tank-claim-evidence"/);
const section = guide.match(/<section id="tank-claim-evidence"[\s\S]*?<\/section>/)[0];
assert.match(section, /if the buyer’s specification asks/);
assert.match(section, /CIGRE task-force overview/);
assert.match(section, /not a pass, approval or certification/);
assert.doesNotMatch(section, /<form|type="file"|fetch\(|XMLHttpRequest|localStorage|sessionStorage|innerHTML|\bTP_EVENT\b/);
const script = section.match(/<script>([\s\S]*?)<\/script>/)[1];
let click, focused = false, selected = false;
const ids = {
  'tank-claim-build': { hidden: true, addEventListener: (event, fn) => { assert.equal(event, 'click'); click = fn; } },
  'tank-claim-output': { value: '', focus: () => { focused = true; }, select: () => { selected = true; } },
  'tank-claim-clause': { value: ' Clause 4, Rev 2 <QA> ' },
  'tank-claim-design': { value: '' },
  'tank-claim-type': { value: 'Manufacturer statement only' },
  'tank-claim-ref': { value: '  ' },
};
vm.runInNewContext(script, {document: {getElementById: id => ids[id]}});
assert.equal(ids['tank-claim-build'].hidden, false);
click();
assert.equal(ids['tank-claim-output'].value, 'Internal-arc tank evidence — Engineer review required\nBuyer requirement, clause and revision: Clause 4, Rev 2 <QA>\nOffered tank and accessories covered, or differences: [Not supplied]\nEvidence type: Manufacturer statement only\nEvidence reference, revision/date and exclusions: [Not supplied]');
assert.ok(focused && selected);
console.log('PASS: source evidence stays distinct from approval, is rendered only in the RFQ guide, and is prepared without network or storage');
