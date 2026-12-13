'use strict';
/* lib/best-directories.js — close the gaps vs the best directories,
 * most important first:
 *  1. Spec density (TransformerVendors): sourced MVA/kV/plant/status,
 *     source+date on every figure, operating vs planned separated.
 *  2. Parametric search (GlobalSpec/Thomasnet): spec facets + ranges,
 *     datasheet links only where sourced.
 *  3. Verified artefact (Alibaba Verified): evidence checklist/report,
 *     issued only when evidenced — never a certification.
 *  4. Structured company data (Kompass/ENF): schema.org profile built
 *     only from fields actually on file.
 *  5. Transaction signals (Alibaba/IndiaMART): response/ratings ONLY
 *     after real-event thresholds; otherwise null, never faked.
 *  6. Factory vs trader (Made-in-China): evidence-based label with
 *     basis + what evidence would change it.
 *  7. AVL framing (Inspection-for-Industry): "approved elsewhere" with
 *     own-prequalification disclaimer; listing ≠ capability ≠ approval.
 * Vendor-neutral: payment/commercial_status is NEVER an input to any
 * score, ordering, label or signal here. Unknowns stay unknown. */
const { canonicalCapability, entityType, depthScore } = require('./directory-depth');

const TIER1 = ['United States', 'Germany', 'United Kingdom', 'Saudi Arabia', 'UAE',
  'Canada', 'France', 'Netherlands', 'Japan', 'South Korea', 'Australia', 'Italy'];

/* ---------- 1. Spec density ---------- */
function specDensityReport(specsData, asOf) {
  const rows = (specsData && specsData.companies) || [];
  const hasMva = c => !!(c.mva && c.mva.max != null && c.mva.source_url);
  const hasKv = c => !!(c.max_voltage_kv && c.max_voltage_kv.value != null && c.max_voltage_kv.source_url);
  const byCountry = {};
  let operating = 0, planned = 0, plantUnknown = 0;
  for (const c of rows) {
    const k = c.country || 'unknown';
    const b = byCountry[k] = byCountry[k] || { tracked: 0, both: 0, either: 0, neither: 0 };
    b.tracked++; if (hasMva(c) && hasKv(c)) b.both++;
    if (hasMva(c) || hasKv(c)) b.either++; else b.neither++;
    for (const p of c.plants || []) {
      if (p.status === 'operating') operating++;
      else if (p.status === 'planned') planned++;
      else plantUnknown++;
    }
  }
  /* Enrichment queue: Tier-1 first, one-field-missing before both-missing
   * (cheapest honest win), alphabetical inside each band. */
  const queue = rows.filter(c => !(hasMva(c) && hasKv(c))).map(c => ({
    slug: c.slug, name: c.name, country: c.country || null,
    missing: [!hasMva(c) && 'mva', !hasKv(c) && 'kv'].filter(Boolean),
    tier1: TIER1.includes(c.country),
    status: 'unknown_until_sourced',
    next_step: 'Read the manufacturer product page/catalogue; record value, quote, source_url, verified date, scope (plant vs group/product line), MVA basis and plant status — or leave unknown.'
  })).sort((a, b) => (b.tier1 - a.tier1) || (a.missing.length - b.missing.length) ||
    String(a.name).localeCompare(String(b.name)));
  return {
    as_of: asOf || null, tracked: rows.length,
    with_both_maxima: rows.filter(c => hasMva(c) && hasKv(c)).length,
    with_mva: rows.filter(hasMva).length, with_kv: rows.filter(hasKv).length,
    with_neither: rows.filter(c => !hasMva(c) && !hasKv(c)).length,
    plants: { operating, planned, status_unknown: plantUnknown,
      note: 'Operating/planned only where an official source states it; unknown is never upgraded.' },
    by_country: byCountry, enrichment_queue: queue,
    note: 'Separate sourced maxima are not same-plant combination evidence.'
  };
}

/* Validate an enrichment record before it may enter manufacturer-specs:
 * every figure needs value + quote + source_url + verified date + scope. */
function validateSpecRecord(rec) {
  const issues = [];
  const check = (field, valKey) => {
    const f = rec && rec[field]; if (!f) return;
    if (f[valKey] == null) issues.push(field + ': value missing');
    if (!f.source_url) issues.push(field + ': source_url missing');
    if (!f.quote) issues.push(field + ': quote missing');
    if (!f.verified) issues.push(field + ': verified date missing');
    if (!f.scope) issues.push(field + ': scope (plant vs group/product line) missing');
  };
  check('mva', 'max'); check('max_voltage_kv', 'value');
  if (rec && rec.mva && !rec.mva.basis) issues.push('mva: basis (unit_rating/bank/unknown) missing');
  for (const p of (rec && rec.plants) || []) {
    if (p.status && !['operating', 'planned', 'unknown'].includes(p.status))
      issues.push('plant ' + (p.label || '?') + ': status must be operating/planned/unknown');
    if ((p.status === 'operating' || p.status === 'planned') && !p.source_url)
      issues.push('plant ' + (p.label || '?') + ': status claimed without source_url');
  }
  for (const d of (rec && rec.datasheets) || [])
    if (!d.url || !/^https?:\/\//.test(d.url)) issues.push('datasheet: official URL missing');
  return { ok: issues.length === 0, issues };
}

/* ---------- 2. Parametric search ---------- */
const PARAMETRIC_FACETS = ['country', 'capability', 'entity_type', 'role'];
function parametricIndex(companies, specBySlug) {
  return (companies || []).map(c => {
    const s = (specBySlug && specBySlug[c.slug]) || null;
    return {
      slug: c.slug, name: c.name,
      country: (c.headquarters && c.headquarters.country) || null,
      city: (c.headquarters && c.headquarters.city && c.headquarters.city !== '—') ? c.headquarters.city : null,
      roles: c.roles || [],
      capabilities: [...new Set((c.capabilities || []).map(canonicalCapability).filter(Boolean))],
      entity_type: entityType(c).type,
      mva_max: s && s.mva ? s.mva.max : null,
      kv_max: s && s.max_voltage_kv ? s.max_voltage_kv.value : null,
      spec_citations: s ? {
        mva: s.mva ? { source_url: s.mva.source_url || null, verified: s.mva.verified || null } : null,
        kv: s.max_voltage_kv ? { source_url: s.max_voltage_kv.source_url || null, verified: s.max_voltage_kv.verified || null } : null
      } : null,
      /* Datasheet links only where an official URL is on file. */
      datasheets: ((s && s.datasheets) || []).filter(d => d && d.url)
        .map(d => ({ title: d.title || 'Datasheet', url: d.url })),
      website: c.website || null
    };
  }).sort((a, b) => String(a.name).localeCompare(String(b.name))); // payment never orders
}
function facetCounts(index) {
  const out = {};
  for (const f of PARAMETRIC_FACETS) {
    const m = new Map();
    for (const r of index) {
      const vals = f === 'capability' ? r.capabilities : f === 'role' ? r.roles : [r[f]];
      for (const v of vals) if (v) m.set(v, (m.get(v) || 0) + 1);
    }
    out[f] = [...m.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .map(([value, count]) => ({ value, count }));
  }
  out.spec_coverage = {
    with_mva: index.filter(r => r.mva_max != null).length,
    with_kv: index.filter(r => r.kv_max != null).length,
    with_datasheet: index.filter(r => r.datasheets.length).length,
    total: index.length,
    note: 'Spec facets cover sourced records only; absence means not sourced yet, not incapable.'
  };
  return out;
}
/* Ranges use sourced maxima only. Companies without sourced specs are
 * counted as unknown for spec filters — never matched, never failed. */
function parametricSearch(index, f) {
  f = f || {};
  const matched = []; let unknownSpec = 0;
  for (const r of index || []) {
    if (f.country && r.country !== f.country) continue;
    if (f.capability && !r.capabilities.includes(f.capability)) continue;
    if (f.entity_type && r.entity_type !== f.entity_type) continue;
    if (f.role && !r.roles.includes(f.role)) continue;
    if (f.has_datasheet && !r.datasheets.length) continue;
    if (f.min_mva != null || f.min_kv != null || f.max_mva != null || f.max_kv != null) {
      if (r.mva_max == null && r.kv_max == null) { unknownSpec++; continue; }
      if (f.min_mva != null && !(r.mva_max >= f.min_mva)) continue;
      if (f.max_mva != null && !(r.mva_max <= f.max_mva)) continue;
      if (f.min_kv != null && !(r.kv_max >= f.min_kv)) continue;
      if (f.max_kv != null && !(r.kv_max <= f.max_kv)) continue;
    }
    matched.push(r.slug);
  }
  return { matched: matched.sort(), unknown_spec_count: unknownSpec,
    note: 'Alphabetical; payment never orders. Spec ranges use sourced maxima only.' };
}

/* ---------- 3. Verified artefact ---------- */
const VERIFIED_CHECKLIST = [
  ['legal_identity', 'Legal identity confirmed from official registry/site'],
  ['official_website', 'Official website confirmed and linked'],
  ['facility_evidence', 'Facility/plant evidence on file (source + date)'],
  ['capability_source', 'Capability claims sourced to manufacturer page/catalogue'],
  ['sourced_specs', 'Sourced MVA/kV maxima with quote, source and date'],
  ['contact_route', 'Working public contact route confirmed'],
  ['claim_ownership', 'Profile claimed by the company (ownership checked)']
];
function verifiedArtefact(company, spec, evidence) {
  evidence = evidence || {};
  const auto = {
    official_website: !!company.website,
    facility_evidence: (company.facility_ids || []).length > 0,
    capability_source: !!(company.sources && company.sources.capability_source),
    sourced_specs: !!spec
  };
  const items = VERIFIED_CHECKLIST.map(([key, label]) => ({
    key, label,
    status: (evidence[key] || auto[key]) ? 'evidenced' : 'missing',
    source_url: (evidence[key] && evidence[key].source_url) || null,
    checked: (evidence[key] && evidence[key].checked) || null
  }));
  const missing = items.filter(i => i.status === 'missing').map(i => i.key);
  return {
    slug: company.slug, checklist: items, missing,
    artefact_issuable: missing.length === 0,
    artefact: missing.length === 0 ? {
      title: 'TransformerPath Verified — evidence report',
      scope: 'Identity, facility and capability evidence checked against public sources on the dates shown.',
      not_certification: 'This is an evidence report, not certification, type-test approval or utility prequalification.'
    } : null,
    note: 'No artefact until every item is evidenced; payment buys verification labour, never the outcome.'
  };
}

/* ---------- 4. Structured company data ---------- */
function structuredProfile(company, spec) {
  const hq = company.headquarters || {};
  const org = { '@context': 'https://schema.org', '@type': 'Organization',
    name: company.name, url: company.website || undefined,
    address: (hq.city && hq.city !== '—') || hq.country ? {
      '@type': 'PostalAddress',
      addressLocality: hq.city && hq.city !== '—' ? hq.city : undefined,
      addressCountry: hq.country && hq.country !== '—' ? hq.country : undefined
    } : undefined };
  Object.keys(org).forEach(k => org[k] === undefined && delete org[k]);
  if (org.address) Object.keys(org.address).forEach(k => org.address[k] === undefined && delete org.address[k]);
  const fields = ['name', 'country', 'city', 'website', 'roles', 'capabilities',
    'capability_source', 'facilities', 'sourced_specs'];
  const d = depthScore(company, spec ? { [company.slug]: spec } : {});
  return { slug: company.slug, json_ld: org,
    structured_fields_present: fields.filter(f => !d.missing.includes(f)),
    structured_fields_missing: d.missing,
    note: 'Only fields on file are emitted; no invented founding dates, headcounts or ratings.' };
}

/* ---------- 5. Transaction signals (earned only) ---------- */
const SIGNAL_THRESHOLDS = { min_rfqs_for_response: 5, min_reviews_for_rating: 3 };
function transactionSignals(events) {
  const rfqs = (events && events.rfqs) || [];
  const reviews = (events && events.reviews) || [];
  const responded = rfqs.filter(r => r.responded_at && r.sent_at);
  const hours = responded.map(r => (Date.parse(r.responded_at) - Date.parse(r.sent_at)) / 36e5)
    .filter(h => Number.isFinite(h) && h >= 0).sort((a, b) => a - b);
  const rated = reviews.filter(r => Number.isFinite(r.rating) && r.rating >= 1 && r.rating <= 5);
  return {
    response: rfqs.length >= SIGNAL_THRESHOLDS.min_rfqs_for_response ? {
      rfqs_received: rfqs.length, responded: responded.length,
      response_rate: +(responded.length / rfqs.length).toFixed(2),
      median_response_hours: hours.length ? +hours[Math.floor(hours.length / 2)].toFixed(1) : null
    } : null,
    response_unavailable_reason: rfqs.length >= SIGNAL_THRESHOLDS.min_rfqs_for_response ? null
      : 'Fewer than ' + SIGNAL_THRESHOLDS.min_rfqs_for_response + ' real RFQs on record — no signal shown rather than a fake one.',
    rating: rated.length >= SIGNAL_THRESHOLDS.min_reviews_for_rating ? {
      reviews: rated.length,
      average: +(rated.reduce((a, r) => a + r.rating, 0) / rated.length).toFixed(1)
    } : null,
    rating_unavailable_reason: rated.length >= SIGNAL_THRESHOLDS.min_reviews_for_rating ? null
      : 'Fewer than ' + SIGNAL_THRESHOLDS.min_reviews_for_rating + ' verified reviews — no rating shown.',
    note: 'Signals are earned from real transactions only; they cannot be bought.'
  };
}

/* ---------- 6. Factory vs trader ---------- */
function factoryVsTrader(company) {
  const base = entityType(company);
  const evidence = [];
  if ((company.facility_ids || []).length) evidence.push(company.facility_ids.length + ' facility record(s) on file');
  if ((company.roles || []).some(r => /Manufacturer/.test(r))) evidence.push('manufacturer role');
  if (/\b(trading|trader|distributor|reseller|importer|exporter)\b/i.test((company.capabilities || []).join(' ')))
    evidence.push('capability text states trading/distribution');
  if (company.sources && company.sources.capability_source) evidence.push('capability source on file');
  return { slug: company.slug, type: base.type, basis: base.basis, evidence,
    confidence: base.type === 'manufacturer_with_facility_evidence' || base.type === 'trader_or_distributor'
      ? 'evidenced' : 'insufficient_evidence',
    what_would_change_it: base.type === 'manufacturer_facility_unknown'
      ? 'A sourced facility/plant record (official page, source + date) would evidence factory status; its absence is not proof of trading.'
      : 'New sourced evidence contradicting the basis above.',
    note: 'Label follows evidence only; payment never changes it.' };
}

/* ---------- 7. AVL approved-elsewhere framing ---------- */
const AVL_DISCLAIMER = 'Approved elsewhere: these companies appear on a utility or buyer approved-vendor list on file with TransformerPath. ' +
  'A directory listing is not plant capability evidence, and neither is utility approval for your project. ' +
  'TransformerPath does not certify or prequalify suppliers — run your own prequalification against the utility\'s current list before ordering.';
function avlFraming(record, asOf) {
  const stale = record && record.last_verified && asOf &&
    (Date.parse(asOf) - Date.parse(record.last_verified)) > 365 * 864e5;
  return {
    slug: record && record.slug,
    label: 'Approved elsewhere (source on file)',
    distinction: {
      directory_listing: 'Company is listed in the TransformerPath directory.',
      capability_evidence: 'Sourced plant/spec evidence on the profile, where present.',
      utility_approval: 'Approval by a specific utility for a specific scope — only the utility can grant it.'
    },
    source: (record && record.source) || null,
    last_verified: (record && record.last_verified) || null,
    freshness: !record || !record.last_verified ? 'unverified_date_unknown' : stale ? 'stale_over_12_months_reverify' : 'current',
    disclaimer: AVL_DISCLAIMER
  };
}

module.exports = { TIER1, specDensityReport, validateSpecRecord, PARAMETRIC_FACETS,
  parametricIndex, facetCounts, parametricSearch, VERIFIED_CHECKLIST, verifiedArtefact,
  structuredProfile, SIGNAL_THRESHOLDS, transactionSignals, factoryVsTrader,
  AVL_DISCLAIMER, avlFraming };
