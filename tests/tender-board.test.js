#!/usr/bin/env node
/* The tender index shows buyer, country, deadline date, product, source
 * and the official notice, and hides expired rows from the open list.
 */
'use strict';

const fs = require('fs');
const { validateNotice } = require('../lib/tender-notices');
const { isOfficialProcurementUrl, isAggregatorUrl } = require('../lib/tender-sources');
const savedSearches = require('../lib/tender-saved-searches');

let failed = 0;
function check(label, pass, detail) {
  if (pass) console.log('  ✓ ' + label);
  else { console.error('  ✗ ' + label + (detail ? ' :: ' + detail : '')); failed++; }
}

const html = fs.readFileSync('tenders.html', 'utf8');
const tenders = JSON.parse(fs.readFileSync('data/tenders.json', 'utf8')).tenders || [];
const notices = JSON.parse(fs.readFileSync('data/public-tender-notices.json', 'utf8')).notices;
const openSlice = html.slice(html.indexOf('id="openView"'), html.indexOf('id="pipelineView"'));
const expiredSlice = html.slice(html.indexOf('id="expiredView"'));

const brazilNotice = 'https://cnetmobile.estaleiro.serpro.gov.br/comprasnet-web/public/compras/acompanhamento-compra?compra=26340105000082026';
check('Brazil Compras.gov.br individual notices are official', isOfficialProcurementUrl(brazilNotice));
check('Compras.gov.br acceptance excludes other paths, identifiers and lookalikes',
  !isOfficialProcurementUrl(brazilNotice.replace('/acompanhamento-compra', '/outro')) &&
  !isOfficialProcurementUrl(brazilNotice.replace('26340105000082026', 'abc')) &&
  !isOfficialProcurementUrl(brazilNotice.replace('https:', 'http:')) &&
  !isOfficialProcurementUrl(brazilNotice.replace('.gov.br/', '.gov.br.example.com/')));
const northCarolina = require('../data/tender-notices.json').notices.filter(n => ['11-26-0005','26-74'].includes(n.official_reference));
check('two source-checked North Carolina records are in the curated intake', northCarolina.length === 2);
for (const n of northCarolina) {
  const u = new URL(n.official_source_url);
  check(n.official_reference + ' validates', !validateNotice(n).length);
  check(n.official_reference + ' rejects HTTP, lookalikes, and unrelated paths',
    !isOfficialProcurementUrl(n.official_source_url.replace('https:', 'http:')) &&
    !isOfficialProcurementUrl(n.official_source_url.replace(u.hostname, u.hostname + '.example.com')) &&
    !isOfficialProcurementUrl(u.origin + '/'));
  const rows = tenders.filter(t => t.official_reference === n.official_reference && t.country === 'United States');
  check(n.official_reference + ' resolves once to the exact Eastern close and original notice', rows.length === 1 &&
    rows[0].close_at === n.close_at && rows[0].official_procurement_url === n.official_source_url);
  if (rows.length === 1) {
    const slice = rows[0].status === 'CLOSED' ? expiredSlice : openSlice;
    check(n.official_reference + ' is in the correct board section', slice.includes(n.title));
  }
}
check('product and region filters exist', html.indexOf('id="productFilter"') >= 0 && html.indexOf('id="regionFilter"') >= 0);
check('expired view is hidden by default', /id="expiredView" hidden/.test(html));
const savedStart = html.indexOf('id="tp-saved-searches"');
const savedEnd = html.indexOf('<div class="t-stats"');
const saved = savedStart >= 0 && savedEnd > savedStart ? html.slice(savedStart, savedEnd) : '';
check('saved searches replace the contact alert fallback', saved.indexOf('data-tender-cta="1"') >= 0 && saved.indexOf('Saved tender searches') >= 0 && saved.indexOf('href="/contact.html"') === -1 && saved.indexOf(savedSearches.ALERT_ENDPOINT) === -1);
check('contextual tenders CSV call to action stays', html.indexOf('class="tender-csv-cta"') >= 0 && html.indexOf('Tenders CSV — $99') >= 0 && html.indexOf('href="/data.html"') >= 0);
check('voltage or MVA class filter is on the board', html.indexOf('id="classFilter"') >= 0 && html.indexOf('500 kV and above') >= 0);
check('saved searches use the browser script', html.indexOf('/lib/tender-saved-searches.js') >= 0 && html.indexOf('TP_TENDER_SEARCHES.mount') >= 0 && html.indexOf('params.get("class")') >= 0);
check('listing does not mark the internal CTA as sponsored', html.indexOf('rel="sponsored') === -1);
check('listing does not name an aggregator', /tendersontime/i.test(html) === false);
check('expired empty state follows the filters', html.indexOf('toggleEmpty("expiredEmpty",expView,name==="expired")') >= 0);
check('public official-notice links on the tender board have opt-in analytics attribution',
  /data-track="tender_notice_opened" data-track-placement="board">Official notice/.test(openSlice));
const closedOnly = {};
const liveCountries = {};
tenders.forEach(function (tender) {
  if (!tender.country) return;
  if (tender.status === 'CLOSED') closedOnly[tender.country] = 1;
  else liveCountries[tender.country] = 1;
});
Object.keys(closedOnly).forEach(function (country) {
  if (liveCountries[country]) return;
  check(country + ' stays in the country filter', html.indexOf('<option value="' + country.replace(/"/g, '&quot;') + '">') >= 0);
});
const { slugForCountry } = require('../lib/tender-countries');
tenders.forEach(function (tender) {
  if (!tender.country || isOfficialProcurementUrl(tender.official_procurement_url)) return;
  if (!/^https?:\/\//i.test(String(tender.official_procurement_url || ''))) return;
  const slug = slugForCountry(tender.country);
  if (!slug) return;
  const page = 'tenders/country/' + slug + '/index.html';
  if (!fs.existsSync(page)) return;
  const countryHtml = fs.readFileSync(page, 'utf8');
  const token = 'data-tender-id="' + tender.tender_id + '"';
  const start = countryHtml.indexOf(token);
  if (start < 0) return;
  const next = countryHtml.indexOf('data-tender-id="', start + token.length);
  const row = countryHtml.slice(start, next < 0 ? start + 1200 : next);
  if (row.indexOf('>Official notice</a>') >= 0) {
    check(tender.tender_id + ' is not labeled an official notice', false, tender.official_procurement_url);
  }
});
check('country pages were scanned for unofficial notice labels', true);
check('nav partial links tenders', fs.readFileSync('_partials/header.html', 'utf8').indexOf('tenders.html">Tenders') >= 0);

const counts = {};
notices.forEach(function (notice) {
  const errors = validateNotice(notice);
  check(notice.official_reference + ' is valid', errors.length === 0, errors.join(','));
  check(notice.official_reference + ' source is official', isOfficialProcurementUrl(notice.official_source_url) && !isAggregatorUrl(notice.official_source_url));
  const host = notice.official_source_url.indexOf('ted.europa.eu') >= 0 ? 'TED'
    : notice.official_source_url.indexOf('worldbank.org') >= 0 ? 'World Bank'
    : notice.official_source_url.indexOf('adb.org') >= 0 ? 'ADB'
    : notice.official_source_url.indexOf('afdb.org') >= 0 ? 'AfDB' : 'other';
  counts[host] = (counts[host] || 0) + 1;
  const row = tenders.find(function (tender) { return tender.official_reference === notice.official_reference; });
  check(notice.official_reference + ' is published', !!row);
  if (!row) return;
  check(notice.official_reference + ' keeps the close instant', row.close_at === notice.close_at);
  check(notice.official_reference + ' keeps the product', row.product === notice.product);
  const titleAt = html.indexOf(notice.title);
  check(notice.official_reference + ' title is on the index', titleAt >= 0);
  if (row.status === 'CLOSED') {
    check(notice.official_reference + ' is not in the open list', openSlice.indexOf(notice.title) === -1);
    check(notice.official_reference + ' is marked in the expired list', expiredSlice.indexOf(notice.title) >= 0 && expiredSlice.indexOf('data-expired="1"') >= 0);
  } else {
    const slice = openSlice;
    check(notice.official_reference + ' is in the open list', slice.indexOf(notice.title) >= 0);
    const start = slice.indexOf(notice.title);
    const rowHtml = slice.slice(Math.max(0, start - 400), start + 900);
    check(notice.official_reference + ' shows the buyer', rowHtml.indexOf('Buyer ' + notice.buyer) >= 0 || rowHtml.indexOf('Buyer ' + notice.buyer.replace(/&/g, '&amp;')) >= 0);
    check(notice.official_reference + ' shows the deadline date', /Deadline \d{1,2} [A-Z][a-z]{2} \d{4}/.test(rowHtml));
    check(notice.official_reference + ' links the official notice', rowHtml.indexOf(notice.official_source_url) >= 0);
  }
});

check('seed includes TED', (counts.TED || 0) >= 1, JSON.stringify(counts));
check('seed includes the World Bank', (counts['World Bank'] || 0) >= 1, JSON.stringify(counts));
console.log('  public notice counts ' + JSON.stringify(counts));

if (failed) {
  console.error('TENDER BOARD FAILED (' + failed + ')');
  process.exit(1);
}
console.log('TENDER BOARD OK');
