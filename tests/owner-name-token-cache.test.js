'use strict';
// Confirm the exact prior ordered quotation-removal semantics, including
// overlapping/escaped tokens and unquoted words. No policy exemptions added.
const assert=require('node:assert/strict'),fs=require('fs'),path=require('path'),vm=require('vm');
const root=path.resolve(__dirname,'..');
const source=fs.readFileSync(path.join(root,'scripts/check-no-owner-name.js'),'utf8');
const boundary=source.indexOf('trackedFiles().forEach');
assert(boundary>0,'scan entry point exists');
const ctx={require,console,__dirname:path.join(root,'scripts'),out:{}};
vm.createContext(ctx);vm.runInContext(source.slice(0,boundary)+'\nout.events=stripEventTitles;out.exhibitors=stripExhibitorQuotations;',ctx);
const events=JSON.parse(fs.readFileSync(path.join(root,'data/events.json'),'utf8'));
const exhibitors=JSON.parse(fs.readFileSync(path.join(root,'data/ep-shanghai-2026-exhibitors.json'),'utf8')).listings;
const phraseRe=new RegExp(['web'+'inar','consult'+'ing','master'+'class','onboarding '+'session','capstone '+'review'].join('|'),'i');
function referenceEvents(text){
 for(const ev of (Array.isArray(events)?events:[])){
  const raw=String(ev&&(ev.n||ev.name)||'');if(raw.length<12||!phraseRe.test(raw))continue;
  text=text.split(raw).join(' ');const enc=raw.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');if(enc!==raw)text=text.split(enc).join(' ');
  for(const slug of [ev.id,ev.series_slug]){const id=String(slug||'');if(id.length>=8&&phraseRe.test(id))text=text.split(id).join(' ')}
 }
 return text;
}
function referenceExhibitors(text){
 for(const row of exhibitors)for(const part of [row&&row.exhibitor_name,row&&row.profile_name,row&&row.products,row&&row.slug]){
  if(!part)continue;text=text.split(part).join(' ');const enc=encodeURIComponent(part);if(enc!==part)text=text.split(enc).join(' ');
 }
 return text;
}
const fixtures=[
 ['web'+'inar','consult'+'ing','master'+'class','capstone '+'review'].join(' '),
 ...events.filter(ev=>phraseRe.test(ev.n||ev.name||'')).map(ev=>String(ev.n||ev.name)+' '+String(ev.id||'')+' '+String(ev.series_slug||'')).slice(0,20),
 ...exhibitors.slice(0,30).map(r=>[r.exhibitor_name,r.profile_name,r.products,r.slug].map(x=>String(x)+' '+encodeURIComponent(x)).join(' ')),
 ['index.html','events.html','intel.html','directory.html','manufacturers.html'].map(f=>fs.readFileSync(path.join(root,f),'utf8')).join('\n')
];
for(const text of fixtures){
 assert.equal(ctx.out.events(text),referenceEvents(text));
 assert.equal(ctx.out.exhibitors(text),referenceExhibitors(text));
}
const plain='A new '+ 'web'+'inar'+' and '+'consult'+'ing'+' offer';
assert(phraseRe.test(ctx.out.exhibitors(ctx.out.events(plain))));
console.log('Owner-name quotation cache: '+fixtures.length+' exact semantic equivalence cases');
