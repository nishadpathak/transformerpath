#!/usr/bin/env node
/* Reach stamps: footer Facebook/Instagram/RSS, Organization sameAs,
 * OG/Twitter/RSS head completion and guides/intel/tenders share block.
 * Source-level checks; build-seo-pass.js stamps dist/ at deploy time. */
'use strict';
const fs = require('fs');
const path = require('path');
const assert = require('assert');
const root = path.join(__dirname, '..');
const read = function (p) { return fs.readFileSync(path.join(root, p), 'utf8'); };
const FB = 'https://www.facebook.com/profile.php?id=61597597895899';
const IG = 'https://www.instagram.com/transformer.path/';

const footer = read('_partials/footer.html');
assert.ok(footer.indexOf('href="' + FB + '"') !== -1, 'footer Facebook link');
assert.ok(footer.indexOf('href="' + IG + '"') !== -1, 'footer Instagram link');
assert.ok(footer.indexOf('href="/intel-feed.xml"') !== -1, 'footer RSS link');
assert.ok(footer.indexOf('href="https://x.com/transformerpath"') !== -1, 'footer X link kept');

const schema = read('lib/seo-schema.js');
assert.ok(schema.indexOf(FB) !== -1 && schema.indexOf(IG) !== -1, 'Organization sameAs FB/IG');

const pass = read('build-seo-pass.js');
['ensureHeadReach', 'ensureFooterSocial', 'stampShare', 'twitter:card',
 'twitter:site', 'application/rss+xml', 'facebook.com/sharer',
 'linkedin.com/sharing/share-offsite', 'x.com/intent/post',
 'data-tp-share'].forEach(function (needle) {
  assert.ok(pass.indexOf(needle) !== -1, 'build-seo-pass has ' + needle);
});
assert.ok(!new RegExp('nis' + 'had', 'i').test(footer), 'no personal name in footer');
console.log('REACH SOCIAL OK');
