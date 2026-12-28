'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { execFileSync } = require('node:child_process');

for (const builder of ['build-topic-hubs.js', 'build-materials-pages.js']) {
  execFileSync(process.execPath, [builder], { stdio: 'ignore' });
}

const hub = fs.readFileSync('topics/crgo/index.html', 'utf8');
const monitor = fs.readFileSync('materials/crgo/index.html', 'utf8');
assert.match(hub, /<title>Transformer Electrical Steel Suppliers \| TransformerPath<\/title>/);
assert.match(hub, /rel="canonical" href="https:\/\/transformerpath\.com\/topics\/crgo\/"/);
assert.match(hub, /<h2>Who supplies electrical steel for transformer cores\?<\/h2>/);
assert.match(hub, /grade or required loss limit and its test conditions/);
assert.match(hub, /not stock, delivery, or supplier qualification/);
assert.match(hub, /href="https:\/\/www\.nlmk\.com\/en\/products\/transformer-steel\/"/);
assert.match(hub, /href="\/materials\/crgo\/"/);
assert.match(hub, /href="\/rfq\.html"/);
assert.match(monitor, /href="\/topics\/crgo\/"/);
assert.match(monitor, /There is no public daily index for CRGO/);
assert.doesNotMatch(fs.readFileSync('topics/transformer-oil/index.html','utf8'), /Who supplies electrical steel/);
for (const f of ['materials/crgo/index.html', 'components.html', 'rfq.html']) assert.ok(fs.existsSync(f), f);
console.log('CRGO sourcing: title, canonical, direct answers, sources and local routes passed');
