'use strict';
const fs=require('fs'),assert=require('assert');
const dir=JSON.parse(fs.readFileSync('data/directory-index.json','utf8'));
const tenders=JSON.parse(fs.readFileSync('data/tenders.json','utf8'));
assert.strictEqual(dir.companies.filter(c=>c.kind==='manufacturer').length,1140,'manufacturer count drift — update docs, do not fake');
assert.ok(tenders.tenders.length>=267,'tender register must not shrink below verified 267'); assert.ok(tenders.tenders.filter(t=>t.status==='AWARDED').length>=74,'awards must not shrink below verified 74');
assert.strictEqual(JSON.parse(fs.readFileSync('data/grids.json','utf8')).length,151);
assert.ok(/csv_tenders:\s*\{[^}]*amountCents:\s*9900/.test(fs.readFileSync('lib/paid-listings.js','utf8')),'$99 CSV must match configured price');
const hubs=['manufacturers/capability/power-transformers','manufacturers/capability/distribution-transformers','manufacturers/capability/dry-type-transformers','manufacturers/capability/generator-step-up','manufacturers/capability/765-kv','manufacturers/capability/oltc-tap-changers','manufacturers/capability/bushings','manufacturers/capability/transformerboard-suppliers','tenders/category/open-transformer-tenders','tenders/category/confirmed-transformer-scope','tenders/category/substation-tenders','tenders/category/contract-awards'];
for(const h of hubs){
 const html=fs.readFileSync(h+'/index.html','utf8');
 assert.ok(html.includes('rel="canonical" href="https://transformerpath.com/'+h+'/"'),h+' canonical');
 assert.ok(html.includes('"@type":"BreadcrumbList"'),h+' breadcrumb schema');
 assert.ok(html.includes('Provenance:'),h+' provenance');
 assert.ok(!html.includes('noindex'),h+' data-rich hub indexable');
 const title=html.match(/<title>([^<]+)/)[1]; assert.ok(title.length<=65,h+' title '+title.length); const meta=html.match(/name="description" content="([^"]+)"/)[1]; assert.ok(meta.length>=140&&meta.length<=155,h+' meta '+meta.length);
 for(const m of html.matchAll(/href="(\/[^"#?]+)/g)){const p=m[1].slice(1);assert.ok(fs.existsSync(p)||fs.existsSync(p.replace(/\/$/,'')+'/index.html'),h+' dead link '+m[1]);}
}
assert.ok(fs.readFileSync('manufacturers/capability/765-kv/index.html','utf8').includes('not plant evidence'));
assert.ok(fs.readFileSync('tenders/category/open-transformer-tenders/index.html','utf8').includes('Tenders CSV — $99'));
assert.ok(fs.readFileSync('manufacturers.html','utf8').includes('/manufacturers/capability/765-kv/'));
assert.ok(fs.readFileSync('tenders.html','utf8').includes('/tenders/category/open-transformer-tenders/'));
assert.ok(fs.readFileSync('netlify.toml','utf8').includes('node build-programmatic-seo.js'),'pipeline wiring');
console.log('programmatic-seo PASS',hubs.length,'hubs');
