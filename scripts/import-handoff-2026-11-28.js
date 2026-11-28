#!/usr/bin/env node
/* Owner-approved 28 Nov 2026 handoff: thin-profile fields, new section
 * listings, and upcoming event stands. Notes text is never published.
 */
'use strict';
const fs = require('fs');
const path = require('path');
const { resolveCountry } = require('../lib/country-codes');
const stated = require('../lib/stated-profile');
const { compactName, hostOf } = require('../lib/directory-records');
const { accessoryPublicSlug } = require('../lib/accessory-slug');

const ROOT = path.join(__dirname, '..');
const HANDOFF = '/cursor/stores/bot/tp-handoff-2026-11-28';
const DAY = '2026-11-28';

function read(rel) { return fs.readFileSync(path.join(ROOT, rel), 'utf8'); }
function writeJson(rel, obj) {
  const file = path.join(ROOT, rel);
  const raw = fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : '\n';
  fs.writeFileSync(file, JSON.stringify(obj, null, 2) + (raw.endsWith('\n') ? '\n' : ''));
}
function parseCsv(text) {
  const rows = [];
  let row = [];
  let cur = '';
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"') {
        if (text[i + 1] === '"') { cur += '"'; i++; }
        else quoted = false;
      } else cur += c;
    } else if (c === '"') quoted = true;
    else if (c === ',') { row.push(cur); cur = ''; }
    else if (c === '\n') { row.push(cur); rows.push(row); row = []; cur = ''; }
    else if (c !== '\r') cur += c;
  }
  if (cur.length || row.length) { row.push(cur); rows.push(row); }
  const headers = rows.shift() || [];
  return rows.filter(function (cells) { return cells.some(Boolean); }).map(function (cells) {
    const obj = {};
    headers.forEach(function (header, index) { obj[header] = cells[index] || ''; });
    return obj;
  });
}
function csv(name) { return parseCsv(fs.readFileSync(path.join(HANDOFF, name), 'utf8')); }
function slugify(value) {
  const map = { ş: 's', ğ: 'g', ı: 'i', ö: 'o', ü: 'u', ç: 'c', ñ: 'n', ń: 'n', ł: 'l', ó: 'o', ą: 'a', ę: 'e', ś: 's', ź: 'z', ż: 'z', Ş: 's', Ğ: 'g', İ: 'i', Ö: 'o', Ü: 'u', Ç: 'c' };
  return String(value || '').replace(/[şğışöüçñńłóąęśźżŞĞİÖÜÇ]/g, function (ch) { return map[ch] || ch; })
    .normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
    .replace(/&/g, ' and ').replace(/['’´]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/-+/g, '-').replace(/^-|-$/g, '');
}
function clean(value) { return String(value || '').replace(/\s+/g, ' ').trim(); }
function blankPlace(value) { return !clean(value) || /^[\u2010-\u2015\-]+$/.test(clean(value)); }
function forbidden(value) {
  return /\bDubai\b|United Arab Emirates|\bUAE\b|\bElin\b|transformer-magazine\.com|merit-media\.com/i.test(String(value || ''));
}
function splitList(value) {
  return clean(value).split(';').map(function (item) { return item.trim(); }).filter(Boolean);
}
function profilePath(url) {
  const match = String(url || '').match(/transformerpath\.com\/([^?#]+)/i);
  if (!match) return null;
  const parts = match[1].split('/').filter(Boolean);
  if (parts.length < 2) return null;
  return { section: parts[0], slug: parts[1] };
}
function splitState(state) {
  const text = clean(state);
  const match = text.match(/^(.*?)\s*\(([^)]+)\)\s*$/);
  if (match && clean(match[2])) return { state: clean(match[1]), city: clean(match[2]) };
  return { state: text, city: 'unknown' };
}
function canonicalCountry(name) {
  const resolved = resolveCountry(name);
  return resolved.ok && !resolved.regional ? resolved.name : '';
}

const report = {
  enriched: [], moved: [], unlisted: [], tagged: [], countryFixed: [],
  enrichSkipped: [], added: [], addSkipped: [], standsAdded: 0, standsSkipped: [],
  redirects: []
};

const manufacturers = JSON.parse(read('data/manufacturers.json'));
const intel = JSON.parse(read('data/manufacturer-intel.json'));
const accessories = JSON.parse(read('data/accessories.json'));
const services = JSON.parse(read('data/services.json'));
const labs = JSON.parse(read('data/laboratories.json'));
const logistics = JSON.parse(read('data/logistics.json'));
const education = JSON.parse(read('data/education.json'));
const epc = JSON.parse(read('data/epc-contractors.json'));
const monitoring = JSON.parse(read('data/monitoring-software.json'));
const manifest = JSON.parse(read('data/directory-batch-manifest.json'));

const intelBySlug = {};
(intel.companies || []).forEach(function (row) { if (row.slug) intelBySlug[row.slug] = row; });

function findMaker(name) {
  const key = compactName(name);
  for (let g = 0; g < manufacturers.length; g++) {
    const makers = manufacturers[g].makers || [];
    for (let i = 0; i < makers.length; i++) {
      if (compactName(makers[i][0]) === key) return { group: manufacturers[g], index: i, row: makers[i] };
    }
  }
  return null;
}
function ensureGroup(country) {
  let group = manufacturers.find(function (item) { return item.country === country; });
  if (group) return group;
  const sample = manufacturers.find(function (item) { return item.region && item.flag; }) || {};
  group = { country: country, region: sample.region || '', flag: '', makers: [] };
  manufacturers.push(group);
  return group;
}
function moveMaker(name, country) {
  const found = findMaker(name);
  if (!found) return false;
  const dest = ensureGroup(country);
  if (found.group === dest) {
    return true;
  }
  found.group.makers.splice(found.index, 1);
  dest.makers.push(found.row);
  const rec = intel.companies.find(function (row) { return compactName(row.name) === compactName(name); });
  if (rec) rec.country = country;
  return true;
}
function addType(row, code) {
  const types = String(row[3] || '').split(',').map(function (item) { return item.trim(); }).filter(Boolean);
  if (types.indexOf(code) >= 0) return;
  types.push(code);
  row[3] = types.join(',');
}
function patchHtml(file, block, extra) {
  if (!fs.existsSync(file)) return false;
  let html = fs.readFileSync(file, 'utf8');
  if (block && html.indexOf('Stated on the company site') < 0 && html.indexOf(block.slice(0, 24)) < 0) {
    const anchor = html.indexOf('<h2>Markets</h2>');
    const upcoming = html.indexOf('<h2 data-upcoming-as-of=');
    const at = anchor >= 0 ? anchor : upcoming;
    if (at >= 0) html = html.slice(0, at) + block + html.slice(at);
  }
  if (extra && html.indexOf(extra) < 0) {
    const anchor = html.indexOf('<h2>Markets</h2>');
    if (anchor >= 0) html = html.slice(0, anchor) + extra + html.slice(anchor);
  }
  fs.writeFileSync(file, html);
  return true;
}
function addRedirect(from, to) {
  const tomlPath = path.join(ROOT, 'netlify.toml');
  let toml = fs.readFileSync(tomlPath, 'utf8');
  [from, from.replace(/\/$/, '')].forEach(function (source) {
    if (toml.indexOf('from = "' + source + '"') >= 0) return;
    const block = '\n[[redirects]]\n  from = "' + source + '"\n  to = "' + to + '"\n  status = 301\n  force = true\n';
    const marker = '# BEGIN retired-url-redirects\n';
    const at = toml.indexOf(marker);
    if (at < 0) throw new Error('redirect marker missing');
    toml = toml.slice(0, at + marker.length) + block + toml.slice(at + marker.length);
    report.redirects.push(source + ' -> ' + to);
  });
  fs.writeFileSync(tomlPath, toml);
}
function findAccessory(slug) {
  return accessories.suppliers.find(function (row) {
    return row.slug === slug || accessoryPublicSlug(row) === slug;
  });
}
function dropAccessory(slug) {
  const before = accessories.suppliers.length;
  accessories.suppliers = accessories.suppliers.filter(function (row) {
    return row.slug !== slug && accessoryPublicSlug(row) !== slug;
  });
  fs.rmSync(path.join(ROOT, 'accessories', slug), { recursive: true, force: true });
  return accessories.suppliers.length < before;
}

const hosts = new Set();
const names = new Set();
function remember(name, website) {
  const key = compactName(name);
  if (key) names.add(key);
  const host = hostOf(website);
  if (host) hosts.add(host);
}
manufacturers.forEach(function (group) {
  (group.makers || []).forEach(function (row) { remember(row[0], row[2]); });
});
accessories.suppliers.forEach(function (row) { remember(row.name, row.website); });
services.services.forEach(function (row) { remember(row.company_name, row.website); });
labs.laboratories.forEach(function (row) { remember(row.name, row.website); });
logistics.companies.forEach(function (row) { remember(row.company_name, row.website); });
education.providers.forEach(function (row) { remember(row.provider_name, row.website); });
epc.companies.forEach(function (row) { remember(row.name, row.website); });
monitoring.companies.forEach(function (row) { remember(row.name, row.website); });

function known(name, website) {
  if (names.has(compactName(name))) return 'name';
  const host = hostOf(website);
  if (host && hosts.has(host)) return 'domain';
  return '';
}

const TYPE_CODE = { power: 'PT', distribution: 'DT', 'dry-type': 'DRY', dry: 'DRY' };
function typeCodes(value) {
  const codes = [];
  splitList(value).forEach(function (token) {
    const code = TYPE_CODE[token.toLowerCase()];
    if (code && codes.indexOf(code) < 0) codes.push(code);
  });
  return codes;
}

const enrichRows = csv('enrich-thin-2026-11-28.csv');
const LEAVE = { 'ctm magnetics': 1, 'altran corporation': 1, 'electronetics llc': 1, 'mag-tran': 1, 'henan future new material': 1 };
const INSTRUMENT = { 'metelx technologies': 1, 'ritz instrument transformers': 1, 'i current transformer': 1, eleq: 1, 'pfiffner group': 1 };

enrichRows.forEach(function (row) {
  const notes = clean(row.notes);
  const key = row.company.toLowerCase();
  const profile = profilePath(row.tp_url);
  if (LEAVE[key] || key.indexOf('henan future') === 0) {
    report.enrichSkipped.push(row.company + ': left unchanged');
    return;
  }
  if (INSTRUMENT[key] && profile) {
    const maker = findMaker(row.company);
    if (maker) {
      addType(maker.row, 'IT');
      patchHtml(path.join(ROOT, profile.section, profile.slug, 'index.html'), '', '<p>Product types on file: instrument transformers.</p>');
      report.tagged.push(row.company);
    } else report.enrichSkipped.push(row.company + ': instrument tag, census row not found');
  }
  if (key === 'wishpower') {
    if (moveMaker(row.company, 'China')) report.countryFixed.push('WishPower -> China');
    else report.enrichSkipped.push('WishPower: country row not found');
  }
  if (key.indexOf('pearl electric') === 0) {
    if (moveMaker(row.company, 'China')) report.countryFixed.push('Pearl Electric -> China');
    else report.enrichSkipped.push('Pearl Electric: country row not found');
  }
  if (key.indexOf('pfiffner') === 0) {
    if (moveMaker(row.company, 'Switzerland')) report.countryFixed.push('PFIFFNER -> Switzerland');
    else report.enrichSkipped.push('PFIFFNER: country row not found');
  }
  if (notes) {
    if (!INSTRUMENT[key] && key !== 'wishpower' && key.indexOf('pearl electric') !== 0 && key.indexOf('pfiffner') !== 0) {
      report.enrichSkipped.push(row.company + ': ' + notes);
    }
    return;
  }
  if (!profile || !fs.existsSync(path.join(ROOT, profile.section, profile.slug, 'index.html'))) {
    report.enrichSkipped.push(row.company + ': profile not on disk');
    return;
  }
  const fields = {};
  if (!blankPlace(row.city) && !forbidden(row.city)) fields.city = clean(row.city);
  if (clean(row.product_types) && !forbidden(row.product_types)) fields.product_types = clean(row.product_types);
  if (profile.section === 'manufacturers') {
    ['kva_range', 'max_voltage_kv', 'cooling_types', 'export_markets', 'founded_year', 'short_description'].forEach(function (name) {
      if (clean(row[name]) && !forbidden(row[name])) fields[name] = clean(row[name]);
    });
    const certs = splitList(row.certifications).filter(function (item) { return !forbidden(item); });
    if (certs.length) fields.certifications = certs;
    const maker = findMaker(row.company);
    if (maker) {
      if (fields.city && blankPlace(maker.row[1])) maker.row[1] = fields.city;
      typeCodes(fields.product_types).forEach(function (code) { addType(maker.row, code); });
      if (fields.founded_year && /^\d{4}$/.test(fields.founded_year) && !maker.row[5]) {
        if (maker.row.length < 5) maker.row[4] = maker.row[4] || '';
        maker.row[5] = fields.founded_year;
      }
    }
    const rec = intelBySlug[profile.slug];
    if (rec) {
      rec.stated_profile = fields;
      if (fields.city && rec.factories && rec.factories[0] && blankPlace(rec.factories[0].city)) rec.factories[0].city = fields.city;
      const drop = [];
      if (fields.product_types) drop.push('Classified transformer product types');
      if (fields.max_voltage_kv) drop.push('Maximum voltage rating');
      if (fields.kva_range) drop.push('Maximum unit MVA / rating');
      if (fields.certifications) drop.push('Standards compliance (IEC/IEEE) & ISO certifications');
      if (rec.missing_fields) rec.missing_fields = rec.missing_fields.filter(function (item) { return drop.indexOf(item) < 0; });
    }
    patchHtml(path.join(ROOT, 'manufacturers', profile.slug, 'index.html'), stated.manufacturerHtml(fields), '');
    report.enriched.push(row.company);
    return;
  }
  if (profile.section === 'accessories') {
    const supplier = findAccessory(profile.slug);
    if (!supplier) {
      report.enrichSkipped.push(row.company + ': accessory record missing');
      return;
    }
    if (fields.city && blankPlace(supplier.city)) supplier.city = fields.city;
    if (fields.product_types) supplier.product_types = fields.product_types;
    ['kva_range', 'cooling_types', 'export_markets'].forEach(function (name) {
      if (clean(row[name]) && !forbidden(row[name])) supplier[name] = clean(row[name]);
    });
    report.enriched.push(row.company);
  }
});

function scrub(value) {
  return String(value || '')
    .replace(/United Arab Emirates/gi, 'GCC')
    .replace(/\bUAE\b/g, 'GCC')
    .replace(/\bDubai\b/gi, 'GCC');
}
function takeAccessory(slug) {
  const row = accessories.suppliers.find(function (item) { return item.slug === slug; });
  if (!row) return null;
  dropAccessory(slug);
  return row;
}

const moves = [
  { slug: 'dilo-armaturen-und-anlagen-gmbh', action: 'unlist' },
  { slug: 'mars-energo-llc', action: 'unlist' },
  { slug: 'optics11-b-v', action: 'monitoring' },
  { slug: 'prime-electrical-contracting-co-llc', action: 'epc' },
  { slug: 'emc-electromechanical-co-llc', action: 'services' }
];
const movedTo = {};
moves.forEach(function (move) {
  const row = findAccessory(move.slug);
  if (!row) {
    report.enrichSkipped.push(move.slug + ': not in accessories');
    return;
  }
  if (move.action === 'unlist') {
    dropAccessory(move.slug);
    addRedirect('/accessories/' + move.slug + '/', '/accessories.html');
    report.unlisted.push(row.name);
    return;
  }
  const description = scrub(row.description || '');
  const country = canonicalCountry(row.country) || clean(row.country);
  if (move.action === 'monitoring') {
    monitoring.companies.push({
      id: move.slug,
      name: row.name,
      slug: move.slug,
      country: country,
      state: blankPlace(row.state) ? '' : row.state,
      website: row.website,
      category: (row.categories || []).filter(Boolean).join(', '),
      description: description,
      source: row.website,
      last_verified: DAY,
      directory_publish: true
    });
    report.moved.push(row.name + ' -> monitoring');
  } else if (move.action === 'epc') {
    epc.companies.push({
      id: move.slug,
      name: row.name,
      slug: move.slug,
      country: country,
      state: '',
      website: row.website,
      category: 'Electrical contractor',
      description: description,
      source: row.website,
      last_verified: DAY,
      directory_publish: true
    });
    report.moved.push(row.name + ' -> epc');
  } else if (move.action === 'services') {
    services.services.push({
      id: 'srv:' + move.slug,
      company_name: row.name,
      country: country,
      state_province: '',
      city: 'unknown',
      website: row.website,
      service_types: ['Electrical contractor'],
      description: description,
      verification_status: 'Unclaimed',
      verification_date: DAY,
      verification_source: row.website,
      profile_page: false,
      directory_publish: false
    });
    report.moved.push(row.name + ' -> services');
  }
  dropAccessory(move.slug);
  movedTo[move.slug] = move.action === 'services' ? 'services' : move.action;
  const dest = move.action === 'services' ? '/services.html' : (move.action === 'epc' ? '/epc/' : '/monitoring/') + move.slug + '/';
  addRedirect('/accessories/' + move.slug + '/', dest);
  manifest.pages[(move.action === 'services' ? 'services/' : move.action + '/') + move.slug + '/index.html'] = DAY;
});

const sectionFile = {
  'test-labs': 'laboratories',
  'Heavy-haul transformer logistics': 'logistics',
  'EPC contractors / substation builders': 'epc',
  'Transformer training providers': 'education'
};
csv('handoff-thin-sections-2026-11-28.csv').forEach(function (row) {
  const section = sectionFile[row.vertical];
  if (!section) {
    report.addSkipped.push(row.company + ': unknown vertical');
    return;
  }
  if (forbidden(row.company + ' ' + row.short_description + ' ' + row.website)) {
    report.addSkipped.push(row.company + ': description or site is outside the publishing rules');
    return;
  }
  const why = known(row.company, row.website);
  if (why) {
    report.addSkipped.push(row.company + ': existing ' + why);
    return;
  }
  const country = canonicalCountry(row.country);
  if (!country) {
    report.addSkipped.push(row.company + ': country not recognised');
    return;
  }
  const place = splitState(row.state);
  if (forbidden(place.city) || forbidden(place.state)) {
    place.city = 'unknown';
    place.state = '';
  }
  const slug = slugify(row.company);
  const description = clean(row.short_description);
  const website = clean(row.website);
  const category = clean(row.type_or_category);
  if (section === 'laboratories') {
    labs.laboratories.push({
      id: 'lab:' + slug,
      name: row.company,
      country: country,
      city: place.city,
      website: website,
      third_party_independent: false,
      max_voltage_kv: null,
      short_circuit_capacity: '',
      capabilities: {
        lightning_impulse: null, switching_impulse: null, partial_discharge: null,
        temperature_rise: null, short_circuit: null, sound_level: null,
        dielectric_withstand: null, oil_testing: null, materials_testing: null, sfra: null
      },
      description: description,
      last_verified: DAY,
      source: website,
      profile_page: true,
      directory_publish: true
    });
  } else if (section === 'logistics') {
    logistics.companies.push({
      id: 'log:' + slug,
      company_name: row.company,
      country: country,
      state_province: place.state,
      city: place.city,
      website: website,
      transport_modes: category ? [category] : [],
      description: description,
      verification_status: 'Unclaimed',
      verification_date: DAY,
      verification_source: website,
      profile_page: true,
      directory_publish: true
    });
  } else if (section === 'epc') {
    epc.companies.push({
      id: slug,
      name: row.company,
      slug: slug,
      country: country,
      state: place.state,
      website: website,
      category: category,
      description: description,
      source: website,
      last_verified: DAY,
      directory_publish: true
    });
  } else {
    education.providers.push({
      id: 'edu:' + slug,
      provider_name: row.company,
      country: country,
      state_province: place.state,
      city: place.city,
      website: website,
      course_types: category ? [category] : [],
      description: description,
      verification_status: 'Unclaimed',
      verification_date: DAY,
      verification_source: website,
      profile_page: true,
      directory_publish: true
    });
  }
  remember(row.company, website);
  const rel = section + '/' + slug + '/index.html';
  manifest.pages[rel] = DAY;
  report.added.push(section + ': ' + row.company);
});
labs.total_laboratories = labs.laboratories.length;

const KEEP_EVENTS = {
  'IEEE PES T&D 2028': {
    id: 'ieee-pes-td-2028',
    series: 'ieee-pes-td',
    name: 'IEEE PES T&D',
    year: 2028,
    start: '2028-04-24',
    end: '2028-04-27',
    timezone: 'America/New_York',
    city: 'Atlanta',
    country: 'USA',
    region: 'Americas'
  },
  'POWERGEN International 2027': {
    id: 'powergen-international-2027',
    series: 'powergen-international',
    name: 'POWERGEN International',
    year: 2027,
    start: '2027-01-18',
    end: '2027-01-21',
    timezone: 'America/Denver',
    city: 'Salt Lake City',
    country: 'USA',
    region: 'Americas'
  },
  'The smarter E Europe 2027 — EM-Power Europe': {
    id: 'em-power-europe-2027',
    series: 'em-power-europe',
    name: 'EM-Power Europe',
    year: 2027,
    start: '2027-06-08',
    end: '2027-06-10',
    timezone: 'Europe/Berlin',
    city: 'Munich',
    country: 'Germany',
    region: 'Europe',
    create: true
  },
  'The smarter E Europe 2027 — Intersolar Europe': {
    id: 'intersolar-europe-2027',
    series: 'intersolar-europe',
    name: 'Intersolar Europe',
    year: 2027,
    start: '2027-06-08',
    end: '2027-06-10',
    timezone: 'Europe/Berlin',
    city: 'Munich',
    country: 'Germany',
    region: 'Europe',
    create: true
  },
  'The smarter E Europe 2027 — ees Europe': {
    id: 'ees-europe-2027',
    series: 'ees-europe',
    name: 'ees Europe',
    year: 2027,
    start: '2027-06-08',
    end: '2027-06-10',
    timezone: 'Europe/Berlin',
    city: 'Munich',
    country: 'Germany',
    region: 'Europe',
    create: true
  }
};
const SKIP_EVENTS = { 'CWIEME Shanghai 2026': 1, 'ENERGETAB 2026': 1, 'Enlit Europe 2026': 1 };

const badges = JSON.parse(read('data/event-badges.json'));
const badgeBySlug = {};
(badges.companies || []).forEach(function (row) { badgeBySlug[row.slug] = row; });
const directory = JSON.parse(read('data/event-directory.json'));
directory.sections = directory.sections || {};
const events = JSON.parse(read('data/events.json'));
const eventIds = {};
events.forEach(function (event) { eventIds[event.id] = event; });

Object.keys(KEEP_EVENTS).forEach(function (label) {
  const spec = KEEP_EVENTS[label];
  if (!badges.events.some(function (event) { return event.slug === spec.id; })) {
    badges.events.push({
      slug: spec.id,
      series: spec.series,
      name: spec.name,
      year: spec.year,
      past_name: spec.name + ' ' + spec.year,
      start: spec.start,
      end: spec.end,
      timezone: spec.timezone,
      url: '/events/' + spec.id + '/',
      source_url: spec.id.indexOf('smarter') >= 0 || spec.series.indexOf('europe') >= 0 ? 'https://www.thesmartere.de/' : (spec.id.indexOf('powergen') >= 0 ? 'https://www.powergen.com/' : 'https://ieeet-d.org/'),
      source_note: spec.name + ' ' + spec.year + ', ' + spec.start + ' to ' + spec.end + ' in ' + spec.city + '. History cites each exhibitor source.'
    });
  }
  if (spec.create && !eventIds[spec.id]) {
    const description = spec.name + ' 2027, 8–10 June 2027 in ' + spec.city + '. Part of The smarter E Europe.';
    events.push({
      id: spec.id,
      series_slug: spec.series,
      edition_label: null,
      name: spec.name + ' 2027',
      type: 'exhibition',
      start: spec.start,
      end: spec.end,
      date_status: 'CONFIRMED',
      venue: null,
      city: spec.city,
      country: spec.country,
      region: spec.region,
      organiser: null,
      official_url: 'https://www.thesmartere.de/',
      source_url: 'https://www.thesmartere.de/',
      source_checked_at: DAY,
      relevance_tier: 'HIGH',
      relevance_reason: description,
      description: description,
      research_status: null,
      stats: { exhibitors: null, visitors: null, area_sqm: null, countries: null, speakers: null },
      key_exhibitors: null,
      programme: null,
      deadlines: null,
      registration: null,
      markets: ['germany'],
      intel_links: null,
      lifecycle_status: 'CONFIRMED_UPCOMING',
      attendance: 'offline',
      n: spec.name + ' 2027',
      s: spec.start,
      e: spec.end,
      c: spec.city,
      co: spec.country,
      r: spec.region,
      v: '',
      u: 'https://www.thesmartere.de/',
      d: description
    });
  }
  if (!directory.sections[spec.id]) {
    directory.sections[spec.id] = {
      section: 'Exhibiting at ' + spec.name + ' ' + spec.year,
      source_url: spec.series.indexOf('powergen') >= 0 ? 'https://pg2027.mapyourshow.com/' : (spec.series.indexOf('ieee') >= 0 ? 'https://td28.mapyourshow.com/' : 'https://www.thesmartere.de/'),
      entries: []
    };
  }
});

csv('event-stands-2026-11-28.csv').forEach(function (row) {
  if (SKIP_EVENTS[row.event]) {
    report.standsSkipped.push(row.company + ' @ ' + row.event);
    return;
  }
  const spec = KEEP_EVENTS[row.event];
  if (!spec) {
    report.standsSkipped.push(row.company + ' @ ' + row.event + ': event not in this batch');
    return;
  }
  const profile = profilePath(row.tp_url);
  if (!profile) {
    report.standsSkipped.push(row.company + ': profile missing');
    return;
  }
  if (movedTo[profile.slug]) {
    profile.section = movedTo[profile.slug];
  } else if (!fs.existsSync(path.join(ROOT, profile.section, profile.slug, 'index.html'))) {
    report.standsSkipped.push(row.company + ': profile missing');
    return;
  }
  if (forbidden(row.source_url) || !/^https:\/\//.test(row.source_url)) {
    report.standsSkipped.push(row.company + ': source missing');
    return;
  }
  let company = badgeBySlug[profile.slug];
  if (!company) {
    company = { slug: profile.slug, name: row.company, history: [] };
    badges.companies.push(company);
    badgeBySlug[profile.slug] = company;
  }
  const already = (company.history || []).some(function (entry) { return entry.event === spec.id; });
  if (!already) {
    const entry = { event: spec.id, year: spec.year, source: clean(row.source_url) };
    if (clean(row.stand)) entry.stand = clean(row.stand);
    company.history.push(entry);
  }
  const section = directory.sections[spec.id];
  const listed = section.entries.some(function (entry) { return entry.slug === profile.slug; });
  if (!listed) {
    const entry = {
      name: row.company,
      slug: profile.slug,
      directory: profile.section,
      href: '/' + profile.section + '/' + profile.slug + '/'
    };
    if (clean(row.stand)) entry.booth = clean(row.stand);
    section.entries.push(entry);
  }
  report.standsAdded++;
});

writeJson('data/manufacturers.json', manufacturers);
writeJson('data/manufacturer-intel.json', intel);
writeJson('data/accessories.json', accessories);
writeJson('data/services.json', services);
writeJson('data/laboratories.json', labs);
writeJson('data/logistics.json', logistics);
writeJson('data/education.json', education);
writeJson('data/epc-contractors.json', epc);
writeJson('data/monitoring-software.json', monitoring);
writeJson('data/directory-batch-manifest.json', manifest);
writeJson('data/event-badges.json', badges);
writeJson('data/event-directory.json', directory);
writeJson('data/events.json', events);

const editionBlock = Object.keys(KEEP_EVENTS).filter(function (label) { return KEEP_EVENTS[label].create; }).map(function (label) {
  const spec = KEEP_EVENTS[label];
  const description = spec.name + ' 2027, 8–10 June 2027 in ' + spec.city + '. Part of The smarter E Europe.';
  return {
    id: spec.id, series_slug: spec.series, edition_label: null, name: spec.name + ' 2027', type: 'exhibition',
    start: spec.start, end: spec.end, date_status: 'CONFIRMED', venue: null, city: spec.city, country: spec.country,
    region: spec.region, organiser: null, official_url: 'https://www.thesmartere.de/', source_url: 'https://www.thesmartere.de/',
    source_checked_at: DAY, relevance_tier: 'HIGH', relevance_reason: description, description: description,
    research_status: null, stats: { exhibitors: null, visitors: null, area_sqm: null, countries: null, speakers: null },
    key_exhibitors: null, programme: null, deadlines: null, registration: null, markets: ['germany'], intel_links: null,
    lifecycle_status: 'CONFIRMED_UPCOMING', attendance: 'offline', n: spec.name + ' 2027', s: spec.start, e: spec.end,
    c: spec.city, co: spec.country, r: spec.region, v: '', u: 'https://www.thesmartere.de/', d: description,
    status_reason: 'confirmed future start date'
  };
});
let canon = read('data/events-canonical.json');
if (canon.indexOf('"id": "em-power-europe-2027"') < 0) {
  const insert = editionBlock.map(function (edition) { return JSON.stringify(edition, null, 2).replace(/^/gm, '    ').replace(/^    /, '    '); }).join(',\n');
  canon = canon.replace('\n  ],\n  "series": [', ',\n' + insert + '\n  ],\n  "series": [');
  const series = editionBlock.map(function (edition) {
    return '    {\n      "series_slug": "' + edition.series_slug + '",\n      "edition_ids": [\n        "' + edition.id + '"\n      ]\n    }';
  }).join(',\n');
  canon = canon.replace('\n  ],\n  "possible_duplicates": []', ',\n' + series + '\n  ],\n  "possible_duplicates": []');
  fs.writeFileSync(path.join(ROOT, 'data/events-canonical.json'), canon);
}

fs.writeFileSync('/tmp/handoff-report.json', JSON.stringify(report, null, 2));
console.log(JSON.stringify({
  enriched: report.enriched.length,
  moved: report.moved.length,
  unlisted: report.unlisted.length,
  tagged: report.tagged.length,
  countryFixed: report.countryFixed.length,
  enrichSkipped: report.enrichSkipped.length,
  added: report.added.length,
  addSkipped: report.addSkipped.length,
  standsAdded: report.standsAdded,
  standsSkipped: report.standsSkipped.length,
  redirects: report.redirects.length
}, null, 2));
