'use strict';
/* Verified Daily Intel ↔ manufacturer profile ↔ Learn chapter map.
 * Every href is an existing route in this repo. Names are matched
 * longest-first so "Hitachi Energy India" wins over "Hitachi Energy". */

const MANUFACTURERS = [
  ['Hitachi Energy India', '/manufacturers/hitachi-energy-india/'],
  ['Hitachi Energy Finland', '/manufacturers/hitachi-energy-finland/'],
  ['Hitachi Energy', '/manufacturers/hitachi-energy/'],
  ['Siemens Energy India', '/manufacturers/siemens-energy-india/'],
  ['Siemens Energy', '/manufacturers/siemens-energy/'],
  ['HD Hyundai Electric', '/manufacturers/hd-hyundai-electric/'],
  ['GE Vernova T&D India', '/manufacturers/ge-vernova-tandd-india/'],
  ['GE Vernova', '/manufacturers/ge-vernova/'],
  ['CG Power', '/manufacturers/cg-power/'],
  ['Transformers and Rectifiers (India)', '/manufacturers/transformers-and-rectifiers-india/'],
  ['Transformers & Rectifiers (India)', '/manufacturers/transformers-and-rectifiers-india/'],
  ['Transformers & Rectifiers', '/manufacturers/transformers-and-rectifiers-india/'],
  ['TARIL', '/manufacturers/transformers-and-rectifiers-india/'],
  ['Hyosung Heavy Industries', '/manufacturers/hyosung-heavy-industries/'],
  ['Virginia Transformer', '/manufacturers/virginia-transformer-corp/'],
  ['SGB-SMIT', '/manufacturers/sgb-smit-group/'],
  ['Schneider Electric', '/manufacturers/schneider-electric/'],
  ['Mitsubishi Electric', '/manufacturers/mitsubishi-electric/'],
  ['Wilson Power Solutions', '/manufacturers/wilson-power-solutions/'],
  ['SPX Transformer Solutions', '/manufacturers/spx-transformer-solutions/'],
  ['WEG', '/manufacturers/weg/']
];

const CHAPTERS = [
  [/\bbushings?\b/i, '/learn/design/chapter-21/', 'Chapter 21 — Bushings'],
  [/\b(oltc|tap[- ]changers?)\b/i, '/learn/design/chapter-22/', 'Chapter 22 — Tap-Changers'],
  [/\b(hvdc|converter transformers?|autotransformers?)\b/i, '/learn/design/chapter-15/', 'Chapter 15 — Special Types'],
  [/\b(onan|onaf|cooling|temperature[- ]rise)\b/i, '/learn/design/chapter-6/', 'Chapter 6 — Thermal & Cooling Design'],
  [/\b(dga|dissolved[- ]gas|factory acceptance|\bfat\b|routine tests?)\b/i, '/learn/design/chapter-11/', 'Chapter 11 — Testing & Type Tests'],
  [/\b(crgo|core steel|electrical steel)\b/i, '/learn/design/chapter-3/', 'Chapter 3 — Core Design & CRGO'],
  [/\b(tender|procurement|award)\b/i, '/learn/design/chapter-18/', 'Chapter 18 — Procurement & Tendering'],
  [/\b(inrush|buchholz|protection relays?)\b/i, '/learn/design/chapter-17/', 'Chapter 17 — Protection']
];

function escapeRegExp(s) {
  return String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function matchManufacturers(text) {
  const hay = String(text || '');
  const found = [];
  const seen = {};
  MANUFACTURERS.forEach(function (row) {
    const re = new RegExp('\\b' + escapeRegExp(row[0]) + '\\b', 'i');
    if (re.test(hay) && !seen[row[1]]) {
      seen[row[1]] = true;
      found.push({ name: row[0], href: row[1] });
    }
  });
  return found.filter(function (row) {
    return !found.some(function (other) {
      return other.name.length > row.name.length && other.name.toLowerCase().indexOf(row.name.toLowerCase()) === 0;
    });
  });
}

function matchChapter(text) {
  const hay = String(text || '');
  for (let i = 0; i < CHAPTERS.length; i++) {
    if (CHAPTERS[i][0].test(hay)) {
      return { href: CHAPTERS[i][1], label: CHAPTERS[i][2] };
    }
  }
  return { href: '/learn.html', label: 'Learning hub' };
}

function relatedLinks(text) {
  const links = [];
  matchManufacturers(text).slice(0, 3).forEach(function (m) {
    links.push({ href: m.href, label: m.name + ' manufacturer profile' });
  });
  const chapter = matchChapter(text);
  links.push({ href: chapter.href, label: chapter.label });
  links.push({ href: '/intel.html', label: 'Daily Intel' });
  return links;
}

module.exports = {
  MANUFACTURERS: MANUFACTURERS,
  CHAPTERS: CHAPTERS,
  matchManufacturers: matchManufacturers,
  matchChapter: matchChapter,
  relatedLinks: relatedLinks
};
