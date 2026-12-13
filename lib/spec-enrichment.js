'use strict';
/* lib/spec-enrichment.js — Tier-1 sourced-spec enrichment gate + queue.
 *
 * Country is the HQ/group country recorded in data/manufacturer-specs.json
 * (USA and United States are one country). A manufacturer counts toward the
 * country x spec gate only with BOTH a sourced MVA maximum and a sourced kV
 * maximum (source_url + verified date + quote). The gate is SPEC_PAGE_MIN;
 * it is never lowered to manufacture a landing page. Separate maxima are
 * group/product-line figures unless scope says a named plant — they are
 * never evidence one plant makes that MVA at that kV. Unknown stays unknown.
 * Ordering is alphabetical; payment is never an input.
 */
const SPEC_PAGE_MIN = 5;
const TIER1 = {
  usa: { label: 'United States', specCountries: ['USA', 'United States'] },
  germany: { label: 'Germany', specCountries: ['Germany'] },
  'united-kingdom': { label: 'United Kingdom', specCountries: ['United Kingdom'] },
  'saudi-arabia': { label: 'Saudi Arabia', specCountries: ['Saudi Arabia'] },
  uae: { label: 'UAE', specCountries: ['UAE', 'United Arab Emirates'] },
  canada: { label: 'Canada', specCountries: ['Canada'] },
  france: { label: 'France', specCountries: ['France'] },
  netherlands: { label: 'Netherlands', specCountries: ['Netherlands'] },
  japan: { label: 'Japan', specCountries: ['Japan'] },
  'south-korea': { label: 'South Korea', specCountries: ['South Korea'] },
  australia: { label: 'Australia', specCountries: ['Australia'] },
  italy: { label: 'Italy', specCountries: ['Italy'] },
};
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const SCOPES = ['group_product_line', 'company_product_line', 'subsidiary_product_line', 'named_plant'];
const BASES = ['unit_rating', 'product_line_range', 'bank_capacity', 'annual'];

function sourced(f, valueKey) {
  return !!(f && f.source_url && /^https?:\/\//i.test(f.source_url) &&
    DATE.test(f.verified || '') && String(f.quote || '').trim() && f[valueKey] != null && f[valueKey] > 0);
}
function hasBoth(c) { return sourced(c && c.mva, 'max') && sourced(c && c.max_voltage_kv, 'value'); }

function coverage(specs, extraSpecs) {
  const bySlug = {};
  (specs || []).forEach(c => { bySlug[c.slug] = { slug: c.slug, name: c.name, country: c.country, both: hasBoth(c), mva: sourced(c.mva, 'max'), kv: sourced(c.max_voltage_kv, 'value') }; });
  (extraSpecs || []).forEach(c => {
    const r = bySlug[c.slug] || (bySlug[c.slug] = { slug: c.slug, name: c.name, country: c.country, both: false, mva: false, kv: false });
    if (c.max_mva && c.max_mva.source_url && DATE.test(c.max_mva.checked_at || '')) r.mva = true;
    if (c.max_kv && c.max_kv.source_url && DATE.test(c.max_kv.checked_at || '')) r.kv = true;
    r.both = r.mva && r.kv;
  });
  return Object.keys(TIER1).map(slug => {
    const t = TIER1[slug];
    const rows = Object.values(bySlug).filter(r => t.specCountries.includes(r.country))
      .sort((a, b) => a.name.localeCompare(b.name));
    const both = rows.filter(r => r.both);
    return { slug, label: t.label, tracked: rows.length, withBoth: both.length,
      withEither: rows.filter(r => r.mva || r.kv).length,
      qualifies: both.length >= SPEC_PAGE_MIN, gate: SPEC_PAGE_MIN,
      bothSlugs: both.map(r => r.slug), rows };
  });
}

/* Enrichment queue: Tier-1 records still missing a sourced maximum.
 * No value is proposed here — the next step is reading the manufacturer's
 * own product page/catalogue and quoting it, or leaving the field unknown. */
function queue(specs, extraSpecs) {
  const out = [];
  coverage(specs, extraSpecs).forEach(cov => {
    cov.rows.filter(r => !r.both).forEach(r => out.push({
      slug: r.slug, name: r.name, country: cov.label,
      missing: [!r.mva && 'mva', !r.kv && 'kv'].filter(Boolean),
      status: 'unknown_until_sourced',
      next_step: 'Read the manufacturer product page or catalogue; record value, quote, source_url, verified date, scope (plant vs group/product line) and MVA basis, or leave unknown.',
    }));
  });
  return out.sort((a, b) => (a.country + a.name).localeCompare(b.country + b.name));
}

/* Validator for enriched records. Records verified on/after `since` must
 * carry explicit scope (and MVA basis) and a quote containing the value,
 * so plant vs group and unit vs bank/annual can never blur. */
function validateEnrichment(doc, since) {
  const errors = [];
  const companies = (doc && doc.companies) || [];
  if (doc && doc.count != null && doc.count !== companies.length) errors.push('count ' + doc.count + ' != companies ' + companies.length);
  companies.forEach(c => {
    [['mva', c.mva, 'max'], ['kv', c.max_voltage_kv, 'value']].forEach(([kind, f, key]) => {
      if (!f) return;
      if ('paid' in f || 'featured' in f || 'verified_listing' in f) errors.push(c.slug + ' ' + kind + ' payment field must not drive evidence');
      if (since && f.verified >= since) {
        if (!SCOPES.includes(f.scope)) errors.push(c.slug + ' ' + kind + ' scope missing/not explicit: ' + f.scope);
        if (kind === 'mva' && !BASES.includes(f.basis)) errors.push(c.slug + ' mva basis missing/not explicit: ' + f.basis);
        const shown = String(f[key]).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
        if (!String(f.quote || '').includes(String(f[key])) && !String(f.quote || '').includes(shown)) {
          errors.push(c.slug + ' ' + kind + ' quote does not contain value ' + f[key]);
        }
      }
    });
  });
  return errors;
}

module.exports = { SPEC_PAGE_MIN, TIER1, SCOPES, BASES, hasBoth, coverage, queue, validateEnrichment };
