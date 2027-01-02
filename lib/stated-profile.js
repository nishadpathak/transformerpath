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

function legalSources(profile) {
  const rows = [];
  if (profile && Array.isArray(profile.legal_note_sources)) {
    profile.legal_note_sources.forEach(function (row) {
      if (row && row.url) rows.push({ label: text(row.label) || 'Source', url: text(row.url) });
    });
  }
  if (!rows.length && profile && text(profile.legal_note_source)) {
    rows.push({ label: 'Source', url: text(profile.legal_note_source) });
  }
  return rows;
}

function legalNoteHtml(profile) {
  const note = text(profile && profile.legal_note);
  if (!note) return '';
  const links = legalSources(profile).map(function (row) {
    return ' <a href="' + esc(row.url) + '" target="_blank" rel="noopener">' + esc(row.label) + '</a>';
  }).join('');
  return '<p data-legal-note="1">' + esc(note) + links + '</p>';
}

function contactHtml(profile) {
  const email = text(profile && profile.contact_email);
  const phone = text(profile && profile.phone);
  const bits = [];
  if (/^[^@\s<>"']+@[^@\s<>"']+\.[a-z]{2,}$/i.test(email)) bits.push('Email: <a href="mailto:' + esc(email) + '">' + esc(email) + '</a>');
  if (/^\+?[0-9 ()-]{7,}$/.test(phone)) bits.push('Phone: <a href="tel:' + esc(phone.replace(/[^+0-9]/g, '')) + '">' + esc(phone) + '</a>');
  return bits.length ? '<p data-company-contact="1">Published by the company. ' + bits.join(' · ') + '</p>' : '';
}

function sourceLinks(profile) {
  const list = (profile && Array.isArray(profile.enrich_sources) ? profile.enrich_sources : []).filter(function (u) { return /^https:\/\//.test(u); });
  if (!list.length) return '';
  return '<p style="font-size:.78rem">Sources: ' + list.map(function (u, i) {
    return '<a href="' + esc(u) + '" target="_blank" rel="noopener nofollow">' + (i + 1) + '</a>';
  }).join(', ') + ' (checked ' + esc(text(profile.enriched_at)) + ')</p>';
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
    ['Founded', profile.founded_year],
    ['Employees', profile.employees],
    ['Factory area', profile.factory_size]
  ]);
  const contact = contactHtml(profile) + sourceLinks(profile);
  const careers = text(profile.careers_url);
  const careersHtml = /^https:\/\//.test(careers) ? '<p><a href="' + esc(careers) + '">Careers</a></p>' : '';
  if (!description && !body && !note && !careersHtml && !contact) return '';
  return '<h2>Stated on the company site</h2>' +
    (description ? '<p>' + esc(description) + '</p>' : '') +
    note +
    careersHtml +
    body +
    contact +
    '<p style="font-size:.72rem;color:var(--muted)">These lines are stated on the company site.</p>';
}

function accessoryRows(row) {
  if (!row) return '';
  return table([
    ['Product types', row.product_types],
    ['Plants', row.plants],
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

module.exports = { manufacturerHtml, accessoryRows, extraFacts, legalNoteHtml, legalSources, text };
