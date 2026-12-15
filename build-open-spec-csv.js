#!/usr/bin/env node
/* build-open-spec-csv.js — open manufacturer spec CSV from sourced records.
 *
 * Source: data/manufacturer-specs.json. Only records with at least one
 * sourced maximum (kV or MVA, each with source URL, quote and checked
 * date) are published; records checked with no public source on file are
 * counted in the header, not padded into empty rows. Scope and basis are
 * carried through verbatim: a group/product-line maximum is never
 * relabelled as a single-plant capability, and separate kV/MVA maxima
 * are not a claim that one unit combines both.
 *
 * Output: manufacturer-specs-open.csv at the site root (allowlisted in
 * build-dist.js as the one public CSV; paid CSVs stay gated).
 * Run: node build-open-spec-csv.js
 */
'use strict';
const fs = require('fs');
const path = require('path');

const ROOT = __dirname;
const OUT = path.join(ROOT, 'manufacturer-specs-open.csv');
const COLUMNS = [
  'slug', 'name', 'country', 'profile_url',
  'max_voltage_kv', 'voltage_scope', 'voltage_scope_note',
  'voltage_source_url', 'voltage_quote', 'voltage_checked',
  'max_mva', 'min_mva', 'mva_basis', 'mva_scope', 'mva_scope_note',
  'mva_source_url', 'mva_quote', 'mva_checked'
];

function csvEscape(value) {
  let s = value == null ? '' : String(value);
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
  if (/[",\n\r]/.test(s)) return '"' + s.replace(/"/g, '""') + '"';
  return s;
}

function specRows(doc) {
  return (doc.companies || []).filter(function (c) {
    return c && (c.max_voltage_kv || c.mva);
  }).map(function (c) {
    const v = c.max_voltage_kv || {};
    const m = c.mva || {};
    return {
      slug: c.slug || '',
      name: c.name || '',
      country: c.country || '',
      profile_url: /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(c.slug || '')
        ? 'https://transformerpath.com/manufacturers/' + c.slug + '/' : '',
      max_voltage_kv: v.value == null ? '' : v.value,
      voltage_scope: v.scope || '',
      voltage_scope_note: v.scope_note || '',
      voltage_source_url: v.source_url || '',
      voltage_quote: v.quote || '',
      voltage_checked: v.verified || '',
      max_mva: m.max == null ? '' : m.max,
      min_mva: m.min == null ? '' : m.min,
      mva_basis: m.basis || '',
      mva_scope: m.scope || '',
      mva_scope_note: m.scope_note || '',
      mva_source_url: m.source_url || '',
      mva_quote: m.quote || '',
      mva_checked: m.verified || ''
    };
  });
}

function buildCsv(doc) {
  const rows = specRows(doc);
  const checked = (doc.companies || []).length;
  const comments = [
    '# TransformerPath open manufacturer spec CSV',
    '# Rows: ' + rows.length + ' manufacturers with at least one sourced maximum, ' +
      'from ' + checked + ' profiles checked (source file checked ' + (doc.checked || 'date not recorded') + ').',
    '# Profiles with no public source on file for either maximum are not rows here; blank means not stated by the cited source, never zero.',
    '# Scope/basis matter: group or product-line maxima are not single-plant capability, and separate kV and MVA maxima are not a claim that one unit combines both.',
    '# Each maximum carries its manufacturer source URL, the quoted text, and the date that page was read. Verify before procurement decisions.',
    '# Reuse: free to reuse with attribution to TransformerPath (https://transformerpath.com/) and a link to the profile_url; quoted manufacturer text remains its publisher\'s.',
    '# TransformerPath is a vendor-neutral directory and intelligence platform, not a transformer factory or buyer.'
  ];
  const lines = comments.map(csvEscape);
  lines.push(COLUMNS.join(','));
  rows.forEach(function (row) {
    lines.push(COLUMNS.map(function (col) { return csvEscape(row[col]); }).join(','));
  });
  return { csv: '\uFEFF' + lines.join('\n') + '\n', rows: rows.length, checked: checked };
}

function main() {
  const doc = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/manufacturer-specs.json'), 'utf8'));
  const built = buildCsv(doc);
  fs.writeFileSync(OUT, built.csv);
  console.log('open spec csv: ' + built.rows + ' sourced rows from ' + built.checked +
    ' checked profiles -> manufacturer-specs-open.csv');
}

if (require.main === module) main();
module.exports = { COLUMNS, specRows, buildCsv, csvEscape };
