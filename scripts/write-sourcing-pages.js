#!/usr/bin/env node
/* Write the static TP Sourcing Desk pages from site chrome. */
'use strict';
const fs = require('fs');

const abs = (html) => html.replace(/(href|src)="(?!https?:|mailto:|tel:|#|\/|data:)([^"]+)"/g, '$1="/$2"');
const HEAD = abs(fs.readFileSync('_partials/header.html', 'utf8').trim());
const FOOT = abs(fs.readFileSync('_partials/footer.html', 'utf8').trim());

const COUNTRIES = [
  'Algeria','Argentina','Australia','Austria','Bahrain','Bangladesh','Belgium','Brazil','Bulgaria',
  'Canada','Chile','China','Colombia','Croatia','Czechia','Denmark','Egypt','Ethiopia','Finland',
  'France','Germany','Ghana','Greece','Hungary','India','Indonesia','Iraq','Ireland','Israel','Italy',
  'Japan','Jordan','Kenya','Kuwait','Malaysia','Mexico','Morocco','Netherlands','New Zealand','Nigeria',
  'Norway','Oman','Pakistan','Peru','Philippines','Poland','Portugal','Qatar','Romania','Saudi Arabia',
  'Serbia','Singapore','Slovakia','Slovenia','South Africa','South Korea','Spain','Sri Lanka','Sweden',
  'Switzerland','Tanzania','Thailand','Tunisia','Turkiye','Uganda','Ukraine','United Arab Emirates',
  'United Kingdom','USA','Vietnam','Other'
];

function page(opts) {
  return '<!DOCTYPE html>\n<html lang="en" data-theme="dark">\n<head>\n' +
    '<meta charset="UTF-8">\n<meta name="viewport" content="width=device-width, initial-scale=1.0">\n' +
    '<title>' + opts.title + '</title>\n' +
    '<meta name="description" content="' + opts.description + '">\n' +
    '<link rel="canonical" href="' + opts.canonical + '">\n' +
    (opts.noindex ? '<meta name="robots" content="noindex, nofollow">\n' : '<meta name="robots" content="index,follow">\n') +
    '<meta property="og:type" content="website">\n<meta property="og:site_name" content="TransformerPath">\n' +
    '<meta property="og:title" content="' + opts.title + '">\n' +
    '<meta property="og:description" content="' + opts.description + '">\n' +
    '<meta property="og:url" content="' + opts.canonical + '">\n' +
    '<meta property="og:image" content="https://transformerpath.com/brand/og-image.png">\n' +
    '<link rel="stylesheet" href="/style.css?v=16">\n<link rel="stylesheet" href="/tp-nav.css?v=16">\n' +
    '<link rel="icon" type="image/svg+xml" href="/brand/favicon.svg">\n' +
    '<style>\n' + opts.css + '\n</style>\n</head>\n<body>\n' + HEAD + '\n' +
    '<main id="main" tabindex="-1" class="sd-wrap">\n' + opts.body + '\n</main>\n' + FOOT +
    '\n' + (opts.script || '') +
    '<script src="/analytics.js?v=2" defer></script>\n</body>\n</html>\n';
}

const css = '.sd-wrap{max-width:860px;margin:0 auto;padding:40px 20px 88px}' +
  '.sd-wrap h1{font-size:2rem;color:var(--ink);margin:0 0 10px}' +
  '.sd-lead{color:var(--text);line-height:1.6}' +
  '.sd-note{color:var(--muted);font-size:.88rem;line-height:1.5}' +
  '.sd-line{border:1px solid var(--border);border-radius:12px;padding:14px;margin:0 0 12px}' +
  '.sd-line label,.sd-wrap label{display:flex;flex-direction:column;gap:4px;font-size:.86rem;font-weight:700;margin:0 0 10px}' +
  '.sd-wrap input,.sd-wrap select,.sd-wrap textarea{width:100%;box-sizing:border-box;font:inherit;padding:10px;border:1px solid var(--border);border-radius:8px;background:var(--card);color:var(--text)}' +
  '.sd-hp{position:absolute;left:-10000px;width:1px;height:1px;overflow:hidden}' +
  '.sd-match{border:1px solid var(--border);border-radius:12px;padding:14px;margin:12px 0}' +
  '.sd-match h2{margin:0 0 8px;font-size:1.1rem}';

const countryOpts = COUNTRIES.map(function (c) {
  return '<option value="' + c + '">' + c + '</option>';
}).join('');

fs.mkdirSync('sourcing/suppliers', { recursive: true });

fs.writeFileSync('sourcing/index.html', page({
  title: 'TP Sourcing Desk | TransformerPath',
  description: 'Post one mixed transformer accessory RFQ with a nameplate photo or drawing. TransformerPath stores it for review and lists matching directory suppliers.',
  canonical: 'https://transformerpath.com/sourcing/',
  css: css,
  body:
    '<p class="sd-note"><a href="/">Home</a> › <a href="/accessories.html">Accessories</a> › Sourcing Desk</p>\n' +
    '<h1>TP Sourcing Desk</h1>\n' +
    '<p class="sd-lead">Post one mixed request for transformer accessories. Add several line items, attach a nameplate photo or drawing, and give a delivery country and email. The first quote request is free for buyers.</p>\n' +
    '<p class="sd-note">TransformerPath stores the request for review. It does not email suppliers from this form, and buyer contact details are never published. Matching lists directory names and listing links only. A listing is not a quote or a product approval.</p>\n' +
    '<form id="sd-form" name="sourcing-rfq" method="POST" action="/sourcing/" enctype="multipart/form-data" data-netlify="true" data-netlify-honeypot="bot-field">\n' +
    '<input type="hidden" name="form-name" value="sourcing-rfq">\n' +
    '<input type="hidden" name="line_items" id="sd-line-items" value="">\n' +
    '<p class="sd-hp"><label>Leave empty <input name="bot-field" tabindex="-1" autocomplete="off"></label></p>\n' +
    '<div id="sd-lines"></div>\n' +
    '<p><button type="button" class="btn btn-outline btn-sm" id="sd-add">Add a line item</button></p>\n' +
    '<label>Delivery country <select id="sd-country" name="country" required><option value="">Select a country</option>' + countryOpts + '</select></label>\n' +
    '<label>Email <input id="sd-email" name="email" type="email" required maxlength="160" autocomplete="email"></label>\n' +
    '<label>Company (optional) <input name="company" type="text" maxlength="160" autocomplete="organization"></label>\n' +
    '<label>Nameplate photo or drawing (JPEG, PNG, WebP or PDF, 5 MB max) <input id="sd-file" name="attachment" type="file" accept=".jpg,.jpeg,.png,.webp,.pdf,image/jpeg,image/png,image/webp,application/pdf"></label>\n' +
    '<label>Notes (optional) <textarea name="notes" maxlength="2000" rows="4"></textarea></label>\n' +
    '<p><button class="btn btn-amber" id="sd-send" type="submit">Submit RFQ for review</button></p>\n' +
    '</form>\n' +
    '<p class="sd-note">Your request is reviewed by TransformerPath and shared only with selected suppliers or service providers relevant to your delivery country.</p>\n' +
    '<p id="sd-status" class="sd-note" role="status"></p>\n' +
    '<div id="sd-matches"></div>\n' +
    '<p class="sd-note">Listed accessory suppliers can open <a href="/sourcing/suppliers/">sourcing RFQ teasers</a>. Full matched RFQs, when available, are held for Verified suppliers after review.</p>',
  script: '<script src="/sourcing/sourcing.js" defer></script>\n'
}));

fs.writeFileSync('sourcing/suppliers/index.html', page({
  title: 'Sourcing RFQ teasers | TransformerPath',
  description: 'Masked transformer accessory RFQ teasers for listed suppliers. Unverified listings see part type, quantity band and region only, with a Verified upgrade.',
  canonical: 'https://transformerpath.com/sourcing/suppliers/',
  css: css,
  body:
    '<p class="sd-note"><a href="/sourcing/">Sourcing Desk</a> › Supplier teasers</p>\n' +
    '<h1>Sourcing RFQ teasers</h1>\n' +
    '<p class="sd-lead">Unverified listed suppliers see a masked teaser: part type, quantity band and region. Buyer identity is not shown. Verified suppliers receive the full matched RFQ after review, when a matching request is available.</p>\n' +
    '<p class="sd-note">No number of leads is promised. Email to suppliers is a later manual step after review. Nothing on this page is sent automatically.</p>\n' +
    '<div id="sd-teasers"><p class="sd-note">Loading teasers…</p></div>\n' +
    '<p><a class="btn btn-amber" href="/verified.html">Get Verified to receive this RFQ</a></p>',
  script: '<script src="/sourcing/teasers.js" defer></script>\n'
}));

fs.writeFileSync('admin/sourcing-review.html', '<!DOCTYPE html>\n<html lang="en" data-theme="dark">\n<head>\n' +
  '<meta charset="UTF-8">\n<meta name="viewport" content="width=device-width, initial-scale=1.0">\n' +
  '<title>Sourcing RFQ review | TransformerPath</title>\n' +
  '<meta name="description" content="Review queue for mixed transformer accessory RFQs. Requests stay stored for review and are not emailed to suppliers from this admin review page.">\n' +
  '<meta name="robots" content="noindex, nofollow">\n' +
  '<link rel="canonical" href="https://transformerpath.com/admin/sourcing-review.html">\n' +
  '<link rel="stylesheet" href="/style.css?v=16">\n</head>\n<body>\n' +
  '<main id="main" class="sd-wrap" style="max-width:860px;margin:0 auto;padding:40px 20px">\n' +
  '<h1>Sourcing RFQ review</h1>\n' +
  '<p>Intake is the Netlify form <code>sourcing-rfq</code>. Submissions stay in Netlify Forms until they are reviewed. This page does not email suppliers.</p>\n' +
  '<ol>\n<li>Open Netlify Forms and export <code>sourcing-rfq</code> as JSON.</li>\n' +
  '<li>Run <code>node scripts/export-sourcing-queue.js path/to/export.json</code>.</li>\n' +
  '<li>The script writes a private queue, masked teasers, and Verified packets under <code>_private/sourcing-queue/</code>.</li>\n' +
  '<li>Sending a full RFQ to a Verified supplier is a later manual step after review.</li>\n</ol>\n' +
  '<p>Unverified listed suppliers see only part type, quantity band and region. Buyer email and company stay off public pages.</p>\n' +
  '<p><a href="/admin.html">Admin</a> · <a href="/sourcing/">Sourcing Desk</a></p>\n' +
  '</main>\n</body>\n</html>\n');

console.log('wrote sourcing pages');
