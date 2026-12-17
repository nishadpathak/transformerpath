'use strict';
/* Idempotent injector for the calculator AEO block + FAQPage schema.
 * Run after editing lib/calculator-aeo.js; safe to run repeatedly. */
const fs = require('fs');
const path = require('path');
const { blockHtml, schemaHtml } = require('../lib/calculator-aeo');

const file = path.join(__dirname, '..', 'calculator.html');
let html = fs.readFileSync(file, 'utf8');

function replaceMarked(src, start, end, replacement, anchor, insertBefore) {
  const re = new RegExp(start.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') +
    '[\\s\\S]*?' + end.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  if (re.test(src)) return src.replace(re, replacement);
  if (!src.includes(anchor)) throw new Error('anchor not found: ' + anchor);
  return insertBefore
    ? src.replace(anchor, replacement + '\n' + anchor)
    : src.replace(anchor, anchor + '\n' + replacement);
}

html = replaceMarked(html, '<!-- calculator-aeo-schema:start -->',
  '<!-- calculator-aeo-schema:end -->', schemaHtml(), '</head>', true);
// block sits inside .wrap, above the workbench columns
const blockRe = /<!-- calculator-aeo:start -->[\s\S]*?<!-- calculator-aeo:end -->/;
if (blockRe.test(html)) {
  html = html.replace(blockRe, blockHtml());
} else {
  const anchor = '<div class="wrap">\n  <div class="cols">';
  if (!html.includes(anchor)) throw new Error('anchor not found: wrap/cols');
  html = html.replace(anchor, '<div class="wrap">\n' + blockHtml() + '\n  <div class="cols">');
}

fs.writeFileSync(file, html);
console.log('calculator AEO injected');
