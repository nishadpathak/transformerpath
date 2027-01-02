#!/usr/bin/env node
/* Annual factory capacity (MVA/year) must not occupy unit-MVA fields.
 * Run after build-manufacturer-intel.js and build-directory-index.js.
 */
'use strict';

const fs = require('fs');
const {
  parseMvaNumber,
  looksLikeAnnualCapacity,
  isVerifiedUnitMva,
  directoryUnitMva
} = require('../lib/unit-mva');

let failed = 0;
function check(label, pass, detail) {
  if (pass) console.log('  ✓ ' + label);
  else {
    console.error('  ✗ ' + label + (detail ? ' :: ' + detail : ''));
    failed++;
  }
}

console.log('=== UNIT MVA vs ANNUAL CAPACITY ===');

check('10,000 MVA/year is annual text', looksLikeAnnualCapacity('10,000 MVA/year'));
check('up to 1,500 MVA is not annual text', !looksLikeAnnualCapacity('Unit ratings: up to 1,500 MVA'));
check('2,000 MVA without a unit quote is not a verified unit rating', !isVerifiedUnitMva(2000, 'Dry-type transformer production capacity'));
check('1,500 MVA with a unit quote is a verified unit rating', isVerifiedUnitMva(1500, 'Unit ratings: up to 1,500 MVA'));
check('1,250 MVA unit quote stays a unit rating', isVerifiedUnitMva(1250, 'power transformers up to 1250MVA, 765kV'));

const intel = JSON.parse(fs.readFileSync('data/manufacturer-intel.json', 'utf8')).companies || [];
const dir = JSON.parse(fs.readFileSync('data/directory-index.json', 'utf8')).companies || [];
const tiers = JSON.parse(fs.readFileSync('data/manufacturer-tiers.json', 'utf8'));
const specs = JSON.parse(fs.readFileSync('data/manufacturer-specs.json', 'utf8')).companies || [];
const sourced = JSON.parse(fs.readFileSync('data/sourced-spec-fields.json', 'utf8')).companies || [];

function normName(s) {
  return String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
}
function tierAnnualFor(name) {
  const n = normName(name);
  const hit = (tiers || []).find(function (t) {
    const tn = normName(t && t.name);
    return tn && (n === tn || n.indexOf(tn) >= 0 || tn.indexOf(n) >= 0);
  });
  return hit && typeof hit.mva === 'number' ? hit.mva : null;
}

const annualIntel = [];
intel.forEach(function (c) {
  const n = parseMvaNumber(c.reported_mva);
  if (n == null) return;
  const annualNum = parseMvaNumber(c.reported_annual_mva) || tierAnnualFor(c.name);
  const note = String((c.sources && c.sources.capability_note) || '');
  if (looksLikeAnnualCapacity(c.reported_mva) || (annualNum != null && annualNum === n) || (n >= 2000 && !isVerifiedUnitMva(n, String(c.reported_mva || '') + ' ' + note))) {
    annualIntel.push((c.slug || c.name) + '=' + c.reported_mva);
  }
});
check('intel reported_mva holds no annual factory capacity', annualIntel.length === 0, annualIntel.slice(0, 12).join('; '));

const annualDir = [];
dir.filter(function (c) { return c.kind === 'manufacturer'; }).forEach(function (c) {
  const n = directoryUnitMva(c);
  if (n == null) return;
  const annualNum = parseMvaNumber(c.annual_capacity && (c.annual_capacity.num != null ? c.annual_capacity.num : c.annual_capacity.value || c.annual_capacity)) || tierAnnualFor(c.name);
  const annualText = looksLikeAnnualCapacity(c.mva && c.mva.value);
  if (annualText || (annualNum != null && annualNum === n) || (n >= 2000 && !isVerifiedUnitMva(n, String(c.mva && c.mva.value || '')))) {
    annualDir.push(c.slug + '=' + n);
  }
});
check('directory manufacturer mva holds no annual factory capacity', annualDir.length === 0, annualDir.join('; '));

function intelBySlug(slug) {
  return intel.find(function (c) { return c.slug === slug; }) ||
    intel.find(function (c) { return c.name === 'Hitachi Energy (global HQ)' && slug === 'hitachi-energy'; }) ||
    intel.find(function (c) { return c.name === 'Siemens Energy' && slug === 'siemens-energy'; });
}
function dirBySlug(slug) {
  return dir.find(function (c) { return c.slug === slug; });
}

const hitachiDir = dirBySlug('hitachi-energy');
check('Hitachi directory unit MVA is the sourced 1,500 MVA rating', hitachiDir && directoryUnitMva(hitachiDir) === 1500, hitachiDir && hitachiDir.mva);
const hitachiIntel = intelBySlug('hitachi-energy');
check('Hitachi intel keeps 500,000 MVA/year on the annual field', hitachiIntel && /500,000/.test(String(hitachiIntel.reported_annual_mva || '')), hitachiIntel && hitachiIntel.reported_annual_mva);
check('Hitachi intel unit MVA is 1500', hitachiIntel && parseMvaNumber(hitachiIntel.reported_mva) === 1500, hitachiIntel && hitachiIntel.reported_mva);

const schneiderDir = dirBySlug('schneider-electric');
check('Schneider directory unit MVA is empty when only annual capacity is sourced', schneiderDir && directoryUnitMva(schneiderDir) == null, schneiderDir && schneiderDir.mva);
const schneiderIntel = intel.find(function (c) { return c.slug === 'schneider-electric'; });
check('Schneider intel keeps 250,000 MVA/year on the annual field', schneiderIntel && /250,000/.test(String(schneiderIntel.reported_annual_mva || '')), schneiderIntel && schneiderIntel.reported_annual_mva);

const virginiaIntel = intel.find(function (c) { return c.slug === 'virginia-transformer-corp'; });
check('Virginia intel unit MVA is the sourced 1,400 MVA rating', virginiaIntel && parseMvaNumber(virginiaIntel.reported_mva) === 1400, virginiaIntel && virginiaIntel.reported_mva);
check('Virginia intel annual capacity stays 67,000 MVA/year', virginiaIntel && /67,000/.test(String(virginiaIntel.reported_annual_mva || '')), virginiaIntel && virginiaIntel.reported_annual_mva);

const ireland = intel.find(function (c) { return c.slug === 'cg-power-systems-ireland-formerly-pauwels-ireland'; });
check('CG Power Ireland does not inherit the group annual figure as unit MVA', ireland && !ireland.reported_mva);
check('CG Power Ireland does not inherit the group annual figure', ireland && !ireland.reported_annual_mva);

sourced.forEach(function (row) {
  if (!row || !row.max_mva) return;
  const quote = String(row.max_mva.quote || '') + ' ' + String(row.max_mva.shown || '');
  check(row.slug + ' sourced max_mva is not annual capacity', !looksLikeAnnualCapacity(quote) && isVerifiedUnitMva(row.max_mva.value, quote), quote);
});

specs.forEach(function (row) {
  if (!row || !row.mva) return;
  const quote = String(row.mva.quote || '');
  const n = row.mva.max;
  if (row.mva.basis === 'annual' || looksLikeAnnualCapacity(quote)) {
    check(row.slug + ' manufacturer-specs annual MVA is not labelled unit_rating', row.mva.basis !== 'unit_rating', row.mva.basis);
  } else {
    check(row.slug + ' manufacturer-specs unit MVA quote is a unit rating', isVerifiedUnitMva(n, quote), quote);
  }
});

const hitachiPage = fs.readFileSync('manufacturers/hitachi-energy/index.html', 'utf8');
check('Hitachi profile still labels annual capacity as MVA/year', /500,000 MVA\/year/.test(hitachiPage));
check('Hitachi profile still quotes the 1,500 MVA unit rating', /1,500 MVA/.test(hitachiPage) || /1500 MVA/.test(hitachiPage));

if (failed) {
  console.error('UNIT MVA vs ANNUAL CAPACITY FAILED (' + failed + ')');
  process.exit(1);
}
console.log('UNIT MVA vs ANNUAL CAPACITY PASS');
