'use strict';
/* build-best-directories.js — regenerate data/best-directories-report.json:
 * spec density + enrichment queue, parametric facet counts, entity-type
 * counts, AVL framing summary. Real data only; unknowns stay unknown. */
const fs = require('fs');
const path = require('path');
const bd = require('./lib/best-directories');
const root = __dirname;
const read = p => JSON.parse(fs.readFileSync(path.join(root, p), 'utf8'));

const specs = read('data/manufacturer-specs.json');
const companies = read('data/companies.json').companies;
const avl = read('data/approved-vendors.json');
const specBySlug = Object.fromEntries(specs.companies.map(c => [c.slug, c]));
const asOf = '2026-12-11';

const index = bd.parametricIndex(companies, specBySlug);
const entityTypes = {};
for (const c of companies) {
  const t = bd.factoryVsTrader(c).type;
  entityTypes[t] = (entityTypes[t] || 0) + 1;
}
const report = {
  as_of: asOf,
  spec_density: bd.specDensityReport(specs, asOf),
  parametric_facets: bd.facetCounts(index),
  entity_types: entityTypes,
  avl: {
    total: (avl.companies || []).length,
    framing: (avl.companies || []).map(r => bd.avlFraming(r, asOf)),
    disclaimer: bd.AVL_DISCLAIMER
  },
  spec_slugs_not_in_canonical_companies: specs.companies
    .filter(c => !companies.some(x => x.slug === c.slug)).map(c => c.slug),
  note: 'Vendor-neutral; payment never an input. Spec figures carry source+date on profiles; separate maxima are not same-plant combination evidence. Orphan spec slugs need canonical slug mapping review, not silent merging.'
};
fs.writeFileSync(path.join(root, 'data/best-directories-report.json'),
  JSON.stringify(report, null, 1) + '\n');
console.log('best-directories report: specs both=' + report.spec_density.with_both_maxima +
  '/' + report.spec_density.tracked + ' queue=' + report.spec_density.enrichment_queue.length +
  ' avl=' + report.avl.total);
