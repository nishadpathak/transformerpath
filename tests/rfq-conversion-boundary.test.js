'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const file = process.argv[2] || 'rfq.html';
const html = fs.readFileSync(file, 'utf8');
assert.doesNotMatch(html, /qualifiedMatchTrack\(stage\)/, 'public board views must not count as a submission');
assert.equal((html.match(/TP_EVENT\('rfq_submitted'/g) || []).length, 1);
const marker = '/* RFQ submit:';
const source = html.slice(html.indexOf(marker)).split('</script>')[0];
const handler = new vm.Script(source);
async function test({storageOK, valid = true}) {
  const captured = [], calls = [], fields = {};
  const field = id => fields[id] ||= { value: '', style: {} };
  field('fld_rating').value = '25 MVA';
  field('fld_category').options = [];
  field('fld_consent').checked = true;
  const f = { querySelector: () => null, addEventListener: (kind, fn) => { if(kind==='submit') f.submit=fn; },
    checkValidity: () => valid, reportValidity: () => {} };
  const leads = { mvaNumber: () => 25, dateErrors: () => [] };
  const window = { TP_EVENT: (...args) => captured.push(args), TPRfqLeads: leads };
  handler.runInNewContext({ window, TPRfqLeads: leads, document: { querySelector: () => f, getElementById: field }, Date,
    URLSearchParams, FormData: class { *[Symbol.iterator]() {} },
    fetch: path => { calls.push(path); return path === '/' ? Promise.resolve({ok: storageOK}) : new Promise(()=>{}); } });
  f.submit({preventDefault() {}});
  await new Promise(resolve=>setImmediate(resolve));
  return {captured, calls};
}
(async()=>{
 const good=await test({storageOK:true});
 assert.deepEqual(good.captured.map(([name, payload]) => [name,Object.keys(payload)]), [['rfq_submitted',[]]]);
 assert.equal(good.calls.length,3,'notification and review are still started');
 const failure=await test({storageOK:false});
 assert.equal(failure.captured.length,0); assert.deepEqual(failure.calls,['/']);
 const invalid=await test({storageOK:true,valid:false});
 assert.equal(invalid.captured.length,0); assert.equal(invalid.calls.length,0);
 console.log('PASS: RFQ conversion fires exactly once after storage, even if follow-ups hang');
})().catch(e=>{console.error(e);process.exitCode=1;});
