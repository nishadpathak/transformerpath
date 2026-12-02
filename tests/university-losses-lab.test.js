'use strict';
const fs=require('node:fs'), assert=require('node:assert/strict'), vm=require('node:vm');
const dir='learn/university/losses-lab/';
const html=fs.readFileSync(dir+'index.html','utf8'), js=fs.readFileSync(dir+'lab.js','utf8');
assert.match(fs.readFileSync('learn.html','utf8'),/href="\/learn\/university\/"/);
const path = fs.readFileSync('learn/university/index.html','utf8');
for (const id of ['university','technical-institutes','university-assignment','institute-assignment','for-instructors']) assert.ok(path.includes('id="'+id+'"'));
assert.ok(path.includes('href="./losses-lab/"'));
assert.ok(html.includes('src="/brand/logo-horizontal.svg"') && path.includes('src="/brand/logo-horizontal.svg"'));
for (const link of ['/learn/design/module-1/','/transformer-lab.html','/learn/insulation-assembly/','/learn/installation-path/','/contact.html']) {
  assert.ok(path.includes(link) && fs.existsSync('.'+link+(link.endsWith('/')?'index.html':'')));
}
assert.ok(!/<form\b|<iframe\b|buy.stripe.com/.test(path));
assert.match(html,/96\.53%/); assert.match(html,/95\.69%/); assert.match(html,/70\.7%/);
assert.match(html,/<noscript>/); assert.match(html,/10-point marking guide/);
assert.ok(!/\bfetch\(|\blocalStorage\b|\bXMLHttpRequest\b|<form\b|<iframe\b/.test(html+js));
const elements={};
vm.runInNewContext(js,{
 document:{getElementById:id=>elements[id]??=( {value:'',textContent:'',validity:{valid:true},addEventListener(name,fn){this[name]=fn;},get valueAsNumber(){return Number(this.value);},focus(){this.focused=true;}} )},
 window:{print(){}}
});
elements.check.click();assert.match(elements.feedback.textContent,/valid number/);
const inputs=['winding','eff-a','eff-b'].map(id=>elements[id]);
[65,96.53,95.69].forEach((v,i)=>inputs[i].value=String(v));
elements.check.click();assert.match(elements.feedback.textContent,/Recheck winding loss/);
inputs[0].value='60';elements.check.click();assert.match(elements.feedback.textContent,/All three/);
elements.reset.click();assert.equal(inputs[0].value,'');assert.equal(inputs[0].focused,true);
console.log('University lab: published link, known answers, wrong-entry guidance, reset and no data collection verified.');
