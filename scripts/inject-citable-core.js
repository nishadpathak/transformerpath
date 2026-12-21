#!/usr/bin/env node
/* Regenerate citable-core blocks in committed hub source pages.
 * Idempotent: replaces only between citable-core markers, else inserts
 * directly below the first </h1>. build-seo-pass.js re-stamps dist, so
 * blocks also survive hub regeneration at build. */
'use strict';
const fs = require('fs');
const path = require('path');
const citable = require('../lib/citable-core');

const ROOT = path.join(__dirname, '..');
for (const rel of Object.keys(citable.BLOCKS)) {
  const file = path.join(ROOT, rel);
  const html = fs.readFileSync(file, 'utf8');
  const next = citable.stamp(html, rel);
  if (next === html && !html.includes('citable-core:start')) {
    console.error(rel + ': no </h1> found for citable-core block');
    process.exit(1);
  }
  fs.writeFileSync(file, next);
  console.log(rel + ': citable core ' + citable.wordCount(citable.BLOCKS[rel]) + ' words');
}
