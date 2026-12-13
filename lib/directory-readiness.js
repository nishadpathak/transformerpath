'use strict';
/* Directory readiness: measurable, payment-blind. Unknowns score 0 for
 * that field — never estimated. Weights sum to 100:
 * identity 30, evidence 35, surface 25, integrity 10.
 * "90% ready" = weighted score >=90 AND no integrity gate failures.
 * Data completeness alone (avg depth) is reported separately; readiness
 * must not be inflated by re-labelling thin records. */
function pct(n, d) { return d ? Math.round(1000 * n / d) / 10 : 0; }
function has(v) { return !!(v && String(v).trim() && String(v).trim() !== '—'); }

function organizationSchema(o) {
  const org = { '@context': 'https://schema.org', '@type': 'Organization',
    name: o.name, url: o.url };
  if (has(o.website)) org.sameAs = [o.website];
  const addr = {};
  if (has(o.city)) addr.addressLocality = o.city;
  if (has(o.country) && o.country !== 'GCC') addr.addressCountry = o.country;
  if (Object.keys(addr).length) org.address = Object.assign({ '@type': 'PostalAddress' }, addr);
  if (has(o.description)) org.description = String(o.description).slice(0, 300);
  const crumb = { '@context': 'https://schema.org', '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: o.section, item: o.sectionUrl },
      { '@type': 'ListItem', position: 2, name: o.name, item: o.url }] };
  return '<script type="application/ld+json">' +
    JSON.stringify([org, crumb]).replace(/</g, '\\u003c') + '</script>';
}

function readiness(input) {
  const c = input.companies || [], specs = input.specs || [],
    labs = input.labs || [], mach = input.machinery || [], pages = input.pages || {};
  const n = c.length;
  const cov = f => pct(c.filter(f).length, n);
  const identity = {
    country: cov(x => has(x.headquarters && x.headquarters.country)),
    city_hq: cov(x => has(x.headquarters && x.headquarters.city)),
    city_on_file: cov(x => has(x.headquarters && x.headquarters.city) || (x.facility_ids || []).some(id => has((input.facilityCity || {})[id]))),
    website: cov(x => has(x.website)),
    capabilities: cov(x => (x.capabilities || []).length > 0),
    roles: cov(x => (x.roles || []).length > 0) };
  const both = specs.filter(s => (s.mva || {}).max && (s.max_voltage_kv || {}).value).length;
  const evidence = {
    capability_source: cov(x => has(x.sources && x.sources.capability_source)),
    facilities: cov(x => (x.facility_ids || []).length > 0),
    top150_both_specs: pct(both, specs.length),
    labs_technical: pct(labs.filter(l => l.technical_evidence || l.max_voltage_kv ||
      Object.values(l.capabilities || {}).some(v => v !== null && v !== undefined)).length, labs.length),
    machinery_specs: pct(mach.filter(m => m.specs && Object.keys(m.specs).length).length, mach.length) };
  const surface = {};
  for (const [k, v] of Object.entries(pages))
    surface[k] = { pages: v.pages, schema: pct(v.schema, v.pages),
      claim_cta: pct(v.claim, v.pages), canonical: pct(v.canonical, v.pages),
      noindex_thin: v.noindex };
  const surfAvg = Object.values(surface).length
    ? Object.values(surface).reduce((a, v) => a + (v.schema + v.claim_cta + v.canonical) / 3, 0) /
      Object.values(surface).length : 0;
  const integrity = input.integrity || {};
  const gates = [];
  if (integrity.implausible_mva > 0) gates.push('implausible MVA displayed: ' + integrity.implausible_mva);
  if (integrity.exact_duplicate_groups > 0) gates.push('exact duplicate groups: ' + integrity.exact_duplicate_groups);
  const score = Math.round(10 * (
    0.30 * (identity.country + identity.city_on_file + identity.website + identity.capabilities + identity.roles) / 5 +
    0.35 * (evidence.capability_source * 0.2 + evidence.facilities * 0.2 +
      evidence.top150_both_specs * 0.3 + evidence.labs_technical * 0.15 +
      evidence.machinery_specs * 0.15) +
    0.25 * surfAvg +
    0.10 * (gates.length ? 50 : 100))) / 10;
  return { generated_at: input.generated_at || null, companies: n,
    identity, evidence, surface, integrity, gates,
    weighted_readiness_pct: score,
    ready_90: score >= 90 && gates.length === 0,
    note: 'Payment never an input. Unknown fields score zero; readiness is not quality or ranking.' };
}
module.exports = { readiness, organizationSchema, pct, has };
