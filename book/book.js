'use strict';
/* Book calculators: teaching formulas, labelled assumptions. Pure helpers
   exported for Node tests; browser wiring is progressive enhancement. */
function ratedCurrentA(kva,kv){return kva/(Math.sqrt(3)*kv);}
function coreAreaCm2(et,f,b){return et/(4.44*f*b)*10000;}
function efficiency(sKva,pf,p0Kw,pkKw,load){if(![sKva,pf,p0Kw,pkKw,load].every(Number.isFinite)||sKva<=0||pf<=0||pf>1||p0Kw<0||pkKw<0||load<0||load>1)return NaN;
 var out=sKva*load*pf,loss=p0Kw+pkKw*load*load,total=out+loss;
 return Number.isFinite(total)&&total>0?out/total*100:NaN;}
function maxEffLoad(p0Kw,pkKw){return Number.isFinite(p0Kw)&&Number.isFinite(pkKw)&&p0Kw>0&&pkKw>0?Math.sqrt(p0Kw/pkKw):NaN;}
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
  if($('calc-eff-out')){
   var l=num('calc-load')/100,p0=num('calc-p0'),pk=num('calc-pk');
   var eta=efficiency(num('calc-s'),num('calc-pf'),p0,pk,l),best=maxEffLoad(p0,pk);
   var bestText=!Number.isFinite(best)?'no unique best load shown for these losses':best>1?'theoretical optimum above this model’s 0–100% range; not an overload rating':'best at '+fmt(best*100,0)+'% load';
   $('calc-eff-out').textContent=Number.isFinite(eta)?fmt(eta,2)+'% at '+fmt(l*100,1)+'% load · '+bestText:'No result. Enter positive kVA, power factor above 0 and at most 1, nonnegative losses and 0–100% load. At zero load, a positive no-load loss is required.';
  }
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
