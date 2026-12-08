#!/usr/bin/env node
'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'engineer-track/module-3.html'), 'utf8');
const main = html.match(/<main\b[^>]*>([\s\S]*?)<\/main>/)?.[1];
assert.ok(main, 'diagnostic guide and reporting are in the main landmark');
assert.match(html, /rel="canonical" href="https:\/\/transformerpath\.com\/engineer-track\/module-3\.html"/);
assert.match(main, /<nav\b[^>]*aria-label="Module 3 sections"/);
const expected = {
  'diagnostic-ir-pi': [/insulation resistance and polarization index/i, /PI only when/, /neither IR nor PI has a universal cutoff/, /does not distinguish moisture, contamination/],
  'diagnostic-winding-resistance': [/winding resistance/i, /phase and tap/, /same reference temperature/, /raw and corrected values and the correction method/, /does not locate the defect/],
  'diagnostic-ttr': [/transformer turns ratio/i, /the dated nameplate/, /by phase and tap/, /line-voltage ratio and a phase turns ratio need not be the same number/, /does not establish insulation or mechanical condition/],
  'diagnostic-insulation-loss': [/with capacitance/, /are not identical/, /configuration, frequency, temperature/, /Neither alone identifies a failure mechanism/],
  'diagnostic-sfra': [/frequency response analysis/i, /raw trace files and a labelled overlay/, /liquid fill state/, /baseline is missing or mismatched/, /cannot establish that transport caused damage/],
  'diagnostic-bushings': [/bushing capacitance/i, /C1 \(main insulation\) and C2 \(tap insulation\)/, /OEM procedure support it/, /test-tap limits are model-specific/i, /does not inherit its predecessor’s trend/],
  'diagnostic-oltc': [/on-load tap-changer/i, /static results at settled positions separate from transition records/, /[dD]ynamic resistance, motor-drive signatures or separate-compartment oil records/, /where the design, objective and approved scope justify them/]
};

const tests = main.match(/<section id="seven-diagnostic-tests" aria-labelledby="seven-diagnostic-tests-title">([\s\S]*?)<\/section>/)?.[1];
assert.ok(tests, 'test details have an accessible heading-labelled region');
assert.match(tests, /<ol class="diagnostic-evidence">/);
assert.match(main, /<a href="#seven-diagnostic-tests">Seven diagnostic tests<\/a>/);
assert.match(main, /<a href="#diagnostic-reporting-checklist">Reporting checklist<\/a>/);
const rows = [...tests.matchAll(/<li id="([^"]+)">([\s\S]*?)<\/li>/g)];
assert.deepEqual(rows.map((r) => r[1]), Object.keys(expected));
for (const [,id,body] of rows) {
  assert.match(body, /<h3>[^<]+<\/h3>/, id + ': descriptive heading');
  assert.deepEqual([...body.matchAll(/<dt>([^<]+)<\/dt>/g)].map((r) => r[1]),
    ['Compare like with like', 'What a change can flag, and what it cannot prove', 'Follow-up evidence'],
    id + ': structured comparison, interpretation boundary and follow-up');
  for (const pattern of expected[id]) assert.match(body, pattern, id + ': records and comparison scope');
}

const report = main.match(/<section id="diagnostic-reporting-checklist" aria-labelledby="diagnostic-reporting-title">([\s\S]*?)<\/section>/)?.[1];
assert.ok(report, 'report checklist has an accessible heading-labelled region');
for (const detail of [/nameplate serial/, /agreed omissions/, /calibration status/, /raw readings or traces/, /Baseline source, serial, date and revision/, /signed disposition/, /separately from any operating authorization/]) {
  assert.match(report, detail);
}
const examples = main.match(/<section id="worked-evidence-reviews" aria-labelledby="worked-evidence-title">([\s\S]*?)<\/section>/)?.[1];
assert.ok(examples && main.includes('href="#worked-evidence-reviews"'));
for (const [id,detail] of [
  ['worked-transport-title', /SFRA comparison inconclusive because tap differs and site fill state is unrecorded/],
  ['worked-oltc-title', /Transition comparison held pending direction-matched baseline/],
  ['worked-bushing-title', /original baseline belongs to removed unit B-091. C2 applicability unconfirmed/]
]) {
  const example = examples.match(new RegExp('<article[^>]+aria-labelledby="' + id + '"[^>]*>([\\s\\S]*?)<\\/article>'))?.[1];
  assert.ok(example, id + ': one self-contained example');
  assert.match(example, /<strong>Evidence:<\/strong>[\s\S]+<strong>Interpretation:<\/strong>[\s\S]+<blockquote><strong>Report:<\/strong>/);
  assert.match(example, detail);
  assert.match(example, /disposition open/i);
}
assert.match(main, /not a test procedure, technical acceptance decision or permission to energize/);
assert.match(main, /https:\/\/standards\.ieee\.org\/ieee\/C57\.152\/7662\/[^<]*">IEEE C57\.152-2025/);
assert.match(main, /https:\/\/webstore\.iec\.ch\/en\/publication\/597[^<]*">IEC 60076-18:2012/);
assert.match(main, /https:\/\/www\.omicronenergy\.com\/en\/solution\/tap-changer-analysis\//);
assert.match(main, /https:\/\/www\.hitachienergy\.com\/.+ac-bushings-type-gsb/);
assert.doesNotMatch(main, /<(form|input|textarea|script)\b|contenteditable|Apply voltage with the secondary open|\b\d+\s*(?:kV|mA|MΩ|MOhm)\b/i);
for (const previous of ['/engineer-track/module-2.html', '/engineer-track/module-4.html', '/engineer-track.html']) assert.ok(main.includes(previous));
console.log('PASS — seven diagnostic evidence reviews, three worked cases and a private source-linked report checklist');
