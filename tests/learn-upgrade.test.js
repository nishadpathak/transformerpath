#!/usr/bin/env node
/* Additive TP Learn upgrade: numbered core path, four on-demand modules,
 * and a factory build reading. Existing Learn sections stay in place.
 * Run: node tests/learn-upgrade.test.js
 */
'use strict';
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');
let failed = 0;
function check(cond, msg) {
  if (!cond) { failed++; console.error('FAIL ' + msg); }
  else console.log('ok ' + msg);
}

const learn = read('learn.html');
const kept = [
  'id="free-modules"',
  'id="design-curriculum"',
  'id="learning-tools"',
  'id="learning-plans"',
  'id="series-path"',
  'id="pdh-pro"',
  'id="learnBriefForm"',
  'href="/learn/factory-path/"',
  'href="/learn/installation-path/"',
  'href="/learn/repair-path/"',
  'href="/learn/insulation-assembly/"',
  'href="/learn/factory-path/fat/"',
  'href="/learn/design/module-1/"',
  'href="/engineer-track/module-3.html#field-diagnostics-visuals"',
  'href="/engineer-track/module-3.html#seven-diagnostic-tests"',
  'href="/checkout/?product=learning"',
  'href="/checkout/?product=engineering_pro"',
  'href="/checkout/?product=engineering_team"',
  '$199 one-time payment · 12 months access',
  '$599 one-time payment · 12 months access',
  '$1,999 one-time payment · 12 months access',
  'No confirmation email is sent for this form',
  'Affiliate disclosure:',
];
kept.forEach((s) => check(learn.includes(s), 'learn.html still has ' + s));
for (let n = 0; n <= 22; n++) {
  const href = n === 0 || n > 0
    ? '/learn/volume-' + n + '/module-1/'
    : '';
  check(learn.includes('href="' + href + '"'), 'learn.html still links ' + href);
}
check(learn.includes('href="/learn/design/module-1/"'), 'learn.html still links the design module');
check(learn.indexOf('id="series-path"') > learn.indexOf('id="learning-plans"'), 'series path stays below the plans');
check(learn.indexOf('id="core-path"') < learn.indexOf('id="learning-plans"'), 'core path is an added section above the plans');
check(learn.includes('id="on-demand-modules"'), 'learn.html links the on-demand modules');
check(learn.includes('href="/learn/core-path/"'), 'learn.html links the core path');
check(learn.includes('href="/learn/on-demand/moisture-in-insulation/"'), 'hub links moisture');
check(learn.includes('href="/learn/on-demand/cleanliness-contamination/"'), 'hub links cleanliness');
check(learn.includes('href="/learn/on-demand/thermal-class/"'), 'hub links thermal class');
check(learn.includes('href="/learn/on-demand/hidden-problems/"'), 'hub links hidden problems');
check(learn.includes('href="/learn/factory-path/how-factories-build/"'), 'hub links the factory reading');

const levels = [...learn.matchAll(/<h([1-6])[\s>]/g)].map((m) => Number(m[1]));
const skips = levels.some((lvl, i) => i > 0 && lvl > levels[i - 1] + 1);
check(levels.filter((l) => l === 1).length === 1 && !skips, 'learn.html keeps a single h1 and does not skip heading levels');

const factory = read('learn/factory-path/index.html');
['station-materials', 'station-winding', 'station-insulation', 'station-tank', 'station-fat', 'station-handover',
  'href="/learn/factory-path/materials/"', 'href="/learn/factory-path/winding/"', 'href="/learn/insulation-assembly/"',
  'href="/learn/factory-path/tank/"', 'href="/learn/factory-path/fat/"', 'href="/learn/factory-path/handover/"',
  'max="6"', 'id="how-built"', 'href="/learn/factory-path/how-factories-build/"'
].forEach((s) => check(factory.includes(s), 'factory path keeps ' + s));

const modules = [
  ['learn/on-demand/moisture-in-insulation/index.html', 'Moisture in Transformer Insulation | TransformerPath', ['paper', 'parts per million', 'breather']],
  ['learn/on-demand/cleanliness-contamination/index.html', 'Cleanliness and Contamination Control | TransformerPath', ['breakdown voltage', 'fiber', 'ISO 4406']],
  ['learn/on-demand/thermal-class/index.html', 'Thermal Class of Transformer Insulation | TransformerPath', ['IEC 60085', '98', 'enamel']],
  ['learn/on-demand/hidden-problems/index.html', 'Hidden Problems and Field Failures | TransformerPath', ['IS 1180', 'off-circuit', 'haddi', 'air clearance', 'split-core', '5P20', 'glass']],
  ['learn/factory-path/how-factories-build/index.html', 'How Factories Build a Transformer | TransformerPath', ['vapour-phase', 'transposition', 'IEC 60076-1']],
];

const banned = new RegExp(
  ['web' + 'inar', 'consult' + 'ing', 'master' + 'class', 'book a call', 'live training',
    'weid' + 'mann', '\\bd' + 'ubai\\b', '\\bu' + 'ae\\b', 'united arab emirates'].join('|'),
  'i'
);
const ownerName = new RegExp('\\b' + 'nis' + 'had' + '\\b|' + 'pat' + 'hak', 'i');

function wordsIn(html, id) {
  const m = html.match(new RegExp('<article id="' + id + '"[\\s\\S]*?</article>'));
  if (!m) return 0;
  return m[0].replace(/<[^>]+>/g, ' ').split(/\s+/).filter(Boolean).length;
}

modules.forEach(([rel, title, phrases]) => {
  const html = read(rel);
  const desc = (html.match(/<meta name="description" content="([^"]*)">/) || [])[1] || '';
  check(html.includes('<title>' + title + '</title>'), rel + ' title');
  check(title.length <= 65 && /\|\s*TransformerPath$/.test(title), rel + ' title length and brand');
  check(desc.length >= 140 && desc.length <= 160, rel + ' description length ' + desc.length);
  check(html.includes('href="#main"') && /id="main"/.test(html), rel + ' skip link lands on #main');
  check((html.match(/<h1[\s>]/g) || []).length === 1, rel + ' has one h1');
  const n = wordsIn(html, 'explainer');
  const minutes = Math.round(n / 180);
  check(n >= 980 && n <= 1400 && minutes >= 5 && minutes <= 7, rel + ' explainer is 5–7 minutes (' + n + ' words, ' + minutes + ' min)');
  check(html.includes('data-self-check') && html.includes('/learn/on-demand/check.js'), rel + ' has a browser self-check');
  check(html.includes('href="summary.html"') && html.includes('id="summary-md"') && html.includes('id="download-md"'), rel + ' links a summary');
  check(html.includes('document.body.appendChild(a)') && html.includes('setTimeout(function(){URL.revokeObjectURL(a.href);a.remove();},1500)'), rel + ' keeps the download link attached');
  check(html.includes('Learning $199') && html.includes('Engineering Pro $599') && html.includes('Engineering Team $1,999'), rel + ' uses the existing plan names and prices');
  check(!/href="https:\/\/buy\.stripe\.com\//.test(html), rel + ' does not add a raw Payment Link');
  check(!banned.test(html) && !ownerName.test(html), rel + ' has no banned wording');
  phrases.forEach((p) => check(html.toLowerCase().includes(p.toLowerCase()), rel + ' covers ' + p));
  const dir = path.dirname(rel);
  const sheet = read(path.join(dir, 'summary.html'));
  const embedded = (html.match(/<script type="text\/markdown" id="summary-md">([\s\S]*?)<\/script>/) || [])[1] || '';
  check(embedded.length > 400 && !/<h2>|<ul>|<li>|<script/.test(embedded), dir + ' embeds a plain Markdown summary');
  check(sheet.includes('id="print-summary"') && sheet.includes('id="summary"') && sheet.includes('id="summary-md"'), dir + ' summary is printable');
  check(sheet.includes('document.body.appendChild(a)'), dir + ' summary download stays attached');
  const sheetDesc = (sheet.match(/<meta name="description" content="([^"]*)">/) || [])[1] || '';
  check(sheetDesc.length >= 140 && sheetDesc.length <= 160, dir + ' summary description ' + sheetDesc.length);
});

const core = read('learn/core-path/index.html');
['id="step-1"', 'id="step-2"', 'id="step-3"', 'id="step-4"', 'id="step-5"', 'id="step-6"'].forEach((id) => {
  check(core.includes(id), 'core path has ' + id);
});
check((core.match(/data-self-check/g) || []).length === 6, 'core path has a self-check after each step');
[
  '/learn/design/module-1/',
  '/learn/volume-0/module-1/',
  '/learn/volume-7/module-1/',
  '/learn/factory-path/',
  '/learn/factory-path/how-factories-build/',
  '/learn/volume-3/module-1/',
  '/learn/factory-path/fat/',
  '/learn/volume-4/module-1/',
  '/learn/volume-5/module-1/',
  '/engineer-track/module-3.html#field-diagnostics-visuals',
  '/learn/on-demand/hidden-problems/',
  '/learn/volume-13/module-1/',
  '/learn/installation-path/',
  '/learn/repair-path/',
  '/learn/on-demand/thermal-class/'
].forEach((href) => check(core.includes('href="' + href + '"'), 'core path links ' + href));
check(!banned.test(core) && !banned.test(learn) && !ownerName.test(core) && !ownerName.test(learn), 'new hub copy has no banned wording');

const quiz = read('learn/on-demand/check.js');
check(!/fetch\s*\(/.test(quiz) && quiz.includes('textContent') && quiz.includes('aria-live'), 'self-check stays in the browser and is labeled');
check(!quiz.includes('localStorage'), 'self-check does not store a grade');

const dollars = [];
modules.forEach(([rel]) => {
  const html = read(rel) + read(path.join(path.dirname(rel), 'summary.html'));
  const found = html.match(/\$\d{1,3}(?:,\d{3})*(?:\.\d+)?/g) || [];
  found.forEach((d) => { if (d !== '$199' && d !== '$599' && d !== '$1,999') dollars.push(rel + ' ' + d); });
});
check(dollars.length === 0, 'new pages introduce no other prices' + (dollars.length ? ' (' + dollars.join(', ') + ')' : ''));

const moisture = read('learn/on-demand/moisture-in-insulation/summary.html') + read('learn/on-demand/moisture-in-insulation/index.html');
check(!/Below that point/.test(moisture), 'moisture summary does not put free water below saturation');
check(moisture.includes('more water than that cold limit'), 'moisture summary says free water is past the cold saturation limit');

const css = read('learn/on-demand/module.css');
check(/@media print[\s\S]*\.intro > p:not\(\.eyebrow\)[\s\S]*color: #111/.test(css), 'print rules darken intro paragraphs');

const dates = JSON.parse(read('data/sitemap-content-dates.json')).pages;
[
  'learn/core-path/index.html',
  'learn/factory-path/how-factories-build/index.html',
  'learn/factory-path/how-factories-build/summary.html',
  'learn/on-demand/moisture-in-insulation/index.html',
  'learn/on-demand/moisture-in-insulation/summary.html',
  'learn/on-demand/cleanliness-contamination/index.html',
  'learn/on-demand/cleanliness-contamination/summary.html',
  'learn/on-demand/thermal-class/index.html',
  'learn/on-demand/thermal-class/summary.html',
  'learn/on-demand/hidden-problems/index.html',
  'learn/on-demand/hidden-problems/summary.html'
].forEach((rel) => check(dates[rel] === '2026-12-11', rel + ' has a committed sitemap content date'));

if (failed) {
  console.error('\n' + failed + ' failed');
  process.exit(1);
}
console.log('\nlearn upgrade OK');
