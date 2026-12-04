'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const { directoryRows, renderDirectory } = require('../lib/china-market-hub');
const read = (file) => fs.readFileSync(file, 'utf8');
const html = read('markets/china/index.html');
const links = [...html.matchAll(/href="([^"]+)"/g)].map((match) => match[1]);
for (const id of ['china-directory', 'china-quote-check', 'china-plant-evidence', 'market-open-tenders', 'china-events']) {
  assert(html.includes('id="' + id + '"') && links.includes('#' + id), 'Jump target: ' + id);
}
for (const asset of ['markets/china/hub.js', 'markets/china/hub.css', 'rfq.html', 'list-company.html', 'directory/country/china/index.html']) {
  assert(fs.existsSync(asset), 'Public asset: ' + asset);
}
assert.match(html, /<link rel="canonical" href="https:\/\/transformerpath.com\/markets\/china\/"/);
assert.match(html, /id="china-rfq" href="\/rfq\.html"/);
assert(links.includes('/list-company.html'));
assert(read('directory.html').includes('href="/markets/china/"'));
assert(!read('markets/japan/index.html').includes('id="china-directory"'));
assert.match(html, /manufacturer-reported product scopes/);
assert.equal(links.filter((url) => url.startsWith('https://www.hitachienergy.cn/') && url.endsWith('-transformer')).length, 4);
const linkedRows = [...html.matchAll(/class="china-row" data-china-kind="(oem|parts)"[^>]*>\s*<div[^>]*><a href="(\/(?:manufacturers|accessories)\/[^"]+\/)"/g)];
assert(linkedRows.filter((r) => r[1] === 'oem').length > 30);
assert(linkedRows.filter((r) => r[1] === 'parts').length > 20);
assert.equal(new Set(linkedRows.map((r) => r[2])).size, linkedRows.length);
for (const [, , href] of linkedRows) assert(fs.existsSync(href.slice(1) + 'index.html'), 'Supplier profile: ' + href);
const seed = [{name:'<fictitious>',city:'Example',types:'PT,DRY'},{name:'<fictitious>',types:'PT'}];
const rows = directoryRows(seed, [], () => '../bogus');
assert.equal(rows.length, 1);
assert.equal(rows[0].href, '');
assert.deepEqual(rows[0].categories, ['Power transformers / 电力变压器','Dry-type transformers / 干式变压器']);
assert(renderDirectory(rows).includes('&lt;fictitious&gt;'));
assert(!renderDirectory(rows).includes('data-china-select='));
assert.match(read('rfq.html'), /id="fld_consent"[^>]*required/);
for (const path of ['markets/china/index.html','rfq.html','list-company.html']) {
  const page = read(path);
  assert(page.includes('data-china-switch'));
  assert(page.includes('/markets/china/locale.js'));
  assert(page.includes('/markets/china/strings.js'));
}
assert.match(read('markets/china/strings.js'), /最多 5 家匹配的供应商/);
console.log('China hub: canonical path, bilingual categories, deduplicated profiles, dated evidence and private RFQ entry passed.');
