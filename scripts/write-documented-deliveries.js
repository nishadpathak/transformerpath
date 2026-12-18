#!/usr/bin/env node
'use strict';
/* Writes directory/documented-deliveries/index.html from
 * data/europe-documented-deliveries.json. --check exits 1 if the committed
 * page is out of date. */
const fs = require('fs');
const path = require('path');
const D = require('../lib/documented-deliveries');
const ROOT = path.join(__dirname, '..');
const data = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/europe-documented-deliveries.json'), 'utf8'));
const specs = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/manufacturer-specs.json'), 'utf8'));
const slugs = new Set(fs.readdirSync(path.join(ROOT, 'manufacturers'), { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name));
const errors = D.validate(data, { slugs });
if (errors.length) { console.error('documented deliveries: ' + errors.join('\n')); process.exit(1); }
const out = path.join(ROOT, 'directory/documented-deliveries/index.html');
const html = D.render(data, specs);
if (process.argv.includes('--check')) {
  const cur = fs.existsSync(out) ? fs.readFileSync(out, 'utf8') : '';
  if (cur !== html) { console.error('directory/documented-deliveries/index.html is out of date: run node scripts/write-documented-deliveries.js'); process.exit(1); }
  console.log('documented deliveries page up to date (' + data.deliveries.length + ' entries)');
} else {
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, html);
  console.log('wrote ' + path.relative(ROOT, out) + ' (' + data.deliveries.length + ' entries)');
}
