'use strict';
/* Individual Daily Intel item pages.
 * Selection is honest: only dated items with a substantive original
 * summary (>=40 words) get a permanent page. Thin/undated items stay
 * on intel.html only, so we do not mint hundreds of thin duplicates.
 * Dates/publisher come from the record; nothing is invented. */
const crypto = require('crypto');
const { ensureLegalFooter } = require('./legal-footer');
const { classifyEquipmentScope, scopeGrade, intelActionLinks } = require('./intel-equipment-scope');

function slugify(s) {
  return String(s || '').normalize('NFKD').replace(/[̀-ͯ]/g, '')
    .toLowerCase().replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}
function itemDate(it) {
  const d = String(it.date_iso || it.publication_date || '').slice(0, 10);
  return /^\d{4}-\d{2}-\d{2}$/.test(d) ? d : '';
}
function publisherOf(it) {
  return String(it.src || '').split('·')[0].split('[')[0].trim();
}
function selectItems(intelDoc) {
  const out = [];
  // Never mint a future-dated item page (year-only sources were once
  // encoded as 31 Dec and topped the Latest list). Dubai calendar day.
  const today = new Date(Date.now() + 4 * 60 * 60 * 1000).toISOString().slice(0, 10);
  const seenUrl = new Set();
  const seenSlug = new Set();
  Object.keys(intelDoc || {}).forEach(function (region) {
    const bucket = intelDoc[region];
    if (!bucket || !Array.isArray(bucket.items)) return;
    bucket.items.forEach(function (it) {
      const date = itemDate(it);
      const words = String(it.snippet || '').trim().split(/\s+/).filter(Boolean).length;
      if (!date || date > today || words < 40 || !it.title || !it.url) return;
      if (seenUrl.has(it.url)) return;
      seenUrl.add(it.url);
      let slug = slugify(it.title).split('-').filter(Boolean).slice(0, 10).join('-');
      if (!slug) slug = 'intel-item';
      if (seenSlug.has(date.slice(0, 7) + '/' + slug)) {
        slug += '-' + crypto.createHash('sha1').update(it.url).digest('hex').slice(0, 6);
      }
      seenSlug.add(date.slice(0, 7) + '/' + slug);
      out.push({
        region: region,
        title: it.title,
        snippet: it.snippet,
        value: it.value || '',
        src: it.src || '',
        publisher: publisherOf(it),
        url: it.url,
        lang: it.lang || 'en',
        sourceExcerpt: it.sourceExcerpt || '',
        englishTranslation: it.englishTranslation || '',
        country: it.country || '',
        evidence_grade: it.evidence_grade || '',
        equipment_scope: it.equipment_scope || '',
        transformer_scope_confirmed: it.transformer_scope_confirmed,
        source_checked_date: String(it.source_checked_date || it.checked_date || it.verified_date || '').slice(0, 10),
        date: date,
        slug: slug,
        path: '/intel/' + date.slice(0, 4) + '/' + date.slice(5, 7) + '/' + slug + '/',
        rel: 'intel/' + date.slice(0, 4) + '/' + date.slice(5, 7) + '/' + slug + '/index.html'
      });
    });
  });
  out.sort(function (a, b) { return b.date.localeCompare(a.date) || a.title.localeCompare(b.title); });
  return out;
}
function esc(s) {
  return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;')
    .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
function renderItem(it, countryHref, related) {
  related = related || {};
  const relCompanies = Array.isArray(related.companies) ? related.companies : [];
  const relItems = Array.isArray(related.items) ? related.items : [];
  const desc = String(it.snippet).replace(/\s+/g, ' ').slice(0, 155);
  const classified = classifyEquipmentScope(it);
  const grade = scopeGrade(classified);
  const links = [
    ['/intel.html', 'Daily Intel'],
    ['/intel-archive.html', 'Intel item archive'],
    ['/tenders.html', 'Transformer tenders']
  ].concat(intelActionLinks(countryHref, it.country));
  return ensureLegalFooter('<!DOCTYPE html>\n<html lang="en" data-theme="dark">\n<head>\n<meta charset="UTF-8">' +
    '<meta name="viewport" content="width=device-width, initial-scale=1.0">' +
    '<title>' + esc(it.title) + ' | TransformerPath Intel</title>' +
    '<meta name="description" content="' + esc(desc) + '">' +
    '<link rel="canonical" href="https://transformerpath.com' + it.path + '">' +
    '<meta name="tp-intel-date" content="' + it.date + '">' +
    '<meta name="tp-intel-publisher" content="' + esc(it.publisher) + '">' +
    '<meta name="tp-intel-source" content="' + esc(it.url) + '">' +
    (/^\d{4}-\d{2}-\d{2}$/.test(it.source_checked_date || '') ? '<meta name="tp-intel-checked" content="' + it.source_checked_date + '">' : '') +
    '<link rel="stylesheet" href="/style.css"><link rel="stylesheet" href="/tp-nav.css">' +
    '<link rel="icon" type="image/svg+xml" href="/brand/favicon.svg"></head>\n<body>' +
    '<a class="skip-link" href="#main">Skip to content</a>' +
    '<header><nav aria-label="Primary" style="padding:14px 20px"><a href="/">TransformerPath</a> · ' +
    '<a href="/intel.html">Daily Intel</a> · <a href="/manufacturers.html">Manufacturers</a> · ' +
    '<a href="/tenders.html">Tenders</a> · <a href="/events.html">Events</a></nav></header>' +
    '<main id="main" style="max-width:820px;margin:0 auto;padding:24px 20px 64px;overflow-wrap:anywhere">' +
    '<p><a href="/intel-archive.html">Intel archive</a> · ' + esc(it.region) + (it.country ? ' · ' + esc(it.country) : '') + '</p>' +
    '<h1>' + esc(it.title) + '</h1>' +
    '<p>Source: ' + esc(it.publisher || it.src) + ' · Source date: <time datetime="' + it.date + '">' + it.date + '</time>' +
    ' · Source-checked date: ' + (/^\d{4}-\d{2}-\d{2}$/.test(it.source_checked_date || '') ? '<time datetime="' + it.source_checked_date + '">' + it.source_checked_date + '</time>' : 'not recorded') +
    (it.evidence_grade ? ' · Evidence grade: ' + esc(it.evidence_grade) : '') + '</p>' +
    '<p><strong>Transformer scope: ' + esc(grade.grade) + ' — ' + esc(grade.label) + '.</strong> ' + esc(grade.explanation) + '</p>' +
    (it.value ? '<p><strong>Value on file:</strong> ' + esc(it.value) + '</p>' : '') +
    '<p>' + esc(it.snippet) + '</p>' +
    (it.sourceExcerpt && it.englishTranslation && /^[a-z]{2,3}(?:-[A-Za-z0-9]{2,8})*$/.test(it.lang) && it.lang !== 'en' ? '<h2>Original source excerpt</h2><blockquote lang="' + esc(it.lang) + '">' + esc(it.sourceExcerpt) + '</blockquote><p><strong>English translation:</strong> ' + esc(it.englishTranslation) + '</p>' : '') +
    '<p>TransformerPath summary of the sourced item above. Read the original before acting on it: ' +
    '<a href="' + esc(it.url) + '" target="_blank" rel="noopener">original source</a>.</p>' +
    (relCompanies.length ? '<h2>Companies in this item</h2><ul>' +
      relCompanies.map(function (c) { return '<li><a href="' + esc(c.href || ('/manufacturers/' + c.slug + '/')) + '">' + esc(c.name) + '</a></li>'; }).join('') +
      '</ul>' : '') +
    (relItems.length ? '<h2>More Intel</h2><ul>' +
      relItems.map(function (o) { return '<li><time datetime="' + o.date + '">' + o.date + '</time> <a href="' + o.path + '">' + esc(o.title) + '</a></li>'; }).join('') +
      '</ul>' : '') +
    '<h2>Related on TransformerPath</h2><ul>' +
    links.map(function (l) { return '<li><a href="' + l[0] + '">' + esc(l[1]) + '</a></li>'; }).join('') +
    '</ul></main></body>\n</html>\n');
}
function renderIndex(items) {
  const byMonth = {};
  items.forEach(function (it) {
    const m = it.date.slice(0, 7);
    (byMonth[m] = byMonth[m] || []).push(it);
  });
  const months = Object.keys(byMonth).sort().reverse();
  return ensureLegalFooter('<!DOCTYPE html>\n<html lang="en" data-theme="dark">\n<head>\n<meta charset="UTF-8">' +
    '<meta name="viewport" content="width=device-width, initial-scale=1.0">' +
    '<title>Daily Intel item archive | TransformerPath</title>' +
    '<meta name="description" content="Permanent pages for sourced TransformerPath Daily Intel items: tenders, awards, factories and grid projects, each with its source and date.">' +
    '<link rel="canonical" href="https://transformerpath.com/intel-archive.html">' +
    '<link rel="stylesheet" href="/style.css"><link rel="stylesheet" href="/tp-nav.css"></head>\n<body>' +
    '<main id="main" style="max-width:900px;margin:0 auto;padding:24px 20px 64px">' +
    '<h1>Daily Intel item archive</h1><p>' + items.length + ' sourced items with permanent pages. ' +
    'The latest briefing is on <a href="/intel.html">Daily Intel</a>.</p>' +
    months.map(function (m) {
      return '<h2>' + m + '</h2><ul>' + byMonth[m].map(function (it) {
        return '<li><time datetime="' + it.date + '">' + it.date + '</time> <a href="' + it.path + '">' + esc(it.title) + '</a></li>';
      }).join('') + '</ul>';
    }).join('') + '</main></body>\n</html>\n');
}
module.exports = { selectItems, renderItem, renderIndex, slugify, itemDate, publisherOf };
