#!/usr/bin/env node
/* tests/postiz-affiliate.test.js — one disclosed Postiz affiliate link,
 * only on for-manufacturers.html, using the jobs-page PDH Pro link pattern.
 * Run: node tests/postiz-affiliate.test.js
 */
'use strict';
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');

const URL = 'https://postiz.pro/transformer-path-team';
const page = read('for-manufacturers.html');
const linkIdx = page.indexOf('href="' + URL + '"');
assert(linkIdx !== -1, 'for-manufacturers.html links to the Postiz referral URL');
assert.strictEqual(page.split(URL).length - 1, 1, 'for-manufacturers.html has exactly one Postiz link');

const disclosureIdx = page.indexOf('Affiliate disclosure:');
assert(disclosureIdx !== -1 && disclosureIdx < linkIdx,
  'affiliate disclosure is shown before the Postiz link');
assert(page.includes('For manufacturers who schedule social posts'),
  'block is labelled for manufacturers who schedule social posts');
assert(page.includes('Postiz is a social media scheduling tool.'),
  'block names Postiz as a social media scheduling tool');
assert(page.includes('may earn a commission if you subscribe through it, at no extra cost to you'),
  'disclosure states commission on subscribe / no extra cost');
assert(page.includes('href="/affiliate-disclosure.html">affiliate disclosure</a>'),
  'disclosure links to the affiliate disclosure page');

const plansIdx = page.indexOf('See self-serve plans');
const footerIdx = page.indexOf('<footer>');
assert(plansIdx !== -1 && plansIdx < linkIdx && linkIdx < footerIdx,
  'Postiz block sits after the page content and before the site footer');

const anchor = page.slice(page.lastIndexOf('<a ', linkIdx), page.indexOf('>', linkIdx) + 1);
assert(anchor.includes('rel="sponsored nofollow noopener"'),
  'Postiz link carries rel="sponsored nofollow noopener": ' + anchor);
assert(anchor.includes('target="_blank"'), 'Postiz link opens in a new tab');
assert(anchor.includes('data-track="affiliate_click"'),
  'Postiz link uses the affiliate_click tracking pattern');
assert(anchor.includes('data-track-partner="Postiz"'), 'Postiz link tags the partner');
assert(anchor.includes('data-track-context="for_manufacturers"'), 'Postiz link tags its context');
assert(anchor.includes('data-track-sub_id="for_manufacturers_postiz"'),
  'Postiz link carries its placement sub-id');
assert(anchor.includes('data-track-placement="for_manufacturers"'),
  'Postiz link carries its placement');
assert(page.includes('>Visit Postiz</a>'), 'the outbound link text is Visit Postiz');

const block = page.slice(page.indexOf('id="postiz"'), page.indexOf('</section>', linkIdx));
const banned = new RegExp(
  '\\b' + 'nis' + 'had' + '\\b|' + 'pat' + 'hak' + '|\\b' + 'du' + 'bai' + '\\b|\\bU' + 'AE\\b',
  'i'
);
assert(!banned.test(block), 'Postiz block has no personal name and no place name');

const disclosure = read('affiliate-disclosure.html');
assert(disclosure.includes('The For Manufacturers page</b> may link to Postiz, an external social media scheduling tool, through an affiliate link.'),
  'affiliate-disclosure.html names the For Manufacturers Postiz link');
assert(!disclosure.includes(URL), 'the disclosure page does not add a second referral URL');
assert(disclosure.includes('Learn, Academy and Jobs pages</b> may link to PDH Pro'),
  'existing PDH Pro disclosure sentence stays');

function walk(dir, out) {
  for (const name of fs.readdirSync(dir)) {
    if (name === 'node_modules' || name === '.git' || name === 'dist') continue;
    const p = path.join(dir, name);
    const st = fs.statSync(p);
    if (st.isDirectory()) walk(p, out);
    else if (name.endsWith('.html')) out.push(p);
  }
  return out;
}
const hits = walk(root, []).filter((file) => read(path.relative(root, file)).includes(URL));
assert.deepStrictEqual(hits.map((file) => path.relative(root, file)), ['for-manufacturers.html'],
  'the Postiz referral URL appears on no other HTML page');

for (const absent of ['tools.html', 'learn.html', 'index.html', 'privacy.html', 'terms.html', 'jobs.html']) {
  assert(!read(absent).includes('postiz.pro'), absent + ' has no Postiz link');
}

const analytics = read('analytics.js');
assert(analytics.includes('for_manufacturers_postiz'),
  'analytics.js allowlists the Postiz affiliate sub-id');
assert(analytics.includes('learn|academy|jobs|for_manufacturers'),
  'analytics.js allowlists the For Manufacturers placement');
assert(analytics.includes('(?:learn|academy|jobs)_pdh_pro'),
  'existing PDH Pro sub-id allowlist stays');

console.log('postiz-affiliate.test.js OK');
