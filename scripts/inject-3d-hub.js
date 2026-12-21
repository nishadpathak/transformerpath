#!/usr/bin/env node
/* Inject the answer-first 3D hub block + matching JSON-LD into the free
 * 3D explorer pages. Idempotent via data-3d-hub markers. Run after edits
 * to lib/three-d-hub.js. The block is a docked <details> panel so the
 * fullscreen canvas layout is untouched; content stays plain HTML. */
'use strict';
const fs = require('fs');
const path = require('path');
const { PAGES, hubHtml, hubSchema, HUB_CSS } = require('../lib/three-d-hub');
const root = path.join(__dirname, '..');

let changed = 0;
for (const file of Object.keys(PAGES)) {
  const full = path.join(root, file);
  let html = fs.readFileSync(full, 'utf8');
  const schema = '<script type="application/ld+json" data-3d-hub-schema>' +
    JSON.stringify(hubSchema(file)) + '</script>';
  html = html.replace(/<details id="three-d-hub" data-3d-hub>[\s\S]*?<\/details>\n?/, '');
  html = html.replace(/<style data-3d-hub-css>[\s\S]*?<\/style>\n?/, '');
  html = html.replace(/<script type="application\/ld\+json" data-3d-hub-schema>[\s\S]*?<\/script>\n?/, '');
  if (!html.includes('</head>')) throw new Error('no </head> in ' + file);
  if (!html.includes('<div id="help">')) throw new Error('no #help anchor in ' + file);
  html = html.replace('</head>', schema + '\n</head>');
  html = html.replace('<div id="help">', HUB_CSS + '\n' + hubHtml(file) + '\n<div id="help">');
  fs.writeFileSync(full, html);
  changed++;
}
console.log('3d hub injected into ' + changed + ' explorer pages');
