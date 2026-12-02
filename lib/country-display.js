/* Public country labels. Census files may still say "United States".
 * Titles and filters use the site form: Türkiye, USA, UAE, Czechia.
 */
'use strict';

const DISPLAY = {
  'united states': 'USA',
  'united states of america': 'USA',
  usa: 'USA',
  turkey: 'Türkiye',
  turkiye: 'Türkiye',
  'türkiye': 'Türkiye',
  'united arab emirates': 'UAE',
  uae: 'UAE',
  'czech republic': 'Czechia',
  czechia: 'Czechia'
};

const ARTICLE = {
  USA: 'the ',
  UAE: 'the ',
  'United Kingdom': 'the ',
  Netherlands: 'the ',
  Philippines: 'the '
};

function displayCountry(raw) {
  const s = String(raw == null ? '' : raw).replace(/\s+/g, ' ').trim();
  if (!s || s === '—' || s === '-' || s === '–') return '';
  return DISPLAY[s.toLowerCase()] || s;
}

function countryInPhrase(raw) {
  const place = displayCountry(raw);
  if (!place) return '';
  return (ARTICLE[place] || '') + place;
}

module.exports = { displayCountry: displayCountry, countryInPhrase: countryInPhrase, DISPLAY: DISPLAY };
