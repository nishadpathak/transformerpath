'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const floor = require('../lib/ep-shanghai-floor');

const root = path.resolve(__dirname, '..');
const doc = floor.load(root);
const html = floor.blockHtml(doc);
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

function runFlip(iso) {
  const fixed = Date.parse(iso);
  function Clock(...args) {
    return args.length ? new Date(...args) : new Date(fixed);
  }
  Clock.parse = Date.parse;
  Clock.now = () => fixed;
  const heading = { textContent: 'Exhibiting here', getAttribute: () => 'Exhibited at EP Shanghai 2026' };
  const cta = { hidden: false };
  const rootEl = { getAttribute: (name) => name === 'data-tz' ? doc.timezone : doc.cutoff };
  vm.runInNewContext(html.match(/<script>(\(function\(\)\{function today[\s\S]*?)<\/script>/)[1], {
    Date: Clock,
    Intl: Intl,
    document: { getElementById: (id) => id === 'exhibiting-here' ? rootEl : id.endsWith('heading') ? heading : cta }
  });
  return { heading, cta };
}
const during = runFlip('2026-12-05T15:59:59Z');
assert.equal(during.heading.textContent, 'Exhibiting here');
assert.equal(during.cta.hidden, false);
const after = runFlip('2026-12-05T16:00:00Z');
assert.equal(after.heading.textContent, 'Exhibited at EP Shanghai 2026');
assert.equal(after.cta.hidden, true);

assert.equal(doc.stand_tags.length, 23);
doc.stand_tags.forEach((row) => {
  const line = floor.standTagHtml(row.slug, doc);
  assert.match(line, new RegExp('Exhibiting at EP Shanghai 2026, stand ' + row.booth + ' \\(per published exhibitor list\\)'));
  assert.match(line, new RegExp('data-past-label="Exhibited at EP Shanghai 2026, stand ' + row.booth + ' \\(per published exhibitor list\\)"'));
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
