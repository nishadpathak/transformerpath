'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const rfq = fs.readFileSync(require('node:path').join(__dirname, '../rfq.html'), 'utf8');
const script = [...rfq.matchAll(/<script>([\s\S]*?)<\/script>/g)].find(x => x[1].includes('TECHNICAL SPECIFICATION & SCHEDULE BUILDER'))[1];
function setup(search = '') {
  let clipboard = '';
  const nodes = new Map();
  for (const id of [...rfq.matchAll(/\bid="([^"]+)"/g)].map(x=>x[1])) {
    const node = {value:'', disabled:false, innerHTML:'', events:{}, attr:{}, focus(){}, scrollIntoView(){},
      addEventListener(n,fn){this.events[n]=fn;}, setAttribute(n,v){this.attr[n]=v;},
      get textContent(){return this.innerHTML;}, set textContent(x){this.innerHTML=x;}};
    nodes.set(id,node);
  }
  const e = id => nodes.get(id);
  for (const [id,v] of Object.entries({spec_rating:'25 MVA',spec_hv:'66',spec_lv:'11',spec_std:'IEC 60076',
      spec_cool:'ONAN / ONAF',spec_vec:'Dyn11',spec_imp:'10',spec_eval:'A = $6.00/W'})) e(id).value=v;
  vm.runInNewContext(script,{document:{getElementById:e},window:{location:{search}},URLSearchParams,
    navigator:{clipboard:{writeText(text){clipboard=text;return Promise.resolve();}}},setTimeout(){}});
  return {e, click:id=>e(id).events.click(), write:(id,v)=>{e(id).value=v;e(id).events.input();},
    clipboard:()=>clipboard};
}
const {e,click,write,clipboard}=setup(), show=()=>e('specPreviewBox').innerHTML;
e('fld_details').value='Manual buyer note';
click('btnInsertSpec');
assert.match(e('fld_details').value,/^Manual buyer note\n\n### Draft Transformer Technical Schedule/);
const first=e('fld_details').value;
click('btnCopySpec');
const copied=clipboard();
for (const rating of ['20/30 MVA','25,5 MVA','','0 MVA','-25 MVA','25','1,000 kVA','25..5 MVA','1e4 MVA','25 MVA x']) {
  write('spec_rating',rating);
  assert.equal(e('spec_rating').attr['aria-invalid'],'true',rating);
  assert.match(show(),/No schedule preview/);
  assert.doesNotMatch(show(),/Full Load|25.00 MVA/);
  assert.equal(e('btnCopySpec').disabled,true);
  assert.equal(e('btnInsertSpec').disabled,true);
  // Also hit the guards directly: handlers must never export stale values.
  click('btnCopySpec'); click('btnInsertSpec');
  assert.equal(clipboard(),copied);
  assert.equal(e('fld_details').value,first);
}
for (const [preset,mva] of [['Dist','1.00'],['Sub','25.00'],['Grid','63.00'],['EHV','500.00']]) {
  click('specPreset'+preset);
  assert.ok(show().includes('('+mva+' MVA)'));
  assert.equal(e('btnInsertSpec').disabled,false);
}
click('specPresetSub');
write('spec_rating','25.5 mva');
write('spec_cool','AN / AF (Cast Resin)');
write('spec_std','Both');
assert.equal(e('spec_rating').attr['aria-invalid'],'false');
assert.match(show(),/25\.50 MVA/);
assert.match(show(),/223\.1 A/);
assert.match(show(),/1338\.4 A/);
assert.doesNotMatch(show(),/60 K|65 K|Buchholz/);
click('btnCopySpec');
click('btnInsertSpec');
const details=e('fld_details').value;
assert.match(details,/Temperature-rise limits: to be confirmed/);
assert.match(details,/^Manual buyer note\n\n/);
assert.equal(details.match(/Draft Transformer Technical Schedule/g).length,1);
assert.equal(details.split('\n\n').slice(1).join('\n\n'),clipboard());
assert.equal(e('fld_standard').value,'Both');
assert.doesNotMatch(details,/60 K|65 K|Buchholz|Conservator|Breather/);
const q=setup('?rating=20%2F30+MVA&company=Example');
assert.equal(q.e('btnInsertSpec').disabled,true);
assert.equal(q.e('fld_rating').value,'20/30 MVA');
assert.match(q.e('fld_details').value,/Supplier preference for review: Example/);
assert.match(rfq,/<textarea id="fld_details"[^>]+name="details" required/);
console.log('RFQ schedule rating, stale preview/export, presets, dry type and manual notes verified.');
