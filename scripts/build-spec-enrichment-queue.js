#!/usr/bin/env node
/* Regenerate data/spec-enrichment-queue.json from sourced spec records.
 * The queue proposes no values: unknown stays unknown until a manufacturer
 * page/catalogue is read and quoted. Run: node scripts/build-spec-enrichment-queue.js */
'use strict';
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
const { coverage, queue, validateEnrichment, SPEC_PAGE_MIN } = require('../lib/spec-enrichment');
const specs = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/manufacturer-specs.json'), 'utf8'));
const extra = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/sourced-spec-fields.json'), 'utf8'));
const errors = validateEnrichment(specs, '2026-12-11');
if (errors.length) { console.error(errors.join('\n')); process.exit(1); }
const cov = coverage(specs.companies, extra.companies);
const out = {
  _comment: 'Tier-1 country x spec gate (both sourced MVA and kV maxima, >= ' + SPEC_PAGE_MIN + ' per country) and enrichment queue. Gate is never lowered; missing values stay unknown until quoted from a manufacturer page/catalogue with scope (plant vs group/product line) and MVA basis.',
  as_of: specs.checked,
  gate: SPEC_PAGE_MIN,
  coverage: cov.map(c => ({ country: c.label, tracked_in_specs: c.tracked, with_both_maxima: c.withBoth, with_either: c.withEither, qualifies: c.qualifies, both_slugs: c.bothSlugs })),
  queue: queue(specs.companies, extra.companies),
};
fs.writeFileSync(path.join(ROOT, 'data/spec-enrichment-queue.json'), JSON.stringify(out, null, 2) + '\n');
console.log('SPEC QUEUE OK qualifying=' + cov.filter(c => c.qualifies).map(c => c.label + ':' + c.withBoth).join(',') + ' queued=' + out.queue.length);
