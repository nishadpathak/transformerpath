'use strict';
const assert = require('node:assert/strict');
const { test } = require('node:test');
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const html = fs.readFileSync(path.join(__dirname, '..', 'test-report.html'), 'utf8');
const script = Array.from(html.matchAll(/<script>([\s\S]*?)<\/script>/g), m => m[1]).find(s=>s.includes('function downloadTestReportPDF'));
const button = html.match(/<button\b[^>]*onclick="([^"]+)"[^>]*>Download draft test report \(PDF\)/);
assert(script && button, 'test the exact page handler reached by the real download button');

const defaults = {};
for(const m of html.matchAll(/<input\b([^>]*\bid="([^"]+)"[^>]*)>/g)){
  defaults[m[2]]=m[1].match(/\bvalue="([^"]*)"/)?.[1] || '';
}
for(const m of html.matchAll(/<select\b[^>]*\bid="([^"]+)"[^>]*>([\s\S]*?)<\/select>/g)){
  const options = Array.from(m[2].matchAll(/<option\b([^>]*)>([^<]*)<\/option>/g));
  const o = options.find(q=>/\bselected\b/.test(q[1])) || options[0];
  defaults[m[1]]=o[1].match(/\bvalue="([^"]*)"/)?.[1] ?? o[2];
}
const pdfTextIsAvailable = spawnSync('pdftotext', ['-v']).status === 0;
function render(input = {}){
  let blob;
  const state = Object.fromEntries(Object.entries({...defaults,...input}).map(([id,value])=>[id,{value}]));
  state.testReportStatus = {textContent:''};
  const link = {click(){this.clicked = true;}, remove(){}};
  const ctx = vm.createContext({
    document:{getElementById:id=>state[id],createElement:t=>{assert.equal(t,'a');return link;},body:{appendChild(a){assert.equal(a,link);}}},
    Blob:class{constructor(parts,{type}){assert.equal(type,'application/pdf');this.pdf=parts.join('');}},
    URL:{createObjectURL(b){blob=b;return 'blob:local-test';},revokeObjectURL(){}},
    setTimeout(fn){fn();}
  });
  vm.runInContext(script,ctx);
  vm.runInContext(button[1],ctx);
  assert(link.clicked);
  assert.match(blob.pdf,/^%PDF-1\.4/);
  const count=Number(blob.pdf.match(/\/Type \/Pages \/Kids \[[^\]]*\] \/Count (\d+)/)[1]);
  assert.equal((blob.pdf.match(/DRAFT - ENGINEER REVIEW REQUIRED/g)||[]).length,count,'draft banner on every actual PDF page');
  assert.match(link.download,/^Draft_Test_Report_.*\.pdf$/);
  const text=pdfTextIsAvailable ? (() => {
    const extraction=spawnSync('pdftotext',['-layout','-','-'],{input:Buffer.from(blob.pdf,'ascii'),encoding:'utf8'});
    assert.equal(extraction.status,0,extraction.stderr);
    return extraction.stdout;
  })() : blob.pdf.replace(/\\([()])/g,'$1');
  return {text, status:state.testReportStatus.textContent, count, pdf:blob.pdf};
}
test('empty browser state has unknown outcomes, no fake test settings and no positive conclusions',()=>{
  for(const id of ['vPhase','dResult','ovResult','tStd','tRating','rTemp','rRefT','nlVpct','llIpct','irVdc','vTol','llTol']) {
    assert.equal(defaults[id],'',id);
  }
  const {text,count}=render();
  assert.doesNotMatch(text,/\bPASS\b|Confirmed|no breakdown|within guarantee/i);
  assert.match(text,/Not evaluated/);
  assert.match(text,/Not entered/);
  assert.match(text,/not certified|not a certificate/i);
  if(pdfTextIsAvailable)assert.equal((text.match(/DRAFT - ENGINEER REVIEW REQUIRED/g)||[]).length,count);
});
test('manually selecting positive outcomes on blank or guarantee-only data does not export a pass',()=>{
  for(const extra of [{},{tSerial:'ABC',tStd:'IEC 60076',ovEvidence:'ORIGINAL-1',llGtee:'12',nlGtee:'1'}]){
    const {text,status}=render({...extra,vPhase:'confirmed',dResult:'pass',ovResult:'pass'});
    assert.doesNotMatch(text,/\bPASS\b|Confirmed \(operator-entered\)/i);
    assert.match(text,/Not evaluated - insufficient record data/);
    assert.match(status,/exported as Not evaluated/);
  }
});
test('an operator failure and an explicit not-tested outcome survive without measurement inputs',()=>{
  const {text}=render({dResult:'fail',ovResult:'not-tested',vPhase:'not-tested'});
  assert.match(text,/FAIL \(operator-entered\)/);
  assert.match(text,/Not tested/);
  assert.doesNotMatch(text,/\bPASS\b/i);
  assert.match(render({ovResult:'fail'}).text,/FAIL \(operator-entered\)/);
});
test('operator outcomes with data remain visibly draft, not automatic or certified',()=>{
  const input={tSerial:'SIM-27',tStd:'IEC 60076',ovEvidence:'RAW-27',dSep:'AC record ref 27',nlLoss:'1.3',dResult:'pass',ovResult:'pass'};
  const {text}=render(input);
  assert.equal((text.match(/PASS \(operator-entered\)/g)||[]).length,2);
  assert.match(text,/RAW-27/);
  assert.match(text,/does not evaluate results or verify completeness/);
  assert.doesNotMatch(render({...input,dResult:'fail'}).text,/PASS \(operator-entered\)/);
  assert.doesNotMatch(render({...input,ovResult:'conditional'}).text,/CONDITIONAL PASS/);
  assert.match(render({...input,ovResult:'conditional',ovRemarks:'Pending appendix'}).text,/CONDITIONAL PASS \(operator-entered\)/);
});
test('unknown selections remain not evaluated; zero measurements remain explicit input',()=>{
  const zeroInput={tSerial:'SIM-28',tStd:'IEC 60076',ovEvidence:'RAW-28',nlI0:'0',dResult:'no-such-status',ovResult:'not-tested'};
  const {text}=render(zeroInput);
  assert.match(text,/Not evaluated/);
  assert.match(text,/0 % of rated/);
  assert.doesNotMatch(text,/no-such-status/);
});
