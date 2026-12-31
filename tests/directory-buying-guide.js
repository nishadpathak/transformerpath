'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { guides, addGuide } = require('../lib/directory-buying-guide');
assert.equal(new Set(guides.map(r=>r[0])).size,guides.length);
for (const [key,question,answer,checks,...links] of guides) {
  const file = key+'.html';
  const html = addGuide(file,fs.readFileSync(file,'utf8'));
  assert(html.includes(question) && html.includes(answer),file);
  assert.equal(addGuide(file,html),html);
  assert.equal(checks.split(';').length,3);
  assert.equal(new Set(links).size,3);
  for (const target of links) {
    assert(fs.existsSync(target+'.html'),target);
    assert(html.includes('data-track-destination="'+target+'"'));
  }
}
console.log('Directory buying guides:',guides.length);
