'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { buildRender, render } = require('../lib/editorial-affiliates');
const fixture = {
  learn_edx: ['learn.html', 'https://www.edx.org/learn/power-engineering?fixture_only=1&x=2'],
  guides_springer: ['guides/index.html', 'https://link.springer.com/book/fixture-only'],
  site_tests_distrimesure: ['guides/site-tests-before-energization/index.html', 'https://www.distrimesure.com/fr/fixture-only'],
};
const owned = url => ({ approvedFor: 'transformerpath.com', url });
const active = buildRender(Object.fromEntries(Object.entries(fixture).map(([id, [, url]]) => [id, owned(url)])));
for (const [id, [file, url]] of Object.entries(fixture)) {
  const html = fs.readFileSync(file, 'utf8');
  assert.equal(render(file, html), html, 'empty registry must preserve served markup');
  const output = active(file, html);
  assert.match(output, /Affiliate link: TransformerPath may earn a commission/);
  assert.match(output, /rel="sponsored noopener nofollow" data-track="affiliate_click"/);
  assert.ok(output.includes('data-track-context="' + id + '"'));
  assert.ok(output.includes('href="' + url.replaceAll('&', '&amp;') + '"'));
  assert.equal((output.match(/data-track="affiliate_click" data-track-partner=/g) || []).length, 1);
}
assert.equal(active('rfq.html', '<main>RFQ</main>'), '<main>RFQ</main>');
assert.throws(() => active('learn.html', '<html>'));
for (const url of ['http://www.edx.org/learn/test','https://www.edx.org:444/learn/test','https://evil.example/www.edx.org','https://www.edx.org/affiliate-program','https://www.edx.org@evil.example/path','https://www.edx.org/learn/test#frag'])
  assert.throws(() => buildRender({learn_edx: owned(url)}), /destination/);
assert.throws(() => buildRender({ learn_edx: { approvedFor: 'languagepath.org', url: fixture.learn_edx[1] } }));
console.log('TP affiliate checks passed: 3 placements, disabled default, disclosures, destination/brand checks, and RFQ isolation.');
