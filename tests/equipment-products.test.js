'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const data = JSON.parse(fs.readFileSync('data/equipment-products.json', 'utf8'));

assert.equal(data.company.slug, 'energy-support');
assert.equal(data.products.length, 7);
for (const product of data.products) {
  const page = fs.readFileSync('find-a-part/' + product.slug + '/index.html', 'utf8');
  const title = page.match(/<title>([^<]+)<\/title>/)[1];
  const description = page.match(/<meta name="description" content="([^"]+)">/)[1];
  assert(title.length <= 60, title);
  assert(description.length >= 140 && description.length <= 160, product.slug + ' ' + description.length);
  assert.match(page, new RegExp('rel="canonical" href="https://transformerpath.com/find-a-part/' + product.slug + '/"'));
  assert(page.includes(product.source_url), product.slug);
  assert(page.includes('/education/energy-support/'), product.slug);
  assert(page.includes('src="/tp-theme.js?v=15"'), product.slug);
  assert(page.includes('role="navigation"'), product.slug);
  assert(page.includes(product.image), product.slug);
  assert(page.includes('alt="' + product.image_alt + '"'), product.slug);
  assert(!/elin|distributor|authori[sz]ed partner|\bagent\b|dubai|\buae\b/i.test(page), product.slug);
  assert(!/\$|€/.test(page), product.slug);
  assert.match(page, /No stock or price is verified here/);
  for (const spec of product.specs) {
    const shown = spec.value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    assert(page.includes(shown), product.slug + ' ' + spec.label);
  }
  if (product.slug === 'ac-dielectric-test-sets') {
    assert.match(page, /High Voltage, Inc\./);
    assert.match(page, /Energy Support GmbH/);
    assert(!/VLF-\d|PTS-\d/.test(page));
  }
}
console.log('Equipment product pages: 7 sourced pages with official links and listing slug.');
