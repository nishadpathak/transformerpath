'use strict';
/* Post-deploy verification checklist, source-level regression.
   Live checks (2026-12-17) found production still on the pre-push build
   (ai-lab/review/parametric 404, old robots/sitemap); this test encodes the
   checklist so the pending stack cannot regress before it deploys, and the
   same assertions are re-run against live URLs after deploy.
   Supplied errors corrected, not copied: EventCompleted is not a
   schema.org EventStatusType value; refund is conditional, not a blanket
   "14-day refund policy"; tenders are 267, not 272. */
const fs = require('fs');
const assert = require('assert');

const read = (f) => fs.readFileSync(f, 'utf8');
const pillars = [
  'index.html', 'pricing.html', 'power3d.html', 'explorer.html',
  'calculator.html', 'components.html', 'manufacturers.html',
  'laboratories.html', 'services.html', 'rental-emergency.html',
  'learn.html', 'tenders.html', 'rfq.html',
  'tools/parametric-3d/index.html', 'tools/rfq-readiness/index.html',
  'ai-lab/index.html', 'review.html', 'automation-swipe-file.html',
  'workspace.html'
];

for (const f of pillars) {
  const s = read(f);
  // JSON-LD parses, no invented ratings
  const blocks = [...s.matchAll(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)];
  assert(blocks.length >= 1, f + ' has JSON-LD');
  for (const b of blocks) {
    const j = JSON.parse(b[1]);
    assert(!JSON.stringify(j).includes('aggregateRating'), f + ' no invented rating');
    assert(!JSON.stringify(j).includes('EventCompleted'), f + ' no invalid EventCompleted');
  }
  // Clean self-referencing canonical, no tracking/filter params
  const c = s.match(/<link rel="canonical" href="([^"]+)"/);
  assert(c, f + ' canonical present');
  assert(c[1].startsWith('https://transformerpath.com/'), f + ' canonical apex https');
  assert(!/[?&](sort|filter|page|q|utm_|ref)=/.test(c[1]), f + ' canonical clean: ' + c[1]);
  // Non-certification trust notice on every pillar hub
  assert(/not a product certification|not.*certification|non-certification/i.test(s),
    f + ' non-certification notice');
  // Supplied-error absence
  assert(!/14-day refund policy/i.test(s), f + ' no blanket refund wording');
  assert(!/\b272 tenders\b/.test(s), f + ' no stale 272 tenders');
}

// To-confirm discipline on engineering surfaces
for (const f of ['power3d.html', 'explorer.html', 'calculator.html',
  'tools/parametric-3d/index.html', 'tools/rfq-readiness/index.html', 'tenders.html']) {
  assert(read(f).includes('To confirm'), f + ' To confirm placeholders');
}
// Tender scope grades explicit
const tenders = read('tenders.html');
assert(/confirmed, inferred or unknown/.test(tenders), 'tenders scope grades in disclaimer');
assert(read('build-tenders.js').includes('confirmed, inferred or unknown'),
  'tenders disclaimer survives regeneration');

// Pricing parity + conditional refund
const pricing = read('pricing.html');
for (const p of ['$199', '$599']) assert(pricing.includes(p), 'pricing shows ' + p);
assert(/request a refund within/.test(pricing) && /not substantially/.test(pricing),
  'pricing conditional refund wording');
assert(read('index.html').includes('OfferCatalog'), 'homepage OfferCatalog');

// Robots + sitemap alignment
const robots = read('robots.txt');
assert((robots.match(/^Sitemap:/gm) || []).length >= 10, 'robots lists section sitemaps');
for (const bot of ['GPTBot', 'ClaudeBot', 'PerplexityBot']) {
  assert(robots.includes(bot), 'robots AI crawler ' + bot);
}
for (const sm of ['sitemap.xml', 'sitemap-core.xml', 'sitemap-markets.xml',
  'sitemap-tenders.xml', 'sitemap-events.xml']) {
  assert(fs.existsSync(sm), sm + ' exists');
}

// Historical materials labelled, not live
const home = read('index.html');
assert(/Historical market reference/.test(home) && /20 Aug 2026/.test(home),
  'homepage historical LME labelling');

console.log('post-deploy-checklist PASS');
