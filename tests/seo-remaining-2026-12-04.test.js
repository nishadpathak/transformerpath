#!/usr/bin/env node
/* Remaining 4 Dec SEO fixes: word-boundary metas, titles, aliases, calendar names.
 * Does not fill application or China FAQ answers. */
'use strict';
const fs = require('fs');
const path = require('path');
const assert = require('assert');
const { collapse, uncutDescription, fitWindow } = require('../lib/seo-fit');
const seoHtml = require('../lib/seo-html');
function decodeAttr(s) {
  return String(s || '').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>');
}
const { permanentMap } = require('../lib/site-redirects');
const catalog = require('../lib/seo-catalog');

const root = path.join(__dirname, '..');
let failed = 0;
function check(label, pass, detail) {
  if (pass) console.log('  PASS  ' + label);
  else {
    failed++;
    console.error('  FAIL  ' + label + (detail ? ' :: ' + detail : ''));
  }
}

const cut = 'Step-up, dry-type and compact distribution transformers, plus M';
const full = 'Step-up, dry-type and compact distribution transformers, plus MV switchgear and solid-state concepts.';
const restored = uncutDescription(cut, full);
check('mid-word meta is replaced by the full sentence', restored === collapse(full), restored);
const fitted = fitWindow(restored, 140, 160, []);
check('fitted description does not end mid-word', !fitted.endsWith('plus M') && /[.!?…]$/.test(fitted) || fitted.split(' ').pop().length > 1, fitted);

const map = permanentMap(root);
const slugs = ['bess', 'cement-industrial', 'data-centres', 'hvdc', 'mining-metals', 'offshore-wind', 'oil-gas', 'railways', 'renewables', 'solar', 'utilities-grid'];
slugs.forEach(function (slug) {
  check(slug + ' slash alias 301s to the html page', map.get('/applications/' + slug + '/') === '/applications/' + slug + '.html');
  check(slug + ' bare alias 301s to the html page', map.get('/applications/' + slug) === '/applications/' + slug + '.html');
});
check('applications hub slash 301s', map.get('/applications/') === '/applications.html');
check('US data-centers spelling 301s', map.get('/applications/data-centers.html') === '/applications/data-centres.html' && map.get('/applications/data-centers/') === '/applications/data-centres.html');
check('buy-early.html 301s to the directory', map.get('/buy-early.html') === '/buy-early/');
check('duty-checker.html 301s to the directory', map.get('/tools/duty-checker.html') === '/tools/duty-checker/');
check('china.html 301s to the directory', map.get('/markets/china.html') === '/markets/china/');
check('privacy alias stays a 301', map.get('/privacy/') === '/privacy.html' && map.get('/terms/') === '/terms.html');
check('/rfq/ 301s to the rfq page', map.get('/rfq/') === '/rfq.html' && map.get('/rfq') === '/rfq.html');
check('/tenders/ 301s to the tender board', map.get('/tenders/') === '/tenders.html' && map.get('/tenders') === '/tenders.html');
check('/pricing/ 301s to the pricing page', map.get('/pricing/') === '/pricing.html' && map.get('/pricing') === '/pricing.html');
const redirects = fs.readFileSync(path.join(root, '_redirects'), 'utf8');
check('privacy slash redirect is forced', /\/privacy\/\s+\/privacy\.html\s+301!/.test(redirects));
check('terms slash redirect is forced', /\/terms\/\s+\/terms\.html\s+301!/.test(redirects));

slugs.forEach(function (slug) {
  const html = fs.readFileSync(path.join(root, 'applications', slug + '.html'), 'utf8');
  check(slug + ' stylesheet is root-relative', html.indexOf('href="/style.css') !== -1 && html.indexOf('href="../style.css') === -1 && html.indexOf('href="/tp-nav.css') !== -1);
});

const china = fs.readFileSync(path.join(root, 'markets/china/index.html'), 'utf8');
check('China H1 has no flag', /<h1>Transformer industry in China<\/h1>/.test(china) && china.indexOf('🇨🇳') === -1);
check('China meta names SGCC and does not end on St', /SGCC and CSG/.test(china) && !/transmission system\. St"/.test(china));

const events = fs.readFileSync(path.join(root, 'events.html'), 'utf8');
check('events title no longer says global calendar', events.indexOf('global calendar') === -1 && /Transformer industry events calendar \| TransformerPath/.test(events));
check('calendar download uses a filename', events.indexOf('download="${icsDownloadName(ev)}"') !== -1 && events.indexOf('href="${rootHref(icsHref(ev))}" download ') === -1);

const home = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
check('home H1 names intelligence', /<h1>Transformer industry intelligence, supplier directory and tenders<\/h1>/.test(home));
check('home keeps the old sentence', /Find suppliers, track tenders and learn transformer design\./.test(home));

const duty = fs.readFileSync(path.join(root, 'tools/duty-checker/index.html'), 'utf8');
check('duty H1 matches the estimator title', /<h1[^>]*>EU core-duty estimator for transformers<\/h1>/.test(duty));
check('duty page links the grid-equipment guide and buy-early', duty.indexOf('href="/guides/us-eu-grid-equipment/"') !== -1 && duty.indexOf('href="/buy-early/"') !== -1);

const rfq = fs.readFileSync(path.join(root, 'rfq.html'), 'utf8');
check('RFQ H1 names the submission', /<h1>Submit a transformer RFQ for review and supplier matching<\/h1>/.test(rfq));
check('RFQ links the inquiry guide', rfq.indexOf('href="/guides/transformer-inquiry/"') !== -1);

const apps = fs.readFileSync(path.join(root, 'applications.html'), 'utf8');
check('applications hub has an intro', /Each guide covers the duty/.test(apps));
check('applications hub meta has no ellipsis', /with buyer guides and suppliers\./.test(apps) && apps.indexOf('suppliers…') === -1);

const cat = catalog.create();
function draftOf(rel) {
  const file = path.join(root, rel);
  return catalog.draft(rel, fs.readFileSync(file, 'utf8'), cat);
}
const expect = {
  'directory.html': {
    title: 'Transformer Directory: 999 Manufacturers, Labs & Suppliers | TransformerPath',
    description: 'The transformer industry directory lists makers, labs, repair firms and logistics, with sourced records and an RFQ path. No scores or rankings are applied.'
  },
  'events.html': { title: 'Transformer industry events calendar | TransformerPath' },
  'verified.html': { title: 'Supplier verification | TransformerPath' },
  'manufacturers.html': { title: 'Transformer Manufacturers Directory | TransformerPath' },
  'tenders.html': {
    description: 'Open transformer bids sorted by close time, each with a verified official notice link. TransformerPath does not host bid documents. Past closes leave the list.'
  },
  'applications/data-centres.html': {
    description: 'Dry-type, ester-filled and compact transformers for hyperscale and AI campuses, with evidenced suppliers, lead-time notes and a free RFQ path.'
  },
  'markets/china/index.html': {
    description: 'China transformer suppliers, SGCC and CSG grid context, HS 8504 trade figures and sourced manufacturer records. Tenders listed when a verified notice exists.'
  },
  'markets/usa/index.html': {
    description: 'US transformer market: grid hardening, renewables, data-centre load and ageing assets, plus sourced manufacturers, projects and open tenders.'
  },
  'applications.html': {
    description: 'Transformer requirements by industry — data centres, renewables, mining, oil and gas, railways, utilities and industrial — with buyer guides and suppliers.'
  },
  'rfq.html': { title: 'RFQ Board — Buyers Meet Makers | TransformerPath' }
};
Object.keys(expect).forEach(function (rel) {
  const draft = draftOf(rel);
  const want = expect[rel];
  if (want.title) check(rel + ' title', draft.draftTitle === want.title, draft.draftTitle);
  if (want.description) {
    check(rel + ' description', draft.draftDesc === want.description, draft.draftDesc);
    check(rel + ' description length', want.description.length >= 140 && want.description.length <= 160, String(want.description.length));
    check(rel + ' description has no city timezone', !/Dubai|UAE/.test(want.description));
  }
});

const markets = fs.readdirSync(path.join(root, 'markets')).filter(function (name) {
  return fs.existsSync(path.join(root, 'markets', name, 'index.html'));
});
let mid = 0;
markets.concat(slugs.map(function (slug) { return 'applications/' + slug + '.html'; })).forEach(function (name) {
  const rel = name.indexOf('/') === -1 ? ('markets/' + name + '/index.html') : name;
  const draft = draftOf(rel);
  const fittedDesc = fitWindow(draft.draftDesc, 140, 160, [' Published by TransformerPath.', ' For the transformer industry.']);
  const lead = (fs.readFileSync(path.join(root, rel), 'utf8').match(/<p\b[^>]*class=["'][^"']*\blead\b[^"']*["'][^>]*>([\s\S]*?)<\/p>/i) || [])[1] || '';
  const plain = collapse(lead.replace(/<[^>]+>/g, ' '));
  const desc = collapse(fittedDesc).replace(/…$/, '');
  if (plain.indexOf(desc) === 0 && desc.length < plain.length && /[A-Za-z0-9]/.test(plain.charAt(desc.length))) mid++;
});
check('market and application drafts do not stay mid-word', mid === 0, String(mid));

let schemaMismatch = 0;
markets.forEach(function (name) {
  const rel = 'markets/' + name + '/index.html';
  const html = fs.readFileSync(path.join(root, rel), 'utf8');
  const meta = decodeAttr((html.match(/<meta name="description" content="([^"]*)"/) || [])[1] || '');
  const blocks = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g) || [];
  blocks.forEach(function (block) {
    const body = block.replace(/^<script[^>]*>/, '').replace(/<\/script>$/, '');
    let data;
    try { data = JSON.parse(body); } catch (e) { return; }
    if (!data || data['@type'] !== 'WebPage') return;
    if (data.description !== meta) schemaMismatch++;
    const lead = collapse(decodeAttr(((html.match(/<p\b[^>]*class=["'][^"']*\blead\b[^"']*["'][^>]*>([\s\S]*?)<\/p>/i) || [])[1] || '').replace(/<[^>]+>/g, ' ')));
    if (uncutDescription(data.description, lead) !== collapse(data.description)) schemaMismatch++;
  });
});
check('market JSON-LD descriptions match the meta and stay on a word', schemaMismatch === 0, String(schemaMismatch));

function webPageDescription(html) {
  const blocks = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g) || [];
  let found = '';
  blocks.forEach(function (block) {
    const body = block.replace(/^<script[^>]*>/, '').replace(/<\/script>$/, '');
    let data;
    try { data = JSON.parse(body); } catch (e) { return; }
    if (data && data['@type'] === 'WebPage' && data.description) found = data.description;
  });
  return found;
}
function fittedMeta(rel) {
  const draft = draftOf(rel);
  return fitWindow(draft.draftDesc, 140, 160, draft.padsDesc);
}
const mismatched = ['argentina', 'austria', 'brazil', 'bulgaria', 'canada', 'chile', 'colombia', 'czechia', 'egypt', 'finland', 'france', 'germany', 'india', 'indonesia', 'italy', 'japan', 'kuwait', 'mexico', 'netherlands', 'nigeria', 'norway', 'pakistan', 'peru', 'poland', 'romania', 'saudi-arabia', 'south-africa', 'south-korea', 'spain', 'sweden', 'taiwan', 'thailand', 'turkiye', 'uae', 'united-kingdom', 'uzbekistan', 'venezuela', 'vietnam'];
let jsonLdGaps = 0;
mismatched.forEach(function (name) {
  const rel = 'markets/' + name + '/index.html';
  const raw = fs.readFileSync(path.join(root, rel), 'utf8');
  const fitted = fittedMeta(rel);
  const published = seoHtml.syncWebPageDescription(raw, fitted);
  const ld = webPageDescription(published);
  if (ld !== fitted || fitted.length < 140 || fitted.length > 160) jsonLdGaps++;
  if (name === 'germany' && (!/power…$/.test(fitted) || ld !== fitted)) jsonLdGaps++;
});
check('fitted market JSON-LD matches the meta, including the ellipsis', jsonLdGaps === 0, String(jsonLdGaps));
['china', 'usa'].forEach(function (name) {
  const rel = 'markets/' + name + '/index.html';
  const raw = fs.readFileSync(path.join(root, rel), 'utf8');
  const fitted = fittedMeta(rel);
  const ld = webPageDescription(seoHtml.syncWebPageDescription(raw, fitted));
  check(name + ' JSON-LD stays the complete meta', ld === fitted && /\.$/.test(fitted) && fitted.indexOf('…') === -1, fitted);
});
['australia', 'europe', 'gcc', 'north-america', 'south-america'].forEach(function (name) {
  const rel = 'markets/' + name + '/index.html';
  const file = path.join(root, rel);
  if (!fs.existsSync(file)) return;
  const raw = fs.readFileSync(file, 'utf8');
  check(name + ' hub has no WebPage JSON-LD', webPageDescription(raw) === '' && webPageDescription(seoHtml.syncWebPageDescription(raw, 'unused')) === '');
});
let appGaps = 0;
slugs.forEach(function (slug) {
  const rel = 'applications/' + slug + '.html';
  const raw = fs.readFileSync(path.join(root, rel), 'utf8');
  if (!webPageDescription(raw)) return;
  const fitted = fittedMeta(rel);
  const ld = webPageDescription(seoHtml.syncWebPageDescription(raw, fitted));
  if (ld !== fitted) appGaps++;
});
check('application WebPage JSON-LD matches the fitted meta', appGaps === 0, String(appGaps));

if (failed) {
  console.error('SEO REMAINING CHECKS FAILED (' + failed + ')');
  process.exit(1);
}
console.log('SEO REMAINING CHECKS OK');
