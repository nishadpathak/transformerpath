#!/usr/bin/env node
/* Brand binaries are stored as base64 text (brand/*.b64) because the
 * snapshot push route cannot carry binary files. Decode them in place
 * at build start so dist ships the real PNG/ICO assets. */
'use strict';
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
let n = 0;
function walk(dir) {
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, ent.name);
    if (ent.isDirectory()) walk(p);
    else if (ent.name.endsWith('.b64')) {
      const target = p.slice(0, -4);
      fs.writeFileSync(target, Buffer.from(fs.readFileSync(p, 'utf8').trim(), 'base64'));
      n++;
    }
  }
}
walk(path.join(root, 'brand'));
for (const f of ['apple-touch-icon.png.b64', 'favicon.ico.b64']) {
  const p = path.join(root, f);
  if (fs.existsSync(p)) { fs.writeFileSync(p.slice(0, -4), Buffer.from(fs.readFileSync(p, 'utf8').trim(), 'base64')); n++; }
}
console.log('decoded brand assets:', n);
