'use strict';
/* Idempotent injector for the tenders-hub AEO Q&A + FAQPage schema
 * into the committed source page. The hub regenerates during the
 * Netlify build, so build-seo-pass.js stamps dist/ again via the
 * same lib. */
const fs = require('fs');
const path = require('path');
const { stamp } = require('../lib/tenders-aeo');

const file = path.join(__dirname, '..', 'tenders.html');
const before = fs.readFileSync(file, 'utf8');
const after = stamp(before, 'tenders.html');
if (after !== before) fs.writeFileSync(file, after);
console.log('tenders AEO injected: tenders.html');
