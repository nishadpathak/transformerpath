#!/usr/bin/env node
'use strict';
/* Writes data-centre-stages/index.html from data/datacentre-stages.json.
 * Fails if a record breaks the stage rules (dated source per stage, MW apart
 * from MVA, already-bought basis, energised off the active list).
 * --check exits 1 if the committed page is out of date. */
const fs = require('fs');
const path = require('path');
const T = require('../lib/datacentre-stages');
const ROOT = path.join(__dirname, '..');
const data = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/datacentre-stages.json'), 'utf8'));
const errors = T.validate(data);
if (errors.length) { console.error('data-centre stage data:\n  ' + errors.join('\n  ')); process.exit(1); }
const out = path.join(ROOT, 'data-centre-stages/index.html');
const html = T.render(data);
if (process.argv.includes('--check')) {
  const cur = fs.existsSync(out) ? fs.readFileSync(out, 'utf8') : '';
  if (cur !== html) { console.error('data-centre-stages/index.html is out of date: run node scripts/write-datacentre-stages.js'); process.exit(1); }
  console.log('data-centre stages page up to date');
} else {
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, html);
  console.log('wrote ' + path.relative(ROOT, out));
}
