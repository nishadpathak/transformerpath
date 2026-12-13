#!/usr/bin/env node
/* tests/affiliate-consistency.test.js — public affiliate links keep
 * sponsored + nofollow + noopener and affiliate_click, and the GA4
 * allowlist keeps transfer, car, KKday, PandaDoc and Volza.
 * Run: node tests/affiliate-consistency.test.js
 */
'use strict';
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const root = path.join(__dirname, '..');
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');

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

const anchorRe = /<a\b[^>]*>/gi;
const links = [];
for (const file of walk(root, [])) {
  const html = fs.readFileSync(file, 'utf8');
  let match;
  while ((match = anchorRe.exec(html))) {
    const anchor = match[0];
    if (!anchor.includes('data-track="affiliate_click"')) continue;
    const rel = (anchor.match(/\brel="([^"]*)"/) || [])[1] || '';
    const tokens = rel.split(/\s+/);
    const relPath = path.relative(root, file);
    for (const token of ['sponsored', 'nofollow', 'noopener']) {
      assert(tokens.includes(token), relPath + ' affiliate link is missing rel ' + token + ': ' + anchor);
    }
    const sub = (anchor.match(/data-track-sub_id="([^"]*)"/) || [])[1] || '';
    const placement = (anchor.match(/data-track-placement="([^"]*)"/) || [])[1] || '';
    assert(sub, relPath + ' affiliate link has no sub_id');
    assert(placement, relPath + ' affiliate link has no placement');
    links.push({ file: relPath, sub, placement });
  }
}
assert(links.length > 0, 'public HTML has affiliate_click links');

function ga4Page() {
  const listeners = new Map();
  const document = {
    referrer: '',
    querySelector: () => null,
    querySelectorAll: () => [],
    getElementById: () => null,
    body: { innerText: '' },
    createElement: (tag) => ({ tag, setAttribute(key, value) { this[key] = value; } }),
    head: { appendChild() {} },
    addEventListener(type, fn) {
      (listeners.get('d:' + type) || listeners.set('d:' + type, []).get('d:' + type)).push(fn);
    }
  };
  const location = new URL('https://transformerpath.com/for-manufacturers.html');
  const context = {
    document, location, URL, URLSearchParams, Date,
    localStorage: { getItem(key) { return key === 'tp-cookie-consent' ? 'accepted' : null; } },
    addEventListener(type, fn) {
      (listeners.get(type) || listeners.set(type, []).get(type)).push(fn);
    }
  };
  context.window = context;
  vm.runInContext(read('analytics.js'), vm.createContext(context));
  for (const fn of listeners.get('d:DOMContentLoaded') || []) fn();
  return context;
}

function clickProps(site, sub, placement) {
  site.TP_EVENT('affiliate_click', { sub_id: sub, placement: placement });
  const events = (site.dataLayer || []).filter((row) => row[0] === 'event' && row[1] === 'affiliate_click');
  return JSON.parse(JSON.stringify(events[events.length - 1][2]));
}

const site = ga4Page();

for (const row of links) {
  if (row.placement !== 'transfer' && row.placement !== 'car' && row.placement !== 'activities') continue;
  const props = clickProps(site, row.sub, row.placement);
  assert.strictEqual(props.sub_id, row.sub, row.file + ' sub_id dropped: ' + row.sub);
  assert.strictEqual(props.placement, row.placement, row.file + ' placement dropped: ' + row.placement);
}

const kept = [
  ['event_powergen_international_2027_transfer', 'transfer'],
  ['event_powergen_international_2027_car', 'car'],
  ['event_cired_2027_kkday', 'kkday'],
  ['event_cired_2027_activities', 'activities'],
  ['for_manufacturers_pandadoc', 'for_manufacturers'],
  ['for_manufacturers_volza', 'for_manufacturers'],
  ['for_manufacturers_postiz', 'for_manufacturers'],
  ['event_wetex_hotel', 'hotel'],
  ['learn_pdh_pro', 'learn']
];
for (const [sub, placement] of kept) {
  const props = clickProps(site, sub, placement);
  assert.strictEqual(props.sub_id, sub, 'allowlist dropped ' + sub);
  assert.strictEqual(props.placement, placement, 'allowlist dropped placement ' + placement);
}

const visitor = clickProps(site, 'event_visitor123456_hotel', 'unknown');
assert.deepStrictEqual(visitor, {}, 'a 5-digit visitor sub_id and an unknown placement stay dropped');
const airhelp = clickProps(site, 'trip_construction_guide_airhelp', 'airhelp');
assert.deepStrictEqual(airhelp, {}, 'airhelp stays outside the affiliate allowlist');

const PANDADOC = 'https://signup.pandadoc.com/?utm_medium=Affiliate&utm_campaign=Affiliate&eid=WvfuAx';
const VOLZA = 'https://partner.volza.com/6y5tvwy37q2d';
const page = read('for-manufacturers.html');

function section(id) {
  const start = page.indexOf('id="' + id + '"');
  assert(start !== -1, 'missing #' + id);
  const end = page.indexOf('</section>', start);
  return page.slice(start, end);
}

function hrefOf(anchor) {
  return (anchor.match(/href="([^"]*)"/) || [])[1].replace(/&amp;/g, '&');
}

const programmes = [
  ['pandadoc', 'PandaDoc', 'for_manufacturers_pandadoc', PANDADOC, 'Visit PandaDoc',
    'PandaDoc is a tool for quotes, technical proposals, and sales documents.'],
  ['volza', 'Volza', 'for_manufacturers_volza', VOLZA, 'Visit Volza',
    'Volza is a tool for global transformer and component export-import shipment demand.']
];
for (const [id, partner, sub, url, label, blurb] of programmes) {
  const block = section(id);
  assert(block.includes(blurb), id + ' card describes the tool');
  const href = url.replace(/&/g, '&amp;');
  const disclosureIdx = block.indexOf('Affiliate disclosure:');
  const linkIdx = block.indexOf(href);
  assert(disclosureIdx !== -1 && linkIdx !== -1 && disclosureIdx < linkIdx,
    id + ' shows the affiliate disclosure before the link');
  assert(block.includes('may earn a commission if you subscribe through it, at no extra cost to you'),
    id + ' disclosure states commission on subscribe / no extra cost');
  const anchor = block.slice(block.lastIndexOf('<a ', linkIdx), block.indexOf('>', linkIdx) + 1);
  assert.strictEqual(hrefOf(anchor), url, id + ' uses the verified affiliate URL');
  assert(anchor.includes('rel="sponsored nofollow noopener"'), id + ' link rel');
  assert(anchor.includes('target="_blank"'), id + ' link opens in a new tab');
  assert(anchor.includes('data-track="affiliate_click"'), id + ' tracks affiliate_click');
  assert(anchor.includes('data-track-partner="' + partner + '"'), id + ' tags the partner');
  assert(anchor.includes('data-track-sub_id="' + sub + '"'), id + ' tags the sub_id');
  assert(anchor.includes('data-track-placement="for_manufacturers"'), id + ' tags the placement');
  assert(block.includes('>' + label + '</a>'), id + ' button text');
  assert(!/official partner|\bsponsored\b/i.test(block.replace(/\srel="[^"]*"/g, '')),
    id + ' makes no official-partner or sponsored claim');
  const banned = new RegExp('\\b' + 'nis' + 'had' + '\\b|' + 'pat' + 'hak' + '|\\b' + 'du' + 'bai' + '\\b|\\bU' + 'AE\\b', 'i');
  assert(!banned.test(block), id + ' block has no personal name and no place name');
}

assert(page.includes('>Visit Postiz</a>'), 'the Postiz button text is unchanged');
assert.strictEqual(page.split(PANDADOC.replace(/&/g, '&amp;')).length - 1, 1, 'one PandaDoc link');
assert.strictEqual(page.split(VOLZA).length - 1, 1, 'one Volza link');

const disclosure = read('affiliate-disclosure.html');
assert(disclosure.includes('The For Manufacturers page</b> may link to PandaDoc, an external tool for quotes, technical proposals and sales documents, through an affiliate link.'),
  'affiliate-disclosure.html names the For Manufacturers PandaDoc link');
assert(disclosure.includes('The For Manufacturers page</b> may link to Volza, an external tool for global transformer and component export-import shipment demand, through an affiliate link.'),
  'affiliate-disclosure.html names the For Manufacturers Volza link');
assert(disclosure.includes('The For Manufacturers page</b> may link to Postiz, an external social media scheduling tool, through an affiliate link.'),
  'the Postiz disclosure sentence stays');
assert(!disclosure.includes(PANDADOC) && !disclosure.includes('signup.pandadoc.com'),
  'the disclosure page does not repeat the PandaDoc referral URL');
assert(!disclosure.includes(VOLZA),
  'the disclosure page does not repeat the Volza referral URL');

console.log('affiliate-consistency.test.js OK');
