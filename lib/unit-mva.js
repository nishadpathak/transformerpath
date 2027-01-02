'use strict';
/* Separate annual factory output (MVA/year) from a single-transformer unit rating.
 *
 * Annual figures belong on annual-capacity fields and profile labels.
 * Unit-MVA filters, RFQ matching and "Max MVA" tables may only use a
 * verified single-unit rating quoted from a manufacturer page or filing.
 */

const ANNUAL_TEXT = /(?:MVA|GVA)\s*\/\s*(?:yr|year)s?\b|\bper\s+year\b|\bannual(?:ly)?\b|\bGVA\b/i;
const UNIT_QUOTE = /\b(unit ratings?|power ratings?|maximum capacity|up to|ranging from)\b/i;

function parseMvaNumber(value) {
  if (value == null || value === '') return null;
  if (typeof value === 'number' && isFinite(value)) return value;
  const m = String(value).replace(/,/g, '').match(/(\d+(?:\.\d+)?)/);
  return m ? Number(m[1]) : null;
}

function looksLikeAnnualCapacity(text) {
  return ANNUAL_TEXT.test(String(text || ''));
}

function formatAnnualMva(n) {
  const num = Number(n);
  if (!isFinite(num) || num <= 0) return '';
  return num.toLocaleString('en-US') + ' MVA/year';
}

function formatUnitMva(n) {
  const num = Number(n);
  if (!isFinite(num) || num <= 0) return '';
  if (Math.abs(num - Math.round(num)) < 1e-9) return String(Math.round(num)) + ' MVA';
  return String(num) + ' MVA';
}

/* A figure may be stored as unit MVA only when it is not annual-scale
 * throughput, or when a quote names a transformer/unit rating and does
 * not describe yearly output. */
function isVerifiedUnitMva(num, evidenceText) {
  if (num == null || !isFinite(num) || num <= 0) return false;
  const text = String(evidenceText || '');
  if (looksLikeAnnualCapacity(text)) return false;
  if (num >= 2000) return UNIT_QUOTE.test(text);
  return true;
}

function directoryUnitMva(company) {
  if (!company) return null;
  if (typeof company.mva === 'number') return company.mva;
  if (company.mva && company.mva.num != null) return company.mva.num;
  return parseMvaNumber(company.mva && company.mva.value);
}

module.exports = {
  parseMvaNumber,
  looksLikeAnnualCapacity,
  formatAnnualMva,
  formatUnitMva,
  isVerifiedUnitMva,
  directoryUnitMva
};
