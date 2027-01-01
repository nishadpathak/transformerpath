/* TP Sourcing Desk: mixed RFQ matching, masking, Elin exclusion, page copy. */
'use strict';

const fs = require('fs');
const path = require('path');
const assert = require('assert');
const desk = require('../lib/sourcing-desk');
const matchFn = require('../functions/sourcing-match');

const root = path.join(__dirname, '..');
const accessories = JSON.parse(fs.readFileSync(path.join(root, 'data/accessories.json'), 'utf8'));
const paid = JSON.parse(fs.readFileSync(path.join(root, 'data/paid-listings.json'), 'utf8'));

const items = [
  { part_type: 'bushings', quantity: 3, rating: '145 kV', reference: 'TEST-BUSH-1' },
  { part_type: 'buchholz', quantity: 2, rating: '50 mm', reference: 'TEST-BUCH-2' },
  { part_type: 'gaskets', quantity: 12, rating: 'nitrile', reference: 'TEST-GASK-3' }
];

const matched = desk.matchRfq({ items: items }, accessories.suppliers, paid);
assert.strictEqual(matched.items.length, 3);
matched.items.forEach(function (item) {
  const names = item.verified.concat(item.listed).map(function (row) { return row.name + ' ' + row.href; }).join(' ');
  assert.ok(!/elin/i.test(names), item.part_type + ' match list omits Elin companies');
  item.verified.concat(item.listed).forEach(function (row) {
    assert.ok(row.name);
    assert.ok(/^\/accessories\/[a-z0-9-]+\/$/.test(row.href));
    assert.strictEqual(row.email, undefined);
  });
  if (item.verified.length && item.listed.length) {
    assert.ok(item.verified[0].verified === true);
  }
});
assert.ok(matched.items[0].listed.length + matched.items[0].verified.length > 0, 'bushings match at least one listed supplier');
assert.ok(matched.items[1].listed.length + matched.items[1].verified.length > 0, 'Buchholz matches at least one listed supplier');

const teaser = desk.maskForUnverified({
  email: 'buyer@example.com',
  company: 'Example Buyer Ltd',
  country: 'Germany',
  items: items
});
const teaserText = JSON.stringify(teaser);
assert.ok(teaserText.indexOf('buyer@example.com') < 0);
assert.ok(teaserText.indexOf('Example Buyer') < 0);
assert.strictEqual(teaser.items[0].quantity_band, '2-5');
assert.strictEqual(teaser.items[0].region, 'Europe');
assert.strictEqual(teaser.buyer_identity, null);

const unverified = desk.supplierView(
  { email: 'buyer@example.com', country: 'Germany', items: items },
  { name: 'Example Listed', slug: 'example-listed' },
  paid
);
assert.strictEqual(unverified.access, 'teaser');
assert.strictEqual(unverified.cta, 'Get Verified to receive this RFQ');
assert.ok(JSON.stringify(unverified).indexOf('buyer@example.com') < 0);

const verifiedView = desk.supplierView(
  { email: 'buyer@example.com', country: 'Germany', items: items, company: 'Example Buyer Ltd' },
  { name: 'Bey Trafo', slug: 'bey-trafo' },
  paid
);
assert.strictEqual(verifiedView.access, 'full');
assert.strictEqual(verifiedView.rfq.email, 'buyer@example.com');

assert.strictEqual(desk.validateBuyer({ email: 'buyer@example.com', country: 'Germany', items: items }).ok, true);
assert.strictEqual(desk.validateBuyer({ email: 'bad', country: 'Germany', items: items }).ok, false);
assert.strictEqual(desk.validateFile({ name: 'plate.pdf', type: 'application/pdf', size: 1000 }).ok, true);
assert.strictEqual(desk.validateFile({ name: 'plate.exe', type: 'application/octet-stream', size: 1000 }).ok, false);
assert.strictEqual(desk.isElinCompany({ name: 'Elin Insulation FZ LLC', slug: 'elin-insulation-fz-llc' }), true);
assert.strictEqual(desk.isElinCompany({ name: 'Hitachi Energy', slug: 'hitachi-energy' }), false);

const page = fs.readFileSync(path.join(root, 'sourcing/index.html'), 'utf8');
assert.ok(page.indexOf('data-netlify="true"') >= 0);
assert.ok(page.indexOf('name="sourcing-rfq"') >= 0);
assert.ok(page.indexOf('name="attachment"') >= 0);
assert.ok(page.indexOf('name="country"') >= 0);
assert.ok(page.indexOf('name="email"') >= 0);
assert.ok(page.indexOf('first quote request is free for buyers') >= 0);
assert.ok(page.indexOf('does not email suppliers') >= 0);
assert.ok(!/free first quote from \d+/i.test(page));
assert.ok(!/\b\d+\s+suppliers will reply/i.test(page));
assert.ok(page.indexOf('Dubai') < 0 && page.indexOf('UAE') < 0);

const suppliersPage = fs.readFileSync(path.join(root, 'sourcing/suppliers/index.html'), 'utf8');
assert.ok(suppliersPage.indexOf('Get Verified to receive this RFQ') >= 0);
assert.ok(suppliersPage.indexOf('No number of leads is promised') >= 0);

const verified = fs.readFileSync(path.join(root, 'verified.html'), 'utf8');
assert.ok(verified.indexOf('Matched sourcing RFQs when available') >= 0);
assert.ok(verified.indexOf('RFQ routing is coming soon') >= 0);

assert.ok(fs.readFileSync(path.join(root, 'accessories.html'), 'utf8').indexOf('href="/sourcing/"') >= 0);
assert.ok(fs.readFileSync(path.join(root, 'list-company.html'), 'utf8').indexOf('/sourcing/suppliers/') >= 0);
assert.ok(fs.readFileSync(path.join(root, 'parts/buchholz-relays/index.html'), 'utf8').indexOf('href="/sourcing/"') >= 0);
assert.ok(fs.readFileSync(path.join(root, 'netlify.toml'), 'utf8').indexOf('from = "/sourcing-desk"') >= 0);

const toml = fs.readFileSync(path.join(root, 'netlify.toml'), 'utf8');
assert.ok(toml.indexOf('to = "/sourcing/"') >= 0);

function invoke(body) {
  return matchFn.handler({ httpMethod: 'POST', body: JSON.stringify(body) });
}

Promise.resolve()
  .then(function () { return invoke({ items: items, email: 'buyer@example.com', name: 'Secret Buyer' }); })
  .then(function (res) {
    assert.strictEqual(res.statusCode, 200);
    const payload = JSON.parse(res.body);
    assert.strictEqual(payload.ok, true);
    assert.strictEqual(payload.items.length, 3);
    assert.ok(res.body.indexOf('buyer@example.com') < 0);
    assert.ok(res.body.indexOf('Secret Buyer') < 0);
    payload.items.forEach(function (item) {
      const blob = JSON.stringify(item);
      assert.ok(!/elin/i.test(blob));
    });
    console.log('sourcing desk tests passed');
    console.log(JSON.stringify(payload.items.map(function (item) {
      return {
        part: item.part_label,
        verified: item.verified.map(function (row) { return row.name; }),
        listed: item.listed.map(function (row) { return row.name; })
      };
    }), null, 2));
  })
  .catch(function (err) {
    console.error(err);
    process.exit(1);
  });
