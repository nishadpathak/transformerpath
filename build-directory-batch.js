/* Hubs and profiles for directory sections that did not already have a
 * builder: approved vendors, EPC, monitoring software, recycling, and the
 * 20 Nov 2026 manufacturer listings. Outreach flags are not written into HTML.
 * GCC countries render as GCC.
 */
'use strict';
const fs = require('fs');
const outreach = require('./lib/directory-outreach');
const metaDesc = require('./lib/meta-description');
const eventBadges = require('./event-badges');
const STATED = JSON.parse(fs.readFileSync('data/stated-profiles.json', 'utf8'));

const abs = (html) => html.replace(/(href|src)="(?!https?:|mailto:|tel:|#|\/|data:)([^"]+)"/g, '$1="/$2"');
const HEAD = abs(fs.readFileSync('_partials/header.html', 'utf8').trim());
const FOOT = abs(fs.readFileSync('_partials/footer.html', 'utf8').trim());

function esc(s) {
  return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
function locOf(row) {
  const country = outreach.publicCountry(row.country);
  if (country === 'GCC') return 'GCC';
  return [row.state, country].filter(Boolean).join(', ') || '—';
}

const SECTIONS = [
  { file: 'data/approved-vendors.json', dir: 'approved-vendors', hub: 'approved-vendors.html', title: 'Approved vendors', blurb: 'Transformer manufacturers and insulating-oil suppliers named on a utility approved-vendor list. Free unclaimed listings.' },
  { file: 'data/epc-contractors.json', dir: 'epc', hub: 'epc.html', title: 'EPC & substation builders', blurb: 'Engineering, procurement and construction firms that build substations and transmission projects. Free unclaimed listings.' },
  { file: 'data/monitoring-software.json', dir: 'monitoring', hub: 'monitoring.html', title: 'Transformer monitoring software', blurb: 'Sensors, dissolved-gas tools and asset-management software used on transformers. Free unclaimed listings.' },
  { file: 'data/recycling.json', dir: 'recycling', hub: 'recycling.html', title: 'Recycling & oil disposal', blurb: 'Companies that collect, recycle or dispose of transformer oil and electrical equipment. Free unclaimed listings.' },
  { file: 'data/manufacturer-listings.json', dir: 'manufacturers', hub: 'manufacturer-listings.html', title: 'Manufacturer listings', blurb: 'Transformer manufacturers added as free unclaimed listings. These pages sit beside the main manufacturer census.' },
  { file: 'data/supplier-listings.json', dir: 'suppliers', hub: 'suppliers.html', title: 'Suppliers, distributors & services', blurb: 'Distributors, representatives, containment and handling-equipment suppliers, and field-service firms around transformers — listed separately from manufacturers so factory capability is never implied. Free unclaimed listings.' }
];

const epcIntelLinks = (() => {
  const urls = {};
  const doc = JSON.parse(fs.readFileSync('data/intel.json','utf8'));
  Object.values(doc).forEach(block => ((block && block.items) || []).forEach(it => { if(it.url && Array.isArray(it.related_epc_slugs)) urls[it.url] = it.related_epc_slugs; }));
  let generated = [];
  try { generated = JSON.parse(fs.readFileSync('data/intel-item-pages.json','utf8')).source_items || []; } catch(e) {}
  const bySlug = {};
  generated.forEach(it => {
    if (!it || !/^\/intel\/\d{4}\/\d{2}\/[a-z0-9-]+\/$/.test(it.path) || !fs.existsSync('.' + it.path + 'index.html')) return;
    (urls[it.url] || []).forEach(slug => (bySlug[slug] ||= []).push(it));
  });
  return bySlug;
})();
function profile(section, row) {
  const url = 'https://transformerpath.com/' + section.dir + '/' + row.slug + '/';
  const loc = locOf(row);
  const page = '<!DOCTYPE html>\n<html lang="en" data-theme="dark"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0">' +
    '<title>' + esc(row.name) + ' — ' + esc(section.title) + ' | TransformerPath</title>' +
    '<meta name="description" content="' + esc(metaDesc.metaDescription(outreach.scrubPublic(row.description || ''), metaDesc.profileFallback({ name: row.name, category: outreach.scrubPublic(row.category || '') || section.title, city: row.city, country: outreach.publicCountry(row.country) }))) + '">' +
    '<link rel="canonical" href="' + url + '">' +
    '<meta name="robots" content="index,follow">' +
    '<link rel="stylesheet" href="../../style.css?v=14"><link rel="icon" type="image/svg+xml" href="../../brand/favicon.svg">' +
    '</head><body>\n' + HEAD + '\n<main id="main" tabindex="-1" style="max-width:900px;margin:0 auto;padding:44px 20px 88px">' +
    '<nav style="font-size:.8rem;color:var(--muted)"><a href="../../' + section.hub + '">' + esc(section.title) + '</a> › ' + esc(row.name) + '</nav>' +
    '<h1>' + esc(row.name) + '</h1>' +
    (function () {
      if (section.dir !== 'monitoring') return '';
      const shown = eventBadges.htmlFor({ slug: row.slug, name: row.name });
      const note = STATED[row.slug] && STATED[row.slug].event_note;
      return (shown ? '<p class="profile-events">' + shown + '</p>' : '') +
        (note ? '<p data-event-note="1">' + esc(note) + '</p>' : '');
    })() +
    (row.category ? '<p style="color:var(--muted)">' + esc(outreach.scrubPublic(row.category)) + '</p>' : '') +
    '<p>' + esc(metaDesc.visibleText(outreach.scrubPublic(row.description || ''))) + '</p>' +
    (section.dir === 'manufacturers' ? require('./lib/ep-shanghai-floor').standTagHtml(row.slug) : '') +
    require('./lib/stated-profile').extraFacts(row) +
    '<p>Location: ' + esc(loc) + (row.website ? ' · <a href="' + esc(row.website) + '"' + (section.dir === 'manufacturers' ? ' target="_blank" rel="noopener nofollow" data-track="official_website_click" data-track-manufacturer="' + esc(row.name) + '"' : '') + '>Official website</a>' : '') + '</p>' +
    (row.source ? '<p style="font-size:.85rem;color:var(--muted);overflow-wrap:anywhere">Source: ' + (/^https?:\/\//i.test(row.source) ? '<a href="' + esc(row.source) + '" rel="noopener">Official evidence</a>' : esc(row.source)) + '.' + (/^\d{4}-\d{2}-\d{2}/.test(String(row.last_verified || '')) ? ' Checked ' + esc(row.last_verified) + '.' : '') + '</p>' : '') +
    (section.dir === 'epc' && (epcIntelLinks[row.slug] || []).length ? '<h2>Related Intel</h2><ul>' + epcIntelLinks[row.slug].map(it => '<li><a href="' + esc(it.path) + '">' + esc(it.title) + '</a> · <time datetime="' + esc(it.date) + '">' + esc(it.date) + '</time></li>').join('') + '</ul>' : '') +
    '<p style="font-size:.78rem;color:var(--muted)">Unclaimed directory listing. It is not a certification or an endorsement.</p>' +
    ((section.dir === 'manufacturers' || section.dir === 'epc' || section.dir === 'suppliers') ? require('./lib/paid-listings').profileClaimBlockHtml({ companySlug: row.slug, trackName: row.name, omitVerified: row.manufacturer_verification_eligible === false, omitClaimLink: !fs.existsSync('claim-listing/' + row.slug + '/index.html') }) : '') +
    (section.dir === 'manufacturers' ? '<p><a href="../../correct-company.html?company=' + encodeURIComponent(row.name) + '" data-track="manufacturer_correction_started" data-track-manufacturer="' + esc(row.name) + '">Suggest a correction →</a></p>' : '') +
    '</main>\n' + FOOT + '\n<script src="../../consent.js" defer></script>\n<script src="../../analytics.js" defer></script>\n</body></html>\n';
  if (outreach.leaked(page) || outreach.leakedPlace(page)) throw new Error('outreach or place flag leaked into ' + url);
  fs.mkdirSync(section.dir + '/' + row.slug, { recursive: true });
  fs.writeFileSync(section.dir + '/' + row.slug + '/index.html', page);
}

function hub(section, rows) {
  const publicRows = rows.map(function (row) {
    const copy = outreach.publicCopy(row);
    copy.country = outreach.publicCountry(row.country);
    if (copy.country === 'GCC') copy.state = '';
    return copy;
  });
  const embedded = JSON.stringify(publicRows).replace(/<\/script/gi, '<\\/script');
  if (outreach.leaked(embedded) || outreach.leakedPlace(embedded)) throw new Error('outreach or place flag leaked into ' + section.hub);
  const cards = publicRows.map(function (row) {
    const loc = row.country === 'GCC' ? 'GCC' : ([row.state, row.country].filter(Boolean).join(', ') || '—');
    return '<article class="card" style="padding:16px 18px;margin:0 0 12px">' +
      '<h2 style="margin:0 0 6px;font-size:1.15rem"><a href="/' + section.dir + '/' + esc(row.slug) + '/">' + esc(row.name) + '</a></h2>' +
      '<p style="margin:0 0 6px;color:var(--muted);font-size:.88rem">' + esc(loc) + (row.category ? ' · ' + esc(row.category) : '') + '</p>' +
      '<p style="margin:0 0 8px">' + esc(row.description || '') + '</p>' +
      (row.website ? '<a href="' + esc(row.website) + '">Official website</a>' : '') +
      '</article>';
  }).join('\n');
  const html = '<!DOCTYPE html>\n<html lang="en" data-theme="dark"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0">' +
    '<title>' + esc(section.title) + ' | TransformerPath</title>' +
    '<meta name="description" content="' + esc(section.blurb) + '">' +
    '<link rel="canonical" href="https://transformerpath.com/' + section.hub + '">' +
    '<meta name="robots" content="index,follow">' +
    '<link rel="stylesheet" href="style.css?v=14"><link rel="stylesheet" href="tp-nav.css?v=15">' +
    '</head><body>\n' + HEAD + '\n<main id="main" tabindex="-1" style="max-width:980px;margin:0 auto;padding:40px 20px 80px">' +
    '<nav style="font-size:.82rem;color:var(--muted)"><a href="directory.html">Directory</a> › ' + esc(section.title) + '</nav>' +
    '<h1>' + esc(section.title) + '</h1>' +
    '<p class="lead" style="color:var(--muted)">' + esc(section.blurb) + '</p>' +
    '<p style="font-weight:800;color:var(--accent)">' + rows.length + ' listings</p>' +
    cards +
    '</main>\n' + FOOT + '\n<script>window.__TP_SECTION__=' + embedded + ';</script>\n</body></html>\n';
  if (outreach.leaked(html) || outreach.leakedPlace(html)) throw new Error('outreach or place flag leaked into ' + section.hub);
  fs.writeFileSync(section.hub, require('./lib/shadow-asset-paths').rootAbsoluteAssets(html));
  console.log(section.hub + ' wrote ' + rows.length);
}

SECTIONS.forEach(function (section) {
  if (!fs.existsSync(section.file)) {
    console.log(section.hub + ' skipped, no ' + section.file);
    return;
  }
  const doc = JSON.parse(fs.readFileSync(section.file, 'utf8'));
  const rows = doc.companies || [];
  rows.forEach(function (row) { profile(section, row); });
  hub(section, rows);
});
