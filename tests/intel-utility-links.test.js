'use strict';
// Execute after build-intel-item-pages and build-utilities in full build order.
const fs=require('fs');
const assert=require('node:assert/strict');
const manifest=JSON.parse(fs.readFileSync('data/intel-item-pages.json','utf8'));
const sources=JSON.parse(fs.readFileSync('data/intel-news.json','utf8'));
const linked=sources.filter(it=>Array.isArray(it.related_utility_slugs)&&it.related_utility_slugs.length);
assert(Array.isArray(manifest.source_items),'exact generated article register');
const generated=new Map(manifest.source_items.map(row=>[row.url,row]));
let confirmed=0;
for(const row of linked){
 const item=generated.get(row.url);
 if(!item)continue;
 assert.equal(manifest.pages[item.path.slice(1)+'index.html'],item.date);
 const article=fs.readFileSync('.'+item.path+'index.html','utf8');
 for(const slug of row.related_utility_slugs){
  const file='utilities/'+slug+'/index.html';
  const utility=fs.readFileSync(file,'utf8');
  assert(utility.includes('href="'+item.path+'"'),file+' links exact generated article');
  assert(article.includes('href="/utilities/'+slug+'/"'),item.path+' reciprocal link');
  confirmed++;
 }
}
assert(confirmed>=11,'all current 11 utility article connections');
const mepso=linked.find(row=>row.url.includes('57337'));
assert(mepso);
const article=generated.get(mepso.url);
assert(article.path.includes('/2026/12/'),'approval update article canonical path stays December');
const utility=fs.readFileSync('utilities/mepso/index.html','utf8');
assert(!utility.includes('/intel/2026/09/north-macedonia-ebrd-lists-signed-mepso-grid-resilience-project-including/'));
console.log('Exact generated Intel utility reciprocal links: '+confirmed+' verified');
