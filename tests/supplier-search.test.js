'use strict';
// Plain-language supplier search: ten real buyer questions, each answer with
// its source, and no way for a paid listing to move a result.
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const S = require('../lib/supplier-search');
const P = require('../lib/supplier-search-page');
const ROOT = path.join(__dirname, '..');
const data = P.buildData(ROOT);

const html = fs.readFileSync(path.join(ROOT, 'directory/supplier-search/index.html'), 'utf8');
assert.strictEqual(html, P.render(data), 'committed page matches the data: run node scripts/write-supplier-search.js');

// Ten questions taken from real buyer notices on the tender board, plus the
// example asked for. Each lists the kV and MVA the search should read.
const QUESTIONS = [
  ['132/33 kV, 50 MVA, European manufacturers', 132, 50],
  ['410/120/15.75 kV autotransformer, 450 MVA, for PSE in Poland', 410, 450],
  ['230/120 kV autotransformer, 275 MVA', 230, 275],
  ['410/230 kV, 500 MVA autotransformer', 410, 500],
  ['65/16.5 kV transformer, 32 MVA ONAF, Switzerland', 65, 32],
  ['three 23 MVA transformers for a hydro plant in Switzerland', null, 23],
  ['110/23 kV three-phase oil power transformers, Slovakia', 110, null],
  ['765/400 kV single-phase 500 MVA transformers', 765, 500],
  ['115 kV to 13.2 kV, 20 MVA with load tap changers', 115, 20],
  ['24 kV oil-filled distribution transformers, Germany', 24, null]
];

for (const [q, kv, mva] of QUESTIONS) {
  const r = S.match(q, data);
  assert.strictEqual(r.query.kv, kv, q + ': reads kV');
  assert.strictEqual(r.query.mva, mva, q + ': reads MVA');
  assert(r.matches.length + r.near.length > 0, q + ': has an answer');
  for (const e of r.matches) {
    assert(e.reasons.length, q + ': ' + e.name + ' says why it matches');
    for (const why of e.reasons) assert(/^https:\/\//.test(why.source) && why.text, q + ': ' + e.name + ' reason has a source');
    if (e.kind === 'delivery') {
      const d = e.reasons[0];
      assert(kv == null || d.kv >= kv, q + ': delivery covers kV');
      assert(mva == null || d.mva >= mva, q + ': delivery covers MVA');
    } else {
      assert.strictEqual(e.kind, 'capability');
      if (kv != null) assert(e.reasons.some((x) => x.kv >= kv), q + ': stated kV covers');
      if (mva != null) assert(e.reasons.some((x) => x.mva >= mva), q + ': stated MVA covers');
    }
  }
  for (const e of r.near) {
    assert(e.gaps.length && e.reasons.every((x) => /^https:\/\//.test(x.source)), q + ': ' + e.name + ' near match shows the gap and its sources');
  }
  // Near matches and makers with no evidence never mix.
  const names = new Set(r.near.map((e) => e.slug));
  assert(r.missing.every((e) => !names.has(e.slug)) && r.matches.every((e) => !names.has(e.slug)), q + ': groups are apart');
  const sourced = new Set(data.makers.map((m) => m.slug).concat(data.deliveries.map((d) => d.slug)));
  assert(r.missing.every((e) => !sourced.has(e.slug)), q + ': makers with a source are not listed as missing');
}

// The example: the documented 220 kV, 400 MVA delivery is shown first, with its source.
const ex = S.match(QUESTIONS[0][0], data);
assert.strictEqual(ex.matches[0].kind, 'delivery');
assert(/^https:\/\/www\.sgb-smit\.com\//.test(ex.matches[0].reasons[0].source));
// A much larger delivery is not treated as proof of a small rating.
const small = S.match('24 kV oil-filled distribution transformers', data);
assert(small.matches.every((e) => e.kind === 'capability' && e.scale), 'small ask: only stated ranges, each marked');
assert(small.near.some((e) => /much larger units/.test(e.gaps.join(' '))), 'small ask: big deliveries explained');
// A question with no rating asks for one; outside Europe is said plainly.
assert(/Add a voltage/.test(S.match('transformer suppliers', data).note));
assert.strictEqual(S.parse('500 MVA, Chinese makers').outside, 'Chinese');
assert.strictEqual(S.parse('750 kVA dry-type').mva, 0.75);

// Paid placement cannot change a result: commercial fields are never read.
const paid = JSON.parse(JSON.stringify(data));
paid.makers.forEach((m) => Object.assign(m, { plan: 'verified', featured: true, paid: true, badge: 'Verified', rank: 1 }));
paid.unsourced.forEach((m, i) => Object.assign(m, { plan: i % 2 ? 'featured' : 'verified', featured: true, paid: true }));
paid.makers.reverse(); paid.unsourced.reverse(); paid.deliveries.reverse();
for (const [q] of QUESTIONS) assert.deepStrictEqual(S.match(q, paid), S.match(q, data), q + ': same answer with paid flags and shuffled input');
const src = fs.readFileSync(path.join(ROOT, 'lib/supplier-search.js'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
assert(!/\b(paid|plan|featured|badge|verified_manufacturer|claim)\b/.test(src), 'matching code reads no commercial field');

// Page: the first answer is server-rendered, the browser uses the same code.
assert(html.includes('Read as: highest voltage <strong>132 kV</strong>, power <strong>50 MVA</strong>'));
assert(/paying cannot change the results/.test(html) && html.includes('TransformerPath Team'));
assert(!/checkout|buy\.stripe|\$\d/.test(html.replace(/"priceCurrency":"USD"|"price":"0"/g, '')), 'sells nothing');
const script = html.match(/<script>(\(function\(\)\{function fmt[\s\S]*?)<\/script>/)[1];
for (const [q] of QUESTIONS) {
  const out = { innerHTML: '' };
  const form = { q: { value: '' }, addEventListener() {} };
  vm.runInNewContext(script, { document: { getElementById: (id) => (id === 'ss-form' ? form : id === 'ss-results' ? out : null), querySelectorAll: () => [] }, location: { search: '?q=' + encodeURIComponent(q) }, URLSearchParams, history: { replaceState() {} } });
  assert.strictEqual(out.innerHTML, P.resultsHtml(S.match(q, data)), q + ': browser answer equals the server answer');
}
const ld = JSON.parse(html.match(/<script type="application\/ld\+json">([^<]+)<\/script>/)[1]);
assert(ld['@graph'].some((n) => n['@type'] === 'FAQPage'));

console.log('supplier-search PASS (' + QUESTIONS.length + ' buyer questions)');

// European decimal commas are read as decimals, thousands commas still drop.
{
  const ssD = require('../lib/supplier-search');
  const a = ssD.parse('31,5 MVA 132,5 kV');
  require('assert').strictEqual(a.mva, 31.5, 'decimal comma MVA');
  require('assert').strictEqual(a.kv, 132.5, 'decimal comma kV');
  require('assert').strictEqual(ssD.parse('2,500 kVA 11 kV').mva, 2.5, 'thousands comma kVA');
  require('assert').strictEqual(ssD.parse('31.5 MVA, 132 kV').kv, 132, 'list comma is not a decimal');
  require('assert').strictEqual(ssD.parse('1.234,5 MVA').mva, 1234.5, 'grouped European decimal');
  require('assert').strictEqual(ssD.parse('1 600,5 kVA 20 kV').mva, 1.6005, 'space-grouped European decimal');
  require('assert').strictEqual(ssD.parse('1,250.5 kVA').mva, 1.2505, 'English grouped decimal');
  require('assert').strictEqual(ssD.parse('1 500 MVA 400 kV').mva, 1500, 'space-grouped MVA');
  require('assert').strictEqual(ssD.parse('1 500 kVA 11 kV').mva, 1.5, 'space-grouped kVA');
  require('assert').strictEqual(ssD.parse('show us 132/33 kV, 50 MVA').outside, null, 'the word us is not a country');
  require('assert').ok(ssD.parse('132 kV 50 MVA from the US').outside, 'US is still read as outside Europe');
  require('assert').ok(ssD.parse('132 kV 50 MVA made in the u.s.a.').outside, 'u.s.a. is still read as outside Europe');
  require('assert').strictEqual(ssD.parse('66 132 kV 40 MVA').kv, 132, 'a list of voltages is not joined');
  require('assert').strictEqual(ssD.parse('50 500 MVA 400 kV').mva, 500, 'an impossible joined MVA is not used');
  require('assert').strictEqual(ssD.parse('lot 2 500 kVA 11 kV').mva, 0.5, 'a lot number is not joined to the rating');
  require('assert').ok(ssD.parse('132 kV 50 MVA made in the U.S').outside, 'U.S without the last period is outside Europe');
  require('assert').strictEqual(ssD.parse('show us 132/33 kV, 50 MVA').outside, null, 'us still not a country');
  require('assert').strictEqual(ssD.parse('280/140/140 MVA 400 kV').mva, 280, 'a slash MVA rating keeps the highest winding');
  require('assert').strictEqual(ssD.parse('25/31.5 MVA 132 kV').mva, 31.5, 'ONAN/ONAF slash rating keeps the higher');
  require('assert').strictEqual(ssD.parse('1 500/750 MVA 400 kV').mva, 1500, 'a space-grouped first winding in a slash rating is joined');
  require('assert').strictEqual(ssD.parse('750/1 500 MVA 400 kV').mva, 1500, 'a space-grouped last winding in a slash rating is joined');
  console.log('supplier search: decimal comma checks PASS');
}
