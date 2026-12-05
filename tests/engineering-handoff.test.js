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
    scrollIntoView(){},select(){this.selected=true;}
  });
  let copied;
  const scope={
    document:{getElementById:element,body:{appendChild(a){links.push(a);}},createElement(tag){
      assert.equal(tag,'a'); return {click(){this.clicked=true;},remove(){this.removed=true;}};
    }},
    URL:{createObjectURL(blob){downloads.push(blob);return 'blob:local-test';},revokeObjectURL(){}},
    Blob, setTimeout(fn){fn();},
    navigator:{clipboard:{writeText:async draft=>{copied=draft;}}},
    fetch(){throw new Error('The draft must not access a network');}
  };
  const api=runInNewContext(
    between('const MU0=', 'const DEFAULTS=') + between('const DEFAULTS=', '// REC mirrors') +
    between('let LASTBOM=[];', 'function renderBOM(') +
    between('// This handoff takes a fresh input snapshot.', '\ncalc();') +
    '\n({design,buildBOM,activeMaterialSubtotal,engineeringDraft,downloadEngineeringDraft,copyDesignMarkdown,'+
    'setMode:(t,std)=>{TTYPE=t;CURSTD=std;}})', scope);
  return {api,scope,element,downloads,links,copied:()=>copied};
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
