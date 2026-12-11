'use strict';
/* Rating-evidence labelling shared by the country-page and hub builders.
 *
 * Rules (see methodology.html#rating-evidence):
 * - A published kV/MVA figure is shown with its source and the date it was
 *   checked, or the missing piece is stated as unknown — never filled in.
 * - Factory capability is distinguished from group-wide / annual-capacity
 *   maximums. When the source record does not state the scope, that is
 *   said out loud instead of implying single-plant capability.
 * - Separate kV and MVA maxima do not prove one plant can build that
 *   combination; buyers are told to ask for combination evidence.
 */

function esc(s) {
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/* Location-scoped plant evidence checked against the manufacturer
 * brochure/profile itself. Only figures the source states for the named
 * factory are recorded here; everything else stays unknown. */
const LOCAL_PLANT_EVIDENCE = {
  'federal-power-transformers-llc': {
    name: 'Federal Power Transformers LLC',
    country: 'GCC',
    facility: 'ICAD-1, Mussafah, Abu Dhabi',
    family: 'Power transformers',
    kv: '220 kV class',
    mva: '150 MVA',
    scope: 'plant',
    sourceLabel: 'Manufacturer brochure',
    sourceUrl: 'https://federalpowertransformers.com/wp-content/uploads/2023/09/FPT-Brochure.pdf#page=3',
    checked: '2026-12-10',
    quote: 'dedicated facility at ICAD1 – Abu Dhabi, for the manufacture of Power transformers … range of power transformers up to 150 MVA, 220kV class'
  },
  'saudi-power-transformer-company-sptc': {
    name: 'Saudi Power Transformer Company (SPTC)',
    country: 'Saudi Arabia',
    facility: '2nd Industrial City, Dammam',
    family: 'Power transformers',
    kv: '245 kV class',
    mva: '200 MVA',
    scope: 'plant',
    sourceLabel: 'Manufacturer company profile (2022)',
    sourceUrl: 'https://www.sptc.com.sa/uploads/pages/SPTC%20Profile%202022.pdf#page=7',
    checked: '2026-12-10',
    quote: 'The factory produces transformers up to 200MVA, 245kV class'
  }
};

const GROUP_SCOPE_RE = /\b(annual|global|group|consolidated|network|across|corporate|worldwide|multi-plant|combined)\b/i;

/* Classify what a recorded rating figure actually describes, from the
 * source note on the record. Returns a buyer-facing label; unknown scope
 * is explicit rather than implied plant capability. */
function scopeLabel(capabilityNote) {
  const note = String(capabilityNote || '');
  if (GROUP_SCOPE_RE.test(note)) {
    return 'Group / annual-capacity figure as recorded — not a single-unit or single-plant rating';
  }
  if (note.trim()) {
    return 'Scope as described in the source note — confirm the named plant before relying on it';
  }
  return 'Scope not stated in source record — do not read as single-plant capability';
}

function isGroupScope(capabilityNote) {
  return GROUP_SCOPE_RE.test(String(capabilityNote || ''));
}

const COMBINATION_NOTE = 'Separate kV and MVA maxima do not prove the same plant can build that combination (for example 100 MVA at 132 kV). Ask the maker for a reference list or type-test evidence for the exact rating combination at the named plant.';

function localEvidenceHtml(slug) {
  const e = LOCAL_PLANT_EVIDENCE[slug];
  if (!e) return null;
  return '<div class="mk-evidence" data-rating-evidence="plant">' +
    '<strong>' + esc(e.facility) + '</strong> · ' + esc(e.family) + '<br>' +
    'Published plant range: up to ' + esc(e.kv) + ' / ' + esc(e.mva) +
    ' · <a href="' + esc(e.sourceUrl) + '" target="_blank" rel="noopener">' + esc(e.sourceLabel) + '</a>' +
    ' · <time datetime="' + esc(e.checked) + '">Checked ' + esc(e.checked) + '</time><br>' +
    '<small>Plant-scoped figure from the maker\'s own publication. ' + esc(COMBINATION_NOTE) + '</small></div>';
}

const UNKNOWN_LOCAL_HTML = '<div class="mk-evidence" data-rating-evidence="unknown">' +
  '<span class="mk-muted">Local plant voltage and MVA not established from a sourced plant publication for this shortlist — unknown, not zero. Verify the rating combination with the maker.</span></div>';

module.exports = {
  esc,
  LOCAL_PLANT_EVIDENCE,
  GROUP_SCOPE_RE,
  scopeLabel,
  isGroupScope,
  COMBINATION_NOTE,
  localEvidenceHtml,
  UNKNOWN_LOCAL_HTML
};
