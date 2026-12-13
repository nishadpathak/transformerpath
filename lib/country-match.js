'use strict';
/* Exact country matching. Substring matching caused Romania -> Oman
 * ("oman" inside "romania") and similar false positives (Peru/Chile in
 * unrelated words). Compare whole normalized country names, with a small
 * explicit alias table; for free text, require word boundaries. */
const ALIASES = {
  usa: 'united states', 'united states of america': 'united states', 'u s': 'united states',
  uae: 'united arab emirates', turkiye: 'turkiye', turkey: 'turkiye',
  brasil: 'brazil', mexico: 'mexico', peru: 'peru', panama: 'panama',
  'costa rica': 'costa rica', 'dominican republic': 'dominican republic',
  'republica dominicana': 'dominican republic', ksa: 'saudi arabia'
};
function fold(value) {
  return String(value || '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
    .toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim().replace(/\s+/g, ' ');
}
function canonical(value) {
  const f = fold(value);
  return ALIASES[f] || f;
}
function sameCountry(a, b) {
  const x = canonical(a), y = canonical(b);
  return !!x && x === y;
}
function mentionsCountry(text, country) {
  const c = canonical(country);
  if (!c || c.length < 3) return false;
  const hay = ' ' + fold(text) + ' ';
  const names = [c].concat(Object.keys(ALIASES).filter((k) => ALIASES[k] === c));
  return names.some((n) => hay.includes(' ' + n + ' '));
}
module.exports = { fold, canonical, sameCountry, mentionsCountry };
