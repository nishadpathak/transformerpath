'use strict';
/* Generates data/directory-depth-report.json from canonical data.
 * Sourced only; payment never an input. Run: node build-directory-depth.js */
const fs = require('fs'), path = require('path');
const D = require('./lib/directory-depth');
const read = f => JSON.parse(fs.readFileSync(path.join(__dirname, 'data', f), 'utf8'));
const companies = read('companies.json').companies;
const specs = read('manufacturer-specs.json').companies || [];
const specBySlug = Object.fromEntries(specs.map(s => [s.slug, s]));
const report = {
  generated_at: new Date().toISOString(),
  note: 'Directory depth/evidence coverage. Completeness is not quality or ranking; payment never an input. Unknowns explicit.',
  coverage: D.coverageReport(companies, specBySlug),
  taxonomy: D.taxonomy(companies),
  parent_graph: D.parentGraph(read('company-parents.json'), companies),
  avl_index: D.avlIndex(read('approved-vendors.json')),
  duplicate_review: D.duplicateReview(companies),
};
fs.writeFileSync(path.join(__dirname, 'data', 'directory-depth-report.json'),
  JSON.stringify(report, null, 2) + '\n');
console.log('directory-depth-report:', JSON.stringify(report.coverage));
console.log('taxonomy raw', report.taxonomy.raw_vocabulary, '-> canonical', report.taxonomy.canonical.length,
  '| dup exact', report.duplicate_review.exact_name_groups.length,
  'shared-domain', report.duplicate_review.shared_domain_groups.length,
  '| AVL', report.avl_index.total, '| parent links', report.parent_graph.sourced_links,
  'issues', report.parent_graph.issues.length);
