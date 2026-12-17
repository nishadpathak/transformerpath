'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const read = (rel) => fs.readFileSync(path.join(__dirname, '..', rel), 'utf8');
const catalogue = read('books.html');
assert.match(catalogue, /Volumes 1 and 2 are being prepared for release and are not on sale yet/);
assert.match(catalogue, /Neither is available to order yet/);
assert.doesNotMatch(catalogue, /book_waitlist|href="\/subscribe\.html"|✓ Available|notify me/i);
for (let n = 0; n <= 22; n++) {
  const page = read('books/volume-' + n + '/index.html');
  assert.doesNotMatch(page, /book_waitlist|href="\.\.\/\.\.\/subscribe\.html"|now available|volumes available now/i);
  if (n === 1 || n === 2) {
    assert.ok(catalogue.includes('href="/books/volume-' + n + '/">View Volume ' + n + ' overview</a>'));
    assert.match(page, /Edition 1, is being prepared for release\. It is not on sale yet/);
    assert.match(page, /name="description" content="[^"]*Release in preparation/);
  } else {
    assert.match(page, /In development &mdash;/);
  }
  assert.match(page, /See the Learn series path/);
}
console.log('Books catalogue and all 23 generated volumes: accurate status, no false waitlist.');
