'use strict';
function evaluated(q,a,b){return q.price+a*q.p0+b*q.pk;}
function rankQuotes(quotes,a,b){return quotes.map(q=>({...q,evaluated:evaluated(q,a,b)})).sort((x,y)=>x.evaluated-y.evaluated);}
function sensitivity(quotes,a,b,pct){const f=1+pct/100;return rankQuotes(quotes,a*f,b*f);}
if(typeof module!=='undefined')module.exports={evaluated,rankQuotes,sensitivity};
if(typeof document!=='undefined'){
const $=id=>document.getElementById(id);
function read(){const rows=[...document.querySelectorAll('.qrow')];return rows.map(r=>({name:r.querySelector('.n').value||'Quote',price:+r.querySelector('.p').value||0,p0:+r.querySelector('.p0').value||0,pk:+r.querySelector('.pk').value||0,lead:r.querySelector('.lead').value||''})).filter(q=>q.price>0);}
function fmt(n){return n.toLocaleString('en-US',{maximumFractionDigits:0});}
function run(){const a=+$('rateA').value||0,b=+$('rateB').value||0;const ranked=rankQuotes(read(),a,b);
$('results').innerHTML=ranked.length?'<table><caption>Ranked by evaluated price (lowest first)</caption><tr><th>Rank</th><th>Quote</th><th>Price</th><th>A·P₀</th><th>B·Pₖ</th><th>Evaluated</th><th>Lead</th></tr>'+ranked.map((q,i)=>`<tr><td>${i+1}</td><td>${q.name.replace(/</g,'&lt;')}</td><td>${fmt(q.price)}</td><td>${fmt(a*q.p0)}</td><td>${fmt(b*q.pk)}</td><td><strong>${fmt(q.evaluated)}</strong></td><td>${q.lead.replace(/</g,'&lt;')}</td></tr>`).join('')+'</table>':'<p>Enter at least one quote price.</p>';
const lo=sensitivity(read(),a,b,-20),hi=sensitivity(read(),a,b,20);
$('sens').textContent=ranked.length?`Sensitivity: winner at −20% loss rates: ${lo[0].name}; at +20%: ${hi[0].name}. ${lo[0].name===hi[0].name?'Winner is stable across this range.':'Winner changes — loss rates decide this award.'}`:'';
return ranked;}
$('run').addEventListener('click',run);
$('add').addEventListener('click',()=>{const d=document.querySelector('.qrow').cloneNode(true);d.querySelectorAll('input').forEach(i=>i.value='');$('quotes').appendChild(d);});
$('save').addEventListener('click',()=>{localStorage.setItem('tp-quote-equalizer',JSON.stringify({a:$('rateA').value,b:$('rateB').value,quotes:read()}));$('sens').textContent='Saved in this browser only.';});
$('csv').addEventListener('click',()=>{const r=run();const csv='rank,quote,price,p0_kw,pk_kw,evaluated,lead\n'+r.map((q,i)=>[i+1,JSON.stringify(q.name),q.price,q.p0,q.pk,Math.round(q.evaluated),JSON.stringify(q.lead)].join(',')).join('\n');const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv'}));a.download='quote-equalizer.csv';a.click();});
try{const s=JSON.parse(localStorage.getItem('tp-quote-equalizer')||'null');if(s){$('rateA').value=s.a;$('rateB').value=s.b;}}catch(e){}
run();
}
