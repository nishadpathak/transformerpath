/* Page facts for titles, descriptions, JSON-LD and internal links.
 *
 * Every string is taken from a data file or from the page's own heading and
 * meta description. Missing facts are omitted.
 */
'use strict';

const fs = require('fs');
const path = require('path');
const { resolveStatus } = require('./event-status');
const { ALIASES, slugify: aliasSlugify } = require('./company-aliases');
const html = require('./seo-html');
const schema = require('./seo-schema');
const { collapse, cutWord, uncutDescription, titleKeepingCountry } = require('./seo-fit');
const parentsLib = require('./company-parents');
const manufacturerSpecs = require('./manufacturer-specs');
const sourcedSpec = require('./sourced-spec-fields');
const headOffice = require('./head-office');
const eventSeo = require('./event-seo');
const eventAeo = require('./event-aeo');
const stepLocale = require('./step-locale');
const { statedPlace } = require('./stated-place');
const { accessoryPublicSlug } = require('./accessory-slug');
const titleMeta = require('./seo-title-meta');
const intelItemPages = require('./intel-item-pages');

/* Source-URL key for the Intel page map. This is check-seo.js's exact
 * normalization (scheme/trailing-slash/query stripped, lowercased): the
 * map and the check must derive the same key from the same source URL. */
function intelSourceKey(u) {
  return String(u || '').replace(/^https?:\/\//i, '').replace(/\/+$/, '').split('?')[0].toLowerCase();
}

const TYPE_LABEL = {
  PT: 'power', DT: 'distribution', DRY: 'dry-type', TX: 'transformer',
  SR: 'reactor', IT: 'instrument'
};
const PRODUCT_HUB = {
  PT: '/manufacturers/power-transformers/',
  DT: '/manufacturers/distribution-transformers/',
  DRY: '/manufacturers/dry-type-transformers/'
};
const COUNTRY_MARKET = {
  uae: 'uae', 'united arab emirates': 'uae', 'saudi arabia': 'saudi-arabia',
  india: 'india', china: 'china', usa: 'usa', 'united states': 'usa',
  germany: 'germany', türkiye: 'turkiye', turkey: 'turkiye', brazil: 'brazil',
  vietnam: 'vietnam', 'south korea': 'south-korea', korea: 'south-korea',
  japan: 'japan', italy: 'italy', france: 'france', spain: 'spain',
  netherlands: 'netherlands', poland: 'poland', sweden: 'sweden', chile: 'chile',
  colombia: 'colombia', peru: 'peru', taiwan: 'taiwan', czechia: 'czechia',
  norway: 'norway', venezuela: 'venezuela', finland: 'finland', nigeria: 'nigeria',
  argentina: 'argentina', egypt: 'egypt', bulgaria: 'bulgaria', austria: 'austria',
  romania: 'romania', uzbekistan: 'uzbekistan', canada: 'canada', mexico: 'mexico',
  'south africa': 'south-africa', indonesia: 'indonesia', thailand: 'thailand',
  pakistan: 'pakistan', 'united kingdom': 'united-kingdom'
};
const SECTION = {
  manufacturers: 'Manufacturers', directory: 'Directory', events: 'Events', markets: 'Markets',
  accessories: 'Accessories', knowledge: 'Knowledge', utilities: 'Utilities',
  grids: 'Grids', projects: 'Projects', tenders: 'Tenders', topics: 'Topics',
  applications: 'Applications', components: 'Components', books: 'Books', learn: 'Learn',
  'case-studies': 'Case studies', materials: 'Materials', media: 'Media',
  bottlenecks: 'Bottlenecks', guides: 'Guides', intel: 'Intel',
  parts: 'Transformer parts', 'claim-listing': 'Claim a listing', laboratories: 'Testing labs',
  services: 'Service and repair', logistics: 'Logistics', epc: 'EPC contractors',
  machinery: 'Machinery', 'rental-emergency': 'Rental and emergency', education: 'Education',
  monitoring: 'Monitoring', recycling: 'Recycling', jobs: 'Jobs', tools: 'Tools',
  specs: 'Specifications', design: 'Design book', 'factory-path': 'Factory path',
  'engineer-track': 'Engineer track'
};

/* Topical clusters: guides follow the engineering lifecycle; every
 * cluster page links across manufacturers / tenders / countries /
 * guides with 3-6 descriptive anchors (see relatedFor). */
const GUIDE_CLUSTER = {
  'transformer-inquiry': ['Ratings & Specs', 'ratings-specs'],
  'reading-a-transformer-nameplate': ['Ratings & Specs', 'ratings-specs'],
  'cooling-and-temperature-rise': ['Ratings & Specs', 'ratings-specs'],
  'vector-group-and-paralleling': ['Ratings & Specs', 'ratings-specs'],
  'factory-acceptance-tests': ['Testing & Diagnostics', 'testing-diagnostics'],
  'site-tests-before-energization': ['Testing & Diagnostics', 'testing-diagnostics'],
  'frequency-response-analysis': ['Testing & Diagnostics', 'testing-diagnostics'],
  'dissolved-gas-analysis': ['Testing & Diagnostics', 'testing-diagnostics'],
  'insulating-liquid-acceptance': ['Testing & Diagnostics', 'testing-diagnostics'],
  'loading-above-nameplate': ['Operation & Loading', 'operation-loading'],
  'us-eu-grid-equipment': ['Ratings & Specs', 'ratings-specs']
};
const GUIDE_LIFECYCLE = [
  ['transformer-inquiry', 'Write the transformer inquiry'],
  ['reading-a-transformer-nameplate', 'Read the transformer nameplate'],
  ['cooling-and-temperature-rise', 'Cooling codes and temperature rise (IEC 60076-2)'],
  ['vector-group-and-paralleling', 'Vector group and paralleling'],
  ['factory-acceptance-tests', 'IEC 60076-1 factory acceptance tests'],
  ['site-tests-before-energization', 'Site tests before energization'],
  ['frequency-response-analysis', 'Frequency-response traces (IEC 60076-18)'],
  ['dissolved-gas-analysis', 'Dissolved-gas results (IEC 60599)'],
  ['insulating-liquid-acceptance', 'Insulating liquid acceptance (IEC 60422)'],
  ['loading-above-nameplate', 'IEEE C57.91 loading guide']
];
function titleCaseSlug(slug) {
  return String(slug || '').split('-').filter(Boolean).map(function (w) {
    return w.length <= 3 && /^(usa|uae|gcc)$/.test(w) ? w.toUpperCase()
      : w.charAt(0).toUpperCase() + w.slice(1);
  }).join(' ');
}
function marketCountryName(slug) {
  const hit = Object.keys(COUNTRY_MARKET).find(function (k) { return COUNTRY_MARKET[k] === slug; });
  return hit ? titleCaseSlug(hit.replace(/ /g, '-')) : titleCaseSlug(slug);
}
const MONTHS = {
  jan: '01', feb: '02', mar: '03', apr: '04', may: '05', jun: '06',
  jul: '07', aug: '08', sep: '09', oct: '10', nov: '11', dec: '12'
};

function readJson(p, fb) {
  try { return JSON.parse(fs.readFileSync(p, 'utf8')); }
  catch (e) { return fb; }
}
function slugify(s) {
  return String(s || '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
    .trim().replace(/&/g, 'and').replace(/['’´]/g, '').replace(/[^a-z0-9]+/g, '-')
    .replace(/-+/g, '-').replace(/^-|-$/g, '');
}
function norm(s) {
  return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, ' ').trim().replace(/\s+/g, ' ');
}
function normUrl(u) {
  return String(u || '').replace(/^https?:\/\//i, '').replace(/\/+$/, '').split('?')[0].toLowerCase();
}
function sourceDate(text) {
  const s = String(text || '');
  const full = s.match(/(\d{1,2})\s+([A-Za-z]{3,})\s+(\d{4})/);
  if (full) {
    const mon = MONTHS[full[2].slice(0, 3).toLowerCase()];
    if (mon) return full[3] + '-' + mon + '-' + String(full[1]).padStart(2, '0');
  }
  const iso = s.match(/\b(\d{4}-\d{2}-\d{2})\b/);
  if (iso) return iso[1];
  const ym = s.match(/\b([A-Za-z]{3,})\s+(\d{4})\b/);
  if (ym) {
    const mon = MONTHS[ym[1].slice(0, 3).toLowerCase()];
    if (mon) return ym[2] + '-' + mon;
  }
  return '';
}
function wordHas(hay, needle) {
  if (!needle || needle.length < 6) return false;
  const re = new RegExp('(^|[^a-z0-9])' + needle.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '([^a-z0-9]|$)', 'i');
  return re.test(hay);
}

function load() {
  const companies = {};
  const byCountry = {};
  const aliasStubs = {};
  Object.keys(ALIASES).forEach(function (k) {
    const src = aliasSlugify(k);
    const dest = ALIASES[k] && ALIASES[k].slug;
    if (src && dest && src !== dest) aliasStubs[src] = dest;
  });
  [
    ['cg-power', 'cg-power-and-industrial-solutions'],
    ['prolec-ge-ge-vernova', 'prolec-ge'],
    ['prolec-ge-brasil', 'prolec-ge'],
    ['prolec-ge-waukesha', 'prolec-ge'],
    ['hico-america-hyosung', 'hyosung-heavy-industries']
  ].forEach(function (p) { aliasStubs[p[0]] = p[1]; });

  const slugs = readJson('data/company-slugs.json', []);
  slugs.forEach(function (r) {
    if (!r || !r.slug || aliasStubs[r.slug]) return;
    companies[r.slug] = {
      name: r.name, slug: r.slug, country: r.country || '', city: '',
      types: [], website: '', indexable: !!r.indexable, kv: null, mva: null, certs: []
    };
  });

  const manuf = readJson('data/manufacturers.json', []);
  manuf.forEach(function (g) {
    (g.makers || []).forEach(function (m) {
      if (!m || /^Served by/i.test(m[0] || '')) return;
      const key = norm(m[0]);
      Object.keys(companies).forEach(function (slug) {
        const c = companies[slug];
        if (norm(c.name) !== key) return;
        if (!c.city && m[1]) c.city = m[1];
        if (!c.website && m[2]) c.website = m[2];
        String(m[3] || '').split(',').forEach(function (t) {
          t = t.trim();
          if (t && c.types.indexOf(t) === -1) c.types.push(t);
        });
        if (!c.country && g.country) c.country = g.country;
      });
    });
  });

  const tiers = readJson('data/manufacturer-tiers.json', []);
  const tierByName = {};
  tiers.forEach(function (t) { if (t && t.name) tierByName[norm(t.name)] = t; });
  Object.keys(companies).forEach(function (slug) {
    const c = companies[slug];
    const t = tierByName[norm(c.name)];
    if (!t) return;
    if (typeof t.kv === 'number') c.kv = t.kv;
    if (typeof t.mva === 'number') c.mva = t.mva;
    if (Array.isArray(t.certs)) c.certs = t.certs.filter(Boolean);
    if (!c.website && t.site) c.website = t.site;
    if (!c.country && t.country) c.country = t.country;
  });
  Object.keys(companies).forEach(function (slug) {
    const c = companies[slug];
    if (!c.indexable) return;
    const k = c.country || '';
    if (!byCountry[k]) byCountry[k] = [];
    byCountry[k].push(c);
  });

  const accessories = {};
  const acc = readJson('data/accessories.json', {});
  (acc.suppliers || []).forEach(function (s) {
    if (!s || !s.name) return;
    const slug = accessoryPublicSlug(s);
    accessories[slug] = {
      name: s.name,
      slug: slug,
      country: s.country || '',
      city: s.city || '',
      region: s.state || '',
      website: s.website || '',
      email: s.email || '',
      categories: (s.categories || []).slice(0, 4),
      listedLocationType: s.listing_location_type || '',
      description: s.description || ''
    };
  });

  const events = readJson('data/events.json', []);
  const eventByName = {};
  events.forEach(function (ev) {
    if (ev && ev.n) eventByName[norm(ev.n)] = ev;
  });

  const intelByUrl = {};
  const intelByTitle = {};
  function addIntel(it) {
    if (!it || !it.title) return;
    intelByTitle[norm(it.title)] = it;
    if (it.url) intelByUrl[normUrl(it.url)] = it;
  }
  const intelDoc = readJson('data/intel.json', {});
  if (intelDoc && !Array.isArray(intelDoc)) {
    Object.keys(intelDoc).forEach(function (k) {
      ((intelDoc[k] && intelDoc[k].items) || []).forEach(addIntel);
    });
  }
  const news = readJson('data/intel-news.json', []);
  if (Array.isArray(news)) news.forEach(addIntel);

  /* Source URL -> the item's permanent /intel/YYYY/MM/<slug>/ page.
   * Built with the same selection build-intel-item-pages.js uses, so a
   * URL is mapped exactly when the item really gets a page. check-seo.js
   * (PR #805) reads this map as cat.intelPageByUrl and requires the
   * NewsArticle node on intel.html to carry it as its url. */
  const intelPageByUrl = {};
  intelItemPages.selectItems(intelDoc && !Array.isArray(intelDoc) ? intelDoc : {}).forEach(function (p) {
    const key = intelSourceKey(p.url);
    if (key && !intelPageByUrl[key]) intelPageByUrl[key] = schema.ORIGIN + p.path;
  });

  const tenders = {};
  const tenderDoc = readJson('data/tenders.json', {});
  ((tenderDoc && tenderDoc.tenders) || []).forEach(function (t) {
    if (t && t.title) tenders[slugify(t.title)] = t;
  });

  const pages = {};
  const SKIP_DIR = { node_modules: 1, dist: 1, transformerpath: 1, functions: 1, vendor: 1, coverage: 1 };
  function walk(dir, prefix) {
    if (!fs.existsSync(dir)) return;
    fs.readdirSync(dir, { withFileTypes: true }).forEach(function (e) {
      if (e.name.charAt(0) === '.') return;
      if (!prefix && SKIP_DIR[e.name]) return;
      const rel = prefix ? prefix + '/' + e.name : e.name;
      const abs = path.join(dir, e.name);
      if (e.isDirectory()) {
        if (SKIP_DIR[e.name]) return;
        walk(abs, rel);
      } else if (e.name.endsWith('.html')) pages[rel] = html.publicPath(rel);
    });
  }
  walk('.', '');

  const published = {};
  Object.keys(pages).forEach(function (rel) { published[pages[rel]] = rel; });

  let intelArticles = [];
  if (fs.existsSync('intel.html')) {
    intelArticles = extractArticles(fs.readFileSync('intel.html', 'utf8'), intelByUrl, intelByTitle);
  }

  const langs = {};
  return {
    companies: companies,
    byCountry: byCountry,
    aliasStubs: aliasStubs,
    accessories: accessories,
    events: events,
    eventByName: eventByName,
    intelArticles: intelArticles,
    intelPageByUrl: intelPageByUrl,
    tenders: tenders,
    intelByTitle: intelByTitle,
    pages: pages,
    published: published,
    langs: langs
  };
}

function extractArticles(source, byUrl, byTitle) {
  const out = [];
  const seen = {};
  const re = /<article class="intel-post"[^>]*\bid="([^"]+)"[^>]*>([\s\S]*?)<\/article>/g;
  let m;
  while ((m = re.exec(source))) {
    const id = m[1];
    if (seen[id]) continue;
    seen[id] = 1;
    const body = m[2];
    const headline = html.stripTags((body.match(/<h3\b[^>]*>([\s\S]*?)<\/h3>/i) || [])[1] || '');
    const href = (body.match(/<a[^>]*href="([^"]+)"/i) || [])[1] || '';
    const dateText = html.decode((body.match(/class="intel-date"[^>]*>([^<]+)/i) || [])[1] || '');
    const src = html.stripTags((body.match(/class="src">([\s\S]*?)<\/span>/i) || [])[1] || '');
    const cardDate = sourceDate(dateText);
    const rec = byUrl[normUrl(href)] || byTitle[norm(headline)] || null;
    let datePublished = cardDate;
    if (rec && rec.date_iso && cardDate && rec.date_iso.slice(0, cardDate.length) === cardDate) {
      datePublished = cardDate.length === 10 ? rec.date_iso : cardDate;
    } else if (!datePublished && rec) {
      const structured = sourceDate(rec.date_iso || rec.publication_date || rec.src || '');
      // Use a structured day only when the card did not contradict it.
      if (!dateText) datePublished = structured;
    }
    let publisher = src;
    if (!publisher && rec && rec.src) publisher = String(rec.src).split('·')[0].split('[')[0].trim();
    const author = rec && rec.author ? String(rec.author) : '';
    if (!headline || !datePublished || !publisher) continue;
    out.push({
      id: id,
      headline: headline,
      datePublished: datePublished,
      publisher: publisher,
      author: author,
      sourceUrl: /^https?:\/\//i.test(href) ? href : '',
      text: (headline + ' ' + html.stripTags((body.match(/class="intel-sowhat">([\s\S]*?)<\/p>/i) || [])[1] || '')).slice(0, 400)
    });
  }
  return out;
}

function classify(rel, cat) {
  if (rel === 'index.html') return 'home';
  if (rel === 'intel.html') return 'intel';
  let m = rel.match(/^manufacturers\/([^/]+)\/index\.html$/);
  if (m) {
    if (cat.aliasStubs[m[1]]) return 'redirect';
    if (cat.companies[m[1]]) return 'manufacturer';
    return 'hub';
  }
  if (/^manufacturers\/[^/]+\.html$/.test(rel)) return 'country';
  if (/^guides\/[^/]+\/index\.html$/.test(rel)) return 'guide';
  if (/^tenders\/country\/[^/]+\/index\.html$/.test(rel)) return 'tender-country';
  if (/^tenders\/[^/]+\/index\.html$/.test(rel)) return 'tender';
  if (/^grids\/[^/]+\/index\.html$/.test(rel)) return 'grid';
  if (/^intel\/\d{4}\/\d{2}\/[^/]+\/index\.html$/.test(rel)) return 'intel-item';
  if (/^events\/[^/]+\/index\.html$/.test(rel)) return 'event';
  if (/^markets\/[^/]+\/index\.html$/.test(rel)) return 'market';
  m = rel.match(/^accessories\/([^/]+)\/index\.html$/);
  if (m) return cat.accessories[m[1]] ? 'accessory' : 'hub';
  if (rel.indexOf('/') === -1) return 'static';
  return 'section';
}

let officeIndex = null;
function offices() {
  if (!officeIndex) officeIndex = headOffice.load();
  return officeIndex;
}

function placeOf(rec) {
  return [statedPlace(rec && rec.city), statedPlace(rec && rec.country)].filter(Boolean).join(', ');
}

const CATEGORY_TYPE = {
  'power-transformers': 'PT',
  'distribution-transformers': 'DT',
  'dry-type-transformers': 'DRY'
};

function categoryOf(rel) {
  const m = String(rel || '').match(/^manufacturers\/(power-transformers|distribution-transformers|dry-type-transformers)(?:\/([^/]+))?\/index\.html$/);
  if (!m) return null;
  return { hub: m[1], type: CATEGORY_TYPE[m[1]], countrySlug: m[2] || '' };
}

function specLandingOf(rel) {
  const m = String(rel || '').match(/^manufacturers\/specs\/([^/]+)\/index\.html$/);
  if (!m) return null;
  try {
    return sourcedSpec.landings(sourcedSpec.load()).find(function (page) { return page.slug === m[1]; }) || null;
  } catch (e) { return null; }
}

function sourcedHubOf(rel) {
  const m = String(rel || '').match(/^manufacturers\/sourced\/([^/]+)\/index\.html$/);
  if (!m || m[1] === 'index.html') return null;
  try {
    return manufacturerSpecs.hubs(manufacturerSpecs.load()).find(function (h) { return h.slug === m[1]; }) || null;
  } catch (e) { return null; }
}

function listedCompanies(cat, type, countrySlug) {
  return Object.keys(cat.companies).map(function (slug) { return cat.companies[slug]; }).filter(function (c) {
    if (!c || !c.indexable) return false;
    if (type && (c.types || []).indexOf(type) === -1) return false;
    if (countrySlug && aliasSlugify(c.country) !== countrySlug) return false;
    return true;
  }).sort(function (a, b) { return a.name.localeCompare(b.name); });
}

function listEntries(rows) {
  return rows.map(function (c) {
    return {
      name: c.name,
      url: schema.ORIGIN + '/manufacturers/' + c.slug + '/',
      country: c.country || ''
    };
  });
}
function knownProductPhrase(types) {
  const labels = (types || []).map(function (t) { return TYPE_LABEL[t] || ''; }).filter(Boolean);
  if (!labels.length) return '';
  return productPhrase(types);
}

/* Title, description, and the place fields printed for one manufacturer.
 * A missing city, country, or product category is left out. A dash in the
 * census is missing data, not a place and not a category. */
function manufacturerListingCopy(c) {
  const country = statedPlace(c && c.country);
  const city = statedPlace(c && c.city);
  const prods = knownProductPhrase(c && c.types);
  const name = (c && c.name) || '';
  const copy = titleMeta.companyCopy(name, country, prods, city);
  return { title: copy.title, description: copy.description, city: city, country: country, prods: prods };
}
function productPhrase(types) {
  let labels = (types || []).map(function (t) { return TYPE_LABEL[t] || ''; }).filter(Boolean);
  const specific = labels.filter(function (l) { return l !== 'transformer'; });
  if (specific.length) labels = specific;
  const unique = [];
  labels.forEach(function (l) { if (unique.indexOf(l) === -1) unique.push(l); });
  if (!unique.length) return 'transformers';
  if (unique.length === 1) {
    if (unique[0] === 'transformer') return 'transformers';
    if (unique[0] === 'reactor') return 'reactors';
    return unique[0] + ' transformers';
  }
  const head = unique.slice(0, 2).map(function (l) {
    return l === 'reactor' ? 'reactors' : l;
  });
  return head.join(' and ') + ' transformers';
}

function crumb(name, item) { return { name: name, item: item }; }
function publishedPath(cat, pathOnly) {
  return !cat || pathOnly === '/' || !!(cat.published && cat.published[pathOnly]);
}
function countryCrumb(cat, country) {
  if (!country) return null;
  const slug = slugify(country);
  const makers = '/manufacturers/' + slug + '.html';
  if (publishedPath(cat, makers)) return crumb(country, schema.ORIGIN + makers);
  const market = COUNTRY_MARKET[String(country).toLowerCase()];
  if (market && publishedPath(cat, '/markets/' + market + '/')) {
    return crumb(country, schema.ORIGIN + '/markets/' + market + '/');
  }
  return null;
}

/* One canonical trail per content type. Parent crumbs only point at
 * pages that exist in the published set; the final crumb is the page
 * itself (rendered as plain text, aria-current, by seo-html). */
function crumbsFor(rel, name, cat) {
  const pub = html.publicPath(rel);
  const home = crumb('Home', schema.ORIGIN + '/');
  if (pub === '/') return [home];
  const self = crumb(name || rel, html.publicUrl(rel));
  const kind = cat ? classify(rel, cat) : '';
  let m;
  if (kind === 'manufacturer' && cat) {
    const c = cat.companies[rel.split('/')[1]] || {};
    const trail = [home, crumb('Manufacturers', schema.ORIGIN + '/manufacturers.html')];
    const cc = countryCrumb(cat, statedPlace(c.country));
    if (cc) trail.push(cc);
    trail.push(self);
    return trail;
  }
  if ((m = rel.match(/^manufacturers\/(power-transformers|distribution-transformers|dry-type-transformers)(?:\/([^/]+))?\/index\.html$/))) {
    const label = titleCaseSlug(m[1]);
    const trail = [home, crumb('Manufacturers', schema.ORIGIN + '/manufacturers.html')];
    if (m[2]) {
      trail.push(crumb(label, schema.ORIGIN + '/manufacturers/' + m[1] + '/'));
      trail.push(crumb(titleCaseSlug(m[2]) + ' ' + label.toLowerCase(), html.publicUrl(rel)));
    } else {
      trail.push(crumb(label, html.publicUrl(rel)));
    }
    return trail;
  }
  if (kind === 'country') {
    return [home, crumb('Manufacturers', schema.ORIGIN + '/manufacturers.html'), self];
  }
  if (kind === 'tender' && cat) {
    const t = (cat.tenders || {})[rel.split('/')[1]] || {};
    const trail = [home, crumb('Tenders', schema.ORIGIN + '/tenders.html')];
    const country = statedPlace(t.country || t.buyer_country || '');
    const slug = slugify(country);
    if (country && publishedPath(cat, '/tenders/country/' + slug + '/')) {
      trail.push(crumb(country, schema.ORIGIN + '/tenders/country/' + slug + '/'));
    } else {
      const cc = countryCrumb(cat, country);
      if (cc) trail.push(cc);
    }
    trail.push(self);
    return trail;
  }
  if (kind === 'tender-country') {
    return [home, crumb('Tenders', schema.ORIGIN + '/tenders.html'),
      crumb(titleCaseSlug(rel.split('/')[2]) + ' transformer tenders', html.publicUrl(rel))];
  }
  if (kind === 'market') {
    return [home, crumb('Markets', schema.ORIGIN + '/markets.html'),
      crumb(marketCountryName(rel.split('/')[1]), html.publicUrl(rel))];
  }
  if (kind === 'guide') {
    const cluster = GUIDE_CLUSTER[rel.split('/')[1]];
    const trail = [home, crumb('Guides', schema.ORIGIN + '/guides/')];
    if (cluster) trail.push(crumb(cluster[0], schema.ORIGIN + '/guides/#' + cluster[1]));
    trail.push(self);
    return trail;
  }
  if (kind === 'intel-item' && cat) {
    const rec = (cat.intelByTitle || {})[norm(name)] || {};
    const trail = [home, crumb('Intel', schema.ORIGIN + '/intel.html')];
    const cc = countryCrumb(cat, statedPlace(rec.country));
    if (cc) trail.push(cc);
    trail.push(self);
    return trail;
  }
  const crumbs = [home];
  const parts = pub.split('/').filter(Boolean);
  parts.forEach(function (seg, i) {
    const last = i === parts.length - 1;
    const section = SECTION[seg.replace(/\.html$/, '')];
    const plain = seg.replace(/-/g, ' ').replace(/\.html$/, '');
    const label = last ? (name || seg) : (section || plain.charAt(0).toUpperCase() + plain.slice(1));
    let item;
    if (last) item = html.publicUrl(rel);
    else if (seg.endsWith('.html')) item = schema.ORIGIN + '/' + parts.slice(0, i + 1).join('/');
    else {
      const hub = seg + '.html';
      const dirIndex = parts.slice(0, i + 1).join('/') + '/index.html';
      if (fs.existsSync(hub)) item = schema.ORIGIN + '/' + hub;
      else if (fs.existsSync(dirIndex)) item = schema.ORIGIN + '/' + parts.slice(0, i + 1).join('/') + '/';
      else return;
    }
    crumbs.push({ name: label, item: item });
  });
  return crumbs;
}

function link(href, text, cat) {
  if (!href || !text) return null;
  const pathOnly = href.split('#')[0];
  if (pathOnly !== '/' && !cat.published[pathOnly]) return null;
  return { href: href, text: text };
}

function peers(cat, company) {
  const list = (cat.byCountry[company.country] || []).filter(function (c) {
    return c.slug !== company.slug && c.indexable;
  });
  const overlap = list.filter(function (c) {
    return c.types.some(function (t) { return company.types.indexOf(t) !== -1; });
  });
  return (overlap.length ? overlap : list).slice(0, 4);
}

function eventsInCountry(cat, country) {
  const want = norm(country);
  const out = [];
  Object.keys(cat.pages).forEach(function (rel) {
    const m = rel.match(/^events\/([^/]+)\/index\.html$/);
    if (!m) return;
    const ev = cat._eventPage && cat._eventPage[m[1]];
    if (!ev) return;
    if (norm(ev.co) === want || norm(ev.c) === want) out.push({ href: '/events/' + m[1] + '/', text: ev.n });
  });
  return out.slice(0, 3);
}

/**
 * Attach a page heading to one events.json record.
 * Exact normalised names win. A longer unique containment match is used when
 * the page heading is the record name plus a city, so two different years or
 * two different "GCC POWER" records cannot share a page.
 */
function matchEvent(events, heading) {
  const h = norm(heading);
  if (!h || !events) return null;
  const exact = events.filter(function (ev) { return ev && norm(ev.n) === h; });
  if (exact.length === 1) return exact[0];
  if (exact.length > 1) return null;
  let best = null;
  let bestScore = 0;
  let ambiguous = false;
  events.forEach(function (ev) {
    if (!ev || !ev.n) return;
    const n = norm(ev.n);
    if (n.length < 12 || h.length < 12) return;
    let score = 0;
    if (n.indexOf(h) !== -1) score = h.length;
    else if (h.indexOf(n) !== -1) score = n.length;
    else return;
    if (score > bestScore) {
      best = ev;
      bestScore = score;
      ambiguous = false;
    } else if (score === bestScore && best && norm(best.n) !== n) {
      ambiguous = true;
    }
  });
  if (ambiguous) return null;
  return best;
}

function eventRoleOf(source) {
  return (String(source || '').match(/data-tp-event-role="([^"]+)"/) || [])[1] || '';
}
function eventIdOf(source) {
  return (String(source || '').match(/data-tp-event-id="([^"]+)"/) || [])[1] || '';
}

function rememberEventPages(cat) {
  cat._eventPage = {};
  cat._eventRole = {};
  Object.keys(cat.pages).forEach(function (rel) {
    const m = rel.match(/^events\/([^/]+)\/index\.html$/);
    if (!m || !fs.existsSync(rel)) return;
    const text = fs.readFileSync(rel, 'utf8');
    const role = eventRoleOf(text);
    cat._eventRole[m[1]] = role;
    if (role === 'hub') return;
    const id = eventIdOf(text);
    if (id) {
      const byId = (cat.events || []).filter(function (ev) { return ev && ev.id === id; });
      if (byId.length === 1) {
        cat._eventPage[m[1]] = byId[0];
        return;
      }
    }
    const name = html.h1(text);
    const ev = matchEvent(cat.events, name);
    if (ev) cat._eventPage[m[1]] = ev;
  });
}

function guideLink(slug) {
  const hit = GUIDE_LIFECYCLE.find(function (g) { return g[0] === slug; });
  return hit ? { href: '/guides/' + slug + '/', text: hit[1] } : null;
}
function tenderGuideSlugs(t, pageHtml) {
  const hay = norm([t && t.title, t && t.product, t && t.category,
    html.h1(pageHtml || '')].join(' '));
  if (/\b(dga|dissolved gas|oil sample|insulating (oil|liquid))\b/.test(hay)) {
    return ['dissolved-gas-analysis', 'insulating-liquid-acceptance', 'site-tests-before-energization'];
  }
  if (/\b(generator step|gsu|substation|grid station|power transformer|autotransformer|reactor)\b/.test(hay) ||
      /\b(132|220|225|230|275|330|345|380|400|500|765) kv\b/.test(hay)) {
    return ['factory-acceptance-tests', 'transformer-inquiry', 'reading-a-transformer-nameplate'];
  }
  if (/\b(distribution|pole mounted|pad mounted|dry type)\b/.test(hay)) {
    return ['transformer-inquiry', 'reading-a-transformer-nameplate', 'loading-above-nameplate'];
  }
  return ['transformer-inquiry', 'factory-acceptance-tests'];
}

/* Hub-and-spoke: each cluster template links to the other pillars
 * (manufacturers / tenders / country / guides), 3-6 descriptive
 * anchors, existence-checked by link(). Inferred or unknown tender
 * scope links to market context, never to a claimed equipment match. */
function relatedFor(rel, kind, cat, pageHtml) {
  const links = [];
  function push(href, text) {
    const l = link(href, text, cat);
    if (l && !links.some(function (x) { return x.href === l.href; })) links.push(l);
  }
  function pushGuide(slug) {
    const g = guideLink(slug);
    if (g) push(g.href, g.text);
  }
  if (kind === 'manufacturer') {
    const slug = rel.split('/')[1];
    const c = cat.companies[slug];
    if (!c) return links;
    const country = statedPlace(c.country);
    const countrySlug = slugify(country);
    const market = COUNTRY_MARKET[(country || '').toLowerCase()];
    if (market) push('/markets/' + market + '/', country + ' transformer market');
    if (country) push('/tenders/country/' + countrySlug + '/', country + ' transformer tenders');
    if (country) push('/manufacturers/' + countrySlug + '.html', country + ' transformer manufacturers');
    pushGuide('factory-acceptance-tests');
    (c.types || []).forEach(function (t) {
      if (!PRODUCT_HUB[t] || links.length >= 5) return;
      const label = TYPE_LABEL[t] || t;
      push(PRODUCT_HUB[t], label === 'transformer' ? 'Transformer manufacturers'
        : titleCaseSlug(label.replace(/ /g, '-')) + ' transformer manufacturers');
    });
    peers(cat, c).slice(0, 1).forEach(function (peer) {
      push('/manufacturers/' + peer.slug + '/', peer.name + ' manufacturer profile');
    });
    eventsInCountry(cat, country).slice(0, 1).forEach(function (e) { push(e.href, e.text); });
    if (links.length < 3) {
      push('/tenders.html', 'Open transformer tenders');
      push('/manufacturers.html', 'Transformer manufacturer directory');
    }
  } else if (kind === 'hub' && /^manufacturers\//.test(rel)) {
    push('/manufacturers.html', 'Transformer manufacturer directory');
    push('/tenders.html', 'Open transformer tenders');
    pushGuide('factory-acceptance-tests');
    pushGuide('transformer-inquiry');
  } else if (kind === 'market') {
    const slug = rel.split('/')[1];
    const country = marketCountryName(slug);
    const countrySlug = slugify(country);
    push('/tenders/country/' + countrySlug + '/', country + ' transformer tenders');
    push('/manufacturers/' + countrySlug + '.html', country + ' transformer manufacturers');
    push('/manufacturers/power-transformers/' + countrySlug + '/',
      country + ' power transformer manufacturers');
    push('/grids/' + countrySlug + '/', country + ' grid operators and voltages');
    eventsInCountry(cat, country).slice(0, 1).forEach(function (e) { push(e.href, e.text); });
    if (links.length < 3) {
      push('/tenders.html', 'Open transformer tenders worldwide');
      push('/manufacturers.html', 'Transformer manufacturer directory');
    }
    pushGuide('transformer-inquiry');
  } else if (kind === 'tender' || kind === 'tender-country') {
    const t = kind === 'tender' ? ((cat.tenders || {})[rel.split('/')[1]] || {}) : {};
    const country = kind === 'tender-country'
      ? titleCaseSlug(rel.split('/')[2])
      : statedPlace(t.country || t.buyer_country || '');
    const countrySlug = slugify(country);
    const market = COUNTRY_MARKET[(country || '').toLowerCase()];
    const confirmed = String(t.transformer_scope || '').toUpperCase() === 'CONFIRMED';
    if (market) push('/markets/' + market + '/', country + ' transformer market and grid context');
    else if (country) push('/grids/' + countrySlug + '/', country + ' grid operators and voltages');
    if (country && confirmed) {
      push('/manufacturers/' + countrySlug + '.html', country + ' transformer manufacturers');
    } else if (country) {
      /* Scope inferred/unknown: market context only, no implied match. */
      push('/manufacturers/' + countrySlug + '.html',
        country + ' market and substation context');
    }
    tenderGuideSlugs(t, pageHtml).forEach(pushGuide);
    push('/rfq.html', 'Post an anonymised transformer RFQ');
    if (kind === 'tender' && country) {
      push('/tenders/country/' + countrySlug + '/', country + ' transformer tenders');
    }
  } else if (kind === 'guide') {
    const slug = rel.split('/')[1];
    const idx = GUIDE_LIFECYCLE.findIndex(function (g) { return g[0] === slug; });
    if (idx > 0) pushGuide(GUIDE_LIFECYCLE[idx - 1][0]);
    if (idx !== -1 && idx < GUIDE_LIFECYCLE.length - 1) pushGuide(GUIDE_LIFECYCLE[idx + 1][0]);
    if (idx === -1) { pushGuide('transformer-inquiry'); pushGuide('factory-acceptance-tests'); }
    push('/manufacturers.html', 'Transformer manufacturer directory');
    push('/tenders.html', 'Open transformer tenders');
    push('/calculator.html', 'Transformer design calculator');
    push('/power3d.html', '3D transformer explorer');
  } else if (kind === 'intel-item') {
    const name = html.h1(pageHtml || '');
    const rec = (cat.intelByTitle || {})[norm(name)] || {};
    /* Intel -> directory: link the manufacturer profiles the item is about.
     * Match is conservative — the company's normalised name (min 8 chars)
     * must appear verbatim in the normalised headline, indexable records
     * only, longest names first, max 2 — so an unmatched or ambiguous item
     * simply gets no company link, never a guessed one. */
    const hay = ' ' + norm(name) + ' ';
    const hits = Object.keys(cat.companies || {}).map(function (slug) {
      const c = cat.companies[slug];
      return c && c.indexable ? { slug: slug, c: c, n: norm(c.name) } : null;
    }).filter(function (x) {
      return x && x.n.length >= 8 && hay.indexOf(' ' + x.n + ' ') !== -1;
    }).sort(function (a, b) { return b.n.length - a.n.length; }).slice(0, 2);
    hits.forEach(function (x) {
      push('/manufacturers/' + x.slug + '/', x.c.name + ' manufacturer profile');
    });
    const country = statedPlace(rec.country);
    const countrySlug = slugify(country);
    const market = COUNTRY_MARKET[(country || '').toLowerCase()];
    if (market) push('/markets/' + market + '/', country + ' transformer market and grid context');
    if (country) push('/manufacturers/' + countrySlug + '.html',
      country + ' market and substation context');
    if (country) push('/tenders/country/' + countrySlug + '/', country + ' transformer tenders');
    tenderGuideSlugs(rec, pageHtml).slice(0, 2).forEach(pushGuide);
    push('/tenders.html', 'Open transformer tenders');
  } else if (kind === 'accessory') {
    const slug = rel.split('/')[1];
    const s = cat.accessories[slug];
    if (!s) return links;
    push('/accessories.html', 'Transformer accessories directory');
    const market = COUNTRY_MARKET[(s.country || '').toLowerCase()];
    if (market) push('/markets/' + market + '/', s.country + ' transformer market');
    push('/components.html', 'Transformer components and materials');
    push('/manufacturers.html', 'Transformer manufacturer directory');
    pushGuide('insulating-liquid-acceptance');
  } else if (kind === 'event') {
    const slug = rel.split('/')[1];
    const ev = cat._eventPage && cat._eventPage[slug];
    push('/events.html', 'Transformer industry events');
    if (ev) {
      const market = COUNTRY_MARKET[(ev.co || '').toLowerCase()];
      if (market) push('/markets/' + market + '/', ev.co + ' transformer market');
      const countrySlug = slugify(ev.co || '');
      if (countrySlug) push('/manufacturers/' + countrySlug + '.html', (ev.co || '') + ' transformer manufacturers');
      (cat.byCountry[ev.co] || []).slice(0, 2).forEach(function (c) {
        push('/manufacturers/' + c.slug + '/', c.name + ' manufacturer profile');
      });
    }
    push('/intel.html', 'Daily transformer Intel');
  } else if (kind === 'intel') {
    push('/tenders.html', 'Open transformer tenders');
    push('/manufacturers.html', 'Transformer manufacturer directory');
    push('/markets.html', 'Country transformer markets');
    push('/events.html', 'Transformer industry events');
  } else if (kind === 'country') {
    const slug = rel.replace(/^manufacturers\//, '').replace(/\.html$/, '');
    const country = titleCaseSlug(slug);
    const market = COUNTRY_MARKET[country.toLowerCase()];
    if (market) push('/markets/' + market + '/', country + ' transformer market');
    push('/tenders/country/' + slug + '/', country + ' transformer tenders');
    push('/grids/' + slug + '/', country + ' grid operators and voltages');
    push('/manufacturers/power-transformers/' + slug + '/',
      country + ' power transformer manufacturers');
    pushGuide('transformer-inquiry');
  } else if (kind === 'home') {
    push('/intel.html', 'Daily transformer Intel');
    push('/manufacturers.html', 'Transformer manufacturer directory');
    push('/tenders.html', 'Open transformer tenders');
    push('/markets.html', 'Country transformer markets');
    push('/events.html', 'Transformer industry events');
  } else {
    const top = rel.split('/')[0].replace(/\.html$/, '');
    const hub = top + '.html';
    if (cat.pages[hub] && hub !== rel) push('/' + hub, (SECTION[top] || top) + ' on TransformerPath');
    push('/tenders.html', 'Open transformer tenders');
    push('/manufacturers.html', 'Transformer manufacturer directory');
  }
  return links.slice(0, 6);
}

/** Phrase that fitWindow can place in 50–60 with one brand and no " profile".
 *  " | TransformerPath" is 18 characters, so a draft of 32–42 takes one brand
 *  (32+18=50, 42+18=60). A draft of 50–60 stands alone. Lengths 43–49 are
 *  shortened onto a word so the single brand still fits. */
function tidyEdge(s) {
  let t = String(s || '').replace(/\s+/g, ' ').trim();
  const punct = /[\s:;,.|·—–-]+$/;
  const dangler = /\s+(from|and|the|a|an|of|to|for|&)$/i;
  for (let i = 0; i < 6; i++) {
    const next = t.replace(punct, '').replace(dangler, '').trim();
    if (next === t) break;
    t = next;
  }
  return t;
}
function finishLearnTitle(base) {
  let s = tidyEdge(base);
  for (let i = 0; i < 8; i++) {
    if ((s.length >= 32 && s.length <= 42) || (s.length >= 50 && s.length <= 60)) return s;
    if (s.length > 60 || (s.length > 42 && s.length < 50)) {
      const cap = s.length > 60 ? 60 : 42;
      const cut = tidyEdge(cutWord(s, cap));
      s = (cut && cut !== s) ? cut : tidyEdge(cutWord(s, Math.max(1, Math.min(s.length - 1, cap))));
      continue;
    }
    const grown = tidyEdge(s + ' series');
    if (!grown || grown === s) break;
    s = grown;
  }
  return s;
}
function sizedLearnTitle(base) {
  return finishLearnTitle(String(base || '').replace(/\s+/g, ' ').trim());
}

const ARCHIVE_MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

/* One title and description per Daily Intel archive day. The date is the
 * filename, and the publisher is TransformerPath. A slug fragment such as
 * "07 05" is not a date and is not a publisher. */
function intelArchiveCopy(rel) {
  const m = String(rel || '').match(/^intel-(\d{4})-(\d{2})-(\d{2})\.html$/);
  if (!m) return null;
  const month = ARCHIVE_MONTHS[Number(m[2]) - 1];
  if (!month) return null;
  const when = String(Number(m[3])) + ' ' + month + ' ' + m[1];
  const title = 'Daily Intel briefing — ' + when + ' | TransformerPath';
  let description = 'Daily transformer market intelligence for ' + when + ', published by TransformerPath. Tenders, projects, supplier news, factories and material prices from that day.';
  if (description.length > 160) {
    description = 'Daily transformer market intelligence for ' + when + ', published by TransformerPath. Tenders, projects, supplier news and factory notes from that day.';
  }
  if (description.length < 140) {
    description += ' Each item keeps its source.';
  }
  return { title: title, description: description };
}

/** Real phrases for Learn pages whose h1 is too short for a 50–60 title.
 *  The draft stays in the 32–42 or 50–60 band so the fitter adds the brand once.
 *  Volume lines are the book subtitle, shortened on a word so the draft
 *  stays in the 32–42 or 50–60 band without a filler suffix. */
function learnSectionTitle(rel, source) {
  const fixed = {
    'learn.html': 'Learn transformer design — courses, books',
    'engineer-track.html': 'Design Engineer Track — four guided levels',
    'academy.html': 'Interactive course tools for designers',
    'coretopology.html': 'Core topology — 3-limb, 5-limb and shell',
    'books/volume-3/index.html': 'Volume 3 — Transformer testing methods',
    'books/volume-5/index.html': 'Volume 5 — Failures and forensics',
    'books/volume-7/index.html': 'Volume 7 — Insulation and materials',
    'books/volume-9/index.html': 'Volume 9 — Efficiency and economics',
    'books/volume-11/index.html': 'Volume 11 — Protection and control',
    'books/volume-14/index.html': 'Volume 14 — Loading and overload',
    'books/volume-15/index.html': 'Volume 15 — Maintenance and repair',
    'books/volume-16/index.html': 'Volume 16 — Standards and quality',
    'books/volume-18/index.html': 'Volume 18 — An engineer\'s handbook'
  };
  if (fixed[rel]) return sizedLearnTitle(fixed[rel]);
  const vol = rel.match(/^books\/volume-(\d+)\/index\.html$/);
  if (!vol) return '';
  const sub = html.stripTags((source.match(/<p class="sub"[^>]*>([\s\S]*?)<\/p>/i) || [])[1] || '');
  return sizedLearnTitle('Volume ' + vol[1] + ' — ' + (sub || 'Transformer engineering'));
}

/* Claim forms share one h1. The dist title and description still have to be
 * unique inside the 50–60 and 140–160 windows, so each listing uses its name
 * when that fits and its slug when the name would be cut down to a shared prefix. */
const CLAIM_BRAND = ' | TransformerPath';
const CLAIM_HEAD_MIN = 50 - CLAIM_BRAND.length;
const CLAIM_HEAD_MAX = 60 - CLAIM_BRAND.length;
const CLAIM_DESC_MIN = 140;
const CLAIM_DESC_MAX = 160;
/* Claim pages are noindex forms: natural copy, no length-window filler. */

let claimNameIndex = null;
function claimNames() {
  if (!claimNameIndex) {
    try { claimNameIndex = require('../data/claim-listing-index.json'); }
    catch (e) { claimNameIndex = {}; }
  }
  return claimNameIndex;
}

function fitClaimHead(head) {
  head = collapse(head);
  if (!head) return '';
  /* Collapse consecutive repeated words first: census names that already
   * carry a repeated token (e.g. "3M — listing listing") otherwise ship as
   * "Claim 3M — listing listing listing" once the suffix below is added. */
  head = head.replace(/\b(\S+)(\s+\1\b)+/gi, '$1');
  if (!/\blisting$/i.test(head)) head += ' listing';
  if (head.length > CLAIM_HEAD_MAX) {
    /* Keep the distinguishing last name word (e.g. Ltd vs Limited) so
     * near-duplicate listings do not collapse to identical titles. */
    const words = head.replace(/ listing$/i, '').split(' ');
    const last = words.length > 2 ? words[words.length - 1] : '';
    const cut = head.slice(0, CLAIM_HEAD_MAX - 8 - (last ? last.length + 1 : 0));
    head = cut.slice(0, cut.lastIndexOf(' ')).trim() + (last ? ' ' + last : '') + ' listing';
  }
  return head;
}

const CLAIM_GENERIC_TAIL = {
  transformers: 1, transformer: 1, ltd: 1, limited: 1, co: 1, company: 1,
  inc: 1, llc: 1, gmbh: 1, ag: 1, sa: 1, plc: 1, pvt: 1, private: 1,
  bv: 1, nv: 1, spa: 1, srl: 1, ab: 1, oy: 1
};

function claimLabel(slug) {
  const words = String(slug || '').split('-').filter(Boolean);
  let end = words.length;
  while (end > 2 && CLAIM_GENERIC_TAIL[words[end - 1]]) end--;
  return words.slice(0, end).join(' ');
}

function claimSlugHead(slug) {
  const label = claimLabel(slug);
  const prefix = 'Claim ';
  const budget = CLAIM_HEAD_MAX - prefix.length;
  let body = label;
  if (body.length > budget) {
    const diff = String(slug || '');
    const at = Math.min(diff.length, budget - 8);
    body = collapse(label.slice(0, Math.max(8, budget - 10)) + ' ' + diff.slice(at, at + 8).replace(/-/g, ' '));
    if (body.length > budget) body = collapse(body.slice(0, budget));
  }
  return fitClaimHead(prefix + body);
}

let claimHeadOwners = null;
function claimHeadOwner(head) {
  if (!claimHeadOwners) {
    claimHeadOwners = {};
    const names = claimNames();
    Object.keys(names).forEach(function (s) {
      const n = names[s] && names[s].name ? collapse('Claim ' + names[s].name) : '';
      const h = (n && fitClaimHead(n)) || claimSlugHead(s);
      if (!(h in claimHeadOwners)) claimHeadOwners[h] = s;
    });
  }
  return claimHeadOwners[head];
}

function claimListingTitle(name, slug) {
  const named = name ? collapse('Claim ' + name) : '';
  let head = (named && fitClaimHead(named)) || claimSlugHead(slug);
  /* At the 60-char title budget the fitted name head can collapse two
   * distinct listings onto one title (e.g. two "Schneider ... Transformers"
   * rows in different countries). When a different listing owns this head,
   * fall back to the slug-derived head, which mixes in the distinguishing
   * slug words. */
  const owner = claimHeadOwner(head);
  if (owner && owner !== slug) head = claimSlugHead(slug);
  return capTitle60(head + CLAIM_BRAND);
}

function claimListingDescription(name, slug, row) {
  const who = collapse(name || String(slug || '').replace(/-/g, ' '));
  const cleanPlace = function (v) { v = collapse(v || ''); return /^[\u2014\u2013-]+$/.test(v) ? '' : v; };
  const category = cleanPlace(row && row.category);
  const country = cleanPlace(row && row.country);
  const place = category && country ? ' (' + category + ', ' + country + ')'
    : category ? ' (' + category + ')'
    : country ? ' in ' + country : '';
  const tail = ' Submit corrections with evidence; a person reviews before anything changes.';
  let s = 'Claim the ' + who + place + ' listing free on TransformerPath.' + tail;
  if (s.length > CLAIM_DESC_MAX) s = 'Claim the ' + who + ' listing free on TransformerPath.' + tail;
  if (s.length > CLAIM_DESC_MAX) {
    const room = CLAIM_DESC_MAX - ('Claim the  listing free on TransformerPath.' + tail).length;
    const words = who.split(' ');
    const last = words.length > 2 ? words[words.length - 1] : '';
    const headRoom = Math.max(12, room - (last ? last.length + 1 : 0));
    s = 'Claim the ' + who.slice(0, headRoom).trim() + (last ? ' ' + last : '') + ' listing free on TransformerPath.' + tail;
  }
  return s;
}

function claimListingCopy(rel) {
  const m = String(rel || '').match(/^claim-listing\/([^/]+)\/index\.html$/);
  if (!m || m[1] === 'received' || m[1] === 'not-found') return null;
  const slug = m[1];
  const row = claimNames()[slug] || {};
  const name = collapse(row.name || '');
  return {
    title: claimListingTitle(name, slug),
    description: claimListingDescription(name, slug, row)
  };
}

/* FAQ structured data is generated only from question/answer pairs visible
 * in the published HTML. No inferred questions or fabricated answers. */
function visibleFaqNodes(source, pageUrl) {
  const pairs = [];
  const re = /<details\b[^>]*class=["'][^"']*\bfaq\b[^"']*["'][^>]*>\s*<summary[^>]*>([\s\S]*?)<\/summary>\s*<div[^>]*>([\s\S]*?)<\/div>\s*<\/details>/gi;
  let match;
  while ((match = re.exec(source))) {
    const question = collapse(html.stripTags(match[1]));
    const answer = collapse(html.stripTags(match[2]));
    if (question && answer) pairs.push({ '@type': 'Question', name: question,
      acceptedAnswer: { '@type': 'Answer', text: answer } });
  }
  if (!pairs.length) {
    /* Pricing pattern: <div class="faq"> wrapping plain <details> whose
     * answer is the markup after </summary>. Mirror visible text only. */
    const block = (String(source).match(/<div\b[^>]*class=["'][^"']*\bfaq\b[^"']*["'][^>]*>([\s\S]*?)<\/div>\s*<\/div>\s*<\/section>/i) || [])[1] || '';
    const re2 = /<details\b[^>]*>\s*<summary[^>]*>([\s\S]*?)<\/summary>([\s\S]*?)<\/details>/gi;
    while ((match = re2.exec(block))) {
      const question = collapse(html.stripTags(match[1]));
      const answer = collapse(html.stripTags(match[2]));
      if (question && answer) pairs.push({ '@type': 'Question', name: question,
        acceptedAnswer: { '@type': 'Answer', text: answer } });
    }
  }
  if (!pairs.length) {
    /* Guide AEO pattern: <section data-aeo-answer> with a question H2 and
     * the direct answer in the first paragraph's <strong>. The source page
     * carries a matching FAQPage block, but stripReplacedJsonLd removes
     * source FAQPage nodes in the dist pass, so without this mirror the
     * published guide would lose its FAQ structured data entirely. */
    const re3 = /<section\b[^>]*\bdata-aeo-answer\b[^>]*>\s*<h2[^>]*>([\s\S]*?)<\/h2>\s*<p[^>]*>\s*<strong>([\s\S]*?)<\/strong>/gi;
    while ((match = re3.exec(source))) {
      const question = collapse(html.stripTags(match[1]));
      const answer = collapse(html.stripTags(match[2]));
      if (question && answer) pairs.push({ '@type': 'Question', name: question,
        acceptedAnswer: { '@type': 'Answer', text: answer } });
    }
  }
  return pairs.length ? [{ '@type': 'FAQPage', '@id': pageUrl + '#faq',
    mainEntity: pairs }] : [];
}

let tenderIndex = null;
function tenderRecord(slug) {
  if (!tenderIndex) {
    tenderIndex = {};
    (readJson('data/tenders.json', {}).tenders || []).forEach(function (t) {
      if (t && t.title) tenderIndex[slugify(t.title)] = t;
    });
  }
  return tenderIndex[slug] || null;
}

const CAPABILITY_LABEL = {
  '765-kv': '765 kV Transformer Manufacturers',
  'bushings': 'Transformer Bushing Suppliers',
  'distribution-transformers': 'Distribution Transformer Manufacturers',
  'dry-type-transformers': 'Dry-Type Transformer Manufacturers',
  'generator-step-up': 'Generator Step-Up Manufacturers',
  'oltc-tap-changers': 'OLTC Tap Changer Suppliers',
  'power-transformers': 'Power Transformer Manufacturers'
};
const GUIDE_COPY = {
  'cooling-and-temperature-rise': ['Cooling Codes & Temperature Rise', 'IEC 60076-2', 'IEC 60076-2 and IEEE C57.12.00'],
  'dissolved-gas-analysis': ['Dissolved Gas Analysis', 'IEC 60599', 'IEC 60599 and IEEE C57.104'],
  'factory-acceptance-tests': ['Factory Acceptance Tests', 'IEC 60076-1', 'IEC 60076-1 and IEEE C57.12.90'],
  'frequency-response-analysis': ['Frequency Response Analysis', 'IEC 60076-18', 'IEC 60076-18 and IEEE C57.149'],
  'insulating-liquid-acceptance': ['Insulating Liquid Acceptance', 'IEC 60422', 'IEC 60422 and IEEE C57.106'],
  'loading-above-nameplate': ['Loading Above Nameplate', 'IEC 60076-7', 'IEC 60076-7 and IEEE C57.91'],
  'reading-a-transformer-nameplate': ['Reading a Transformer Nameplate', 'IEC 60076-1', 'IEC 60076-1'],
  'site-tests-before-energization': ['Site Tests Before Energization', 'IEEE C57.152', 'IEEE C57.152 and IEC 60076-1'],
  'transformer-inquiry': ['Writing a Transformer Inquiry', 'IEC 60076-1', 'IEC 60076-1'],
  'vector-group-and-paralleling': ['Vector Group & Paralleling', 'IEC 60076-1', 'IEC 60076-1 and IEEE C57.12.00']
};
const REGION_MARKET = { europe: 1, gcc: 1, 'north-america': 1, 'south-america': 1, australia: 1 };

/* Title budgets are escaped lengths: esc() expands & < > on write, so a
 * title measuring 60 in JS can measure 64 in the file the census counts. */
function escTitleLen(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').length;
}
/* Bring any title inside the 60-char file budget: cut the head at a word
 * edge, keep the brand suffix. The full name stays in the page H1. */
function capTitle60(title) {
  if (escTitleLen(title) <= 60) return title;
  const bare = String(title).replace(/\s*\|\s*TransformerPath\s*$/, '');
  let head = cutWord(bare, 60 - ' | TransformerPath'.length);
  let out = head + ' | TransformerPath';
  let guard = 0;
  while (escTitleLen(out) > 60 && head.indexOf(' ') > 0 && guard++ < 12) {
    head = cutWord(head, head.lastIndexOf(' '));
    out = head + ' | TransformerPath';
  }
  return out;
}

/* Accessory title budget is 60 chars (census V4 counts >60 as a defect):
 * keep "name | place supplier" when it fits; else drop the place segment;
 * else cut the name at a word edge. The full name stays in the page H1. */
function accessoryTitle(name, place) {
  const full = name + ' | ' + (place || 'accessory') + ' supplier';
  if (escTitleLen(full) <= 60) return full;
  const branded = name + ' | TransformerPath';
  if (escTitleLen(branded) <= 60) return branded;
  return capTitle60(branded);
}

function draft(rel, source, cat) {
  const kind = classify(rel, cat);
  const noindex = html.isNoindex(source) || /http-equiv=["']refresh["']/i.test(source);
  const name = html.h1(source) || html.stripTags((source.match(/<title>([\s\S]*?)<\/title>/i) || [])[1] || '') || rel;
  const salt = rel.replace(/\/index\.html$/, '').replace(/\.html$/, '').split('/').pop();
  let title = name;
  let description = html.metaContent(source, 'description') || name;
  let entry = null;
  let event = null;
  let eventProfile = false;
  const nodes = [];
  let crumbOverride = null;

  const companyLocale = require('./company-profile-locales').localizedSeo(rel);
  if (companyLocale) {
    title = companyLocale.title;
    description = companyLocale.description;
    crumbOverride = companyLocale.crumbs;
  } else if (rel === stepLocale.ES_FILE) {
    title = stepLocale.TITLE;
    description = stepLocale.DESCRIPTION;
    crumbOverride = stepLocale.PLACES;
  } else if (kind === 'home') {
    title = 'Transformer Industry Intelligence | TransformerPath';
    description = 'The global platform for transformers — daily market intelligence, a manufacturer directory, a world grid census, industry events and engineering tools.';
  } else if (kind === 'intel') {
    title = 'Daily Transformer Intel — tenders and awards | TransformerPath';
    description = 'TransformerPath Daily Intel lists sourced transformer industry items with the source date, publisher and original-language link.';
  } else if (kind === 'intel-item') {
    /* Budget the register headline into the shared 50-62 char title window
     * (seo-title-meta.intelCopy). Before this branch the item fell through
     * to title = H1: dist median 99 chars, max 221, so SERPs truncated
     * mid-sentence. The full headline stays in the H1 and the NewsArticle
     * headline node; only the <title> is budgeted. */
    const ic = titleMeta.intelCopy(name);
    if (ic.title) title = ic.title;
  } else if (kind === 'manufacturer') {
    const c = cat.companies[rel.split('/')[1]];
    entry = c;
    const listing = manufacturerListingCopy(c);
    title = listing.title;
    description = listing.description;
    const appendIfFits = function (sentence) {
      if (description.length + sentence.length <= titleMeta.META_TARGET_MAX) description += sentence;
    };
    if (c.kv) appendIfFits(' Highest sourced voltage on file is ' + c.kv + ' kV.');
    if (c.mva) appendIfFits(' Indicative sourced capacity on file is about ' + Number(c.mva).toLocaleString('en-US') + ' MVA a year.');
    if (c.certs && c.certs.length) appendIfFits(' Reported standards on file: ' + c.certs.slice(0, 3).join(', ') + '.');
    if (description.indexOf('Only sourced census fields are shown') === -1) {
      appendIfFits(' Only sourced census fields are shown.');
    }
    const parent = parentsLib.parentFor({ slug: c.slug });
    if (parent && parent.parent_name && parent.source_url) {
      c.parent = {
        name: parent.parent_name,
        url: schema.ORIGIN + '/manufacturers/' + parent.parent_slug + '/'
      };
    }
    const office = headOffice.officeFor({ slug: c.slug, name: c.name }, offices());
    if (office && office.address) c.street = office.address;
    c.asOrganization = true;
  } else if (kind === 'accessory') {
    const s = cat.accessories[rel.split('/')[1]];
    entry = {
      name: s.name, city: s.listedLocationType ? '' : s.city, region: s.listedLocationType ? '' : s.region, country: s.listedLocationType ? '' : s.country,
      website: s.website, email: s.email, description: s.description
    };
    const place = placeOf(s);
    const cats = (s.categories || []).slice(0, 2).join(', ');
    title = accessoryTitle(s.name, place);
    description = s.name + ' is listed as a transformer accessory supplier' +
      (cats ? ' for ' + cats : '') + (place ? ' in ' + place : '') + '.';
    if (s.description) description += ' ' + s.description;
  } else if (kind === 'event') {
    const slug = rel.split('/')[1];
    const role = eventRoleOf(source) || (cat._eventRole && cat._eventRole[slug]) || '';
    const refresh = /http-equiv=["']refresh["']/i.test(source);
    if (refresh) {
      title = 'Redirect ' + salt + ' | TransformerPath';
      description = 'This TransformerPath URL redirects to the canonical page for ' + salt.replace(/-/g, ' ') + '. The canonical profile is the one linked from this stub.';
    } else if (role === 'hub') {
      eventProfile = true;
      const seriesName = name || slug;
      const list = (cat.events || []).filter(function (item) {
        return item && (item.series_slug || item.id) === slug;
      });
      title = eventSeo.eventHubTitle(seriesName);
      description = eventAeo.seriesMetaDescription(seriesName, list);
      const online = list.length > 0 && list.every(function (item) { return schema.isOnlineEvent(item); });
      if (online) {
        const latest = list.slice().sort(function (a, b) {
          return String(b.start || b.s || '').localeCompare(String(a.start || a.s || ''));
        })[0];
        event = eventSeo.editionInput(latest);
        event.name = seriesName;
        event.description = description;
        event.omitDates = true;
      } else {
        event = eventSeo.hubInput(seriesName, description);
      }
      event.seriesHub = true;
    } else {
      eventProfile = true;
      const ev = cat._eventPage && cat._eventPage[slug];
      const label = ev ? (ev.n || ev.name) : name;
      if (ev) {
        const st = resolveStatus(ev);
        event = eventSeo.editionInput(ev);
        if (ev.id === 'ep-shanghai-2026' && ev.jsonld) {
          const extra = ev.jsonld;
          if (ev.street) event.street = ev.street;
          if (extra.country_code) event.countryCode = extra.country_code;
          if (Array.isArray(extra.organizers)) event.organizers = extra.organizers;
          if (extra.sponsor) event.sponsor = extra.sponsor;
          if (extra.start_clock) event.startClock = extra.start_clock;
          if (extra.end_clock) event.endClock = extra.end_clock;
          if (extra.hours_note) event.description = (event.description ? event.description + ' ' : '') + extra.hours_note;
          if (ev.visitor_cta && ev.visitor_cta.href) {
            event.offer = {
              name: ev.visitor_cta.label,
              price: '0',
              priceCurrency: 'CNY',
              availability: 'https://schema.org/InStock',
              url: ev.visitor_cta.href_after || ev.visitor_cta.href
            };
          }
          crumbOverride = [
            { name: 'Home', item: schema.ORIGIN + '/' },
            { name: 'Events', item: schema.ORIGIN + '/events.html' },
            { name: 'EP Shanghai', item: schema.ORIGIN + '/events/ep-shanghai/' },
            { name: ev.name || ev.n, item: schema.ORIGIN + '/events/ep-shanghai-2026/' }
          ];
        }
        title = eventSeo.eventProfileTitle(ev);
        description = (ev.n || ev.name) + ' is a transformer industry event';
        if (ev.c || ev.co) description += ' in ' + [ev.c, ev.co].filter(Boolean).join(', ');
        description += '. Status on file: ' + st.label + '.';
        if (st.key === 'CONFIRMED_UPCOMING' || st.key === 'LIVE' || st.key === 'COMPLETED') {
          if (ev.s || ev.start) {
            const start = ev.s || ev.start;
            const end = ev.e || ev.end;
            description += ' Recorded dates ' + start + (end && end !== start ? ' to ' + end : '') + '.';
          }
        } else {
          description += ' No firm date is published for this record.';
        }
      } else {
        title = eventSeo.eventProfileTitle({ name: label });
        description = label + ' on the TransformerPath events calendar. Dates are shown only when the event record confirms them.';
        event = eventSeo.hubInput(label, description);
      }
    }
  } else if (kind === 'country') {
    const slug = rel.replace(/^manufacturers\//, '').replace(/\.html$/, '');
    const countryName = Object.keys(cat.byCountry).find(function (n) { return aliasSlugify(n) === slug; }) || '';
    const kept = countryName ? titleKeepingCountry('Transformer manufacturers', countryName) : '';
    const existingTitle = html.stripTags((source.match(/<title>([\s\S]*?)<\/title>/i) || [])[1] || '')
      .replace(/\p{Regional_Indicator}{2}/gu, ' ').replace(/\s+/g, ' ').trim();
    title = kept || (/\| TransformerPath$/.test(existingTitle) ? existingTitle : ('Transformer manufacturers' + (countryName ? ' in ' + countryName : '') + ' | TransformerPath'));
    const countryRows = countryName ? listedCompanies(cat, '', slug) : [];
    if (countryName && countryRows.length) {
      const typeSet = [];
      countryRows.forEach(function (c) {
        (c.types || []).forEach(function (t) {
          const label = TYPE_LABEL[t];
          if (label && label !== 'transformer' && typeSet.indexOf(label) === -1) typeSet.push(label);
        });
      });
      const examples = countryRows.slice(0, 3).map(function (c) { return c.name; }).join(', ');
      description = countryRows.length + ' transformer manufacturers listed in ' + countryName +
        (typeSet.length ? ' (' + typeSet.slice(0, 3).join(', ') + ')' : '') +
        ', including ' + examples + '. Sourced profiles with official websites for buyer comparison.';
    } else {
      description = (countryName || name) + ' lists transformer manufacturers from the TransformerPath census for this country.';
    }
    if (countryName) {
      nodes.push(schema.itemListNode(html.publicUrl(rel), countryName + ' transformer manufacturers', listEntries(countryRows)));
    }
  } else if (categoryOf(rel)) {
    const spec = categoryOf(rel);
    const countryName = spec.countrySlug
      ? (Object.keys(cat.byCountry).find(function (n) { return aliasSlugify(n) === spec.countrySlug; }) || '')
      : '';
    const hubLabel = {
      'power-transformers': 'Power transformers',
      'distribution-transformers': 'Distribution transformers',
      'dry-type-transformers': 'Dry-type transformers'
    };
    const label = hubLabel[spec.hub] || spec.hub.replace(/-/g, ' ').replace(/\b[a-z]/g, function (ch) { return ch.toUpperCase(); });
    const globalTitle = {
      'power-transformers': 'Power transformers manufacturer directory | TransformerPath',
      'distribution-transformers': 'Distribution transformers directory | TransformerPath',
      'dry-type-transformers': 'Dry-type transformers maker directory | TransformerPath'
    };
    const place = countryName ? require('./country-display').countryInPhrase(countryName) : '';
    const kept = place ? (label + ' in ' + place + ' | TransformerPath') : '';
    title = kept || globalTitle[spec.hub] || (label + ' | TransformerPath');
    description = (countryName ? countryName + ' ' : '') + label + ' from the TransformerPath manufacturer census.';
    const rows = listedCompanies(cat, spec.type, spec.countrySlug);
    nodes.push(schema.itemListNode(html.publicUrl(rel), (countryName ? countryName + ' ' : '') + label, listEntries(rows)));
  } else if (rel === 'manufacturers/sourced/index.html') {
    title = 'Sourced manufacturer group directory | TransformerPath';
    description = 'Sourced manufacturer groups are published when at least five profiles have a public page for that product or voltage. Profiles without a quoted source are left off.';
  } else if (sourcedHubOf(rel)) {
    const hub = sourcedHubOf(rel);
    title = hub.title;
    description = hub.lead;
    nodes.push(schema.itemListNode(html.publicUrl(rel), hub.h1, listEntries(hub.companies)));
  } else if (rel === 'manufacturers/specs/index.html') {
    const index = sourcedSpec.indexCopy();
    title = index.title;
    description = index.description;
  } else if (specLandingOf(rel)) {
    const page = specLandingOf(rel);
    title = page.title;
    description = page.description;
    nodes.push(schema.itemListNode(html.publicUrl(rel), page.h1, page.companies.map(function (c) {
      return {
        name: c.name,
        url: schema.ORIGIN + '/manufacturers/' + c.slug + '/',
        country: c.country || ''
      };
    })));
  } else if (/^manufacturers\/capability\/[^/]+\/index\.html$/.test(rel)) {
    const capSlug = rel.split('/')[2];
    const count = Number((description.match(/(\d+) tracked/) || [])[1] || 0);
    const copy = titleMeta.capabilityCopy(CAPABILITY_LABEL[capSlug] || name.replace(/\s*\(\d+ tracked\)\s*$/, ''), count);
    title = copy.title;
    description = copy.description;
  } else if (/^tenders\/country\/[^/]+\/index\.html$/.test(rel)) {
    const countryName = name.replace(/\s+transformer tenders$/i, '').trim();
    const count = Number((description.match(/lists (\d+) transformer tenders/) || [])[1] || 0);
    const copy = titleMeta.tenderHubCopy(countryName, count);
    title = copy.title;
    description = copy.description;
  } else if (/^tenders\/category\/[^/]+\/index\.html$/.test(rel)) {
    const count = Number((description.match(/^(\d+) sourced/) || [])[1] || 0);
    const label = name.replace(/\s*\(\d+ records\)\s*$/, '');
    title = label + (count ? ' (' + count + ' records)' : '') + ' | TransformerPath';
    description = (count ? count + ' sourced ' : 'Sourced ') + label.toLowerCase() +
      ' records with country, status, scope grade, deadline and source. Scope is confirmed, inferred or unknown.';
    if (description.length < titleMeta.META_TARGET_MIN) description += ' Source-tracked on TransformerPath.';
  } else if (kind === 'guide' && GUIDE_COPY[rel.split('/')[1]]) {
    const g = GUIDE_COPY[rel.split('/')[1]];
    const copy = titleMeta.guideCopy(g[0], g[1], g[2]);
    title = copy.title;
    if (description.length < titleMeta.META_TARGET_MIN || description.length > titleMeta.META_TARGET_MAX) {
      description = copy.description;
    }
  } else if (rel === 'guides/us-eu-grid-equipment/index.html') {
    title = 'US & EU Grid Equipment Rules for Buyers | TransformerPath';
    if (description.length > titleMeta.META_TARGET_MAX) {
      description = 'Free summary of the US bulk-power equipment order and EU supplier texts for transformer buyers. The $19 PDF is the same reading. Not legal advice.';
    }
  } else if (kind === 'market') {
    const marketSlug = rel.split('/')[1];
    const countryName = (name.match(/—\s*(.+)$/) || [])[1] ||
      (name.replace(/\p{Regional_Indicator}{2}/gu, ' ').match(/^\s*(.+?)\s+Transformer Market\b/) || [])[1] || '';
    if (countryName && !REGION_MARKET[marketSlug]) {
      const copy = titleMeta.marketCopy(countryName.trim());
      title = copy.title;
      if (description.length < titleMeta.META_TARGET_MIN || description.length > titleMeta.META_TARGET_MAX) {
        description = copy.description;
      }
    } else {
      title = name.replace(/\p{Regional_Indicator}{2}/gu, ' ').replace(/\s+/g, ' ').trim() + ' | TransformerPath';
      description = description || (name + ' connects manufacturers, plants, intel and events for this transformer market.');
    }
  } else if (rel === 'directory.html') {
    const stats = readJson('data/site-stats.json', {});
    title = 'Transformer Directory: ' + (stats.manufacturers || 999) + ' Manufacturers, Labs & Suppliers | TransformerPath';
    description = 'The transformer industry directory lists makers, labs, repair firms and logistics, with sourced records and an RFQ path. No scores or rankings are applied.';
  } else if (kind === 'redirect') {
    title = 'Redirect ' + salt + ' | TransformerPath';
    description = 'This TransformerPath URL redirects to the canonical page for ' + salt.replace(/-/g, ' ') + '. The canonical profile is the one linked from this stub.';
  } else if (/^directory\/(?:region|country)\/[^/]+\/index\.html$/.test(rel)) {
    const titled = html.stripTags((source.match(/<title>([\s\S]*?)<\/title>/i) || [])[1] || '');
    if (titled) title = titled;
    const described = html.metaContent(source, 'description');
    if (described) description = described;
  } else if (claimListingCopy(rel)) {
    const copy = claimListingCopy(rel);
    title = copy.title;
    description = copy.description;
  } else if (/^(tenders|projects)\/[^/]+\/index\.html$/.test(rel)) {
    const pageKind = rel.indexOf('tenders/') === 0 ? 'Tender' : 'Project';
    const rec = pageKind === 'Tender' ? tenderRecord(rel.split('/')[1]) : null;
    if (rec) {
      const copy = titleMeta.tenderCopy(rec);
      title = copy.title;
      description = copy.description;
    } else {
      const suffix = ' — Transformer ' + pageKind + ' | TransformerPath';
      title = name + suffix;
      /* 60-char title budget (FIX-ALL 2026-12-26): project names run to
       * 249 chars; cut the name at a word edge, never the boilerplate.
       * The full name stays in the page H1. */
      if (escTitleLen(title) > 60) title = cutWord(name, 60 - suffix.length) + suffix;
      description = description || (name + ' on TransformerPath, the independent transformer industry platform.');
    }
  } else {
    title = name.indexOf('TransformerPath') === -1 ? name + ' | TransformerPath' : name;
    /* 60-char title budget (FIX-ALL 2026-12-26): the generic fallback
     * appended the brand to full H1 text uncapped (knowledge questions,
     * country hubs). Cut the name at a word edge; full text stays in H1. */
    if (escTitleLen(title) > 60) title = capTitle60(title);
    description = description || (name + ' on TransformerPath, the independent transformer industry platform.');
  }

  const learnTitle = learnSectionTitle(rel, source);
  if (learnTitle) title = learnTitle;
  const archive = intelArchiveCopy(rel);
  if (archive) {
    title = archive.title;
    description = archive.description;
  }
  if (rel === 'events.html') {
    title = 'Transformer industry events calendar | TransformerPath';
    nodes.push(require('./event-jsonld').indexGraph(html.publicUrl(rel)));
  }
  const pageCopy = {
    'projects/amea-power-utility-scale-battery-storage-project-egypts-first/index.html': {
      title: 'AMEA Power battery storage project, Egypt | TransformerPath',
      description: 'Sourced project record for AMEA Power’s utility-scale battery storage project in Egypt, distinct from the company profile. Transformer scope is labelled separately.'
    },
    'pricing.html': {
      title: 'Engineers, Suppliers & Intel Plans | TransformerPath',
      description: 'Compare free and paid TransformerPath plans for transformer engineering, supplier visibility and procurement intelligence. See what is included in each plan.'
    },
    'manufacturers.html': {
      title: 'Transformer Manufacturers Directory | TransformerPath',
      description: 'Browse ' + (readJson('data/site-stats.json', {}).manufacturers || 999) + ' transformer manufacturers across ' + (readJson('data/site-stats.json', {}).manufacturingCountries || 92) + ' countries — power, distribution and dry-type makers listed country by country with sourced records.'
    },
    'tenders.html': {
      title: 'Transformer Tenders — live open bids | TransformerPath',
      description: 'Open transformer bids sorted by close time, each with a verified official notice link. TransformerPath does not host bid documents. Past closes leave the list.'
    },
    'accessories.html': {
      title: 'Transformer Accessories Directory | TransformerPath',
      description: 'A listed census of transformer component and material suppliers, including bushings, tap changers, insulation, oil, radiators, CRGO and copper.'
    },
    'faq.html': {
      title: 'FAQ — frequently asked questions | TransformerPath',
      description: 'Answers about TransformerPath: the directory, Daily Intel, events, verification, the design calculator and what the free and paid plans include.'
    },
    '404.html': {
      title: 'This page took a wrong turn — 404 | TransformerPath',
      description: 'The page you are looking for could not be found on TransformerPath. Return to the home page, or browse manufacturers, tenders, events and guides.'
    },
    'factory-capacity/index.html': {
      title: 'Lead times and factory capacity tracker | TransformerPath',
      description: 'Free tracker of transformer lead times and factory capacity. Each row is a sourced figure already on file, with the date stored on that record.'
    },
    'learn.html': {
      title: 'Learn transformer design — courses, books | TransformerPath',
      description: 'Learn transformer design, operations, diagnostics and manufacturing. The design course and the book-matched path are here, and module 1 of each course is free.'
    },
    'article-lead-times.html': {
      title: 'Four-year power transformer lead times | TransformerPath',
      description: 'Large power transformer lead times have stretched to 36–48 months. Buyers plan around CRGO, copper, labour and demand so projects stay on schedule.'
    },
    'applications/hvdc.html': {
      title: 'Transformers for HVDC converter stations | TransformerPath',
      description: 'Converter transformers for HVDC stations feed the converters, block harmonics, and move power across long-distance and offshore links.'
    },
    'tools/duty-checker/index.html': {
      title: 'EU core-duty estimator for transformers | TransformerPath',
      description: 'Provisional EU safeguard estimate for declared core weight in a covered imported transformer. Loose steel and standalone cores use other rules. Estimate only.'
    },
    /* The official name is longer than the 60-character title window, and
     * cutting it leaves "Hydrogen and Carbon Capture Technology" with the
     * year, the expo, and the city gone. This form keeps those. */
    'events/hydrogen-and-carbon-capture-technology-expo-mena-2027/index.html': {
      title: 'Hydrogen & CCUS Technology Expo MENA 2027, Abu Dhabi | TransformerPath',
      description: 'Hydrogen & CCUS Technology Expo MENA, 8–9 June 2027 at ADNEC Centre Abu Dhabi. Free exhibition, paid conference. One ticket covers both fairs.'
    }
  };
  if (pageCopy[rel]) {
    title = pageCopy[rel].title;
    description = pageCopy[rel].description;
  }
  // 46 characters. The 50–60 fitter treats "transformer" as filler and
  // would publish "What Site Preparation Does a Need?".
  if (rel === 'knowledge/transformer-site-preparation.html') {
    title = 'What Site Preparation Does a Transformer Need?';
  }
  // The h1 plus the brand is 63 characters. The 50–60 fitter then drops the
  // second word, which is "Standards". This title already fits, so it stays.
  if (rel === 'standards.html') title = 'Transformer Standards & Regulations | TransformerPath';
  // These titles already sit in the 50–60 window with the brand kept whole.
  // The h1 is longer, and the fitter would drop words from it.
  const buyerCopy = require('./buyer-page-copy');
  if (buyerCopy.TITLES[rel]) {
    title = buyerCopy.TITLES[rel];
    description = buyerCopy.DESCRIPTIONS[rel];
  }
  // Keep regional buyer intent rather than the generic H1 fallback.
  const marketTitles = {
    'markets/north-america/index.html': 'North America Transformer Sourcing Guide',
    'markets/south-america/index.html': 'South America Transformer Tenders',
    'markets/australia/index.html': 'Australia & NZ Transformer Suppliers',
    'markets/india/index.html': 'India Transformer Hub: Tenders & Suppliers',
    'markets/china/index.html': 'China Transformer Suppliers and Tenders',
    'markets/gcc/index.html': 'GCC Transformer Suppliers and Tenders',
    'markets/europe/index.html': 'Europe Transformer Tenders and Suppliers'
  };
  if (marketTitles[rel]) title = marketTitles[rel] + ' | TransformerPath';
  const bottleneckCopy = require('./bottleneck-copy');
  if (bottleneckCopy.TITLES[rel]) {
    title = bottleneckCopy.TITLES[rel];
    description = bottleneckCopy.DESCRIPTIONS[rel];
  }

  if (entry && entry.name) {
    nodes.push(schema.entryNode(html.publicUrl(rel), {
      name: entry.name,
      city: entry.city,
      region: entry.region,
      country: entry.country,
      website: entry.website,
      email: entry.email,
      street: entry.street || '',
      asOrganization: entry.asOrganization,
      parent: entry.parent || null,
      logo: entry.logo || '',
      description: description
    }));
  }
  if (kind === 'event') {
    nodes.push(schema.eventNode(html.publicUrl(rel), event || {
      name: name, status: 'MONITORING', start: '', end: '', city: '', country: '', venue: '', description: ''
    }));
  }
  if (rel === 'faq.html' || rel === 'pricing.html' || kind === 'guide') {
    nodes.push.apply(nodes, visibleFaqNodes(source, html.publicUrl(rel)));
  }
  if (kind === 'home') {
    nodes.push(schema.offerCatalogNode());
  }
  if (rel === 'intel.html') {
    cat.intelArticles.forEach(function (it) {
      /* When the item has a permanent page, the node's url is that page,
       * not the hub carrying the card. */
      const own = cat.intelPageByUrl[intelSourceKey(it.sourceUrl)] || '';
      const node = schema.newsArticleNode(html.publicUrl(rel), own ? Object.assign({}, it, { pageUrl: own }) : it);
      if (node) nodes.push(node);
    });
  }
  if (kind === 'intel-item') {
    const node = schema.newsArticleNode(html.publicUrl(rel), {
      id: 'item',
      headline: name,
      datePublished: html.metaContent(source, 'tp-intel-date'),
      dateModified: html.metaContent(source, 'tp-intel-checked'),
      publisher: html.metaContent(source, 'tp-intel-publisher'),
      sourceUrl: html.metaContent(source, 'tp-intel-source')
    });
    if (node) { node.mainEntityOfPage = html.publicUrl(rel); nodes.push(node); }
  }
  if (/^learn\/design\/chapter-\d+\//.test(rel)) {
    /* Learn curriculum chapter pages carry a TechArticle node tying them
     * to the /book/ Course; headline and description are the page's own. */
    const node = schema.courseChapterNode(html.publicUrl(rel), {
      headline: name,
      description: description
    });
    if (node) nodes.push(node);
  }
  if (rel === 'manufacturers.html' || rel === 'tenders.html') {
    /* Dataset schema, computed from the canonical data files at build time.
     * Counts/coverage are the records themselves; dateModified is the
     * site-stats update day. No licence/free-download claim: the census and
     * register are read on-page, CSVs are paid products. */
    const stats = readJson('data/site-stats.json', {});
    if (rel === 'manufacturers.html' && stats.manufacturers) {
      const node = schema.datasetNode(html.publicUrl(rel), {
        name: 'TransformerPath manufacturer census',
        description: 'Sourced census of ' + stats.manufacturers + ' transformer manufacturers across ' + stats.manufacturingCountries + ' manufacturing countries, with ' + stats.facilityRecords + ' facility records and ' + stats.capabilities + ' capability records. Only sourced fields are shown; unknowns are labelled, and payment never buys ranking or evidence.',
        dateModified: stats.updated,
        spatialCoverage: stats.manufacturingCountries + ' manufacturing countries',
        variableMeasured: ['manufacturer identity', 'country and city', 'transformer types', 'sourced voltage class', 'sourced capacity', 'reported standards', 'facility records']
      });
      if (node) nodes.push(node);
    }
    if (rel === 'tenders.html') {
      const reg = readJson('data/tenders.json', {});
      const rows = reg.tenders || [];
      const pub = rows.map(function (t) { return String(t.publication_date || '').slice(0, 10); }).filter(function (d) { return /^\d{4}-\d{2}-\d{2}$/.test(d); }).sort();
      const dl = rows.map(function (t) { return String(t.deadline || '').slice(0, 10); }).filter(function (d) { return /^\d{4}-\d{2}-\d{2}$/.test(d); }).sort();
      const countries = new Set(rows.map(function (t) { return t.country; }).filter(Boolean)).size;
      const open = rows.filter(function (t) { return t.status === 'OPEN' || t.status === 'CLOSING_SOON'; }).length;
      if (rows.length) {
        const node = schema.datasetNode(html.publicUrl(rel), {
          name: 'TransformerPath transformer tenders register',
          description: 'Source-tracked register of ' + rows.length + ' transformer procurement records (' + open + ' open) across ' + countries + ' countries, each linked to its official procurement source. Status and transformer scope are derived from the source; restricted bid documents are not republished.',
          dateModified: stats.updated || reg.updated,
          temporalCoverage: pub.length && dl.length ? pub[0] + '/' + dl[dl.length - 1] : '',
          spatialCoverage: countries + ' countries',
          variableMeasured: ['tender status', 'buyer', 'country', 'voltage class', 'transformer scope', 'submission deadline', 'official source']
        });
        if (node) nodes.push(node);
      }
    }
  }
  if (kind === 'guide') {
    const guideSlug = rel.split('/')[1];
    const dates = (readJson('data/guide-dates.json', {}).guides || {})[guideSlug] || {};
    /* Primary standards named in each guide's visible text only. */
    const guideAbout = {
      'factory-acceptance-tests': ['Power transformer factory acceptance tests', 'IEC 60076-1', 'IEEE C57.12.90'],
      'dissolved-gas-analysis': ['Power transformer dissolved-gas analysis', 'IEC 60599', 'IEEE C57.104'],
      'insulating-liquid-acceptance': ['Power transformers', 'IEC 60296', 'IEC 60422', 'IEEE C57.106'],
      'loading-above-nameplate': ['Transformer loading above nameplate', 'IEC 60076-7', 'IEEE C57.91'],
      'cooling-and-temperature-rise': ['Power transformers', 'IEC 60076-2'],
      'frequency-response-analysis': ['Power transformers', 'IEC 60076-18', 'IEEE C57.149'],
      'site-tests-before-energization': ['Power transformers', 'IEEE C57.152', 'IEEE C57.93', 'IEC 60076-1', 'IEC 60076-18'],
      'transformer-inquiry': ['Power transformers', 'IEC 60076-1'],
      'reading-a-transformer-nameplate': ['Power transformers', 'IEC 60076-1'],
      'vector-group-and-paralleling': ['Power transformers', 'IEC 60076-1']
    };
    /* Schema description carries the non-certification framing that is
     * visible in every engineering guide's note; the meta description
     * (draftDesc) is unchanged. us-eu-grid-equipment has no such note
     * (it carries a not-legal-advice line instead), so it is exempt. */
    const schemaDescription = guideSlug === 'us-eu-grid-equipment' ||
      /not a product certification/i.test(description)
      ? description
      : description.replace(/\s*$/, '') + ' Informational resource only; not a product certification.';
    const node = schema.techArticleNode(html.publicUrl(rel), {
      headline: name,
      description: schemaDescription,
      datePublished: dates.published,
      dateModified: dates.updated,
      about: guideAbout[guideSlug] || ['Power transformers']
    });
    if (node) nodes.push(node);
  }

  const existingCanon = (source.match(/<link[^>]*rel=["']canonical["'][^>]*>/i) || [])[0] || '';
  const canonHref = (existingCanon.match(/href=["']([^"']+)["']/i) || [])[1] || '';
  const templatedTitle = kind === 'manufacturer' || kind === 'market' || kind === 'guide' ||
    /^manufacturers\/capability\//.test(rel) || /^tenders\/(category|country)\//.test(rel) ||
    (/^tenders\/[^/]+\/index\.html$/.test(rel) && !!tenderRecord(rel.split('/')[1]));
  const defectTitle = templatedTitle ? '' : require('./title-defect-fixes').forRel(rel);
  if (defectTitle) title = defectTitle;
  if (rel === 'verified.html') title = 'Supplier verification | TransformerPath';

  const leadMatch = String(source || '').match(/<p\b[^>]*class=["'][^"']*\blead\b[^"']*["'][^>]*>([\s\S]*?)<\/p>/i);
  if (leadMatch && !templatedTitle) description = uncutDescription(description, html.stripTags(leadMatch[1]));
  const descriptionFixes = {
    'directory.html': 'The transformer industry directory lists makers, labs, repair firms and logistics, with sourced records and an RFQ path. No scores or rankings are applied.',
    'tenders.html': 'Open transformer bids sorted by close time, each with a verified official notice link. TransformerPath does not host bid documents. Past closes leave the list.',
    'applications.html': 'Transformer requirements by industry — data centres, renewables, mining, oil and gas, railways, utilities and industrial — with buyer guides and suppliers.',
    'applications/data-centres.html': 'Dry-type, ester-filled and compact transformers for hyperscale and AI campuses, with evidenced suppliers, lead-time notes and a free RFQ path.',
    'markets/china/index.html': 'China transformer suppliers, SGCC and CSG grid context, HS 8504 trade figures and manufacturer records. Tenders listed when a verified notice exists.',
    'markets/australia/index.html': 'Find Australian and New Zealand transformer suppliers, grid profiles and public procurement routes. Check state and utility notices and federal portals.',
    'markets/india/index.html': 'India transformer tenders with IST submission times, contract awards and sourced supplier clusters across manufacturing, materials, testing and service.',
    'markets/europe/index.html': 'Browse selected European transformer notices, buyer portals, component specialists and source-linked industry updates on TransformerPath. Source-tracked.',
    'markets/gcc/index.html': 'Explore transformer procurement, sourced suppliers, utility buyer portals and market developments across the six GCC countries on TransformerPath.',
    'markets/usa/index.html': 'US transformer market: grid hardening, renewables, data-centre load and ageing assets, plus sourced manufacturers, projects and open tenders.'
  };
  if (descriptionFixes[rel]) description = descriptionFixes[rel];

  /* Final 60-char title guarantee (FIX-ALL 2026-12-26): whichever branch
   * produced the title, it leaves draft() inside the census budget
   * (escaped length — the file text the census counts). The head is cut
   * at a word edge and the brand suffix is kept; the full name stays in
   * the page H1. learn/ pages are the books stream's. */
  if (rel.indexOf('learn/') !== 0 && !defectTitle) title = capTitle60(title);

  return {
    rel: rel,
    kind: kind,
    noindex: noindex,
    salt: salt,
    eventProfile: eventProfile,
    draftTitle: title,
    draftDesc: description,
    padsTitle: eventProfile ? [] : [' | TransformerPath'],
    /* The manufacturer draft already says the census fields are the ones shown.
     * The shorter pad would print that claim a second time. */
    padsDesc: /Only sourced census fields are shown/.test(description)
      ? [' Published by TransformerPath.']
      : [' Published by TransformerPath.', ' For the transformer industry.'],
    crumbs: crumbOverride || crumbsFor(rel, name.slice(0, 70) || salt, cat),
    relatedHeading: ({ manufacturer: 'Country, tenders and testing guides', market: 'Tenders, manufacturers and grid context', tender: 'Market context and engineering guides', 'tender-country': 'Market context and engineering guides', guide: 'Next in the engineering lifecycle', 'intel-item': 'Companies, country context and engineering guides', country: 'Market, tenders and grid context' })[kind] || 'Related on TransformerPath',
    nodes: nodes,
    related: noindex || companyLocale || rel === stepLocale.ES_FILE ? [] : relatedFor(rel, kind, cat, source),
    canonical: noindex && canonHref.indexOf(schema.ORIGIN) === 0 ? canonHref : html.publicUrl(rel),
    self: html.publicUrl(rel),
    lockedTitle: !!defectTitle || !!companyLocale || rel === stepLocale.ES_FILE || rel === 'intel.html' || rel === 'knowledge/transformer-site-preparation.html' ||
      !!pageCopy[rel] || /^intel-\d{4}-\d{2}-\d{2}\.html$/.test(rel) ||
      (/^events\/hitachi-energy-transformer-connect(?:-2026)?\/index\.html$/.test(rel) &&
        /Transformer Connect(?: 20\d{2})?: Uncovering the new operating reality of distribution grids/.test(title)) ||
      (/^directory\/(?:region|country)\/[^/]+\/index\.html$/.test(rel) &&
      /^.+ transformer manufacturers \| TransformerPath$/.test(title))
  };
}

function create() {
  const cat = load();
  rememberEventPages(cat);
  return cat;
}

module.exports = {
  create: create,
  draft: draft,
  sourceDate: sourceDate,
  classify: classify,
  matchEvent: matchEvent,
  learnSectionTitle: learnSectionTitle,
  eventRoleOf: eventRoleOf,
  eventIdOf: eventIdOf,
  claimListingCopy: claimListingCopy,
  manufacturerListingCopy: manufacturerListingCopy,
  crumbsFor: crumbsFor,
  relatedFor: relatedFor,
  GUIDE_CLUSTER: GUIDE_CLUSTER,
  GUIDE_LIFECYCLE: GUIDE_LIFECYCLE
};
