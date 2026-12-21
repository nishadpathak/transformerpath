'use strict';
const fs=require('fs');const assert=require('assert');
const hubs=[['ar','ar'],['tr','tr'],['fr','fr'],['de','de'],['hi','hi'],['es','es'],['pt-BR','pt-br']];
const dist=fs.readFileSync('build-dist.js','utf8');
const sitemap=fs.readFileSync('sitemap-core.xml','utf8');
const home=fs.readFileSync('index.html','utf8');
for(const [code,dir] of hubs){
  const html=fs.readFileSync(dir+'/index.html','utf8');
  assert(html.includes(`lang="${code}"`),dir+' lang');
  assert(html.includes(`rel="canonical" href="https://transformerpath.com/${dir}/"`),dir+' canonical');
  assert(html.includes('hello@transformerpath.com'),dir+' MT corrections contact');
  assert(!/1,?000\+|999|92 countries|89 countries/.test(html),dir+' no fake counts');
  for(const [c2,d2] of hubs) assert(html.includes(`hreflang="${c2}" href="https://transformerpath.com/${d2}/"`),dir+' hreflang '+c2);
  assert(html.includes('hreflang="en" href="https://transformerpath.com/"'),dir+' hreflang en');
  assert(html.includes('hreflang="x-default"'),dir+' x-default');
  assert(dist.includes(`'${dir}'`),dir+' dist allowlist');
  assert(sitemap.includes(`https://transformerpath.com/${dir}/`),dir+' sitemap');
  assert(home.includes(`hreflang="${code}" href="https://transformerpath.com/${dir}/"`),'homepage hreflang '+code);
  for(const href of ['/intel.html','/book/','/manufacturers.html','/tenders.html','/rfq.html','/claim.html','/pricing.html'])
    assert(html.includes(`href="${href}"`),dir+' card '+href);
}
assert(fs.readFileSync('ar/index.html','utf8').includes('dir="rtl"'),'ar RTL');
console.log('regional-languages PASS');
