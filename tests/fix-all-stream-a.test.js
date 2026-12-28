/* FIX-ALL Stream A regression gates (2026-12-26).
 * (a) The logo-mark <img> in the shared partials carries a real alt.
 * (b) claim.html (the funnel front door) is not noindexed.
 * (c) Title templates cap at 60 chars: lib/seo-title-meta constants and its
 *     exported copy functions, the claim-head budget in lib/seo-catalog,
 *     and the builder-native templates no longer ship the old raw
 *     over-length concatenations.
 * (d) Freshness stamps: the fixed builders contain no hardcoded date in a
 *     stamp fallback (no `|| 'YYYY-MM-DD'`, no `|| '2026'` Reviewed stamp,
 *     no status-minted or build-clock verification date).
 */
const fs = require('fs');
const path = require('path');
const assert = require('assert');
const read = (f) => fs.readFileSync(f, 'utf8');

/* (a) partials: no logo img with alt="" */
for (const f of ['_partials/header.html', '_partials/header-standalone.html', '_partials/footer.html']) {
  const s = read(f);
  assert(!/logo-mark[^>]*alt=""/.test(s), f + ': logo-mark img still ships alt=""');
  assert(/logo-mark[^>]*alt="TransformerPath"/.test(s), f + ': logo-mark img must carry alt="TransformerPath"');
}

/* (b) claim.html carries no noindex */
const claim = read('claim.html');
assert(!/noindex/i.test(claim), 'claim.html still contains noindex');
assert(claim.includes('<meta name="robots" content="index,follow">'), 'claim.html must be index,follow');

/* (c) title budgets */
const tm = require(path.join(__dirname, '..', 'lib', 'seo-title-meta.js'));
assert.strictEqual(tm.TITLE_HARD_MAX, 60, 'seo-title-meta TITLE_HARD_MAX must be 60');
assert.strictEqual(tm.TITLE_TARGET_MAX, 60, 'seo-title-meta TITLE_TARGET_MAX must be 60');
const LONG_NAME = 'Shihlin Electric & Engineering Corporation International Holdings';
const LONG_COUNTRY = 'United Kingdom of Great Britain';
for (const [label, title] of [
  ['companyCopy', tm.companyCopy(LONG_NAME, LONG_COUNTRY, '', '').title],
  ['companyCopy short', tm.companyCopy('ABB Thailand', 'Thailand', '', '').title],
  ['tenderCopy', tm.tenderCopy({ country: 'North Macedonia', title: 'Supply of 400 kV power transformers for the national transmission grid modernisation programme phase two', status: 'OPEN', voltage: '400 kV' }).title],
  ['tenderHubCopy', tm.tenderHubCopy('North Macedonia', 12).title],
  ['marketCopy', tm.marketCopy('South Korea').title],
  ['listingCopy', tm.listingCopy(LONG_NAME, 'Utility', LONG_COUNTRY, '').title],
  ['guideCopy', tm.guideCopy('What Tests Does a Transformer Standard Require?', 'IEC 60076-1').title],
  ['capabilityCopy', tm.capabilityCopy('Power Transformer Manufacturers', 1140).title],
  ['intelCopy', tm.intelCopy('Ignitis group procurement centre adjusts the application deadline for two transformer tenders in the Baltic region').title]
]) {
  assert(title.length <= 60, label + ' title is ' + title.length + ' chars (>60): ' + title);
  assert(title.length > 0, label + ' title must not be empty');
}
/* Titles are budgeted by escaped length: esc() turns & into &amp;, which is
 * what the census counts in the file. An &-name must still land <=60. */
const escLen = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').length;
assert(escLen(tm.companyCopy('Rauscher & Stoecklin', 'Switzerland').title) <= 60,
  'companyCopy &-name title exceeds 60 escaped chars: ' + tm.companyCopy('Rauscher & Stoecklin', 'Switzerland').title);
assert(escLen(tm.companyCopy('Tropical Cable & Conductor', 'Ghana').title) <= 60,
  'companyCopy &-name (2) title exceeds 60 escaped chars');
assert(read('build-seo-pass.js').includes("assignUnique(otherPages, 'title', 12, 60)"),
  'build-seo-pass title uniqueness window must cap at 60, not 65');

const catalog = read('lib/seo-catalog.js');
assert(catalog.includes('const CLAIM_HEAD_MAX = 60 - CLAIM_BRAND.length;'), 'seo-catalog claim head budget must be 60-based');
assert(!catalog.includes("title = s.name + ' | ' + (place || 'accessory') + ' supplier';"), 'seo-catalog still has the uncapped accessory title template');
assert(catalog.includes('function accessoryTitle('), 'seo-catalog must route accessory titles through accessoryTitle()');
for (const [f, oldStr, helper] of [
  ['build-company-pages.js', "' — Transformer Manufacturer Profile | TransformerPath'", 'function profileTitle('],
  ['build-projects.js', "'<title>' + esc(p.project) + ' — Transformer Project | TransformerPath</title>'", 'function fitProjectTitle('],
  ['build-tenders.js', "'<title>' + esc(t.title) + ' — Transformer Tender | TransformerPath</title>'", 'function fitTenderTitle('],
  ['build-accessories.js', "'<title>' + esc(s.name) + ' — Transformer Accessories Supplier | TransformerPath</title>'", 'function fitAccessoryTitle('],
  ['build-knowledge.js', "'<title>' + esc(a.title) + ' | TransformerPath</title>'", 'function fitKnowledgeTitle(']
]) {
  const s = read(f);
  assert(!s.includes(oldStr), f + ' still contains the old over-length title template: ' + oldStr);
  assert(s.includes(helper), f + ' must define/use ' + helper);
}

/* (d) no hardcoded date in a stamp fallback, in the fixed sources */
const stampFiles = [
  'build-company-pages.js', 'build-directory-index.js', 'build-canonical-entities.js',
  'build-factories.js', 'build-provenance.js', 'build-manufacturer-intel.js',
  'build-awards.js', 'build-directory-batch.js', 'build-education.js',
  'build-logistics.js', 'build-machinery.js', 'build-utilities.js',
  'build-laboratories.js', 'build-knowledge.js'
];
for (const f of stampFiles) {
  const s = read(f);
  assert(!/\|\|\s*'\d{4}-\d{2}-\d{2}'/.test(s), f + ': hardcoded date fallback (|| \'YYYY-MM-DD\') remains');
  assert(!/\|\|\s*'2026'\)/.test(s), f + ': hardcoded year fallback in a Reviewed stamp remains');
  assert(!/last_verified:\s*'2026-08-28'/.test(s), f + ': hardcoded last_verified stamp remains');
  assert(!/lastVerified:\s*'2026-08-28'/.test(s), f + ': hardcoded lastVerified stamp remains');
}
assert(!read('build-company-pages.js').includes("STATS.updated || '2026-08-26'"), 'company-pages still falls back to a hardcoded review date');
assert(!read('build-awards.js').includes('last_verified: t.last_verified || new Date()'), 'awards still mints last_verified from the build clock');
assert(!read('build-knowledge.js').includes("const today = '27 Aug 2026'"), 'knowledge still hardcodes a Published date');
assert(!/Checked ' \+ esc\(CHECKED\)/.test(read('build-rental-emergency.js')), 'rental-emergency still prints the global CHECKED stamp');

console.log('fix-all-stream-a ok');
