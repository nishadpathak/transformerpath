#!/usr/bin/env node
/* Tenders / Directory / Guides audit fixes (2026-12-17): guide comparison
 * tables, lifecycle strip, tender deadline sort + scope-grade filter, and
 * the transformerboard capability hub (>=5 sourced records gate). */
'use strict';
const fs = require('fs');
const assert = require('assert');
const read = (p) => fs.readFileSync(p, 'utf8');

/* Guides: comparison tables + non-certification */
const fat = read('guides/factory-acceptance-tests/index.html');
assert.ok(fat.includes('<table>') && fat.includes('Routine, type and special tests at a glance'), 'FAT comparison table');
for (const cls of ['Routine', 'Type', 'Special']) assert.ok(fat.includes('scope="row">' + cls), 'FAT table row ' + cls);
assert.ok(fat.includes('IEC 60076-1') && fat.includes('IEEE C57.12.90') && fat.includes('Not a certification'), 'FAT standards + non-certification');

const cooling = read('guides/cooling-and-temperature-rise/index.html');
assert.ok(cooling.includes('<table>') && cooling.includes('IEC and IEEE temperature-rise considerations'), 'cooling comparison table');
assert.ok(cooling.includes('IEC 60076-2') && cooling.includes('IEEE C57.12.00') && cooling.includes('Do not take the winding rise from one document'), 'cooling IEC vs IEEE, no mixing');
assert.ok(cooling.includes('Not a certification'), 'cooling non-certification');

/* Guides index: lifecycle order Spec -> Ratings -> Tests -> Diagnostics */
const guides = read('guides/index.html');
const stages = ['Spec &amp; Inquiry', 'Ratings &amp; Nameplate', 'Factory &amp; Site Tests', 'Diagnostics &amp; Loading'];
let pos = -1;
for (const stage of stages) {
  const at = guides.indexOf(stage);
  assert.ok(at > pos, 'lifecycle stage in order: ' + stage);
  pos = at;
}
for (const href of ['/guides/transformer-inquiry/', '/guides/reading-a-transformer-nameplate/', '/guides/factory-acceptance-tests/', '/guides/dissolved-gas-analysis/', '/guides/loading-above-nameplate/', '/explorer.html', '/calculator.html', '/book/', '/pricing.html']) {
  assert.ok(guides.includes('href="' + href + '"'), 'lifecycle link ' + href);
}
assert.ok(guides.includes('Learning $199') && guides.includes('Engineering Pro $599'), 'lifecycle paid tie-ins match live prices');

/* Tenders: scope-grade select, deadline sort, exact data-deadline only */
const tenders = read('tenders.html');
const builder = read('build-tenders.js');
for (const html of [tenders, builder]) {
  assert.ok(html.includes('id="scopeGradeFilter"'), 'scope grade select');
  assert.ok(html.includes('value="inferred"') && html.includes('value="unknown"'), 'inferred/unknown options');
  assert.ok(html.includes('id="deadlineSort"') && html.includes('deadline-asc'), 'deadline sort control');
  assert.ok(html.includes('data-deadline'), 'machine-readable deadline');
}
assert.ok(tenders.includes('id="scopeFilter"') && tenders.includes('>Confirmed transformer scope</button>'), 'confirmed button retained');
assert.ok(tenders.includes('scope=(confirmed|inferred|unknown)'), 'scope URL param accepts all grades');
const rows = [...tenders.matchAll(/data-scope="(CONFIRMED|INFERRED|UNKNOWN)"[^>]*data-deadline="([^"]*)"/g)];
assert.ok(rows.length >= 250, 'tender rows carry scope + deadline attrs: ' + rows.length);
for (const grade of ['CONFIRMED', 'INFERRED', 'UNKNOWN']) {
  assert.ok(rows.some((m) => m[1] === grade), 'rows exist for scope ' + grade);
}
for (const m of rows) {
  assert.ok(m[2] === '' || /^\d{4}-\d{2}-\d{2}/.test(m[2]), 'data-deadline is exact ISO or blank, never year-only: ' + m[2]);
}
assert.ok(rows.some((m) => m[2] === ''), 'unstated deadlines stay blank (sort last)');
assert.ok(tenders.includes('records with no exact deadline stay last'), 'deadline sort honesty note');

/* Saved searches keep scope grade + sort */
const saved = require('../lib/tender-saved-searches.js');
const api = saved.TP_TENDER_SEARCHES || saved;
if (api && api.normalize) {
  const n = api.normalize({ scope: 'inferred', sort: 'deadline-asc' });
  assert.strictEqual(n.scope, 'inferred');
  assert.strictEqual(n.sort, 'deadline-asc');
  assert.strictEqual(api.normalize({ scope: 'bogus', sort: 'bogus' }).scope, '');
}

/* Directory: transformerboard hub passes the >=5 sourced-record gate */
const dir = JSON.parse(read('data/directory-index.json'));
const board = dir.companies.filter((c) => (c.capability_labels || []).some((l) => String(l || '').toLowerCase() === 'pressboard / insulation materials'));
assert.ok(board.length >= 5, 'transformerboard sourced records >=5: ' + board.length);
const hub = read('manufacturers/capability/transformerboard-suppliers/index.html');
assert.ok(hub.includes('Transformerboard Suppliers (' + board.length + ' tracked)'), 'hub count matches sourced records');
assert.ok(hub.includes('Pressboard / insulation materials'), 'hub states its sourced label');
assert.ok(hub.includes('not certification'), 'hub non-certification');
assert.ok(read('manufacturers.html').includes('/manufacturers/capability/transformerboard-suppliers/'), 'manufacturers capability chip links hub');
assert.ok(read('build-programmatic-seo.js').includes("slug:'transformerboard-suppliers'"), 'hub generated by builder, not hand-only');

console.log('audit-pillars PASS (guides tables/lifecycle, tender scope+deadline sort, transformerboard hub ' + board.length + ')');
