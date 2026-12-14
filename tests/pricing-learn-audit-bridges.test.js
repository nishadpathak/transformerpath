'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const read = (name) => fs.readFileSync(path.join(__dirname, '..', name), 'utf8');
const pricing = read('pricing.html');
const learn = read('learn.html');
const casePage = read('learn/factory-path/fat/index.html');

test('Pricing and Learn show individual Engineering Pro scope without claiming a project workspace', () => {
  assert.match(pricing, /Engineering Tools<\/span>/);
  assert.match(pricing, /formats entered routine-test results into draft PDFs; does not verify measurements or certify tests/);
  assert.match(pricing, /does not verify compliance/);
  assert.match(pricing, /On the roadmap \(not included yet\):[^\n]*Project Workspace/);
  assert.match(learn, /Engineering Pro adds<\/strong> bill of materials and material costing/);
  assert.match(learn, /Saved designs, a project workspace and side-by-side comparisons are not included yet/);
  for (const page of [pricing, learn]) {
    assert.match(page, /href="\/checkout\/\?product=learning"/);
    assert.match(page, /href="\/checkout\/\?product=engineering_pro"/);
    assert.match(page, /href="\/checkout\/\?product=engineering_team"/);
    assert.match(page, /href="\/test-report-sample\.pdf"/);
  }
  assert.equal(fs.readFileSync(path.join(__dirname, '../test-report-sample.pdf')).subarray(0, 5).toString(), '%PDF-');
});

test('Engineering Team is an available offer in comparison and schema markup', () => {
  assert.doesNotMatch(pricing, /there is no checkout or shared team access/);
  assert.match(pricing, /<h3>Engineering Team<\/h3>/);
  assert.doesNotMatch(learn, /Not available to purchase\. Shared team seats are not included yet/);
  assert.match(pricing, /up to 10 people on one shared access link/);
  const comparison = pricing.match(/<table class="cmp">[\s\S]*?<\/table>/)[0];
  assert.match(comparison, /Engineering Team/); assert.match(comparison, /Up to 10/); assert.doesNotMatch(comparison, /Team rollout guide/);
  for (const [row] of comparison.matchAll(/<tr>[\s\S]*?<\/tr>/g)) {
    assert.equal([...row.matchAll(/<t[hd](?:\s|>)/g)].length, 4, 'each row matches the four comparison columns');
  }
  const offers = [...pricing.matchAll(/<script type="application\/ld\+json">([^<]+)<\/script>/g)]
    .map((m) => JSON.parse(m[1])).find((p) => p.name === 'TransformerPath Learning Access').offers;
  assert.deepEqual(offers.offers.map(({name, price}) => ({name, price})), [
    {name:'Learning',price:'199'}, {name:'Engineering Pro',price:'599'}, {name:'Engineering Team',price:'1999'}
  ]);
  assert.equal(offers.highPrice, '1999');
  assert.equal(offers.offerCount, '3');
});

test('Learn links to the existing free graded case, not a checkout or a certificate', () => {
  assert.match(learn, /href="\/learn\/factory-path\/fat\/">Try the free factory test-report exercise/);
  assert.match(casePage, /Fictional training case/);
  assert.match(casePage, /id="fat-check">Check my decision/);
  assert.match(casePage, /your answers are not stored or submitted/);
  assert.match(casePage, /not a test procedure/);
});

test('Customer-facing listing copy omits checkout internals and keeps prices and review', () => {
  for (const name of ['pricing.html', 'sponsor.html']) {
    const page = read(name);
    assert.doesNotMatch(page, /the (label for the )?value coresteel|Stripe is confirmed on the claim page|this site confirms the Stripe checkout|>plus tax\./i);
    assert.match(page, /\$199\/mo plus tax/);
    assert.match(page, /Sponsorship placements are reviewed before they go live/);
    for (const product of ['component_sponsor', 'featured_listing', 'featured_verified']) {
      assert.ok(page.includes('href="/checkout/?product=' + product + '"'));
    }
  }
});
