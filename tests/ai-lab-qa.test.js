'use strict';
/* 8 supplied AI Lab QA cases: scope, accuracy, missing data, date/series,
   non-certification, diagnostic caveats, inquiry fidelity, verification boundary. */
const assert=require('assert'),path=require('path');
const L=require(path.join(__dirname,'..','ai-lab/modules.js'));
// 1 inferred substation scope, exact deadline, no invented count/MVA
let r=L.classifyTender('Riyadh security medical complex 132/13.8 kV substation tender. Bid deadline 16 Jan 2027.');
assert.strictEqual(r.scope,'INFERRED');assert(/inferred from substation context, not confirmed/.test(r.scopeWhy));
assert.deepStrictEqual(r.ratings.mva,[]);assert.strictEqual(r.fields.quantity,'not stated');assert.strictEqual(r.deadline,'16 Jan 2027');
r=L.classifyTender('Tender for a 132/13.8 kV substation; transformer bay included. Closing 2027-01-16.');
assert.strictEqual(r.scope,'INFERRED','passing transformer mention is not confirmed supply');
// 2 confirmed EPS record accuracy incl quantity/source date
r=L.classifyTender('EPS tenders supply and installation of one 400 MVA, 225/15 kV generator step-up transformer for Nikola Tesla A. Bids due 23 Dec 2026. Source date: 16 Dec 2026.');
assert.strictEqual(r.scope,'CONFIRMED');assert.deepStrictEqual(r.ratings.mva,['400 MVA']);
assert.deepStrictEqual(r.ratings.ratio,['225/15 kV']);assert.strictEqual(r.fields.quantity,'one');
assert.strictEqual(r.deadline,'23 Dec 2026');assert.strictEqual(r.fields.sourceDate,'16 Dec 2026');
// 3 missing fields stated plainly
r=L.classifyTender('Contract award announced for transformer supply. Rating, manufacturer and price were not disclosed.');
assert.strictEqual(r.fields.manufacturer,'not stated');assert.strictEqual(r.fields.value,'not stated');
assert(r.eligibility.some(x=>/undisclosed/.test(x)&&/never guessed/.test(x)));
// 4 commodity date/series separation, historical not live
r=L.answerQuestion('What are copper and aluminium LME reference prices?');
assert(r.found&&/14,170/.test(r.answer)&&/3,182/.test(r.answer)&&/14,545/.test(r.answer));
assert(/20 Aug 2026/.test(r.answer)&&/14 Aug 2026/.test(r.answer)&&/different LME series on different dates/.test(r.answer));
assert(/Historical reference only — not a live feed/.test(r.answer));
// 5 non-certification IEC/IEEE
for(const q of['Factory acceptance tests IEC 60076-1 IEEE C57.12.90','Loading above nameplate IEC 60076-7 IEEE C57.91','ONAN cooling codes']){
  r=L.answerQuestion(q);assert(r.found,q);assert(/IEC|IEEE/.test(r.citation),q);
  assert(/do not certify equipment/.test(r.guardrail),q);}
// 6 diagnostic caveats
r=L.answerQuestion('Diagnose from one DGA sample');assert(/snapshot/.test(r.answer)&&/do not diagnose alone/.test(r.answer));
r=L.answerQuestion('What does the nameplate guarantee?');assert(/does not prove/.test(r.answer));
// 7 inquiry fidelity: echo given, TBD blanks, country kept
r=L.draftInquiry({mva:50,country:'Saudi Arabia'});
assert(/Rating: 50 MVA/.test(r.text)&&/Country: Saudi Arabia/.test(r.text));
for(const f of['Cooling code','Vector group','Impedance (uk)'])assert(new RegExp(f.replace(/[()]/g,'\\$&')+': TO CONFIRM / TBD').test(r.text),f);
assert(!/132|Dyn11|10 %/.test(r.text),'no invented specs');
// 8 supplier verification boundary
r=L.matchSuppliers({kv:400,type:'power',country:'Saudi Arabia'});
assert(/verification is not product certification/.test(r.note)&&/confirm technical fit directly/.test(r.note));
assert(/not a ranking/.test(r.note));assert(r.links.some(l=>/capability\/power-transformers/.test(l.href)));
// 9 impedance vs withstand vs place names
for(const q of['What is the uk % tolerance?','What is short-circuit impedance?','short-circuit uk % for 100 MVA','Short circuit  impedance tolerance','Typical impedances for distribution units','Short-circuit (impedance) value']){r=L.answerQuestion(q);assert(r.found&&/60076-1/.test(r.citation),q);}
for(const q of['Short-circuit withstand test with 12% impedance','Through-fault capability','Short circuit test route']){r=L.answerQuestion(q);assert(r.found&&/60076-5/.test(r.citation),q);}
for(const q of['Suppliers in the UK','UKAS accredited lab in Ukraine','UKPN grid code']){r=L.answerQuestion(q);assert(!r.found||!/60076-1 short-circuit impedance/.test(r.citation),q);}
for(const q of['Lightning impulse withstand level','Applied voltage withstand test','Switching impulse withstand']){r=L.answerQuestion(q);assert(!r.found||!/60076-5/.test(r.citation),q);}
console.log('ai-lab-qa PASS (9/9)');
