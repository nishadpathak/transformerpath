'use strict';
/* lib/spec-evidence.js — spec-first compare evidence (TransformerVendors lesson).
 *
 * A buyer needing 100 MVA at 132 kV needs evidence the SAME plant/product
 * line makes that combination. Separate group maxima (max MVA from one page,
 * max kV from another) are reported as exactly that — never upgraded to a
 * combination claim. Unknowns stay explicit. Every figure keeps source+date.
 */
function cite(field) {
  if (!field) return null;
  return { source_url: field.source_url || null, verified: field.verified || null, quote: field.quote || null };
}

function assessSpec(record, want) {
  want = want || {};
  const mva = record && record.mva, kv = record && record.max_voltage_kv;
  const out = {
    slug: record ? record.slug : null,
    want: { mva: want.mva || null, kv: want.kv || null },
    stated: {
      mva_max: mva ? mva.max : null, mva_citation: cite(mva),
      kv_max: kv ? kv.value : null, kv_citation: cite(kv),
      scope: 'group_or_product_line_maxima_unless_plant_stated'
    },
    plants: ((record && record.plants) || []).map(p => ({
      label: p.label || null, city: p.city || null, country: p.country || null,
      status: p.status || 'unknown', // operating/planned only when sourced
      citation: cite(p)
    })),
    status: 'insufficient_evidence',
    explanation: 'No sourced MVA/kV maxima on file for this company.'
  };
  if (!mva && !kv) return out;
  if (want.mva && mva && mva.max != null && want.mva > mva.max) {
    out.status = 'exceeds_stated_mva_max';
    out.explanation = 'Requested MVA exceeds the sourced stated maximum.';
    return out;
  }
  if (want.kv && kv && kv.value != null && want.kv > kv.value) {
    out.status = 'exceeds_stated_kv_max';
    out.explanation = 'Requested kV exceeds the sourced stated maximum.';
    return out;
  }
  const sameSource = mva && kv && mva.source_url && mva.source_url === kv.source_url;
  out.status = sameSource ? 'within_maxima_same_source_not_plant_combination'
    : 'within_separate_maxima_not_combination';
  out.explanation = 'Within stated maxima, but no sourced evidence that one plant makes this exact MVA at this exact kV. Confirm the combination with the manufacturer before shortlisting.';
  return out;
}

/* Spec attached shortlist -> RFQ: serialise buyer spec into RFQ query. */
function rfqHref(spec, slugs) {
  const q = new URLSearchParams();
  if (spec && spec.mva) q.set('mva', String(spec.mva));
  if (spec && spec.kv) q.set('kv', String(spec.kv));
  if (spec && spec.country) q.set('country', spec.country);
  (slugs || []).forEach(s => q.append('company', s));
  const qs = q.toString();
  return '/rfq.html' + (qs ? '?' + qs : '');
}

module.exports = { assessSpec, rfqHref };
