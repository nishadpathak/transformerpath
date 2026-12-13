#!/usr/bin/env node
/* Quote evaluator and order-by-date planner.
 * Lead-time numbers must be quotes already on /lead-times/ or /buy-early/.
 */
'use strict';
const fs = require('fs');
const path = require('path');
const bids = require('../lib/bid-evaluator');
const dates = require('../lib/order-by-date');
const catalog = require('../lib/seo-catalog');
const { fitWindow } = require('../lib/seo-fit');

let failed = 0;
function check(label, pass, detail) {
  if (pass) console.log('  ✓ ' + label);
  else { console.error('  ✗ ' + label + (detail ? ' :: ' + detail : '')); failed++; }
}

function pageText(html) {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&gt;/g, '>')
    .replace(/\s+/g, ' ');
}

function raw(rel) {
  return fs.readFileSync(rel, 'utf8');
}

console.log('=== BID EVALUATOR ===');
check('formula is the published comparison', bids.FORMULA === 'Evaluated Price = Purchase Price + A × P0 + B × Pk');
const example = bids.evaluate(bids.EXAMPLE);
check('example has no error', !example.error, example.error);
check('example evaluated prices', example.rows[0].evaluated === 200000 && example.rows[1].evaluated === 232500, example.rows.map(function (row) { return row.evaluated; }).join(','));
check('lower evaluated price ranks first', example.rows[0].label === 'Vendor A' && example.rows[0].rank === 1 && example.rows[1].rank === 2);
check('delivery spread is 12 weeks', example.spreadFlag === true && example.spreadWeeks === 12);
check('vendor B compliance flags', example.rows[1].risks.indexOf('FAT scope not confirmed') >= 0 && example.rows[1].risks.indexOf('Technical deviations flagged') >= 0);
check('vendor A has no compliance flag', example.rows[0].risks.length === 0);
check('summary names the formula and the spread', bids.summaryText(example).indexOf(bids.FORMULA) >= 0 && bids.summaryText(example).indexOf('12 weeks') >= 0);
const csv = bids.csvText(example);
check('csv header and both vendors', csv.indexOf('Evaluated price') >= 0 && csv.indexOf('Vendor A') >= 0 && csv.indexOf('Vendor B') >= 0 && csv.indexOf('200000') >= 0);
check('thousands separators parse', bids.parseNum('100,000').value === 100000);
check('one quote is not enough', /at least two/.test(bids.evaluate({ a: '1', b: '1', quotes: [bids.EXAMPLE.quotes[0]] }).error));
const nine = bids.EXAMPLE.quotes.concat(bids.EXAMPLE.quotes, bids.EXAMPLE.quotes, bids.EXAMPLE.quotes, bids.EXAMPLE.quotes);
check('nine quotes are rejected', /eight/.test(bids.evaluate({ a: '1', b: '1', quotes: nine }).error));
check('negative price is rejected', /negative/.test(bids.evaluate({
  a: '1', b: '1',
  quotes: [
    { label: 'A', price: '-1', weeks: '1', p0: '1', pk: '1' },
    { label: 'B', price: '2', weeks: '1', p0: '1', pk: '1' }
  ]
}).error));
check('missing rates are not invented', /does not supply a rate/.test(bids.evaluate({ quotes: bids.EXAMPLE.quotes }).error));
check('zero rates are a buyer choice', bids.evaluate({ a: '0', b: '0', quotes: bids.EXAMPLE.quotes }).rows[0].evaluated === 90000);

const tied = bids.evaluate({
  a: '0', b: '0',
  quotes: [
    { label: 'Zed', price: '10', weeks: '4', p0: '1', pk: '1', standard: false, bil: true, fat: true, deviations: false },
    { label: 'Amy', price: '10', weeks: '9', p0: '1', pk: '1', standard: true, bil: false, fat: true, deviations: false }
  ]
});
check('equal price ranks the shorter delivery first', tied.rows[0].label === 'Zed' && tied.tied === true);
check('unchecked standard and BIL are risks', tied.rows[0].risks[0] === 'Standard revision not confirmed' && tied.rows[1].risks[0] === 'BIL and voltage ratio not confirmed');
check('a blank row is ignored', bids.evaluate({
  a: '0', b: '0',
  quotes: [{ label: '', price: '', weeks: '', p0: '', pk: '' }].concat(bids.EXAMPLE.quotes)
}).rows.length === 2);

console.log('=== ORDER BY DATE ===');
const texts = {
  'lead-times/index.html': pageText(raw('lead-times/index.html')),
  'buy-early/index.html': pageText(raw('buy-early/index.html'))
};
const raws = {
  'lead-times/index.html': raw('lead-times/index.html'),
  'buy-early/index.html': raw('buy-early/index.html')
};
const forbiddenWeeks = { 10: 1, 30: 1, 44: 1, 52: 1, 62: 1, 82: 1, 90: 1, 110: 1, 125: 1 };
dates.FIGURES.forEach(function (figure) {
  check(figure.id + ' quotes a published page', figure.pages.every(function (rel) {
    return texts[rel].indexOf(figure.quote) >= 0;
  }), figure.quote);
  if (figure.sourceUrl) {
    check(figure.id + ' source URL is on a cited page', figure.pages.some(function (rel) {
      return raws[rel].indexOf(figure.sourceUrl) >= 0;
    }), figure.sourceUrl);
  }
  [figure.min, figure.max].forEach(function (bound) {
    if (!bound) return;
    const present = bound.word
      ? figure.quote.toLowerCase().indexOf(bound.word) >= 0
      : figure.quote.indexOf(String(bound.n)) >= 0;
    check(figure.id + ' bound ' + bound.n + ' is inside its quote', present);
    if (bound.unit === 'weeks') check(figure.id + ' does not borrow a non-transformer week count', !forbiddenWeeks[bound.n], String(bound.n));
  });
});
check('confirmation quote is on the buying guide', texts['buy-early/index.html'].indexOf(dates.CONFIRM_QUOTE) >= 0 && dates.CONFIRM_WEEKS === 16);
check('eased distribution figure is not turned into a duration', dates.figureById('dist-eased-none').usable === false && !dates.figureById('dist-eased-none').min);
check('medium power and pole-top stay without a duration', dates.figureById('medium-none').usable === false && dates.figureById('pole-top-none').usable === false);
check('2019 three-to-six months is not a planning bound', !dates.FIGURES.some(function (figure) {
  return figure.min && figure.max && figure.min.n === 3 && figure.max.n === 6 && figure.min.unit === 'months';
}));
check('the module does not contain 125 weeks', fs.readFileSync('lib/order-by-date.js', 'utf8').indexOf('125 weeks') < 0);

const long = dates.plan({ figureId: 'dist-us-12-30', needOnSite: '2028-06-15', asOf: '2025-12-15', productionStart: '2028-01-15' });
check('30 months before 15 Jun 2028 is 15 Dec 2025', long.latestPo === '2025-12-15' && long.poForShort === '2027-06-15', long.latestPo + ' / ' + long.poForShort);
check('that date is On Track', long.band === 'on-track' && long.bandLabel === 'On Track');
const tight = dates.plan({ figureId: 'dist-us-12-30', needOnSite: '2028-06-15', asOf: '2026-06-15' });
check('inside the published range is Tight', tight.band === 'tight' && tight.bandLabel === 'Tight');
const late = dates.plan({ figureId: 'dist-us-12-30', needOnSite: '2028-06-15', asOf: '2027-06-16' });
check('after the short end is Critical', late.band === 'critical' && late.bandLabel === 'Critical — expedite or check spare capacity');
const independent = new Date(Date.UTC(2027, 5, 15));
independent.setUTCDate(independent.getUTCDate() - 75 * 7);
const iso = independent.toISOString().slice(0, 10);
const weeks = dates.plan({ figureId: 'pad-mount-75', needOnSite: '2027-06-15', asOf: iso });
const dayAfter = new Date(independent.getTime() + 86400000).toISOString().slice(0, 10);
check('75 weeks uses seven-day weeks', weeks.latestPo === iso, weeks.latestPo + ' vs ' + iso);
check('the 75-week point is On Track on that day', weeks.band === 'on-track');
check('the next day is Critical for a point figure', dates.plan({ figureId: 'pad-mount-75', needOnSite: '2027-06-15', asOf: dayAfter }).band === 'critical');
const floor = dates.plan({ figureId: 'campus-160', needOnSite: '2028-06-15', asOf: dates.shiftIso('2028-06-15', { n: 160, unit: 'weeks' }) });
check('a published floor is Tight when it still fits', floor.band === 'tight' && floor.latestPo === floor.poForShort);
check('missing a floor is Critical', dates.plan({
  figureId: 'campus-160', needOnSite: '2028-06-15', asOf: '2028-06-15'
}).band === 'critical');
const ceiling = dates.plan({ figureId: 'iea-four-years', needOnSite: '2030-06-15', asOf: '2026-06-15' });
check('up to four years subtracts four calendar years', ceiling.latestPo === '2026-06-15' && ceiling.band === 'on-track', ceiling.latestPo);
check('no figure does not invent a PO date', dates.plan({ figureId: 'medium-none', needOnSite: '2028-06-15', asOf: '2026-01-01' }).latestPo === '' && dates.plan({ figureId: 'medium-none', needOnSite: '2028-06-15', asOf: '2026-01-01' }).band === 'no-figure');
const meeting = dates.confirmDate('2028-01-15');
const back = new Date(Date.UTC(2028, 0, 15));
back.setUTCDate(back.getUTCDate() - 16 * 7);
check('spec freeze is 16 weeks before production start', meeting === back.toISOString().slice(0, 10) && long.confirmDate === meeting, meeting);
check('a missing production start does not invent the meeting', dates.confirmDate('') === '');

console.log('=== PAGES ===');
const bidPage = raw('tools/bid-evaluator/index.html');
const orderPage = raw('tools/order-by-date/index.html');
const tools = raw('tools.html');
[
  [bidPage, 'bid page'],
  [orderPage, 'order page']
].forEach(function (pair) {
  const html = pair[0];
  const name = pair[1];
  check(name + ' has one h1 and a canonical', (html.match(/<h1[\s>]/g) || []).length === 1 && /rel="canonical" href="https:\/\/transformerpath.com\/tools\//.test(html));
  check(name + ' privacy note stays in the browser', /stay in this browser/.test(html));
  var banned = new RegExp('\\bDubai\\b|\\bUAE\\b|United Arab Emirates|\\b' + 'nis' + 'had' + '\\b|' + 'pat' + 'hak' + '|webinar|consulting|book a call', 'i');
  check(name + ' has no place name, personal name, or a live service', !banned.test(html));
  check(name + ' visible text has no undefined token', !/\b(?:undefined|NaN|null)\b/.test(pageText(html)));
});
check('bid page shows the formula', bidPage.indexOf(bids.FORMULA) >= 0);
check('bid page has copy and csv controls', bidPage.indexOf('id="copy-summary"') >= 0 && bidPage.indexOf('>Copy summary<') >= 0 && bidPage.indexOf('id="export-csv"') >= 0 && bidPage.indexOf('>Export CSV<') >= 0);
['/knowledge/how-to-compare-transformer-quotes.html', '/guides/transformer-inquiry/', '/rfq.html', '/manufacturers.html'].forEach(function (href) {
  check('bid page links ' + href, bidPage.indexOf('href="' + href + '"') >= 0);
});
['/lead-times/', '/buy-early/', '/manufacturers.html', '/rfq.html'].forEach(function (href) {
  check('order page links ' + href, orderPage.indexOf('href="' + href + '"') >= 0);
});
check('order page names the three bands', orderPage.indexOf('On Track') >= 0 && orderPage.indexOf('Tight') >= 0 && orderPage.indexOf('Critical') >= 0);
check('order page states the 16-week confirmation', orderPage.indexOf('16 weeks before production start') >= 0);
check('tools hub links both tools', tools.indexOf('href="/tools/bid-evaluator/"') >= 0 && tools.indexOf('href="/tools/order-by-date/"') >= 0);
check('lead-times links the planner', raw('lead-times/index.html').indexOf('href="/tools/order-by-date/"') >= 0);
check('buy-early links the planner', raw('buy-early/index.html').indexOf('href="/tools/order-by-date/"') >= 0);
check('scripts are on the publish allowlist', /lib\/bid-evaluator\.js/.test(raw('build-dist.js')) && /lib\/order-by-date\.js/.test(raw('build-dist.js')));
['lib/bid-evaluator.js', 'lib/order-by-date.js', 'tools/bid-evaluator/app.js', 'tools/order-by-date/app.js'].forEach(function (rel) {
  const src = raw(rel);
  check(rel + ' does not store or send quotes', src.indexOf('localStorage') < 0 && src.indexOf('sessionStorage') < 0 && src.indexOf('fetch(') < 0 && src.indexOf('XMLHttpRequest') < 0);
});

const cat = catalog.create();
[
  ['tools/bid-evaluator/index.html', bidPage],
  ['tools/order-by-date/index.html', orderPage]
].forEach(function (pair) {
  const draft = catalog.draft(pair[0], pair[1], cat);
  const title = fitWindow(draft.draftTitle, 50, 60, draft.padsTitle);
  const description = fitWindow(draft.draftDesc, 140, 160, draft.padsDesc);
  check(pair[0] + ' title window', title.length >= 50 && title.length <= 65, title + ' ' + title.length);
  check(pair[0] + ' description window', description.length >= 140 && description.length <= 160, description + ' ' + description.length);
  const meta = (pair[1].match(/<meta name="description" content="([^"]*)"/) || [])[1] || '';
  check(pair[0] + ' meta description window', meta.length >= 140 && meta.length <= 160, String(meta.length));
});

const sitemap = require('../lib/sitemap-read').readSitemapText('.');
check('sitemap lists the bid evaluator', sitemap.indexOf('https://transformerpath.com/tools/bid-evaluator/') >= 0);
check('sitemap lists the order planner', sitemap.indexOf('https://transformerpath.com/tools/order-by-date/') >= 0);

if (failed) {
  console.error('BUYER TOOLS FAILED (' + failed + ')');
  process.exit(1);
}
console.log('BUYER TOOLS PASS');
