#!/usr/bin/env node
/* 15 Dec 2026 directory push.
 * Reads the approved grow CSVs only. Evidence files prove a row is staged.
 * contact_flag and notes are never written into public JSON.
 * Outreach text, emails and phone numbers are stripped from public fields.
 */
'use strict';
const fs = require('fs');
const path = require('path');
const outreach = require('../lib/directory-outreach');
const accessorySlug = require('../lib/accessory-slug');

const ROOT = path.join(__dirname, '..');
const STORE = '/cursor/stores/bot/tp-push-2026-12-15';
const CHECKED = '2026-12-15';
const FILES = [
  'grow-2026-12-06-shows2027.csv',
  'grow-2026-12-06-combined.csv',
  'grow-2026-12-07-yohe.csv',
  'grow-2026-12-08-energycare.csv',
  'grow-2026-12-08-trafo-za.csv',
  'grow-2026-12-08-tunisia.csv',
  'grow-2026-12-10-shengqiang.csv',
  'grow-2026-12-10-tharoil.csv',
  'grow-2026-12-10-uagt.csv',
  'grow-2026-12-11-gcc.csv',
  'grow-2026-12-11-iraq.csv',
  'grow-2026-12-11-mena-ir-af.csv',
  'grow-2026-12-11-pakistan.csv',
  'grow-2026-12-11-whatsapp-components.csv',
  'grow-2026-12-12-latam.csv',
  'grow-2026-12-14-sales-prospects.csv',
  'grow-2026-12-15-dmtransformer.csv',
  'grow-2026-12-15-elints-contacted-push.csv'
];

const LEAK_SECTIONS = {
  services: 1, laboratories: 1, logistics: 1, machinery: 1,
  epc: 1, utilities: 1, monitoring: 1, education: 1
};

const CAREERS = [
  [/fohama/i, 'https://fohama.com.ar/trabajar-en-fohama'],
  [/inelpa/i, 'https://www.inelpa.com.ar/unite-equipo/'],
  [/^miron$/i, 'https://miron.com.ar/sumate/'],
  [/tadeo czerweny/i, 'https://www.tadeoczerweny.com/trabaja-con-nosotros'],
  [/blutrafos/i, 'https://blutrafos.com.br/carreira/'],
  [/romagnole/i, 'https://www.romagnole.com.br/en/carreiras/'],
  [/wise transformadores/i, 'https://www.wisetransformadores.com.br/trabalhe-conosco/'],
  [/comtrafo/i, 'https://www.comtrafo.com.br/vagas'],
  [/^itb\b/i, 'https://itb.ind.br/trabalhe-conosco'],
  [/vale transformadores/i, 'https://valetransformadores.com.br/trabalhe-conosco/'],
  [/transformadores ch/i, 'https://www.transformadores.cl/trabaje-con-nosotros/'],
  [/fyr ingenieros/i, 'https://fyringenieros.com/trabaje-con-nosotros/'],
  [/^cea\b/i, 'https://cea.com.pe/trabaja-con-nosotros/'],
  [/itesa/i, 'https://www.itesa.com.pe/trabaja-con-nosotros/'],
  [/ecuatran/i, 'https://www.ecuatran.com/trabaja-con-nosotros/'],
  [/inatra/i, 'https://inatra.com/bolsatrabajo/'],
  [/moretran/i, 'https://www.moretran.ec/trabaje-con-nosotros/']
];

function readJson(rel) { return JSON.parse(fs.readFileSync(path.join(ROOT, rel), 'utf8')); }
function writeJson(rel, doc) { fs.writeFileSync(path.join(ROOT, rel), JSON.stringify(doc, null, 2) + '\n'); }

function parseCsv(text) {
  const rows = [];
  let i = 0, field = '', row = [], inQ = false;
  while (i < text.length) {
    const c = text[i];
    if (inQ) {
      if (c === '"') {
        if (text[i + 1] === '"') { field += '"'; i += 2; continue; }
        inQ = false; i++; continue;
      }
      field += c; i++; continue;
    }
    if (c === '"') { inQ = true; i++; continue; }
    if (c === ',') { row.push(field); field = ''; i++; continue; }
    if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++;
      row.push(field); field = '';
      if (row.some(Boolean)) rows.push(row);
      row = []; i++; continue;
    }
    field += c; i++;
  }
  if (field.length || row.length) { row.push(field); if (row.some(Boolean)) rows.push(row); }
  const header = rows.shift() || [];
  return rows.filter(function (r) { return r.some(Boolean); }).map(function (r) {
    const o = {};
    header.forEach(function (h, idx) { o[h] = r[idx] == null ? '' : String(r[idx]).trim(); });
    return o;
  });
}

function slugify(s) {
  return String(s || '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim()
    .replace(/&/g, 'and').replace(/['’´]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/-+/g, '-').replace(/^-|-$/g, '');
}
function norm(s) {
  return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim().replace(/\s+/g, ' ');
}
function blank(v) {
  const s = String(v == null ? '' : v).trim();
  return !s || s === '—' || s === '-' || s === '–';
}
function hostOf(u) {
  try { return new URL(String(u).trim()).hostname.replace(/^www\./, '').toLowerCase(); } catch (e) { return ''; }
}
function firstUrl(text) {
  const m = String(text || '').match(/https?:\/\/[^\s|]+/i);
  return m ? m[0].replace(/[),.;]+$/, '') : '';
}
function confidenceOf(row) {
  const map = {};
  String(row.field_confidence || '').split(';').forEach(function (part) {
    const match = part.trim().match(/^([a-z0-9_]+)\s*=\s*([a-z]+)$/i);
    if (match) map[match[1]] = match[2].toLowerCase();
  });
  if (row.website_confidence && !map.website) map.website = String(row.website_confidence).toLowerCase();
  return map;
}
function allowed(row, field) {
  const map = confidenceOf(row);
  if (map[field] && map[field] !== 'high') return false;
  if (!map[field] && row.row_type === 'field_upgrade') return false;
  return !blank(row[field]);
}
function scrub(value, section) {
  let text = outreach.scrubPublic(String(value || ''));
  text = text.replace(/\b(do_not_contact|never_contact|ok_to_contact|contact_flag)\b/ig, '').replace(/\s{2,}/g, ' ').trim();
  if (LEAK_SECTIONS[section]) text = outreach.scrubPublic(text);
  return text;
}
function heldBack(name) {
  return /kuanke|fouani|elin insulation fz/i.test(String(name || ''));
}
function elinVendor(name) {
  return /\belin\s+(insulation|ts|transformer)/i.test(String(name || ''));
}
function typeCodes(text) {
  const s = String(text || '');
  const codes = [];
  function add(code, re) { if (re.test(s) && codes.indexOf(code) < 0) codes.push(code); }
  add('PT', /\bpower\b/i);
  add('DT', /\bdistribution\b/i);
  add('DRY', /\bdry[\s-]?type\b|\bcast[\s-]?resin\b|\bresin\b|\bdry\b/i);
  add('SR', /\breactor\b/i);
  add('IT', /\binstrument\b/i);
  if (!codes.length && /\btransformer/i.test(s)) codes.push('TX');
  return codes.join(',');
}
function publicPlace(section, country, city) {
  if (!LEAK_SECTIONS[section]) return { country: country, city: city };
  const shown = outreach.publicCountry(country);
  return {
    country: shown,
    city: shown === 'GCC' ? '' : scrub(city, section)
  };
}

const census = readJson('data/manufacturers.json');
const slugRows = readJson('data/company-slugs.json');
const stated = readJson('data/stated-profiles.json');
const accessories = readJson('data/accessories.json');
const services = readJson('data/services.json');
const labs = readJson('data/laboratories.json');
const logistics = readJson('data/logistics.json');
const machinery = readJson('data/machinery.json');
const rental = readJson('data/rental-emergency-providers.json');
const monitoring = readJson('data/monitoring-software.json');
const epc = readJson('data/epc-contractors.json');
const utilities = readJson('data/utility-listings.json');
const companies = readJson('data/companies.json');
const retirements = readJson('data/manufacturer-retirements.json');

const countryByNorm = {};
census.forEach(function (group) { countryByNorm[norm(group.country)] = group; });
const COUNTRY_ALIAS = {
  'united arab emirates': 'UAE', uae: 'UAE', 'u a e': 'UAE',
  'united states': 'USA', 'united states of america': 'USA', usa: 'USA',
  'united kingdom': 'United Kingdom', uk: 'United Kingdom',
  turkey: 'Türkiye', turkiye: 'Türkiye',
  'south korea': 'South Korea', korea: 'South Korea', 'republic of korea': 'South Korea',
  'czech republic': 'Czechia', czechia: 'Czechia',
  'russian federation': 'Russia', russia: 'Russia',
  'viet nam': 'Vietnam', vietnam: 'Vietnam',
  'iran islamic republic of': 'Iran'
};
const EXTRA_COUNTRY = {
  afghanistan: { country: 'Afghanistan', region: 'South Asia', flag: '🇦🇫' },
  'costa rica': { country: 'Costa Rica', region: 'Latin America', flag: '🇨🇷' },
  panama: { country: 'Panama', region: 'Latin America', flag: '🇵🇦' }
};
function countryGroup(name) {
  const key = norm(name);
  if (countryByNorm[key]) return countryByNorm[key];
  const alias = COUNTRY_ALIAS[key];
  if (alias && countryByNorm[norm(alias)]) return countryByNorm[norm(alias)];
  const extra = EXTRA_COUNTRY[key];
  if (!extra) return null;
  const group = { country: extra.country, region: extra.region, flag: extra.flag, makers: [] };
  census.push(group);
  countryByNorm[norm(extra.country)] = group;
  return group;
}

function findMakerByName(name) {
  const key = norm(name);
  for (let g = 0; g < census.length; g++) {
    const makers = census[g].makers || [];
    for (let i = 0; i < makers.length; i++) {
      if (makers[i] && norm(makers[i][0]) === key) return { group: census[g], index: i, maker: makers[i] };
    }
  }
  return null;
}
function findMakerBySlug(slug) {
  const row = slugRows.find(function (item) { return item && item.slug === slug; });
  if (row) {
    const found = findMakerByName(row.name);
    if (found) return found;
  }
  for (let g = 0; g < census.length; g++) {
    const makers = census[g].makers || [];
    for (let i = 0; i < makers.length; i++) {
      if (makers[i] && slugify(makers[i][0]) === slug) return { group: census[g], index: i, maker: makers[i] };
    }
  }
  return null;
}
function findMakerByHost(website) {
  const host = hostOf(website);
  if (!host) return null;
  for (let g = 0; g < census.length; g++) {
    const makers = census[g].makers || [];
    for (let i = 0; i < makers.length; i++) {
      if (makers[i] && hostOf(makers[i][2]) === host) return { group: census[g], index: i, maker: makers[i] };
    }
  }
  return null;
}
function slugRowFor(name) {
  const key = norm(name);
  return slugRows.find(function (row) { return row && norm(row.name) === key; }) || null;
}
function ensureSlug(name, slug, country) {
  let row = slugRowFor(name);
  if (!row) {
    row = { name: name, slug: slug, country: country || '', indexable: false };
    slugRows.push(row);
  } else if (slug && row.slug !== slug && !findMakerBySlug(row.slug)) {
    row.slug = slug;
  }
  return row;
}

function listOf(section) {
  if (section === 'accessories') return accessories.suppliers;
  if (section === 'services') return services.services;
  if (section === 'laboratories') return labs.laboratories;
  if (section === 'logistics') return logistics.companies;
  if (section === 'machinery') return machinery.machinery;
  if (section === 'rental-emergency') return rental.companies;
  if (section === 'monitoring') return monitoring.companies;
  if (section === 'epc') return epc.companies;
  if (section === 'utilities') return utilities.companies;
  return null;
}
function idOf(section, row) {
  if (!row) return '';
  if (section === 'accessories') return row.slug || accessorySlug.accessoryPublicSlug(row);
  if (section === 'services' || section === 'logistics' || section === 'laboratories' || section === 'rental-emergency') {
    return String(row.id || row.slug || '').replace(/^(srv|log|lab|rent):/, '');
  }
  return row.slug || '';
}
function sameHost(row, website) {
  const host = hostOf(website);
  if (!host) return false;
  return hostOf(row.website) === host;
}
function findSection(section, slug, name, website) {
  const list = listOf(section);
  if (!list) return null;
  for (let i = 0; i < list.length; i++) {
    const row = list[i];
    if (idOf(section, row) === slug || row.slug === slug) return { list: list, index: i, row: row };
  }
  for (let i = 0; i < list.length; i++) {
    const row = list[i];
    const label = row.name || row.company_name || '';
    if (name && norm(label) === norm(name)) return { list: list, index: i, row: row };
    if (sameHost(row, website)) return { list: list, index: i, row: row };
  }
  return null;
}

function descriptionOf(row, section) {
  const parts = [];
  if (allowed(row, 'short_description')) parts.push(scrub(row.short_description, section));
  else if (!blank(row.short_description) && row.row_type === 'new_profile' && !confidenceOf(row).short_description) {
    parts.push(scrub(row.short_description, section));
  }
  if (!parts.length && !blank(row.product_types) && (allowed(row, 'product_types') || row.row_type === 'new_profile')) {
    parts.push(scrub(row.product_types, section));
  }
  return parts.filter(Boolean).join(' ').replace(/\s{2,}/g, ' ').trim();
}
function categoriesOf(row) {
  const raw = allowed(row, 'product_types') || row.row_type === 'new_profile' ? row.product_types : '';
  if (blank(raw)) return [];
  return String(raw).split(/\s*;\s*/).map(function (item) { return scrub(item, 'accessories'); }).filter(Boolean).slice(0, 6);
}
function place(row, section) {
  const country = allowed(row, 'country') || row.row_type === 'new_profile' ? row.country : '';
  const city = allowed(row, 'city') || (row.row_type === 'new_profile' && !confidenceOf(row).city) ? row.city : (allowed(row, 'city') ? row.city : '');
  return publicPlace(section, scrub(country, section), scrub(city, section));
}
function sourceOf(row) {
  return firstUrl(row.website) || firstUrl(row.source_urls) || '';
}

function rmDir(section, slug) {
  const folder = {
    manufacturers: 'manufacturers', accessories: 'accessories', services: 'services',
    laboratories: 'laboratories', logistics: 'logistics', machinery: 'machinery',
    'rental-emergency': 'rental-emergency', monitoring: 'monitoring', epc: 'epc', utilities: 'utilities'
  }[section];
  if (!folder || !slug) return;
  fs.rmSync(path.join(ROOT, folder, slug), { recursive: true, force: true });
}

function dropCompany(slug) {
  const before = companies.companies.length;
  companies.companies = companies.companies.filter(function (row) { return row.slug !== slug; });
  if (companies.companies.length !== before) companies.count = companies.companies.length;
}

function retireMaker(found, slug, reason) {
  retirements.retired.push({
    name: found.maker[0],
    country: found.group.country,
    city: found.maker[1] || '',
    url: found.maker[2] || '',
    types: found.maker[3] || '',
    reason: reason || 'Removed in the 15 Dec 2026 directory push.',
    removed: CHECKED
  });
  found.group.makers.splice(found.index, 1);
  delete stated[slug];
  dropCompany(slug);
  rmDir('manufacturers', slug);
}

function statedPatch(slug, row) {
  const profile = stated[slug] || {};
  const fields = ['city', 'product_types', 'kva_range', 'max_voltage_kv', 'cooling_types', 'standards', 'certifications', 'plants', 'export_markets', 'founded_year', 'short_description'];
  let n = 0;
  fields.forEach(function (field) {
    if (!allowed(row, field) && !(row.row_type === 'new_profile' && !confidenceOf(row)[field] && !blank(row[field]) && field !== 'export_markets')) return;
    if (blank(row[field])) return;
    if (row.row_type === 'new_profile' && confidenceOf(row)[field] && confidenceOf(row)[field] !== 'high') return;
    const value = scrub(row[field], 'manufacturers');
    if (!value || elinVendor(row.company) && /distributor/i.test(value)) return;
    profile[field] = value;
    n++;
  });
  if (n) stated[slug] = profile;
  return n;
}

function batchRecord(row, section) {
  const where = place(row, section);
  const description = descriptionOf(row, section);
  return {
    id: row.slug,
    name: scrub(row.company, section),
    slug: row.slug,
    country: where.country,
    state: where.city,
    website: row.website,
    category: categoriesOf(row)[0] || section,
    description: description,
    source: sourceOf(row),
    last_verified: CHECKED,
    directory_publish: true
  };
}

function addAccessory(row) {
  const where = place(row, 'accessories');
  const record = {
    name: scrub(row.company, 'accessories'),
    country: where.country,
    state: '',
    city: where.city,
    website: row.website,
    categories: categoriesOf(row),
    description: descriptionOf(row, 'accessories'),
    verification_status: 'Official Website Checked',
    verification_date: CHECKED,
    source: sourceOf(row),
    evidence_source: sourceOf(row) ? sourceOf(row) + ' Checked ' + CHECKED + '.' : '',
    listing_status: 'listed',
    slug: row.slug,
    role: 'MANUFACTURER'
  };
  if (accessorySlug.derivedSlug(record.name) !== row.slug) record.publish_at_slug = true;
  ['standards', 'certifications', 'founded_year', 'plants', 'kva_range', 'cooling_types', 'export_markets', 'product_types'].forEach(function (field) {
    if (!allowed(row, field) && row.row_type !== 'new_profile') return;
    if (blank(row[field])) return;
    if (confidenceOf(row)[field] && confidenceOf(row)[field] !== 'high') return;
    if (elinVendor(row.company) && field === 'product_types') return;
    record[field] = scrub(row[field], 'accessories');
  });
  if (!elinVendor(row.company) && allowed(row, 'parent_group')) record.parent_group = scrub(row.parent_group, 'accessories');
  accessories.suppliers.push(record);
}
function patchAccessory(found, row) {
  const record = found.row;
  const where = place(row, 'accessories');
  if (where.country) record.country = where.country;
  if (where.city) record.city = where.city;
  if (allowed(row, 'website') && row.website) record.website = row.website;
  const description = descriptionOf(row, 'accessories');
  if (description) record.description = description;
  const cats = categoriesOf(row);
  if (cats.length) record.categories = cats;
  if (row.slug && record.slug === row.slug && accessorySlug.derivedSlug(record.name) !== row.slug) record.publish_at_slug = true;
  record.verification_date = CHECKED;
}

function addService(row) {
  const where = place(row, 'services');
  services.services.push({
    id: 'srv:' + row.slug,
    company_name: scrub(row.company, 'services'),
    country: where.country,
    state_province: '',
    city: where.city,
    website: row.website,
    service_types: categoriesOf(row).length ? categoriesOf(row) : ['Transformer service'],
    description: descriptionOf(row, 'services'),
    verification_status: 'Official Website Checked',
    verification_date: CHECKED,
    verification_source: sourceOf(row),
    profile_page: true,
    directory_publish: true
  });
}
function addLab(row) {
  const where = place(row, 'laboratories');
  labs.laboratories.push({
    id: 'lab:' + row.slug,
    name: scrub(row.company, 'laboratories'),
    country: where.country,
    city: where.city,
    website: row.website,
    third_party_independent: false,
    description: descriptionOf(row, 'laboratories'),
    last_verified: CHECKED,
    source: sourceOf(row),
    profile_page: true,
    directory_publish: true,
    capabilities: {}
  });
  labs.total_laboratories = labs.laboratories.length;
}
function addLogistics(row) {
  const where = place(row, 'logistics');
  logistics.companies.push({
    id: 'log:' + row.slug,
    company_name: scrub(row.company, 'logistics'),
    country: where.country,
    state_province: '',
    city: where.city,
    website: row.website,
    transport_modes: categoriesOf(row),
    description: descriptionOf(row, 'logistics'),
    verification_status: 'Official Website Checked',
    verification_date: CHECKED,
    verification_source: sourceOf(row),
    profile_page: true,
    directory_publish: true
  });
}
function addMachinery(row) {
  const where = place(row, 'machinery');
  const name = scrub(row.company, 'machinery');
  machinery.machinery.push({
    id: 'mach:' + row.slug,
    name: name,
    manufacturer: name,
    country: where.country,
    city: where.city,
    website: row.website,
    machine_type: categoriesOf(row)[0] || 'Transformer production machinery',
    transformer_application: descriptionOf(row, 'machinery'),
    slug: row.slug,
    directory_publish: true,
    profile_page: true,
    last_verified: CHECKED,
    source: sourceOf(row)
  });
  machinery.total_machinery_records = machinery.machinery.length;
}
function addRental(row) {
  const where = place(row, 'rental-emergency');
  rental.companies.push({
    id: 'rent:' + row.slug,
    company_name: scrub(row.company, 'rental-emergency'),
    countries: where.country ? [where.country] : [],
    city: where.city,
    website: row.website,
    service_types: categoriesOf(row),
    description: descriptionOf(row, 'rental-emergency'),
    verification_status: 'Official Website Checked',
    verification_date: CHECKED,
    directory_publish: true
  });
}

function addNew(row) {
  const section = row.section;
  if (section === 'manufacturers') {
    const group = countryGroup(row.country);
    if (!group) return 'country is not a census group: ' + row.country;
    if (!row.website || !hostOf(row.website)) return 'missing official website';
    const name = scrub(row.company, 'manufacturers');
    if (!name) return 'missing company name';
    const types = typeCodes(row.product_types + ' ' + row.short_description);
    if (!types) return 'source text does not name a transformer type';
    const city = scrub(row.city, 'manufacturers');
    group.makers.push([name, city, row.website, types]);
    ensureSlug(name, row.slug, group.country);
    statedPatch(row.slug, row);
    return '';
  }
  if (section === 'accessories') { addAccessory(row); return ''; }
  if (section === 'services') { addService(row); return ''; }
  if (section === 'laboratories') { addLab(row); return ''; }
  if (section === 'logistics') { addLogistics(row); return ''; }
  if (section === 'machinery') { addMachinery(row); return ''; }
  if (section === 'rental-emergency') { addRental(row); return ''; }
  if (section === 'monitoring') { monitoring.companies.push(batchRecord(row, section)); return ''; }
  if (section === 'epc') { epc.companies.push(batchRecord(row, section)); return ''; }
  if (section === 'utilities') { utilities.companies.push(batchRecord(row, section)); return ''; }
  return 'section is not a directory dataset: ' + section;
}

function upgrade(row) {
  if (row.section === 'manufacturers') {
    let found = findMakerBySlug(row.slug) || findMakerByName(row.company) || findMakerByHost(row.website);
    if (!found && fs.existsSync(path.join(ROOT, 'manufacturers', row.slug, 'index.html'))) {
      const group = countryGroup(row.country);
      if (!group) return 'live profile has no census row and the country is not a census group';
      const name = scrub(row.company, 'manufacturers');
      const city = allowed(row, 'city') ? scrub(row.city, 'manufacturers') : '';
      const site = hostOf(row.website) ? row.website : '';
      const types = typeCodes((row.product_types || '') + ' ' + (row.short_description || '') + ' ' + (row.company || ''));
      if (!types) return 'live profile has no census row and the source does not name a type';
      group.makers.push([name, city, site, types]);
      ensureSlug(name, row.slug, group.country);
      found = findMakerBySlug(row.slug) || findMakerByName(name);
    }
    if (!found) {
      const accessory = findSection('accessories', row.slug, row.company, row.website);
      if (accessory) { patchAccessory(accessory, row); return ''; }
      return 'profile not found';
    }
    const forbidRename = /do not rename|keep the live name|keep the profile name/i.test(row.notes || '');
    if (!forbidRename && confidenceOf(row).company === 'high' && row.company && norm(row.company) !== norm(found.maker[0])) {
      const next = scrub(row.company, 'manufacturers');
      if (next && norm(next) !== norm(found.maker[0])) {
        const previous = found.maker[0];
        found.maker[0] = next;
        const prior = slugRowFor(previous);
        if (prior) prior.name = next;
        else ensureSlug(next, row.slug, found.group.country);
      }
    }
    if (allowed(row, 'city') && row.city) found.maker[1] = scrub(row.city, 'manufacturers');
    if ((allowed(row, 'website') || String(row.website_confidence || '').toLowerCase() === 'high') && hostOf(row.website)) found.maker[2] = row.website;
    if (allowed(row, 'country')) {
      const next = countryGroup(row.country);
      if (next && next !== found.group) {
        const maker = found.maker;
        found.group.makers.splice(found.index, 1);
        next.makers.push(maker);
        const meta = slugRowFor(maker[0]);
        if (meta) meta.country = next.country;
      }
    }
    const codes = allowed(row, 'product_types') ? typeCodes(row.product_types) : '';
    if (codes && blank(found.maker[3])) found.maker[3] = codes;
    statedPatch(row.slug, row);
    return '';
  }
  const found = findSection(row.section, row.slug, row.company, row.website);
  if (!found) return 'profile not found';
  if (row.section === 'accessories') patchAccessory(found, row);
  else {
    const record = found.row;
    const where = place(row, row.section);
    const labelKey = record.company_name ? 'company_name' : 'name';
    if (row.company && !/do not rename|keep the live name|keep the profile name/i.test(row.notes || '')) record[labelKey] = scrub(row.company, row.section);
    if (where.country) record.country = where.country;
    if (where.city) record.city = where.city;
    if (hostOf(row.website) && (allowed(row, 'website') || String(row.website_confidence || '').toLowerCase() === 'high')) record.website = row.website;
    const description = descriptionOf(row, row.section);
    if (description) {
      if (record.description != null) record.description = description;
      if (record.transformer_application != null) record.transformer_application = description;
    }
    record.verification_date = CHECKED;
    record.last_verified = CHECKED;
  }
  return '';
}

function delist(row) {
  if (row.section === 'manufacturers') {
    const found = findMakerBySlug(row.slug) || findMakerByName(row.company);
    if (!found) return 'already absent';
    const reason = 'Removed in the 15 Dec 2026 directory push.';
    retireMaker(found, row.slug, reason);
    return '';
  }
  const found = findSection(row.section, row.slug, row.company, '');
  if (!found) return 'already absent';
  const slug = idOf(row.section, found.row);
  found.list.splice(found.index, 1);
  rmDir(row.section, slug);
  rmDir(row.section, row.slug);
  if (row.section === 'accessories' && found.row.name) rmDir('accessories', accessorySlug.derivedSlug(found.row.name));
  if (row.section === 'laboratories') labs.total_laboratories = labs.laboratories.length;
  if (row.section === 'machinery') machinery.total_machinery_records = machinery.machinery.length;
  return '';
}

function evidenceFor(file) {
  const base = file.replace(/\.csv$/, '');
  const evidence = path.join(STORE, base + '-evidence.csv');
  if (!fs.existsSync(evidence)) return null;
  const text = fs.readFileSync(evidence, 'utf8');
  const rows = parseCsv(text);
  const set = {};
  rows.forEach(function (row) {
    if (row.slug) set[row.slug] = 1;
    if (row.company) set['name:' + norm(row.company)] = 1;
  });
  return { set: set, text: text.toLowerCase() };
}
function rowBacked(row, evidence) {
  if (!evidence) {
    return row.website && /https?:\/\//.test(row.source_urls || '') && String(row.website_confidence || '').toLowerCase() === 'high';
  }
  if (evidence.set[row.slug] || evidence.set['name:' + norm(row.company)]) return true;
  const host = hostOf(row.website);
  if (host && evidence.text.indexOf(host) >= 0) return true;
  if (row.company && evidence.text.indexOf(norm(row.company)) >= 0) return true;
  if (row.row_type === 'delist' && /https?:\/\//.test(row.source_urls || '')) return true;
  if (row.row_type === 'new_profile' && String(row.website_confidence || '').toLowerCase() === 'high' && hostOf(row.website) && /https?:\/\//.test(row.source_urls || '')) return true;
  return false;
}

const report = {};
FILES.forEach(function (file) {
  const rows = parseCsv(fs.readFileSync(path.join(STORE, file), 'utf8'));
  const evidence = evidenceFor(file);
  const bucket = { applied: [], skipped: [] };
  report[file] = bucket;
  rows.forEach(function (row) {
    const label = row.row_type + ' ' + row.section + ' ' + row.slug;
    if (!rowBacked(row, evidence)) {
      bucket.skipped.push({ row: label, reason: evidence ? 'not backed by the evidence file or a source URL on the row' : 'no evidence file and no source URL' });
      return;
    }
    if (heldBack(row.company) || heldBack(row.slug)) {
      bucket.skipped.push({ row: label, reason: 'held: Kuanke, Fouani, or Elin Insulation FZ LLC' });
      return;
    }
    if (!row.slug || !row.section || !row.row_type) {
      bucket.skipped.push({ row: label, reason: 'missing slug, section, or row type' });
      return;
    }
    let reason = '';
    if (row.row_type === 'new_profile') {
      const exists = row.section === 'manufacturers'
        ? (findMakerBySlug(row.slug) || findMakerByName(row.company) || findMakerByHost(row.website))
        : findSection(row.section, row.slug, row.company, row.website);
      if (exists) {
        if (row.section === 'accessories' && exists.row && exists.row.slug === row.slug && accessorySlug.derivedSlug(exists.row.name) !== row.slug) {
          exists.row.publish_at_slug = true;
          bucket.applied.push(label + ' (public slug aligned)');
          return;
        }
        bucket.skipped.push({ row: label, reason: 'already listed' });
        return;
      }
      reason = addNew(row);
    } else if (row.row_type === 'field_upgrade') reason = upgrade(row);
    else if (row.row_type === 'delist') reason = delist(row);
    else reason = 'unknown row type';
    if (reason) bucket.skipped.push({ row: label, reason: reason });
    else bucket.applied.push(label);
  });
});

census.forEach(function (group) {
  (group.makers || []).forEach(function (maker) {
    if (!maker || !maker[0]) return;
    const slugMeta = slugRowFor(maker[0]);
    const slug = slugMeta ? slugMeta.slug : slugify(maker[0]);
    const profile = stated[slug] || {};
    if (profile.careers_url) return;
    for (let i = 0; i < CAREERS.length; i++) {
      if (CAREERS[i][0].test(maker[0])) {
        profile.careers_url = CAREERS[i][1];
        stated[slug] = profile;
        break;
      }
    }
  });
});

writeJson('data/manufacturers.json', census);
writeJson('data/company-slugs.json', slugRows);
writeJson('data/stated-profiles.json', stated);
writeJson('data/accessories.json', accessories);
writeJson('data/services.json', services);
writeJson('data/laboratories.json', labs);
writeJson('data/logistics.json', logistics);
writeJson('data/machinery.json', machinery);
writeJson('data/rental-emergency-providers.json', rental);
writeJson('data/monitoring-software.json', monitoring);
writeJson('data/epc-contractors.json', epc);
writeJson('data/utility-listings.json', utilities);
writeJson('data/companies.json', companies);
writeJson('data/manufacturer-retirements.json', retirements);

const summary = {};
Object.keys(report).forEach(function (file) {
  summary[file] = {
    applied: report[file].applied.length,
    skipped: report[file].skipped.length,
    skipped_rows: report[file].skipped
  };
});
fs.writeFileSync('/tmp/tp-push-report.json', JSON.stringify(summary, null, 2));
console.log(JSON.stringify(summary, null, 2));
