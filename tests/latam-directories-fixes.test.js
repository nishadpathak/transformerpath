'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const cm = require('../lib/country-match');
const geo = require('../lib/directory-geo');
const hub = require('../lib/latam-hub');
const aliases = require('../lib/company-aliases');

// Exact country matching: Romania/Oman-type substring bugs.
assert.equal(cm.sameCountry('Romania', 'Oman'), false);
assert.equal(cm.mentionsCountry('Romania grid operator', 'Oman'), false);
assert.equal(cm.mentionsCountry('Peru tender', 'Perú'), true);
assert.equal(cm.sameCountry('Brasil', 'Brazil'), true);
assert.equal(cm.sameCountry('México', 'Mexico'), true);

const model = geo.loadModel();
const docs = geo.buildDocuments(model);
const latam = geo.latamRows(model);
assert(latam.some((r) => r.slug === 'mexico'), 'Mexico in LatAm roster');
assert(latam.some((r) => r.slug === 'panama'), 'Panama census added');
assert(latam.some((r) => r.slug === 'costa-rica'), 'Costa Rica census added');
const total = latam.reduce((n, r) => n + r.count, 0);

for (const lang of Object.keys(hub.PATHS)) {
  const doc = docs.find((d) => d.file === hub.FILES[lang]);
  assert(doc, lang + ' hub doc');
  assert.equal(doc.count, total, lang + ' count reconciles');
  assert(doc.html.includes('application/ld+json'), lang + ' schema');
  assert(doc.html.includes('hreflang="es"') && doc.html.includes('hreflang="pt-BR"'), lang + ' hreflang');
}
assert(docs.find((d) => d.file === hub.FILES.es).html.includes('/laboratories/cidet-sabaneta/es/'));
assert(docs.find((d) => d.file === hub.FILES['pt-BR']).html.includes('/services/reinhausen-brasil/pt-br/'));

const brazil = docs.find((d) => d.file === 'directory/country/brazil/index.html');
assert(brazil.html.includes('application/ld+json'));
assert(brazil.html.includes('/markets/brazil/') && brazil.html.includes('/grids/brazil/'));
assert(brazil.html.includes('across all roles'), 'count basis labelled');
assert(!brazil.html.includes('Magnetron Brasil'), 'false manufacturer removed');

// Safe merges + redirects.
assert.equal(aliases.resolveCompanyAlias('Transformadores Zetrak').slug, 'zetrak');
assert.equal(aliases.resolveCompanyAlias('Faraday Transformadores').slug, 'faraday');
assert.equal(aliases.resolveCompanyAlias('Transformadores Tadeo Czerweny S.A.').slug, 'tadeo-czerweny');
assert.equal(aliases.resolveCompanyAlias('Transformadores Miron').slug, 'miron');
const redirects = fs.readFileSync('_redirects', 'utf8');
for (const slug of ['transformadores-zetrak', 'faraday-transformadores', 'transformadores-tadeo-czerweny-s-a', 'transformadores-miron', 'magnetron-brasil']) {
  assert(redirects.includes('/manufacturers/' + slug + '/'), slug + ' redirect');
}

// Missing companies sourced official only.
const companies = JSON.parse(fs.readFileSync('data/companies.json', 'utf8')).companies;
for (const name of ['PRODELCA S.A.', 'Transformadores FOIS S.A.', 'SJ Transformadores', 'Tecnelectro Costa Rica', 'Veltron Power', 'JG Electric S.A.', 'Testing El Salvador', 'REMOELECTRIC', 'Casa McGregor', 'SERMAG', 'INGELMECO']) {
  const row = companies.find((c) => c.name === name);
  assert(row && /^https:\/\//.test(row.website), name + ' present with official site');
}
assert.equal(companies.find((c) => c.name === 'Casa McGregor').roles[0], 'Transformer Supplier');
assert(!companies.some((c) => c.name === 'Magnetron Brasil'));
assert.equal(companies.filter((c) => c.name === 'Zetrak').length, 1);

console.log('LATAM directories fixes: exact matching, Mexico roster, schema/links, merges, sourced additions passed. Total LatAm census=' + total);
