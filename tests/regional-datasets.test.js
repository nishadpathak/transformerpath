#!/usr/bin/env node
'use strict';
const assert = require('assert');
const fs = require('fs');
const regional = require('../lib/regional-datasets');
const checkout = require('../regional-checkout');

const directory = JSON.parse(fs.readFileSync('data/directory-index.json', 'utf8'));
const tenders = JSON.parse(fs.readFileSync('data/tenders.json', 'utf8'));
const rows = regional.regionalRows(directory, tenders);
const dirTotal = rows.reduce(function (sum, row) { return sum + row.directoryRows; }, 0);
const tenderTotal = rows.reduce(function (sum, row) { return sum + row.tenderRows; }, 0);
assert.strictEqual(dirTotal, directory.companies.length);
assert.strictEqual(tenderTotal, tenders.tenders.length);
assert.ok(rows.length <= 10);
assert.strictEqual(regional.regionForRow({ region: 'Maharashtra', country: 'India' }), 'Asia');
assert.strictEqual(regional.regionForRow({ region: 'Bavaria', country: 'Germany' }), 'Europe');
assert.strictEqual(regional.regionForRow({ region: 'Rhineland-Palatinate', country: 'Germany' }), 'Europe');
assert.strictEqual(regional.regionForRow({ region: 'East Asia', country: 'China' }), 'Asia');
assert.strictEqual(regional.regionForRow({ region: '', country: 'China' }), 'Asia');
assert.strictEqual(regional.regionForRow({ region: 'Eurasia', country: 'Türkiye' }), 'Eurasia');
assert.strictEqual(regional.regionForRow({ region: '', country: '' }), 'Region not recorded');
const other = rows.filter(function (row) { return row.region === 'Other'; })[0];
assert.ok(!other || other.directoryRows < 40);

require('../build-data-page').build();
const data = fs.readFileSync('data.html', 'utf8');
assert.ok(data.indexOf('id="regional-datasets"') !== -1);
assert.ok(data.indexOf('Tenders CSV') !== -1 && data.indexOf('$99') !== -1);
assert.ok(data.indexOf('buy.stripe.com') === -1);
assert.ok(data.indexOf('Directory checkout closed') !== -1);
assert.ok(data.indexOf('Tender checkout closed') !== -1);
rows.forEach(function (row) {
  if (!row.directoryRows && !row.tenderRows) return;
  assert.ok(data.indexOf(row.directoryRows.toLocaleString('en-US')) !== -1 || row.directoryRows === 0);
});

const pay = JSON.parse(fs.readFileSync('data/regional-checkout.json', 'utf8'));
assert.strictEqual(pay.products.tender_alerts.stripe_payment_link, '');
assert.strictEqual(pay.products['region-asia-directory'].stripe_payment_link, '');
assert.strictEqual(pay.products['region-asia-tenders'].stripe_payment_link, '');
assert.strictEqual(pay.products['region-eurasia-directory'].stripe_payment_link, '');
assert.strictEqual(pay.products['region-eurasia-tenders'].stripe_payment_link, '');
assert.strictEqual(checkout.realLink(''), '');
assert.strictEqual(checkout.realLink('https://buy.stripe.com/' + 'exampleLinkCode123'), 'https://buy.stripe.com/' + 'exampleLinkCode123');
assert.ok(data.indexOf('Directory checkout closed') !== -1);
assert.ok(data.indexOf('Tender checkout closed') !== -1);

const form = regional.alertFormHtml(rows);
assert.ok(form.indexOf('name="tender-alert-signup"') !== -1);
assert.ok(form.indexOf('name="region"') !== -1);
assert.ok(form.indexOf('name="keyword"') !== -1);
assert.ok(form.indexOf('not sending yet') !== -1);

console.log('regional datasets: PASS');
