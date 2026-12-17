#!/usr/bin/env node
/* Ingestion → dedupe → classification → QA workflow for the tender register.
 *
 * Run:  node scripts/tender-ingest-qa.js            # report only
 *       node scripts/tender-ingest-qa.js --write    # also write data/tender-tracker-qa.json
 *
 * Exit code 1 only on blocking QA errors (missing id/title/source), so the
 * twice-daily Intel batch can gate on provenance without failing on warnings
 * or human-review items. Nothing is auto-corrected: scope mismatches and
 * dedupe conflicts queue for a person, stored values are kept.
 */
'use strict';
const fs = require('fs');
const T = require('../lib/tender-tracker');

const tenders = JSON.parse(fs.readFileSync('data/tenders.json', 'utf8'));
const awards = JSON.parse(fs.readFileSync('data/awards.json', 'utf8'));
const p = T.pipeline(tenders, awards);

console.log('Tender ingestion QA — register as of ' + p.as_of);
console.log('  ingested:        ' + p.stages.ingested + ' (tenders + awards)');
console.log('  after dedupe:    ' + p.stages.after_dedupe + ' (' + p.stages.duplicates_merged + ' duplicates merged)');
console.log('  publishable:     ' + p.stages.publishable);
console.log('  QA queue:        ' + p.qa.queue.length + ' (' + p.qa.summary.errors + ' blocking, ' +
  p.qa.summary.review + ' human-review, ' + p.qa.summary.warnings + ' warnings)');
const byRule = {};
p.qa.queue.forEach(q => { byRule[q.rule] = (byRule[q.rule] || 0) + 1; });
Object.keys(byRule).sort().forEach(r => console.log('    ' + r + ': ' + byRule[r]));
p.qa.queue.filter(q => q.severity === 'error').forEach(q =>
  console.log('  BLOCKED ' + q.record_id + ' — ' + q.detail));

if (process.argv.includes('--write')) {
  fs.writeFileSync('data/tender-tracker-qa.json', JSON.stringify({
    as_of: p.as_of, stages: p.stages, summary: p.qa.summary,
    duplicate_groups: p.duplicate_groups, queue: p.qa.queue
  }, null, 2) + '\n');
  console.log('Wrote data/tender-tracker-qa.json');
}
process.exit(p.qa.summary.errors ? 1 : 0);
