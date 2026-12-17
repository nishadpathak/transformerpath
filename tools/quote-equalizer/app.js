'use strict';
function evaluated(q,a,b){return q.price+a*q.p0+b*q.pk;}
function rankQuotes(quotes,a,b){return quotes.map(q=>({...q,evaluated:evaluated(q,a,b)})).sort((x,y)=>x.evaluated-y.evaluated);}
function sensitivity(quotes,a,b,pct){const f=1+pct/100;return rankQuotes(quotes,a*f,b*f);}
// Trust layer: missing provenance is flagged, never guessed.
function completeness(quotes){
  const warnings=[];
  quotes.forEach(q=>{
    if(!q.source)warnings.push(`${q.name}: source document/date not stated.`);
    if(!q.basis||q.basis==='not stated')warnings.push(`${q.name}: loss basis not stated — guaranteed maximum vs typical is unknown.`);
    if(!q.scope)warnings.push(`${q.name}: scope included/excluded not stated — prices may not be like-for-like.`);
    if(!q.lead)warnings.push(`${q.name}: lead time not stated.`);
    if(!(q.p0>0)||!(q.pk>0))warnings.push(`${q.name}: a loss value is zero or missing — check the quote before ranking.`);
  });
  const bases=[...new Set(quotes.map(q=>q.basis).filter(x=>x&&x!=='not stated'))];
  if(bases.length>1)warnings.push('Mixed loss bases across quotes ('+bases.join(' vs ')+') — do not award on this ranking until bases are aligned.');
  return warnings;
}
function auditEntry(action,a,b,ranked,now){
  return {at:(now||new Date()).toISOString(),action,rateA:a,rateB:b,quotes:ranked.length,
    winner:ranked.length?ranked[0].name:null,
    evaluated:ranked.map(q=>({name:q.name,price:q.price,p0:q.p0,pk:q.pk,basis:q.basis||'not stated',source:q.source||'not stated',scope:q.scope||'not stated',lead:q.lead||'not stated',evaluated:Math.round(q.evaluated)}))};
}
if(typeof module!=='undefined')module.exports={evaluated,rankQuotes,sensitivity,completeness,auditEntry};
if(typeof document!=='undefined'){
const $=id=>document.getElementById(id);
const esc=s=>String(s).replace(/</g,'&lt;');
let audit=[];
try{audit=JSON.parse(localStorage.getItem('tp-quote-equalizer-audit')||'[]');}catch(e){audit=[];}
function read(){const rows=[...document.querySelectorAll('.qrow')];return rows.map(r=>({name:r.querySelector('.n').value||'Quote',price:+r.querySelector('.p').value||0,p0:+r.querySelector('.p0').value||0,pk:+r.querySelector('.pk').value||0,lead:r.querySelector('.lead').value||'',source:r.querySelector('.src')?r.querySelector('.src').value:'',basis:r.querySelector('.basis')?r.querySelector('.basis').value:'not stated',scope:r.querySelector('.scope')?r.querySelector('.scope').value:''})).filter(q=>q.price>0);}
function fmt(n){return n.toLocaleString('en-US',{maximumFractionDigits:0});}
function renderAudit(){$('audit').innerHTML=audit.slice(-20).map(e=>`<li>${esc(e.at)} — ${esc(e.action)} · A ${fmt(e.rateA)} · B ${fmt(e.rateB)} · ${e.quotes} quote(s) · winner ${esc(e.winner||'none')}</li>`).join('')||'<li>No actions yet.</li>';}
function log(action,a,b,ranked){audit.push(auditEntry(action,a,b,ranked));try{localStorage.setItem('tp-quote-equalizer-audit',JSON.stringify(audit.slice(-100)));}catch(e){}renderAudit();}
function run(action){const a=+$('rateA').value||0,b=+$('rateB').value||0;const quotes=read();const ranked=rankQuotes(quotes,a,b);
$('results').innerHTML=ranked.length?'<table><caption>Ranked by evaluated price (lowest first)</caption><tr><th>Rank</th><th>Quote</th><th>Price</th><th>A·P₀</th><th>B·Pₖ</th><th>Evaluated</th><th>Lead</th><th>Loss basis</th><th>Source</th></tr>'+ranked.map((q,i)=>`<tr><td>${i+1}</td><td>${esc(q.name)}</td><td>${fmt(q.price)}</td><td>${fmt(a*q.p0)}</td><td>${fmt(b*q.pk)}</td><td><strong>${fmt(q.evaluated)}</strong></td><td>${esc(q.lead||'not stated')}</td><td>${esc(q.basis||'not stated')}</td><td>${esc(q.source||'not stated')}</td></tr>`).join('')+'</table>':'<p>Enter at least one quote price.</p>';
const lo=sensitivity(quotes,a,b,-20),hi=sensitivity(quotes,a,b,20);
$('sens').textContent=ranked.length?`Sensitivity: winner at −20% loss rates: ${lo[0].name}; at +20%: ${hi[0].name}. ${lo[0].name===hi[0].name?'Winner is stable across this range.':'Winner changes — loss rates decide this award.'}`:'';
const w=completeness(quotes);
$('warnings').innerHTML=w.length?'<h3>Completeness warnings — resolve before award</h3><ul>'+w.map(x=>`<li>${esc(x)}</li>`).join('')+'</ul>':'<p>No completeness warnings: every quote states source, loss basis, scope and lead time.</p>';
if(action)log(action,a,b,ranked);
return ranked;}
$('run').addEventListener('click',()=>run('ranked'));
$('add').addEventListener('click',()=>{const d=document.querySelector('.qrow').cloneNode(true);d.querySelectorAll('input').forEach(i=>i.value='');const s=d.querySelector('.basis');if(s)s.value='not stated';$('quotes').appendChild(d);});
$('save').addEventListener('click',()=>{localStorage.setItem('tp-quote-equalizer',JSON.stringify({a:$('rateA').value,b:$('rateB').value,quotes:read(),prepared:$('prepared').value,reviewed:$('reviewed').value}));run('saved');$('sens').textContent='Saved in this browser only.';});
$('csv').addEventListener('click',()=>{const r=run('csv-export');const csv='rank,quote,price,p0_kw,pk_kw,loss_basis,source,scope,lead,evaluated,rate_a,rate_b\n'+r.map((q,i)=>[i+1,JSON.stringify(q.name),q.price,q.p0,q.pk,JSON.stringify(q.basis||'not stated'),JSON.stringify(q.source||'not stated'),JSON.stringify(q.scope||'not stated'),JSON.stringify(q.lead||'not stated'),Math.round(q.evaluated),+$('rateA').value||0,+$('rateB').value||0].join(',')).join('\n');const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv'}));a.download='quote-equalizer.csv';a.click();});
$('auditExport').addEventListener('click',()=>{const r=run('audit-export');const payload={tool:'TransformerPath Quote Equalizer',exportedAt:new Date().toISOString(),preparedBy:$('prepared').value||'not stated',reviewedBy:$('reviewed').value||'not stated',note:'Arithmetic from user inputs. Missing fields are not stated, never guessed. Not a certification, endorsement or award decision.',warnings:completeness(read()),audit};const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(payload,null,2)],{type:'application/json'}));a.download='quote-equalizer-audit.json';a.click();});
try{const s=JSON.parse(localStorage.getItem('tp-quote-equalizer')||'null');if(s){$('rateA').value=s.a;$('rateB').value=s.b;if(s.prepared)$('prepared').value=s.prepared;if(s.reviewed)$('reviewed').value=s.reviewed;}}catch(e){}
renderAudit();run();
}
