/* Census lookup for the free claim form. The browser reads the JSON this builds.
 * Stripe prices are not created here.
 */
'use strict';
const fs = require('fs');
const path = require('path');
const browser = require('../claim-listing');
const { censusNameKey, directoryCompanySlug } = require('./company-aliases');

function readJson(root, rel) {
  return JSON.parse(fs.readFileSync(path.join(root, rel), 'utf8'));
}

function buildClaimIndex(root) {
  root = root || path.join(__dirname, '..');
  const census = readJson(root, 'data/manufacturers.json');
  const slugRows = readJson(root, 'data/company-slugs.json');
  const map = Object.create(null);
  const nameBySlug = Object.create(null);
  slugRows.forEach(function (row) {
    if (!row || !row.name || !row.slug) return;
    map[censusNameKey(row.name)] = row.slug;
    if (!nameBySlug[row.slug]) nameBySlug[row.slug] = row.name;
  });
  const bySlug = {};
  census.forEach(function (country) {
    (country.makers || []).forEach(function (maker) {
      if (!maker || /^Served by/i.test(maker[0])) return;
      const slug = directoryCompanySlug(maker[0], map);
      if (!slug) return;
      const website = maker[2] || '';
      if (!bySlug[slug]) {
        bySlug[slug] = { name: nameBySlug[slug] || maker[0], website: website, country: country.country || '', category: 'transformer manufacturer' };
        return;
      }
      if (!bySlug[slug].website && website) bySlug[slug].website = website;
      if (!bySlug[slug].country && country.country) bySlug[slug].country = country.country;
    });
  });
  Object.keys(nameBySlug).forEach(function (slug) {
    if (!bySlug[slug]) bySlug[slug] = { name: nameBySlug[slug], website: '', country: '', category: '' };
  });
  /* Accessory and laboratory exhibitors are not census makers. A manufacturer
   * slug already in the index keeps the manufacturer record. */
  try {
    const extras = readJson(root, 'data/permanent-id-extras.json');
    (extras || []).forEach(function (row) {
      if (!row || !row.slug || bySlug[row.slug]) return;
      bySlug[row.slug] = { name: row.name || row.slug, website: '', country: row.country || '', category: row.directory === 'laboratories' ? 'testing laboratory' : row.directory === 'services' ? 'transformer service provider' : row.directory === 'accessories' ? 'transformer accessories supplier' : '' };
    });
  } catch (e) { /* extras appear after the event-batch import */ }
  try {
    const exhibitors = readJson(root, 'data/ep-shanghai-2026-exhibitors.json');
    (exhibitors.listings || []).forEach(function (row) {
      if (!row || !row.slug || row.action === 'skipped') return;
      if (row.directory !== 'accessories' && row.directory !== 'laboratories') return;
      if (bySlug[row.slug]) return;
      const site = row.website && /^https?:\/\//i.test(row.website) ? row.website : '';
      bySlug[row.slug] = { name: row.profile_name || row.exhibitor_name || row.slug, website: site, country: row.country || '', category: row.directory === 'laboratories' ? 'testing laboratory' : 'transformer accessories supplier' };
    });
  } catch (e) { /* exhibitor file is optional until the import lands */ }
  /* Logistics and laboratory profiles use the same free claim form. A slug
   * already recorded as a manufacturer keeps that record. */
  function addDirectory(rel, listKey, nameKey, category) {
    try {
      const doc = readJson(root, rel);
      const rows = Array.isArray(doc) ? doc : (doc[listKey] || []);
      rows.forEach(function (row) {
        if (!row) return;
        const slug = String(row.slug || String(row.id || '').replace(/^(?:log|lab):/, '')).trim().toLowerCase();
        if (!slug || bySlug[slug]) return;
        const name = row[nameKey] || row.name || row.company_name;
        if (!name) return;
        const site = row.website && /^https?:\/\//i.test(row.website) ? row.website : '';
        bySlug[slug] = { name: name, website: site, country: row.country || '', category: category };
      });
    } catch (e) { /* directory file is optional */ }
  }
  addDirectory('data/logistics.json', 'companies', 'company_name', 'logistics provider');
  addDirectory('data/laboratories.json', 'laboratories', 'name', 'testing laboratory');
  const ordered = {};
  Object.keys(bySlug).sort().forEach(function (slug) { ordered[slug] = bySlug[slug]; });
  return ordered;
}

// A directory role does not qualify a provider for the manufacturer badge.
function providerOnlyClaimSlugs(root) {
  root = root || path.join(__dirname, '..');
  const slugs = readJson(root, 'data/company-slugs.json');
  const map = Object.fromEntries(slugs.map(function (row) { return [censusNameKey(row.name), row.slug]; }));
  const makers = new Set();
  readJson(root, 'data/manufacturers.json').forEach(function (country) {
    (country.makers || []).forEach(function (row) {
      if (row && !/^Served by/i.test(row[0])) makers.add(directoryCompanySlug(row[0], map));
    });
  });
  const providers = new Set();
  [['logistics', 'companies'], ['laboratories', 'laboratories']].forEach(function ([file, key]) {
    (readJson(root, 'data/' + file + '.json')[key] || []).forEach(function (row) {
      const slug = String(row.slug || String(row.id || '').replace(/^(?:log|lab):/, '')).trim().toLowerCase();
      if (slug && !makers.has(slug)) providers.add(slug);
    });
  });
  return providers;
}

/* Old hub files claimed the hub slug (power-transformers, sourced, specs).
 * Pages the generator still rewrites no longer do. A page left in place
 * because it fell under the maker gate still has that anchor, and the
 * link gate treats it as a missing listing. */
function stripStaleHubClaim(dir, slug, kept) {
  if (!dir || !slug || !fs.existsSync(dir)) return;
  const needle = ' <a class="btn btn-outline btn-sm claim-listing-link" href="/claim-listing/' + slug + '/" data-claim-listing="1">Claim this listing</a>';
  fs.readdirSync(dir, { withFileTypes: true }).forEach(function (ent) {
    if (!ent.isDirectory() || (kept && kept[ent.name])) return;
    const stale = path.join(dir, ent.name, 'index.html');
    if (!fs.existsSync(stale)) return;
    const html = fs.readFileSync(stale, 'utf8');
    if (html.indexOf(needle) < 0) return;
    fs.writeFileSync(stale, html.split(needle).join(''));
    console.log('stripped hub claim link', path.relative(path.join(__dirname, '..'), stale));
  });
}

module.exports = {
  providerOnlyClaimSlugs: providerOnlyClaimSlugs,
  CONFIRM: browser.CONFIRM,
  esc: browser.esc,
  siteHost: browser.siteHost,
  emailDomain: browser.emailDomain,
  domainsMatch: browser.domainsMatch,
  reviewFlag: browser.reviewFlag,
  href: browser.href,
  payHref: browser.payHref,
  primePayPlans: browser.primePayPlans,
  checkoutUrl: browser.checkoutUrl,
  onPayClick: browser.onPayClick,
  linkHtml: browser.linkHtml,
  buildClaimIndex: buildClaimIndex,
  stripStaleHubClaim: stripStaleHubClaim
};
