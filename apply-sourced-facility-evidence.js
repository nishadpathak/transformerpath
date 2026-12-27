#!/usr/bin/env node
/* apply-sourced-facility-evidence.js
 * Stamp facilities that were fetched from an official or company page.
 * Does not create facility ids. Run after build-canonical-entities.js.
 */
'use strict';
const fs = require('fs');

const { dedupePublicPlants } = require('./lib/public-plant-count');
const { sourcingOnHold } = require('./lib/sourcing-holds');
const { companyScore } = require('./lib/completeness-score');
const evidence = JSON.parse(fs.readFileSync('data/sourced-facility-evidence.json', 'utf8'));
const doc = JSON.parse(fs.readFileSync('data/facilities.json', 'utf8'));
const companiesDoc = JSON.parse(fs.readFileSync('data/companies.json', 'utf8'));
const companies = companiesDoc.companies || [];
const companyById = {};
companies.forEach(function (company) {
  companyById[company.id] = {
    name: company.name,
    website: company.website,
    country: company.headquarters && company.headquarters.country
  };
});
const byId = {};
(doc.facilities || []).forEach(function (f) { if (f && f.id) byId[f.id] = f; });

function heldCompanySlug(companyId) {
  return String(companyId || '').replace(/^cmp:/, '');
}

/* A delisted census company can still have one held historical plant.
 * The census builder does not emit that plant. Keep the evidence record
 * so the plant stays excluded from the public count instead of disappearing. */
function nameFromSlug(slug) {
  return String(slug || '').split('-').filter(Boolean).map(function (part) {
    if (part.length <= 3) return part.toUpperCase();
    return part.charAt(0).toUpperCase() + part.slice(1);
  }).join(' ');
}

let applied = 0;
const missing = [];
(evidence.plants || []).forEach(function (p) {
  let row = byId[p.facility_id];
  if (!row && sourcingOnHold(heldCompanySlug(p.company_id))) {
    const slug = heldCompanySlug(p.company_id);
    const known = companyById[p.company_id];
    const name = (known && known.name) || nameFromSlug(slug);
    row = {
      id: p.facility_id,
      company_id: p.company_id,
      company_name: name,
      facility_name: name,
      city: p.city || '',
      country: p.country || '',
      region: '',
      status: 'UNCLEAR',
      claim_type: '',
      produces: '',
      public_count: false,
      capabilities: {
        transformer_types: [],
        max_voltage_kv: null,
        max_mva: null,
        annual_mva_capacity: null,
        annual_capacity_note: 'Not publicly disclosed',
        certifications: [],
        test_capabilities: [],
        produces: ''
      },
      source: '',
      source_tier: 'Tier C',
      source_url: '',
      last_checked: p.source_checked_at || '',
      confidence: 'LIMITED'
    };
    doc.facilities.push(row);
    byId[row.id] = row;
  }
  if (row && sourcingOnHold(heldCompanySlug(p.company_id)) && !companyById[p.company_id]) {
    const slug = heldCompanySlug(p.company_id);
    const name = row.company_name || nameFromSlug(slug);
    companies.push({
      id: p.company_id,
      name: name,
      slug: slug,
      roles: ['Manufacturer'],
      headquarters: { country: p.country || row.country || '', city: p.city || row.city || '', address: '' },
      website: p.source_url || '',
      facility_ids: [p.facility_id],
      factory_count: 1,
      capabilities: [],
      commercial_status: 'LISTED',
      completeness_score: 0,
      provenance: { type: 'PUBLIC_SOURCE', last_verified: p.source_checked_at || '' },
      sources: { website: p.source_url || null, capability_source: '', capability_note: '' }
    });
    companies[companies.length - 1].completeness_score = companyScore(companies[companies.length - 1]);
    companyById[p.company_id] = { name: name, website: p.source_url || '', country: p.country || row.country || '' };
    companiesDoc.count = companies.length;
  }
  if (!row) { missing.push(p.facility_id); return; }
  row.status = 'SOURCED';
  row.public_count = true;
  row.claim_type = row.claim_type || 'INDEPENDENTLY_SOURCED';
  row.site = p.site;
  row.city = p.city;
  row.country = p.country;
  row.source = 'Official company page fetched ' + p.source_checked_at;
  row.source_type = p.source_type;
  row.source_url = p.source_url;
  row.source_checked_at = p.source_checked_at;
  row.evidence_quote = p.evidence_quote;
  row.last_checked = p.source_checked_at;
  row.confidence = 'LIMITED';
  applied++;
});

if (missing.length) {
  console.error('sourced evidence ids missing from facilities.json: ' + missing.join(', '));
  process.exit(1);
}

const plantCopies = dedupePublicPlants(doc.facilities || [], companyById);
doc.public_count = (doc.facilities || []).filter(function (f) { return f && f.public_count; }).length;
fs.writeFileSync('data/facilities.json', JSON.stringify(doc, null, 2) + '\n');
fs.writeFileSync('data/companies.json', JSON.stringify(companiesDoc, null, 2) + '\n');
console.log('apply-sourced-facility-evidence: ' + applied + ' plants, public_count=' + doc.public_count + (plantCopies ? ', sister copies uncounted ' + plantCopies : ''));
