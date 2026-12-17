'use strict';
/* Book calculators: teaching formulas, labelled assumptions. Pure helpers
   exported for Node tests; browser wiring is progressive enhancement. */
function ratedCurrentA(kva,kv){return kva/(Math.sqrt(3)*kv);}
function coreAreaCm2(et,f,b){return et/(4.44*f*b)*10000;}
function efficiency(sKva,pf,p0Kw,pkKw,load){var out=sKva*load*pf;var loss=p0Kw+pkKw*load*load;return out/(out+loss)*100;}
function maxEffLoad(p0Kw,pkKw){return Math.sqrt(p0Kw/pkKw);}
function faultKa(mva,kv,ukPct){return mva/(Math.sqrt(3)*kv*(ukPct/100));}
function regulationPct(rPct,xPct,pf,load){var sin=Math.sqrt(Math.max(0,1-pf*pf));return load*(rPct*pf+xPct*sin);}
function evaluatedCost(p0Kw,pkKw,aPerKw,bPerKw){return aPerKw*p0Kw+bPerKw*pkKw;}
if(typeof module!=='undefined'&&module.exports){module.exports={ratedCurrentA,coreAreaCm2,efficiency,maxEffLoad,faultKa,regulationPct,evaluatedCost};}
if(typeof document!=='undefined'){
 var $=function(id){return document.getElementById(id);};
 function num(id){var v=parseFloat(($(id)||{}).value);return isFinite(v)?v:NaN;}
 function fmt(v,d){return isFinite(v)?v.toLocaleString('en-US',{maximumFractionDigits:d==null?1:d,minimumFractionDigits:d==null?1:d}):'—';}
 function paint(){
  if($('calc-current-out'))$('calc-current-out').textContent=fmt(ratedCurrentA(num('calc-kva'),num('calc-kv')),0)+' A';
  if($('calc-core-out'))$('calc-core-out').textContent=fmt(coreAreaCm2(num('calc-et'),num('calc-f'),num('calc-b')),0)+' cm² net core';
  if($('calc-eff-out')){var l=num('calc-load')/100;$('calc-eff-out').textContent=fmt(efficiency(num('calc-s'),num('calc-pf'),num('calc-p0'),num('calc-pk'),l),2)+'% at '+fmt(l*100,0)+'% load · best at '+fmt(maxEffLoad(num('calc-p0'),num('calc-pk'))*100,0)+'% load';}
  if($('calc-fault-out'))$('calc-fault-out').textContent=fmt(faultKa(num('calc-mva'),num('calc-fkv'),num('calc-uk')),1)+' kA (transformer alone, stiff source assumed)';
  if($('calc-reg-out'))$('calc-reg-out').textContent='≈ '+fmt(regulationPct(num('calc-r'),num('calc-x'),num('calc-rpf'),num('calc-rload')/100),2)+'% (first-order, lagging pf)';
  if($('calc-toc-out'))$('calc-toc-out').textContent='$'+fmt(evaluatedCost(num('calc-tp0'),num('calc-tpk'),num('calc-a'),num('calc-b')),0)+' evaluated loss cost (your A/B values)';
 }
 document.querySelectorAll('[data-calc] input').forEach(function(i){i.addEventListener('input',paint);});paint();
 /* TOC search */
 var search=$('bk-search');
 if(search)search.addEventListener('input',function(){var q=search.value.toLowerCase();document.querySelectorAll('.bk-ch').forEach(function(li){li.style.display=li.textContent.toLowerCase().includes(q)?'':'none';});});
 /* Bookmarks + notes, this browser only */
 var KEY='tp-book-bookmarks-v1',marks={};try{marks=JSON.parse(localStorage.getItem(KEY)||'{}');}catch(e){}
 document.querySelectorAll('[data-bookmark]').forEach(function(btn){var n=btn.getAttribute('data-bookmark');
  function label(){btn.textContent=marks[n]?'★ Bookmarked':'☆ Bookmark';btn.setAttribute('aria-pressed',!!marks[n]);}
  label();btn.addEventListener('click',function(){marks[n]=!marks[n];try{localStorage.setItem(KEY,JSON.stringify(marks));}catch(e){}label();});});
 var notes=$('bk-notes');
 if(notes){try{notes.value=localStorage.getItem('tp-book-notes-v1')||'';}catch(e){}
  notes.addEventListener('input',function(){try{localStorage.setItem('tp-book-notes-v1',notes.value);}catch(e){}});}
 /* Reading size */
 var size=parseFloat(localStorage.getItem('tp-book-font')||'1')||1;
 function applySize(){document.documentElement.style.setProperty('--bk-font',size+'rem');}
 applySize();
 [['bk-font-down',-0.1],['bk-font-up',0.1]].forEach(function(pair){var b=$(pair[0]);if(b)b.addEventListener('click',function(){size=Math.min(1.4,Math.max(0.85,size+pair[1]));try{localStorage.setItem('tp-book-font',size);}catch(e){}applySize();});});
}
/* Level/bookmark filter, manual read marks, notes export — original TP reader tools, this browser only */
if(typeof document!=='undefined'){
 var readMarks={};try{readMarks=JSON.parse(localStorage.getItem('tp-book-read-v1')||'{}');}catch(e){}
 document.querySelectorAll('[data-read]').forEach(function(btn){var n=btn.getAttribute('data-read');
  function label(){btn.textContent=readMarks[n]?'✓ Read':'Mark read';btn.setAttribute('aria-pressed',!!readMarks[n]);}
  label();btn.addEventListener('click',function(){readMarks[n]=!readMarks[n];try{localStorage.setItem('tp-book-read-v1',JSON.stringify(readMarks));}catch(e){}label();});});
 var filterBtns=document.querySelectorAll('[data-filter]');
 function applyFilter(f){var shown=0;var marks={};try{marks=JSON.parse(localStorage.getItem('tp-book-bookmarks-v1')||'{}');}catch(e){}
  document.querySelectorAll('.bk-ch').forEach(function(li){var ok=f==='all'||(f==='bookmarked'?!!marks[li.getAttribute('data-chapter')]:li.getAttribute('data-level')===f);
   li.style.display=ok?'':'none';if(ok)shown++;});
  var c=document.getElementById('bk-filter-count');if(c)c.textContent=shown+' chapter'+(shown===1?'':'s')+' shown';
  filterBtns.forEach(function(b){b.setAttribute('aria-pressed',b.getAttribute('data-filter')===f);});}
 filterBtns.forEach(function(b){b.addEventListener('click',function(){applyFilter(b.getAttribute('data-filter'));});});
 var exp=document.getElementById('bk-export');
 if(exp)exp.addEventListener('click',function(){var marks={};try{marks=JSON.parse(localStorage.getItem('tp-book-bookmarks-v1')||'{}');}catch(e){}
  var lines=['TransformerPath Design Curriculum — my reading list',''];
  document.querySelectorAll('.bk-ch').forEach(function(li){var n=li.getAttribute('data-chapter');var t=li.querySelector('.bk-t a');
   lines.push('Chapter '+n+': '+(t?t.textContent:'')+(marks[n]?' [bookmarked]':'')+(readMarks[n]?' [read]':''));});
  lines.push('','My notes:','',(document.getElementById('bk-notes')||{}).value||'');
  var a=document.createElement('a');a.href=URL.createObjectURL(new Blob([lines.join('\n')],{type:'text/plain'}));
  a.download='transformerpath-book-notes.txt';a.click();setTimeout(function(){URL.revokeObjectURL(a.href);},1000);});
 var pr=document.getElementById('bk-print');if(pr)pr.addEventListener('click',function(){window.print();});
}
