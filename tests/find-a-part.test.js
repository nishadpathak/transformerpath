'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const parts = require('../tp-parts');
const page = fs.readFileSync('find-a-part.html', 'utf8');
const ids = Array.from(page.matchAll(/data-part-id="([^"]+)"/g), m => m[1]);
const original = ['tom','maddox-25kv','fibre-epoxy','massa-rip','nu-cork-kit','arci-punched','amorim-td1120','mac-r11','mac-rd11','mr-vrs-iii-1300-y'];
const equipment = ['mobil-gc-2','toga-gc-2','online-dga','osm2-pro','pocket-titrator-kf','es-2000','ac-dielectric-test-sets'];

assert.equal(ids.length, 17);
assert.equal(new Set(ids).size, 17);
assert.deepEqual(ids.slice(0, 10), original);
assert.deepEqual(ids.slice(10), equipment);
assert.equal((page.match(/Supplier specification/g) || []).length, original.length);
assert.equal((page.match(/<time datetime="2026-11-25">/g) || []).length, original.length);
assert.equal((page.match(/<time datetime="2027-01-01">/g) || []).length, equipment.length);
assert.equal((page.match(/data-shortlist="/g) || []).length, ids.length);
assert(page.includes('Distributor / stockist'));
for (const id of original) {
  const row = parts.decode(id)[0];
  assert(row, id);
  const profile = page.match(new RegExp('data-part-id="'+id+'"[\\s\\S]*?href="(/(?:accessories|manufacturers)/[^"]+/)"'));
  assert(profile, id);
  assert(fs.existsSync(profile[1].slice(1)+'index.html'), profile[1]);
}
for (const id of equipment) {
  const row = parts.decode(id)[0];
  assert(row, id);
  const card = page.match(new RegExp('data-part-id="'+id+'"[\\s\\S]*?</article>'))[0];
  assert.match(card, /Official product page/);
  assert.match(card, /href="https:\/\/energy-support\.de\/en\/produkte\//);
  assert.match(card, /href="\/education\/energy-support\/"/);
  assert.match(card, /<img src="\/media\/[^"]+\.webp" alt="[^"]+"/);
  assert(fs.existsSync('find-a-part/' + id + '/index.html'), id);
  assert(fs.existsSync(card.match(/src="\/(media\/[^"]+)"/)[1]));
  assert(!/elin|distributor|authori[sz]ed partner|\bagent\b/i.test(card));
}
assert(fs.existsSync('education/energy-support/index.html'));
assert(page.includes('src="/tp-parts.js?v=2"'));
assert(fs.readFileSync('rfq.html', 'utf8').includes('src="tp-parts.js?v=2"'));
assert(parts.filterMatch('RD11 on-load tap changer · 11 kV', 'rd11 11kV'));
assert(parts.filterMatch('Amorim Nitrile gasket material', 'nitrile gasket'));
assert(!parts.filterMatch('Nitrile gasket', '150 A'));
assert.equal(parts.draft('mac-r11,mac-rd11').category, 'Tap-Changers (OLTC/DETC)');
assert.deepEqual(parts.draft('mac-r11,mac-rd11').supplierSlugs, ['macpower-switchgear-pvt-ltd']);
assert.equal(parts.draft('nu-cork-kit').category, 'Other Components');
assert.equal(parts.draft('maddox-25kv').category, 'Bushings');
assert.equal(parts.draft('mobil-gc-2,toga-gc-2').category, 'Monitoring & Protection');
assert.equal(parts.draft('es-2000').category, 'Transformer Oil & Fluids');
assert.equal(parts.draft('osm2-pro').category, 'Testing / Site Services');
assert.equal(parts.draft('tom,nu-cork-kit'), null);
assert.equal(parts.draft('mobil-gc-2,osm2-pro'), null);
assert.equal(parts.draft('tom,tom'), null);
assert.equal(parts.draft('tom,tom,tom,tom,tom,tom'), null);
assert.equal(parts.draft('fake'), null);
assert.equal(parts.draft('fake,tom'), null);
assert.equal(parts.draft('constructor'), null);
assert.equal(parts.draft('<img>'), null);
assert.equal(parts.draft('tom,1&company=Unrelated'), null);
const args = new URL(parts.draft('tom,maddox-25kv').url, 'https://transformerpath.com');
assert.equal(args.pathname, '/rfq.html');
assert.equal(args.hash, '#part-rfq-form');
assert.deepEqual([...args.searchParams], [['parts','tom,maddox-25kv']]);
assert(!Object.hasOwn(parts.draft('tom'), 'voltage'));
assert(!Object.hasOwn(parts.draft('tom'), 'consent'));
assert.match(parts.draft('tom').details, /not confirmed equivalents/);
const ctr = {value:'',style:{}};
const fields = {
  fld_category:{value:'',options:['Bushings','Other Components','Tap-Changers (OLTC/DETC)','Monitoring & Protection','Testing / Site Services','Transformer Oil & Fluids'].map(value=>({value}))},
  fld_details:{value:''},
  fld_supplier_shortlist:{value:''},
  shortlistContext:ctr,
  fld_email:{value:''},fld_voltage:{value:''},fld_consent:{checked:false}
};
const doc = { getElementById:id=>fields[id] };
assert(!parts.rfqPrefill(doc,'tom,not-in-index'));
assert.equal(fields.fld_category.value,'');
assert(parts.rfqPrefill(doc,'tom,maddox-25kv'));
assert.equal(fields.fld_category.value,'Bushings');
assert.match(fields.fld_details.value,/25 kV loadbreak bushing/);
assert.equal(fields.fld_supplier_shortlist.value,'hitachi-energy,maddox-transformer');
assert.equal(fields.fld_email.value,'');
assert.equal(fields.fld_voltage.value,'');
assert.equal(fields.fld_consent.checked,false);
assert.match(ctr.textContent,/No RFQ has been sent/);
assert(!parts.rfqPrefill(doc,'mac-r11')); // Never overwrite edited or restored fields.
assert.equal(fields.fld_category.value,'Bushings');
fields.fld_category.value = '';
fields.fld_details.value = '';
fields.fld_supplier_shortlist.value = '';
assert(parts.rfqPrefill(doc,'mobil-gc-2'));
assert.equal(fields.fld_category.value,'Monitoring & Protection');
assert.equal(fields.fld_supplier_shortlist.value,'energy-support');
// The hosted SEO pass defers the external part index until after this inline parser runs.
const vm = require('node:vm');
const source = require('node:fs').readFileSync('rfq.html','utf8');
const prefillBranch = source.match(/  function loadQueryParams\(\)\{[\s\S]*?\n    if\(p.has\('rating'\)\)/)[0].replace(/\n    if\(p.has\('rating'\)\)$/, '\n  }');
let afterParse, appliedPart;
const context = {
  URLSearchParams,
  window:{location:{search:'?parts=mac-rd11'}},
  document:{readyState:'loading',addEventListener(event,fn,options){
    assert.equal(event,'DOMContentLoaded'); assert.equal(options.once,true); afterParse=fn;
  }},
  renderSchedule:()=>{}
};
vm.runInNewContext(prefillBranch+'\nloadQueryParams();',context);
assert.equal(appliedPart,undefined);
context.window.TPParts={rfqPrefill(doc,id){ assert.equal(doc,context.document); appliedPart=id; }};
afterParse();
assert.equal(appliedPart,'mac-rd11');
console.log('Find a Part: 17 sourced cards, exact profile paths, filters, and safe prefill verified.');
