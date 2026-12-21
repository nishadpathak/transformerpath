'use strict';
const fs = require('fs'), path = require('path'), assert = require('assert');
const root = path.join(__dirname, '..');
const R = require(path.join(root, 'lib/rfq-readiness.js'));
const read = p => fs.readFileSync(path.join(root, p), 'utf8');

// Empty input: blockers, nothing invented, early scope.
let a = R.assess({});
assert.strictEqual(a.status, 'Early Scope / Inferred');
assert.ok(a.blockers.length >= 2, 'rating + voltage blockers');
assert.ok(R.brief({}, { date: '2026-12-17' }).text.includes('To confirm — not stated'));
assert.ok(!/50 Hz|60 Hz/.test(R.brief({}).text.replace(/do not assume 50 or 60 Hz/g, '')), 'no assumed frequency value');

// Inferred scope can never be Ready, even fully filled otherwise.
const full = { role: 'Power transformer', scopeMode: 'New unit', scopeGrade: 'Confirmed',
  rating: '50 MVA', hvKv: '132', lvKv: '33', frequencyHz: '50', phases: '3-phase', unitCount: '2',
  tapChanger: 'OLTC (on-load)', tapRange: '±10% in 1.25% steps', vectorGroup: 'YNd11', paralleling: 'No',
  impedancePct: '10', coolingCode: 'ONAN/ONAF', tempRise: '65 K', tempRiseBasis: 'IEC',
  siteConditions: 'Outdoor, 45C ambient', standards: 'IEC 60076 series',
  tests: 'Routine per IEC 60076-1, type tests agreed', baseline: 'FAT + FRA/oil baselines',
  delivery: 'Q4 2027', country: 'Saudi Arabia' };
assert.strictEqual(R.assess(full).status, 'Ready to Quote');
assert.strictEqual(R.assess({ ...full, scopeGrade: 'Inferred' }).status, 'Early Scope / Inferred');

// Conflict rules from the supplied checklist.
assert.ok(R.assess({ ...full, tapRange: '' }).conflicts.some(c => c.field === 'tapRange'), 'OLTC without range');
assert.ok(R.assess({ ...full, paralleling: 'Yes', vectorGroup: '' }).conflicts.some(c => c.field === 'vectorGroup'), 'parallel no vector');
assert.ok(R.assess({ ...full, paralleling: 'Yes', impedancePct: '' }).conflicts.some(c => c.field === 'impedancePct'), 'parallel no uk');
assert.ok(R.assess({ ...full, tempRiseBasis: '' }).conflicts.some(c => c.field === 'tempRiseBasis'), 'rise without basis');
assert.ok(R.assess({ ...full, tests: 'standard tests' }).conflicts.some(c => c.field === 'tests'), 'vague tests');
assert.strictEqual(R.assess({ ...full, tapRange: '' }).status, 'Needs Key Clarifications');

// Entered values echoed verbatim; CSV carries To confirm + date + status.
const b = R.brief(full, { date: '2026-12-17' });
assert.ok(b.text.includes('50 MVA') && b.text.includes('Draft date: 2026-12-17'));
assert.ok(b.text.includes('not a product certification'));
const csv = R.briefCsv({}, { date: '2026-12-17' });
assert.ok(csv.includes('To confirm — not stated') && csv.includes('2026-12-17'));

// JSON brief: parseable, unstated stays To confirm, no invented values.
const json = JSON.parse(R.briefJson({}, { date: '2026-12-18' }));
assert.strictEqual(json.schema, 'transformerpath/rfq-readiness-brief/v1');
assert.strictEqual(json.draftDate, '2026-12-18');
assert.strictEqual(json.fields.rating.value, null);
assert.ok(json.fields.rating.status.includes('To confirm'));
assert.ok(json.notice.includes('not a product certification'));
assert.ok(read('tools/rfq-readiness/index.html').includes('id="export-json"'), 'JSON button');
assert.ok(read('tools/rfq-readiness/app.js').includes('briefJson'), 'JSON wiring');

// Honest free vs Pro boundary: no cloud templates/sync/alerts claimed for Pro.
const page = read('tools/rfq-readiness/index.html');
for (const s of ['Free vs paid', 'No current plan unlocks sync or alerts', 'Engineering Pro — $599', 'Learning — $199',
  'Tenders CSV — $99', 'Refunds are conditional', 'not a product certification', '/rfq.html',
  '/guides/transformer-inquiry/', '/guides/factory-acceptance-tests/'])
  assert.ok(page.includes(s), 'page: ' + s);
assert.ok(!/save\/reuse templates in Engineering Pro|Pro unlocks|cloud templates included/i.test(page), 'no fake Pro templates');
assert.ok(R.BOUNDARY.notIncluded.join(' ').includes('no current plan unlocks sync'));
assert.ok(R.BOUNDARY.pro.includes('does not add cloud templates'));

// Prices match payment config.
const paid = read('lib/paid-listings.js');
assert.ok(/learning: \{[^}]*amountCents: 19900/.test(paid) && /engineering_pro: \{[^}]*amountCents: 59900/.test(paid)
  && /csv_tenders: \{[^}]*amountCents: 9900/.test(paid), 'prices in config');

// Wiring: tools card, workspace link, sitemap, dist allowlist, build gate, link targets.
assert.ok(read('tools.html').includes('/tools/rfq-readiness/'), 'tools card');
assert.ok(read('workspace-hub/index.html').includes('/tools/rfq-readiness/'), 'workspace link');
assert.ok(read('sitemap-core.xml').includes('https://transformerpath.com/tools/rfq-readiness/'), 'sitemap');
assert.ok(read('build-dist.js').includes("'lib/rfq-readiness.js'"), 'dist allowlist');
assert.ok(read('netlify.toml').includes('node tests/rfq-readiness.test.js'), 'build gate');
for (const p of ['rfq.html', 'data.html', 'pricing.html', 'terms.html', 'guides/transformer-inquiry/index.html',
  'guides/reading-a-transformer-nameplate/index.html', 'guides/cooling-and-temperature-rise/index.html',
  'guides/vector-group-and-paralleling/index.html', 'guides/factory-acceptance-tests/index.html',
  'guides/site-tests-before-energization/index.html', 'ai-lab/index.html', 'workspace-hub/index.html'])
  assert.ok(fs.existsSync(path.join(root, p)), 'target ' + p);

// Landing copy / UI labels supplied 17 Dec; Pro template label corrected (no cloud saving on any plan).
for (const s of ['Engineering &amp; Procurement Tool · TransformerPath',
  'Check Your Transformer Inquiry Before You Request Quotes',
  'flagging missing ratings, paralleling constraints, cooling/temperature-rise conventions',
  'Start Readiness Check', 'Read “Write the inquiry” Guide',
  '1. Scope &amp; Electrical Ratings', '2. Paralleling, Cooling &amp; Standards',
  'Scope Status', 'Confirmed Transformer Scope', 'Inferred (Substation / Project Notice)', 'Early Concept',
  'Equipment Type', 'GSU (Generator Step-Up)', 'Rated Power (MVA or kVA)',
  'Enter if stated; leave blank to mark as To confirm', 'Unit Quantity',
  'OLTC (On-Load Tap-Changer)', 'Vector Group &amp; Phase Displacement',
  'Operating in Parallel?', 'Yes — check matching criteria', 'Standards Basis',
  'IEC (e.g., IEC 60076-1 / IEC 60076-7)', 'IEEE/ANSI (e.g., IEEE C57.12.90 / IEEE C57.91)',
  'Both / Specify in contract', 'Routine, Type, Special &amp; Site Test Notes',
  'Copy Structured Brief', 'Post to Free RFQ Board', 'Explore Learning ($199) &amp; Design Calculator',
  'Enter What You Know', 'Spot Missing or Conflicting Items', 'Share a Cleaner RFQ Brief',
  'Specification Checklist Notice', 'Save draft in this browser (free)'])
  assert.ok(page.includes(s), 'landing: ' + s);
assert.ok(!page.includes('Save Template in Engineering Pro'), 'no fake Pro template saving');
const app = read('tools/rfq-readiness/app.js');
for (const s of ['Ready to Quote — Core Specs Stated', 'Needs Key Clarifications — Gaps Flagged',
  'Inferred / Early Scope — Confirm Ratings First'])
  assert.ok(app.includes(s), 'badge: ' + s);
assert.strictEqual(R.assess({ ...full, scopeGrade: 'Early Concept' }).status, 'Early Scope / Inferred');

console.log('rfq-readiness PASS');
