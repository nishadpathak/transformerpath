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
const X = 'https://x.com/transformerpath';
const IG = 'https://www.instagram.com/transformer.path/';

const footer = read('_partials/footer.html');
assert.ok(footer.indexOf('href="' + FB + '"') !== -1, 'footer Facebook link');
assert.ok(footer.indexOf('href="' + IG + '"') !== -1, 'footer Instagram link');
assert.ok(footer.indexOf('href="/intel-feed.xml"') !== -1, 'footer RSS link');
assert.ok(footer.indexOf('href="https://x.com/transformerpath"') !== -1, 'footer X link kept');

const pass = read('build-seo-pass.js');
const schema = read('lib/seo-schema.js');
assert.ok(schema.indexOf(FB) !== -1 && schema.indexOf(IG) !== -1 && schema.indexOf(X) !== -1, 'Organization sameAs FB/IG/X');
assert.ok(pass.indexOf('TP_X') !== -1 && pass.indexOf('tp-x-follow') !== -1, 'build stamps footer X');
['index.html','about.html','contact.html','ecosystem.html','_partials/footer.html','_partials/header.html'].forEach(function(f){ const c=read(f); assert.ok(!new RegExp('nis'+'had'+'pat'+'hak|instagram\\.com/'+'nis'+'had|facebook\\.com/'+'nis'+'had','i').test(c), 'no personal handle in '+f); });

['ensureHeadReach', 'ensureFooterSocial', 'stampShare', 'twitter:card',
 'twitter:site', 'application/rss+xml', 'facebook.com/sharer',
 'linkedin.com/sharing/share-offsite', 'x.com/intent/post',
 'data-tp-share'].forEach(function (needle) {
  assert.ok(pass.indexOf(needle) !== -1, 'build-seo-pass has ' + needle);
});
const QUORA='https://www.quora.com/profile/TransformerPath';
assert.ok(footer.indexOf(QUORA)!==-1,'footer Quora');
assert.ok(schema.indexOf(QUORA)!==-1,'sameAs Quora');
const hub=read('social/index.html');
assert.ok(hub.indexOf('1,139 manufacturers')!==-1 && hub.indexOf('999 manufacturers')===-1,'hub census 1139');
assert.ok(hub.indexOf('Quora')!==-1 && hub.indexOf('Channel matrix')!==-1,'hub Quora+matrix');
console.log('REACH SOCIAL OK');
