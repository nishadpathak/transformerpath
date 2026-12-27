#!/usr/bin/env node
/* build-profile-enrichment.js — Workstream B, Task 9 (2026-12-25).
 *
 * (a) Profile completeness score for every manufacturer profile, computed
 *     ONLY from fields actually present in TP's own datasets:
 *       data/directory-index.json          (the profile record itself)
 *       data/europe-documented-deliveries.json (documented deliveries)
 *       data/awards.json                   (contract-award register)
 *       data/intel.json                    (Intel mentions by name in title/snippet)
 *       data/facilities.json               (facility records by company_id)
 *       data/company-developments.json     (sourced company developments)
 *
 *     Weights (documented deliveries weighted highest, per brief):
 *       documented delivery        30  (30 for the first, cap 30)
 *       awards-register match      20  (5 per matched award, cap 20)
 *       intel mentions             15  (3 per mention, cap 15)
 *       facility records           15  (5 per facility record, cap 15;
 *                                       +0 — records with a stated "produces"
 *                                       or source_url count the same; the
 *                                       sourced subset is reported separately)
 *       specs                      10  (voltage numeric 5 + MVA numeric 5)
 *       certifications             10  (2 per cert on the record, cap 10)
 *     Total = 100. This score is a completeness-of-evidence measure, NOT a
 *     quality ranking; payment never affects it.
 *
 * (b) Writes the full ranking to data/profile-completeness.json and
 *     data/profile-completeness.csv.
 *
 * (c) Enrichment wave 1: ranks profiles by (score gap × demand proxy) and
 *     writes sourced facts that exist in TP datasets but are NOT on the
 *     profile record (award entries, intel mentions, facility records,
 *     developments, documented deliveries) into data/profile-enrichment.json
 *     and injects an idempotent marker block into the top-50 profile pages.
 *     Demand proxy (stated, not hidden): country prominence = number of
 *     census manufacturers in the profile's HQ country, divided by the
 *     largest country count; category prominence = share of census
 *     manufacturers carrying at least one of the profile's transformer
 *     types. demand = country prominence × (0.5 + category prominence).
 *     Priority = (100 − score) × demand. Only profiles that actually have
 *     at least one enrichable internal fact are eligible.
 *
 * (d) The enrichable fraction of the top 300 (by priority) is computed from
 *     the same data and printed; see the run output.
 *
 * Run AFTER build-company-pages.js (profile HTML must exist for injection).
 * Run: node build-profile-enrichment.js [--no-inject]
 */
'use strict';
const fs = require('fs');
const path = require('path');

const esc = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim().replace(/\s+/g, ' ');
const read = (p) => JSON.parse(fs.readFileSync(p, 'utf8'));

const dir = read('data/directory-index.json');
const mfr = (dir.companies || []).filter((c) => c.kind === 'manufacturer');
const deliveries = read('data/europe-documented-deliveries.json').deliveries || [];
const awards = read('data/awards.json').awards || [];
const intelRaw = read('data/intel.json');
const intelItems = [];
Object.keys(intelRaw).forEach((k) => { if (intelRaw[k] && Array.isArray(intelRaw[k].items)) intelItems.push(...intelRaw[k].items); });
const facilities = read('data/facilities.json').facilities || [];
const developments = read('data/company-developments.json');

/* ── indexes ─────────────────────────────────────────────────────── */
const delivBySlug = {};
deliveries.forEach((d) => { (delivBySlug[d.slug] = delivBySlug[d.slug] || []).push(d); });
const facByCompany = {};
facilities.forEach((f) => { (facByCompany[f.company_id] = facByCompany[f.company_id] || []).push(f); });
const devBySlug = {};
(developments || []).forEach((d) => { devBySlug[d.slug] = d.developments || []; });

function awardsFor(c) {
  const n = norm(c.name);
  if (n.length < 5) return [];
  return awards.filter((a) => {
    const aw = norm(a.awardee);
    return aw.length >= 5 && (aw === n || aw.indexOf(n) >= 0 || n.indexOf(aw) >= 0);
  });
}
function intelFor(c) {
  const n = norm(c.name);
  if (n.length < 8) return [];
  return intelItems.filter((it) => norm((it.title || '') + ' ' + (it.snippet || '')).indexOf(n) >= 0);
}

/* ── demand proxy ────────────────────────────────────────────────── */
const countryCount = {};
mfr.forEach((c) => { countryCount[c.country] = (countryCount[c.country] || 0) + 1; });
const maxCountry = Math.max(...Object.values(countryCount));
const typeCount = {};
mfr.forEach((c) => Object.keys(c.transformer_types || {}).forEach((t) => {
  const v = c.transformer_types[t];
  if (v && (v.__present || Object.keys(v).some((x) => x !== '__present'))) typeCount[t] = (typeCount[t] || 0) + 1;
}));
function demand(c) {
  const cp = (countryCount[c.country] || 0) / maxCountry;
  const types = Object.keys(c.transformer_types || {}).filter((t) => { const v = c.transformer_types[t]; return v && (v.__present || Object.keys(v).length); });
  const cat = types.length ? Math.max(...types.map((t) => (typeCount[t] || 0) / mfr.length)) : 0;
  return cp * (0.5 + cat);
}

/* ── (a)+(b) score every profile ─────────────────────────────────── */
const scored = mfr.map((c) => {
  const deliv = delivBySlug[c.slug] || [];
  const aw = awardsFor(c);
  const intel = intelFor(c);
  const fac = facByCompany[c.id] || [];
  const dev = devBySlug[c.slug] || [];
  const parts = {
    deliveries: deliv.length ? 30 : 0,
    awards: Math.min(20, aw.length * 5),
    intel: Math.min(15, intel.length * 3),
    facilities: Math.min(15, fac.length * 5),
    specs: ((c.voltage || {}).num != null ? 5 : 0) + ((c.mva || {}).num != null ? 5 : 0),
    certifications: Math.min(10, (c.certs || []).length * 2),
  };
  const score = Object.values(parts).reduce((a, b) => a + b, 0);
  /* A facility record only counts as an enrichable fact when it carries
   * sourced content (produces / max kV / max MVA / test capabilities).
   * 1,238 of 1,256 facility records are census stubs with none of those
   * fields; counting them would make "enrichable" trivially ~99%. */
  const facSourced = fac.filter((f) => { const cap = f.capabilities || {}; return cap.produces || cap.max_voltage_kv || cap.max_mva || (cap.test_capabilities || []).length; });
  const enrichable = {
    deliveries: deliv, awards: aw, intel, facilities: facSourced, developments: dev,
    facility_stub_records: fac.length - facSourced.length,
    enrichable_count: deliv.length + aw.length + intel.length + facSourced.length + dev.length,
  };
  return { slug: c.slug, name: c.name, country: c.country, score, parts, demand: Number(demand(c).toFixed(4)), enrichable };
});
scored.sort((a, b) => b.score - a.score || a.name.localeCompare(b.name));

const dist = { '0-24': 0, '25-49': 0, '50-74': 0, '75-100': 0 };
scored.forEach((s) => { dist[s.score < 25 ? '0-24' : s.score < 50 ? '25-49' : s.score < 75 ? '50-74' : '75-100']++; });
const mean = scored.reduce((a, s) => a + s.score, 0) / scored.length;
const median = scored[Math.floor(scored.length / 2)].score;

fs.writeFileSync('data/profile-completeness.json', JSON.stringify({
  generated_from: ['data/directory-index.json', 'data/europe-documented-deliveries.json', 'data/awards.json', 'data/intel.json', 'data/facilities.json', 'data/company-developments.json'],
  weights: { documented_delivery: 30, awards_register_match: '5 each, cap 20', intel_mention: '3 each, cap 15', facility_record: '5 each, cap 15', specs: 'voltage 5 + MVA 5', certifications: '2 each, cap 10' },
  profiles: scored.length, mean: Number(mean.toFixed(1)), median, distribution: dist,
  ranking: scored.map((s) => ({ slug: s.slug, name: s.name, country: s.country, score: s.score, parts: s.parts })),
}, null, 2) + '\n');
fs.writeFileSync('data/profile-completeness.csv',
  'slug,name,country,score,deliveries,awards,intel,facilities,specs,certifications\n' +
  scored.map((s) => [s.slug, '"' + String(s.name).replace(/"/g, '""') + '"', '"' + String(s.country || '').replace(/"/g, '""') + '"', s.score, s.parts.deliveries, s.parts.awards, s.parts.intel, s.parts.facilities, s.parts.specs, s.parts.certifications].join(',')).join('\n') + '\n');

/* ── (c) enrichment wave 1: top 50 by (gap × demand) ─────────────── */
const eligible = scored.filter((s) => s.enrichable.enrichable_count > 0)
  .map((s) => ({ ...s, priority: Number(((100 - s.score) * s.demand).toFixed(2)) }))
  .sort((a, b) => b.priority - a.priority);
const top50 = eligible.slice(0, 50);

function factsFor(s) {
  const facts = [];
  s.enrichable.deliveries.forEach((d) => facts.push({ kind: 'documented-delivery', text: 'Documented delivery: ' + [d.units ? d.units + ' units' : '', d.mva ? d.mva + ' MVA' : '', d.kv ? d.kv + ' kV' : ''].filter(Boolean).join(', ') + ' to ' + d.customer + ' (' + d.site + ', ' + d.country + '), ' + d.date + '.', source_dataset: 'data/europe-documented-deliveries.json', source_url: d.source_url || '' }));
  s.enrichable.awards.forEach((a) => facts.push({ kind: 'award', text: 'Contract award register: ' + (a.title || a.project || a.award_id) + ' — awardee ' + a.awardee + ', buyer ' + (a.buyer || 'not stated') + ', ' + (a.country || '') + ', scope ' + (a.transformer_scope || 'UNKNOWN') + ', last verified ' + (a.last_verified || 'not stated') + '.', source_dataset: 'data/awards.json', source_url: (a.source_urls || [])[0] || '' }));
  s.enrichable.intel.slice(0, 5).forEach((it) => facts.push({ kind: 'intel', text: 'TransformerPath Intel: ' + it.title + (it.date_label ? ' (' + it.date_label + ')' : ''), source_dataset: 'data/intel.json', source_url: it.url || '' }));
  s.enrichable.facilities.slice(0, 5).forEach((f) => facts.push({ kind: 'facility', text: 'Facility record: ' + (f.facility_name || f.company_name) + ', ' + [f.city, f.country].filter(Boolean).join(', ') + (f.capabilities && f.capabilities.produces ? ' — produces ' + f.capabilities.produces : '') + (f.status ? ' (status ' + f.status + ')' : '') + '.', source_dataset: 'data/facilities.json', source_url: (f.source_url) || '' }));
  s.enrichable.developments.slice(0, 5).forEach((d) => facts.push({ kind: 'development', text: 'Sourced development: ' + d.title, source_dataset: 'data/company-developments.json', source_url: d.url || '' }));
  return facts;
}

const enrichment = {};
let injected = 0, factsTotal = 0;
/* Remove marker blocks from any profile no longer in the wave (idempotent
 * re-runs must not leave stale enrichment on pages that dropped out). */
if (!process.argv.includes('--no-inject')) {
  const keep = new Set(top50.map((s) => s.slug));
  fs.readdirSync('manufacturers', { withFileTypes: true }).filter((e) => e.isDirectory() && !keep.has(e.name)).forEach((e) => {
    const file = path.join('manufacturers', e.name, 'index.html');
    if (!fs.existsSync(file)) return;
    const html = fs.readFileSync(file, 'utf8');
    if (html.includes('<!--profile-enrichment-->')) fs.writeFileSync(file, html.replace(/<!--profile-enrichment-->[\s\S]*?<!--\/profile-enrichment-->/, ''));
  });
}
top50.forEach((s) => {
  const facts = factsFor(s);
  factsTotal += facts.length;
  enrichment[s.slug] = { name: s.name, score_before: s.score, demand: s.demand, priority: s.priority, facts };
  if (!process.argv.includes('--no-inject')) {
    const file = path.join('manufacturers', s.slug, 'index.html');
    if (fs.existsSync(file)) {
      let html = fs.readFileSync(file, 'utf8');
      const block = '<!--profile-enrichment--><section aria-label="Additional sourced records"><h2>Additional sourced records</h2><p style="color:var(--muted);font-size:.85rem">Facts already held in TransformerPath datasets, shown with their source dataset. Completeness score at enrichment: ' + s.score + '/100.</p><ul>' +
        facts.map((f) => '<li>' + esc(f.text) + ' <span style="color:var(--muted);font-size:.78rem">[' + esc(f.source_dataset) + (f.source_url ? '] <a href="' + esc(f.source_url) + '" target="_blank" rel="noopener" style="color:var(--accent)">source</a>' : ']') + '</span></li>').join('') + '</ul></section><!--/profile-enrichment-->';
      if (html.includes('<!--profile-enrichment-->')) html = html.replace(/<!--profile-enrichment-->[\s\S]*?<!--\/profile-enrichment-->/, block);
      else if (html.includes('</main>')) html = html.replace('</main>', block + '</main>');
      else return;
      fs.writeFileSync(file, html);
      injected++;
    }
  }
});
fs.writeFileSync('data/profile-enrichment.json', JSON.stringify({
  wave: 1, selection: 'top 50 by (100 - score) x demand, among profiles with >=1 enrichable internal fact',
  demand_proxy: 'country prominence (census manufacturers in HQ country / largest country count) x (0.5 + category prominence = largest transformer-type share among the profile\'s types)',
  profiles_enriched: Object.keys(enrichment).length, facts_written: factsTotal, profiles: enrichment,
}, null, 2) + '\n');

/* ── (d) enrichable fraction of the top 300 by priority ──────────── */
const byPriority = scored.map((s) => ({ ...s, priority: Number(((100 - s.score) * s.demand).toFixed(2)) })).sort((a, b) => b.priority - a.priority);
const top300 = byPriority.slice(0, 300);
const top300Enrichable = top300.filter((s) => s.enrichable.enrichable_count > 0).length;
const allEnrichable = scored.filter((s) => s.enrichable.enrichable_count > 0).length;

console.log('profiles scored:', scored.length, '| mean', mean.toFixed(1), '| median', median, '| distribution', JSON.stringify(dist));
console.log('enrichment wave 1: top50 selected,', injected, 'profile pages injected,', factsTotal, 'facts written');
console.log('enrichable: all profiles', allEnrichable + '/' + scored.length, '(' + (100 * allEnrichable / scored.length).toFixed(1) + '%)',
  '| top-300 by priority:', top300Enrichable + '/300 (' + (100 * top300Enrichable / 300).toFixed(1) + '%)');
console.log('top 5 by score:', scored.slice(0, 5).map((s) => s.name + ' ' + s.score).join(' · '));
console.log('top 5 enrichment priorities:', top50.slice(0, 5).map((s) => s.name + ' (score ' + s.score + ', demand ' + s.demand + ', priority ' + s.priority + ')').join(' · '));
