#!/usr/bin/env node
'use strict';

const fs = require('fs');
const path = require('path');

const files = [
  'manufacturers/turkiye.html',
  'manufacturers/distribution-transformers/turkiye/index.html',
  'manufacturers/dry-type-transformers/turkiye/index.html'
];

const required = [
  'What this directory can tell you',
  'Before requesting a quote:',
  'Profile coverage',
  'evidence:'
];

for (const file of files) {
  const full = path.join(process.cwd(), file);
  if (!fs.existsSync(full)) throw new Error('missing generated directory page: ' + file);
  const html = fs.readFileSync(full, 'utf8');
  for (const marker of required) {
    if (!html.includes(marker)) throw new Error(file + ' missing directory evidence marker: ' + marker);
  }
  if (html.includes('undefined') || html.includes('[object Object]')) {
    throw new Error(file + ' contains an unrendered value');
  }
}

console.log('manufacturer directory enrichment regression: ok');
