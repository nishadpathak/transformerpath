#!/usr/bin/env node
'use strict';
/* Current published-record policy (26 Dec): self-canonical manufacturers
   and generated service/lab listings indexable; accessory evidence gate
   remains strict. Aliases/unpublished rows must not enter the sitemap. */
const fs=require('fs'),path=require('path'),rich=require('../lib/listing-richness');
const {accessoryPublicSlug}=require('../lib/accessory-slug');
const root=path.join(__dirname,'..'), read=p=>fs.readFileSync(path.join(root,p),'utf8');
const json=p=>JSON.parse(read(p)), sitemap=require('../lib/sitemap-read').readSitemapText(root);
let fails=0,checks=0;
function check(label,valid){checks++;if(!valid){fails++;if(fails<=30)console.error('FAIL',label)}}
function page(dir,slug,want){
 const rel=dir+'/'+slug+'/index.html',href='/'+dir+'/'+slug+'/';
 check(rel+' exists',fs.existsSync(path.join(root,rel)));if(!fs.existsSync(path.join(root,rel)))return;
 const html=read(rel), robots=html.match(/<meta[^>]*name=["']robots["'][^>]*>/i)?.[0]||'';
 const indexed=/content=["']index,follow["']/i.test(robots),excluded=/content=["']noindex,follow["']/i.test(robots);
 check(rel+' robots matches policy',want?indexed:excluded);
 const inSitemap=sitemap.includes('<loc>https://transformerpath.com'+href+'</loc>');
 check(rel+' sitemap matches indexability',want===inSitemap);
 if(want)check(rel+' exact self canonical',html.includes('href="https://transformerpath.com'+href+'"'));
}
const slugs=json('data/company-slugs.json'), acc=json('data/accessories.json').suppliers,
 svc=json('data/services.json').services, labs=json('data/laboratories.json').laboratories,
 approvals=json('data/directory-publish.json');
check('manifest unique slugs',new Set(slugs.map(r=>r.slug)).size===slugs.length);
check('manufacturer no-website policy current',rich.manufacturerIndexable({slug:'no-site',url:''})===true);
check('stub profile policy current',rich.stubProfileIndexable()===true);
// The company manifest flags the original census renderer; separately
// generated batch listing records are explicitly indexable by their builder.
const batch=new Set((json('data/manufacturer-listings.json').companies||[]).map(row=>row.slug));
for(const row of slugs){
 if(!row.indexable)check(row.slug+' is documented in the separate batch listing source',batch.has(row.slug));
 page('manufacturers',row.slug,row.indexable===true||batch.has(row.slug));
}

for(const row of acc){
 if(/^(inactive|unverified)$/i.test(row.verification_status||''))continue;
 const approved=(approvals.accessories||[]).includes(row.slug)||(json('data/directory-public-approvals.json').accessories||[]).includes(row.slug);
 const hasEvidence=rich.filled(row.website)||(rich.accessoryEvidenceUrl(row)&&rich.filled(row.evidence_source));
 const unclaimed=/unclaimed/i.test(String(row.verification_status||'')+' '+String(row.listing_status||''));
 const eligible=Boolean((approved&&hasEvidence)||(rich.filled(row.website)&&rich.filled(row.city)&&rich.filled(row.standards)&&rich.filled(row.evidence_source)&&(unclaimed?rich.filled(row.categories):['voltage_max_kv','voltage_evidence_kv','max_current_a'].some(k=>rich.filled(row[k])))));
 check(row.slug+' independent accessory evidence policy',rich.accessoryIndexable(row)===eligible);
 page('accessories',accessoryPublicSlug(row),eligible);
}
for(const [dir,items,prefix] of [['services',svc,'srv:'],['laboratories',labs,'lab:']]){
 const wanted=new Set(items.filter(r=>r.profile_page).map(r=>String(r.id).replace(prefix,'')));
 for(const slug of wanted)page(dir,slug,true);
 for(const d of fs.readdirSync(path.join(root,dir),{withFileTypes:true})){
  if(!d.isDirectory()||wanted.has(d.name)||!fs.existsSync(path.join(root,dir,d.name,'index.html')))continue;
  check(dir+'/'+d.name+' no unrecorded profile in sitemap',!sitemap.includes('<loc>https://transformerpath.com/'+dir+'/'+d.name+'/</loc>'));
 }
}
check('unclaimed thin accessory remains noindex',!rich.accessoryIndexable({slug:'synthetic',website:'https://example.com/',city:'unknown',verification_status:'Unclaimed'}));
for(const p of ['manufacturers.html','services.html','laboratories.html'])check(p+' remains in sitemap',sitemap.includes('<loc>https://transformerpath.com/'+p+'</loc>'));
if(fails){console.error('LISTING RICHNESS FAILED '+fails+'/'+checks);process.exit(1)}
console.log('LISTING RICHNESS OK — '+checks+' row, policy, canonical and sitemap assertions');
