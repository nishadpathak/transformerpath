'use strict';
/* A loss that is blank or zero was not quoted. It never counts as zero, so
 * an incomplete quote can never rank as the cheapest: it is listed after the
 * ranked quotes as "not quoted" and has no evaluated price. */
function lossQuoted(v){return typeof v==='number'&&isFinite(v)&&v>0;}
function complete(q){return lossQuoted(q.p0)&&lossQuoted(q.pk);}
function evaluated(q,a,b){return complete(q)?q.price+a*q.p0+b*q.pk:null;}
function rankQuotes(quotes,a,b){
  const all=quotes.map(q=>({...q,evaluated:evaluated(q,a,b)}));
  const ranked=all.filter(q=>q.evaluated!==null).sort((x,y)=>x.evaluated-y.evaluated);
  const unranked=all.filter(q=>q.evaluated===null).map(q=>({...q,notQuoted:true}));
  return ranked.concat(unranked);
}
function winner(ranked){const w=ranked.find(q=>q.evaluated!==null);return w?w.name:null;}
function sensitivity(quotes,a,b,pct){const f=1+pct/100;return rankQuotes(quotes,a*f,b*f);}
// Trust layer: missing provenance is flagged, never guessed.
function completeness(quotes){
  const warnings=[];
  quotes.forEach(q=>{
    if(!q.source)warnings.push(`${q.name}: source document/date not stated.`);
    if(!q.basis||q.basis==='not stated')warnings.push(`${q.name}: loss basis not stated — guaranteed maximum vs typical is unknown.`);
    if(!q.scope)warnings.push(`${q.name}: scope included/excluded not stated — prices may not be like-for-like.`);
    if(!q.lead)warnings.push(`${q.name}: lead time not stated.`);
    if(!complete(q))warnings.push(`${q.name}: no-load or load loss not quoted — this quote is listed but not ranked until both losses are in.`);
  });
  const bases=[...new Set(quotes.map(q=>q.basis).filter(x=>x&&x!=='not stated'))];
  if(bases.length>1)warnings.push('Mixed loss bases across quotes ('+bases.join(' vs ')+') — do not award on this ranking until bases are aligned.');
  return warnings;
}
function auditEntry(action,a,b,ranked,now){
  return {at:(now||new Date()).toISOString(),action,rateA:a,rateB:b,quotes:ranked.length,
    winner:winner(ranked),
    evaluated:ranked.map(q=>({name:q.name,price:q.price,p0:q.p0,pk:q.pk,basis:q.basis||'not stated',source:q.source||'not stated',scope:q.scope||'not stated',lead:q.lead||'not stated',evaluated:q.evaluated===null?'not quoted':Math.round(q.evaluated)}))};
}
function readLoss(v){const t=String(v==null?'':v).trim();if(t==='')return null;const n=+t;return isFinite(n)?n:null;}
/* Saved quotes come back as rows on reload. Missing losses stay blank. */
function restoreRows(saved){return (saved&&Array.isArray(saved.quotes)?saved.quotes:[]).filter(q=>q&&q.price>0).map(q=>({name:q.name||'Quote',price:q.price,p0:lossQuoted(q.p0)?q.p0:'',pk:lossQuoted(q.pk)?q.pk:'',lead:q.lead||'',source:q.source||'',basis:q.basis||'not stated',scope:q.scope||''}));}
if(typeof module!=='undefined')module.exports={evaluated,rankQuotes,sensitivity,completeness,auditEntry,winner,lossQuoted,readLoss,restoreRows};
if(typeof document!=='undefined'){
const $=id=>document.getElementById(id);
const esc=s=>String(s).replace(/</g,'&lt;');
let audit=[];
try{audit=JSON.parse(localStorage.getItem('tp-quote-equalizer-audit')||'[]');}catch(e){audit=[];}
function read(){const rows=[...document.querySelectorAll('.qrow')];return rows.map(r=>({name:r.querySelector('.n').value||'Quote',price:+r.querySelector('.p').value||0,p0:readLoss(r.querySelector('.p0').value),pk:readLoss(r.querySelector('.pk').value),lead:r.querySelector('.lead').value||'',source:r.querySelector('.src')?r.querySelector('.src').value:'',basis:r.querySelector('.basis')?r.querySelector('.basis').value:'not stated',scope:r.querySelector('.scope')?r.querySelector('.scope').value:''})).filter(q=>q.price>0);}
function fmt(n){return n.toLocaleString('en-US',{maximumFractionDigits:0});}
function renderAudit(){$('audit').innerHTML=audit.slice(-20).map(e=>`<li>${esc(e.at)} — ${esc(e.action)} · A ${fmt(e.rateA)} · B ${fmt(e.rateB)} · ${e.quotes} quote(s) · winner ${esc(e.winner||'none')}</li>`).join('')||'<li>No actions yet.</li>';}
function log(action,a,b,ranked){audit.push(auditEntry(action,a,b,ranked));try{localStorage.setItem('tp-quote-equalizer-audit',JSON.stringify(audit.slice(-100)));}catch(e){}renderAudit();}
function run(action){const a=+$('rateA').value||0,b=+$('rateB').value||0;const quotes=read();const ranked=rankQuotes(quotes,a,b);
$('results').innerHTML=ranked.length?'<table><caption>Ranked by evaluated price (lowest first)</caption><tr><th>Rank</th><th>Quote</th><th>Price</th><th>A·P₀</th><th>B·Pₖ</th><th>Evaluated</th><th>Lead</th><th>Loss basis</th><th>Source</th></tr>'+ranked.map((q,i)=>q.notQuoted?`<tr class="not-quoted"><td>not ranked</td><td>${esc(q.name)}</td><td>${fmt(q.price)}</td><td>${lossQuoted(q.p0)?fmt(a*q.p0):'not quoted'}</td><td>${lossQuoted(q.pk)?fmt(b*q.pk):'not quoted'}</td><td>not quoted</td><td>${esc(q.lead||'not stated')}</td><td>${esc(q.basis||'not stated')}</td><td>${esc(q.source||'not stated')}</td></tr>`:`<tr><td>${i+1}</td><td>${esc(q.name)}</td><td>${fmt(q.price)}</td><td>${fmt(a*q.p0)}</td><td>${fmt(b*q.pk)}</td><td><strong>${fmt(q.evaluated)}</strong></td><td>${esc(q.lead||'not stated')}</td><td>${esc(q.basis||'not stated')}</td><td>${esc(q.source||'not stated')}</td></tr>`).join('')+'</table>':'<p>Enter at least one quote price.</p>';
const lo=sensitivity(quotes,a,b,-20),hi=sensitivity(quotes,a,b,20);
const wl=winner(lo),wh=winner(hi);
$('sens').textContent=!ranked.length?'':(!wl?'No quote has both losses quoted, so nothing is ranked yet.':`Sensitivity: winner at −20% loss rates: ${wl}; at +20%: ${wh}. ${wl===wh?'Winner is stable across this range.':'Winner changes — loss rates decide this award.'}`);
const w=completeness(quotes);
$('warnings').innerHTML=w.length?'<h3>Completeness warnings — resolve before award</h3><ul>'+w.map(x=>`<li>${esc(x)}</li>`).join('')+'</ul>':'<p>No completeness warnings: every quote states source, loss basis, scope and lead time.</p>';
if(action)log(action,a,b,ranked);
return ranked;}
$('run').addEventListener('click',()=>run('ranked'));
$('add').addEventListener('click',()=>{const d=document.querySelector('.qrow').cloneNode(true);d.querySelectorAll('input').forEach(i=>i.value='');const s=d.querySelector('.basis');if(s)s.value='not stated';$('quotes').appendChild(d);});
$('save').addEventListener('click',()=>{localStorage.setItem('tp-quote-equalizer',JSON.stringify({a:$('rateA').value,b:$('rateB').value,quotes:read(),prepared:$('prepared').value,reviewed:$('reviewed').value}));run('saved');$('sens').textContent='Saved in this browser only.';});
$('csv').addEventListener('click',()=>{const r=run('csv-export');const csv='rank,quote,price,p0_kw,pk_kw,loss_basis,source,scope,lead,evaluated,rate_a,rate_b\n'+r.map((q,i)=>[q.notQuoted?'not ranked':i+1,JSON.stringify(q.name),q.price,q.p0,q.pk,JSON.stringify(q.basis||'not stated'),JSON.stringify(q.source||'not stated'),JSON.stringify(q.scope||'not stated'),JSON.stringify(q.lead||'not stated'),(q.evaluated===null?'not quoted':Math.round(q.evaluated)),+$('rateA').value||0,+$('rateB').value||0].join(',')).join('\n');const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv'}));a.download='quote-equalizer.csv';a.click();});
$('auditExport').addEventListener('click',()=>{const r=run('audit-export');const payload={tool:'TransformerPath Quote Equalizer',exportedAt:new Date().toISOString(),preparedBy:$('prepared').value||'not stated',reviewedBy:$('reviewed').value||'not stated',note:'Arithmetic from user inputs. Missing fields are not stated, never guessed. Not a certification, endorsement or award decision.',warnings:completeness(read()),audit};const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(payload,null,2)],{type:'application/json'}));a.download='quote-equalizer-audit.json';a.click();});
function fillRow(row,q){const set=(c,v)=>{const el=row.querySelector(c);if(el)el.value=v==null?'':v;};set('.n',q.name);set('.p',q.price);set('.p0',q.p0);set('.pk',q.pk);set('.lead',q.lead);set('.src',q.source);set('.basis',q.basis);set('.scope',q.scope);}
try{const s=JSON.parse(localStorage.getItem('tp-quote-equalizer')||'null');if(s){$('rateA').value=s.a;$('rateB').value=s.b;if(s.prepared)$('prepared').value=s.prepared;if(s.reviewed)$('reviewed').value=s.reviewed;
const rows=restoreRows(s);if(rows.length){const box=$('quotes');const tpl=box.querySelector('.qrow').cloneNode(true);box.querySelectorAll('.qrow').forEach(r=>r.remove());rows.forEach(q=>{const d=tpl.cloneNode(true);fillRow(d,q);box.appendChild(d);});}}}catch(e){}
renderAudit();run();
}
