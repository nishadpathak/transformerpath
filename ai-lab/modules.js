'use strict';
/* TP AI Lab modules — rule-based, client-side only. No generative model is called.
   Guardrails (system rules, enforced in code + tests/ai-lab-modules.test.js):
   1. Never invent specs or scope: unstated MVA/kV/units/deadline stay "not stated";
      transformer scope is CONFIRMED / INFERRED / UNKNOWN, never guessed.
   2. Preserve dates & provenance: every answer cites its guide/standard or record
      type; static snapshots are never presented as real-time feeds.
   3. Non-certification: summaries, listings and standards references do not certify
      equipment, replace routine/type testing, or constitute engineering sign-off.
   4. Counts come from site-stats (1,139 manufacturers, 267 tenders, 74 awards,
      151 grids at 2026-12-15 build) — never hardcode a larger supplied figure.
   5. Payment never buys ranking or evidence; shortlist order is routing, not ranking. */
const GUARDRAILS = Object.freeze({
  neverInventSpecs: true,
  scopeGrades: ['CONFIRMED', 'INFERRED', 'UNKNOWN'],
  notStated: 'not stated',
  nonCertification: 'AI Lab summaries, directory listings and standards references do not certify equipment, replace routine/type testing, or constitute formal engineering sign-off.',
  provenance: 'Source and date travel with every sourced record; snapshots are not real-time feeds.',
  paymentNeverRanking: 'Payment buys visibility or verification labour, never ranking or evidence.',
  counts: { manufacturers: 1098, tenders: 267, awards: 74, awardsConfirmed: 11, awardsInferred: 39, awardsUnknown: 24, grids: 151, statsUpdated: '2026-12-20' },
});

const uniq = a => [...new Set(a)];
function ratings(text) {
  const mva = uniq([...text.matchAll(/(\d+(?:[.,]\d+)?)\s*MVA\b/gi)].map(m => m[1].replace(',', '.') + ' MVA'));
  const kva = uniq([...text.matchAll(/(\d+(?:[.,]\d+)?)\s*kVA\b/gi)].map(m => m[1].replace(',', '.') + ' kVA'));
  const ratio = uniq([...text.matchAll(/(\d+(?:\.\d+)?)\s*\/\s*(\d+(?:\.\d+)?)(?:\s*\/\s*(\d+(?:\.\d+)?))?\s*kV\b/gi)]
    .map(m => [m[1], m[2], m[3]].filter(Boolean).join('/') + ' kV'));
  const stripped = text.replace(/(\d+(?:\.\d+)?)\s*\/\s*(\d+(?:\.\d+)?)(?:\s*\/\s*(\d+(?:\.\d+)?))?\s*kV\b/gi, ' ');
  const kv = uniq([...stripped.matchAll(/(\d+(?:\.\d+)?)\s*kV\b/gi)].map(m => m[1] + ' kV'));
  return { mva, kva, kv, ratio };
}
const TYPES = [
  ['generator step-up (GSU)', /\b(GSU|generator step[- ]up)\b/i, '/manufacturers/capability/generator-step-up/'],
  ['distribution transformer', /distribution transformers?/i, '/manufacturers/capability/distribution-transformers/'],
  ['dry-type / cast-resin', /\b(dry[- ]type|cast[- ]resin)\b/i, '/manufacturers/capability/dry-type-transformers/'],
  ['765 kV-class', /\b765\s*kV\b/i, '/manufacturers/capability/765-kv/'],
  ['OLTC / tap-changer', /\b(OLTC|on[- ]load tap[- ]changer|tap[- ]changer)\b/i, '/manufacturers/capability/oltc-tap-changers/'],
  ['bushings', /\bbushings?\b/i, '/manufacturers/capability/bushings/'],
  ['autotransformer', /autotransformers?/i, '/manufacturers/capability/power-transformers/'],
  ['power transformer', /power transformers?/i, '/manufacturers/capability/power-transformers/'],
  ['substation', /\bsubstations?\b/i, '/tenders/category/substation-tenders/'],
];
function deadline(text) {
  const m = text.match(/(?:deadline|closing|bids?\s+(?:due|close)|submit(?:ted)?\s+by|due)\D{0,40}?(\d{4}-\d{2}-\d{2}|\d{1,2}\s+(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+\d{4}|(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+\d{1,2},?\s+\d{4})/i);
  return m ? m[1] : null;
}
function fieldAfter(text,labels){for(const l of labels){const m=text.match(new RegExp(l+'\\s*[:\\-]\\s*([^.;\\n]+)','i'));if(m)return m[1].trim();}return null;}
function quantity(text){const m=text.match(/\b(one|two|three|four|five|six|seven|eight|nine|ten|\d+)\s+(?:x\s+)?(?:\d[\d.,]*\s*(?:MVA|kVA)\s*,?\s*)?(?:[\d./]+\s*kV\s+)?(?:generator step[- ]up\s+|power\s+|distribution\s+|dry[- ]type\s+)?transformers?\b/i)||text.match(/quantity\s*[:\-]\s*(\d+)/i);return m?m[1]:null;}
function money(text){const m=text.match(/(?:estimated value|contract value|award(?:ed)? (?:at|for)|value)\D{0,30}?((?:USD|EUR|GBP|Rs\.?|\$|€|£)\s?[\d.,]+\s?(?:million|billion|crore|m|bn)?)/i);return m?m[1].trim():null;}
function sourceDate(text){const m=text.match(/(?:source date|published|publication date|as of)\D{0,20}?(\d{4}-\d{2}-\d{2}|\d{1,2}\s+(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+\d{4}|(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+\d{1,2},?\s+\d{4})/i);return m?m[1]:null;}
/* Module 1 — Tender scope & eligibility classifier (procurement copilot).
   Extracts only what the pasted notice states. */
function classifyTender(raw, now) {
  const text = String(raw || '').trim();
  if (!text) return { ok: false, error: 'Paste a tender or award notice first.' };
  const r = ratings(text);
  const types = TYPES.filter(([, re]) => re.test(text)).map(([name, , href]) => ({ name, href }));
  const dl = deadline(text);
  const mentionsTransformer = /transformers?\b/i.test(text);
  const supply = /(supply|procure|purchase|manufacture|delivery|installation|tender|bid|contract|award)/i.test(text);
  const substation = /\bsubstations?\b/i.test(text);
  const explicitSupply = /(supply|procure|purchase|manufacture|delivery|installation)[^.]{0,80}transformers?\b|transformers?\b[^.]{0,40}(supply|procurement|tender|bid|contract|award)/i.test(text);
  let scope, scopeWhy;
  if (mentionsTransformer && explicitSupply) { scope = 'CONFIRMED'; scopeWhy = 'Notice states transformer supply/procurement in its own words.'; }
  else if (substation && (r.kv.length || r.ratio.length || r.mva.length)) { scope = 'INFERRED'; scopeWhy = 'Transformer supply scope is inferred from substation context, not confirmed — no stated transformer count or MVA rating confirms supply.'; }
  else { scope = 'UNKNOWN'; scopeWhy = 'Notice does not state confirmed transformer supply; do not assume units, MVA or kV.'; }
  const links = [
    { label: 'Open transformer tenders', href: '/tenders/category/open-transformer-tenders/' },
    ...(scope === 'CONFIRMED' ? [{ label: 'Confirmed-scope tenders', href: '/tenders/category/confirmed-transformer-scope/' }] : []),
    ...types.slice(0, 3).map(t => ({ label: t.name + ' capability hub', href: t.href })),
    { label: 'Tenders CSV — $99 (bulk filtering/export)', href: '/data.html#csv_tenders' },
  ];
  const eligibility = [
    scope === 'CONFIRMED' ? 'Transformer scope stated — check rating/type against your plant evidence.' : 'Scope is ' + scope + ' — confirm transformer supply with the issuing authority before bidding.',
    dl ? 'Deadline stated in notice: ' + dl + ' — verify on the official notice; this extraction is not the official record.' : 'Deadline not stated in pasted text — find it on the official notice.',
    (r.mva.length || r.kva.length) ? 'Rating stated: ' + [...r.mva, ...r.kva].join(', ') + '.' : 'Rating (MVA/kVA) not stated — never guess it.',
    'Eligibility (AVL, country, experience) is not determined here — the buyer\u2019s documents decide.',
  ];
  const fields = { quantity: quantity(text) || GUARDRAILS.notStated,
    buyer: fieldAfter(text,['buyer','procuring entity','utility']) || GUARDRAILS.notStated,
    manufacturer: fieldAfter(text,['manufacturer','awarded to','supplier']) || GUARDRAILS.notStated,
    value: money(text) || GUARDRAILS.notStated,
    delivery: fieldAfter(text,['delivery window','delivery','completion']) || GUARDRAILS.notStated,
    sourceDate: sourceDate(text) || GUARDRAILS.notStated };
  eligibility.push('Quantity: ' + fields.quantity + ' · Buyer: ' + fields.buyer + ' · Manufacturer: ' + fields.manufacturer + ' · Value: ' + fields.value + ' · Delivery: ' + fields.delivery + ' · Source date: ' + fields.sourceDate + '. Fields shown as not stated are undisclosed in the pasted notice — never guessed.');
  return { ok: true, scope, scopeWhy, ratings: r, types: types.map(t => t.name), deadline: dl || GUARDRAILS.notStated, fields,
    eligibility, links, guardrail: GUARDRAILS.nonCertification };
}

/* Module 2 — Inquiry & spec drafter, grounded in TP IEC/IEEE guides. */
function draftInquiry(f) {
  f = f || {};
  const v = k => (f[k] === undefined || f[k] === null || String(f[k]).trim() === '') ? null : String(f[k]).trim();
  const rows = [
    ['Rating', v('mva') ? v('mva') + ' MVA' : null],
    ['Voltage ratio', (v('hv') || v('lv')) ? (v('hv') || '?') + ' / ' + (v('lv') || '?') + ' kV' : null],
    ['Cooling code', v('cooling')], ['Vector group', v('vector')],
    ['Impedance (uk)', v('impedance') ? v('impedance') + ' %' : null],
    ['Tap changer', v('tap')], ['Tests required', v('tests')],
    ['Country', v('country')],
    ['Delivery location / date', v('delivery')],
  ];
  const missing = rows.filter(([, x]) => !x).map(([k]) => k);
  const lines = ['Transformer inquiry checklist (drafting aid — not a certified design)',
    ...rows.map(([k, x]) => '- ' + k + ': ' + (x || 'TO CONFIRM / TBD — not stated')),
    '- Standards to name in the inquiry: IEC 60076 series / IEEE C57.12.00 as applicable; routine tests per IEC 60076-1 / IEEE C57.12.90.',
    '- Ask each bidder: plant of manufacture, plant-level MVA/kV evidence with dates, type-test reports, lead time with slot confirmation.',
    '- ' + GUARDRAILS.nonCertification];
  return { text: lines.join('\n'), missing,
    links: [{ label: 'Write the inquiry guide', href: '/guides/transformer-inquiry/' },
      { label: 'Read the nameplate', href: '/guides/reading-a-transformer-nameplate/' },
      { label: 'Factory acceptance tests (IEC 60076-1)', href: '/guides/factory-acceptance-tests/' },
      { label: 'Post on the RFQ Board (free)', href: '/rfq.html' },
      { label: 'Learning — $199 / Engineering Pro — $599', href: '/pricing.html' }] };
}

/* Module 3 — Diagnostic & nameplate Q&A, source-cited, curated answers only. */
const QA = [
  [/copper|aluminium|aluminum|\bLME\b|commodity|metal price/i, 'Historical reference only — not a live feed: copper \u2248$14,170/t is the LME 3-month official settlement on 20 Aug 2026; aluminium \u2248$3,182/t is the LME reference as of 20 Aug 2026. Separately, Daily Intel keeps the LME cash settlement of $14,545/t on 14 Aug 2026. Those are different LME series on different dates, not two readings of one price — do not blend them.', 'TransformerPath materials reference, prices as of 20 Aug 2026', '/materials.html'],
  [/nameplate/i, 'Read rating, voltage ratio, vector group, uk%, cooling and temperature-rise class together — one line alone does not prove capability or condition.', 'IEC 60076-1 nameplate requirements', '/guides/reading-a-transformer-nameplate/'],
  [/cooling|onan|onaf|temperature rise/i, 'Cooling codes (ONAN/ONAF/OFAF…) state how heat is removed at each rating stage; the same unit can carry different MVA per stage. Compare temperature-rise class, not just the code letters.', 'IEC 60076-2 temperature rise', '/guides/cooling-and-temperature-rise/'],
  [/vector|parallel/i, 'Paralleling needs matching vector group, ratio, uk% and phase sequence; a vector-group mismatch circulates current even at no load.', 'IEC 60076-1 vector groups', '/guides/vector-group-and-paralleling/'],
  [/fat|factory acceptance|routine test|type test/i, 'Routine tests are done on every unit; type tests on a representative unit. A FAT record shows what was measured that day — it is not product certification for other units.', 'IEC 60076-1 / IEEE C57.12.90', '/guides/factory-acceptance-tests/'],
  [/site test|energiz|commission/i, 'Before energization: insulation, ratio/vector, winding resistance, oil and protection checks against the FAT baseline; deviations need explanation, not assumption.', 'IEC 60076-1 site tests', '/guides/site-tests-before-energization/'],
  [/dga|dissolved gas|gas.*oil/i, 'One DGA sample is a snapshot: trend, load/temperature history and lab method decide meaning. Ratios screen for fault type; they do not diagnose alone.', 'IEC 60599 DGA interpretation', '/guides/dissolved-gas-analysis/'],
  [/insulating liquid|oil (test|quality|acceptance)/i, 'Acceptance limits depend on voltage class and whether oil is new or in service; compare against the stated standard table, not a generic threshold.', 'IEC 60422 / IEC 60296', '/guides/insulating-liquid-acceptance/'],
  [/loading|overload|above nameplate/i, 'Loading above nameplate trades insulation life for capacity; hot-spot temperature and ageing, not MVA alone, set the limit.', 'IEC 60076-7 / IEEE C57.91', '/guides/loading-above-nameplate/'],
  [/frequency.response|\bFRA\b|sfra/i, 'FRA traces are fingerprints: compare with the baseline fingerprint of the same unit; a trace without a reference proves little.', 'IEC 60076-18 FRA', '/guides/frequency-response-analysis/'],
  [/\b(OLTC|on[- ]load tap|tap[- ]changers?|DETC|off[- ]circuit tap)\b/i, 'An on-load tap-changer (OLTC) changes the ratio while the transformer carries load; an off-circuit (DETC) changer may only be moved with the unit de-energized. Maintenance follows the maker\u2019s operation-count and time intervals, so keep an operation log and compare contact wear against the maker\u2019s limits.', 'IEC 60214-1 tap-changers', '/components/oltc/'],
  [/\bbushings?\b/i, 'Bushing capacitance and dissipation (power) factor measured at commissioning are the baseline. A trend away from that baseline or the nameplate values is what flags insulation trouble; one reading alone does not. Correct for temperature as the maker or standard directs.', 'IEC 60137 / IEEE C57.19.01 bushings', '/components/bushings/'],
  [/partial discharge|\bPD\b/i, 'Partial discharge is measured during the induced-voltage test against the limit set in the contract or test standard. Report the apparent charge in pC together with the test voltage and the background level; a pC figure without them cannot be compared.', 'IEC 60270 measurement / IEC 60076-3 dielectric tests', '/guides/factory-acceptance-tests/'],
  [{ test: (t) => /short[- ]?circuit|through[- ]fault/i.test(t) && (/withstand|through[- ]fault/i.test(t) || !/impedance|\bu[kz]\s*%/i.test(t)) }, 'Short-circuit withstand is shown either by a test on the unit or a similar reference unit, or by calculation and design review against the standard. Ask each bidder which route they offer and for the reference unit\u2019s report.', 'IEC 60076-5 short-circuit withstand', '/guides/transformer-inquiry/'],
  [/impedance|\bu[kz]\s*%|short[- ]?circuit\W+voltage/i, 'Short-circuit impedance (uk, in %) is a design value stated at rated current and reference temperature, then measured in the routine tests within the tolerance the standard allows. It sets the fault current and the voltage drop under load, and units run in parallel need closely matched values.', 'IEC 60076-1 short-circuit impedance', '/guides/vector-group-and-paralleling/'],
  [/\bsound\b|\bnoise\b|\bdB\(?A?\)?\b/i, 'Sound level is a contract value measured in the factory under stated conditions (no-load, and load current if specified). Site levels also depend on enclosures and reflecting walls, so name the measuring method in the inquiry.', 'IEC 60076-10 sound levels', '/guides/transformer-inquiry/'],
  [/\blosses\b|no[- ]load loss|load loss|efficiency|ecodesign|capitali[sz]ed/i, 'Compare bids on capitalised losses, not purchase price alone: no-load loss runs whenever the unit is energized, while load loss rises with the square of the load. In the EU, Ecodesign Regulation 548/2014 (as amended) sets maximum loss or minimum efficiency levels for many units, so check which tier applies.', 'IEC 60076-20 energy efficiency / EU Regulation 548/2014', '/tools/bid-evaluator/'],
];
function answerQuestion(q) {
  const text = String(q || '').trim();
  if (!text) return { ok: false, error: 'Ask a nameplate, cooling, vector-group, FAT, DGA, oil, FRA, loading, tap-changer, bushing, partial discharge, short-circuit, sound or losses question.' };
  const hit = QA.find(([re]) => re.test(text));
  if (!hit) return { ok: true, found: false,
    answer: 'No sourced AI Lab answer for that yet — we do not invent one. Search the guides or ask hello@transformerpath.com.',
    links: [{ label: 'IEC/IEEE guides', href: '/guides/' }, { label: 'Site search', href: '/search.html?q=' + encodeURIComponent(text) }] };
  return { ok: true, found: true, answer: hit[1], citation: hit[2],
    links: [{ label: 'Guide: ' + hit[2], href: hit[3] }, { label: 'Learning — $199', href: '/pricing.html' }],
    guardrail: GUARDRAILS.nonCertification };
}

/* Module 4 — Supplier shortlist & RFQ matcher (routing, not ranking). */
function matchSuppliers(f) {
  f = f || {};
  const kv = parseFloat(f.kv), type = String(f.type || ''), country = String(f.country || '').trim();
  const links = [];
  if (kv >= 700) links.push({ label: '765 kV-class manufacturers (plant evidence — check dates)', href: '/manufacturers/capability/765-kv/' });
  const byType = { power: 'power-transformers', distribution: 'distribution-transformers', 'dry-type': 'dry-type-transformers',
    gsu: 'generator-step-up', oltc: 'oltc-tap-changers', bushings: 'bushings' };
  if (byType[type]) links.push({ label: type + ' capability hub', href: '/manufacturers/capability/' + byType[type] + '/' });
  if (!links.length) links.push({ label: 'Power transformer manufacturers', href: '/manufacturers/capability/power-transformers/' });
  if (country) links.push({ label: 'Manufacturers in ' + country, href: '/manufacturers.html?country=' + encodeURIComponent(country) },
    { label: country + ' market hub (if tracked)', href: '/markets/' + country.toLowerCase().replace(/[^a-z0-9]+/g, '-') + '/' });
  links.push({ label: 'Search the directory', href: '/search.html?q=' + encodeURIComponent([f.mva ? f.mva + ' MVA' : '', f.kv ? f.kv + ' kV' : '', type, country].filter(Boolean).join(' ')) },
    { label: 'Post the requirement on the RFQ Board (free)', href: '/rfq.html' },
    { label: 'Verified Profiles / Sponsorship for suppliers', href: '/verified.html' });
  return { links, note: 'Directory listing or profile verification is not product certification, endorsement or a commercial guarantee; confirm technical fit directly with suppliers. Routing only — order is not a ranking. A listing is not proof of plant capability: check plant-level MVA/kV evidence, source and date; distinguish factory evidence from group-wide maximums and from utility approval. ' + GUARDRAILS.paymentNeverRanking };
}

const api = { GUARDRAILS, classifyTender, draftInquiry, answerQuestion, matchSuppliers };
if (typeof module !== 'undefined' && module.exports) module.exports = api;
if (typeof window !== 'undefined') window.TPAILab = api;
