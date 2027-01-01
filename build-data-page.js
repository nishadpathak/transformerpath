#!/usr/bin/env node
/* build-data-page.js — /data.html from the live directory, tenders, and awards.
 *
 * Row counts, columns, and the 10-row samples come from those files.
 * Payment Links are written to data/csv-pay-plans.json, not into hrefs.
 */
'use strict';
const fs = require('fs');
const path = require('path');
const csv = require('./lib/csv-exports');
const pay = require('./lib/csv-pay');
const geoCite = require('./lib/geo-cite');
const regional = require('./lib/regional-datasets');

const TERMS_SENTENCE = 'You may view and link to the Site, but may not copy, scrape or republish substantial content without written permission.';
const DIRECTORY_LICENCE = 'https://transformerpath.com/terms.html';

function esc(value) {
  return String(value == null ? '' : value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function read(rel) {
  return fs.readFileSync(path.join(csv.repoRoot(), rel), 'utf8');
}

function requireSentence(file, sentence, label) {
  if (read(file).indexOf(sentence) === -1) {
    throw new Error(label + ' is not in ' + file);
  }
}

function payControl(product) {
  const spec = pay.LINKS[product];
  return '<a class="btn btn-amber csv-pay" href="#' + esc(product) + '" rel="nofollow" data-csv-product="' + esc(product) + '">' + esc(spec.button) + '</a>';
}

function sampleHref(product) {
  if (product === 'csv_bundle') {
    return '<a href="#directory-sample">directory</a>, <a href="#tenders-sample">tenders</a>, and <a href="#awards-sample">awards</a> 10-row samples';
  }
  const anchor = product === 'csv_directory' ? 'directory-sample'
    : product === 'csv_tenders' ? 'tenders-sample' : 'awards-sample';
  return '<a href="#' + anchor + '">10-row sample</a>';
}

function trustStrip(product) {
  return '<ul class="csv-trust">'
    + '<li>Delivery: checkout returns to <a href="/data/download">/data/download</a>. The file is sent when the Stripe session is paid. The link lasts 15 minutes. If that check is not configured, the file is emailed within 1 business day.</li>'
    + '<li>File licence: ' + esc(csv.LICENCE) + '</li>'
    +  '<li>One-time checkout, no auto-renewal. Refund requests within 14 days are handled under the <a href="/terms.html">Terms — Refunds &amp; cancellation</a> (conditions apply; delivered digital files may be non-refundable).</li>'
    + '<li>Sample: ' + sampleHref(product) + '</li>'
    + '</ul>';
}

function fieldList(columns) {
  return '<p class="csv-fields">Fields: ' + columns.map(function (col) {
    return '<code>' + esc(col) + '</code>';
  }).join(', ') + '.</p>';
}

function sampleTable(preview) {
  const shown = preview.rows.length;
  const head = preview.headers.map(function (header) {
    return '<th scope="col">' + esc(header) + '</th>';
  }).join('');
  const body = preview.rows.map(function (row) {
    const cells = preview.headers.map(function (header) {
      return '<td>' + esc(row[header]) + '</td>';
    }).join('');
    return '<tr>' + cells + '</tr>';
  }).join('');
  return '<div class="csv-sample" id="' + esc(preview.key) + '-sample" data-csv-preview="' + esc(preview.key) + '" data-preview-rows="' + shown + '">' +
    '<p>Free sample — ' + shown + ' of ' + preview.total.toLocaleString('en-US') + ' rows. The paid file is the full export.</p>' +
    '<div class="csv-wrap"><table><thead><tr>' + head + '</tr></thead><tbody>' + body + '</tbody></table></div>' +
    '</div>';
}

function card(id, title, price, body, product) {
  return '<section class="csv-card" id="' + esc(id) + '">' +
    '<h2>' + esc(title) + '</h2>' +
    '<p class="csv-price">' + esc(price) + '</p>' +
    body +
    trustStrip(product) +
    '<p class="csv-buy">' + payControl(product) + '</p>' +
    '</section>';
}

function productSchema(model) {
  const rows = { csv_directory: model.previews.directory.total, csv_tenders: model.previews.tenders.total, csv_awards: model.previews.awards.total };
  const products = Object.keys(pay.LINKS).map(function (id) {
    const spec = pay.LINKS[id];
    return {
      '@type': 'Product', name: 'TransformerPath ' + spec.label,
      description: 'Dated CSV snapshot' + (rows[id] ? ' (' + rows[id] + ' rows)' : ' of the three CSV files') +
        '. One-time checkout, no auto-renewal. Refund requests within 14 days are handled under the Terms (conditions apply; delivered digital files may be non-refundable) — not a blanket guarantee.',
      brand: { '@type': 'Organization', name: 'TransformerPath', url: 'https://transformerpath.com/' },
      offers: { '@type': 'Offer', price: String(spec.amountUsd), priceCurrency: 'USD', availability: 'https://schema.org/InStock', url: 'https://transformerpath.com/data.html#' + id }
    };
  });
  return '<script type="application/ld+json">' + JSON.stringify({ '@context': 'https://schema.org', '@graph': products }) + '</script>\n';
}

function render(model) {
  const header = read('_partials/header.html').trim();
  const footer = read('_partials/footer.html').trim();
  const directory = model.previews.directory;
  const tenders = model.previews.tenders;
  const awards = model.previews.awards;
  const directoryBody =
    '<p><a href="#directory-sample">Open the 10-row sample</a>. Rows in this file: ' + directory.total.toLocaleString('en-US') + '.</p>' +
    sampleTable(directory) +
    '<p>The directory index <code>generated</code> field is the time that file was built: ' + esc(model.directoryGenerated) + '. It is not a check date for each row. ' + esc(model.evidenceNotes) + '</p>' +
    fieldList(directory.headers) +
    '<p>A row whose evidence, claim, or research status is INFERRED or unverified shows an em dash for <code>last_verified</code>.</p>' +
    '<details class="csv-reconcile"><summary>How these row counts reconcile</summary><p>' + esc(model.directoryScope) + '</p></details>';
  const tenderBody =
    '<p><a href="#tenders-sample">Open the 10-row sample</a></p>' +
    sampleTable(tenders) +
    '<p>' + esc(model.tenderComment) + '</p>' +
    '<p>The tender register <code>updated</code> field is the day that file was built: ' + esc(model.tenderUpdated) + '. It is not a check date for each row. Rows in this file: ' + tenders.total.toLocaleString('en-US') + '.</p>' +
    fieldList(tenders.headers) +
    '<p>A row whose status or transformer scope is INFERRED or unverified shows an em dash for <code>last_verified</code>.</p>';
  const awardBody =
    '<p><a href="#awards-sample">Open the 10-row sample</a></p>' +
    sampleTable(awards) +
    '<p>' + esc(model.awardComment) + '</p>' +
    '<p>The award register <code>updated</code> field is the day that file was built: ' + esc(model.awardUpdated) + '. It is not a check date for each row. Rows in this file: ' + awards.total.toLocaleString('en-US') + '.</p>' +
    fieldList(awards.headers) +
    '<p>A row whose award status, transformer scope, claim, or confidence is INFERRED or unverified shows an em dash for <code>last_verified</code>.</p>';
  const bundleBody =
    '<p>The bundle is the three files on this page: the directory CSV (' + directory.total.toLocaleString('en-US') + ' rows), the tenders CSV (' + tenders.total.toLocaleString('en-US') + ' rows), and the awards CSV (' + awards.total.toLocaleString('en-US') + ' rows). It is not a fourth dataset.</p>';

  return '<!DOCTYPE html>\n<html lang="en" data-theme="dark">\n<head>\n' +
    '<meta charset="UTF-8">\n' +
    '<meta name="viewport" content="width=device-width, initial-scale=1.0">\n' +
    '<title>Directory, tender, and award CSV downloads | TransformerPath</title>\n' +
    '<meta name="description" content="CSV exports of the TransformerPath directory, tender register, and award register. A free sample shows the first 10 rows of each published file.">\n' +
    '<link rel="canonical" href="https://transformerpath.com/data.html">\n' +
    '<meta property="og:type" content="website">\n' +
    '<meta property="og:site_name" content="TransformerPath">\n' +
    '<meta property="og:title" content="Directory, tender, and award CSV downloads | TransformerPath">\n' +
    '<meta property="og:description" content="CSV exports of the TransformerPath directory, tender register, and award register. A free sample shows the first 10 rows of each published file.">\n' +
    '<meta property="og:url" content="https://transformerpath.com/data.html">\n' +
    '<meta property="og:image" content="https://transformerpath.com/brand/og-image.png">\n' +
    '<link rel="stylesheet" href="/style.css?v=14">\n' +
    '<link rel="stylesheet" href="/tp-nav.css?v=14">\n' +
    '<link rel="icon" type="image/svg+xml" href="/brand/favicon.svg">\n' +
    '<link rel="manifest" href="/manifest.webmanifest">\n' +
    '<meta name="theme-color" content="#0d1b2e">\n' +
    productSchema(model) +
    geoCite.datasetScript('https://transformerpath.com/data.html', { name: 'TransformerPath directory CSV', description: 'CSV snapshot of the TransformerPath company directory: manufacturers plus component suppliers, laboratories, services and logistics, with evidence and verification fields per row.', dateModified: geoCite.DATE_ISO, spatialCoverage: 'Worldwide', variableMeasured: ['company name', 'country', 'category', 'evidence status', 'last verified'], license: DIRECTORY_LICENCE, distributionUrl: 'https://transformerpath.com/data.html#csv_directory', encodingFormat: 'text/csv' }) +
    geoCite.datasetScript('https://transformerpath.com/data.html', { name: 'TransformerPath tenders CSV', description: 'CSV snapshot of the TransformerPath transformer tender register: buyer, country, voltage, deadline, transformer scope status, source and last-verified date per row.', dateModified: geoCite.DATE_ISO, spatialCoverage: 'Worldwide', variableMeasured: ['buyer', 'country', 'voltage class', 'deadline', 'transformer scope', 'source', 'last verified'], license: DIRECTORY_LICENCE, distributionUrl: 'https://transformerpath.com/data.html#csv_tenders', encodingFormat: 'text/csv' }) +
    geoCite.datasetScript('https://transformerpath.com/data.html', { name: 'TransformerPath awards CSV', description: 'CSV snapshot of the TransformerPath transformer contract awards register: awardee, buyer, country, transformer scope and source per row.', dateModified: geoCite.DATE_ISO, spatialCoverage: 'Worldwide', variableMeasured: ['awardee', 'buyer', 'country', 'transformer scope', 'award status', 'source'], license: DIRECTORY_LICENCE, distributionUrl: 'https://transformerpath.com/data.html#csv_awards', encodingFormat: 'text/csv' }) +
    '<style>\n' +
    '.csv-page{max-width:1100px;margin:0 auto;padding:36px 20px 72px;min-width:0}\n' +
    '.csv-page h1{font-size:2rem;margin:0 0 12px}\n' +
    '.csv-grid{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:18px;margin:24px 0;min-width:0}\n' +
    '.csv-card{background:var(--card);border:1px solid var(--border);border-radius:14px;padding:18px 18px 8px;min-width:0;max-width:100%}\n' +
    '.csv-card h2{margin:0 0 6px;font-size:1.25rem}\n' +
    '.csv-price{font-size:1.6rem;font-weight:800;margin:0 0 10px}\n' +
    '.csv-fields{font-size:.88rem;line-height:1.55;overflow-wrap:anywhere}\n' +
    '.csv-fields code,.csv-page code{font-size:.82rem}\n' +
    '.csv-fields,.csv-fields code,.csv-page code,.csv-page a,.csv-page p{overflow-wrap:anywhere}\n' +
    '.csv-buy{margin:14px 0}\n' +
    '.csv-pay{text-decoration:none;display:inline-block}\n' +
    '.csv-trust{list-style:none;margin:12px 0 0;padding:10px 12px;border:1px solid var(--border);border-radius:10px;background:var(--bg);font-size:.82rem;line-height:1.45}\n' +
    '.csv-trust li{margin:0 0 4px}\n' +
    '.csv-trust li:last-child{margin:0}\n' +
    '.csv-reconcile{margin:8px 0 12px;font-size:.9rem}\n' +
    '.csv-reconcile summary{cursor:pointer;font-weight:700}\n' +
    '.csv-wrap{overflow-x:auto;max-width:100%;margin:0 0 18px;border:1px solid var(--border);border-radius:12px}\n' +
    '.csv-wrap table{width:100%;max-width:100%;border-collapse:collapse;font-size:.78rem}\n' +
    '.csv-wrap th,.csv-wrap td{border-bottom:1px solid var(--border);padding:6px 8px;text-align:left;white-space:normal;overflow-wrap:anywhere;max-width:100%}\n' +
    '.csv-wrap th{background:var(--navy);color:#fff}\n' +
    '@media (max-width:800px){.csv-grid{grid-template-columns:minmax(0,1fr)}}\n' +
    '.yearend-2026{background:var(--card);color:var(--ink);border-bottom:1px solid var(--border);border-top:3px solid var(--amber)}\n' +
    'html.yearend-2026-off .yearend-2026{display:none}\n' +
    '.yearend-2026 p{max-width:1100px;margin:0 auto;padding:8px 20px;display:flex;flex-wrap:wrap;gap:8px 16px;align-items:center;justify-content:space-between;font-size:.92rem;line-height:1.4}\n' +
    '.yearend-2026 a{flex:none;display:inline-flex;align-items:center;justify-content:center;min-height:44px;padding:0 14px;border-radius:8px;background:var(--amber);color:var(--navy);font-weight:800;text-decoration:none}\n' +
    '.yearend-2026 a:focus-visible{outline:3px solid #fbbf24;outline-offset:3px}\n' +
    '#csv-checkouts{scroll-margin-top:96px}\n' +
    '</style>\n</head>\n<body>\n' +
    header + '\n' +
    '<script>\n' +
    "if (Date.now() > Date.parse('2026-12-31T23:59:59Z')) document.documentElement.classList.add('yearend-2026-off');\n" +
    '</script>\n' +
    '<div class="yearend-2026" role="region" aria-label="Planning notice">\n' +
    '<p>Plan 2027 with real numbers: transformer data downloads from $49. <a href="?utm_campaign=yearend2026#csv-checkouts">See downloads</a></p>\n' +
    '</div>\n' +
    '<script>\n' +
    '(function () {\n' +
    "  var link = document.querySelector('.yearend-2026 a');\n" +
    '  if (!link) return;\n' +
    "  link.addEventListener('click', function (event) {\n" +
    "    var id = (link.getAttribute('href') || '').split('#')[1];\n" +
    '    var target = id && document.getElementById(id);\n' +
    '    if (!target) return;\n' +
    '    event.preventDefault();\n' +
    '    var url = new URL(window.location.href);\n' +
    "    url.searchParams.set('utm_campaign', 'yearend2026');\n" +
    '    url.hash = id;\n' +
    "    history.pushState(null, '', url.pathname + url.search + url.hash);\n" +
    "    if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');\n" +
    '    target.focus({ preventScroll: true });\n' +
    '    target.scrollIntoView();\n' +
    '  });\n' +
    '})();\n' +
    '</script>\n' +
    '<main id="main" class="csv-page">\n' +
    '<h1>Directory, tender, and award CSV downloads</h1>\n' +
    '<p>Keeping a regional CRM current? <a href="/industry-services.html#directory-updates">See monthly manufacturer directory updates</a>.</p>\n' +
    geoCite.citeThis({ title: 'TransformerPath data downloads (directory, tenders and awards CSV)', url: 'https://transformerpath.com/data.html', fact: 'Dated CSV snapshots of the TransformerPath directory, tender register and award register; each file is a snapshot on its build date, not a live feed, and rows carry their own last-verified dates.' }) +
    '<p>Three CSV exports of the registers on this site, plus a bundle of the same three files. Counts and samples below are taken from the directory index, the tender register, and the award register. The sample is the first 10 rows of each export.</p>\n' +
    '<h2>Which file do you need?</h2>\n' +
    '<ul>' +
    '<li><strong><a href="#csv_tenders">Tenders CSV — $99</a></strong>: the tender register only (' + tenders.total.toLocaleString('en-US') + ' rows; register built ' + esc(model.tenderUpdated) + '). Buyer, country, voltage, deadline, transformer scope status, source and last-verified date per row — for OEMs, component suppliers, EPCs and analysts screening procurement opportunities. <a href="/tenders.html">Check current tender status</a> before acting on a deadline.</li>' +
    '<li><strong><a href="#csv_directory">Directory CSV — $149</a></strong>: the company directory (' + directory.total.toLocaleString('en-US') + ' rows; index built ' + esc(model.directoryGenerated) + '), manufacturers plus component suppliers, labs, services and logistics — for building a supplier shortlist. <a href="/directory.html">Search companies free</a> or <a href="#directory-sample">inspect the export columns</a>.</li>' +
    '<li><strong><a href="#csv_awards">Awards CSV — $49</a></strong>: the award register only (' + awards.total.toLocaleString('en-US') + ' rows; register built ' + esc(model.awardUpdated) + '). Use it to research past contract decisions. <a href="/awards.html">Browse award records</a>.</li>' +
    '<li><strong><a href="#csv_bundle">Bundle — $249</a></strong>: all three files above together. It is not a fourth dataset and adds no extra rows.</li>' +
    '</ul>\n' +
    '<p>Each file is a snapshot of its register on the build date shown — it is not a live feed or a subscription, and rows carry their own last-verified dates. One-time checkout, no auto-renewal; refund requests within 14 days are handled under the <a href="/terms.html">Terms</a> (conditions apply).</p>\n' +
    '<noscript><p>The pay buttons run only after a click. With JavaScript off, email <a href="mailto:hello@transformerpath.com">hello@transformerpath.com</a>.</p></noscript>\n' +
    '<div class="csv-grid" id="csv-checkouts" tabindex="-1">\n' +
    card('csv_directory', 'Directory CSV', '$149', directoryBody, 'csv_directory') + '\n' +
    card('csv_tenders', 'Tenders CSV', '$99', tenderBody, 'csv_tenders') + '\n' +
    card('csv_awards', 'Awards CSV', '$49', awardBody, 'csv_awards') + '\n' +
    card('csv_bundle', 'Bundle', '$249', bundleBody, 'csv_bundle') + '\n' +
    '</div>\n' +
    regional.sectionHtml(model.regionalRows || []) + '\n' +
    '<section id="focused-data-packs"><h2>Focused data packs — interest only, not on sale</h2><p>Need only one capability vertical (for example OLTC or bushings) or tender window instead of a full register? Those slices are not products yet: there is no price and no checkout. Regional row counts are listed above from the live registers. Until a regional Payment Link exists, the full files above — Tenders $99, Directory $149, Awards $49, Bundle $249, one-time snapshots — are the purchasable options.</p></section>\n' +
    '<h2>Licence</h2>\n' +
    '<p id="csv-licence">The public directory dataset record names <a href="' + DIRECTORY_LICENCE + '">' + DIRECTORY_LICENCE + '</a> as its licence. The Terms of Use say: ' + esc(TERMS_SENTENCE) + ' Each row of these CSV files also carries this licence line: ' + esc(csv.LICENCE) + '</p>\n' +
    '<h2>Delivery</h2>\n' +
    '<p>Checkout returns to <a href="/data/download">/data/download</a>. When the server can read the Stripe session, the file is sent only after the session is paid. The link lasts 15 minutes. When that check is not configured, the file is not attached. The page says: ' + esc(csv.EMAIL_INSTEAD) + '</p>\n' +
    '<p>Questions: <a href="mailto:hello@transformerpath.com">hello@transformerpath.com</a></p>\n' +
    '</main>\n' +
    footer + '\n' +
    '<script src="/data-checkout.js" defer></script>\n' +
    '<script src="/regional-checkout.js" defer></script>\n' +
    '</body>\n</html>\n';
}

function build() {
  requireSentence('terms.html', TERMS_SENTENCE, 'terms sentence');
  requireSentence('directory.html', '"license": "' + DIRECTORY_LICENCE + '"', 'directory dataset licence');
  const directory = JSON.parse(read('data/directory-index.json'));
  const tenders = JSON.parse(read('data/tenders.json'));
  const awards = JSON.parse(read('data/awards.json'));
  function sourceDay(value) {
    const day = String(value || '').slice(0, 10);
    return /^\d{4}-\d{2}-\d{2}$/.test(day) ? day : '';
  }
  const when = [sourceDay(directory.generated), sourceDay(tenders.updated), sourceDay(awards.updated)].filter(Boolean).sort().pop();
  const manifest = csv.writeExports(csv.defaultExportDir(), when);
  const previews = {};
  csv.loadPreviews(csv.defaultExportDir()).forEach(function (preview) {
    previews[preview.key] = preview;
  });
  if (previews.directory.total !== (directory.companies || []).length) {
    throw new Error('directory preview count drifted');
  }
  if (previews.tenders.total !== (tenders.tenders || []).length) {
    throw new Error('tender preview count drifted');
  }
  if (previews.awards.total !== (awards.awards || []).length) {
    throw new Error('award preview count drifted');
  }
  const model = {
    previews: previews,
    directoryScope: manifest.directory_scope,
    directoryGenerated: String(directory.generated || '').slice(0, 10),
    tenderUpdated: String(tenders.updated || ''),
    awardUpdated: String(awards.updated || ''),
    tenderComment: tenders.$comment || '',
    awardComment: awards.$comment || '',
    evidenceNotes: directory.evidence_notes || '',
    regionalRows: regional.regionalRows(directory, tenders)
  };
  if (!model.tenderComment || !model.awardComment || !model.directoryScope) {
    throw new Error('a source description is missing');
  }
  const html = require('./lib/shadow-asset-paths').rootAbsoluteAssets(render(model));
  if (html.indexOf('buy.stripe.com') !== -1) throw new Error('sales page embedded a Payment Link');
  fs.writeFileSync(path.join(csv.repoRoot(), 'data.html'), html);
  const plansPath = path.join(csv.repoRoot(), 'data', 'csv-pay-plans.json');
  fs.writeFileSync(plansPath, JSON.stringify(pay.plansDocument(), null, 2) + '\n');
  stampPricingRows(previews.directory.total, previews.awards.total, previews.tenders.total);
  console.log('data page: directory ' + previews.directory.total +
    ', tenders ' + previews.tenders.total +
    ', awards ' + previews.awards.total);
}

/* The pricing comparison table names each file's row count. Stamp those
 * counts from the same exports the data page uses, so the pricing page
 * cannot keep an old figure (it said 2,054 rows while the file had 2,219). */
function stampPricingRows(directoryRows, awardRows, tenderRows) {
  const p = path.join(csv.repoRoot(), 'pricing.html');
  let text;
  try { text = fs.readFileSync(p, 'utf8'); } catch (e) { return; }
  const fmt = function (n) { return Number(n).toLocaleString('en-US'); };
  let next = text
    .replace(/Directory CSV \$149 \(\d[\d,]* rows\)/g, 'Directory CSV $149 (' + fmt(directoryRows) + ' rows)')
    .replace(/Awards CSV \$49 \(\d[\d,]* rows\)/g, 'Awards CSV $49 (' + fmt(awardRows) + ' rows)');
  if (Number.isFinite(Number(tenderRows))) {
    next = next.replace(
      /<span data-stat="tenders">\d[\d,]*<\/span> structured tender/,
      '<span data-stat="tenders">' + String(Number(tenderRows)) + '</span> structured tender'
    );
  }
  if (next !== text) fs.writeFileSync(p, next);
}

if (require.main === module) build();

module.exports = { build: build, TERMS_SENTENCE: TERMS_SENTENCE, DIRECTORY_LICENCE: DIRECTORY_LICENCE };
