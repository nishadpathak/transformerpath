'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const floor = require('../lib/ep-shanghai-floor');

const root = path.resolve(__dirname, '..');
const doc = floor.load(root);
const DURING = new Date('2026-12-05T15:59:59Z');
const AFTER = new Date('2026-12-05T16:00:00Z');
const html = floor.blockHtml(doc, DURING);
const bakedPast = floor.blockHtml(doc, AFTER);
const hrefs = [...html.matchAll(/<td data-label="Exhibitor"><a href="([^"]+)">([^<]+)<\/a>/g)];

assert.equal(hrefs.length, 6);
assert.deepEqual(hrefs.map((m) => m[2]), [
  'Shanghai Electric (T&amp;D Group)',
  'The H-J Family of Companies (H-J Enterprises)',
  'Jiangsu Yawei Transformer',
  'Jinguan Electric',
  'Jiangsu Tianhua Transformer Co., Ltd.',
  'KEMA Labs group profile'
]);
assert.deepEqual(hrefs.map((m) => m[1]), [
  '/manufacturers/shanghai-electric-tandd-group/',
  '/accessories/h-j-enterprises-the-h-j-family-of-companies/',
  '/manufacturers/jiangsu-yawei-transformer/',
  '/manufacturers/jinguan-electric/',
  '/manufacturers/jiangsu-tianhua-transformer-co-ltd/',
  '/laboratories/kema-labs-chalfont-cesi-group/'
]);
assert.match(html, /<td data-label="Booth">2F71<\/td><td data-label="Hall"><\/td>/);
assert.match(html, /<td data-label="Booth">N2B11<\/td><td data-label="Hall">N2<\/td>/);
assert.match(html, /<td data-label="Chinese name">上海电气输配电集团有限公司<\/td>/);
assert.doesNotMatch(html, /恒杰|凯码/);
assert.equal((html.match(/id="exhibiting-here"/g) || []).length, 1);
assert.match(html, /id="ep-shanghai-exhibiting-heading"[^>]*>Exhibiting here</);
assert.match(bakedPast, /id="ep-shanghai-exhibiting-heading"[^>]*>Exhibited at EP Shanghai 2026</);
assert.match(bakedPast, /id="ep-shanghai-featured-cta"[^>]* hidden>/);
assert.doesNotMatch(bakedPast, /id="ep-shanghai-exhibiting-heading"[^>]*>Exhibiting here</);
assert.match(html, /published exhibitor list<\/a> \(partial\)/);
assert.match(html, /href="https:\/\/exhibitors\.emagecompany\.com\/electricity\/epshanghai2026\.html"/);
assert.match(html, /id="ep-shanghai-featured-cta"[^>]*>[\s\S]*href="https:\/\/transformerpath\.com\/checkout\/\?product=featured_listing"/);
assert.doesNotMatch(html, /featured_event|W5X01|chint|huaming-power-equipment-co-ltd|derui-electric|transformer-magazine|transformers-magazine|Dubai|UAE/i);
assert.match(html, /https:\/\/x\.com\/TheHJFamily\/status\/2125635910415044807/);
assert.match(html, /https:\/\/x\.com\/cesispa\/status\/2120182443353444679/);

hrefs.forEach((m) => {
  const rel = m[1].replace(/^\/+|\/+$/g, '');
  assert.equal(fs.existsSync(path.join(root, rel, 'index.html')), true, m[1]);
});

assert.equal(floor.sortRows(doc.rows).at(-1).booth, '2F71');
assert.equal(floor.isPast(new Date('2026-12-05T15:59:59Z'), doc), false);
assert.equal(floor.isPast(new Date('2026-12-05T16:00:00Z'), doc), true);

function clockAt(iso) {
  const fixed = Date.parse(iso);
  function Clock(...args) {
    return args.length ? new Date(...args) : new Date(fixed);
  }
  Clock.parse = Date.parse;
  Clock.now = () => fixed;
  return Clock;
}
function elFromTag(tag, text) {
  const attrs = {};
  for (const match of tag.matchAll(/([\w:-]+)="([^"]*)"/g)) attrs[match[1]] = match[2];
  return { textContent: text, hidden: /\shidden[\s>]/.test(tag), getAttribute: (name) => attrs[name] };
}
function runBlock(source, iso) {
  const headingTag = source.match(/<h2 id="ep-shanghai-exhibiting-heading"[^>]*>/)[0];
  const headingText = source.match(/<h2 id="ep-shanghai-exhibiting-heading"[^>]*>([^<]*)</)[1];
  const ctaTag = source.match(/<p id="ep-shanghai-featured-cta"[^>]*>/)[0];
  const heading = elFromTag(headingTag, headingText);
  const cta = elFromTag(ctaTag, '');
  const scripts = [...source.matchAll(/<script>(\(function\(\)\{function epShDate[\s\S]*?)<\/script>/g)].map((match) => match[1]);
  assert.equal(scripts.length, 2);
  const ctx = {
    Date: clockAt(iso),
    Intl: Intl,
    document: { getElementById: (id) => id.endsWith('heading') ? heading : cta }
  };
  scripts.forEach((script) => vm.runInNewContext(script, ctx));
  return { heading, cta };
}
const staleDuring = runBlock(html, '2026-12-05T15:59:59Z');
assert.equal(staleDuring.heading.textContent, 'Exhibiting here');
assert.equal(staleDuring.cta.hidden, false);
const staleAfter = runBlock(html, '2026-12-05T16:00:00Z');
assert.equal(staleAfter.heading.textContent, 'Exhibited at EP Shanghai 2026');
assert.equal(staleAfter.cta.hidden, true);
assert.equal(/^Exhibiting\b/.test(staleAfter.heading.textContent), false);
const bakedStillPast = runBlock(bakedPast, '2026-12-06T12:00:00+08:00');
assert.equal(bakedStillPast.heading.textContent, 'Exhibited at EP Shanghai 2026');
assert.equal(bakedStillPast.cta.hidden, true);
const bakedBefore = runBlock(bakedPast, '2026-12-05T23:59:59+08:00');
assert.equal(bakedBefore.heading.textContent, 'Exhibiting here');
assert.equal(bakedBefore.cta.hidden, false);

function visibleStand(line) {
  return line.match(/<a href="[^"]+"[^>]*>([^<]+)<\/a>/)[1];
}
function runStand(line, iso) {
  const tag = line.match(/<p class="ep-stand-tag"[^>]*>/)[0];
  const text = visibleStand(line);
  const anchor = { textContent: text };
  const node = elFromTag(tag, text);
  node.classList = { contains: (name) => name === 'ep-stand-tag' };
  node.querySelector = () => anchor;
  const script = line.match(/<script>(\(function\(\)\{function epShDate[\s\S]*?)<\/script>/)[1];
  vm.runInNewContext(script, {
    Date: clockAt(iso),
    Intl: Intl,
    document: { currentScript: { previousElementSibling: node }, querySelector: () => node }
  });
  return anchor.textContent;
}
assert.equal(doc.stand_tags.length, 23);
doc.stand_tags.forEach((row) => {
  const showing = 'Exhibiting at EP Shanghai 2026, stand ' + row.booth + ' (per published exhibitor list)';
  const showed = 'Exhibited at EP Shanghai 2026, stand ' + row.booth + ' (per published exhibitor list)';
  const line = floor.standTagHtml(row.slug, doc, DURING);
  const later = floor.standTagHtml(row.slug, doc, AFTER);
  assert.equal(visibleStand(line), showing);
  assert.equal(visibleStand(later), showed);
  assert.equal(/^Exhibiting\b/.test(visibleStand(later)), false);
  assert.match(line, new RegExp('data-current-label="' + showing.replace(/[()]/g, '\\$&') + '"'));
  assert.match(line, new RegExp('data-past-label="' + showed.replace(/[()]/g, '\\$&') + '"'));
  assert.equal(runStand(line, '2026-12-05T15:59:59Z'), showing);
  assert.equal(runStand(line, '2026-12-05T16:00:00Z'), showed);
  assert.equal(/^Exhibiting\b/.test(runStand(line, '2026-12-06T00:00:00+08:00')), false);
  assert.match(line, /href="https:\/\/exhibitors\.emagecompany\.com\/electricity\/epshanghai2026\.html"/);
  assert.equal(line.indexOf('<h1'), -1);
  assert.equal(fs.existsSync(path.join(root, 'manufacturers', row.slug, 'index.html')), true, row.slug);
});
doc.omitted_slugs.forEach((slug) => {
  assert.equal(floor.standTagHtml(slug, doc), '');
  assert.equal(fs.existsSync(path.join(root, 'manufacturers', slug, 'index.html')), true, slug);
});
assert.equal(floor.standTagHtml('chint-transformers-chint-group', doc), '');
assert.doesNotMatch(floor.standTagHtml('jinguan-electric', doc), /W5X01|huaming-power-equipment-co-ltd/);

const builder = fs.readFileSync(path.join(root, 'build-company-pages.js'), 'utf8');
const h1At = builder.indexOf("'<h1>'");
const tagAt = builder.indexOf('epFloor.standTagHtml(slug)');
assert.ok(h1At > 0 && tagAt > h1At, 'stand line is outside the h1 template');
assert.match(fs.readFileSync(path.join(root, 'build-events.js'), 'utf8'), /epFloor\.editionBlock\(ev\.id\)/);

const page = fs.readFileSync(path.join(root, 'events/ep-shanghai-2026/index.html'), 'utf8');
assert.equal((page.match(/id="exhibiting-here"/g) || []).length, 1);
const section = page.slice(page.indexOf('id="exhibiting-here"'), page.indexOf('id="ep-shanghai-featured-cta"') + 400);
assert.match(section, /href="https:\/\/transformerpath\.com\/checkout\/\?product=featured_listing"/);
assert.doesNotMatch(section, /featured_event/);
const ld = JSON.parse(page.match(/<script type="application\/ld\+json">([\s\S]+?)<\/script>/)[1]);
assert.equal(ld['@graph'].find((node) => node['@type'] === 'Event').offers.url,
  'https://www.epchinashow.com/EP/visitor-preregistration/register/eng/?utm_source=transformerpath');

console.log('EP Shanghai floor block OK');
