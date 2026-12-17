'use strict';
/* Idempotent injector for directory-hub AEO blocks + FAQPage schema
 * into the committed source pages. Hubs regenerate during the Netlify
 * build, so build-seo-pass.js stamps dist/ again via the same lib. */
const fs = require('fs');
const path = require('path');
const { HUBS, stamp } = require('../lib/directories-aeo');

for (const h of HUBS) {
  const file = path.join(__dirname, '..', h.file);
  const before = fs.readFileSync(file, 'utf8');
  const after = stamp(before, h.file);
  if (after !== before) fs.writeFileSync(file, after);
  console.log('directories AEO injected: ' + h.file);
}
