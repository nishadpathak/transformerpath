'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const html=fs.readFileSync('index.html','utf8');
const block=html.match(/<template id="tp-new-year-2027">([\s\S]*?)<\/template>\s*<script>([\s\S]*?)<\/script>/);
assert.ok(block,'seasonal template and date gate present');
assert.match(block[1],/Happy New Year 2027!/);
assert.match(block[1],/members, engineers, manufacturers, suppliers, partners and readers worldwide/);
assert.doesNotMatch(block[1],/\$|checkout|promo code/);
function visible(date){
  let clones=0;
  const template={content:{cloneNode:()=>({})},parentNode:{insertBefore:()=>clones++}};
  vm.runInNewContext(block[2],{Date:{now:()=>Date.parse(date),parse:Date.parse},document:{getElementById:()=>template}});
  return clones;
}
assert.equal(visible('2026-12-30T19:59:59Z'),0);
assert.equal(visible('2026-12-30T20:00:00Z'),1);
assert.equal(visible('2027-01-07T19:59:59Z'),1);
assert.equal(visible('2027-01-07T20:00:00Z'),0);
console.log('new-year greeting: copy, startup and expiration PASS');
