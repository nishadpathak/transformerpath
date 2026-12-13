/* rfq-engine.js — RFQ / spec-finder → potentially relevant supplier matching.
 *
 * Deterministic, fact-based matching of a requirement (category, rating,
 * voltage, delivery destination) against the manufacturer census
 * (data/manufacturer-intel.json) and component suppliers
 * (data/accessories.json). It surfaces "potentially relevant suppliers",
 * never "best suppliers".
 *
 * Honesty rules (payment-blind, evidence-labelled):
 * - Unknown specs never match: if a rating/voltage is requested, a maker
 *   with no sourced figure for it is excluded, not assumed capable.
 * - A requested rating/voltage that cannot be parsed matches nobody —
 *   it is never silently ignored.
 * - Group / annual-capacity MVA figures (and capacity-scale figures far
 *   above any single-unit rating) do not satisfy a single-unit rating
 *   request. See lib/rating-evidence.js / methodology.html#rating-evidence.
 * - Separate kV and MVA maxima do not prove one plant can build that
 *   combination; every spec match says so.
 * - Commercial status (featured / verified / listing tier / paid) is
 *   never read, never output, and cannot affect inclusion or order.
 *   Order is research completeness, then name — deterministic, and not
 *   a ranking or endorsement.
 * - Evidence labels describe the figure on file, not the company:
 *   'sourced figure' / 'company-reported' / 'unknown'.
 */
(function () {
  'use strict';
  var DATA = [];
  var ACCS = [];

  var CATEGORY_TO_PRODUCT = {
    'Power Transformer': ['PT', 'POWER', 'GSU', 'AUTOTRANSFORMER', 'SPECIAL'],
    'Distribution Transformer': ['DT', 'DISTRIBUTION', 'PAD_MOUNTED', 'POLE_MOUNTED'],
    'Dry-Type / Cast Resin': ['DRY', 'DRY_TYPE', 'CAST_RESIN', 'TRACTION'],
    'Bushings': ['BUSHING', 'BUSHINGS (HV, LV)'],
    'Tap-Changers (OLTC/DETC)': ['OLTC', 'TAP_CHANGER', 'TAP CHANGERS (OLTC / DETC)'],
    'Insulation Materials': ['INSULATION', 'PRESSBOARD / INSULATION MATERIALS', 'LAMINATED WOOD / INSULATION WOOD', 'DDP / DPE (DENSIFIED PRESSBOARD)'],
    'Transformer Oil & Fluids': ['OIL', 'FLUID', 'ESTER', 'TRANSFORMER OIL / ESTER FLUIDS'],
    'Radiators / Cooling': ['COOLING', 'RADIATOR', 'RADIATORS / COOLING SYSTEMS', 'COOLING FANS'],
    'Monitoring & Protection': ['MONITORING', 'PROTECTION', 'BUCHHOLZ RELAYS', 'MONITORING / DIAGNOSTIC DEVICES', 'PRESSURE-RELIEF DEVICES', 'TEMPERATURE INDICATORS', 'OIL-LEVEL INDICATORS'],
    'Testing / Site Services': ['TESTING', 'SERVICE', 'REPAIR', 'TEST EQUIPMENT', 'OIL TREATMENT DEVICES'],
    'Other Components': ['SPECIAL', 'COMPONENT', 'CRGO (CORE STEEL)', 'COPPER / CTC CONDUCTORS', 'CONSERVATOR TANKS', 'BREATHERS (SILICA GEL)']
  };
  var COMPONENT_CATEGORIES = {
    'Bushings': 1, 'Tap-Changers (OLTC/DETC)': 1, 'Insulation Materials': 1,
    'Transformer Oil & Fluids': 1, 'Radiators / Cooling': 1,
    'Monitoring & Protection': 1, 'Testing / Site Services': 1,
    'Other Components': 1
  };
  /* Above this, a recorded "MVA" figure cannot be a single transformer
   * unit rating; in this census such figures are annual/group capacity.
   * They are labelled as such and never satisfy a unit-rating request. */
  var MAX_SINGLE_UNIT_MVA = 2000;
  var GROUP_SCOPE_RE = /\b(annual|global|group|consolidated|network|across|corporate|worldwide|multi-plant|combined)\b/i;
  var COMBINATION_NOTE = 'Separate kV and MVA maxima do not prove the same plant can build that combination — ask for reference-list or type-test evidence for the exact combination at a named plant';

  function norm(s) {
    return String(s == null ? '' : s).toLowerCase().normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim().replace(/\s+/g, ' ');
  }
  function numbersIn(v) {
    var m = String(v == null ? '' : v).replace(/(\d),(?=\d)/g, '$1').match(/\d+(?:\.\d+)?/g);
    return m ? m.map(parseFloat).filter(function (n) { return n > 0; }) : [];
  }
  /* Rating in MVA. Ranges take the maximum ("30-350 MVA" -> 350, never
   * 30350); kVA converts (1000 kVA -> 1 MVA); no number -> 0 (unknown). */
  function ratingMva(v) {
    var nums = numbersIn(v);
    if (!nums.length) return 0;
    var n = Math.max.apply(null, nums);
    var s = String(v || '');
    if (/\bkva\b/i.test(s)) return n / 1000;
    if (/\bgva\b/i.test(s)) return n * 1000;
    return n;
  }
  /* Voltage in kV. "132 / 33 kV" and "33 / 132 kV" both -> 132 (the
   * highest winding class is what capability must cover); bare volts
   * convert (11000 V -> 11 kV); no number -> 0 (unknown). */
  function voltageKv(v) {
    var nums = numbersIn(v);
    if (!nums.length) return 0;
    var n = Math.max.apply(null, nums);
    var s = String(v || '');
    if (!/kv/i.test(s) && /(^|[^a-z])v([^a-z]|$)/i.test(s) && n >= 1000) return n / 1000;
    return n;
  }

  function capabilityNote(c) {
    return (c.sources && c.sources.capability_note) || '';
  }
  function capabilitySource(c) {
    return (c.sources && c.sources.capability_source) || c.evidence_source || '';
  }
  /* Why a recorded MVA figure can / cannot satisfy a unit-rating ask. */
  function mvaFigure(c) {
    var value = ratingMva(c.reported_mva);
    if (!value) return { value: 0, usable: false, scope: 'unknown' };
    if (GROUP_SCOPE_RE.test(capabilityNote(c))) return { value: value, usable: false, scope: 'group-annual' };
    if (value > MAX_SINGLE_UNIT_MVA) return { value: value, usable: false, scope: 'capacity-scale' };
    return { value: value, usable: true, scope: capabilityNote(c).trim() ? 'as-described' : 'unstated' };
  }
  function scopeLabel(scope) {
    if (scope === 'group-annual') return 'group / annual-capacity figure as recorded — not a single-unit rating';
    if (scope === 'capacity-scale') return 'capacity-scale figure as recorded — not read as a single-unit rating';
    if (scope === 'as-described') return 'scope as described in the source note — confirm the named plant';
    if (scope === 'unstated') return 'scope not stated in source record — do not read as single-plant capability';
    return 'unknown — no sourced figure on file';
  }
  function evidenceFor(c, hasFigure) {
    if (!hasFigure) return 'UNKNOWN';
    if (c.company_reported) return 'COMPANY_REPORTED';
    return capabilitySource(c) ? 'SOURCED_FIGURE' : 'UNKNOWN';
  }
  function evidenceLabel(e) {
    return e === 'SOURCED_FIGURE' ? 'sourced figure'
      : e === 'COMPANY_REPORTED' ? 'company-reported' : 'unknown';
  }

  function factoryPlaces(c) {
    return (c.factories || []).reduce(function (acc, f) {
      if (f.country) acc.push(norm(f.country));
      if (f.city) acc.push(norm(f.city));
      return acc;
    }, []);
  }
  /* Exact place match only: destination parts ("Riyadh, Saudi Arabia")
   * must equal a listed country, factory country or factory city.
   * Substrings never match (Niger is not Nigeria). */
  function placeMatch(c, dest) {
    if (!dest) return null;
    var parts = String(dest).split(',').map(norm).filter(Boolean);
    if (!parts.length) return null;
    var places = [norm(c.country)].concat(factoryPlaces(c)).filter(Boolean);
    for (var i = 0; i < parts.length; i++) {
      if (places.indexOf(parts[i]) >= 0) return parts[i];
    }
    return null;
  }
  function exactTokenMatch(values, wantedNorm) {
    return (values || []).some(function (v) {
      var n = norm(v);
      return !!n && wantedNorm.indexOf(n) >= 0;
    });
  }

  function explain(req, companies, accessories) {
    req = req || {};
    var cat = String(req.category || '').trim();
    var ratingRaw = String(req.rating == null ? '' : req.rating).trim();
    var voltageRaw = String(req.voltage == null ? '' : req.voltage).trim();
    var dest = String(req.destination == null ? '' : req.destination).trim();
    var needMva = ratingRaw ? ratingMva(ratingRaw) : 0;
    var needKv = voltageRaw ? voltageKv(voltageRaw) : 0;
    var out = {
      matches: [], category: cat, need_mva: needMva, need_kv: needKv,
      excluded_unknown_spec: 0, excluded_below_spec: 0,
      excluded_capacity_figure: 0, excluded_place: 0, error: ''
    };
    if (!CATEGORY_TO_PRODUCT[cat]) {
      out.error = 'Unknown or missing category — no supplier is matched on an unspecified category.';
      return out;
    }
    if ((ratingRaw && !needMva) || (voltageRaw && !needKv)) {
      out.error = 'Rating/voltage could not be parsed — no supplier is matched until it is stated as a number (e.g. 100 MVA, 132 kV).';
      return out;
    }
    var wanted = CATEGORY_TO_PRODUCT[cat].map(norm);
    var specRequested = !!(needMva || needKv);

    (companies || []).forEach(function (c) {
      if (c.research_status === 'NOT_TRANSFORMER_MANUFACTURER') return;
      if (!exactTokenMatch(c.products, wanted)) return;
      var mva = mvaFigure(c);
      var kv = voltageKv(c.reported_voltage);
      if (needMva) {
        if (!mva.value) { out.excluded_unknown_spec++; return; }
        if (!mva.usable) { out.excluded_capacity_figure++; return; }
        if (mva.value < needMva) { out.excluded_below_spec++; return; }
      }
      if (needKv) {
        if (!kv) { out.excluded_unknown_spec++; return; }
        if (kv < needKv) { out.excluded_below_spec++; return; }
      }
      var place = dest ? placeMatch(c, dest) : null;
      if (dest && !place) { out.excluded_place++; return; }

      var ev = evidenceFor(c, !!(needMva || needKv));
      var reasons = ['Product categories cover ' + cat];
      if (needMva) reasons.push('Recorded rating figure ' + c.reported_mva + ' covers ' + ratingRaw +
        ' (' + evidenceLabel(evidenceFor(c, true)) + '; ' + scopeLabel(mva.scope) + ')');
      if (needKv) reasons.push('Recorded voltage figure ' + c.reported_voltage + ' covers ' + voltageRaw +
        ' (' + evidenceLabel(evidenceFor(c, true)) + ')');
      if (specRequested) reasons.push(COMBINATION_NOTE);
      if (!specRequested) reasons.push('Rating/voltage not requested — capability for a specific rating is unknown, not checked');
      if (place) reasons.push('Listed country or factory place matches destination (' + place + ') — delivery capability not confirmed');
      if (c.research_completeness == null || c.research_completeness < 3) {
        reasons.push('Research completeness limited — verify with the manufacturer');
      }
      out.matches.push({
        name: c.name, slug: c.slug, country: c.country, region: c.region || '',
        products: c.products || [],
        reported_voltage: c.reported_voltage || '', reported_mva: c.reported_mva || '',
        factory_countries: Array.from(new Set((c.factories || []).map(function (f) { return f.country; }).filter(Boolean))),
        research_status: c.research_status || '',
        research_completeness: c.research_completeness || 0,
        evidence: ev, evidence_label: evidenceLabel(ev),
        spec_scope: mva.scope, spec_scope_label: scopeLabel(mva.scope),
        capability_source: capabilitySource(c),
        last_verified: c.last_verified || '',
        company_reported: !!c.company_reported,
        website: c.website || '', reasons: reasons, is_accessory: false
      });
    });

    if (COMPONENT_CATEGORIES[cat]) {
      (accessories || []).forEach(function (a) {
        if (!exactTokenMatch(a.categories, wanted)) return;
        /* Component records carry no rating/voltage figure, so a spec
         * request can never be satisfied from this data. */
        if (specRequested) { out.excluded_unknown_spec++; return; }
        var place = dest ? placeMatch({ country: a.country, factories: [] }, dest) : null;
        if (dest && !place) { out.excluded_place++; return; }
        var verified = /checked|recorded/i.test(String(a.verification_status || ''));
        var ev = verified && a.evidence_source ? 'SOURCED_FIGURE' : 'UNKNOWN';
        var reasons = [
          'Component category covers ' + cat,
          'Rating/voltage unknown — no sourced figure on file, not checked'
        ];
        if (place) reasons.push('Listed country matches destination (' + place + ') — delivery capability not confirmed');
        out.matches.push({
          name: a.name,
          slug: a.slug || String(a.name || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, ''),
          country: a.country, region: '',
          products: a.categories || [],
          reported_voltage: '', reported_mva: '',
          factory_countries: a.country ? [a.country] : [],
          research_status: a.verification_status || '',
          research_completeness: 0,
          evidence: ev, evidence_label: evidenceLabel(ev),
          spec_scope: 'unknown', spec_scope_label: scopeLabel('unknown'),
          capability_source: a.evidence_source || '',
          last_verified: a.verification_date || '',
          company_reported: false,
          website: a.website || '', reasons: reasons, is_accessory: true
        });
      });
    }

    /* Payment-blind, deterministic: completeness, then name. */
    out.matches.sort(function (a, b) {
      return (b.research_completeness - a.research_completeness) ||
        String(a.name).localeCompare(String(b.name));
    });
    out.matches = out.matches.slice(0, 24);
    return out;
  }

  function match(req) {
    return Promise.resolve(explain(req, DATA, ACCS).matches);
  }

  var api = {
    match: match,
    explain: function (req) { return explain(req, DATA, ACCS); },
    _explainWith: explain,
    _ratingMva: ratingMva,
    _voltageKv: voltageKv,
    _load: function () { return { mfg: DATA, acc: ACCS }; }
  };
  if (typeof window !== 'undefined') window.TP_RFQ = api;
  if (typeof module === 'object' && module.exports) module.exports = api;

  function loadData() {
    if (typeof fetch !== 'function') return;
    fetch('data/manufacturer-intel.json').then(function (r) { return r.json(); })
      .then(function (d) { DATA = d.companies || []; }).catch(function () { DATA = []; });
    fetch('data/accessories.json').then(function (r) { return r.json(); })
      .then(function (d) { ACCS = d.suppliers || []; }).catch(function () { ACCS = []; });
  }
  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', loadData);
    else loadData();
  }
})();
