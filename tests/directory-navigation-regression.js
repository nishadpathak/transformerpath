#!/usr/bin/env node
'use strict';

const fs = require('fs');

const header = fs.readFileSync('_partials/header.html', 'utf8');
const nav = fs.readFileSync('directory-nav.js', 'utf8');

for (const marker of ['/directory-nav.js?v=1', 'Directory sections', 'Manufacturers', 'Components & materials', 'Post an RFQ']) {
  if (!(header + nav).includes(marker)) throw new Error('directory navigation missing: ' + marker);
}

if (!nav.includes('aria-current="page"') || !nav.includes('directory-local-nav')) {
  throw new Error('directory navigation has no active-state or local-nav hook');
}

console.log('directory navigation regression: ok');
