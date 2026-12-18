'use strict';
// Documented deliveries in Europe: evidence stays apart from stated capability.
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const D = require('../lib/documented-deliveries');
const ROOT = path.join(__dirname, '..');
const data = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/europe-documented-deliveries.json'), 'utf8'));
const specs = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/manufacturer-specs.json'), 'utf8'));
const slugs = new Set(fs.readdirSync(path.join(ROOT, 'manufacturers'), { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name));

assert.deepStrictEqual(D.validate(data, { slugs }), [], 'data is valid');
const html = fs.readFileSync(path.join(ROOT, 'directory/documented-deliveries/index.html'), 'utf8');
assert.strictEqual(html, D.render(data, specs), 'committed page matches the data');
assert(!/transformer-magazine|transformers-magazine/.test(JSON.stringify(data)), 'no blocked sources');

// Orders are refused, and a row needs a rating and a source.
const bad = { checked: '2026-12-18', deliveries: [Object.assign({}, data.deliveries[0], { status: 'ordered', kv: null, mva: null, source_url: 'http://x' })] };
const errs = D.validate(bad).join('\n');
assert(/orders do not count/.test(errs) && /needs kV or MVA/.test(errs) && /https/.test(errs), 'bad row rejected');

// Every entry shows source, date, customer and its own capability box.
for (const r of data.deliveries) {
  const at = html.indexOf('data-delivery="' + r.id + '"');
  assert(at > 0, r.id + ' rendered');
  const end = html.indexOf('</article>', at);
  const block = html.slice(at, end);
  assert(block.includes(r.source_url.replace(/&/g, '&amp;')), r.id + ' links its source');
  assert(block.includes('datetime="' + r.date + '"'), r.id + ' shows the source date');
  assert(/Stated capability \(the maker’s own claim/.test(block), r.id + ' labels capability as the maker’s claim');
  assert(block.includes('/claim-listing/' + r.slug + '/') && block.includes('Claim this listing (free)'), r.id + ' free claim link');
  assert(block.includes('/correct-company.html?company='), r.id + ' correction link');
  assert(!/checkout|paid=|verified_manufacturer|\$\d/.test(block), r.id + ' sells nothing');
}
// Capability numbers come from the maker's own source, not the delivery.
const he = D.capabilityFor(specs, 'hitachi-energy');
assert(he && he.kv.value === 1000, 'Hitachi Energy capability from specs');
assert.strictEqual(D.capabilityFor(specs, 'royal-smit-transformers-b-v-sgb-smit-group'), null, 'no capability when none is sourced');

// Not a ranking, no paid placement, credited to the team.
assert(/not a ranking, and no entry is paid/.test(html), 'says not a ranking');
assert(html.includes('TransformerPath Team'), 'team credit');
assert(!/Nishad|Pathak/i.test(html), 'no personal name');
const ld = JSON.parse(html.match(/<script type="application\/ld\+json">([^<]+)<\/script>/)[1]);
assert(ld['@graph'].some((n) => n['@type'] === 'Dataset') && ld['@graph'].some((n) => n['@type'] === 'FAQPage'), 'structured data');

// Filter: 400 kV leaves the 420 kV unit and hides rows without kV.
function makeDom(values) {
  const cards = data.deliveries.map((r) => ({ dataset: { kv: r.kv == null ? '' : String(r.kv), mva: r.mva == null ? '' : String(r.mva), country: r.country }, hidden: false, id: r.id }));
  const form = { kv: { value: values.kv || '' }, mva: { value: values.mva || '' }, country: { value: values.country || '' }, addEventListener() {} };
  const els = { 'dd-filter': form, 'dd-count': { textContent: '' }, 'dd-none': { hidden: true }, 'dd-kv-note': { hidden: true } };
  const document = { getElementById: (id) => els[id], querySelectorAll: () => cards };
  return { document, cards, els };
}
const script = html.match(/<script>(\(function\(\)\{var f=document\.getElementById\('dd-filter'\)[\s\S]*?)<\/script>/)[1];
let dom = makeDom({ kv: '400' });
vm.runInNewContext(script, { document: dom.document });
assert.deepStrictEqual(dom.cards.filter((c) => !c.hidden).map((c) => c.id).sort(), ['siemens-transnetbw-420kv-2015']);
assert.strictEqual(dom.els['dd-kv-note'].hidden, false, 'explains hidden rows');
dom = makeDom({ mva: '380', country: 'Germany' });
vm.runInNewContext(script, { document: dom.document });
assert.deepStrictEqual(dom.cards.filter((c) => !c.hidden).map((c) => c.id).sort(), ['hitachi-energy-tennet-hardebek-2026', 'siemens-transnetbw-420kv-2015']);
dom = makeDom({ kv: '800' });
vm.runInNewContext(script, { document: dom.document });
assert.strictEqual(dom.els['dd-none'].hidden, false, 'empty state shown');

// Linked from the Europe directory and hub, and listed in the sitemap.
assert(fs.readFileSync(path.join(ROOT, 'lib/directory-geo.js'), 'utf8').includes(D.PATH), 'Europe directory links the page');
assert(fs.readFileSync(path.join(ROOT, 'lib/regional-market-hubs.js'), 'utf8').includes(D.PATH), 'Europe hub links the page');
assert(fs.readFileSync(path.join(ROOT, 'sitemap-directory.xml'), 'utf8').includes('https://transformerpath.com' + D.PATH), 'in sitemap');
console.log('OK documented deliveries');
