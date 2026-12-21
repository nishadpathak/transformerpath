'use strict';
/* scripts/inject-automation-swipe-file.js — regenerate the 12 cards in
 * automation-swipe-file.html from lib/automation-swipe-file.js.
 * Idempotent: replaces only the marked block. */
const fs = require('fs');
const path = require('path');
const { AUTOMATIONS, renderCards } = require('../lib/automation-swipe-file');

const ROOT = path.join(__dirname, '..');
const pagePath = path.join(ROOT, 'automation-swipe-file.html');
const html = fs.readFileSync(pagePath, 'utf8');
const start = '<!-- automation-swipe-file:start -->';
const end = '<!-- automation-swipe-file:end -->';
const i = html.indexOf(start);
const j = html.indexOf(end);
if (i === -1 || j === -1 || j < i) {
  console.error('automation-swipe-file.html: markers not found');
  process.exit(1);
}
const next = html.slice(0, i + start.length) + '\n' + renderCards(AUTOMATIONS) + '\n' + html.slice(j);
fs.writeFileSync(pagePath, next);
console.log('automation-swipe-file.html: ' + AUTOMATIONS.length + ' cards regenerated');
