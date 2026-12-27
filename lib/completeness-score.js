/* lib/completeness-score.js — completeness_score is COMPUTED from a record's
 * own fields, never assigned as a constant.
 *
 * Presence uses the same filled() semantics as lib/listing-richness.js:
 * null/undefined, empty or whitespace-only strings, the placeholder strings
 * "—", "-", "n/a"/"N/A", the number 0, and empty arrays/objects/Sets count
 * as NOT filled. Depth components count how much is present (roles,
 * capabilities, factory count) up to a cap. Weights sum to 100.
 *
 * companyScore (data/companies.json records):
 *   name 8 · roles depth 6 (count capped at 3) · HQ country 10 · HQ city 10
 *   · HQ address 6 · website 12 · sources.website 6 · facility_ids 4
 *   · factory_count depth 6 (capped at 3) · capabilities depth 14 (capped
 *   at 8) · sources.capability_source 10 · sources.capability_note 4
 *   · provenance.last_verified 4
 *
 * indexScore (data/directory-index.json records):
 *   name 8 · country 10 · region 6 · website 12 · headquarters 10
 *   · capability_labels depth 12 (capped at 5) · voltage 8 · mva 8
 *   · certs depth 8 (capped at 3) · facilities 10 (facility_ids 4 +
 *   factories 3 + factory_count 3) · last_verified 8
 */
'use strict';

function filled(v) {
  if (v == null) return false;
  if (typeof v === 'number') return !isNaN(v) && v !== 0;
  if (typeof v === 'string') {
    const s = v.trim();
    return !!s && s !== '—' && s !== '-' && s !== 'n/a' && s !== 'N/A';
  }
  if (Array.isArray(v)) return v.length > 0;
  if (typeof Set !== 'undefined' && v instanceof Set) return v.size > 0;
  if (typeof v === 'object') return Object.keys(v).length > 0;
  return !!v;
}

function len(v) {
  if (Array.isArray(v)) return v.length;
  if (typeof Set !== 'undefined' && v instanceof Set) return v.size;
  return 0;
}

function companyScore(c) {
  if (!c) return 0;
  const h = c.headquarters || {};
  const s = c.sources || {};
  const p = c.provenance || {};
  let pts = 0;
  if (filled(c.name)) pts += 8;
  pts += 6 * Math.min(len(c.roles), 3) / 3;
  if (filled(h.country)) pts += 10;
  if (filled(h.city)) pts += 10;
  if (filled(h.address)) pts += 6;
  if (filled(c.website)) pts += 12;
  if (filled(s.website)) pts += 6;
  if (filled(c.facility_ids)) pts += 4;
  pts += 6 * Math.min(Number(c.factory_count) || 0, 3) / 3;
  pts += 14 * Math.min(len(c.capabilities), 8) / 8;
  if (filled(s.capability_source)) pts += 10;
  if (filled(s.capability_note)) pts += 4;
  if (filled(p.last_verified)) pts += 4;
  return Math.round(pts);
}

function certCount(certs) {
  if (Array.isArray(certs)) return certs.length;
  if (typeof certs === 'string') return certs.split(';').filter(function (x) { return x.trim(); }).length;
  return 0;
}

function indexScore(d) {
  if (!d) return 0;
  const v = d.voltage || {};
  const m = d.mva || {};
  let pts = 0;
  if (filled(d.name)) pts += 8;
  if (filled(d.country)) pts += 10;
  if (filled(d.region)) pts += 6;
  if (filled(d.website)) pts += 12;
  if (filled(d.headquarters)) pts += 10;
  pts += 12 * Math.min(len(d.capability_labels), 5) / 5;
  if (filled(v.value) || (typeof v.num === 'number' && v.num !== 0)) pts += 8;
  if (filled(m.value) || (typeof m.num === 'number' && m.num !== 0)) pts += 8;
  pts += 8 * Math.min(certCount(d.certs), 3) / 3;
  if (filled(d.facility_ids)) pts += 4;
  if (filled(d.factories)) pts += 3;
  if (typeof d.factory_count === 'number' && d.factory_count !== 0) pts += 3;
  if (filled(d.last_verified)) pts += 8;
  return Math.round(pts);
}

module.exports = { filled: filled, companyScore: companyScore, indexScore: indexScore };
