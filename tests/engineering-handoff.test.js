'use strict';
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {runInNewContext} = require('node:vm');
const {test} = require('node:test');

const html = readFileSync('calculator.html','utf8');
function between(start,end) {
  const a = html.indexOf(start);
  const b = html.indexOf(end,a);
  assert.ok(a>=0 && b>a, start);
  return html.slice(a,b);
}
// Run the same design model, BOM and copy/download handlers shipped on the page.
function setup() {
  const values={skva:'500',hv:'11000',lv:'433',freq:'50',vec:'Dyn11',cool:'ONAN',K:'0.45',bm:'1.70',
    dlv:'3',dhv:'3.2',hr:'2',stray:'10',ztgt:'5',tap:'5',grade:'M140-30S',gclv:'',glvhv:'',gph:'',gend:''};
  const els={};
  const downloads=[];
  const links=[];
  const element=id=>els[id]??=( {
    value:values[id]??'',validity:{badInput:false},hidden:true,textContent:'',
    addEventListener(){},scrollIntoView(){},select(){this.selected=true;}
  });
  let copied;
  const saved=new Map();
  const location={href:"calculator.html"};
  const scope={
    document:{getElementById:element,body:{appendChild(a){links.push(a);}},createElement(tag){
      assert.equal(tag,'a'); return {click(){this.clicked=true;},remove(){this.removed=true;}};
    }},
    URL:{createObjectURL(blob){downloads.push(blob);return 'blob:local-test';},revokeObjectURL(){}},
    Blob, setTimeout(fn){fn();},
    sessionStorage:{setItem(k,v){saved.set(k,v);}},window:{location},
    navigator:{clipboard:{writeText:async draft=>{copied=draft;}}},
    fetch(){throw new Error('The draft must not access a network');}
  };
  const api=runInNewContext(
    between('const MU0=', 'const DEFAULTS=') + between('const DEFAULTS=', '// REC mirrors') +
    between('let LASTBOM=[];', 'function renderBOM(') +
    between('function pushToRFQ()', '\ncalc();') +
    '\n({design,buildBOM,activeMaterialSubtotal,engineeringDraft,downloadEngineeringDraft,copyDesignMarkdown,pushToRFQ,'+
    'setMode:(t,std)=>{TTYPE=t;CURSTD=std;}})', scope);
  return {api,scope,element,downloads,links,saved,location,copied:()=>copied};
}
test('design values and traceable estimates from the workbench',()=>{
  const {api}=setup();
  const snapshot=api.design();
  const draft=api.engineeringDraft(snapshot,'schedule');
  assert.match(draft,/500\.000 kVA; 3-phase; 50 Hz/);
  assert.match(draft,/11,000\.000 \/ 433\.000 V/);
  assert.match(draft,/26\.24 \/ 666\.69 A/);
  assert.match(draft,/Analytical load loss at 75 °C reference/);
  assert.match(draft,/Analytical impedance estimate/);
  assert.match(draft,/not measurements or guaranteed values/);
  assert.match(draft,/Tender ID \/ item \/ quantity \/ issue and amendments: ______/);
  assert.match(draft,/Producing plant \/ origin/);
  assert.doesNotMatch(draft,/\b(?:NaN|undefined|Infinity|USD)\b/);
});
test('one freshly edited voltage changes the next download, not historical test evidence',async()=>{
  const {api,element,links,downloads}=setup();
  api.downloadEngineeringDraft('schedule');
  element('lv').value='400';
  api.downloadEngineeringDraft('schedule');
  assert.match(await downloads[0].text(),/26\.24 \/ 666\.69 A/);
  assert.match(await downloads[1].text(),/26\.24 \/ 721\.69 A/);
  assert.equal(links[1].download,'TP-technical-schedule-DRAFT.txt');
  assert.ok(links[1].clicked);
});
test('worksheet has design identity but no calculated performance or assumed test disposition',async()=>{
  const {api,downloads,links}=setup();
  api.downloadEngineeringDraft('test');
  const sheet=await downloads[0].text();
  assert.equal(links[0].download,'TP-routine-test-worksheet-DRAFT.txt');
  assert.match(sheet,/Unit serial number \/ nameplate record: ______/);
  assert.match(sheet,/Overall status: Not evaluated/);
  assert.doesNotMatch(sheet,/\b(?:PASS|USD|666\.69|75 °C|impedance estimate)\b/i);
});
test('mode and reference temperature follow real calculator inputs',()=>{
  const {api,element}=setup();
  api.setMode('power','ieee');
  element('skva').value='50';
  element('hv').value='132000';
  element('lv').value='33000';
  const power=api.engineeringDraft(api.design(),'schedule');
  assert.match(power,/50,000\.000 kVA/);
  assert.match(power,/Analytical load loss at 85 °C/);
  api.setMode('cast','iec');
  element('skva').value='400';
  element('cool').value='AN';
  const dry=api.engineeringDraft(api.design(),'schedule');
  assert.match(dry,/Cast-resin dry-type/);
  assert.match(dry,/Analytical load loss at 120 °C/);
});
test('invalid or blank primary inputs never trigger a download or clipboard copy',async()=>{
  const {api,downloads,element,copied}=setup();
  for (const value of ['', '0', '-1', 'Infinity']) {
    element('hv').value=value;
    api.downloadEngineeringDraft('schedule');
    api.downloadEngineeringDraft('test');
    await api.copyDesignMarkdown();
  }
  assert.equal(downloads.length,0);
  assert.equal(copied(),undefined);
  assert.match(element('engineering-handoff-status').textContent,/Draft not created/);
});
test('copy uses the scoped draft with a selectable fallback if permissions fail',async()=>{
  const {api,scope,element,copied}=setup();
  await api.copyDesignMarkdown();
  assert.match(copied(),/DRAFT — ENGINEER REVIEW REQUIRED/);
  scope.navigator.clipboard.writeText=async()=>{throw new Error('denied');};
  await api.copyDesignMarkdown();
  assert.equal(element('engineering-handoff-copy').hidden,false);
  assert.match(element('engineering-handoff-copy').value,/Technical schedule — preliminary/);
  assert.equal(element('engineering-handoff-copy').selected,true);
});
test('subtotal is active materials only and fails closed for missing or invalid cost lines',()=>{
  const {api,element}=setup();
  const lines=api.buildBOM(api.design());
  const base=lines.filter(x=>x.active);
  assert.equal(base.length,3);
  const expected=base.reduce((v,x)=>v+x.price*x.qty,0);
  assert.equal(api.activeMaterialSubtotal(lines,false),expected);
  lines.find(x=>!x.active).price=1e12;
  assert.equal(api.activeMaterialSubtotal(lines,false),expected);
  assert.equal(api.activeMaterialSubtotal(base.slice(1),false),null);
  base[0].price=0;
  assert.equal(api.activeMaterialSubtotal(base,false),null);
  api.setMode('power','iec');
  element('skva').value='50';
  const power=api.buildBOM(api.design());
  const tap=power.find(x=>x.active==='tap');
  assert.ok(tap && tap.qty>0);
  assert.equal(api.activeMaterialSubtotal(power,true),power.filter(x=>x.active).reduce((v,x)=>v+x.qty*x.price,0));
});

test('RFQ handoff preserves the MVA unit and never sends design data in the URL',()=>{
  const {api,element,saved,location}=setup();
  api.setMode('power','ieee');
  for(const [k,v] of Object.entries({skva:'50',hv:'132000',lv:'33000',vec:'YNd1',cool:'ONAF'}))element(k).value=v;
  api.pushToRFQ();
  assert.equal(location.href,'rfq.html?workbench=1#workbench-rfq-review');
  const x=JSON.parse(saved.get('tp-workbench-rfq-v1'));
  assert.equal(x.rating,'50 MVA');
  assert.equal(x.voltage,'132 / 33 kV');
  assert.equal(x.vector,'YNd1');
  assert.equal(x.cooling,'ONAF');
  for(const key of ['impedance','price','company'])assert.ok(!(key in x));
});
test('cast-resin handoff preserves exact 12,470 volts and declines invalid input',()=>{
  const {api,element,saved,location}=setup();
  api.setMode('cast','ieee');
  for(const [k,v] of Object.entries({hv:'12470',lv:'400',vec:'Dyn1',cool:'AN'}))element(k).value=v;
  api.pushToRFQ();
  const x=JSON.parse(saved.get('tp-workbench-rfq-v1'));
  assert.equal(x.voltage,'12.47 / 0.4 kV');
  assert.equal(x.vector,'Dyn1');
  assert.equal(x.construction,'Cast-resin dry-type');
  location.href='calculator.html';
  saved.clear();
  element('hv').value='';
  api.pushToRFQ();
  assert.equal(location.href,'calculator.html');
  assert.equal(saved.size,0);
});
test('RFQ receiver shows workbench review, retains exact numbers, and leaves assumptions open',()=>{
  const rfq = readFileSync('rfq.html','utf8');
  const entry = rfq.slice(rfq.indexOf('  function loadQueryParams(){'),rfq.indexOf('  loadQueryParams();')+'  loadQueryParams();'.length);
  const els={};
  const el=id=>els[id]??={value:'',textContent:'',style:{},hidden:true};
  const key='tp-workbench-rfq-v1';
  let raw=JSON.stringify({rating:'500 kVA',voltage:'12.47 / 0.4 kV',construction:'Cast-resin dry-type',standard:'IEEE C57',cooling:'AN',vector:'Dyn1',impedance:'4.5%'});
  let rendered=false, parts=false;
  const scope={URLSearchParams,window:{location:{search:'?workbench=1'},TPParts:{rfqPrefill(){parts=true;}}},
    document:{getElementById:el,readyState:'complete'},
    sessionStorage:{getItem(k){assert.equal(k,key);return raw;},removeItem(k){assert.equal(k,key);raw=null;}},
    renderSchedule(){rendered=true;}
  };
  runInNewContext(entry,scope);
  assert.equal(raw,null);
  assert.equal(el('fld_rating').value,'500 kVA');
  assert.equal(el('fld_voltage').value,'12.47 / 0.4 kV');
  assert.equal(el('fld_standard').value,'');
  assert.equal(el('fld_details').value,'');
  assert.equal(el('technical-schedule-builder').hidden,true);
  assert.match(el('workbench-rfq-context').textContent,/Cast-resin.*IEEE C57.*AN.*Dyn1/);
  assert.doesNotMatch(el('workbench-rfq-context').textContent,/4\.5%/);
  assert.equal(rendered,false);
  scope.window.location.search='?parts=one-test-id';
  runInNewContext(entry,scope);
  assert.equal(parts,true);
  assert.equal(rendered,true);
});

function rfqBuilder(){
  const rfq=readFileSync('rfq.html','utf8');
  const start=rfq.indexOf('(function(){',rfq.indexOf('/* ====== TECHNICAL SPECIFICATION'));
  const end=rfq.indexOf('\n</script>',start);
  assert.ok(start>=0 && end>start);
  const items={};
  let copied='';
  const el=id=>items[id]??={value:'',hidden:true,checked:false,textContent:'',style:{},listeners:{},
    addEventListener(event,fn){this.listeners[event]=fn;},focus(){},scrollIntoView(){}};
  runInNewContext(rfq.slice(start,end),{
    document:{getElementById:el},
    URLSearchParams,window:{location:{search:''}},
    navigator:{clipboard:{writeText:async (value)=>{copied=value;}}},
    fetch(){throw Error('Draft builder must not access the network');}
  });
  return {el, set(id,value){el(id).value=value;el(id).listeners.input?.();},copy:async()=>{await el('btnCopySpec').listeners.click();return copied;},
    insert:()=>el('btnInsertSpec').listeners.click()};
}
test('RFQ preview and Copy never infer dielectric or withstand duty from nameplate values',async()=>{
  const {el,set,copy}=rfqBuilder();
  assert.equal(el('btnCopySpec').disabled,true);
  for(const [id,value] of [['spec_rating','2000 kVA'],['spec_hv','34.5'],['spec_lv','2.4']])set(id,value);
  for(const std of ['IEC 60076','IEEE C57','Both']){
    set('spec_std',std);
    const md=await copy();
    assert.equal(el('specPreviewBox').textContent,md);
    assert.match(md,/HV 33\.5 A \/ LV 481\.1 A/);
    assert.match(md,/impedance: Not specified/);
    assert.match(md,/HV bushing \/ terminal dielectric requirement: Not specified/);
    assert.match(md,/withstand \(not calculated or assessed\): Not specified/);
    assert.doesNotMatch(md,/170 \/ 200|60 kV|0\.33 kA|10\.0%/);
  }
  set('spec_lv','');
  assert.equal(el('btnCopySpec').disabled,true);
  assert.equal(el('btnInsertSpec').disabled,true);
  assert.match(el('specPreviewBox').textContent,/Not calculated/);
});
test('RFQ Insert preserves sourced buyer inputs and earlier form notes without overwriting',async()=>{
  const {el,set,copy,insert}=rfqBuilder();
  for(const [id,value] of [['spec_rating','2000 kVA'],['spec_hv','34.5'],['spec_lv','2.4'],
    ['spec_hw','200 kV BIL'],['spec_ht','150 kV BIL'],['spec_lw','45 kV BIL'],
    ['spec_source','Austin Energy E-1462, 2015-11-06, §1.2.4']])set(id,value);
  el('fld_details').value='Buyer notes';
  const md=await copy();
  assert.match(md,/HV winding dielectric requirement: 200 kV BIL/);
  assert.match(md,/HV bushing \/ terminal dielectric requirement: 150 kV BIL/);
  assert.match(md,/LV winding dielectric requirement: 45 kV BIL/);
  assert.match(md,/§1\.2\.4/);
  insert();
  insert();
  assert.equal(el('fld_details').value,'Buyer notes\n\n'+md);
  set('spec_hw','');
  assert.doesNotMatch(await copy(),/200 kV BIL/);
  insert();
  assert.match(el('specStatus').textContent,/earlier draft/);
  assert.equal(el('fld_details').value,'Buyer notes\n\n'+md);
});
