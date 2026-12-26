#!/usr/bin/env node
/* build-grid-lead-times.js — /lead-times/ class and region summary.
 *
 * Cells come from lib/grid-lead-times.js. A cell without a figure is a dash.
 * Run: node build-grid-lead-times.js
 */
'use strict';
const fs = require('fs');
const path = require('path');
const copy = require('./lib/buyer-page-copy');
const grid = require('./lib/grid-lead-times');
const geoCite = require('./lib/geo-cite');

copy.assertWindows();

const abs = (html) => html.replace(/(href|src)="(?!https?:|mailto:|tel:|#|\/|data:)([^"]+)"/g, '$1="/$2"');
const HEAD = abs(fs.readFileSync('_partials/header.html', 'utf8').trim());
const FOOT = abs(fs.readFileSync('_partials/footer.html', 'utf8').trim());
const REL = 'lead-times/index.html';

function esc(s) {
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

const STYLES = [
  '.c-wrap{max-width:1100px;margin:0 auto;padding:32px 16px 80px}',
  '.c-wrap h1{font-size:1.8rem;color:var(--ink);line-height:1.25}',
  '.c-wrap h2{font-size:1.25rem;color:var(--ink);margin-top:32px}',
  '.c-wrap p,.c-wrap li{color:var(--text);line-height:1.7}',
  '.c-wrap .lead{color:var(--muted);font-size:1.05rem}',
  '.c-wrap a{color:var(--accent)}',
  '.crumbs{font-size:.8rem;color:var(--muted);margin-bottom:12px}',
  '.src{font-size:.86rem}',
  '.fig{margin:0 0 12px}',
  '.fig p{margin:0 0 4px}',
  '.tbl{overflow-x:auto}',
  '.c-wrap table{width:100%;border-collapse:collapse;font-size:.92rem}',
  '.c-wrap th,.c-wrap td{text-align:left;vertical-align:top;padding:8px 10px;border-bottom:1px solid var(--border)}',
  '.c-wrap th{color:var(--muted);font-size:.74rem;text-transform:uppercase;letter-spacing:.03em}',
  '.lt-pay{border:1px solid var(--border);border-radius:12px;padding:16px;margin-top:28px}',
  '.sc-cta{display:inline-block;text-align:center;min-height:44px}',
  '@media (max-width:720px){',
  '.c-wrap{padding:24px 14px 72px}',
  '.c-wrap h1{font-size:1.45rem}',
  '.sc-table thead{display:none}',
  '.sc-table tr{display:block;border:1px solid var(--border);border-radius:10px;margin:0 0 12px;padding:8px 4px}',
  '.sc-table td{display:block;border:0;padding:6px 8px;overflow-wrap:anywhere}',
  '.sc-table td::before{content:attr(data-label);display:block;font-size:.72rem;color:var(--muted);text-transform:uppercase;letter-spacing:.03em;margin-bottom:2px}',
  '.sc-cta{display:block;width:100%}',
  '}'
].join('');

function figureHtml(row) {
  return '<div class="fig">' +
    '<p>' + esc(row.text) + '</p>' +
    '<p class="src"><a href="' + esc(row.sourceUrl) + '" target="_blank" rel="noopener">' + esc(row.sourceLabel) + '</a> ' +
    '<time datetime="' + esc(row.asOfIso) + '">(' + esc(row.asOf) + ')</time></p>' +
    '</div>';
}

function cellHtml(cell) {
  const sourced = cell.sourced ? '1' : '0';
  const body = cell.sourced ? cell.figures.map(figureHtml).join('') : '—';
  return '<td data-label="' + esc(cell.regionLabel) + '" data-sourced="' + sourced + '" data-class="' + esc(cell.classId) + '" data-region="' + esc(cell.regionId) + '">' + body + '</td>';
}

function tableHtml() {
  const head = '<tr><th>Class</th>' + grid.REGIONS.map(function (region) {
    return '<th>' + esc(region.label) + '</th>';
  }).join('') + '</tr>';
  const body = grid.CLASSES.map(function (klass) {
    const cells = grid.REGIONS.map(function (region) {
      return cellHtml(grid.cells().filter(function (cell) {
        return cell.classId === klass.id && cell.regionId === region.id;
      })[0]);
    }).join('');
    return '<tr><td data-label="Class">' + esc(klass.label) + '</td>' + cells + '</tr>';
  }).join('');
  return '<div class="tbl"><table class="sc-table"><thead>' + head + '</thead><tbody>' + body + '</tbody></table></div>';
}

/* Region-split view for the four most-asked regions. US and EU rows are
 * generated from grid cells; GCC and India have no sourced figure anywhere
 * in the repo's lead-time data (lib/grid-lead-times.js FIGURES and
 * lib/lead-time-rows.js), so they render as explicit no-data rows. */
function regionSplitHtml() {
  function figs(regionId) {
    return grid.FIGURES.filter(function (r) { return r.regionId === regionId; });
  }
  function row(label, regionId, note) {
    const list = figs(regionId);
    const body = list.length ? list.map(figureHtml).join('') : '— No sourced figure in TransformerPath’s lead-time data for this region. No number is estimated.';
    return '<tr><td data-label="Region">' + esc(label) + '</td><td data-label="Sourced figures">' + body + (note ? '<p class="src">' + esc(note) + '</p>' : '') + '</td></tr>';
  }
  return '<div class="tbl"><table class="sc-table"><thead><tr><th>Region</th><th>Sourced figures (with as-of dates)</th></tr></thead><tbody>' +
    row('United States (US)', 'us') +
    row('European Union (EU)', 'europe', 'The grid’s sourced region is “Europe”; the one Europe figure (CWIEME Berlin) is not split by EU member state.') +
    row('GCC (Gulf)', null, 'No GCC-specific lead-time figure exists in the repo’s lead-time data. The grid’s Middle East region is likewise unsourced for every class.') +
    row('India', null, 'No India-specific lead-time figure exists in the repo’s lead-time data. The Asia-Pacific large-power figure in the main table is a regional figure and is not presented as an India figure.') +
    '</tbody></table></div>';
}

function main() {
  const tally = grid.counts();
  return '<nav class="crumbs"><a href="/manufacturers.html">Manufacturers</a> · <a href="/buy-early/">Buy early</a> · <a href="/spare-capacity/">Mid-tier makers</a> · Lead times</nav>' +
    '<h1>Grid lead-time tracker</h1>' +
    (function(){ const t = grid.counts(); const af = geoCite.answerFaq({ lead: 'As of ' + geoCite.DATE_LONG + ', the grid lead-time tracker publishes sourced typical lead-time figures in ' + t.sourced + ' of ' + t.cells + ' class-by-region cells; the other ' + t.dashed + ' cells are a dash because no public source in this set states a duration for that class and region, and TransformerPath adds no lead-time number of its own.', pairs: [{ q: 'How many lead-time cells have a sourced figure?', a: 'As of ' + geoCite.DATE_LONG + ', ' + t.sourced + ' of ' + t.cells + ' class-by-region cells carry a figure copied from a linked source with its as-of date. The remaining ' + t.dashed + ' cells are shown as a dash.' }, { q: 'Does TransformerPath estimate lead times?', a: 'No. Every figure on this page is copied from the linked source with that source\'s as-of date; TransformerPath adds no lead-time number of its own.' }] }); return af.lead + af.faq; })() +
    '<p class="lead">Free public summary of typical lead times by transformer class and by region. Each figure is copied from the linked source, with that source\'s as-of date. TransformerPath adds no lead-time number of its own.</p>' +
    '<p>' + tally.sourced + ' of ' + tally.cells + ' cells have a sourced figure. The other ' + tally.dashed + ' are a dash: no public source in this set states a duration for that class and region. Ordering ahead is covered in the <a href="/buy-early/">free buying guide</a>. Makers outside the largest groups are on the <a href="/spare-capacity/">mid-tier list</a>. Row-level records already on file are on the <a href="/factory-capacity/">factory capacity tracker</a>. The <a href="/tools/order-by-date/">order-by-date planner</a> subtracts one of these published figures from a need-on-site date.</p>' +
    '<!--tp-ad-slot-->' +
    '<h2>Typical lead times</h2>' +
    tableHtml() +
    '<h2>Figures not placed in a cell</h2>' +
    '<ul>' +
    '<li>Wood Mackenzie, 2 April 2024, states an all-transformer average of about 120 weeks in 2024, from about 50 weeks in 2021. That sentence is not limited to one of the three classes. The same article\'s 80 to 210 week range for large substation power and generator step-up units is in the table.</li>' +
    '<li>Wood Mackenzie, 15 October 2025, states a 128-week average for power transformers in the quarter it calls Q2. The article does not say whether that average is medium power or large power. The same article\'s generator step-up figures are in the United States large-power cell.</li>' +
    '<li>CWIEME Berlin, 17 March 2026, says distribution lead times peaked above 100 weeks in 2023 and have since eased. It does not state the eased figure or a region.</li>' +
    '<li>Medium power has no duration in these sources. Middle East, Africa, Latin America, and Oceania have no duration for any of the three classes in these sources.</li>' +
    '</ul>' +
    geoCite.citeThis({ title: 'Grid transformer lead-time tracker', url: 'https://transformerpath.com/lead-times/', fact: 'Typical lead times by transformer class and region, each figure copied from its linked source with its as-of date; cells without a sourced figure are shown as a dash.' }) + geoCite.datasetScript('https://transformerpath.com/lead-times/', { name: 'TransformerPath grid lead-time tracker', description: 'Sourced typical transformer lead times by class and region. Each figure is copied from its linked source with its as-of date; unsourced cells are a dash.', dateModified: geoCite.DATE_ISO, spatialCoverage: 'Worldwide', variableMeasured: ['transformer class', 'region', 'typical lead time', 'source as-of date'], license: 'https://transformerpath.com/terms.html', isAccessibleForFree: true }) +
    /* Workstream B merge (2026-12-25): the standalone guide
     * /guides/transformer-lead-times/ competed for the same query with its
     * own class table. It now 301s here; this page is the single canonical
     * lead-times page. The region-split view below is generated from the
     * same grid cells — regions with no sourced figure in the repo
     * (GCC, India) are shown as no-data rows, never filled in. */
    '<h2>Lead times by region: US, EU, GCC and India</h2>' +
    '<p>The four regions buyers ask about most, taken from the same sourced cells as the table above. “EU” is the grid’s Europe region. The Asia-Pacific large-power figure is not an India figure and is not shown as one.</p>' +
    regionSplitHtml() +
    '<h2>How long does a transformer take to deliver?</h2>' +
    '<p>Plan on years, not months, for a large unit. In the sourced figures on this page, United States large power and generator step-up units run from about 143 weeks (Wood Mackenzie, 15 October 2025) to 150 weeks, with 36 months commonly quoted for units of 100 MVA or greater (U.S. Department of Energy, July 2024); the 128-week power-transformer average Wood Mackenzie reported for the quarter it calls Q2 is listed under “Figures not placed in a cell” because the article does not split it by class. Distribution units in the United States ran 12 to 30 months in 2023 (U.S. DOE). These are dated source statements, not live quotes: get a dated, written lead time against your frozen specification, and work backwards from the need-on-site date with the <a href="/tools/order-by-date/">order-by-date planner</a>.</p>' +
    '<p style="color:var(--muted);font-size:.9rem">This page is TransformerPath’s single lead-times page: the former guide at /guides/transformer-lead-times/ redirects here so its class table and this tracker no longer compete for the same query.</p>' +
    '<h2>Paid detail</h2>' +
    '<div class="lt-pay">' +
    '<p>The table above is the whole free summary. A dash stays a dash: this page does not keep a second figure behind a checkout. A manufacturer confirms its own profile with the existing Get Verified checkout: a $499 one-time payment that covers 12 months, with no auto-renewal. Identity and contact details checked. Not a product certification. That is the Verified Manufacturer link already used on the <a href="/spare-capacity/">mid-tier list</a>.</p>' +
    '<p><a class="btn btn-amber sc-cta" href="' + esc(require('./lib/checkout-gate').gateQuery({ product: 'verified_manufacturer' })) + '" data-verified-manufacturer-pay="1" data-track="supplier_verify_started">Get Verified $499 one-time payment · covers 12 months</a></p>' +
    '<p class="src">After payment, the return path is the <a href="/claim-profile.html?paid=verified_manufacturer#claimForm">claim form</a>. Questions about a listing go to <a href="mailto:hello@transformerpath.com">hello@transformerpath.com</a>.</p>' +
    '</div>';
}

function pageShell(mainHtml) {
  const title = copy.TITLES[REL];
  const description = copy.DESCRIPTIONS[REL];
  const canon = 'https://transformerpath.com/lead-times/';
  return '<!DOCTYPE html>\n<html lang="en" data-theme="dark"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0">' +
    '<title>' + esc(title) + '</title>' +
    '<meta name="description" content="' + esc(description) + '">' +
    '<link rel="canonical" href="' + canon + '">' +
    '<meta property="og:type" content="website"><meta property="og:site_name" content="TransformerPath">' +
    '<meta property="og:title" content="' + esc(title) + '">' +
    '<meta property="og:description" content="' + esc(description) + '">' +
    '<meta property="og:url" content="' + canon + '">' +
    '<meta property="og:image" content="https://transformerpath.com/brand/og-image.png">' +
    '<meta name="robots" content="index,follow"><meta name="theme-color" content="#0d1b2e">' +
    '<link rel="icon" type="image/svg+xml" href="/brand/favicon.svg">' +
    '<link rel="stylesheet" href="/style.css?v=14"><link rel="stylesheet" href="/tp-nav.css?v=14">' +
    '<style>' + STYLES + '</style>' +
    '<script src="/consent.js" defer></script>' +
    '</head>\n<body>\n' + HEAD + '\n<main id="main" class="c-wrap">' + mainHtml + '</main>\n' +
    FOOT + '\n<script src="/analytics.js" defer></script>\n</body>\n</html>\n';
}

const file = path.join(REL);
fs.mkdirSync(path.dirname(file), { recursive: true });
fs.writeFileSync(file, pageShell(main()));
const tally = grid.counts();
console.log('lead-times/index.html wrote ' + tally.sourced + ' sourced cells and ' + tally.dashed + ' dashes');
