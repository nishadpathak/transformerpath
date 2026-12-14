#!/usr/bin/env node
/* Compare / shortlist rating-evidence: source + date beside ratings,
 * factory vs group-max labelling, explicit unknowns, buyer spec carried
 * shortlist -> RFQ, UAE/Saudi shortlists above trade, hub spec column. */
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.join(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');

const evidence = require(path.join(root, 'lib/rating-evidence'));

// Scope labelling: group/annual figures are never single-plant ratings.
assert.match(evidence.scopeLabel('Global network annual capacity'), /Group \/ annual-capacity/);
assert.match(evidence.scopeLabel(''), /Scope not stated/);
assert.match(evidence.scopeLabel('Waco plant records'), /confirm the named plant/);
assert.match(evidence.COMBINATION_NOTE, /100 MVA at 132 kV/);

// Local plant evidence is sourced, dated and plant-scoped.
for (const slug of ['federal-power-transformers-llc', 'saudi-power-transformer-company-sptc']) {
  const e = evidence.LOCAL_PLANT_EVIDENCE[slug];
  assert.ok(e && e.scope === 'plant' && /^https:\/\//.test(e.sourceUrl) && e.checked === '2026-12-10', slug);
  const html = evidence.localEvidenceHtml(slug);
  assert.match(html, /data-rating-evidence="plant"/);
  assert.match(html, new RegExp(e.kv.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
}
assert.equal(evidence.localEvidenceHtml('no-such-maker'), null);
assert.match(evidence.UNKNOWN_LOCAL_HTML, /unknown, not zero/);

// Compare: no invented defaults, unknowns explicit, spec carried to RFQ.
const compare = read('compare.html');
assert.doesNotMatch(compare, /TIER A|Standard IEC \/ IEEE compliance|1 facility \/ headquarters|Confirmed OEM Manufacturer/);
assert.match(compare, /Unknown — not sourced on file/);
assert.match(compare, /Group \/ annual-capacity figure as recorded/);
assert.match(compare, /data-combination-note="1"/);
for (const id of ['specMva', 'specKv', 'specQty', 'specCountry']) assert.match(compare, new RegExp('id="' + id + '"'));
assert.match(compare, /q\.set\('rating', spec\.mva\+' MVA'\)/);
assert.match(compare, /q\.set\('quantity', spec\.qty\)/);
assert.match(compare, /rfqUrl\(\{suppliers: slugs\}\)/);
assert.match(compare, /methodology\.html#rating-evidence/);
// Presets must resolve to real slugs in the compare data set.
const intel = JSON.parse(read('data/manufacturer-intel.json'));
const slugs = new Set(intel.companies.map((c) => c.slug));
for (const m of compare.matchAll(/applyPreset\(\[([^\]]+)\]\)/g)) {
  for (const slug of m[1].matchAll(/'([^']+)'/g)) assert.ok(slugs.has(slug[1]), 'preset slug ' + slug[1]);
}

// RFQ accepts the carried quantity alongside rating/voltage/country.
const rfq = read('rfq.html');
assert.match(rfq, /p\.has\('quantity'\)/);
assert.match(rfq, /p\.has\('rating'\)/);
assert.match(rfq, /p\.has\('suppliers'\)/);

// UAE / Saudi shortlists: above trade, unknowns explicit, sourced plant rows.
for (const [file, country, kv] of [
  ['manufacturers/uae.html', 'uae', '220 kV class'],
  ['manufacturers/saudi-arabia.html', 'saudi-arabia', '245 kV class']
]) {
  const html = read(file);
  const shortlistAt = html.indexOf('data-shortlist-country="' + country + '"');
  assert.ok(shortlistAt > 0, file + ' shortlist present');
  const tradeAt = html.indexOf('HS 8504');
  if (tradeAt > 0) assert.ok(shortlistAt < tradeAt, file + ' shortlist above trade');
  assert.match(html, /Unknown — no sourced plant rating on file/);
  assert.ok(html.includes(kv), file + ' sourced plant rating');
  assert.match(html, /checked 2026-12-10/);
  assert.match(html, /methodology\.html#rating-evidence/);
}
// Builder reproduces the shortlist (deploy build runs build-seo.js).
const buildSeo = read('build-seo.js');
assert.match(buildSeo, /countryShortlistHtml\(c, slug\) \+ localDirectoryToolsHtml/);
assert.match(buildSeo, /ratingEvidence\.localEvidenceHtml\(cslug\) \|\| ratingEvidence\.UNKNOWN_LOCAL_HTML/);

// Manufacturers hub: scannable location + kV/MVA, unknown explicit,
// in both the SSR board and the client re-render.
const hub = read('manufacturers.html');
assert.match(hub, /class="mk-spec-note"/);
assert.ok((hub.match(/data-spec="sourced"/g) || []).length >= 40, 'hub sourced spec rows');
assert.ok((hub.match(/data-spec="unknown"/g) || []).length >= 500, 'hub unknown spec rows');
assert.match(hub, /const MAKER_SPEC = /);
assert.match(hub, /MAKER_SPEC\[slugKey\(m\[0\]\)\]/);
assert.match(read('build_ssr.js'), /const MAKER_SPEC = /);

// Methodology explains the labels.
const methodology = read('methodology.html');
assert.match(methodology, /id="rating-evidence"/);
assert.match(methodology, /Plant-scoped/);
assert.match(methodology, /Group \/ annual-capacity/);
assert.match(methodology, /Combination evidence/);

console.log('compare-shortlist-evidence: all checks passed');
