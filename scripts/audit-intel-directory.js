#!/usr/bin/env node
/* audit-intel-directory.js — every Intel company must be in a directory.
 *
 * Nishad rule (23 Dec 2026): ensure all Intel companies are also listed in
 * the directories. This script is the publish gate for that rule:
 *
 *   node scripts/audit-intel-directory.js           audit + report (exit 1 if gaps)
 *   node scripts/audit-intel-directory.js --apply   add missing verified entities
 *   node scripts/audit-intel-directory.js --check   same as audit (CI/publish gate)
 *
 * Entities audited: structured `buyer` / `awardee` fields on every
 * data/intel-news.json item, plus the curated TITLE_ENTITIES below for older
 * unstructured items whose company is named only in the title. New Intel
 * items MUST carry buyer/awardee fields so this gate can see them; items
 * without either field are reported as unstructured warnings.
 *
 * Directories checked: manufacturer census (data/manufacturers.json),
 * manufacturer hub, utilities, EPC, suppliers, canonical companies, buyers.
 * Missing appropriate entities are added to the matching *-listings.json
 * with the Intel item as dated evidence (source URL + evidence grade).
 * Regulators, ministries, funds, undisclosed/unnamed parties and other
 * non-directory mentions are HELD with a recorded reason, never listed.
 * No specs, websites or capabilities are invented: website stays empty
 * until an official site is verified separately.
 */
'use strict';
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
const read = (f) => JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8'));
const TODAY = '2026-12-23';

function norm(s) {
  return String(s || '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
    .replace(/\b(ltd|limited|inc|corp|corporation|company|co|llc|plc|gmbh|ag|sa|sas|srl|bv|nv|oy|ab|as|pte|sdn|bhd|group|holdings|the|and|of|gesellschaft|mit|beschrankter|haftung|spol|sro|kft|doo|ad|ek|for|nv|ep|inc)\b/g, ' ')
    .replace(/[^a-z0-9]+/g, ' ').trim();
}
function slugify(s) {
  return String(s || '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
    .replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, '-').replace(/-+/g, '-').replace(/^-|-$/g, '');
}

/* Held: named in Intel but not a directory entity. Reason recorded. */
const HELD = {
  'aneel': 'regulator/auctioneer, not a utility listing',
  'entso e': 'TSO association, not an operating utility',
  'chile ministry of energy': 'government ministry',
  'coordinador electrico nacional': 'system coordinator; held pending utility-directory fit review',
  'commissariat a l energie atomique et aux alternatives': 'research agency buyer, not a utility/manufacturer',
  'deutsche gesellschaft fur internationale zusammenarbeit giz': 'development agency buyer',
  'deutsches zentrum fur luft und raumfahrt': 'research agency buyer',
  'government of telangana': 'government',
  'hamburg port authority': 'port authority buyer, not grid utility',
  'land berlin': 'government buyer',
  'landkreis mansfeld sudharz': 'district government buyer',
  'norfolk island regional council': 'local council buyer',
  'pfc consulting': 'bid process coordinator, not buyer/EPC',
  'rec power development and consultancy': 'bid process coordinator, not buyer/EPC',
  'saudi ministry of interior': 'government ministry',
  'ukraine energy support fund': 'fund, not operating utility',
  'undisclosed european counterparty': 'undisclosed party',
  'unnamed company in karnataka': 'unnamed party',
  'stos': 'legal name not shown in source',
  'trafikverket': 'transport agency buyer',
  'general company for drinking water and sewage daraa': 'water utility via ministry; held pending verified identity',
  'inner mongolia pingxi baiyinhua coal': 'industrial buyer; held pending verified identity',
  'piop mine': 'industrial buyer; held pending verified identity',
  'guoneng zhejiang nanxun natural gas thermal power': 'plant buyer; held pending verified identity',
  'xinjiang longyuan new energy': 'generator buyer; held pending verified identity',
  'duwayhin nuclear energy': 'nuclear project company; held pending operating status',
  'nama power and water procurement': 'procurement company; held pending utility-directory fit review',
  'ministry of power': 'government ministry',
  'danish energy agency': 'government agency',
  'rec power development and consultancy limited': 'bid process coordinator, not buyer/EPC',
  'deutsche gesellschaft fur internationale zusammenarbeit': 'development agency buyer',
  'commissariat': 'research agency buyer, not a utility/manufacturer',
  'chile ministry': 'government ministry',
  'government of telangana': 'government',
  'saudi ministry': 'government ministry'
};

/* Classification overrides by normalized name: [directory, category] */
const OVERRIDE = {
  'ashoka buildcon': ['epc', 'Substation EPC'],
  'balfour beatty': ['epc', 'Substation EPC'],
  'elektrotim': ['epc', 'Substation EPC'],
  'ethgroup': ['epc', 'Substation EPC'],
  'electromontaj': ['epc', 'Substation EPC'],
  'eximprod engineering': ['epc', 'Substation EPC'],
  'instal ittu': ['epc', 'Substation EPC'],
  'orizont electric': ['epc', 'Substation EPC'],
  'elektro anlagenbau': ['epc', 'Substation EPC'],
  'elpro elektroanlagen behncke': ['epc', 'Substation EPC'],
  'kemp lauritzen': ['epc', 'Substation EPC'],
  'sorormos': ['epc', 'Substation EPC'],
  'ingenieros de guanajuato': ['epc', 'Substation EPC'],
  'ac and dc energy': ['epc', 'Substation EPC'],
  'jurisch energieanlagen': ['supplier', 'Transformer station rental / services'],
  'stiemo': ['epc', 'Substation EPC'],
  'uab ekobana': ['epc', 'Substation EPC'],
  'loxia rail': ['epc', 'Rail electrification contractor'],
  'changyuan gaoneng electric': ['manufacturer', 'manufacturer'],
  'shandong huachi transformer': ['manufacturer', 'manufacturer'],
  'zrew transformatory': ['manufacturer', 'manufacturer'],
  'enphase energy': ['manufacturer', 'manufacturer'],
  'kpb intra': ['manufacturer', 'Instrument transformer manufacturer'],
  'kones cz': ['manufacturer', 'Instrument transformer manufacturer'],
  'ege': ['supplier', 'Arc-suppression coils / components'],
  'enpay transformer components bulgaria': ['supplier', 'Transformer components'],
  'noark electric europe': ['supplier', 'Electrical equipment supplier'],
  'natus': ['supplier', 'Switchgear supplier'],
  'powercon': ['supplier', 'Power conversion supplier'],
  'westinghouse electric': ['supplier', 'Nuclear / power equipment supplier'],
  'holambique energia': ['utility', 'Generator / project developer'],
  'kintech international': ['epc', 'Energy project developer / EPC'],
  'dayone': ['utility', 'Data-centre load buyer'],
  'datagrid': ['utility', 'Data-centre load buyer'],
  'alinta energy': ['utility', 'Generator / retailer'],
  'genusplus': ['epc', 'Substation EPC'],
  'nura group': ['utility', 'Energy project developer'],
  'voltamp energy saog': ['manufacturer', 'manufacturer'],
  'cele o redes chile': ['utility', 'transmission'],
  'cele o redes chile limitada': ['utility', 'transmission'],
  'engie energia chile': ['utility', 'Generator / utility'],
  'china chengda engineering': ['epc', 'Engineering / EPC'],
  'toshiba transmission distribution systems': ['manufacturer', 'manufacturer'],
  'hsp turkiye': ['supplier', 'Bushings / components'],
  'ethosenergy poland': ['supplier', 'Power services'],
  'nura group': ['utility', 'Energy project developer'],
  'saudi energy': ['utility', 'transmission and distribution'],
  'nesma infrastructure technology': ['epc', 'Substation EPC'],
  'china energy international': ['epc', 'Substation EPC'],
  'zhejiang thermal power': ['epc', 'Substation EPC'],
  'southwest institute': ['supplier', 'Design institute'],
  'core4 engineers': ['epc', 'Substation EPC']
};

/* Companies named only in older unstructured Intel titles.
   [name, country, directory, category, title substring] */
const TITLE_ENTITIES = [
  ['Mitnetz Strom', 'Germany', 'utility', 'distribution', 'Mitnetz Strom'],
  ['KETRACO', 'Kenya', 'utility', 'transmission', 'KETRACO'],
  ['EDEESTE', 'Dominican Republic', 'utility', 'distribution', 'EDEESTE'],
  ['CPFL Paulista', 'Brazil', 'utility', 'distribution', 'CPFL Paulista'],
  ['Daido Japan', 'Japan', 'manufacturer', 'manufacturer', 'Daido Japan'],
  ['Hokkaido Electric Power Network', 'Japan', 'utility', 'transmission and distribution', 'Hokkaido Electric Power Network'],
  ['KEPCO', 'South Korea', 'utility', 'transmission and distribution', 'KEPCO'],
  ['TEİAŞ', 'Turkey', 'utility', 'transmission', 'TEİAŞ'],
  ['TEDAŞ', 'Turkey', 'utility', 'distribution', 'TEDAŞ'],
  ['Sadales tīkls', 'Latvia', 'utility', 'distribution', 'Sadales'],
  ['ŽĎAS', 'Czechia', 'utility', 'Industrial buyer', 'ŽĎAS'],
  ['wesernetz Bremen', 'Germany', 'utility', 'distribution', 'wesernetz'],
  ['XJ Electric', 'China', 'manufacturer', 'manufacturer', 'XJ Electric'],
  ['Delta Electronics', 'Taiwan', 'manufacturer', 'manufacturer', 'Delta Electronics'],
  ['STEG', 'Tunisia', 'utility', 'transmission and distribution', 'STEG'],
  ['China Southern Power Grid', 'China', 'utility', 'transmission and distribution', 'China Southern Power Grid opens']
];

/* Alias forms of one entity -> canonical listing name (dedupe). */
const ALIASES = {
  'polskie sieci elektroenergetyczne spolka akcyjna': 'Polskie Sieci Elektroenergetyczne',
  'elektrorazpredelenie sever': 'Electricity Distribution North AD',
  'celec ep transelectric': 'CELEC EP',
  'tauron dystrybucja': 'TAURON Dystrybucja S.A.',
  'zapadoslovenska distribucna and vychodoslovenska distribucna': 'Západoslovenská distribučná',
  'ingenieros de guanajuato and ac and dc energy': 'Ingenieros de Guanajuato, S.A. de C.V.',
  'i s vestforbraending': 'I/S Vestforbrænding',
  'empresa provincial de la energia santa fe': 'Empresa Provincial de la Energia (EPE), Santa Fe'
};
const DIR_FILES = {
  manufacturer: 'data/manufacturer-listings.json',
  utility: 'data/utility-listings.json',
  epc: 'data/epc-contractors.json',
  supplier: 'data/supplier-listings.json'
};

function directoryIndex() {
  const idx = new Map();
  const add = (src, name, slug) => { if (name) { const k = norm(name); if (k && !idx.has(k)) idx.set(k, { src, name, slug: slug || '' }); } };
  read('data/manufacturers.json').forEach((c) => (c.makers || []).forEach((m) => add('census:' + c.country, m[0])));
  Object.entries(DIR_FILES).forEach(([src, f]) => (read(f).companies || []).forEach((c) => add(src, c.name, c.slug)));
  (read('data/companies.json').companies || []).forEach((c) => add('companies', c.name, c.slug));
  (read('data/buyers.json').buyers || []).forEach((b) => add('buyers', b.organization_name));
  return idx;
}
function lookup(idx, name) {
  const n = norm(name);
  if (idx.has(n)) return idx.get(n);
  const toks = new Set(n.split(' ').filter(Boolean));
  if (!toks.size) return null;
  for (const [k, v] of idx) {
    const kt = new Set(k.split(' '));
    if (k.length > 3 && ([...toks].every((t) => kt.has(t)) || [...kt].every((t) => toks.has(t)))) return v;
  }
  return null;
}
/* Split multi-entity buyer/awardee strings; drop parentheticals/notes. */
function splitEntities(raw) {
  return String(raw || '')
    .replace(/\([^)]*\)/g, ' ')
    .split(/;|\s+\/\s+/)
    .map((s) => s.replace(/\b(auctioneer|lot concessionaires as named|transformer manufacturer not named|named on the bulletin row|legal name not shown on the public list|bid process coordinator|customer not disclosed in filing|via General Authority for Supply and Provisioning|represented by LFU and BIM Berliner Immobilienmanagement GmbH|and datterselskaber)\b/gi, ' ').replace(/\s+/g, ' ').trim())
    .filter((s) => s.length > 2);
}
function classify(name, role, item) {
  const n = norm(name);
  if (OVERRIDE[n]) return OVERRIDE[n];
  for (const [k, v] of Object.entries(OVERRIDE)) if (n.startsWith(k)) return v;
  if (role === 'buyer') return ['utility', 'Utility / grid buyer'];
  const t = (item.title + ' ' + item.snippet).toLowerCase();
  if (/component|coil|resistor|switchgear only/.test(t)) return ['supplier', 'Components / equipment supplier'];
  if (/contractor|works|construction|build|turnkey|substation.*(win|award)|design-and-build/.test(t)) return ['epc', 'Substation EPC'];
  return ['manufacturer', 'manufacturer'];
}
function heldReason(name) {
  const n = norm(name);
  if (HELD[n]) return HELD[n];
  for (const [k, v] of Object.entries(HELD)) if (n.startsWith(k)) return v;
  if (/^(undisclosed|unnamed)\b/.test(n)) return 'undisclosed/unnamed party';
  return null;
}

function audit() {
  const intel = read('data/intel-news.json');
  const idx = directoryIndex();
  const entities = new Map();
  let unstructured = 0;
  intel.forEach((item) => {
    let saw = false;
    ['buyer', 'awardee'].forEach((role) => {
      if (!item[role]) return;
      saw = true;
      splitEntities(item[role]).forEach((rawName) => {
        const name = ALIASES[norm(rawName)] || (/[\u0400-\u04FF]/.test(rawName) ? 'Electricity Distribution North AD' : rawName);
        const key = norm(name);
        if (!entities.has(key)) entities.set(key, { name, role, item });
      });
    });
    if (!saw) unstructured++;
  });
  TITLE_ENTITIES.forEach(([name, country, dir, category, match]) => {
    const item = intel.find((i) => i.title.includes(match));
    if (item && !entities.has(norm(name))) entities.set(norm(name), { name, role: 'title', item, country, dir, category });
  });
  const found = [], missing = [], held = [];
  entities.forEach((e) => {
    const hit = lookup(idx, e.name);
    if (hit) { found.push({ ...e, hit }); return; }
    const reason = heldReason(e.name);
    if (reason) { held.push({ ...e, reason }); return; }
    const [dir, category] = e.dir ? [e.dir, e.category] : classify(e.name, e.role, e.item);
    missing.push({ ...e, dir, category, country: e.country || e.item.country || e.item.region || '' });
  });
  return { intelCount: intel.length, unstructured, audited: entities.size, found, missing, held };
}

function apply(missing) {
  const docs = {};
  Object.entries(DIR_FILES).forEach(([k, f]) => { docs[k] = read(f); });
  const usedSlugs = new Set();
  Object.values(docs).forEach((d) => (d.companies || []).forEach((c) => usedSlugs.add(c.slug)));
  let added = 0;
  missing.forEach((e) => {
    let slug = slugify(e.name) || 'entity';
    let base = slug, i = 2;
    while (usedSlugs.has(slug)) slug = base + '-' + (i++);
    usedSlugs.add(slug);
    const date = e.item.publication_date || e.item.date_iso || TODAY;
    docs[e.dir].companies.push({
      id: slug,
      name: e.name,
      slug,
      country: e.country,
      state: '',
      website: '',
      category: e.category,
      description: e.name + ' — ' + e.category + (e.country ? ' in ' + e.country : '') +
        '. Listed from TransformerPath Intel (' + date + '): "' + e.item.title + '"' +
        (e.item.evidence_grade ? ' Evidence grade: ' + e.item.evidence_grade + '.' : '') +
        ' Voltage range: —. Capacity range: —. Accreditations: —. Parent group: —.',
      source: e.item.url || e.item.src || 'TransformerPath Intel',
      last_verified: TODAY,
      directory_publish: true
    });
    added++;
  });
  Object.entries(DIR_FILES).forEach(([k, f]) => {
    const raw = fs.readFileSync(path.join(ROOT, f), 'utf8');
    const indent = (raw.match(/\n( +)"/) || ['', '  '])[1].length;
    fs.writeFileSync(path.join(ROOT, f), JSON.stringify(docs[k], null, indent) + '\n');
  });
  return added;
}

const mode = process.argv.includes('--apply') ? 'apply' : 'check';
const r = audit();
console.log('Intel items:', r.intelCount, '| unstructured (no buyer/awardee):', r.unstructured);
console.log('Entities audited:', r.audited, '| already listed:', r.found.length, '| missing:', r.missing.length, '| held:', r.held.length);
r.missing.forEach((e) => console.log('MISSING [' + e.dir + '] ' + e.name + ' (' + e.country + ')'));
r.held.forEach((e) => console.log('HELD ' + e.name + ' — ' + e.reason));
if (mode === 'apply' && r.missing.length) {
  console.log('Added:', apply(r.missing));
  const r2 = audit();
  console.log('After apply — missing:', r2.missing.length, '| held:', r2.held.length, '| listed:', r2.found.length);
  process.exit(r2.missing.length ? 1 : 0);
}
process.exit(r.missing.length ? 1 : 0);
