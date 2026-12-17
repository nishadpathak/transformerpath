/* Noindex audit 2026-12-17: intentional noindex (claim, search, admin,
   checkout, thin listings, closed tenders/events, coming-soon pilots)
   stays; accidental money/trust pages are indexable and sitemap-eligible
   (build-sitemap.js skips noindex, so indexable => included). */
'use strict';
const fs=require('fs'),path=require('path');const R=path.join(__dirname,'..');
let f=0;const ck=(n,c)=>{console.log((c?'  PASS  ':'  FAIL  ')+n);if(!c)f++};
const rd=r=>fs.readFileSync(path.join(R,r),'utf8');
const noindex=h=>/name="robots" content="noindex/.test(h);
['power500.html','privacy.html','terms.html','index.html','learn.html','pricing.html','manufacturers.html','book/index.html'].forEach(p=>ck(p+' indexable',!noindex(rd(p))));
['search.html','claim.html','supplier-shortlist.html','supplier-passport.html','component-availability.html','admin.html','checkout/index.html'].forEach(p=>ck(p+' intentional noindex',noindex(rd(p))));
ck('sitemap builder skips noindex',/noindex/.test(rd('build-sitemap.js')));
if(f)process.exit(1);console.log('NOINDEX AUDIT OK');
