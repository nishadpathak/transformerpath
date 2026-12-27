/* tests/stream-c.test.js — Stream C gates (FIX-ALL 2026-12-26).
 *
 * Run from the fix-all staging root:
 *   node files/tests/stream-c.test.js
 * It reads the STAGED data copies under files/data/ (not the live repo).
 *
 * Gates:
 *  1. Every staged JSON file parses.
 *  2. companies.json: no single completeness_score value covers >25% of
 *     records (the constant-50 defect was 87.6% on one value).
 *  3. A sample of companies.json records' scores equals an INDEPENDENT
 *     recomputation of the documented formula (re-implemented here from
 *     the spec, not imported from lib/completeness-score.js):
 *       name 8 · roles depth 6 (cap 3) · HQ country 10 · HQ city 10
 *       · HQ address 6 · website 12 · sources.website 6 · facility_ids 4
 *       · factory_count depth 6 (cap 3) · capabilities depth 14 (cap 8)
 *       · sources.capability_source 10 · sources.capability_note 4
 *       · provenance.last_verified 4     (presence = listing-richness filled())
 *  4. directory-index.json: same modal-share gate.
 *  5. No listing description in the four listing files contains a
 *     ": —" / "range: —" placeholder, and none is exactly "—".
 *  6. tenders.json carries the honest coverage statement ($comment +
 *     stats.coverage) and its per-field empty counts match the records.
 */
'use strict';
const fs = require('fs');
const path = require('path');

const DATA = path.join(__dirname, '..', 'data');
let fails = 0;
function assert(cond, msg) {
  if (!cond) { fails++; console.error('  FAIL ' + msg); } else { console.log('  ok — ' + msg); }
}
function load(name) { return JSON.parse(fs.readFileSync(path.join(DATA, name), 'utf8')); }

console.log('STREAM C GATES');

// 1. JSON validity
['companies.json', 'directory-index.json', 'tenders.json',
 'manufacturer-listings.json', 'supplier-listings.json',
 'utility-listings.json', 'epc-contractors.json'].forEach(function (f) {
  try { load(f); console.log('  ok — parses: ' + f); }
  catch (e) { fails++; console.error('  FAIL parse: ' + f + ' — ' + e.message); }
});

// Independent filled() + formula (from the spec above, not the lib).
function filled(v) {
  if (v == null) return false;
  if (typeof v === 'number') return v !== 0;
  if (typeof v === 'string') { const s = v.trim(); return !!s && s !== '—' && s !== '-' && s !== 'n/a' && s !== 'N/A'; }
  if (Array.isArray(v)) return v.length > 0;
  if (typeof v === 'object') return Object.keys(v).length > 0;
  return !!v;
}
function specCompanyScore(c) {
  const h = c.headquarters || {}, s = c.sources || {}, p = c.provenance || {};
  const caps = Array.isArray(c.capabilities) ? c.capabilities.length : 0;
  const roles = Array.isArray(c.roles) ? c.roles.length : 0;
  let pts = 0;
  if (filled(c.name)) pts += 8;
  pts += 6 * Math.min(roles, 3) / 3;
  if (filled(h.country)) pts += 10;
  if (filled(h.city)) pts += 10;
  if (filled(h.address)) pts += 6;
  if (filled(c.website)) pts += 12;
  if (filled(s.website)) pts += 6;
  if (filled(c.facility_ids)) pts += 4;
  pts += 6 * Math.min(Number(c.factory_count) || 0, 3) / 3;
  pts += 14 * Math.min(caps, 8) / 8;
  if (filled(s.capability_source)) pts += 10;
  if (filled(s.capability_note)) pts += 4;
  if (filled(p.last_verified)) pts += 4;
  return Math.round(pts);
}
function modalShare(records) {
  const dist = {};
  records.forEach(function (r) { dist[r.completeness_score] = (dist[r.completeness_score] || 0) + 1; });
  const top = Object.entries(dist).sort(function (a, b) { return b[1] - a[1]; })[0];
  return { value: top[0], share: top[1] / records.length, distinct: Object.keys(dist).length };
}

// 2 + 3. companies.json
const companies = load('companies.json').companies;
const mc = modalShare(companies);
assert(mc.share <= 0.25, 'companies.json modal score share ' + (mc.share * 100).toFixed(1) + '% <= 25% (' + mc.distinct + ' distinct values; was 87.6% on 50)');
let sampled = 0, mismatches = 0;
companies.forEach(function (c, i) {
  if (i % 37 === 0 || i < 50) { sampled++; if (specCompanyScore(c) !== c.completeness_score) mismatches++; }
});
assert(mismatches === 0, 'companies.json sample recomputation: ' + sampled + ' records sampled, ' + mismatches + ' mismatches');

// 4. directory-index.json
const di = load('directory-index.json').companies;
const md = modalShare(di);
assert(md.share <= 0.25, 'directory-index.json modal score share ' + (md.share * 100).toFixed(1) + '% <= 25% (' + md.distinct + ' distinct values)');

// 5. Listing descriptions
['manufacturer-listings.json', 'supplier-listings.json', 'utility-listings.json', 'epc-contractors.json'].forEach(function (f) {
  const rows = load(f).companies;
  const bad = rows.filter(function (r) {
    const d = r.description || '';
    return /:\s*—/.test(d) || /range:\s*—/i.test(d) || d.trim() === '—';
  });
  assert(bad.length === 0, f + ': 0 placeholder descriptions (' + bad.length + ' bad of ' + rows.length + ')');
});

// 6. Tenders coverage honesty
const tendersDoc = load('tenders.json');
assert(/Coverage:/.test(tendersDoc.$comment || ''), 'tenders.json $comment carries the coverage statement');
assert(tendersDoc.stats && tendersDoc.stats.coverage && tendersDoc.stats.coverage.empty_records_of_total,
  'tenders.json stats.coverage present');
if (tendersDoc.stats && tendersDoc.stats.coverage) {
  const cov = tendersDoc.stats.coverage.empty_records_of_total;
  const T = tendersDoc.tenders;
  ['rating', 'standard', 'qualification_requirement'].forEach(function (f) {
    const actual = T.filter(function (t) { return !filled(t[f]); }).length;
    assert(cov[f] === actual, 'tenders coverage count for ' + f + ' matches records (' + actual + ')');
  });
}

console.log(fails ? '\n' + fails + ' GATE FAILURE(S)' : '\nSTREAM C GATES PASS');
process.exitCode = fails ? 1 : 0;
