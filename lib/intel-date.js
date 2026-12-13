'use strict';
/* Shared Intel source-date parser.
 *
 * Precision is part of the value: a source that only states a year
 * ("ZfK · 2026") must never be encoded as 2026-12-31, and a
 * month-only source ("Ene 2026") must never become a fake 1st-of-month
 * publication day. Year-only encodes as "YYYY", month-only as
 * "YYYY-MM", day precision as "YYYY-MM-DD". Consumers that need a
 * real calendar day (item pages, sitemap lastmod, latest-item
 * clocks) must require day precision explicitly.
 *
 * dateObj is only for age classification. For year/month precision
 * it is the first day of the stated period — the conservative end,
 * so an imprecise current-year item ages as BACKGROUND instead of
 * reading as future-dated or fresh.
 *
 * Month names cover the languages Intel sources publish in
 * (en/es/pt/fr/de/it/nl), e.g. "Ene 2026", "12 dic 2026".
 */
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

// Longest-first alternation so "septiembre" wins over "sep".
const MONTH_WORDS = [
  ['january|enero|janeiro|janvier|januar|gennaio|januari|jan|ene|gen', 0],
  ['february|febrero|fevereiro|février|fevrier|februar|febbraio|februari|feb|fev|fév', 1],
  ['march|marzo|março|marco|mars|märz|marz|marzo|maart|mar|mär', 2],
  ['april|abril|avril|aprile|apr|abr|avr', 3],
  ['may|mayo|maio|mai|maggio|mei', 4],
  ['june|junio|junho|juin|juni|giugno|jun', 5],
  ['july|julio|julho|juillet|juli|luglio|jul|lug', 6],
  ['august|agosto|août|aout|agosto|aug|ago', 7],
  ['september|septiembre|setembro|septembre|settembre|sep|sept|set', 8],
  ['october|octubre|outubro|octobre|oktober|ottobre|oct|okt|out', 9],
  ['november|noviembre|novembro|novembre|nov', 10],
  ['december|diciembre|dezembro|décembre|decembre|dezember|dicembre|dec|dic|dez|déc', 11]
];
const MONTH_INDEX = {};
MONTH_WORDS.forEach(function (pair) {
  pair[0].split('|').forEach(function (w) { MONTH_INDEX[w] = pair[1]; });
});
const MONTH_ALT = MONTH_WORDS.map(function (p) { return p[0]; }).join('|');

function monthIndex(word) {
  const w = String(word || '').toLowerCase().replace(/\./g, '');
  return Object.prototype.hasOwnProperty.call(MONTH_INDEX, w) ? MONTH_INDEX[w] : null;
}

function parseIntelDate(src) {
  const s = String(src || '');
  let m = s.match(new RegExp('\\b(\\d{1,2})\\s+(' + MONTH_ALT + ')\\.?\\s+(20\\d{2})\\b', 'i'));
  if (m) {
    const mi = monthIndex(m[2]);
    const day = Number(m[1]);
    const year = Number(m[3]);
    if (mi != null && day >= 1 && day <= 31) {
      const iso = year + '-' + String(mi + 1).padStart(2, '0') + '-' + String(day).padStart(2, '0');
      return { iso: iso, label: day + ' ' + MON[mi] + ' ' + year, precision: 'day', dateObj: new Date(Date.UTC(year, mi, day)) };
    }
  }
  m = s.match(new RegExp('\\b(' + MONTH_ALT + ')\\.?\\s+(20\\d{2})\\b', 'i'));
  if (m) {
    const mi = monthIndex(m[1]);
    const year = Number(m[2]);
    if (mi != null) {
      return {
        iso: year + '-' + String(mi + 1).padStart(2, '0'),
        label: MON[mi] + ' ' + year,
        precision: 'month',
        dateObj: new Date(Date.UTC(year, mi, 1))
      };
    }
  }
  m = s.match(/\b(20\d{2})-(\d{2})-(\d{2})\b/);
  if (m) {
    const mi = Number(m[2]) - 1;
    const day = Number(m[3]);
    if (mi >= 0 && mi <= 11 && day >= 1 && day <= 31) {
      return {
        iso: m[0],
        label: day + ' ' + MON[mi] + ' ' + m[1],
        precision: 'day',
        dateObj: new Date(Date.UTC(Number(m[1]), mi, day))
      };
    }
  }
  m = s.match(/\b(20\d{2})\b/);
  if (m) {
    const year = Number(m[1]);
    return { iso: m[1], label: m[1], precision: 'year', dateObj: new Date(Date.UTC(year, 0, 1)) };
  }
  return { iso: null, label: '', precision: 'unknown', dateObj: null };
}

/* True only for a real calendar day that is not in the future.
 * Year/month encodings ("2026", "2026-01") and future days fail. */
function isPastDay(iso, todayIso) {
  const d = String(iso || '').slice(0, 10);
  return /^\d{4}-\d{2}-\d{2}$/.test(d) && d <= String(todayIso || '');
}

module.exports = { parseIntelDate: parseIntelDate, isPastDay: isPastDay, MON: MON };
