#!/usr/bin/env node
'use strict';
/* Writes tender-watch/sample/index.html, the sample change record, from
 * data/tender-alert-trial.json. Fails if the ten-notice trial data breaks the
 * format rules. --check exits 1 if the committed page is out of date. */
const fs = require('fs');
const path = require('path');
const T = require('../lib/tender-alert');
const ROOT = path.join(__dirname, '..');
const data = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/tender-alert-trial.json'), 'utf8'));
const errors = T.validate(data);
if (errors.length) { console.error('tender alert trial data:\n  ' + errors.join('\n  ')); process.exit(1); }
const out = path.join(ROOT, 'tender-watch/sample/index.html');
const html = T.render(data);
if (process.argv.includes('--check')) {
  const cur = fs.existsSync(out) ? fs.readFileSync(out, 'utf8') : '';
  if (cur !== html) { console.error('tender-watch/sample/index.html is out of date: run node scripts/write-tender-alert.js'); process.exit(1); }
  console.log('sample tender alert up to date');
} else {
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, html);
  console.log('wrote ' + path.relative(ROOT, out));
}
