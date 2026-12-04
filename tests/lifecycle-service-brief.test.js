'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.resolve(__dirname, '..');
const read = (relative) => fs.readFileSync(path.join(root, relative), 'utf8');
const source = read('learn/repair-path/service-brief.js');
assert.doesNotMatch(source, /fetch\s*\(|sendBeacon|localStorage|sessionStorage|innerHTML|window\.open/);

async function verify(kind, fieldName) {
  const html = read(`learn/${kind}-path/index.html`);
  const section = html.split('id="service-brief"')[1].split('</section>')[0];
  assert.match(html, /href="#service-brief"/);
  assert.match(html, /<script defer src="\/learn\/repair-path\/service-brief\.js"/);
  assert.match(section, /<noscript>[^]*?<\/noscript>/);
  assert.match(section, /href="\/services\.html"/);
  assert.match(section, /href="\/laboratories\.html"/);
  assert.match(section, /does not submit your entries/);
  assert.doesNotMatch(section, /<form|type="submit"|name="(email|contact|supplier)"/);
  assert.equal([...section.matchAll(/data-brief-field="/g)].length, 6);
  assert.match(section, new RegExp(fieldName));

  const make = (props = {}) => Object.assign({
    hidden: true, value: '', addEventListener(name, fn) { this[name] = fn; },
    focus() { this.focused = true; }
  }, props);
  const input = make({ dataset: { briefField: fieldName } });
  const evidence = make({ dataset: { briefField: 'Available evidence' } });
  const title = `${kind} service quote brief`;
  const selectors = {
    h2: make({ textContent: title }),
    '[data-brief-result]': make(),
    '[data-brief-preview]': make(),
    '[data-brief-status]': make(),
    '[data-brief-local]': make(),
    '[data-brief-generate]': make(),
    '[data-brief-download]': make(),
    '[data-brief-clear]': make()
  };
  const panel = {
    dataset: { serviceBrief: kind },
    querySelector: (selector) => selectors[selector],
    querySelectorAll: () => [input, evidence]
  };
  let downloaded;
  let downloadBlob;
  vm.runInNewContext(source, {
    Blob,
    URL: {
      createObjectURL: (blob) => { downloadBlob = blob; return 'blob:fake'; },
      revokeObjectURL() {}
    },
    setTimeout: (fn) => fn(),
    document: {
      querySelectorAll: () => [panel],
      createElement: () => ({
        click() { downloaded = this.download; }, remove() {}
      }),
      body: { append() {} }
    }
  });
  const gen = selectors['[data-brief-generate]'];
  const preview = selectors['[data-brief-preview]'];
  const result = selectors['[data-brief-result]'];
  const download = selectors['[data-brief-download]'];
  assert.equal(selectors['[data-brief-local]'].hidden, false);
  gen.click();
  assert.equal(result.hidden, true);
  assert.equal(input.focused, true);
  assert.match(selectors['[data-brief-status]'].textContent, /Add at least one/);
  input.value = '  Unit-specific reference <b>as text</b>  ';
  gen.click();
  assert.equal(result.hidden, false);
  assert.match(preview.value, new RegExp(title.toUpperCase()));
  assert.match(preview.value, /Unit-specific reference <b>as text<\/b>/);
  assert.match(preview.value, /Available evidence: Unknown \/ not supplied/);
  assert.match(preview.value, /Not an order, test instruction, acceptance or operating clearance/);
  download.click();
  assert.equal(downloaded, `${kind}-service-brief.txt`);
  assert.equal(await downloadBlob.text(), preview.value);
  input.value = 'Another source reference';
  input.input();
  assert.equal(result.hidden, true);
  assert.equal(preview.value, '');
  gen.click();
  assert.match(preview.value, /Another source reference/);
  selectors['[data-brief-clear]'].click();
  assert.equal(input.value, '');
  assert.equal(result.hidden, true);
  assert.equal(preview.value, '');
}

(async () => {
  await verify('repair', 'Observations and prior work');
  await verify('installation', 'Delivery and site records');
  console.log('Lifecycle service briefs: separate scope, local export, no submission, stale draft invalidation and clear tested.');
})().catch((e) => { console.error(e); process.exitCode = 1; });
