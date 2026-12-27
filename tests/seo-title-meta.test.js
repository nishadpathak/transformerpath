#!/usr/bin/env node
/* SEO title/meta templates: budgets, real counts, no invented fields.
 * Title target 50-60 (60 hard max — census V4 counts >60 as a defect;
 * updated by FIX-ALL Stream A, 2026-12-26), meta target 140-155 (160 hard max).
 * Run: node tests/seo-title-meta.test.js */
'use strict';
const fs = require('fs');
const tm = require('../lib/seo-title-meta');
const catalog = require('../lib/seo-catalog');

let failed = 0;
function check(cond, msg) {
  if (cond) console.log('ok ' + msg);
  else { failed++; console.error('FAIL ' + msg); }
}
function budgets(label, copy) {
  check(copy.title.length <= tm.TITLE_HARD_MAX, label + ' title <=60 (' + copy.title.length + '): ' + copy.title);
  check(copy.description.length >= tm.META_TARGET_MIN && copy.description.length <= tm.META_TARGET_MAX,
    label + ' meta 140-155 (' + copy.description.length + '): ' + copy.description);
}

const stats = JSON.parse(fs.readFileSync('data/site-stats.json', 'utf8'));
/* Tenders are re-derived at build (267 in the source snapshot, 274 live
   2026-12-18), so bind to the register on file, never a typed total. */
const tenderRegister = JSON.parse(fs.readFileSync('data/tenders.json', 'utf8')).tenders;
check(stats.manufacturers === 1140 && stats.tenders === tenderRegister.length && stats.tenders >= 267 && stats.awards === 74,
  'real counts on file: 1140 manufacturers, tenders = register length, 74 awards');

budgets('capability 765kV', tm.capabilityCopy('765 kV Transformer Manufacturers', 11));
check(tm.capabilityCopy('765 kV Transformer Manufacturers', 11).title.indexOf('(11)') !== -1,
  'capability title keeps real tracked count (the word "tracked" no longer fits the 60-char budget; the count itself stays)');
budgets('company example', tm.companyCopy('Example Transformer Works', 'Germany'));
check(tm.companyCopy('Example Transformer Works', 'Germany').title === 'Example Transformer — Maker (Germany) | TransformerPath',
  'company title matches supplied example (name word-cut to fit the 60-char budget; full name stays in the H1)');
budgets('tender Serbia', tm.tenderCopy({
  country: 'Serbia', buyer: 'EPS', status: 'OPEN', transformer_scope: 'CONFIRMED',
  rating: '400 MVA, 225/15 kV GSU', deadline: '2026-12-16',
  title: '400 MVA, 225/15 kV GSU transformer at Nikola Tesla A'
}));
budgets('tender hub Saudi', tm.tenderHubCopy('Saudi Arabia'));
budgets('market Saudi', tm.marketCopy('Saudi Arabia'));
budgets('guide FAT', tm.guideCopy('Factory Acceptance Tests', 'IEC 60076-1', 'IEC 60076-1 and IEEE C57.12.90'));
check(tm.guideCopy('Factory Acceptance Tests', 'IEC 60076-1').title.indexOf('IEC 60076-1') !== -1,
  'guide title keeps standard code');
budgets('company no country', tm.companyCopy('ABB', ''));
check(tm.companyCopy('ABB', '').title.indexOf('(') === -1, 'missing country is omitted, not invented');

/* Draft audit over the templated page types in the repo. */
const cat = catalog.create();
function draftOf(rel) { return catalog.draft(rel, fs.readFileSync(rel, 'utf8'), cat); }
const samples = [
  'manufacturers/capability/765-kv/index.html',
  'manufacturers/capability/dry-type-transformers/index.html',
  'tenders/category/open-transformer-tenders/index.html',
  'tenders/category/contract-awards/index.html',
  'markets/saudi-arabia/index.html',
  'markets/germany/index.html',
  'guides/factory-acceptance-tests/index.html',
  'guides/loading-above-nameplate/index.html',
  'guides/us-eu-grid-equipment/index.html'
];
samples.forEach(function (rel) {
  const d = draftOf(rel);
  budgets(rel, { title: d.draftTitle, description: d.draftDesc });
});

/* Tender detail drafts use the register record, not the long source title. */
const tenderRel = 'tenders/132-13-8kv-substation-at-expo-2030-riyadh/index.html';
const tenderDraft = draftOf(tenderRel);
check(tenderDraft.draftTitle.indexOf('Saudi Arabia:') === 0, 'tender title leads with country: ' + tenderDraft.draftTitle);
check(/scope (status )?inferred/i.test(tenderDraft.draftDesc), 'tender meta keeps scope grade: ' + tenderDraft.draftDesc);
budgets('tender detail', { title: tenderDraft.draftTitle, description: tenderDraft.draftDesc });

if (failed) { console.error(failed + ' failed'); process.exit(1); }
console.log('seo title/meta template checks passed');
