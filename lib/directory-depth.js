'use strict';
/* lib/directory-depth.js — directory depth: completeness, taxonomy,
 * factory-vs-trader evidence, parent graph, compare matrix, owner
 * dashboard, shareable spec×country filters, AVL index, duplicate review.
 * Vendor-neutral: payment/commercial_status is NEVER an input to any
 * score, ordering or classification here. Unknowns stay unknown. */

const CANONICAL = [
  [/power transformer/i, 'Power transformers'],
  [/distribution transformer/i, 'Distribution transformers'],
  [/dry.?type|cast.?resin/i, 'Dry-type / cast-resin transformers'],
  [/furnace|rectifier|converter|special transformer/i, 'Special transformers'],
  [/bushing/i, 'Bushings'],
  [/tap.?changer|oltc/i, 'Tap changers (OLTC)'],
  [/insulat/i, 'Insulation materials'],
  [/electrical steel|crgo|core/i, 'Cores / electrical steel'],
  [/copper|winding wire|conductor/i, 'Conductors / winding wire'],
  [/cable/i, 'Power cables'],
  [/oil (processing|filtration|treatment|recondition|dehydrat)|dga|diagnostic/i, 'Oil & diagnostics'],
  [/repair|rewind|refurbish|maintenance|service/i, 'Service & repair'],
  [/test|laborator/i, 'Testing'],
  [/tank|casing|fabrication/i, 'Tanks / fabrication'],
  [/gasket|sealant|fitting|valve|accessor/i, 'Accessories & fittings'],
  [/monitor|sensor/i, 'Monitoring'],
  [/machinery|winding machine/i, 'Manufacturing machinery'],
  [/rental/i, 'Rentals'],
  [/transport|logistics|heavy.?haul|rigging/i, 'Logistics & heavy transport'],
  [/training/i, 'Training'],
];
function canonicalCapability(raw) {
  const s = String(raw || '').trim();
  if (!s) return null;
  for (const [re, label] of CANONICAL) if (re.test(s)) return label;
  return 'Other (unclassified)';
}
function taxonomy(companies) {
  const raw = new Map(), canon = new Map();
  for (const c of companies || []) for (const cap of c.capabilities || []) {
    raw.set(cap, (raw.get(cap) || 0) + 1);
    const k = canonicalCapability(cap);
    if (k) canon.set(k, (canon.get(k) || 0) + 1);
  }
  const sort = m => [...m.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .map(([label, companies_count]) => ({ label, companies_count }));
  return { raw_vocabulary: raw.size, canonical: sort(canon),
    unclassified_raw: [...raw.keys()].filter(k => canonicalCapability(k) === 'Other (unclassified)').sort(),
    note: 'Original capability text preserved on profiles; canonical labels are for filtering only.' };
}

function depthScore(c, specBySlug) {
  const spec = specBySlug && specBySlug[c.slug];
  const fields = [
    ['name', 5, !!c.name], ['country', 10, !!(c.headquarters && c.headquarters.country && c.headquarters.country !== '—')],
    ['city', 10, !!(c.headquarters && c.headquarters.city && c.headquarters.city !== '—')],
    ['website', 10, !!c.website], ['roles', 5, (c.roles || []).length > 0],
    ['capabilities', 15, (c.capabilities || []).length > 0],
    ['capability_source', 15, !!(c.sources && c.sources.capability_source)],
    ['facilities', 15, (c.facility_ids || []).length > 0],
    ['sourced_specs', 15, !!spec],
  ];
  let score = 0; const missing = [];
  for (const [k, pts, ok] of fields) { if (ok) score += pts; else missing.push(k); }
  return { slug: c.slug, score, missing,
    band: score >= 80 ? 'deep' : score >= 50 ? 'partial' : 'thin',
    note: 'Completeness/evidence only — not quality, not ranking; payment never an input.' };
}

/* Factory vs trader: only evidence-based labels. A manufacturer role with
 * facility records = factory evidence on file. No facility record is NOT
 * proof of trading — labelled unknown, never "trader" without evidence. */
function entityType(c) {
  const roles = c.roles || [], caps = (c.capabilities || []).join(' ');
  const traderEvidence = /\b(trading|trader|distributor|reseller|importer|exporter)\b/i.test(caps);
  if (traderEvidence && !(c.facility_ids || []).length)
    return { type: 'trader_or_distributor', basis: 'capability text states trading/distribution; no facility record' };
  if (roles.some(r => /Manufacturer/.test(r)) && (c.facility_ids || []).length)
    return { type: 'manufacturer_with_facility_evidence', basis: 'manufacturer role + facility records on file' };
  if (roles.some(r => /Manufacturer/.test(r)))
    return { type: 'manufacturer_facility_unknown', basis: 'manufacturer role; no facility record on file — not evidence of trading' };
  if (roles.includes('Testing Laboratory')) return { type: 'testing_laboratory', basis: 'role' };
  if (roles.includes('Transformer Service Provider')) return { type: 'service_provider', basis: 'role' };
  if (roles.includes('Material Supplier')) return { type: 'material_supplier', basis: 'role' };
  if (roles.includes('Logistics & Heavy Transport')) return { type: 'logistics', basis: 'role' };
  return { type: 'unknown', basis: 'insufficient evidence' };
}

function parentGraph(parentsData, companies) {
  const slugs = new Set((companies || []).map(c => c.slug));
  const links = (parentsData && parentsData.links) || [];
  const children = {}, issues = [];
  for (const l of links) {
    if (!l.source_url) issues.push({ slug: l.child_slug, issue: 'parent link without source_url' });
    if (!slugs.has(l.child_slug)) issues.push({ slug: l.child_slug, issue: 'child not in canonical companies' });
    (children[l.parent_slug] = children[l.parent_slug] || []).push(l.child_slug);
  }
  // cycle check
  const parentOf = Object.fromEntries(links.map(l => [l.child_slug, l.parent_slug]));
  for (const start of Object.keys(parentOf)) {
    const seen = new Set(); let cur = start;
    while (parentOf[cur]) { if (seen.has(cur)) { issues.push({ slug: start, issue: 'parent cycle' }); break; } seen.add(cur); cur = parentOf[cur]; }
  }
  return { sourced_links: links.length, parents_with_children: Object.keys(children).length,
    children, issues, note: 'Only sourced parent links; shared domain alone is not parent evidence.' };
}

function compareMatrix(companies, specBySlug, buyerSpec) {
  return (companies || []).map(c => {
    const spec = (specBySlug && specBySlug[c.slug]) || null;
    return { slug: c.slug, name: c.name, country: c.headquarters && c.headquarters.country,
      entity_type: entityType(c).type, depth: depthScore(c, specBySlug),
      sourced_specs: spec ? { fields: Object.keys(spec).filter(k => spec[k] && spec[k].source_url) } : null,
      spec_evidence: spec ? 'sourced maxima on file (see profile for source+date; separate maxima ≠ same-plant combination)'
        : 'not sourced yet — unknown, not estimated',
      buyer_spec: buyerSpec || null };
  }).sort((a, b) => a.name.localeCompare(b.name)); // alphabetical; payment never orders
}

function ownerDashboard(company, specBySlug, analytics) {
  const d = depthScore(company, specBySlug);
  return { slug: company.slug, depth: d,
    tasks: d.missing.map(m => 'Add ' + m.replace(/_/g, ' ') + (m.includes('source') || m === 'sourced_specs' ? ' (with public source URL)' : '')),
    analytics: analytics || { profile_views: 0, search_appearances: 0, leads: 0,
      note: 'Zero reported as zero until real events are collected; no personal data.' },
    note: 'Dashboard improves evidence completeness; it cannot buy ranking or evidence grade.' };
}

const FILTER_KEYS = ['country', 'role', 'capability', 'min_mva', 'min_kv', 'entity_type'];
function encodeFilters(f) {
  const p = new URLSearchParams();
  for (const k of FILTER_KEYS) if (f && f[k] != null && f[k] !== '') p.set(k, String(f[k]));
  return p.toString();
}
function decodeFilters(qs) {
  const p = new URLSearchParams(String(qs || '').replace(/^\?/, ''));
  const out = {};
  for (const k of FILTER_KEYS) {
    const v = p.get(k); if (v == null || v === '') continue;
    if (k === 'min_mva' || k === 'min_kv') { const n = Number(v); if (Number.isFinite(n) && n > 0) out[k] = n; }
    else out[k] = v.slice(0, 80);
  }
  return out;
}
/* Spec×country filter: sourced maxima only; companies without sourced
 * specs are excluded from spec filters and counted as unknown, not failed. */
function applyFilters(companies, specBySlug, f) {
  const matched = [], unknownSpec = [];
  for (const c of companies || []) {
    if (f.country && (!c.headquarters || c.headquarters.country !== f.country)) continue;
    if (f.role && !(c.roles || []).includes(f.role)) continue;
    if (f.capability && !(c.capabilities || []).some(cap => canonicalCapability(cap) === f.capability)) continue;
    if (f.entity_type && entityType(c).type !== f.entity_type) continue;
    if (f.min_mva || f.min_kv) {
      const s = specBySlug && specBySlug[c.slug];
      const mva = s && s.mva && s.mva.max, kv = s && s.max_voltage_kv && s.max_voltage_kv.value;
      if (mva == null && kv == null) { unknownSpec.push(c.slug); continue; }
      if (f.min_mva && !(mva >= f.min_mva)) continue;
      if (f.min_kv && !(kv >= f.min_kv)) continue;
    }
    matched.push(c.slug);
  }
  return { matched: matched.sort(), unknown_spec_count: unknownSpec.length,
    note: 'Spec filters use sourced maxima only; unknown-spec companies are neither matched nor failed.' };
}

function avlIndex(approvedData) {
  const rows = (approvedData && approvedData.companies) || [];
  const byCountry = {}, byCategory = {};
  for (const r of rows) {
    (byCountry[r.country || 'unknown'] = byCountry[r.country || 'unknown'] || []).push(r.slug);
    (byCategory[r.category || 'uncategorised'] = byCategory[r.category || 'uncategorised'] || []).push(r.slug);
  }
  return { total: rows.length, by_country: byCountry, by_category: byCategory,
    sourced: rows.filter(r => r.source && r.last_verified).length,
    note: 'AVL index lists only records on file with source+date; absence is not disapproval, presence is not TransformerPath certification.' };
}

function duplicateReview(companies) {
  const norm = s => String(s || '').toLowerCase().replace(/[^a-z0-9]/g, '');
  const byName = {}, byDomain = {};
  for (const c of companies || []) {
    const n = norm(c.name); if (n.length >= 4) (byName[n] = byName[n] || []).push(c.slug);
    if (c.website) { try { const h = new URL(c.website.startsWith('http') ? c.website : 'https://' + c.website).hostname.replace(/^www\./, '');
      (byDomain[h] = byDomain[h] || []).push(c.slug); } catch (e) { /* invalid URL flagged elsewhere */ } }
  }
  const exact = Object.entries(byName).filter(([, v]) => v.length > 1)
    .map(([name, slugs]) => ({ name, slugs, action: 'merge_review_sourced' }));
  const sharedDomain = Object.entries(byDomain).filter(([, v]) => v.length > 1)
    .map(([domain, slugs]) => ({ domain, slugs,
      action: slugs.length > 2 ? 'likely_parent_subsidiary_or_plants_keep_separate_link_parent' : 'review_duplicate_vs_plant' }));
  return { exact_name_groups: exact, shared_domain_groups: sharedDomain,
    note: 'No auto-merge: merges need sourced evidence; plant/subsidiary profiles stay separate and parent-linked.' };
}

function coverageReport(companies, specBySlug) {
  const n = (companies || []).length, cnt = f => companies.filter(f).length;
  const scores = companies.map(c => depthScore(c, specBySlug));
  const types = {}; companies.forEach(c => { const t = entityType(c).type; types[t] = (types[t] || 0) + 1; });
  return { total: n,
    website: cnt(c => c.website), country: cnt(c => c.headquarters && c.headquarters.country && c.headquarters.country !== '—'),
    city: cnt(c => c.headquarters && c.headquarters.city && c.headquarters.city !== '—'),
    capabilities: cnt(c => (c.capabilities || []).length),
    capability_source: cnt(c => c.sources && c.sources.capability_source),
    facilities: cnt(c => (c.facility_ids || []).length),
    sourced_specs: cnt(c => specBySlug && specBySlug[c.slug]),
    avg_depth_score: +(scores.reduce((a, s) => a + s.score, 0) / Math.max(n, 1)).toFixed(1),
    bands: { deep: scores.filter(s => s.band === 'deep').length,
      partial: scores.filter(s => s.band === 'partial').length,
      thin: scores.filter(s => s.band === 'thin').length },
    entity_types: types };
}
module.exports = { canonicalCapability, taxonomy, depthScore, entityType, parentGraph,
  compareMatrix, ownerDashboard, encodeFilters, decodeFilters, applyFilters, avlIndex,
  duplicateReview, coverageReport, FILTER_KEYS };
