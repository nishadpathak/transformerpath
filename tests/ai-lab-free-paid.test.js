'use strict';
const assert=require('assert'),fs=require('fs'),path=require('path');
const root=path.join(__dirname,'..');const read=r=>fs.readFileSync(path.join(root,r),'utf8');
const lab=read('ai-lab/index.html'),modules=read('ai-lab/modules.js');
const {PAYMENT_LINKS}=require(path.join(root,'lib/paid-listings.js'));
// Free vs paid section present, scope/safety explicitly never paywalled
assert(lab.includes('Free vs paid'),'free vs paid section');
for(const t of['Scope &amp; safety never paywalled','Never paywalled','CONFIRMED, INFERRED or UNKNOWN',
  'source dates, non-certification and safety caveats','no account and no query cap',
  'gate convenience, scale and deep tooling','not the truth about a record',
  'free RFQ Board','free 10-row sample','no per-day query cap to upgrade past',
  'Payment never buys ranking, evidence, a scope upgrade, or certification'])
  assert(lab.includes(t),'free-tier promise: '+t);
// No gating mechanism in the modules themselves: scope/guardrail output is
// unconditional — no cap, counter, entitlement or paywall branch may appear.
assert(!/paywall|queryCap|usageLimit|entitlement|localStorage|sessionStorage/i.test(modules),
  'modules.js must not gate scope/safety output');
const L=require(path.join(root,'ai-lab/modules.js'));
for(let i=0;i<30;i++){ // repeated use never degrades scope truth
  const r=L.classifyTender('Tender for construction of a 132/33 kV substation including civil works.');
  assert.strictEqual(r.scope,'INFERRED');assert(r.guardrail,'guardrail on every response');
}
// Prices displayed match the real payment-link config, never invented
const price=(key,label)=>{const cents=PAYMENT_LINKS[key].amountCents;
  assert(lab.includes(label+' — $'+(cents/100)),label+' price matches config $'+(cents/100));};
price('csv_tenders','Tenders CSV');
price('learning','Learning');
price('engineering_pro','Engineering Pro');
assert(lab.includes('Directory $'+(PAYMENT_LINKS.csv_directory.amountCents/100)));
assert(lab.includes('Awards $'+(PAYMENT_LINKS.csv_awards.amountCents/100)));
assert(lab.includes('Bundle $'+(PAYMENT_LINKS.csv_bundle.amountCents/100)));
assert(lab.includes('Verified Profiles — $'+(PAYMENT_LINKS.verified_manufacturer.amountCents/100)));
assert(lab.includes('Featured — $'+(PAYMENT_LINKS.featured_listing.amountCents/100)+'/yr plus tax'));
assert(lab.includes('Component Sponsor — $'+(PAYMENT_LINKS.component_sponsor.amountCents/100)+'/mo plus tax'));
// Cadence honesty: one-time/single vs subscription never blurred
for(const t of['One-time checkout','Single payment · 12 months · no auto-renewal',
  'Featured and Component Sponsor are subscriptions','(subscriptions)','not a live feed or subscription'])
  assert(lab.includes(t),'cadence clarity: '+t);
// Pro inclusions are only what pricing.html actually delivers today
for(const t of['BOM &amp; active-material costing','rating-plate and factory-test-report drafting',
  'does not raise AI Lab limits','saved designs, project workspace and side-by-side comparison are not included yet'])
  assert(lab.includes(t),'honest Pro scope: '+t);
assert(!/higher (AI Lab )?usage limits|multi-step specification/i.test(lab),'no fake Pro AI Lab limits');
// Refund copy is conditional, mirroring terms.html — never a blanket guarantee
assert(lab.includes('Refunds are conditional, not a blanket guarantee'));
assert(lab.includes('request a refund within 14 days of purchase if the learning material was not substantially accessed'));
assert(lab.includes('delivered digital files and books may be non-refundable'));
assert(lab.includes('href="/terms.html"'),'refund copy links Terms');
assert(!/14-day (money-back )?guarantee|full refund|no-questions-asked/i.test(lab),'no blanket refund claim');
assert(read('terms.html').includes('not substantially accessed'),'terms still carry the condition');
// Offer links carry analytics ids from the controlled taxonomy
for(const id of['tenders_csv_99','data_csvs','learning_199','engineering_pro_599','verified_profile','sponsorship'])
  assert(lab.includes('data-offer-id="'+id+'"'),'offer annotation '+id);
// Counts real, link targets exist
assert(!lab.includes('272'),'no stale 272 count');
assert(/all <span data-stat="tenders">\d+<\/span> rows/.test(lab),'tenders CSV row count data-stat bound');
for(const href of['/data.html','/pricing.html','/verified.html','/rfq.html','/explorer.html','/terms.html'])
  assert(fs.existsSync(path.join(root,href.replace(/^\//,''))),'link target exists '+href);
console.log('ai-lab-free-paid PASS');
