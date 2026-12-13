'use strict';
/* lib/closest-competition.js — closest-competition batch (owner priority).
 *
 * Watch first: TransformerVendors, Transformers Magazine/Academy (one
 * competitor), Mercell. Also DirectIndustry (product-first), CWIEME
 * transformer hub, Enlit. Benchmarks: Achilles UVDB (qualification
 * distinction), TED (notice/amendment/deadline/award tying), CIGRE A2
 * depth, OMICRON/Megger/Weidmann teaching (no vendor endorsement).
 *
 * TP answer: a European shortlist showing which PLANT has demonstrated
 * the required voltage and MVA together, carrying that evidence and the
 * buyer's specs into the RFQ. Separate group maxima are never upgraded
 * to a plant combination. Listing != capability evidence != utility
 * approval. Payment is never an input to ordering or evidence tier.
 */
const { assessSpec, rfqHref } = require('./spec-evidence');

const WATCH_PRIORITY = [
  { name: 'TransformerVendors', tier: 'watch-first', lesson: 'Dated, source-linked ratings and downloadable data; suppliers easy to compare.' },
  { name: 'Transformers Magazine + Academy', tier: 'watch-first', lesson: 'One competitor, not two: specialist courses, expert coverage, industry events overlapping Intel and Learn.' },
  { name: 'Mercell', tier: 'watch-first', lesson: 'Saved searches and a bid workflow, not a bigger pile of notices.' },
  { name: 'DirectIndustry', tier: 'watch', lesson: 'Product-first comparison: start with product and specification, not company name.' },
  { name: 'CWIEME Berlin', tier: 'watch', lesson: 'Transformer hub makes exhibitors useful to buyers before the show.' },
  { name: 'Enlit Europe', tier: 'watch', lesson: 'Connects utilities, suppliers and exhibitors.' },
  { name: 'Achilles UVDB', tier: 'benchmark', lesson: 'Distinguish directory listing, plant capability evidence and actual utility approval.' },
  { name: 'TED (Tenders Electronic Daily)', tier: 'benchmark', lesson: 'Official EU source, not a competitor: tie notices, amendments, deadlines and awards together.' },
  { name: 'CIGRE A2', tier: 'benchmark', lesson: 'Technical-depth benchmark for procurement, design review and maintenance.' },
  { name: 'OMICRON Academy', tier: 'benchmark', lesson: 'Structured testing and diagnostics exercises. No vendor endorsement.' },
  { name: 'Megger', tier: 'benchmark', lesson: 'Technical content organised around the measurement and what it can tell you. No vendor endorsement.' },
  { name: 'Weidmann Academy', tier: 'benchmark', lesson: 'Specialist teaching depth; not a model to endorse a vendor or focus only on insulation.' }
];

const EUROPE_COUNTRIES = new Set([
  'Albania', 'Austria', 'Belgium', 'Bosnia and Herzegovina', 'Bulgaria',
  'Croatia', 'Cyprus', 'Czechia', 'Czech Republic', 'Denmark', 'Estonia',
  'Finland', 'France', 'Germany', 'Greece', 'Hungary', 'Iceland', 'Ireland',
  'Italy', 'Latvia', 'Lithuania', 'Luxembourg', 'Malta', 'Moldova',
  'Montenegro', 'Netherlands', 'North Macedonia', 'Norway', 'Poland',
  'Portugal', 'Romania', 'Serbia', 'Slovakia', 'Slovenia', 'Spain',
  'Sweden', 'Switzerland', 'Ukraine', 'United Kingdom', 'UK'
]);

function esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, c =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

/* A plant demonstrates a combination only when that plant record itself
 * carries sourced MVA and kV figures covering the requirement. */
function plantDemonstrates(plant, want) {
  if (!plant || !want || !want.mva || !want.kv) return false;
  const mva = plant.mva_max != null ? plant.mva_max : (plant.mva && plant.mva.max);
  const kv = plant.kv_max != null ? plant.kv_max : (plant.max_voltage_kv && plant.max_voltage_kv.value);
  const sourced = !!(plant.source_url && (plant.verified || plant.checked_at));
  return sourced && mva != null && kv != null && mva >= want.mva && kv >= want.kv
    && plant.status !== 'planned';
}

function combinationTier(record, want) {
  const plants = (record && record.plants) || [];
  const demonstrated = plants.filter(p => plantDemonstrates(p, want));
  if (demonstrated.length) {
    return {
      tier: 'demonstrated_at_plant',
      label: 'Demonstrated at plant',
      explanation: 'A sourced plant record covers the required MVA and kV together at the same plant.',
      plants: demonstrated
    };
  }
  const assessed = assessSpec(record, want);
  if (assessed.status === 'exceeds_stated_mva_max' || assessed.status === 'exceeds_stated_kv_max') {
    return { tier: 'exceeds_stated_maxima', label: 'Exceeds stated maxima', explanation: assessed.explanation, plants: [] };
  }
  if (assessed.status === 'insufficient_evidence') {
    return { tier: 'insufficient_evidence', label: 'Insufficient evidence', explanation: assessed.explanation, plants: [] };
  }
  return {
    tier: 'within_maxima_combination_unproven',
    label: 'Within stated maxima — plant combination unproven',
    explanation: assessed.explanation,
    plants: []
  };
}

const TIER_ORDER = {
  demonstrated_at_plant: 0,
  within_maxima_combination_unproven: 1,
  insufficient_evidence: 2,
  exceeds_stated_maxima: 3
};

/* Achilles UVDB lesson: three distinct states, never conflated. Utility
 * approval requires a sourced record naming the utility; absence of a
 * record is stated as such, never as disapproval. */
function qualificationLabel(company, specRecord, avlRecords) {
  const slug = company && company.slug;
  const approval = (avlRecords || []).find(r =>
    r && r.slug === slug && r.utility && r.source_url && (r.verified || r.checked_at));
  if (approval) {
    return {
      state: 'utility_approval_sourced',
      label: 'Utility approval (sourced): ' + approval.utility,
      citation: { source_url: approval.source_url, verified: approval.verified || approval.checked_at }
    };
  }
  const hasCapability = !!(specRecord && ((specRecord.mva && specRecord.mva.source_url)
    || (specRecord.max_voltage_kv && specRecord.max_voltage_kv.source_url)
    || (specRecord.plants || []).some(p => p.source_url)));
  if (hasCapability) {
    return {
      state: 'capability_evidence',
      label: 'Plant/product capability evidence on file — not utility approval',
      citation: null
    };
  }
  return {
    state: 'listing_only',
    label: 'Directory listing only — no capability evidence or utility approval on file',
    citation: null
  };
}

function isEuropean(company, specRecord) {
  const hq = company && company.headquarters && company.headquarters.country;
  if (hq && EUROPE_COUNTRIES.has(hq)) return { european: true, basis: 'headquarters: ' + hq };
  const plant = ((specRecord && specRecord.plants) || []).find(p => p.country && EUROPE_COUNTRIES.has(p.country));
  if (plant) return { european: true, basis: 'plant: ' + [plant.city, plant.country].filter(Boolean).join(', ') };
  if (specRecord && specRecord.country && EUROPE_COUNTRIES.has(specRecord.country)) {
    return { european: true, basis: 'spec record country: ' + specRecord.country };
  }
  return { european: false, basis: null };
}

/* European shortlist for a buyer spec. Alphabetical within evidence tier;
 * commercial status is never read. Evidence + spec carry into the RFQ. */
function europeanShortlist(companies, specRecords, want, avlRecords) {
  want = want || {};
  const specBySlug = new Map((specRecords || []).map(r => [r.slug, r]));
  const rows = [];
  for (const company of companies || []) {
    const spec = specBySlug.get(company.slug) || null;
    const eu = isEuropean(company, spec);
    if (!eu.european) continue;
    const combo = combinationTier(spec, want);
    rows.push({
      slug: company.slug,
      name: company.name,
      country: (company.headquarters && company.headquarters.country) || (spec && spec.country) || null,
      european_basis: eu.basis,
      tier: combo.tier,
      tier_label: combo.label,
      explanation: combo.explanation,
      demonstrated_plants: combo.plants.map(p => ({
        label: p.label || null, city: p.city || null, country: p.country || null,
        status: p.status || 'unknown', source_url: p.source_url,
        verified: p.verified || p.checked_at || null
      })),
      stated: spec ? {
        mva_max: spec.mva ? spec.mva.max : null,
        mva_source: spec.mva ? spec.mva.source_url : null,
        mva_verified: spec.mva ? spec.mva.verified : null,
        kv_max: spec.max_voltage_kv ? spec.max_voltage_kv.value : null,
        kv_source: spec.max_voltage_kv ? spec.max_voltage_kv.source_url : null,
        kv_verified: spec.max_voltage_kv ? spec.max_voltage_kv.verified : null
      } : null,
      qualification: qualificationLabel(company, spec, avlRecords)
    });
  }
  rows.sort((a, b) => (TIER_ORDER[a.tier] - TIER_ORDER[b.tier])
    || String(a.name).localeCompare(String(b.name)));
  const shortlisted = rows.filter(r => r.tier === 'demonstrated_at_plant'
    || r.tier === 'within_maxima_combination_unproven');
  return {
    want: { mva: want.mva || null, kv: want.kv || null, country: want.country || null },
    counts: {
      european_companies: rows.length,
      demonstrated_at_plant: rows.filter(r => r.tier === 'demonstrated_at_plant').length,
      within_maxima_combination_unproven: rows.filter(r => r.tier === 'within_maxima_combination_unproven').length,
      insufficient_evidence: rows.filter(r => r.tier === 'insufficient_evidence').length,
      exceeds_stated_maxima: rows.filter(r => r.tier === 'exceeds_stated_maxima').length
    },
    rows,
    rfq_href: rfqHref(want, shortlisted.map(r => r.slug))
  };
}

/* DirectIndustry lesson: entry by product/spec first, company second. */
const PRODUCT_ENTRIES = [
  { slug: 'power-transformers', label: 'Power transformers', match: /power transformer/i },
  { slug: 'distribution-transformers', label: 'Distribution transformers', match: /distribution transformer/i },
  { slug: 'cast-resin-dry-type', label: 'Cast-resin / dry-type transformers', match: /cast.?resin|dry.?type/i },
  { slug: 'generator-step-up', label: 'Generator step-up transformers', match: /generator step|step-up|gsu/i },
  { slug: 'bushings', label: 'Bushings', match: /bushing/i },
  { slug: 'oltc', label: 'On-load tap changers', match: /tap changer|oltc/i },
  { slug: 'instrument-transformers', label: 'Instrument transformers', match: /instrument transformer|current transformer|voltage transformer/i }
];

function productFirstCompare(companies, specRecords, want) {
  const specBySlug = new Map((specRecords || []).map(r => [r.slug, r]));
  return PRODUCT_ENTRIES.map(entry => {
    const matches = (companies || []).filter(c =>
      (c.capabilities || []).some(cap => entry.match.test(String(cap))));
    const rows = matches.map(c => {
      const spec = specBySlug.get(c.slug) || null;
      const combo = combinationTier(spec, want || {});
      return { slug: c.slug, name: c.name, tier: combo.tier, tier_label: combo.label };
    }).sort((a, b) => (TIER_ORDER[a.tier] - TIER_ORDER[b.tier])
      || String(a.name).localeCompare(String(b.name)));
    return {
      product: entry.slug, label: entry.label, count: rows.length, rows,
      compare_href: '/compare.html?product=' + encodeURIComponent(entry.slug)
        + (want && want.mva ? '&mva=' + encodeURIComponent(want.mva) : '')
        + (want && want.kv ? '&kv=' + encodeURIComponent(want.kv) : '')
    };
  });
}

/* Mercell lesson: saved searches + bid workflow. TED lesson: tie notice,
 * amendments, deadline and award into one chain per procurement. */
const BID_STAGES = ['watching', 'assessing', 'clarifications', 'bid_decision', 'preparing', 'submitted', 'award_watch', 'closed'];

function savedSearch(criteria) {
  criteria = criteria || {};
  const clean = {
    countries: [...new Set((criteria.countries || []).map(String))].sort(),
    regions: [...new Set((criteria.regions || []).map(String))].sort(),
    keywords: [...new Set((criteria.keywords || []).map(String))].sort(),
    min_kv: criteria.min_kv ? Number(criteria.min_kv) : null,
    product: criteria.product || null
  };
  const q = new URLSearchParams();
  clean.countries.forEach(c => q.append('country', c));
  clean.regions.forEach(r => q.append('region', r));
  clean.keywords.forEach(k => q.append('keyword', k));
  if (clean.min_kv) q.set('min_kv', String(clean.min_kv));
  if (clean.product) q.set('product', clean.product);
  return { criteria: clean, href: '/tenders.html' + (q.toString() ? '?' + q.toString() : ''), alertable: true };
}

function bidWorkflow(tender, stage, todayIso) {
  const idx = BID_STAGES.indexOf(stage);
  if (idx === -1) throw new Error('unknown bid stage: ' + stage);
  const deadline = tender && (tender.deadline || tender.close_at) || null;
  return {
    tender_id: tender ? (tender.tender_id || tender.procurement_id || null) : null,
    stage,
    stages: BID_STAGES.map((s, i) => ({ stage: s, state: i < idx ? 'done' : i === idx ? 'current' : 'upcoming' })),
    deadline,
    deadline_unknown: !deadline,
    deadline_passed: !!(deadline && todayIso && String(deadline).slice(0, 10) < todayIso),
    next_actions: {
      watching: ['Save the search', 'Check qualification requirements'],
      assessing: ['Confirm spec fit (MVA/kV together)', 'Check plant capability evidence'],
      clarifications: ['Submit clarification questions before the stated deadline'],
      bid_decision: ['Record bid / no-bid with reasons'],
      preparing: ['Assemble evidence pack: capability, approvals, references'],
      submitted: ['Record submission reference', 'Watch for amendments'],
      award_watch: ['Watch for award notice', 'Record awardee and basis when published'],
      closed: ['Archive outcome and lessons']
    }[stage]
  };
}

function noticeChain(tenders) {
  const groups = new Map();
  for (const t of tenders || []) {
    const key = t.procurement_id || t.official_reference || t.tender_id || t.title;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(t);
  }
  return [...groups.entries()].map(([key, items]) => {
    const events = [];
    for (const t of items) {
      events.push({ type: 'notice', date: t.published || t.date || null, title: t.title,
        source_url: t.official_procurement_url || (t.source_urls || [])[0] || null });
      for (const ev of t.status_events || []) {
        events.push({ type: /amend|corrigend|extension/i.test(ev.type || ev.label || '') ? 'amendment' : (ev.type || 'update'),
          date: ev.date || null, title: ev.label || ev.title || null, source_url: ev.source_url || null });
      }
      const deadline = t.deadline || t.close_at;
      if (deadline) events.push({ type: 'deadline', date: String(deadline).slice(0, 10), title: 'Submission deadline', source_url: null });
      if (t.awardee) events.push({ type: 'award', date: t.award_date || null,
        title: 'Awarded: ' + t.awardee, basis: t.award_basis || null, source_url: null });
    }
    events.sort((a, b) => String(a.date || '9999').localeCompare(String(b.date || '9999')));
    return { procurement_key: key, notices: items.length, events,
      has_amendment: events.some(e => e.type === 'amendment'),
      has_award: events.some(e => e.type === 'award') };
  }).sort((a, b) => String(a.procurement_key).localeCompare(String(b.procurement_key)));
}

/* CWIEME/Enlit lesson: exhibitor hub useful before the show. Exhibitors
 * link only on sourced entity_slug; unlinked names are flagged, and no
 * exhibitor is claimed for an edition without a sourced list. */
function exhibitorHub(event, companies, todayIso) {
  const bySlug = new Map((companies || []).map(c => [c.slug, c]));
  const exhibitors = (event && event.key_exhibitors) || [];
  const linked = [], unlinked = [];
  for (const ex of exhibitors) {
    if (ex.entity_slug && bySlug.has(ex.entity_slug)) {
      linked.push({ name: ex.name, slug: ex.entity_slug, source_url: ex.source_url || null,
        profile_href: '/manufacturers/' + ex.entity_slug + '/' });
    } else {
      unlinked.push({ name: ex.name, source_url: ex.source_url || null, reason: 'no sourced directory match on file' });
    }
  }
  const start = event && event.start;
  return {
    event: event ? event.name : null,
    start: start || null,
    upcoming: !!(start && todayIso && start >= todayIso),
    exhibitor_list_sourced: exhibitors.length > 0,
    linked, unlinked,
    pre_show_checklist: exhibitors.length
      ? ['Shortlist exhibitors by spec evidence', 'Book meetings before the show', 'Carry buyer spec into RFQ after meetings']
      : ['No sourced exhibitor list on file for this edition — none claimed', 'Check the organiser site for the official list']
  };
}

module.exports = {
  WATCH_PRIORITY, EUROPE_COUNTRIES, PRODUCT_ENTRIES, BID_STAGES,
  esc, plantDemonstrates, combinationTier, qualificationLabel,
  isEuropean, europeanShortlist, productFirstCompare,
  savedSearch, bidWorkflow, noticeChain, exhibitorHub
};
