/* Fields copied from a company site onto a thin profile.
 * A line is rendered only when that field has a value.
 */
'use strict';

function esc(s) {
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function text(value) {
  if (value == null) return '';
  if (Array.isArray(value)) return value.map(function (item) { return String(item || '').trim(); }).filter(Boolean).join(', ');
  return String(value).trim();
}

function voltage(value) {
  const raw = text(value);
  if (!raw) return '';
  if (/kv/i.test(raw)) return raw;
  return raw + ' kV';
}

function table(pairs) {
  const rows = pairs.filter(function (pair) { return text(pair[1]); });
  if (!rows.length) return '';
  return '<table class="tbl"><tbody>' + rows.map(function (pair) {
    return '<tr><th>' + esc(pair[0]) + '</th><td>' + esc(text(pair[1])) + '</td></tr>';
  }).join('') + '</tbody></table>';
}

function legalNoteHtml(profile) {
  const note = text(profile && profile.legal_note);
  if (!note) return '';
  const src = text(profile.legal_note_source);
  const link = src ? ' <a href="' + esc(src) + '" target="_blank" rel="noopener">Source</a>' : '';
  return '<p data-legal-note="1">' + esc(note) + link + '</p>';
}

function manufacturerHtml(profile) {
  if (!profile || typeof profile !== 'object') return '';
  const description = text(profile.short_description);
  const note = legalNoteHtml(profile);
  const body = table([
    ['City', profile.city],
    ['Product types', profile.product_types],
    ['kVA/MVA range', profile.kva_range],
    ['Maximum voltage', voltage(profile.max_voltage_kv)],
    ['Cooling', profile.cooling_types],
    ['Export markets', profile.export_markets],
    ['Standards', profile.standards],
    ['Plants', profile.plants],
    ['Certifications', profile.certifications],
    ['Founded', profile.founded_year]
  ]);
  if (!description && !body && !note) return '';
  return '<h2>Stated on the company site</h2>' +
    (description ? '<p>' + esc(description) + '</p>' : '') +
    note +
    body +
    '<p style="font-size:.72rem;color:var(--muted)">These lines are stated on the company site.</p>';
}

function accessoryRows(row) {
  if (!row) return '';
  return table([
    ['Product types', row.product_types],
    ['kVA/MVA range', row.kva_range],
    ['Cooling', row.cooling_types],
    ['Export markets', row.export_markets]
  ]).replace(/^<table class="tbl"><tbody>/, '').replace(/<\/tbody><\/table>$/, '');
}

function extraFacts(row) {
  if (!row) return '';
  const desc = text(row.description) + ' ' + text(row.short_description);
  const bits = [];
  function add(label, value) {
    const v = text(value);
    if (!v || v === '—' || v === '-' || v === '–') return;
    if (desc.indexOf(v) !== -1) return;
    bits.push(label + ' ' + v);
  }
  const year = text(row.founded_year);
  if (year && year !== '—' && year !== '-' && desc.indexOf(year) === -1) bits.push('Founded ' + year);
  add('Standards:', row.standards);
  add('Certifications:', row.certifications);
  add('Scope:', row.product_types);
  add('Export markets:', row.export_markets);
  if (!bits.length) return '';
  return '<p data-stated="r2">' + esc(bits.join('. ')) + '.</p>';
}

module.exports = { manufacturerHtml, accessoryRows, extraFacts, legalNoteHtml, text };
