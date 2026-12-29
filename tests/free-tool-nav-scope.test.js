'use strict';
const assert=require('node:assert/strict');
const fs=require('fs');
const {headerFor,FREE_TOOL_FILES}=require('../lib/free-tool-nav-scope');
const original=fs.readFileSync('_partials/header.html','utf8');
const hrefs=s=>[...s.matchAll(/href="([^"]+)"/g)].map(x=>x[1]);
for(const file of FREE_TOOL_FILES){
 const changed=headerFor(file,original);
 assert(!/\$\d/.test(changed));
 assert.deepEqual(hrefs(changed),hrefs(original));
 assert.equal(headerFor(file,changed),changed);
 const page=fs.readFileSync(file,'utf8');
 assert(!/\$\d/.test(page.match(/<header\b[\s\S]*?<\/header>/)[0]));
}
for(const file of ['pricing.html','directory.html','tools/request-urgent.html'])assert.equal(headerFor(file,original),original);
assert(/\$199/.test(original));
assert(fs.readFileSync('build-rental-emergency.js','utf8').includes("headerFor('request-urgent.html', HEAD)"));
assert(fs.readFileSync('build-header-consistency.js','utf8').includes('headerFor(file, absChrome ? ABS : REL)'));
console.log('Free tool nav scope: labels, links, unrelated pages and both generators passed');
