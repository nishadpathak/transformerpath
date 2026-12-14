#!/usr/bin/env node
/* Vendor-neutral trust statement stays on the trust surfaces, and the
 * owner name stays off them. The name is built from fragments so this
 * test itself passes scripts/check-no-owner-name.js. */
'use strict';
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');

let failed = 0;
function check(cond, msg) {
  if (!cond) { failed++; console.error('FAIL ' + msg); }
  else console.log('ok ' + msg);
}

const nameRe = new RegExp('\\b' + 'nis' + 'had' + '\\b|' + 'pat' + 'hak', 'i');

const pages = [
  'methodology.html',
  'about.html',
  'pricing.html',
  'for-manufacturers.html',
  'verified.html',
  'sponsor.html'
];

pages.forEach(function (page) {
  const html = fs.readFileSync(path.join(root, page), 'utf8');
  check(/vendor-neutral/i.test(html), page + ' states vendor-neutral');
  check(!nameRe.test(html), page + ' has no owner name');
});

const methodology = fs.readFileSync(path.join(root, 'methodology.html'), 'utf8');
check(methodology.indexOf('id="vendor-neutral"') !== -1, 'methodology has #vendor-neutral anchor');
check(/never ranking, evidence grade/.test(methodology), 'methodology: payment never buys ranking/evidence');
check(/Sponsored and Featured content is labelled/.test(methodology), 'methodology: sponsored content labelled');
check(/not a product certification/.test(methodology), 'methodology: Verified is not certification');
check(/not accredited to certify/.test(methodology), 'methodology: not accredited to certify');
check(/not a transformer factory or buyer/.test(methodology), 'methodology: not a factory or buyer');

const about = fs.readFileSync(path.join(root, 'about.html'), 'utf8');
check(/not a transformer factory or buyer/.test(about), 'about: not a factory or buyer');

const admin = fs.readFileSync(path.join(root, 'admin/operations.html'), 'utf8');
check(!nameRe.test(admin), 'admin/operations.html has no owner name (incl. repo URLs)');

if (failed) { console.error(failed + ' vendor-neutral trust failure(s)'); process.exit(1); }
console.log('vendor-neutral trust OK');
