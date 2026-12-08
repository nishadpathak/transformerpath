'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const {literal, milestone, validDate, sequence, evidenceReminder} = require('../quote-review/compare');

assert.equal(literal(' 5.75% ', ''), 'Not stated in quote');
assert.equal(literal('5.75%', 'Not specified'), 'Not stated in quote');
assert.equal(literal('5.75%', 'Not applicable'), 'Not stated in quote');
assert.equal(literal('', '5.75%'), 'Requirement not stated');
assert.equal(literal(' 5.75% ', '5.75%'), 'Same text · verify scope');
assert.equal(literal('5.75% at 75 C', '5.75% at 85 C'), 'Different text · review');
assert.equal(literal('1 MVA', '1000 kVA'), 'Different text · review');
assert.equal(literal('Dyn11', 'dyn11'), 'Different text · review');
assert.equal(literal('5.75%', '0'), 'Different text · review');
assert.equal(literal('', ''), 'Not stated in quote');
assert.equal(milestone('2027-06-12', '', 'committed'), 'No date stated');
assert.equal(milestone('2027-06-12', '2027-06-12', 'estimated'), 'Estimate · on/before target');
assert.equal(milestone('2027-06-12', '2027-06-19', 'committed'), 'Quoted commitment · after target');
assert.equal(milestone('2027-06-12', '2027-06-11', ''), 'Basis not stated · on/before target');
assert.equal(milestone('', '2027-06-12', 'unrecognized'), 'Basis not stated · no target date');
assert.equal(milestone('2027-06-12', '2027-06', 'committed'), 'Check date entry');
assert.equal(milestone('2027-02-29', '2027-02-28', ''), 'Check date entry');
assert.equal(validDate('2028-02-29'), true);
assert.equal(validDate('2027-04-31'), false);
assert.equal(validDate('0000-04-30'), false);

const folder = 'quote-review/';
const rfq = fs.readFileSync('rfq.html', 'utf8');
assert(rfq.includes('href="/quote-review/"'));
const page = fs.readFileSync(folder + 'index.html', 'utf8');
assert(!/<form\b|type="submit"|\?[^"']*quote/i.test(page), 'no quote form or prefill query');
assert(page.includes("connect-src 'none'") && page.includes("form-action 'none'"));
assert(page.includes('data-quote-fields') && page.includes('data-quote-fallback') && page.includes('data-quote-printout'));
assert(page.includes('<script src="/quote-review/compare.js" defer>'));
assert.equal((page.match(/<script\b/g) || []).length, 1);
assert(fs.readFileSync('build-dist.js','utf8').includes("'quote-review',"));
const script = fs.readFileSync(folder + 'compare.js', 'utf8');
assert(!/\b(?:fetch|XMLHttpRequest|sendBeacon|localStorage|sessionStorage|innerHTML|indexedDB)\b/.test(script));
assert.match(sequence({fat:'2027-05-25',slot:'2027-06-01'}, 'start')[0], /production start/);
assert.match(sequence({fat:'2027-05-25',slot:'2027-06-01'}, '')[0], /reservation/);
assert.equal(sequence({fat:'2027-05-25',slot:'2027-06-01'}, 'reservation').length, 0);
assert.equal(sequence({slot:'2027-06-01',fat:'2027-06-02',dispatch:'2027-06-04',arrival:'2027-06-03'}, 'start').length, 1);
assert.equal(sequence({slot:'2027-06-01',fat:'2027-06-02',dispatch:'2027-06-04',arrival:'2027-06-05'}, 'start').length, 0);
assert.match(evidenceReminder('reviewed', 'Quoted wording', '', ''), /exact revision/);
assert.match(evidenceReminder('na', '', '', ''), /buyer-approved/);
assert.equal(evidenceReminder('received', 'Manual 5 Dec', 'Rev A', ''), '');

/* Exercise the actual Print button and capture its visible DOM before cleanup. */
function printFixture(mount) {
  const ids = new Map();
  const selectors = new Map();
  const doc = { createElement: (tag) => new Element(tag) };
  class Element {
    constructor(tag) { this.tagName = tag.toUpperCase(); this.ownerDocument = doc; this.children = []; this.value = ''; this.textContent = ''; this.events = {}; }
    set id(v) { this._id = v; ids.set(v, this); }
    get id() { return this._id; }
    appendChild(el) { this.children.push(el); }
    replaceChildren() { this.children = []; }
    setAttribute() {}
    addEventListener(event, handler) { this.events[event] = handler; }
    querySelector(s) { return selectors.get(s); }
    get selectedOptions() { return this.children.filter((el) => el.value === this.value); }
    readText() { return [this.textContent, ...this.children.map((e) => e.readText())].filter(Boolean).join('\n'); }
  }
  const root = new Element('main');
  for (const name of ['fields','status','clear','print','printout','fallback']) selectors.set('[data-quote-' + name + ']', new Element('div'));
  let snapshot = '';
  const output = root.querySelector('[data-quote-printout]');
  doc.defaultView = { print: () => { assert.equal(output.hidden, false); snapshot = output.readText(); } };
  mount(root);
  const set = (id, value) => { ids.get('qc-' + id).value = value; };
  const print = () => { root.querySelector('[data-quote-print]').events.click(); assert.equal(output.hidden, true); assert.equal(output.children.length, 0); return snapshot; };
  assert.doesNotMatch(print(), /Technical terms and delivery dates/);
  set('price-0', '5 lines, 14 units');
  set('price-1', 'USD 115,000 for 5 lines, 14 units');
  set('price-2', 'USD 113,000 for 3 lines, 8 units');
  set('slot-1', '2027-03-12');
  set('slot-1-basis', 'estimated');
  set('delivery-1', 'DAP Example Depot');
  const printed = print();
  assert.match(printed, /Package totals are not comparable when they cover different line items or quantities/);
  assert.match(printed, /Delivery term and named place\nRequirement: Requirement not stated\nQuote A: DAP Example Depot \(Requirement not stated\)\nQuote B: Not stated in quote/);
  assert.match(printed, /Quote A: USD 115,000 for 5 lines, 14 units \(Different text · review\)/);
  assert.match(printed, /Quote B: USD 113,000 for 3 lines, 8 units \(Different text · review\)/);
  assert.match(printed, /Quote A: 2027-03-12 \(Estimate · no target date\)/);
  assert.match(printed, /Arrival at the named site\nRequirement: Requirement not stated\nQuote A: No date stated\nQuote B: No date stated/);
  assert.doesNotMatch(printed, /Impedance and basis/);
  assert.match(printed, /Critical parts allocation \/ Quote A \/ Evidence status: Not supplied/);
}
printFixture(require('../quote-review/compare').mount);

console.log('RFQ private quote comparison tests passed');
