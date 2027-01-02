#!/usr/bin/env node
/* build-equipment-products.js — product pages for sourced find-a-part records.
 *
 * Reads data/equipment-products.json and writes find-a-part/<slug>/index.html.
 * Specs stay as stored. A missing company listing is omitted rather than invented.
 */
'use strict';

const fs = require('fs');
const path = require('path');

const DATA = JSON.parse(fs.readFileSync('data/equipment-products.json', 'utf8'));
const PRODUCTS = DATA.products || [];

function esc(s) {
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function companyHref() {
  const slug = DATA.company && DATA.company.slug;
  if (!slug) return '';
  const candidates = [
    'accessories/' + slug + '/index.html',
    'suppliers/' + slug + '/index.html',
    'machinery/' + slug + '/index.html',
    'education/' + slug + '/index.html'
  ];
  for (let i = 0; i < candidates.length; i++) {
    if (fs.existsSync(candidates[i])) return '/' + candidates[i].replace(/index\.html$/, '');
  }
  return '';
}

function descriptionOf(product) {
  const s = String(product.description || '').replace(/\s+/g, ' ').trim();
  if (s.length < 140 || s.length > 160) {
    throw new Error(product.slug + ' description length ' + s.length);
  }
  return s;
}

function page(product, profile) {
  const title = product.name + ' | TransformerPath';
  const description = descriptionOf(product);
  const canonical = 'https://transformerpath.com/find-a-part/' + product.slug + '/';
  const specs = (product.specs || []).map(function (row) {
    return '<div><dt>' + esc(row.label) + '</dt><dd>' + esc(row.value) + '</dd></div>';
  }).join('');
  const makerLine = product.maker === product.supplier
    ? esc(product.maker) + ' · ' + esc(DATA.company.country) + ' · <strong>' + esc(product.role) + '</strong>'
    : 'Maker: ' + esc(product.maker) + ' · Supplier: ' + esc(product.supplier) + ' · ' + esc(DATA.company.country);
  const profileLink = profile
    ? ' · <a href="' + esc(profile) + '">Company listing</a>'
    : '';
  const datasheet = product.datasheet_url
    ? ' · <a href="' + esc(product.datasheet_url) + '">Official datasheet</a>'
    : '';
  const img = product.image
    ? '<p><img src="' + esc(product.image) + '" alt="' + esc(product.image_alt) + '" width="640" height="480" style="max-width:100%;height:auto;border-radius:12px;background:#000"></p>'
    : '';

  return '<!doctype html>\n<html lang="en" data-theme="dark">\n<head>\n' +
    '<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1">\n' +
    '<title>' + esc(title) + '</title>\n' +
    '<meta name="description" content="' + esc(description) + '">\n' +
    '<meta name="robots" content="index,follow">\n' +
    '<link rel="canonical" href="' + esc(canonical) + '">\n' +
    '<meta property="og:title" content="' + esc(title) + '">\n' +
    '<meta property="og:description" content="' + esc(description) + '">\n' +
    '<meta property="og:url" content="' + esc(canonical) + '">\n' +
    '<link rel="icon" type="image/svg+xml" href="/brand/favicon.svg">\n' +
    '<link rel="stylesheet" href="/style.css?v=16">\n' +
    '<link rel="stylesheet" href="/tp-nav.css?v=16">\n' +
    '<link rel="stylesheet" href="/find-a-part.css?v=2">\n' +
    '<script src="/tp-theme.js?v=15" defer></script>\n' +
    '</head>\n<body>\n' +
    '<a class="skip-link" href="#main">Skip to main content</a>\n' +
    '<header class="site-header"><div class="part-nav"><a href="/">TransformerPath</a><nav aria-label="Primary" role="navigation"><a href="/find-a-part.html">Find a part</a><a href="/directory.html">Directory</a><a href="/rfq.html">RFQ</a></nav></div></header>\n' +
    '<main id="main" class="part-main">\n' +
    '<p class="part-kicker">' + esc(product.category_label) + ' · ' + esc(product.kind) + '</p>\n' +
    '<h1>' + esc(product.name) + '</h1>\n' +
    '<p class="part-supplier">' + makerLine + '</p>\n' +
    img +
    '<p>' + esc(product.description) + '</p>\n' +
    '<h2>Key specs</h2>\n<dl class="part-specs">' + specs + '</dl>\n' +
    '<p class="part-evidence">Source checked <time datetime="2027-01-01">1 Jan 2027</time>. ' +
    '<a href="' + esc(product.source_url) + '">Official product page</a>' + datasheet + profileLink + '</p>\n' +
    '<p><a class="part-action part-primary" href="' + esc(product.source_url) + '">Open the official product page</a> ' +
    '<a class="part-action" href="/rfq.html?spec=' + encodeURIComponent(product.name) + '">Request a quote</a></p>\n' +
    '<p class="part-evidence">Published specs help you shortlist. They do not prove fit. No stock or price is verified here.</p>\n' +
    '</main>\n' +
    '<footer class="part-footer"><a href="/find-a-part.html">Find a part</a> · <a href="/rfq.html">Request a quote</a> · <a href="/privacy.html">Privacy</a></footer>\n' +
    '</body>\n</html>\n';
}

const profile = companyHref();
PRODUCTS.forEach(function (product) {
  const dir = path.join('find-a-part', product.slug);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'index.html'), page(product, profile));
});
console.log('Wrote ' + PRODUCTS.length + ' equipment product pages' + (profile ? ' linked to ' + profile : ''));
