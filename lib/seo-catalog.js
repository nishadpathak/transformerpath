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
const stepLocale = require('./step-locale');
const { statedPlace } = require('./stated-place');
const { accessoryPublicSlug } = require('./accessory-slug');
const publicCompanyCount = require('./public-company-count');

let cachedCountryCount = null;
function manufacturingCountryCount() {
  if (cachedCountryCount != null) return cachedCountryCount;
  try {
    const census = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', 'manufacturers.json'), 'utf8'));
    cachedCountryCount = publicCompanyCount.namedCountryCount(census);
  } catch (e) { cachedCountryCount = 90; }
  return cachedCountryCount;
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
  bottlenecks: 'Bottlenecks'
};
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
  const place = [city, country].filter(Boolean).join(', ');
  const prods = knownProductPhrase(c && c.types);
  const name = (c && c.name) || '';
  const kept = country ? titleKeepingCountry(name, country) : '';
  const title = kept || (name + ' | ' + (place ? place + ' transformers' : 'transformer manufacturer'));
  let description = name;
  if (prods && country) description += ' in ' + country + ' is listed for ' + prods;
  else if (prods) description += ' is listed for ' + prods;
  else if (place) description += ' is listed in ' + place;
  else description += ' is listed';
  if (prods && city) description += ', ' + city;
  description += '.';
  /* Buyer-first snippet: facts and the official-site link, never the
   * claim/Featured/Verified upsell (that stays in the page body). */
  if (description.length < 140) {
    /* Kept short enough that the census sentence appended by draft()
     * still fits the 140-160 meta window whole for a short listing
     * (ABB), instead of being cut mid-sentence with an ellipsis. */
    description += (c && c.website)
      ? ' Profile links the official website and sourced product, plant and market fields for buyer comparison.'
      : ' Sourced fields on file for buyer comparison; missing fields are shown as pending, not guessed.';
  }
  return { title: title, description: description, city: city, country: country, prods: prods };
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

function crumbsFor(rel, name) {
  const pub = html.publicPath(rel);
  const crumbs = [{ name: 'Home', item: schema.ORIGIN + '/' }];
  if (pub === '/') return crumbs;
  const parts = pub.split('/').filter(Boolean);
  parts.forEach(function (seg, i) {
    const last = i === parts.length - 1;
    const section = SECTION[seg.replace(/\.html$/, '')];
    const label = last ? (name || seg) : (section || seg.replace(/-/g, ' ').replace(/\.html$/, ''));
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

function relatedFor(rel, kind, cat, pageHtml) {
  const links = [];
  function push(href, text) {
    const l = link(href, text, cat);
    if (l) links.push(l);
  }
  if (kind === 'manufacturer') {
    const slug = rel.split('/')[1];
    const c = cat.companies[slug];
    if (!c) return links;
    const countrySlug = slugify(c.country);
    push('/manufacturers/' + countrySlug + '.html', c.country + ' manufacturers');
    const market = COUNTRY_MARKET[(c.country || '').toLowerCase()];
    if (market) push('/markets/' + market + '/#plants', (c.country || market) + ' plants');
    if (market) push('/markets/' + market + '/', (c.country || market) + ' market');
    c.types.forEach(function (t) {
      if (!PRODUCT_HUB[t]) return;
      const label = TYPE_LABEL[t] || t;
      const text = label === 'transformer' ? 'Transformer makers' : label + ' transformer makers';
      push(PRODUCT_HUB[t], text);
    });
    peers(cat, c).forEach(function (p) {
      push('/manufacturers/' + p.slug + '/', p.name);
    });
    eventsInCountry(cat, c.country).forEach(function (e) { push(e.href, e.text); });
    cat.intelArticles.forEach(function (it) {
      if (links.length > 14) return;
      if (wordHas(it.text, c.name)) push('/intel.html#' + it.id, it.headline.slice(0, 90));
    });
    push('/intel.html', 'Daily Intel');
  } else if (kind === 'accessory') {
    const slug = rel.split('/')[1];
    const s = cat.accessories[slug];
    if (!s) return links;
    push('/accessories.html', 'Accessories directory');
    const market = COUNTRY_MARKET[(s.country || '').toLowerCase()];
    if (market) push('/markets/' + market + '/', s.country + ' market');
    push('/components.html', 'Components');
    push('/manufacturers.html', 'Manufacturers');
  } else if (kind === 'market') {
    const slug = rel.split('/')[1];
    push('/markets.html', 'All markets');
    push('/manufacturers.html', 'Manufacturers');
    push('/intel.html', 'Daily Intel');
    push('/events.html', 'Events');
    Object.keys(cat.companies).forEach(function (cs) {
      if (links.length > 16) return;
      const c = cat.companies[cs];
      if (!c.indexable) return;
      const mk = COUNTRY_MARKET[(c.country || '').toLowerCase()];
      if (mk === slug) push('/manufacturers/' + c.slug + '/', c.name);
    });
  } else if (kind === 'event') {
    const slug = rel.split('/')[1];
    const ev = cat._eventPage && cat._eventPage[slug];
    push('/events.html', 'Events');
    push('/intel.html', 'Daily Intel');
    if (ev) {
      const market = COUNTRY_MARKET[(ev.co || '').toLowerCase()];
      if (market) {
        push('/markets/' + market + '/', ev.co + ' market');
        push('/markets/' + market + '/#plants', ev.co + ' plants');
      }
      const countrySlug = slugify(ev.co || '');
      if (countrySlug) push('/manufacturers/' + countrySlug + '.html', (ev.co || '') + ' manufacturers');
      (cat.byCountry[ev.co] || []).slice(0, 4).forEach(function (c) {
        push('/manufacturers/' + c.slug + '/', c.name);
      });
    }
  } else if (kind === 'intel') {
    push('/markets.html', 'Markets');
    push('/manufacturers.html', 'Manufacturers');
    push('/events.html', 'Events');
    cat.intelArticles.slice(0, 6).forEach(function (it) {
      push('/intel.html#' + it.id, it.headline.slice(0, 80));
    });
  } else if (kind === 'country') {
    push('/manufacturers.html', 'Manufacturers');
    push('/markets.html', 'Markets');
  } else if (kind === 'home') {
    push('/intel.html', 'Daily Intel');
    push('/manufacturers.html', 'Manufacturers');
    push('/markets.html', 'Markets');
    push('/events.html', 'Events');
    push('/directory.html', 'Directory');
  } else {
    const top = rel.split('/')[0].replace(/\.html$/, '');
    const hub = top + '.html';
    if (cat.pages[hub] && hub !== rel) push('/' + hub, SECTION[top] || top);
    push('/intel.html', 'Daily Intel');
    push('/manufacturers.html', 'Manufacturers');
  }
  const seen = {};
  return links.filter(function (l) {
    if (!l || seen[l.href]) return false;
    seen[l.href] = 1;
    return true;
  }).slice(0, 12);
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
/* Whole sentences only: padding a description word-by-word left it ending
 * mid-thought ("... Unknown"), and repeating "listing" padded short titles. */
const CLAIM_TITLE_SUFFIXES = [
  ' — claim your directory listing', ' — claim your company listing',
  ' — free company listing claim', ' — claim this company listing',
  ' — company listing claim form', ' — free listing claim form',
  ' — directory listing claim', ' — claim this listing free',
  ' — claim your listing', ' — free listing claim',
  ' — company listing', ' — listing claim', ' — claim form',
  ' — free claim', ' — listing'
];
const CLAIM_DESC_SENTENCES = [
  ' Verified status is separate: a badge follows manual review only.',
  ' Identity and contact details are checked before any change.',
  ' Company details stay unchanged until that review is done.',
  ' The free claim does not require payment of any kind.',
  ' No badge is issued by submitting this form alone.',
  ' Submit company corrections for manual review.',
  ' Unknown values are left blank, never guessed.',
  ' A person checks every submitted correction.',
  ' Corrections are welcome from the company.',
  ' Checked by a person, not automatically.',
  ' No payment is needed to claim.',
  ' Reviewed manually before use.',
  ' Free to submit a correction.',
  ' No payment is needed to claim it.',
  ' Corrections from the company are welcome.',
  ' No payment is needed.',
  ' Free to submit today.',
  ' Corrections are welcome here.',
  ' Checked by a person first.',
  ' Reviewed manually first.',
  ' Reviewed by a person.',
  ' Free to submit.'
];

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
  if (!head || head.length > CLAIM_HEAD_MAX) return '';
  if (head.length >= CLAIM_HEAD_MIN) return head;
  for (let i = 0; i < CLAIM_TITLE_SUFFIXES.length; i++) {
    const candidate = head + CLAIM_TITLE_SUFFIXES[i];
    if (candidate.length >= CLAIM_HEAD_MIN && candidate.length <= CLAIM_HEAD_MAX) return candidate;
  }
  return '';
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

function claimListingTitle(name, slug) {
  const named = name ? collapse('Claim ' + name) : '';
  const head = (named && fitClaimHead(named)) || claimSlugHead(slug);
  return head + CLAIM_BRAND;
}

function claimListingDescription(name, slug, row) {
  const who = collapse(name || String(slug || '').replace(/-/g, ' '));
  function real(value) {
    const v = collapse(value || '');
    return /^(?:[-\u2014\u2013]|unknown)$/i.test(v) ? '' : v;
  }
  const category = real(row && row.category);
  const country = real(row && row.country);
  const place = category && country ? ' (' + category + ', ' + country + ')'
    : category ? ' (' + category + ')'
    : country ? ' in ' + country : '';
  let s = 'Claim the ' + who + place + ' listing on TransformerPath for free. ' +
    'A person reviews every claim before the listing changes.';
  if (s.length > CLAIM_DESC_MAX) {
    s = 'Free claim: ' + who + place + '. A person reviews the claim before the listing changes on TransformerPath.';
  }
  if (s.length > CLAIM_DESC_MAX) {
    const cut = s.slice(0, CLAIM_DESC_MAX);
    const sp = cut.lastIndexOf(' ');
    s = (sp >= CLAIM_DESC_MIN ? cut.slice(0, sp) : cut).replace(/[\s,.;:\u2014-]+$/g, '').trim() + '.';
  }
  const pool = CLAIM_DESC_SENTENCES.slice();
  while (s.length < CLAIM_DESC_MIN && pool.length) {
    /* Prefer the first (most informative) sentence that lands in-window;
     * otherwise take the longest that still fits and loop. */
    let best = pool.findIndex(function (sentence) {
      const total = s.length + sentence.length;
      return total >= CLAIM_DESC_MIN && total <= CLAIM_DESC_MAX;
    });
    if (best === -1) {
      pool.forEach(function (sentence, i) {
        if (s.length + sentence.length <= CLAIM_DESC_MAX &&
            (best === -1 || sentence.length > pool[best].length)) best = i;
      });
    }
    if (best === -1) break;
    s += pool.splice(best, 1)[0];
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
  return pairs.length ? [{ '@type': 'FAQPage', '@id': pageUrl + '#faq',
    mainEntity: pairs }] : [];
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
  } else if (kind === 'manufacturer') {
    const c = cat.companies[rel.split('/')[1]];
    entry = c;
    const listing = manufacturerListingCopy(c);
    title = listing.title;
    description = listing.description;
    if (c.kv) description += ' Highest sourced voltage on file is ' + c.kv + ' kV.';
    if (c.mva) description += ' Indicative sourced capacity on file is about ' + Number(c.mva).toLocaleString('en-US') + ' MVA a year.';
    if (c.certs && c.certs.length) description += ' Reported standards on file: ' + c.certs.slice(0, 3).join(', ') + '.';
    description += ' Only sourced census fields are shown.';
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
      name: s.name, city: s.city, region: s.region, country: s.country,
      website: s.website, email: s.email, description: s.description
    };
    const place = placeOf(s);
    const cats = (s.categories || []).slice(0, 2).join(', ');
    title = s.name + ' | ' + (place || 'accessory') + ' supplier';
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
      description = eventSeo.hubBlurb(seriesName, list);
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
  } else if (kind === 'market') {
    title = name.replace(/\p{Regional_Indicator}{2}/gu, ' ').replace(/\s+/g, ' ').trim() + ' | TransformerPath';
    description = description || (name + ' connects manufacturers, plants, intel and events for this transformer market.');
  } else if (rel === 'directory.html') {
    title = 'Transformer Directory: 1,000+ Manufacturers, Labs & Suppliers | TransformerPath';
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
    title = name + ' — Transformer ' + pageKind + ' | TransformerPath';
    description = description || (name + ' on TransformerPath, the independent transformer industry platform.');
  } else {
    title = name.indexOf('TransformerPath') === -1 ? name + ' | TransformerPath' : name;
    description = description || (name + ' on TransformerPath, the independent transformer industry platform.');
  }

  const learnTitle = learnSectionTitle(rel, source);
  if (learnTitle) title = learnTitle;
  const archive = intelArchiveCopy(rel);
  if (archive) {
    title = archive.title;
    description = archive.description;
  }
  if (rel === 'guides/transformer-inquiry/index.html') {
    nodes.push(schema.videoObjectNode(html.publicUrl(rel), {
      id: 'cable-entry-ga-drawing-video',
      name: 'Before You Buy: will the cables reach? Check the GA drawing',
      description: '34-second illustrative buyer check: compare quoted HV and LV cable-entry positions with the site cable approach on a site-specific general arrangement (GA) drawing before approval.',
      thumbnailUrl: schema.ORIGIN + '/media/cable-entry-ga-drawing-poster.jpg',
      contentUrl: schema.ORIGIN + '/media/cable-entry-ga-drawing.mp4',
      captionUrl: schema.ORIGIN + '/media/cable-entry-ga-drawing.en.vtt',
      uploadDate: '2026-12-15', duration: 'PT34S', width: 720, height: 1280,
      transcript: 'It fits on the pad. Will the cables reach? Your cables approach from the left; quoted HV entry on the opposite side. Check the drawing and compare the cable entry with your site layout. Before approval, ask for a site-specific general arrangement (GA) drawing and confirm HV and LV entry positions. Get the drawing before you sign off.'
    }));
  }
  if (rel === 'events.html') {
    title = 'Transformer industry events calendar | TransformerPath';
    nodes.push(require('./event-jsonld').indexGraph(html.publicUrl(rel)));
  }
  const pageCopy = {
    'pricing.html': {
      title: 'Pricing for Engineers, Suppliers & Intel | TransformerPath',
      description: 'Compare free and paid TransformerPath plans for transformer engineering, supplier visibility and procurement intelligence. See what is included in each plan.'
    },
    'manufacturers.html': {
      title: 'Transformer Manufacturers Directory | TransformerPath',
      description: 'Browse 1,000+ transformer manufacturers across ' + manufacturingCountryCount() + ' countries — power, distribution and dry-type makers listed country by country with sourced records.'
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
  if (rel === 'faq.html') {
    nodes.push.apply(nodes, visibleFaqNodes(source, html.publicUrl(rel)));
  }
  if (rel === 'intel.html') {
    cat.intelArticles.forEach(function (it) {
      const node = schema.newsArticleNode(html.publicUrl(rel), it);
      if (node) nodes.push(node);
    });
  }
  if (kind === 'intel-item') {
    const node = schema.newsArticleNode(html.publicUrl(rel), {
      id: 'item',
      headline: name,
      datePublished: html.metaContent(source, 'tp-intel-date'),
      publisher: html.metaContent(source, 'tp-intel-publisher'),
      sourceUrl: html.metaContent(source, 'tp-intel-source')
    });
    if (node) { node.mainEntityOfPage = html.publicUrl(rel); nodes.push(node); }
  }
  if (kind === 'guide') {
    const guideSlug = rel.split('/')[1];
    const dates = (readJson('data/guide-dates.json', {}).guides || {})[guideSlug] || {};
    const node = schema.techArticleNode(html.publicUrl(rel), {
      headline: name,
      description: description,
      datePublished: dates.published,
      dateModified: dates.updated
    });
    if (node) nodes.push(node);
  }

  const existingCanon = (source.match(/<link[^>]*rel=["']canonical["'][^>]*>/i) || [])[0] || '';
  const canonHref = (existingCanon.match(/href=["']([^"']+)["']/i) || [])[1] || '';
  const defectTitle = require('./title-defect-fixes').forRel(rel);
  if (defectTitle) title = defectTitle;
  if (rel === 'verified.html') title = 'Supplier verification | TransformerPath';

  const leadMatch = String(source || '').match(/<p\b[^>]*class=["'][^"']*\blead\b[^"']*["'][^>]*>([\s\S]*?)<\/p>/i);
  if (leadMatch) description = uncutDescription(description, html.stripTags(leadMatch[1]));
  const descriptionFixes = {
    'directory.html': 'The transformer industry directory lists makers, labs, repair firms and logistics, with sourced records and an RFQ path. No scores or rankings are applied.',
    'tenders.html': 'Open transformer bids sorted by close time, each with a verified official notice link. TransformerPath does not host bid documents. Past closes leave the list.',
    'applications.html': 'Transformer requirements by industry — data centres, renewables, mining, oil and gas, railways, utilities and industrial — with buyer guides and suppliers.',
    'applications/data-centres.html': 'Dry-type, ester-filled and compact transformers for hyperscale and AI campuses, with evidenced suppliers, lead-time notes and a free RFQ path.',
    'markets/china/index.html': 'China transformer suppliers, SGCC and CSG grid context, HS 8504 trade figures and sourced manufacturer records. Tenders listed when a verified notice exists.',
    'markets/usa/index.html': 'US transformer market: grid hardening, renewables, data-centre load and ageing assets, plus sourced manufacturers, projects and open tenders.'
  };
  if (descriptionFixes[rel]) description = descriptionFixes[rel];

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
    crumbs: crumbOverride || crumbsFor(rel, name.slice(0, 70) || salt),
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
  manufacturerListingCopy: manufacturerListingCopy
};
