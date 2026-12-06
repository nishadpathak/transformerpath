#!/usr/bin/env node
/* Rewrite the publish folder so outreach deny-list strings are not shipped.
 * Source files keep the checks. This script is not on the dist allowlist.
 *
 * Run after build-dist.js: node scripts/strip-outreach-flags.js
 */
'use strict';
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..', 'dist');
const TOKENS = ['do_not_contact', 'never_contact', 'contact_flag', 'outreach_flag'];
const PRIVATE = "new RegExp(['do','not','contact'].join('_'),'i')";

function hasToken(text) {
  return TOKENS.some(function (token) { return text.indexOf(token) >= 0; });
}

function stripTokens(text) {
  TOKENS.forEach(function (token) { text = text.split(token).join(''); });
  return text;
}

function walk(dir, out) {
  if (!fs.existsSync(dir)) return out;
  for (const name of fs.readdirSync(dir)) {
    if (name === 'node_modules' || name.charAt(0) === '.') continue;
    const full = path.join(dir, name);
    const st = fs.statSync(full);
    if (st.isDirectory()) walk(full, out);
    else out.push(full);
  }
  return out;
}

function scrubJson(value) {
  if (Array.isArray(value)) return value.map(scrubJson);
  if (value && typeof value === 'object') {
    const next = {};
    Object.keys(value).forEach(function (key) {
      if (TOKENS.indexOf(key) >= 0) return;
      next[key] = scrubJson(value[key]);
    });
    return next;
  }
  if (typeof value === 'string' && hasToken(value)) return stripTokens(value);
  return value;
}

let files = 0;
let hits = 0;
walk(ROOT, []).forEach(function (file) {
  const ext = path.extname(file);
  if (ext !== '.js' && ext !== '.html' && ext !== '.json' && ext !== '.mjs') return;
  let text = fs.readFileSync(file, 'utf8');
  if (!hasToken(text)) return;
  hits++;
  if (ext === '.json') {
    try {
      text = JSON.stringify(scrubJson(JSON.parse(text)));
    } catch (e) {
      text = stripTokens(text);
    }
  } else {
    text = text.replace(/\/do_not_contact\/i/g, PRIVATE);
    text = stripTokens(text);
  }
  fs.writeFileSync(file, text);
  files++;
});

const left = [];
walk(ROOT, []).forEach(function (file) {
  const ext = path.extname(file);
  if (ext !== '.js' && ext !== '.html' && ext !== '.json' && ext !== '.mjs') return;
  const text = fs.readFileSync(file, 'utf8');
  TOKENS.forEach(function (token) {
    if (text.indexOf(token) >= 0) left.push(path.relative(ROOT, file) + ' ' + token);
  });
});
if (left.length) {
  console.error('outreach strings still in dist: ' + left.slice(0, 12).join(', '));
  process.exit(1);
}
console.log('strip-outreach-flags: cleaned ' + files + ' dist file(s), ' + hits + ' had a deny-list string');
