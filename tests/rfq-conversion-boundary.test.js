'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const html = fs.readFileSync(process.argv[2] || 'rfq.html', 'utf8');
assert.doesNotMatch(html, /qualifiedMatchTrack\(stage\)/, 'public board views must not count as a submission');
assert.equal((html.match(/TP_EVENT\('rfq_submitted'/g) || []).length, 1);
assert.match(html, /id="rfqStored" hidden tabindex="-1"/);
assert.match(html, /id="rfqNewRequest" type="button"/);
const handler = new vm.Script(html.slice(html.indexOf('/* RFQ submit:')).split('</script>')[0]);
const flush = () => new Promise(resolve => setImmediate(resolve));

function setup(valid = true) {
  const events = [], pending = [], matches = [], fields = {};
  const field = id => fields[id] ||= {
    value: '', style: {}, hidden: true, focus() { this.focused = true; },
    addEventListener(kind, fn) { this[kind] = fn; }
  };
  field('fld_rating').value = '25 MVA';
  field('fld_category').options = [];
  field('fld_consent').checked = true;
  const button = { disabled: false };
  const f = {
    hidden: false,
    querySelector: selector => selector.startsWith('button') ? button : null,
    addEventListener(kind, fn) { this[kind] = fn; },
    checkValidity: () => valid, reportValidity() {},
    reset() { field('fld_consent').checked = false; field('fld_name').value = ''; }
  };
  const leads = { mvaNumber: () => 25, dateErrors: () => [], autoMatch: () => ({qualified:false, reasons:[]}) };
  let entropy = 0;
  handler.runInNewContext({
    window: {
      TP_EVENT: (...args) => events.push(args), TPRfqLeads: leads,
      TP_RFQ: { match: () => new Promise(resolve => matches.push(resolve)) }
    },
    TPRfqLeads: leads, document: { querySelector: () => f, getElementById: field }, Date,
    Math: Object.assign(Object.create(Math), {random: () => ++entropy / 10}),
    URLSearchParams, FormData: class { *[Symbol.iterator]() { yield ['reference', field('fld_ref').value]; } },
    fetch: (path, options) => new Promise(resolve => pending.push({path, options, resolve}))
  });
  const respond = (suffix, body, ok = true, i = 0) =>
    pending.filter(req => req.path === suffix || req.path.endsWith('/'+suffix))[i].resolve({ok, json: () => Promise.resolve(body)});
  return {events, pending, matches, field, button, f, respond, submit: () => f.submit({preventDefault() {}})};
}

(async()=>{
  const a=setup();
  a.submit(); a.submit();
  assert.equal(a.pending.length,1, 'no duplicate while storage is pending');
  assert.equal(a.events.length,0);
  assert.equal(a.field('rfqStored').hidden,true);
  a.respond('/'); await flush();
  assert.deepEqual(a.events.map(([name, payload]) => [name,Object.keys(payload)]), [['rfq_submitted',[]]]);
  assert.equal(a.pending.length,3);
  const first=a.field('rfqReceiptRef').textContent;
  assert.equal(a.field('rfqReceiptEmail').href,'mailto:hello@transformerpath.com?subject='+encodeURIComponent(first));
  assert.match(first,/^RFQ TP-/);
  assert.equal(a.field('rfqStored').hidden,false,'receipt visible with both optional services stalled');
  assert.equal(a.field('rfqStored').focused,true);
  assert.equal(a.button.disabled,true);
  assert.equal(a.f.hidden,true);
  a.submit();
  assert.equal(a.pending.length,3,'completed request cannot be resubmitted');
  a.respond('review-rfq',{}); await flush();
  assert.equal(a.matches.length,1,'matching can start even if inbox is still pending');
  assert.equal(a.field('rfqStored').hidden,false,'receipt survives stalled matching');
  a.field('rfqNewRequest').click();
  assert.equal(a.field('rfqStored').hidden,true);
  assert.equal(a.field('fld_consent').checked,false);
  assert.equal(a.button.disabled,false);
  assert.equal(a.f.hidden,false);
  a.field('fld_consent').checked=true;
  a.submit();
  a.respond('/',null,true,1); await flush();
  assert.notEqual(a.field('rfqReceiptRef').textContent,first,'a deliberately new request gets a new reference');
  assert.equal(a.events.length,2);
  a.respond('notify',{sent:true}); a.matches[0]([]); await flush();
  assert.equal(a.field('rfqReceiptNotice').textContent,'Inbox notification is pending.','late notification cannot overwrite new receipt');
  assert.equal(a.field('rfqResult').style.display,'none','late matching cannot overwrite new receipt');
  a.respond('notify',{reason:'preview_withheld'},true,1); await flush();
  assert.match(a.field('rfqReceiptNotice').textContent,/did not send an email/);
  assert.equal(a.field('rfqStored').hidden,false,'receipt survives stalled review with working notification');

  const failure=setup();
  failure.submit(); const retryRef=failure.field('fld_ref').value;
  failure.respond('/',null,false); await flush();
  assert.equal(failure.events.length,0); assert.equal(failure.pending.length,1);
  assert.equal(failure.field('rfqStored').hidden,true);
  assert.equal(failure.button.disabled,false);
  failure.submit();
  assert.equal(failure.field('fld_ref').value,retryRef,'unconfirmed storage keeps the reference for retry');
  const invalid=setup(false);
  invalid.submit();
  assert.equal(invalid.events.length,0); assert.equal(invalid.pending.length,0);
  console.log('PASS: RFQ receipt and conversion follow storage; stalls, retries and stale follow-ups do not duplicate or overwrite receipts');
})().catch(e=>{console.error(e);process.exitCode=1;});
