/* Titles for the 29 Nov 2026 defect list.
 *
 * Each value is the QA suggested title. When that title plus
 * " | TransformerPath" would pass 65 characters, the brand is left off.
 * The words of the suggestion are not cut. Two Coiltech hubs shared one
 * suggestion; those two use the edition names published on each hub.
 */
'use strict';
const fs = require('fs');
const path = require('path');

let cache = null;

function map() {
  if (!cache) {
    cache = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data/title-defect-fixes.json'), 'utf8'));
  }
  return cache;
}

function forRel(rel) {
  return map()[String(rel || '')] || '';
}

module.exports = { forRel: forRel, map: map };
