'use strict';
const assert=require('assert'),fs=require('fs'),path=require('path');
const root=path.join(__dirname,'..');const read=r=>fs.readFileSync(path.join(root,r),'utf8');
const L=require(path.join(root,'ai-lab/modules.js'));
const lab=read('ai-lab/index.html');
// Guardrails embedded + counts real (267, never supplied stale 272)
assert.strictEqual(L.GUARDRAILS.counts.tenders,267);
assert.strictEqual(L.GUARDRAILS.counts.manufacturers,1098);
assert.strictEqual(L.GUARDRAILS.counts.awards,74);
assert.strictEqual(L.GUARDRAILS.counts.grids,151);
assert(!lab.includes('272'),'no stale 272 count');
assert(/data-stat="manufacturers">\d+<\/span> manufacturers, <span data-stat="tenders">\d+<\/span> tenders \/ <span data-stat="awards">\d+<\/span> awards, <span data-stat="countries">\d+<\/span> national grids/.test(lab),'census counts data-stat bound');
for(const t of['CONFIRMED / INFERRED / UNKNOWN','never invent specs','not stated','do not certify equipment, replace routine/type testing','Payment never buys ranking','2026-12-15'])
  assert(lab.includes(t),'guardrail/count in UI: '+t);
// Disclaimer copy: header banner (compact + 2-sentence) and per-card footers, with action links
for(const t of[
'AI Lab: Built on TransformerPath sourced records and established IEC/IEEE engineering practice—for research and drafting only, not product certification or official sign-off.',
'TransformerPath AI Lab summarizes sourced industry records (with source dates and scope grades such as confirmed vs. inferred) and established engineering practice. Outputs are informational and drafting aids only—not a product certification, regulatory/test approval, or commercial brokerage advice.',
'Sourced data reflects recorded dates and scope grades (confirmed, inferred, or unknown)—verify full tender terms and deadlines on the primary notice.',
'Drafting checklist based on established engineering practice—confirm ratings, standard editions, and final specs with qualified engineers before procurement.',
'Reference guidance on established practice and standards designations—not a product certification, compliance ruling, or standalone diagnostic conclusion.',
'Directory records and capability context are informational—directory listing or verification is not product certification; confirm technical fit directly with suppliers.',
'data-disclaimer="tender"','data-disclaimer="inquiry"','data-disclaimer="diagnostics"','data-disclaimer="supplier"',
'href="/methodology.html">Methodology</a>','href="/about.html">About &amp; editorial</a>','href="/rfq.html">RFQ Board</a>','href="/pricing.html">Pricing Plans</a>'])
  assert(lab.includes(t),'disclaimer copy/link: '+t.slice(0,60));
assert.strictEqual((lab.match(/class="lab-card-footer"/g)||[]).length,5,'one footer per module card (incl. AI+3D workflow)');
for(const f of['methodology.html','about.html','rfq.html','pricing.html'])
  assert(fs.existsSync(path.join(root,f)),'disclaimer link target exists '+f);
// 4 interactive modules + AI+3D workflow module + 12 starter prompt chips (3 per interactive module)
for(const id of['tender-classifier','inquiry-drafter','diagnostic-qa','shortlist-matcher','ai-3d-engineering','data-chips="tender"','data-chips="inquiry"','data-chips="qa"','data-chips="match"'])
  assert(lab.includes(id),id);
const chips=[...lab.matchAll(/^\w+:\[\[/gm)];assert.strictEqual(chips.length,4,'4 chip groups');
assert.strictEqual((lab.match(/\['[A-Z0-9]/g)||[]).length>=12,true,'12 starter prompts');
// Module 1: confirmed / inferred / unknown, never invent
let r=L.classifyTender('EPS tenders supply and installation of one 400 MVA, 225/15 kV generator step-up transformer. Bids due 23 Dec 2026.');
assert.strictEqual(r.scope,'CONFIRMED');assert.deepStrictEqual(r.ratings.mva,['400 MVA']);
assert.deepStrictEqual(r.ratings.ratio,['225/15 kV']);assert.strictEqual(r.deadline,'23 Dec 2026');
assert(r.types.some(t=>/GSU/.test(t)));
r=L.classifyTender('Tender for construction of a 132/33 kV substation including civil works. Closing date 2027-01-15.');
assert.strictEqual(r.scope,'INFERRED');assert.deepStrictEqual(r.ratings.mva,[],'no invented MVA');
r=L.classifyTender('Contract award announced for transformer supply. Value and rating were not disclosed.');
assert.strictEqual(r.scope,'CONFIRMED');assert.strictEqual(r.deadline,'not stated');
assert(r.eligibility.some(x=>/never guess/.test(x)));
r=L.classifyTender('General grid modernisation programme announced.');
assert.strictEqual(r.scope,'UNKNOWN');
assert.strictEqual(L.classifyTender('').ok,false);
// Module 2: missing flagged, no invented fields
r=L.draftInquiry({mva:50,hv:132,lv:33,cooling:'ONAF',vector:'Dyn11'});
assert(r.text.includes('50 MVA')&&r.text.includes('TO CONFIRM'));assert(r.missing.includes('Impedance (uk)'));
assert(/not a certified design/.test(r.text));
// Module 3: cited answer + honest no-answer
r=L.answerQuestion('What does one DGA sample prove?');
assert(r.found&&/IEC 60599/.test(r.citation)&&r.links[0].href.includes('dissolved-gas'));
r=L.answerQuestion('Who will win the football match?');
assert.strictEqual(r.found,false);assert(/do not invent/.test(r.answer));
// Module 4: routing not ranking, real hubs
r=L.matchSuppliers({kv:765,type:'power',country:'Saudi Arabia'});
assert(r.links.some(l=>l.href==='/manufacturers/capability/765-kv/'));
assert(/not a ranking/.test(r.note)&&/group-wide maximums/.test(r.note));
for(const l of[...L.classifyTender('supply of 10 MVA power transformer').links,...L.draftInquiry({}).links,...r.links]){
  const rel=l.href.split('#')[0].split('?')[0].replace(/^\//,'');if(!rel)continue;
  const file=rel.endsWith('/')?rel+'index.html':rel;
  assert(fs.existsSync(path.join(root,file)),'link target exists '+l.href);
}
assert(!/powered by (GPT|ChatGPT|Claude)|AI-certified|guaranteed/i.test(lab+read('ai-lab/modules.js')),'no fake AI claims');
// Launch checklist gaps fixed: mode pills, cited-sources/next-actions, noscript, analytics, meta budget
for(const t of['aria-label="AI Lab modes"','Tender &amp; Market Intel','Inquiry &amp; Spec Builder','IEC / IEEE &amp; Diagnostics Q&amp;A','Supplier &amp; RFQ Matcher',
'aria-label="Cited sources and next actions"','Cited sources &amp; next actions','<noscript>','src="/analytics.js"','src="/consent.js"',
'rel="canonical" href="https://transformerpath.com/ai-lab/"','application/ld+json'])
  assert(lab.includes(t),'launch checklist: '+t);
const desc=(lab.match(/name="description" content="([^"]*)"/)||[])[1].replace(/&amp;/g,'&');
assert(desc.length>=140&&desc.length<=155,'meta description 140-155 chars, got '+desc.length);
const title=(lab.match(/<title>(.*?)<\/title>/)||[])[1].replace(/&amp;/g,'&');
assert(title.length<=62,'title <=62 chars, got '+title.length);
assert.strictEqual((lab.match(/<h1/g)||[]).length,1,'single h1');
assert((lab.match(/aria-live="polite"/g)||[]).length>=5,'aria-live outputs');
// Example award response card: scope counts verified against the register, not supplied copy
const awards=JSON.parse(read('data/awards.json')), stats=JSON.parse(read('data/site-stats.json'));
const tally={CONFIRMED:0,INFERRED:0,UNKNOWN:0};
for(const a of awards.awards) tally[a.transformer_scope]++;
assert.strictEqual(awards.awards.length,74,'74 awards in register');
assert.deepStrictEqual(tally,{CONFIRMED:11,INFERRED:39,UNKNOWN:24},'award scope tally from records');
assert.strictEqual(stats.awards,74);assert.strictEqual(stats.awardsConfirmed,11);
assert.strictEqual(stats.awardsInferred,39);assert.strictEqual(stats.awardsUnknown,24);
assert.ok(awards.updated>='2026-12-15','register date not older than verified 15 Dec');
assert.ok(stats.updated>='2026-12-15','stats date not older than verified 15 Dec');
assert.strictEqual(L.GUARDRAILS.counts.awardsConfirmed,11);
assert.strictEqual(L.GUARDRAILS.counts.awardsInferred,39);
assert.strictEqual(L.GUARDRAILS.counts.awardsUnknown,24);
for(const t of['id="award-scope-example"','Example response card — contract award scope review','Illustrative example',
'74 awards tracked — 11 confirmed, 39 inferred, 24 unknown','as of <strong>15 Dec 2026</strong>',
'not real award records','Transformer count, MVA rating, voltage ratio and OEM','not stated in the award notice',
'<strong>Inferred</strong> — inferred from substation/grid interconnection context; transformer supply is not explicitly confirmed',
'<strong>Unknown</strong> — insufficient transformer specification in the source record to confirm or infer',
'only 11 have confirmed transformer scope while 39 are inferred and 24 are unknown',
'overstates immediate OEM demand','Not product certification or commercial brokerage advice',
'href="/tenders.html">Tenders &amp; awards</a>','href="/markets.html">Markets</a>',
'href="/data.html#csv_tenders">Tenders CSV — $99</a>','one-time checkout; refunds are conditional, not a blanket guarantee',
'a refund may be requested within 14 days subject to the <a href="/terms.html">Terms</a>',
'href="/rfq.html">RFQ Board</a>'])
  assert(lab.includes(t),'award example card: '+t.slice(0,70));
assert(!/74 awards[^<]*as of[^<]*16 Dec 2026/.test(lab)&&!lab.includes('as of <strong>16 Dec 2026</strong>'),'no wrong supplied awards as-of date');
assert(!/14-day refund policy/.test(lab),'no blanket 14-day refund claim');
for(const f of['tenders.html','markets.html','data.html','rfq.html','terms.html'])
  assert(fs.existsSync(path.join(root,f)),'award card link target exists '+f);
console.log('ai-lab-modules PASS');
