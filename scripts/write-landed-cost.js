#!/usr/bin/env node
'use strict';
/* Writes the fictional landed-cost example into tools/quote-equalizer/index.html,
 * between the landed-cost markers, with its styles. --check exits 1 if the
 * committed page is out of date. */
const fs = require('fs');
const path = require('path');
const L = require('../lib/landed-cost');
const file = path.join(__dirname, '..', 'tools/quote-equalizer/index.html');
const cur = fs.readFileSync(file, 'utf8');

function build(html) {
  let out = html;
  const css = '/*landed-cost*/' + L.CSS + '/*/landed-cost*/';
  if (/\/\*landed-cost\*\/[\s\S]*?\/\*\/landed-cost\*\//.test(out)) out = out.replace(/\/\*landed-cost\*\/[\s\S]*?\/\*\/landed-cost\*\//, css);
  else out = out.replace('</style>', css + '</style>');
  const section = L.renderSection();
  if (/<!-- landed-cost:start -->[\s\S]*?<!-- landed-cost:end -->/.test(out)) out = out.replace(/<!-- landed-cost:start -->[\s\S]*?<!-- landed-cost:end -->/, section);
  else {
    const anchor = '<div class="card"><h2>Quote Equalizer Pro';
    if (!out.includes(anchor)) throw new Error('quote equalizer page: anchor for the landed-cost section not found');
    out = out.replace(anchor, section + '\n' + anchor);
  }
  return out;
}

const next = build(cur);
if (process.argv.includes('--check')) {
  if (next !== cur) { console.error('tools/quote-equalizer/index.html landed-cost section is out of date: run node scripts/write-landed-cost.js'); process.exit(1); }
  console.log('landed-cost section up to date');
} else {
  fs.writeFileSync(file, next);
  console.log('wrote landed-cost section into tools/quote-equalizer/index.html');
}
