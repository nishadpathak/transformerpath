'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.join(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const html = read('supplier-shortlist.html');
const script = read('tp-shortlist-pilot.js');
assert.match(html, /content="noindex,follow"/);
assert.match(html, /<fieldset id="shortlist-fields" disabled>/);
assert.match(html, /<noscript>.*mailto:hello@transformerpath\.com/);
assert.match(html, /Screened out:[\s\S]*?air-to-air/);
assert.match(read('buyers-guide.html'), /href="\/supplier-shortlist\.html"/);
assert.match(read('build-dist.js'), /'tp-shortlist-pilot.js'/);

function element() {
  const handlers = new Map();
  return {
    value: '', textContent: '', href: '', focused: false, hidden: false,
    addEventListener(type, listener) { handlers.set(type, listener); },
    fire(type, event) { handlers.get(type)?.(event); },
    focus() { this.focused = true; },
    select() {},
    setSelectionRange(start, end) { this.selection = [start, end]; }
  };
}
const ids = Object.fromEntries(['tp-shortlist-pilot-form', 'shortlist-draft', 'shortlist-text',
  'shortlist-copy', 'shortlist-mail', 'shortlist-status', 'shortlist-example-button',
  'shortlist-fields'].map(id => [id, element()]));
const form = ids['tp-shortlist-pilot-form'];
const draft = ids['shortlist-draft'];
const text = ids['shortlist-text'];
const mail = ids['shortlist-mail'];
const example = ids['shortlist-example-button'];
const status = ids['shortlist-status'];
const fields = Object.fromEntries(['part','market','spec','quantity'].map(id => [id, element()]));
form.elements = { namedItem: id => fields[id] };
form.reportValidity = () => true;
draft.hidden = true;
example.hidden = true;
ids['shortlist-fields'].disabled = true;
vm.runInNewContext(script, { document: { getElementById: id => ids[id] }, navigator: {} });
assert.equal(ids['shortlist-fields'].disabled, false);
assert.equal(example.hidden, false);
const submit = () => {
  let prevented = false;
  form.fire('submit', { preventDefault() { prevented = true; } });
  assert.equal(prevented, true, 'no native form POST for any submit');
};
const reset = () => {
  form.fire('reset');
  for (const f of Object.values(fields)) f.value = '';
};
submit();
assert.equal(draft.hidden, true);
assert.match(status.textContent, /Enter an equipment name/);

fields.part.value = 'Do not replace my spec';
example.fire('click');
assert.equal(fields.part.value, 'Do not replace my spec');
assert.match(status.textContent, /entries were kept/);
reset();
example.fire('click');
assert.match(fields.spec.value, /36 kV equipment class, 630 A/);
submit();
assert.equal(draft.hidden, false);
assert.match(text.value, /^Practice example only\. Do not send\./);
assert.equal(mail.hidden, true);
assert.equal(mail.href, 'mailto:hello@transformerpath.com');
ids['shortlist-copy'].fire('click');
assert.deepEqual(text.selection, [0, text.value.length]);
reset();
assert.equal(draft.hidden, true);
assert.equal(text.value, '');

fields.part.value = '36 kV / 630 A + porcelain';
fields.market.value = 'Brazil';
fields.spec.value = 'EN 50180 & flange A.';
submit();
assert.equal(draft.hidden, false);
assert.equal(mail.hidden, false);
assert.match(mail.href, /^mailto:hello@transformerpath\.com\?/);
assert.equal(new URL(mail.href).searchParams.get('body'), text.value);
assert.match(text.value, /EN 50180 & flange A\./);
fields.part.value = 'Revised';
form.fire('input');
assert.equal(draft.hidden, true);
assert.equal(mail.href, 'mailto:hello@transformerpath.com');
assert.equal(text.value, '');
console.log('Supplier shortlist: validation, practice-only mode, real draft, edit/reset, and copy fallback passed.');
