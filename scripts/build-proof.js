#!/usr/bin/env node
/* Build proof.html + data/proof-metrics.json from repo data only.
 * Usage: node scripts/build-proof.js [YYYY-MM-DD]  (as-of date, default today Asia/Dubai)
 * Also ensures proof.html is in sitemap.xml (before counting URLs) and linked
 * from the shared footer partial. No traffic/revenue/testimonial claims. */
'use strict';
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
const { compute, renderRows } = require('../lib/proof-metrics');
const asOf = process.argv[2] || new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Dubai' });
if (!/^\d{4}-\d{2}-\d{2}$/.test(asOf)) { console.error('bad as-of date'); process.exit(1); }

/* Sitemap first so the URL count includes this page. */
const smPath = path.join(ROOT, fs.existsSync(path.join(ROOT,'sitemap-core.xml')) ? 'sitemap-core.xml' : 'sitemap.xml');
let sm = fs.readFileSync(smPath, 'utf8');
if (!sm.includes('<loc>https://transformerpath.com/proof.html</loc>')) {
  const anchor = /  <url><loc>https:\/\/transformerpath\.com\/projects\.html<\/loc><lastmod>[^<]*<\/lastmod><\/url>\n/;
  if (!anchor.test(sm)) { console.error('sitemap anchor not found'); process.exit(1); }
  sm = sm.replace(anchor, m => m + '  <url><loc>https://transformerpath.com/proof.html</loc><lastmod>' + asOf + '</lastmod></url>\n');
  fs.writeFileSync(smPath, sm);
}
const datesPath = path.join(ROOT, 'data/sitemap-content-dates.json');
try {
  const dates = JSON.parse(fs.readFileSync(datesPath, 'utf8'));
  const map = dates.pages || dates.dates || dates;
  if (map && typeof map === 'object' && !map['proof.html']) {
    map['proof.html'] = asOf;
    fs.writeFileSync(datesPath, JSON.stringify(dates, null, 2) + '\n');
  }
} catch (e) { /* sitemap builder regenerates dates; not fatal */ }

const proof = compute(ROOT, asOf);
fs.writeFileSync(path.join(ROOT, 'data/proof-metrics.json'), JSON.stringify(proof, null, 2) + '\n');
const header = fs.readFileSync(path.join(ROOT, '_partials/header.html'), 'utf8');
const footer = fs.readFileSync(path.join(ROOT, '_partials/footer.html'), 'utf8');
const html = `<!DOCTYPE html>
<html lang="en" data-theme="dark">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Proof metrics — counted from source data | TransformerPath</title>
<meta name="description" content="TransformerPath proof metrics as of ${asOf}: company records, manufacturers, Intel items, events, tenders, sitemap URLs and tests, each counted from a named source file. No traffic or revenue claims.">
<link rel="canonical" href="https://transformerpath.com/proof.html">
<meta property="og:type" content="website">
<meta property="og:site_name" content="TransformerPath">
<meta property="og:title" content="Proof metrics — counted from source data | TransformerPath">
<meta property="og:description" content="Verified dataset counts with source file and definition per metric, as of ${asOf}.">
<meta property="og:url" content="https://transformerpath.com/proof.html">
<meta property="og:image" content="https://transformerpath.com/brand/og-image.png">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" type="image/svg+xml" href="brand/favicon.svg"><link rel="icon" href="brand/favicon.ico" sizes="any">
<link rel="stylesheet" href="style.css?v=15"><link rel="manifest" href="manifest.webmanifest">
<meta name="theme-color" content="#0d1b2e">
<style>.proof-wrap{max-width:980px;margin:0 auto;padding:44px 20px 90px;overflow-x:auto}.proof-wrap h1{font-size:2rem;color:var(--ink)}.proof-wrap .lead{color:var(--muted);font-size:1.05rem;max-width:780px;line-height:1.7}.proof-wrap table{width:100%;border-collapse:collapse;margin:18px 0}.proof-wrap th,.proof-wrap td{text-align:left;padding:10px 12px;border-bottom:1px solid var(--border);color:var(--text);vertical-align:top;line-height:1.55}.proof-wrap thead th{color:var(--muted)}.proof-wrap p{color:var(--text);line-height:1.72}</style>
<link rel="stylesheet" href="tp-nav.css?v=15">
<link rel="stylesheet" href="tp-feedback.css?v=15">
</head>
<body>
${header}
<main id="main" class="proof-wrap">
<h1>Proof metrics</h1>
<p class="lead">Every number below is counted from a named file in the TransformerPath repository as of <time datetime="${asOf}">${asOf}</time>. Each row gives its source and definition so the count can be reproduced. These are dataset sizes, not audited market totals.</p>
<table>
<thead><tr><th scope="col">Metric</th><th scope="col">Count</th><th scope="col">Source file</th><th scope="col">Definition</th></tr></thead>
<tbody>
${renderRows(proof)}
</tbody>
</table>
<h2>What is not claimed</h2>
<p>No traffic, revenue, customer, testimonial or ranking figure appears on this page, because none is sourced in the datasets above. TransformerPath is vendor-neutral: payment buys labelled visibility and verification labour, never ranking, evidence or inclusion in these counts. How figures are researched and corrected is described in the <a href="methodology.html">methodology</a>.</p>
<p>Machine-readable copy: <a href="data/proof-metrics.json">data/proof-metrics.json</a>. Regenerated by <code>scripts/build-proof.js</code>; a test fails if this page no longer matches the source data.</p>
</main>
${footer}
<script src="analytics.js" defer></script>
<script src="tp-freshness.js?v=8" defer></script>
<script src="tp-feedback.js?v=8" defer></script>
</body>
</html>
`;
fs.writeFileSync(path.join(ROOT, 'proof.html'), html);
console.log('PROOF OK as_of=' + asOf + ' metrics=' + proof.metrics.length);
