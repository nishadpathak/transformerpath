const assert=require('assert');const fs=require('fs');
const {evaluated,rankQuotes,sensitivity}=require('../tools/quote-equalizer/app.js');
assert.strictEqual(evaluated({price:500000,p0:10,pk:50},8000,3000),730000);
const r=rankQuotes([{name:'A',price:500000,p0:10,pk:50},{name:'B',price:460000,p0:14,pk:65}],8000,3000);
assert.strictEqual(r[0].name,'A');assert.strictEqual(r[1].evaluated,767000);
assert.ok(sensitivity([{name:'A',price:1,p0:0,pk:0}],8000,3000,20));
const html=fs.readFileSync('tools/quote-equalizer/index.html','utf8');
assert.ok(html.includes('Checkout is not open yet'));assert.ok(!/buy\.stripe|checkout.*\$29/i.test(html.replace('Checkout is not open yet','')));
assert.ok(fs.readFileSync('tools.html','utf8').includes('/tools/quote-equalizer/'));
assert.ok(fs.readFileSync('sitemap-core.xml','utf8').includes('/tools/quote-equalizer/'));
console.log('quote-equalizer PASS');
// MicroSaaS trends 2026-12-17: narrow workflow, trust layer, hybrid pricing, embedded distribution
const {completeness,auditEntry}=require('../tools/quote-equalizer/app.js');
const w=completeness([{name:'A',price:1,p0:10,pk:50},{name:'B',price:1,p0:10,pk:50,source:'Offer 1 Dec 2026',basis:'typical',scope:'ex-works',lead:'20 weeks'}]);
assert.ok(w.some(x=>x.includes('source document/date not stated')));
assert.ok(w.some(x=>x.includes('loss basis not stated')));
assert.strictEqual(completeness([{name:'A',price:1,p0:1,pk:1,source:'s',basis:'guaranteed',scope:'x',lead:'1'}]).length,0);
assert.ok(completeness([{name:'A',price:1,p0:1,pk:1,source:'s',basis:'guaranteed',scope:'x',lead:'1'},{name:'B',price:1,p0:1,pk:1,source:'s',basis:'typical',scope:'x',lead:'1'}]).some(x=>x.includes('Mixed loss bases')));
const ae=auditEntry('ranked',8000,3000,r,new Date('2026-12-17T00:00:00Z'));
assert.strictEqual(ae.winner,'A');assert.strictEqual(ae.evaluated[0].source,'not stated');
assert.ok(html.includes('one-time award pack'));assert.ok(html.includes('workspace subscription'));
assert.ok(html.includes('pricing under test'));assert.ok(html.includes('Human-in-the-loop'));
assert.ok(html.includes('Audit trail'));assert.ok(!/buy\.stripe/i.test(html));
assert.ok(fs.readFileSync('ai-lab/index.html','utf8').includes('/tools/quote-equalizer/'));
assert.ok(fs.readFileSync('tools/bid-evaluator/index.html','utf8').includes('/tools/quote-equalizer/'));
console.log('quote-equalizer trends PASS');
// Audit 19 Dec 2026: a blank loss is "not quoted", never zero, never best; saved rows come back on reload.
{
  const QE=require('../tools/quote-equalizer/app.js');
  assert.strictEqual(QE.readLoss(''),null);assert.strictEqual(QE.readLoss('  '),null);assert.strictEqual(QE.readLoss('12'),12);
  assert.strictEqual(QE.evaluated({price:100,p0:null,pk:50},8000,3000),null,'blank P0 has no evaluated price');
  assert.strictEqual(QE.evaluated({price:100,p0:0,pk:50},8000,3000),null,'zero P0 is treated as not quoted');
  const rk=QE.rankQuotes([{name:'Cheap blank',price:100,p0:null,pk:null},{name:'A',price:500000,p0:10,pk:50},{name:'B',price:460000,p0:14,pk:65}],8000,3000);
  assert.deepStrictEqual(rk.map(q=>q.name),['A','B','Cheap blank'],'incomplete quote listed last, not ranked');
  assert.strictEqual(rk[2].notQuoted,true);assert.strictEqual(rk[2].evaluated,null);
  assert.strictEqual(QE.winner(rk),'A');
  assert.strictEqual(QE.auditEntry('ranked',8000,3000,rk,new Date('2026-12-19T00:00:00Z')).evaluated[2].evaluated,'not quoted');
  assert.strictEqual(QE.winner(QE.rankQuotes([{name:'X',price:1,p0:null,pk:5}],1,1)),null,'no winner when nothing is complete');
  assert.ok(QE.completeness([{name:'X',price:1,p0:null,pk:5}]).some(x=>/not quoted/.test(x)));
  const back=QE.restoreRows({quotes:[{name:'A',price:500000,p0:10,pk:50,lead:'20 weeks'},{name:'C',price:400000,p0:null,pk:60}]});
  assert.strictEqual(back.length,2);assert.strictEqual(back[1].p0,'','missing loss restores as blank, not 0');assert.strictEqual(back[0].lead,'20 weeks');
  const src=fs.readFileSync('tools/quote-equalizer/app.js','utf8');
  assert.ok(/restoreRows\(s\)/.test(src),'page restores saved rows on load');
  assert.ok(!/\.p0'\)\.value\|\|0/.test(src),'blank P0 is not read as 0');
  console.log('quote-equalizer not-quoted PASS');
}
{
  const src=fs.readFileSync('tools/quote-equalizer/app.js','utf8');
  assert.ok(src.includes("q.notQuoted?'not ranked':i+1"),'CSV does not number an unranked quote');
  console.log('quote-equalizer csv-rank PASS');
}
