'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const factory = path.join(__dirname, '..', 'learn', 'factory-path');
const read = (file) => fs.readFileSync(path.join(factory, file), 'utf8');
const page = read('test-bay/index.html');
for (const file of ['index.html', 'fat/index.html']) {
  assert.match(read(file), /href="\/learn\/factory-path\/test-bay\/"/);
}
assert.match(page, /<link rel="canonical" href="https:\/\/transformerpath\.com\/learn\/factory-path\/test-bay\/">/);
assert.match(page, /<noscript>[\s\S]+?<\/noscript>/);
assert.equal((page.match(/<summary>Read the reasoning<\/summary>/g) || []).length, 3);
assert.match(page, /href="\.\/review-sheet\.html"/);
assert.match(read('test-bay/review-sheet.html'), /not acceptance or release authorization/);
assert.match(read('test-bay/test-bay.css'), /@page\{size:A4/);
assert.match(page, /fictional exercise inputs, not universal test limits/);
assert.ok(!/<form\b|\bfetch\(|\blocalStorage\b/.test(page + read('test-bay/test-bay.js')));
const expected = Number(page.match(/Expected <strong>([\d.]+)/)[1]);
const measured = Number(page.match(/measured <strong>([\d.]+)/)[1]);
assert.equal(((measured - expected) / expected * 100).toFixed(2), '0.20');
assert.match(page, /<strong>\+0\.20%<\/strong>/);
const groups = Array.from({length: 3}, (_, i) => {
  const select = {value:'', addEventListener(ev, callback) { this[ev] = callback; }};
  const feedback = {textContent:''};
  const button = {addEventListener(ev, callback) { this[ev] = callback; }};
  return {hidden:true, dataset:{check:String(i)}, select, button, feedback,
    querySelector: (q) => ({select, button, '[role="status"]':feedback})[q]};
});
let didPrint = false;
const print = {hidden:true, addEventListener(ev, callback) { this[ev] = callback; }};
vm.runInNewContext(read('test-bay/test-bay.js'), {
  document:{querySelectorAll: () => groups, getElementById: () => print},
  window:{print: () => { didPrint = true; }}
});
for (const [i, group] of groups.entries()) {
  assert.equal(group.hidden, false);
  group.button.click();
  assert.match(group.feedback.textContent, /Choose an answer first/);
  group.select.value = ['failed', 'sqrt', 'cover'][i];
  group.button.click();
  assert.doesNotMatch(group.feedback.textContent, /^Correct\./);
  group.select.value = ['hold', 'row', 'missing'][i];
  group.select.change();
  assert.equal(group.feedback.textContent, '');
  group.button.click();
  assert.match(group.feedback.textContent, /^Correct\./);
}
assert.equal(print.hidden, false);
print.click();
assert.equal(didPrint, true);
console.log('Test Bay: both entry points, three decisions, no-JS fallback and print control verified.');
