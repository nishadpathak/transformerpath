'use strict';
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const {
  WATCH_PRIORITY, plantDemonstrates, combinationTier, qualificationLabel,
  europeanShortlist, productFirstCompare, savedSearch, bidWorkflow,
  noticeChain, exhibitorHub
} = require('../lib/closest-competition');

let n = 0;
const ok = (cond, msg) => { assert(cond, msg); n++; };

// Watch priority: Magazine+Academy is one competitor; benchmarks labelled.
ok(WATCH_PRIORITY[0].name === 'TransformerVendors', 'TransformerVendors first');
ok(WATCH_PRIORITY[1].name.includes('Magazine + Academy'), 'Magazine/Academy one entry');
ok(WATCH_PRIORITY[2].name === 'Mercell', 'Mercell third');
ok(WATCH_PRIORITY.filter(w => w.tier === 'watch-first').length === 3, 'three watch-first');
ok(WATCH_PRIORITY.some(w => w.name.startsWith('TED') && w.tier === 'benchmark'), 'TED benchmark not rival');
ok(WATCH_PRIORITY.filter(w => /OMICRON|Megger|Weidmann/.test(w.name))
  .every(w => /No vendor endorsement|not a model to endorse/.test(w.lesson)), 'no vendor endorsement');

const want = { mva: 100, kv: 132 };
// Separate group maxima never become a plant combination.
const groupOnly = {
  slug: 'group-co', name: 'Group Co', country: 'Germany',
  mva: { max: 500, source_url: 'https://example.com/a', verified: '2026-12-01' },
  max_voltage_kv: { value: 400, source_url: 'https://example.com/b', verified: '2026-12-01' },
  plants: [{ label: 'Plant A', city: 'Berlin', country: 'Germany', source_url: 'https://example.com/p', verified: '2026-12-01' }]
};
ok(combinationTier(groupOnly, want).tier === 'within_maxima_combination_unproven', 'group maxima unproven');
// Sourced plant figures covering both = demonstrated.
const plantCo = {
  slug: 'plant-co', name: 'Plant Co', country: 'France',
  mva: { max: 200, source_url: 'https://example.com/a', verified: '2026-12-01' },
  max_voltage_kv: { value: 220, source_url: 'https://example.com/a', verified: '2026-12-01' },
  plants: [{ label: 'Lyon plant', city: 'Lyon', country: 'France', status: 'operating',
    mva_max: 160, kv_max: 220, source_url: 'https://example.com/lyon', verified: '2026-12-01' }]
};
ok(plantDemonstrates(plantCo.plants[0], want), 'plant demonstrates');
ok(combinationTier(plantCo, want).tier === 'demonstrated_at_plant', 'demonstrated tier');
// Planned plant does not demonstrate; unsourced plant does not either.
ok(!plantDemonstrates({ ...plantCo.plants[0], status: 'planned' }, want), 'planned not demonstrated');
ok(!plantDemonstrates({ ...plantCo.plants[0], source_url: null }, want), 'unsourced not demonstrated');
ok(combinationTier({ slug: 'x', mva: { max: 50, source_url: 'u' } }, want).tier === 'exceeds_stated_maxima', 'exceeds');
ok(combinationTier(null, want).tier === 'insufficient_evidence', 'insufficient');

// Qualification: listing vs capability vs sourced utility approval.
ok(qualificationLabel({ slug: 'a' }, null, []).state === 'listing_only', 'listing only');
ok(qualificationLabel({ slug: 'group-co' }, groupOnly, []).state === 'capability_evidence', 'capability');
ok(qualificationLabel({ slug: 'group-co' }, groupOnly,
  [{ slug: 'group-co', utility: 'Example Grid', source_url: 'https://example.com/avl', verified: '2026-12-01' }])
  .state === 'utility_approval_sourced', 'sourced approval');
ok(qualificationLabel({ slug: 'group-co' }, groupOnly,
  [{ slug: 'group-co', utility: 'Example Grid' }]).state === 'capability_evidence',
  'unsourced approval never claimed');

// European shortlist: EU filter, tier order, alphabetical, payment-blind, RFQ carries spec.
const companies = [
  { slug: 'plant-co', name: 'Plant Co', headquarters: { country: 'France' }, commercial_status: 'LISTED' },
  { slug: 'group-co', name: 'Group Co', headquarters: { country: 'Germany' }, commercial_status: 'FEATURED' },
  { slug: 'us-co', name: 'US Co', headquarters: { country: 'United States' } }
];
const shortlist = europeanShortlist(companies, [plantCo, groupOnly], want, []);
ok(shortlist.counts.european_companies === 2, 'EU only');
ok(shortlist.rows[0].slug === 'plant-co', 'demonstrated first despite other being FEATURED');
ok(shortlist.rfq_href.includes('mva=100') && shortlist.rfq_href.includes('kv=132')
  && shortlist.rfq_href.includes('company=plant-co'), 'spec+evidence into RFQ');

// Product-first compare entry.
const products = productFirstCompare(
  [{ slug: 'b-co', name: 'B Co', capabilities: ['Power transformers'] },
   { slug: 'a-co', name: 'A Co', capabilities: ['Bushings'] }], [], want);
ok(products.find(p => p.product === 'power-transformers').count === 1, 'product match');
ok(products.find(p => p.product === 'bushings').compare_href.includes('product=bushings'), 'product-first href');

// Saved search + bid workflow.
const search = savedSearch({ regions: ['Europe', 'Europe'], keywords: ['transformer'], min_kv: 132 });
ok(search.criteria.regions.length === 1 && search.href.includes('min_kv=132'), 'saved search deduped');
const wf = bidWorkflow({ procurement_id: 'P1', deadline: '2026-12-20' }, 'assessing', '2026-12-11');
ok(wf.stages.find(s => s.stage === 'assessing').state === 'current', 'workflow stage');
ok(!wf.deadline_unknown && !wf.deadline_passed, 'deadline labelled');
ok(bidWorkflow({}, 'watching', '2026-12-11').deadline_unknown, 'deadline unknown explicit');
assert.throws(() => bidWorkflow({}, 'bogus'), /unknown bid stage/); n++;

// TED-style chain: notice + amendment + deadline + award tied together.
const chains = noticeChain([
  { procurement_id: 'TED-1', title: 'Notice', published: '2026-11-01', deadline: '2026-12-20',
    official_procurement_url: 'https://ted.europa.eu/example',
    status_events: [{ type: 'corrigendum', date: '2026-11-15', label: 'Deadline extended' }] },
  { procurement_id: 'TED-1', title: 'Award notice', published: '2027-01-10',
    awardee: 'Example Co', award_basis: 'lowest price' }
]);
ok(chains.length === 1 && chains[0].has_amendment && chains[0].has_award, 'chain tied');
ok(chains[0].events.map(e => e.type).join(',') === 'notice,amendment,deadline,notice,award', 'chain order');

// Exhibitor hub: sourced links only, honest empty.
const hub = exhibitorHub(
  { name: 'CWIEME Berlin 2027', start: '2027-04-27', key_exhibitors: [
    { name: 'Plant Co', entity_slug: 'plant-co', source_url: 'https://example.com/ex' },
    { name: 'Unknown Co', entity_slug: null, source_url: 'https://example.com/ex' }] },
  companies, '2026-12-11');
ok(hub.linked.length === 1 && hub.unlinked.length === 1 && hub.upcoming, 'exhibitor hub linking');
const emptyHub = exhibitorHub({ name: 'Enlit Europe 2027', start: '2027-11-16' }, companies, '2026-12-11');
ok(!emptyHub.exhibitor_list_sourced
  && /none claimed/.test(emptyHub.pre_show_checklist.join(' ')), 'honest empty exhibitor list');

// Real data: builder summary + page exist after build; counts reconcile.
const summaryPath = path.join(__dirname, '..', 'data', 'closest-competition.json');
if (fs.existsSync(summaryPath)) {
  const s = JSON.parse(fs.readFileSync(summaryPath, 'utf8'));
  const c = s.european_shortlist_counts;
  ok(c.demonstrated_at_plant + c.within_maxima_combination_unproven
    + c.insufficient_evidence + c.exceeds_stated_maxima === c.european_companies,
    'real shortlist counts reconcile');
  const page = fs.readFileSync(path.join(__dirname, '..', 'europe-shortlist.html'), 'utf8');
  ok(page.includes('Demonstrated at plant') && page.includes('not utility approval')
    && page.includes('payment never'), 'page honesty copy');
  ok(!new RegExp('Nis'+'had').test(page), 'no personal name on page');
}

console.log('closest-competition.test.js OK (' + n + ' checks)');
