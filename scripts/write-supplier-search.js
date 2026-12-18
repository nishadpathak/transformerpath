#!/usr/bin/env node
'use strict';
/* Writes directory/supplier-search/index.html from the documented
 * deliveries, makers' stated ratings and the Europe directory. --check exits
 * 1 if the committed page is out of date. */
const fs = require('fs');
const path = require('path');
const P = require('../lib/supplier-search-page');
const ROOT = path.join(__dirname, '..');
const out = path.join(ROOT, 'directory/supplier-search/index.html');
const html = P.render(P.buildData(ROOT));
if (process.argv.includes('--check')) {
  const cur = fs.existsSync(out) ? fs.readFileSync(out, 'utf8') : '';
  if (cur !== html) { console.error('directory/supplier-search/index.html is out of date: run node scripts/write-supplier-search.js'); process.exit(1); }
  console.log('supplier search page up to date');
} else {
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, html);
  console.log('wrote ' + path.relative(ROOT, out));
}
