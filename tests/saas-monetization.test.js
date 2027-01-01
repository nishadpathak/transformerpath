'use strict';
const fs=require('fs');const assert=require('assert');
const pricing=fs.readFileSync('pricing.html','utf8');
const data=fs.readFileSync('data.html','utf8');
const paid=fs.readFileSync('lib/paid-listings.js','utf8');
// real prices in config
for(const [k,c] of [['csv_tenders',9900],['csv_directory',14900],['csv_awards',4900],['csv_bundle',24900],['learning',19900],['engineering_pro',59900],['engineering_team',199900],['featured_listing',29900],['component_sponsor',19900]]){
  let ok=false;for(let i=paid.indexOf(k+':');i>=0;i=paid.indexOf(k+':',i+1)){if(paid.slice(i,i+400).includes('amountCents: '+c))ok=true;} assert(ok,k+' price');
}
assert(pricing.includes('id="hybrid-model"'));
for(const s of ['Tenders CSV — $99','Directory $149','Awards $49','Bundle $249','Learning — $199','Engineering Pro — $599','Team — $1,999','Verified — $499','Featured — $299/yr plus tax','Component Sponsor — $199/mo plus tax','never paywalled','not a blanket guarantee','no auto-renewal','payment never buys ranking']) assert(pricing.includes(s),s);
assert(!/14-day (money-back )?guarantee/i.test(pricing.replace(/not a blanket (money-back )?guarantee/gi,'').replace(/no blanket 14-day guarantee/gi,'')),'no blanket guarantee');
assert(data.includes('id="focused-data-packs"')&&data.includes('interest only, not on sale')&&data.includes('no price and no checkout'));
assert(!/focused[^<]*\$\d/i.test(data.split('focused-data-packs')[1].split('</section>')[0]),'no invented pack price');
assert(data.includes('id="regional-datasets"')&&data.includes('Directory checkout closed')&&data.includes('Tender checkout closed')&&data.includes('buy.stripe.com')===false);
console.log('saas-monetization PASS');
