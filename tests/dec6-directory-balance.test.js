'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {permanentMap}=require('../lib/site-redirects');
const routes=permanentMap('.');
const sitemap=fs.readFileSync('sitemap.xml','utf8');
const sources=['/accessories/maschinenfabrik-reinhausen-gmbh-mr/','/accessories/messko-messko-gmbh/','/accessories/weidmann-electrical-technology-ag/','/accessories/elprom-heavy-industries-jsc/','/accessories/transformers-and-rectifiers-india-ltd/','/accessories/baron-usa-baron-purification/'];
for(const from of sources){
  const dest=routes.get(from);
  assert(dest&&fs.existsSync('.'+dest+'index.html')&&!routes.has(dest),from);
  assert(!sitemap.includes('<loc>https://transformerpath.com'+from+'</loc>'),from);
  assert(fs.readFileSync('_redirects','utf8').includes(from+' '+dest+' 301!'),from);
}
const {companies}=require('../data/directory-index.json');
const baron=companies.filter(s=>/^baron-usa/.test(s.slug));
assert.equal(baron.length,1,'one search identity for Baron');
assert(baron[0].roles.includes('Material Supplier')&&baron[0].roles.includes('Transformer Service Provider'),'preserve both listed roles');
const mr=fs.readFileSync('accessories/maschinenfabrik-reinhausen-mr-reinhausen-group/index.html','utf8');
assert.match(mr,/<h1>Reinhausen GmbH<\/h1>/);
assert.match(mr,/30 April 2026/);
assert.match(mr,/renames-to-reinhausen-gmbh/);
const messko=require('../data/accessories.json').suppliers.filter(s=>/messko.*gmbh/i.test(s.slug));
assert.equal(messko.length,1);
assert.match(messko[0].legal_note,/distinct company/);
const globe=fs.readFileSync('accessories/globe-core-gmbh/index.html','utf8');
assert.match(globe,/historical Oldenburg listing is not evidence/);
assert.match(globe,/name="robots" content="noindex,follow"/);
for(const event of ['cabex-2027','renwex-2027']){
  const text=fs.readFileSync('events/'+event+'/index.html','utf8');
  assert.doesNotMatch(text,/data-tp-sub=|data-track="affiliate_click"|https:\/\/tp\.media\/|https:\/\/[^"]+\.tpk\.ro\//,event);
}
console.log('Directory balance: six alias redirects; no legal-entity collapse; sourced MR name; no Moscow affiliate links.');
