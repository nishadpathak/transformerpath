'use strict';
/* Manufacturer links emitted by the intelligence and map builders must be
 * root-absolute. A relative manufacturers/<slug>/ href on a nested URL
 * becomes /manufacturers/manufacturers/<slug>/. */
const assert = require('assert');
const fs = require('fs');

const intel = fs.readFileSync('build-intelligence.js', 'utf8');
const map = fs.readFileSync('build-map.js', 'utf8');
const redirects = fs.readFileSync('_redirects', 'utf8');
const page = fs.readFileSync('intelligence.html', 'utf8');

assert(intel.indexOf('href="/manufacturers/') !== -1, 'intelligence builder must emit root-absolute manufacturer links');
assert(intel.indexOf('href="manufacturers/') === -1, 'intelligence builder must not emit relative manufacturer links');
assert(map.indexOf("return '/manufacturers/' + slug + '/'") !== -1, 'map builder must emit root-absolute manufacturer links');
assert(redirects.indexOf('/manufacturers/manufacturers/*  /manufacturers/:splat  301') !== -1);
assert(redirects.indexOf('/directory/country/paraguay/  /manufacturers/paraguay.html  301') !== -1);
assert(redirects.indexOf('/manufacturers/sgb-smit/  /manufacturers/sgb-smit-group/  301') !== -1);
assert(fs.existsSync('manufacturers/sgb-smit-group/index.html'), 'SGB-SMIT redirect target must exist');
assert(fs.existsSync('manufacturers/paraguay.html'), 'Paraguay redirect target must exist');
assert(page.indexOf('href="manufacturers/') === -1, 'intelligence.html must not keep relative manufacturer links');

console.log('manufacturer-root-links.test.js PASS');
