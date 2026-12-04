#!/usr/bin/env node
/* Batch 2 directory data: high-confidence field updates, three legal-name
 * updates, country-label normalisation, and four approved duplicate merges.
 * Slugs stay. A renamed profile that would collide is left unchanged and reported.
 */
'use strict';
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');

function read(rel) {
  return JSON.parse(fs.readFileSync(path.join(root, rel), 'utf8'));
}
function write(rel, data) {
  fs.writeFileSync(path.join(root, rel), JSON.stringify(data, null, 2) + '\n');
}
function blank(value) {
  const s = String(value == null ? '' : value).trim();
  return !s || s === '—' || s === '-' || s === '–';
}

const FIELDS = {
  'guangxi-mingdian-electric-co-ltd': { founded_year: '2012' },
  'hebei-ansheng-electric-power-equipment-co-ltd': { export_markets: 'Exported to 60+ countries' },
  'jiangsu-shendian-electric-co-ltd': { export_markets: 'sold to 38 countries' },
  'shaanxi-qt-power-group-co-ltd': { founded_year: '2007' },
  'zhejiang-jiangshan-hengli-electric-co-ltd': { founded_year: '2003', max_voltage_kv: '230' },
  'i-p-l-products': { kva_range: 'up to 25 MVA', founded_year: '1974' },
  'pvj-power-solutions-pvt-ltd': { founded_year: '2010', city: 'Nalagarh' },
  'r-e-uptegraff-mfg': { kva_range: 'up to 15 MVA', founded_year: '1925', city: 'Scottdale' },
  trafotaipu: { founded_year: '1967' },
  'mefta-green-transfo-energy-poland-sp-z-o-o': { city: 'Mikołów' },
  'texas-transformers-and-equipment': { city: 'Dallas' }
};

const COUNTRY_BY_SLUG = {
  'aks-international-fzc': 'UAE',
  'baron-usa-baron-purification': 'USA',
  'bicron-electronics-company': 'USA',
  'camtel-a-s': 'Türkiye',
  'cargill-inc-envirotemp-fr3': 'USA',
  'cleveland-cliffs-inc': 'USA',
  'cottrell-paper-company': 'USA',
  'doble-engineering-company-esco-technologies': 'USA',
  'dupont-nomex': 'USA',
  'ergon-inc-ergon-refining': 'USA',
  'essex-furukawa-magnet-wire-llc': 'USA',
  'h-j-enterprises-the-h-j-family-of-companies': 'USA',
  'hilliard-corporation-hilco': 'USA',
  'krenz-and-company': 'USA',
  'ktr-radiatoren-gmbh-trantech-radiators': 'USA',
  'lumasense-technologies-advanced-energy': 'USA',
  'pcore-electric-company-hubbell-power-systems': 'USA',
  'phenix-technologies-inc': 'USA',
  'prolec-ge-waukesha': 'USA',
  'prolec-ge-waukesha-tap-changer-division': 'USA',
  'qualitrol-company': 'USA',
  'rea-magnet-wire-company-inc': 'USA',
  'spaulding-composites-inc': 'USA',
  'avo-training-institute': 'USA',
  'doble-institute': 'USA',
  'ieee-power-and-energy-society': 'USA',
  'international-electrical-testing-association-neta': 'USA',
  epri: 'USA',
  'geo-chem-middle-east': 'UAE',
  'kema-labs-chalfont-cesi-group': 'USA',
  neetrac: 'USA',
  'zkusebnictvi-a-s-zku': 'Czechia',
  barnhart: 'USA',
  'bigge-crane': 'USA',
  'emerald-transformer': 'USA',
  'ge-vernova': 'USA',
  'mefta-green-transfo-energy-poland-sp-z-o-o': 'Poland',
  'pvj-power-solutions-pvt-ltd': 'India',
  'texas-transformers-and-equipment': 'USA',
  'advanced-power-technologies': 'USA',
  'schweitzer-engineering-laboratories-sel': 'USA',
  'clean-harbors': 'USA',
  'veolia-north-america': 'USA',
  'delta-star-field-service': 'USA',
  'doble-engineering-services': 'USA',
  'integrated-power-services-ips': 'USA',
  'jordan-transformer': 'USA',
  'resa-power': 'USA',
  sdmyers: 'USA',
  'shermco-industries': 'USA'
};

const LEGAL = [
  {
    slug: 'toshiba-energy-systems',
    name: 'Toshiba Corporation',
    website: 'https://www.global.toshiba/ww/company/energy.html'
  },
  {
    slug: 'ppc-insulators',
    name: 'PPC Austria Holding GmbH',
    website: 'https://www.ppcinsulators.com/'
  },
  {
    slug: 'russelectric',
    name: 'Siemens Industry, Inc.',
    website: 'https://www.siemens.com/en-us/products/russelectric/'
  }
];

const MERGES = [
  { keep: 'getra', from: 'getra-power' },
  { keep: 'jinpan-smart-grid-jst', from: 'hainan-jinpan-jinpan-group-guilin-yangzhou' },
  { keep: 'transfomax-transformator', from: 'transfomax-trafomaks' },
  { keep: 'tesar-s-r-l', from: 'tesar-rands-group' }
];

const JSON_FILES = [
  'data/accessories.json',
  'data/education.json',
  'data/laboratories.json',
  'data/logistics.json',
  'data/monitoring-software.json',
  'data/recycling.json',
  'data/services.json'
];

function walk(node, fn) {
  if (Array.isArray(node)) node.forEach(function (item) { walk(item, fn); });
  else if (node && typeof node === 'object') {
    fn(node);
    Object.keys(node).forEach(function (key) { walk(node[key], fn); });
  }
}

const census = read('data/manufacturers.json');
const slugRows = read('data/company-slugs.json');
const stated = read('data/stated-profiles.json');
const directory = read('data/directory-index.json');
const intel = read('data/manufacturer-intel.json');
const report = { fields: [], countries: [], legal: [], collisions: [], merges: [], carried: [] };

function slugOf(row) {
  return row && (row.slug || row.id || '');
}
function nameOf(row) {
  return row && (row.name || row.provider_name || row.company || '');
}

function findMaker(name) {
  for (const group of census) {
    const makers = group.makers || [];
    for (let i = 0; i < makers.length; i++) {
      if (makers[i] && makers[i][0] === name) return { group: group, index: i, maker: makers[i] };
    }
  }
  return null;
}
function groupNamed(country) {
  return census.find(function (group) { return group.country === country; }) || null;
}
function namesInUse() {
  const names = {};
  slugRows.forEach(function (row) {
    if (row && row.name) names[row.name] = row.slug;
  });
  census.forEach(function (group) {
    (group.makers || []).forEach(function (maker) {
      if (maker && maker[0]) names[maker[0]] = names[maker[0]] || 'census';
    });
  });
  return names;
}

Object.keys(FIELDS).forEach(function (slug) {
  const meta = slugRows.find(function (row) { return row.slug === slug; });
  if (!meta) throw new Error('missing slug ' + slug);
  stated[slug] = stated[slug] || {};
  const patch = FIELDS[slug];
  Object.keys(patch).forEach(function (field) {
    stated[slug][field] = patch[field];
    report.fields.push(slug + ' ' + field);
  });
  if (patch.city) {
    const found = findMaker(meta.name);
    if (found && blank(found.maker[1])) found.maker[1] = patch.city;
  }
});

JSON_FILES.forEach(function (rel) {
  const doc = read(rel);
  let n = 0;
  walk(doc, function (row) {
    const slug = String(slugOf(row)).replace(/^(edu|lab|srv|log|acc):/, '');
    const next = COUNTRY_BY_SLUG[slug] || COUNTRY_BY_SLUG[slugOf(row)];
    if (!next || !Object.prototype.hasOwnProperty.call(row, 'country')) return;
    if (row.country !== next) {
      row.country = next;
      n++;
      report.countries.push(rel + ' ' + (slugOf(row) || nameOf(row)));
    }
  });
  if (n) write(rel, doc);
});

['emerald-transformer', 'ge-vernova', 'mefta-green-transfo-energy-poland-sp-z-o-o', 'pvj-power-solutions-pvt-ltd', 'texas-transformers-and-equipment'].forEach(function (slug) {
  const meta = slugRows.find(function (row) { return row.slug === slug; });
  if (!meta) throw new Error('missing country slug ' + slug);
  const next = COUNTRY_BY_SLUG[slug];
  if (meta.country !== next) {
    meta.country = next;
    report.countries.push('company-slugs ' + slug);
  }
  const found = findMaker(meta.name);
  if (!found) return;
  if (found.group.country === next) {
    if (slug === 'texas-transformers-and-equipment' && blank(found.maker[1])) found.maker[1] = 'Dallas';
    return;
  }
  const dest = groupNamed(next);
  if (!dest) throw new Error('missing country group ' + next);
  found.group.makers.splice(found.index, 1);
  if (slug === 'texas-transformers-and-equipment' && blank(found.maker[1])) found.maker[1] = 'Dallas';
  dest.makers.push(found.maker);
  report.countries.push('census ' + slug + ' -> ' + next);
});

const usedNames = namesInUse();
LEGAL.forEach(function (item) {
  const owner = usedNames[item.name];
  if (owner && owner !== item.slug && owner !== 'census') {
    report.collisions.push(item.slug + ' would collide with ' + owner + ' as ' + item.name);
    return;
  }
  const meta = slugRows.find(function (row) { return row.slug === item.slug; });
  const found = meta ? findMaker(meta.name) : null;
  if (meta) {
    meta.name = item.name;
    report.legal.push(item.slug + ' name');
  }
  if (found) {
    found.maker[0] = item.name;
    if (item.website) found.maker[2] = item.website;
  }
  const oldName = {
    'toshiba-energy-systems': 'Toshiba Energy Systems',
    'ppc-insulators': 'PPC Insulators',
    russelectric: 'Russelectric'
  }[item.slug];
  JSON_FILES.forEach(function (rel) {
    const doc = read(rel);
    let changed = false;
    walk(doc, function (row) {
      const slug = String(slugOf(row)).replace(/^(edu|lab|srv|log|acc):/, '');
      if (slug !== item.slug && slugOf(row) !== item.slug && nameOf(row) !== oldName && nameOf(row) !== item.name) return;
      if (row.name) row.name = item.name;
      if (row.provider_name) row.provider_name = item.name;
      if (item.website && Object.prototype.hasOwnProperty.call(row, 'website')) row.website = item.website;
      changed = true;
    });
    if (changed) write(rel, doc);
  });
  if (!meta && !found) {
    let seen = false;
    JSON_FILES.forEach(function (rel) {
      walk(read(rel), function (row) {
        const id = String(slugOf(row)).replace(/^(edu|lab|srv|log|acc):/, '');
        if (id === item.slug || nameOf(row) === item.name || nameOf(row) === oldName) seen = true;
      });
    });
    if (!seen) throw new Error('legal name target missing ' + item.slug);
    report.legal.push(item.slug + ' section record');
  }
});

MERGES.forEach(function (pair) {
  const fromMeta = slugRows.find(function (row) { return row.slug === pair.from; });
  const keepMeta = slugRows.find(function (row) { return row.slug === pair.keep; });
  if (!fromMeta || !keepMeta) throw new Error('merge slug missing ' + pair.from);
  if (pair.from === 'tesar-gulf' || pair.keep === 'tesar-gulf') throw new Error('tesar-gulf is a separate entity');
  const fromStated = stated[pair.from];
  if (fromStated) {
    stated[pair.keep] = stated[pair.keep] || {};
    Object.keys(fromStated).forEach(function (field) {
      if (blank(stated[pair.keep][field])) {
        stated[pair.keep][field] = fromStated[field];
        report.carried.push(pair.keep + ' ' + field);
      }
    });
    delete stated[pair.from];
  }
  if (pair.from === 'transfomax-trafomaks' && keepMeta.country === '—') {
    keepMeta.country = 'Türkiye';
    const keepMaker = findMaker(keepMeta.name);
    const fromMaker = findMaker(fromMeta.name);
    if (keepMaker && fromMaker && blank(keepMaker.maker[1]) && !blank(fromMaker.maker[1])) {
      keepMaker.maker[1] = fromMaker.maker[1];
      report.carried.push(pair.keep + ' city');
    }
    if (keepMaker && keepMaker.group.country !== 'Türkiye') {
      const dest = groupNamed('Türkiye');
      if (!dest) throw new Error('Türkiye group missing');
      keepMaker.group.makers.splice(keepMaker.index, 1);
      dest.makers.push(keepMaker.maker);
    }
  }
  const fromMaker = findMaker(fromMeta.name);
  if (fromMaker) fromMaker.group.makers.splice(fromMaker.index, 1);
  const keepRows = slugRows.filter(function (row) { return row.slug !== pair.from; });
  slugRows.length = 0;
  keepRows.forEach(function (row) { slugRows.push(row); });
  const stub = '<!DOCTYPE html>\n<html lang="en"><head><meta charset="UTF-8"><meta http-equiv="refresh" content="0;url=/manufacturers/' + pair.keep + '/"><link rel="canonical" href="https://transformerpath.com/manufacturers/' + pair.keep + '/"><meta name="robots" content="noindex,follow"><title>Redirecting…</title></head><body><p>This company identity redirects to the canonical profile: <a href="/manufacturers/' + pair.keep + '/">/manufacturers/' + pair.keep + '/</a>.</p></body></html>\n';
  fs.mkdirSync(path.join(root, 'manufacturers', pair.from), { recursive: true });
  fs.writeFileSync(path.join(root, 'manufacturers', pair.from, 'index.html'), stub);
  report.merges.push(pair.from + ' -> ' + pair.keep);
});

if (Array.isArray(directory.companies)) {
  const drop = new Set(MERGES.map(function (pair) { return pair.from; }));
  directory.companies = directory.companies.filter(function (row) { return row && !drop.has(row.slug); });
  const touchedNames = new Set(Object.keys(FIELDS).concat(Object.keys(COUNTRY_BY_SLUG), LEGAL.map(function (item) { return item.slug; }), MERGES.map(function (pair) { return pair.keep; })));
  directory.companies.forEach(function (row) {
    if (!row || !row.slug || !touchedNames.has(row.slug)) return;
    const meta = slugRows.find(function (item) { return item.slug === row.slug; });
    if (meta && meta.name) row.name = meta.name;
    if (COUNTRY_BY_SLUG[row.slug]) row.country = COUNTRY_BY_SLUG[row.slug];
    const legal = LEGAL.find(function (item) { return item.slug === row.slug; });
    if (legal) {
      row.name = legal.name;
      if (legal.website) row.website = legal.website;
    }
    if (FIELDS[row.slug] && FIELDS[row.slug].city && blank(row.headquarters)) row.headquarters = FIELDS[row.slug].city;
  });
  if (directory.counts) directory.counts.manufacturers = require('../lib/public-company-count').read(root).publicCount;
}

if (intel && Array.isArray(intel.companies)) {
  const drop = new Set(MERGES.map(function (pair) { return pair.from; }));
  const removed = intel.companies.filter(function (row) { return row && drop.has(row.slug); });
  intel.companies = intel.companies.filter(function (row) { return row && !drop.has(row.slug); });
  intel.count = intel.companies.length;
  if (intel.research_completeness_distribution) {
    removed.forEach(function (row) {
      const key = String(row.research_completeness);
      if (!intel.research_completeness_distribution[key]) return;
      intel.research_completeness_distribution[key] -= 1;
      if (intel.research_completeness_distribution[key] <= 0) delete intel.research_completeness_distribution[key];
    });
  }
  const touched = new Set(Object.keys(FIELDS).concat(Object.keys(COUNTRY_BY_SLUG), LEGAL.map(function (item) { return item.slug; }), MERGES.map(function (pair) { return pair.keep; })));
  intel.companies.forEach(function (row) {
    if (!row || !row.slug || !touched.has(row.slug)) return;
    if (stated[row.slug]) row.stated_profile = stated[row.slug];
    const meta = slugRows.find(function (item) { return item.slug === row.slug; });
    if (meta && meta.name) row.name = meta.name;
    if (COUNTRY_BY_SLUG[row.slug]) row.country = COUNTRY_BY_SLUG[row.slug];
    const legal = LEGAL.find(function (item) { return item.slug === row.slug; });
    if (legal) {
      row.name = legal.name;
      if (legal.website) row.website = legal.website;
    }
    let score = 0;
    if (row.name && row.country) {
      score += 10;
      if (row.headquarters) score += 5;
    }
    if (row.website) score += 10;
    if (row.products && row.products.length) score += 15;
    if (row.reported_voltage) score += 10;
    if (row.reported_mva) score += 10;
    if (row.factories && row.factories.length) score += 15;
    if (row.reported_certs && row.reported_certs.length) score += 15;
    if (row.testing_capability || (row.orders_projects && row.orders_projects.length)) score += 10;
    if (row.cooling_classes && row.cooling_classes.length) score += 10;
    if (row.factories && row.factories.some(function (f) { return f && f.source_url && f.checked_at; })) score += 5;
    if (score > 100) score = 100;
    row.completeness_score = score;
  });
}

write('data/manufacturers.json', census);
write('data/company-slugs.json', slugRows);
write('data/stated-profiles.json', stated);
write('data/directory-index.json', directory);
write('data/manufacturer-intel.json', intel);

const mergesDoc = read('data/duplicate-merges.json');
MERGES.forEach(function (pair) {
  const fromMeta = { from: pair.from, to: pair.keep, shared_site: '', note: 'Approved merge 29 Nov 2026. tesar-gulf stays separate.' };
  if (!mergesDoc.merges.some(function (row) { return row.from === pair.from; })) mergesDoc.merges.push(fromMeta);
});
write('data/duplicate-merges.json', mergesDoc);

const publicCount = require('../lib/public-company-count').read(root);
const stats = read('data/site-stats.json');
stats.manufacturers = publicCount.publicCount;
stats.indexedEntities = (directory.companies || []).length;
stats.databaseHeadline = String(stats.databaseHeadline).replace(/\d[\d,]* manufacturers/, publicCount.publicCount + ' manufacturers');
if (directory.counts) directory.counts.manufacturers = publicCount.publicCount;
write('data/site-stats.json', stats);
write('data/directory-index.json', directory);
const config = read('data/config.json');
if (config.counters) config.counters.manufacturers = publicCount.publicCount;
write('data/config.json', config);
let healthText = fs.readFileSync(path.join(root, 'data/directory-health.json'), 'utf8');
healthText = healthText.replace(/"total_companies": \d+/, '"total_companies": ' + publicCount.publicCount);
fs.writeFileSync(path.join(root, 'data/directory-health.json'), healthText);
let points = fs.readFileSync(path.join(root, 'data/map-points.json'), 'utf8');
points = points.replace(/"directory":\{"manufacturers":\d+/, '"directory":{"manufacturers":' + publicCount.publicCount);
fs.writeFileSync(path.join(root, 'data/map-points.json'), points);
const sitemapDoc = read('data/manufacturer-sitemap.json');
sitemapDoc.publicCount = publicCount.publicCount;
write('data/manufacturer-sitemap.json', sitemapDoc);
let mfg = fs.readFileSync(path.join(root, 'manufacturers.html'), 'utf8');
mfg = mfg.replace(/"size"\s*:\s*\d+/, '"size": ' + publicCount.publicCount);
mfg = mfg.replace(/data-listed-count="\d+"/, 'data-listed-count="' + publicCount.publicCount + '"');
fs.writeFileSync(path.join(root, 'manufacturers.html'), mfg);

const eventTest = path.join(root, 'tests/event-batch.test.js');
let eventSrc = fs.readFileSync(eventTest, 'utf8');
eventSrc = eventSrc.replace(
  /check\('public manufacturer count is \d+', publicCount\.publicCount === \d+ && publicCount\.censusRows === \d+/,
  "check('public manufacturer count is " + publicCount.publicCount + "', publicCount.publicCount === " + publicCount.publicCount + " && publicCount.censusRows === " + publicCount.censusRows
);
fs.writeFileSync(eventTest, eventSrc);

let integrity = fs.readFileSync(path.join(root, 'data/directory-integrity.json'), 'utf8');
integrity = integrity.replace(
  'GETRA Power stays a separate profile from Getra. Both use the official Getra site. The listing is not merged.',
  'GETRA Power was merged into Getra on 29 Nov 2026. The old URL 301s to the Getra profile.'
);
fs.writeFileSync(path.join(root, 'data/directory-integrity.json'), integrity);

const redirects = [
  ['/manufacturers/getra-power/', '/manufacturers/getra/'],
  ['/manufacturers/getra-power', '/manufacturers/getra/'],
  ['/manufacturers/hainan-jinpan-jinpan-group-guilin-yangzhou/', '/manufacturers/jinpan-smart-grid-jst/'],
  ['/manufacturers/hainan-jinpan-jinpan-group-guilin-yangzhou', '/manufacturers/jinpan-smart-grid-jst/'],
  ['/manufacturers/transfomax-trafomaks/', '/manufacturers/transfomax-transformator/'],
  ['/manufacturers/transfomax-trafomaks', '/manufacturers/transfomax-transformator/'],
  ['/manufacturers/tesar-rands-group/', '/manufacturers/tesar-s-r-l/'],
  ['/manufacturers/tesar-rands-group', '/manufacturers/tesar-s-r-l/']
];
let redirFile = fs.readFileSync(path.join(root, '_redirects'), 'utf8');
if (redirFile.indexOf('# END batch-2-merges') < 0) {
  const lines = ['', '# BEGIN batch-2-merges'];
  redirects.forEach(function (row) { lines.push(row[0] + '  ' + row[1] + '  301'); });
  lines.push('# END batch-2-merges', '');
  if (!redirFile.endsWith('\n')) redirFile += '\n';
  fs.writeFileSync(path.join(root, '_redirects'), redirFile + lines.join('\n'));
}
let toml = fs.readFileSync(path.join(root, 'netlify.toml'), 'utf8');
if (toml.indexOf('from = "/manufacturers/getra-power/"') < 0) {
  const blocks = redirects.filter(function (row) { return row[0].endsWith('/'); }).map(function (row) {
    return '[[redirects]]\n  from = "' + row[0] + '"\n  to = "' + row[1] + '"\n  status = 301\n  force = true\n';
  }).join('\n');
  const anchor = '# Knowledge near-duplicates folded into the stronger page.\n';
  if (toml.indexOf(anchor) < 0) throw new Error('netlify anchor missing');
  toml = toml.replace(anchor, blocks + '\n' + anchor);
  fs.writeFileSync(path.join(root, 'netlify.toml'), toml);
}

report.publicCount = publicCount.publicCount;
report.censusRows = publicCount.censusRows;
console.log(JSON.stringify(report, null, 2));
