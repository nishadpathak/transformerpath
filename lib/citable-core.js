'use strict';
/* Citable-core AEO blocks: one 40-65 word, self-contained answer directly
 * below the H1 of each main hub — scope, key numbers/standards and the
 * boundary (informational reference, not a product certification;
 * unstated = To confirm) in a passage an answer engine can quote without
 * misrepresenting facts. Counts bound to data/site-stats.json (census
 * date shown, never an invented stamp); prices from lib/paid-listings.js.
 * Refund wording is conditional per Terms — not a blanket guarantee.
 * Stamped into dist by build-seo-pass.js (hubs regenerate at build) and
 * into committed source pages by scripts/inject-citable-core.js. */
const fs = require('fs');
const path = require('path');
const { PAYMENT_LINKS } = require('./paid-listings');

const STATS = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', 'site-stats.json'), 'utf8'));
const CENSUS = STATS.updated; // 2026-12-15
const CENSUS_LABEL = (() => {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(CENSUS || ''));
  if (!m) return String(CENSUS || 'date not stated');
  const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  return Number(m[3]) + ' ' + months[Number(m[2]) - 1] + ' ' + m[1];
})();

function price(key) {
  const cents = PAYMENT_LINKS[key] && PAYMENT_LINKS[key].amountCents;
  if (!cents) throw new Error('missing price config: ' + key);
  return '$' + Math.round(cents / 100);
}
const TENDERS_CSV = price('csv_tenders');
const LEARNING = price('learning');
const PRO = price('engineering_pro');
const BOUNDARY = 'informational reference, not a product certification; unstated values stay To confirm';
const REFUND_SHORT = 'refunds are conditional under the Terms, not a blanket guarantee';

function a(href, text) { return '<a href="' + href + '">' + text + '</a>'; }

/* Each block: 40-65 visible words (enforced in tests), descriptive
 * cluster links, boundary sentence. Numbers interpolate from STATS so a
 * census refresh cannot silently stale the copy. */
const BLOCKS = {
  'intel.html': 'TransformerPath Daily Intel tracks sourced transformer orders, tenders, factory moves and grid projects worldwide, grading scope confirmed, inferred or unknown per source. Census ' + CENSUS_LABEL + ': ' + STATS.manufacturers + ' manufacturers across ' + STATS.manufacturingCountries + ' countries and ' + STATS.tenders + ' tenders tracked. Unstated ratings stay To confirm; intel is ' + BOUNDARY + '. See the ' + a('/tenders.html', 'tender board') + ' and ' + a('/markets.html', 'country markets') + '.',
  'tenders.html': 'TransformerPath tracks ' + STATS.tenders + ' transformer tenders (' + STATS.openTenders + ' open) and ' + STATS.awards + ' awards — ' + STATS.awardsConfirmed + ' confirmed, ' + STATS.awardsInferred + ' inferred and ' + STATS.awardsUnknown + ' unknown transformer scope — as of the ' + CENSUS_LABEL + ' census. Substation notices without count or MVA are inferred, never confirmed. Listings are ' + BOUNDARY + '. Export via ' + a('/data.html', 'Tenders CSV (' + TENDERS_CSV + ')') + ' or post on the ' + a('/rfq.html', 'free RFQ Board') + '.',
  'markets.html': 'TransformerPath country market hubs connect grid context, manufacturers, tenders, projects and events for each market, anchored to ' + STATS.gridMarkets + ' mapped grids, ' + STATS.gridOperators + ' operators, ' + STATS.projects + ' projects and ' + STATS.manufacturers + ' manufacturers across ' + STATS.manufacturingCountries + ' manufacturing countries (census ' + CENSUS_LABEL + '). Market pages are ' + BOUNDARY + '. Start with ' + a('/markets/saudi-arabia/', 'Saudi Arabia') + ', ' + a('/markets/colombia/', 'Colombia') + ' or the ' + a('/grids.html', 'world grids map') + '.',
  'events.html': 'TransformerPath tracks ' + STATS.upcomingEvents + ' upcoming transformer and grid events with organiser dates, venues and check dates; concluded editions stay indexed as historical records linked to series and next edition. Unpublished figures stay To confirm. Listings are ' + BOUNDARY + ', and TransformerPath does not sell tickets. Browse ' + a('/markets.html', 'country markets') + ' and ' + a('/intel.html', 'Daily Intel') + '.',
  'pricing.html': 'TransformerPath pricing is one-time checkout: Tenders CSV ' + TENDERS_CSV + ', Learning ' + LEARNING + ' for 12 months access, and Engineering Pro ' + PRO + '; ' + REFUND_SHORT + '. Payment never buys ranking, evidence or endorsement. Offers are ' + BOUNDARY + '. Compare ' + a('/data.html', 'data CSV downloads') + ', ' + a('/learn.html', 'the design course') + ' and ' + a('/for-manufacturers.html', 'manufacturer options') + '.',
  'learn.html': 'TransformerPath Learn teaches power transformer design around IEC 60076 and IEEE C57 practice: a 26-chapter design course, 3D models and a live calculator; Learning is ' + LEARNING + ' for 12 months access and Engineering Pro at ' + PRO + '. Worked values are teaching examples; course material is ' + BOUNDARY + '. Try the ' + a('/calculator.html', 'design calculator') + ' and ' + a('/power3d.html', '3D explorer') + ' first.',
  'rfq.html': 'The TransformerPath RFQ Board publishes reviewed, anonymised inquiry summaries; buyer contact details never go public. Ratings on cards are buyer-stated user-supplied inquiry data, not verified engineering; missing parameters stay To confirm and a reply is not guaranteed. Informational reference, not a product certification; TransformerPath is not a factory or buyer. Check readiness with the ' + a('/tools/rfq-readiness/', 'RFQ Readiness Checker') + ' and ' + a('/guides/transformer-inquiry/', 'inquiry guide') + '.',
  'grids.html': 'TransformerPath maps ' + STATS.gridMarkets + ' national grids and ' + STATS.gridOperators + ' operators with voltages, frequencies and official links, connecting each grid to its market, manufacturers, tenders and projects (census ' + CENSUS_LABEL + '). Pages are ' + BOUNDARY + '. Explore ' + a('/markets.html', 'country market hubs') + ' and ' + a('/projects.html', 'tracked grid projects') + '.',
  'data.html': 'TransformerPath data downloads are CSV snapshots — Tenders CSV ' + TENDERS_CSV + ' (' + STATS.tenders + ' tenders, ' + STATS.openTenders + ' open), directory/awards files — preserving confirmed, inferred or unknown scope per record (census ' + CENSUS_LABEL + '), not a live feed; ' + REFUND_SHORT + '. Files are ' + BOUNDARY + '. Preview the ' + a('/tenders.html', 'tender board') + ' and ' + a('/manufacturers.html', 'manufacturer directory') + ' first.',
};

function wordCount(html) {
  return String(html).replace(/<[^>]+>/g, ' ').replace(/&[a-z]+;/g, ' ')
    .split(/\s+/).filter(Boolean).length;
}

function blockHtml(rel) {
  const inner = BLOCKS[rel];
  if (!inner) return '';
  return '<!-- citable-core:start -->\n'
    + '<p data-citable-core="1" style="font-size:1rem;line-height:1.65;color:var(--text);max-width:72ch;margin:0 0 18px"><strong>'
    + inner + '</strong></p>\n<!-- citable-core:end -->';
}

/* Idempotent stamp: replace an existing marked block, else insert
 * directly below the first </h1>. No-op on non-hub pages. */
function stamp(html, rel) {
  const block = blockHtml(rel);
  if (!block) return html;
  if (html.includes('citable-core:start')) {
    return html.replace(/<!-- citable-core:start -->[\s\S]*?<!-- citable-core:end -->/, block);
  }
  const m = html.match(/<\/h1>/i);
  if (!m) return html;
  const at = m.index + m[0].length;
  return html.slice(0, at) + '\n' + block + html.slice(at);
}

module.exports = { BLOCKS, STATS, CENSUS, CENSUS_LABEL, BOUNDARY, REFUND_SHORT, price, wordCount, blockHtml, stamp };
