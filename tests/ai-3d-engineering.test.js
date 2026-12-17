'use strict';
const fs = require('fs');
const path = require('path');
const assert = require('assert');
const root = path.join(__dirname, '..');
const AI = require('../lib/ai-3d-engineering');
const { hubHtml, price } = require('../lib/three-d-hub');
const stats = require('../data/site-stats.json');

/* Subsystems: supplied six plus protection; each has verify + traceability. */
assert.strictEqual(AI.SUBSYSTEMS.length, 7);
for (const id of ['core-windings', 'tap-changer', 'bushings', 'cooling', 'insulation', 'tank-enclosure']) {
  assert.ok(AI.subsystemById(id), 'missing subsystem ' + id);
}
for (const s of AI.SUBSYSTEMS) {
  assert.ok(s.verify.length >= 3, s.id + ' verify');
  assert.ok(s.trace.length >= 2, s.id + ' traceability');
  for (const t of s.trace) assert.ok(fs.existsSync(path.join(root, t[1].replace(/^\//, ''), t[1].endsWith('/') ? 'index.html' : '')), 'trace target ' + t[1]);
}

/* Empty inputs: everything To confirm, never guessed, not RFQ-ready. */
const empty = AI.subsystemChecklist('cooling', {});
assert.strictEqual(empty.ok, true);
assert.strictEqual(empty.readyForRfq, false);
assert.strictEqual(empty.gaps.length, AI.REQUIRED_FIELDS.length);
assert.ok(empty.fields.every(f => f.status === 'To confirm' && f.value === null));
assert.ok(/IEC vs IEEE\/ANSI/.test(empty.verify.join(' ')), 'rise basis distinction');

/* Stated values echoed verbatim; only missing fields flagged. */
const full = { mva: '100', hvKv: '132', lvKv: '33', frequencyHz: '50', vectorGroup: 'YNd11', impedancePct: '10', coolingCode: 'ONAN/ONAF', riseBasis: 'IEC', tapChanger: 'OLTC ±10%', tests: 'Routine per IEC 60076-1' };
const done = AI.subsystemChecklist('core-windings', full);
assert.strictEqual(done.readyForRfq, true);
assert.strictEqual(done.fields.find(f => f.key === 'vectorGroup').value, 'YNd11');
const partial = AI.subsystemChecklist('tap-changer', { mva: '50' });
assert.ok(partial.gaps.includes('Short-circuit impedance (uk %)'));
assert.ok(!partial.gaps.includes('Rated power (MVA/kVA)'));
assert.strictEqual(AI.subsystemChecklist('nope', {}).ok, false);

/* Exactly five prompt templates, placeholders filled only from stated values. */
assert.strictEqual(AI.PROMPT_TEMPLATES.length, 5);
assert.deepStrictEqual(AI.PROMPT_TEMPLATES.map(t => t.id),
  ['subsystem-checklist', 'design-to-test-traceability', 'paralleling-vector-impedance', 'cooling-temperature-rise', 'rfq-gap-flagging']);
for (const t of AI.PROMPT_TEMPLATES) {
  assert.ok(/To confirm/.test(t.prompt), t.id + ' guardrail in prompt');
  for (const l of t.links) assert.ok(fs.existsSync(path.join(root, l[1].replace(/^\//, ''), l[1].endsWith('/') ? 'index.html' : '')), t.id + ' link ' + l[1]);
}
assert.ok(AI.fillPrompt(AI.PROMPT_TEMPLATES[0], {}).includes('To confirm'));
assert.ok(AI.fillPrompt(AI.PROMPT_TEMPLATES[0], { subsystem: 'cooling system' }).includes('cooling system'));
assert.ok(!AI.fillPrompt(AI.PROMPT_TEMPLATES[4], {}).match(/\b\d+\s*MVA\b/), 'no invented rating');

/* 3-stage handoff carries stated + To-confirm, brief is honest. */
assert.strictEqual(AI.HANDOFF_STAGES.length, 3);
assert.deepStrictEqual(AI.HANDOFF_STAGES.map(s => s.id), ['inspect', 'verify', 'specify']);
const hand = AI.handoff('insulation', { mva: '50', hvKv: '132' });
assert.strictEqual(hand.ok, true);
assert.strictEqual(hand.stages.length, 3);
assert.ok(hand.brief.includes('Rated power (MVA/kVA): 50'));
assert.ok(hand.brief.includes('To confirm before pricing:'));
assert.ok(/not a product certification/.test(hand.brief));
for (const s of AI.HANDOFF_STAGES) for (const l of s.links) {
  assert.ok(fs.existsSync(path.join(root, l[1].replace(/^\//, ''), l[1].endsWith('/') ? 'index.html' : '')), 'handoff link ' + l[1]);
}

/* Pages: both explorers + AI Lab carry workflow, prompts, handoff, prices. */
for (const file of ['power3d.html', 'explorer.html']) {
  const html = fs.readFileSync(path.join(root, file), 'utf8');
  assert.strictEqual((html.match(/Five guided AI prompt templates/g) || []).length, 1, file + ' prompts once');
  assert.ok(html.includes('3-stage handoff: inspect, verify, specify'), file + ' handoff');
  assert.ok(html.includes('AI-assisted engineering workflow'), file + ' workflow');
  assert.ok(html.includes(stats.manufacturers + ' makers'), file + ' census-bound count');
  assert.ok(html.includes('Learning ($' + price('learning')), file + ' learning price from config');
  assert.ok(html.includes('Engineering Pro ($' + price('engineering_pro') + ')'), file + ' pro price');
  assert.ok(html.includes('Tenders CSV ($' + price('csv_tenders') + ')'), file + ' csv price');
  assert.ok(!/14-day refund policy/.test(html), file + ' no blanket refund');
  assert.ok(html.includes(hubHtml(file).slice(0, 60)), file + ' hub in sync');
}
const lab = fs.readFileSync(path.join(root, 'ai-lab/index.html'), 'utf8');
assert.ok(lab.includes('id="ai-3d-engineering"'), 'ai lab module');
assert.strictEqual((lab.match(/Five guided AI prompt templates/g) || []).length, 1);
assert.ok(lab.includes('3-stage handoff: inspect, verify, specify'));
for (const t of AI.PROMPT_TEMPLATES) assert.ok(lab.includes(t.title.replace(/&/g, '&amp;')), 'lab prompt ' + t.id);
assert.ok(!/14-day refund policy/.test(lab), 'lab no blanket refund');

/* Wiring: dist allowlist + Netlify gate. */
assert.ok(fs.readFileSync(path.join(root, 'build-dist.js'), 'utf8').includes("'lib/ai-3d-engineering.js'"));
assert.ok(fs.readFileSync(path.join(root, 'netlify.toml'), 'utf8').includes('node tests/ai-3d-engineering.test.js'));

console.log('ai-3d-engineering PASS');
