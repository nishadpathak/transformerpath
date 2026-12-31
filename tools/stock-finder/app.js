'use strict';
/* Buyer-entered offers, not a live marketplace. No equipment is held by TP.
 * Every comparison is exact on the selected requirement; unknowns never pass. */
const COSTS=['equipment','freight','insurance','duties','nonRecoverableTax','siteDelivery','testing','installation'];
const TECH=['kva','hv','lv','phase','hz','connection','fluid','condition'];
const numbers=new Set(['kva','hv','lv','phase','hz']);
const norm=v=>String(v??'').trim().toLowerCase();
const number=v=>norm(v)===''?null:Number.isFinite(Number(v))&&Number(v)>=0?Number(v):null;
function day(v){
  if(!/^\d{4}-\d{2}-\d{2}$/.test(String(v||'')))return null;
  const n=Date.parse(v+'T00:00:00Z');
  return Number.isFinite(n)&&new Date(n).toISOString().slice(0,10)===v?n:null;
}
function freshness(offer,today){
  const checked=day(offer.checked), now=day(today), expires=day(offer.expires);
  if(checked===null||now===null||checked>now)return 'Unknown or invalid check date';
  if(expires!==null&&expires<now)return 'Expired quote';
  if(now-checked>7*86400000)return 'Reconfirm — over 7 days old';
  if(!norm(offer.source))return 'Missing supplier reference';
  return 'Recent supplier record — reconfirm before order';
}
function match(offer,requirement){
  const mismatch=[],unknown=[];
  for(const k of TECH.concat(['location'])){
    if(!norm(requirement[k]))continue;
    if(!norm(offer[k])){unknown.push(k);continue;}
    if(numbers.has(k)?number(offer[k])!==number(requirement[k]):norm(offer[k])!==norm(requirement[k]))mismatch.push(k);
  }
  return {state:mismatch.length?'Mismatch':unknown.length?'Needs confirmation':'Matches stated filters',mismatch,unknown};
}
function delivered(offer){
  const amounts=COSTS.map(k=>number(offer[k]));
  const missing=COSTS.filter((k,i)=>amounts[i]===null);
  return {total:amounts.reduce((a,b)=>a+(b??0),0),complete:missing.length===0,missing};
}
function sameBasis(a,b){
  return TECH.every(k=>norm(a[k])&&norm(b[k])&&(numbers.has(k)?number(a[k])!==null&&number(a[k])===number(b[k]):norm(a[k])===norm(b[k])))&&
    ['currency','deliveryPoint','scope'].every(k=>norm(a[k])&&norm(a[k])===norm(b[k]));
}
function compare(offers,requirement,today){
  const rows=offers.map(offer=>({offer,match:match(offer,requirement),freshness:freshness(offer,today),cost:delivered(offer)}));
  const eligible=rows.filter(r=>r.match.state==='Matches stated filters'&&r.freshness.startsWith('Recent')&&r.cost.complete&&norm(r.offer.currency)&&norm(r.offer.deliveryPoint)&&norm(r.offer.scope)&&TECH.every(k=>norm(r.offer[k])&&(!numbers.has(k)||number(r.offer[k])>0))&&day(r.offer.deliveryDate)!==null&&day(r.offer.deliveryDate)>=day(today)&&(!requirement.needBy||day(r.offer.deliveryDate)<=day(requirement.needBy)));
  const comparable=eligible.length>=2&&eligible.every(r=>sameBasis(r.offer,eligible[0].offer));
  return {rows,comparable,ranked:comparable?eligible.slice().sort((a,b)=>a.cost.total-b.cost.total):[]};
}
function cell(v){const s=String(v??'');return '"'+(/^[\s]*[=+\-@\t\r]/.test(s)?"'"+s:s).replace(/"/g,'""')+'"';}
function reportCSV(rows){const keys=['supplier','model',...TECH,'location','checked','expires','source','deliveryDate','currency','deliveryPoint','scope',...COSTS];return [keys.concat(['filter_result','freshness','known_total','unquoted_costs']).map(cell).join(','),...rows.map(r=>keys.map(k=>cell(r.offer[k])).concat([r.match.state,r.freshness,r.cost.total,r.cost.missing.join('; ')].map(cell)).join(','))].join('\r\n');}
if(typeof module!=='undefined')module.exports={COSTS,TECH,day,number,freshness,match,delivered,sameBasis,compare,reportCSV};
if(typeof document!=='undefined'){
  const $=id=>document.getElementById(id), fields=f=>Object.fromEntries(new FormData(f));
  let offers=[];
  const today=()=>new Date().toISOString().slice(0,10);
  const add=(tag,text,parent)=>{const el=document.createElement(tag);el.textContent=text;parent.append(el);return el;};
  function update(){
    const requirement=fields($('requirements'));
    const result=compare(offers,requirement,today());
    filterModels(requirement);
    $('results').replaceChildren();
    $('count').textContent=offers.length===0?'No buyer-entered offers yet. Browse a supplier source below, then record a quote.':result.rows.filter(r=>r.match.state==='Matches stated filters').length+' / '+offers.length+' offers match the stated filters.';
    for(const r of result.rows){
      const el=add('article','',$('results'));el.className='offer';
      add('h3',r.offer.supplier+' — '+r.offer.model,el);
      add('p',r.match.state+(r.match.mismatch.length?' | Different: '+r.match.mismatch.join(', '):'')+(r.match.unknown.length?' | To confirm: '+r.match.unknown.join(', '):''),el);
      add('p',r.freshness+' | Quoted delivery: '+(r.offer.deliveryDate||'To confirm'),el);
      if(requirement.needBy&&(!r.offer.deliveryDate||r.offer.deliveryDate>requirement.needBy))add('p','Delivery requirement not confirmed.',el);
      add('p',(r.cost.complete?'Complete entered cost: ':'Known cost only: ')+r.cost.total.toLocaleString()+' '+(r.offer.currency||'currency unknown')+(r.cost.missing.length?' | Missing: '+r.cost.missing.join(', '):''),el);
      add('p','Source/ref: '+r.offer.source,el);
      const remove=add('button','Remove offer',el);remove.type='button';remove.onclick=()=>{offers=offers.filter(o=>o!==r.offer);update();};
    }
    $('ranking').textContent=result.comparable?'Comparable complete recent offers, lowest entered delivered cost: '+result.ranked.map(r=>r.offer.supplier+' '+r.cost.total.toLocaleString()+' '+r.offer.currency).join(' · ')+'. Not an award recommendation.':'No price ranking: require at least two recent, complete offers on identical technical scope, delivery point and currency, with dated delivery.';
    return result;
  }
  $('requirements').addEventListener('input',update);
  $('offer').addEventListener('submit',e=>{
    e.preventDefault();const o=fields(e.currentTarget);
    if(offers.length>=30){$('notice').textContent='Limit: 30 offers in this browser session.';return;}
    if(offers.some(r=>norm(r.supplier)===norm(o.supplier)&&norm(r.model)===norm(o.model)&&norm(r.source)===norm(o.source))){$('notice').textContent='This supplier/model/reference is already recorded.';return;}
    offers.push(o);e.currentTarget.reset();$('notice').textContent='Offer added to this session. Nothing sent.';update();
  });
  $('export').onclick=()=>{const result=update();if(!offers.length)return;const url=URL.createObjectURL(new Blob([reportCSV(result.rows)],{type:'text/csv;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download='transformer-stock-offers.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};
  $('reset-offers').onclick=()=>{offers=[];update();$('notice').textContent='All session offers cleared.';};
  $('brief').onclick=()=>{
    const r=fields($('requirements'));const lines=['Transformer urgent procurement enquiry — buyer draft',...Object.entries(r).map(([k,v])=>k+': '+(v||'To confirm')),'Please confirm exact nameplate, condition, serial/model, location, actual availability, earliest dispatch and delivered date, test documents, warranty, scope, Incoterms, and itemised delivered costs. No order or commitment.'];
    $('draft').value=lines.join('\n');$('draft').focus();
  };
  function filterModels(requirement){
    let matchCount=0, possible=0;
    for(const el of document.querySelectorAll('[data-model-lead]')){
      const m=match(el.dataset,requirement);
      el.hidden=m.state==='Mismatch';
      if(m.state==='Matches stated filters')matchCount++;
      if(m.state==='Needs confirmation')possible++;
      el.querySelector('.model-state').textContent=m.state+(m.unknown.length?' — unknown: '+m.unknown.join(', '):'')+'; confirm all other technical fields and live stock.';
    }
    $('model-count').textContent=matchCount+' match stated filters; '+possible+' need missing fields confirmed. Neither proves availability.';
  }
  for(const button of document.querySelectorAll('.prefill-model'))button.addEventListener('click',()=>{
    const d=button.closest('[data-model-lead]').dataset, form=$('offer');
    form.reset();
    for(const key of ['supplier','model','source',...TECH,'location']) if(form.elements.namedItem(key)&&d[key])form.elements.namedItem(key).value=d[key];
    $('notice').textContent='Catalogue fields copied; add a fresh supplier confirmation date and actual offer. No quote or availability inferred.';
    form.elements.namedItem('checked').focus();
  });
  function sourceFilter(){
    const loc=$('source-market').value,q=norm($('source-search').value);let visible=0;
    for(const el of document.querySelectorAll('[data-market]')){el.hidden=Boolean(loc&&el.dataset.market!==loc||q&&!norm(el.textContent).includes(q));if(!el.hidden)visible++;}
    $('source-count').textContent=visible+' public inventory sources. These are discovery links, not live stock confirmations.';
  }
  $('source-market').addEventListener('change',sourceFilter);$('source-search').addEventListener('input',sourceFilter);
  sourceFilter();update();
}
