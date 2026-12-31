#!/usr/bin/env node
/* Build /llms.txt citeable links and /llms-full.txt from pages that exist.
 *
 * Descriptions are the pages' own meta descriptions, cut to a sentence.
 * A page whose text would put a banned brand phrase into llms.txt is left
 * out of that file. Nothing here is invented.
 *
 * Run: node build-llms.js
 */
'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = __dirname;
const ORIGIN = 'https://transformerpath.com';
const MARK = '\n## Tenders, lead times and manufacturers by country\n';

const BANNED = [
  /\bDubai\b|\bUAE\b|United Arab Emirates|\bU\.A\.E\.?\b|\bEmirates\b/i,
  new RegExp('\\b' + 'nis' + 'had' + '\\b|' + 'pat' + 'hak', 'i'),
  /\$|\bUSD\b|\bprice\b|\bpriced\b/i,
  /\bpolsia\b/i,
  /\bowners?\b/i,
  /\bfreelance\b|\blicen[cs]e\b/i,
  /\bAME\b|\bChirab\b|ElinTS/i
];

function decode(s) {
  return String(s || '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'");
}

function collapse(s) {
  return decode(s).replace(/\s+/g, ' ').trim();
}

function read(rel) {
  try { return fs.readFileSync(path.join(ROOT, rel), 'utf8'); }
  catch (e) { return ''; }
}

function meta(html) {
  const tag = html.match(/<meta\b[^>]*name=["']description["'][^>]*>/i);
  if (!tag) return '';
  const m = tag[0].match(/\bcontent=["']([^"']*)["']/i);
  return collapse(m ? m[1] : '');
}

function titleText(html) {
  const m = html.match(/<title>([\s\S]*?)<\/title>/i);
  return collapse(m ? m[1].replace(/<[^>]+>/g, ' ') : '').replace(/\s*\|\s*TransformerPath\s*$/i, '');
}

function sentence(text, max) {
  let s = collapse(text);
  if (!s) return '';
  const end = s.search(/[.!?](\s|$)/);
  if (end !== -1 && end >= 40) s = s.slice(0, end + 1).trim();
  if (s.length > max) {
    const cut = s.slice(0, max);
    const sp = cut.lastIndexOf(' ');
    s = (sp > 40 ? cut.slice(0, sp) : cut).replace(/[\s,;:—-]+$/g, '').trim();
    if (!/[.!?]$/.test(s)) s += '.';
  }
  return s;
}

function banned(text) {
  return BANNED.some(function (re) { return re.test(text); });
}

function abs(rel) {
  if (rel === 'index.html') return ORIGIN + '/';
  if (rel.endsWith('/index.html')) return ORIGIN + '/' + rel.slice(0, -'index.html'.length);
  return ORIGIN + '/' + rel;
}

function bullet(label, rel, html) {
  const desc = sentence(meta(html), 280);
  if (!label || !desc) return '';
  const line = '- [' + label + '](' + abs(rel) + '): ' + desc;
  return line;
}

function page(rel) {
  const html = read(rel);
  if (!html) return null;
  return { rel: rel, html: html, title: titleText(html), desc: sentence(meta(html), 280) };
}

/* Country pages that netlify.toml 301s elsewhere (e.g. czech-republic.html ->
 * czechia.html) are not listed: the file still exists but is never served. */
function redirectedPaths() {
  const toml = fs.readFileSync(path.join(ROOT, 'netlify.toml'), 'utf8');
  const out = new Set();
  const re = /from = "([^"]+)"\s*\n\s*to = "[^"]+"\s*\n\s*status = 30[18]/g;
  let m;
  while ((m = re.exec(toml))) out.add(m[1]);
  return out;
}

function countryPages() {
  const dir = path.join(ROOT, 'manufacturers');
  const redirected = redirectedPaths();
  return fs.readdirSync(dir).filter(function (name) {
    return name.endsWith('.html') && !redirected.has('/manufacturers/' + name);
  }).sort().map(function (name) {
    return page('manufacturers/' + name);
  }).filter(function (p) {
    return p && p.desc && /manufacturers/i.test(p.title + ' ' + p.desc);
  });
}

function directoryCountries() {
  const dir = path.join(ROOT, 'directory', 'country');
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir).filter(function (name) {
    return fs.existsSync(path.join(dir, name, 'index.html'));
  }).sort().map(function (name) {
    return page('directory/country/' + name + '/index.html');
  }).filter(Boolean);
}

function directoryRegions() {
  const dir = path.join(ROOT, 'directory', 'region');
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir).filter(function (name) {
    return fs.existsSync(path.join(dir, name, 'index.html'));
  }).sort().map(function (name) {
    return page('directory/region/' + name + '/index.html');
  }).filter(Boolean);
}

/* Hub families that live as <slug>/index.html directories (markets,
 * world grids, charity profiles, tools). Enumerated from disk like the
 * directory countries so llms-full.txt cannot silently lose a family
 * when a new hub is added. */
function dirPages(relDir) {
  const dir = path.join(ROOT, relDir);
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir).filter(function (name) {
    return fs.existsSync(path.join(dir, name, 'index.html'));
  }).sort().map(function (name) {
    return page(relDir + '/' + name + '/index.html');
  }).filter(Boolean);
}


/* Flagship event editions for the llms-full Events section (2026-12-26
 * events pack): the next confirmed upcoming editions in the top tier of
 * the events programme, labelled with their recorded dates and city so
 * an answer engine can cite a date without opening the page. Selection
 * is data-driven at build time; nothing is hand-picked or invented. */
const EVENT_TIERS = { CORE: 2, HIGH: 1, ADJACENT: 0 };
function flagshipEvents(limit) {
  let raw;
  try { raw = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'events.json'), 'utf8')); }
  catch (e) { return []; }
  const list = Array.isArray(raw) ? raw : (raw.events || []);
  const today = new Date(Date.now() + 4 * 3600 * 1000).toISOString().slice(0, 10);
  return list.filter(function (ev) {
    return ev && String(ev.date_status || '').toUpperCase() === 'CONFIRMED' &&
      /^\d{4}-\d{2}-\d{2}$/.test(String(ev.start || '')) && String(ev.start) >= today &&
      (EVENT_TIERS[String(ev.relevance_tier || '').toUpperCase()] || 0) >= 1 && ev.id;
  }).sort(function (a, b) {
    return (EVENT_TIERS[String(b.relevance_tier || '').toUpperCase()] - EVENT_TIERS[String(a.relevance_tier || '').toUpperCase()]) ||
      String(a.start).localeCompare(String(b.start));
  }).slice(0, limit || 8);
}
function eventDateLabel(ev) {
  const M = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  function f(d) { const p = String(d).split('-'); return M[Number(p[1]) - 1] + ' ' + Number(p[2]) + ', ' + p[0]; }
  const s = f(ev.start);
  if (!ev.end || ev.end === ev.start) return s;
  return s + ' to ' + f(ev.end);
}

function guides() {
  const dir = path.join(ROOT, 'guides');
  const out = [];
  const index = page('guides/index.html');
  if (index) out.push(index);
  fs.readdirSync(dir).filter(function (name) {
    return fs.existsSync(path.join(dir, name, 'index.html'));
  }).sort().forEach(function (name) {
    const p = page('guides/' + name + '/index.html');
    if (p) out.push(p);
  });
  return out;
}

/* Knowledge articles answer one engineering question each. Their meta
 * description is the page's own answer, so the lines here quote nothing new. */
function knowledgeArticles() {
  const dir = path.join(ROOT, 'knowledge');
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir).filter(function (name) {
    return /\.html$/.test(name) && name !== 'index.html';
  }).sort().map(function (name) {
    return page('knowledge/' + name);
  }).filter(function (p) {
    return p && p.desc && !/<meta[^>]+name="robots"[^>]+noindex/i.test(p.html);
  });
}

function section(heading, rows) {
  const lines = rows.filter(Boolean);
  if (!lines.length) return '';
  return '## ' + heading + '\n\n' + lines.join('\n') + '\n';
}

function safeBullet(label, rel, html) {
  const desc = sentence(meta(html), 280);
  if (!label || !desc) return '';
  function lineFor(text) {
    return '- [' + label + '](' + abs(rel) + '): ' + text;
  }
  let line = lineFor(desc);
  if (!banned(line)) return line;
  // Keep the earlier clause when a later one names a place the brand file cannot.
  const cut = desc.split(/\s+and\s+/i)[0].replace(/[\s,;:—-]+$/g, '');
  if (cut && cut.length >= 40 && cut !== desc.replace(/[.!?]$/, '')) {
    const shorter = /[.!?]$/.test(cut) ? cut : cut + '.';
    line = lineFor(shorter);
    if (!banned(line)) return line;
  }
  return '';
}

/* The llms.txt header is hand-maintained copy, but its census figures
 * are not: they are stamped from the census sources at build time so the
 * header cannot silently age (the 22 Dec header outlived two censuses).
 * Sources: data/site-stats.json (build-site-stats.js output),
 * data/intel-news.json (the Intel register) and
 * data/supplier-listings.json (the suppliers hub register). Only
 * anchored numeric tokens are replaced; wording is never touched.
 * Speaker, manufacturer-listing and EPC hub counts are stamped from
 * their registers too, so a hand-written figure cannot drift from the
 * page it describes. */
function speakerProfileCount() {
  /* Same population and identity as build-events.js speakerProfilePages:
   * loadEvents() drops blocked events, and profiles are unique speakerSlug
   * values, not raw display names. */
  const { loadEvents } = require('./lib/events-reader');
  const { speakerSlug } = require('./lib/speaker-slug');
  const slugs = new Set();
  loadEvents().forEach(function (ev) {
    (Array.isArray(ev && ev.speakers) ? ev.speakers : []).forEach(function (speaker) {
      if (!speaker || !speaker.name) return;
      const slug = speakerSlug(speaker.name);
      if (slug) slugs.add(slug);
    });
  });
  return slugs.size;
}

function listingCount(rel) {
  try {
    return ((JSON.parse(read(rel) || '{}') || {}).companies || []).length;
  } catch (e) {
    return 0;
  }
}

function stampHeader(text) {
  let stats = null;
  let intelCount = 0;
  let supplierCount = 0;
  const speakerCount = speakerProfileCount();
  const manufacturerListingCount = listingCount('data/manufacturer-listings.json');
  const epcCount = listingCount('data/epc-contractors.json');
  try { stats = JSON.parse(read('data/site-stats.json') || 'null'); } catch (e) { stats = null; }
  try { intelCount = (JSON.parse(read('data/intel-news.json') || '[]') || []).length; } catch (e) { intelCount = 0; }
  try { supplierCount = ((JSON.parse(read('data/supplier-listings.json') || '{}') || {}).companies || []).length; } catch (e) { supplierCount = 0; }
  if (!stats || !stats.manufacturers) return text;
  const fmt = function (n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ','); };
  const updated = /^\d{4}-\d{2}-\d{2}$/.test(String(stats.updated || '')) ? stats.updated : '';
  const asOf = updated || 'the census date';
  let out = text;
  out = out.replace(/\d[\d,]* companies across \d[\d,]* manufacturing countries/,
    fmt(stats.manufacturers) + ' companies across ' + stats.manufacturingCountries + ' manufacturing countries');
  out = out.replace(/, \d[\d,]* tenders and \d[\d,]* upcoming events/,
    ', ' + fmt(stats.tenders) + ' tenders and ' + fmt(stats.upcomingEvents) + ' upcoming events');
  if (intelCount) {
    out = out.replace(/Intel register holds \d[\d,]* dated industry items/,
      'Intel register holds ' + intelCount + ' dated industry items');
    out = out.replace(/published twice daily \(\d[\d,]* items as of \d{4}-\d{2}-\d{2}\)/,
      'published twice daily (' + intelCount + ' items as of ' + asOf + ')');
    out = out.replace(/\d[\d,]* items as of \d{4}-\d{2}-\d{2}, each linked to its primary source/,
      intelCount + ' items as of ' + asOf + ', each linked to its primary source');
  }
  if (speakerCount) {
    out = out.replace(/speakers index \d[\d,]* profiles/,
      'speakers index ' + speakerCount + ' profiles');
  }
  if (manufacturerListingCount) {
    out = out.replace(/listings hub shows \d[\d,]* listings/,
      'listings hub shows ' + manufacturerListingCount + ' listings');
    out = out.replace(/(\[Manufacturer listings\]\([^)]*\):[^\n]*?\()\d[\d,]* listings as of \d{4}-\d{2}-\d{2}\)/,
      function (m, head) { return head + manufacturerListingCount + ' listings as of ' + asOf + ')'; });
  }
  if (epcCount) {
    out = out.replace(/EPC and substation builders hub \d[\d,]* listings/,
      'EPC and substation builders hub ' + epcCount + ' listings');
    out = out.replace(/(\[EPC and substation builders\]\([^)]*\):[^\n]*?\()\d[\d,]* listings as of \d{4}-\d{2}-\d{2}\)/,
      function (m, head) { return head + epcCount + ' listings as of ' + asOf + ')'; });
  }
  if (supplierCount) {
    out = out.replace(/services hub \d[\d,]* listings/,
      'services hub ' + supplierCount + ' listings');
    /* The Sections entry for the same hub carries its own count; stamp it
     * from the same register so the two lines cannot disagree. */
    out = out.replace(/(\[Suppliers, distributors and services\]\([^)]*\):[^\n]*?\()\d[\d,]* listings as of \d{4}-\d{2}-\d{2}\)/,
      function (m, head) { return head + supplierCount + ' listings as of ' + asOf + ')'; });
  }
  out = out.replace(/\d[\d,]* transformer manufacturing companies across \d[\d,]* manufacturing countries \(census as of \d{4}-\d{2}-\d{2}\)/,
    fmt(stats.manufacturers) + ' transformer manufacturing companies across ' + stats.manufacturingCountries + ' manufacturing countries (census as of ' + asOf + ')');
  out = out.replace(/Upcoming transformer industry events \(\d[\d,]* as of/,
    'Upcoming transformer industry events (' + fmt(stats.upcomingEvents) + ' as of');
  if (updated) {
    out = out.replace(/Last updated: \d{4}-\d{2}-\d{2}\./, 'Last updated: ' + updated + '.');
    out = out.replace(/As of \d{4}-\d{2}-\d{2} the census covers/, 'As of ' + updated + ' the census covers');
  }
  return out;
}

/* Intel section for llms-full.txt: the newest 100 Intel item pages from
 * the generator register (data/intel-item-pages.json, rel -> source
 * date), labelled with each page's own title. An item whose title would
 * put a banned phrase into the file is left out, like every other
 * section here. */
function intelLines() {
  let pages = {};
  try { pages = (JSON.parse(read('data/intel-item-pages.json') || '{}') || {}).pages || {}; } catch (e) { pages = {}; }
  const rels = Object.keys(pages).filter(function (rel) {
    return /^intel\/\d{4}\/\d{2}\/[^/]+\/index\.html$/.test(rel) && /^\d{4}-\d{2}-\d{2}$/.test(String(pages[rel] || ''));
  }).sort(function (a, b) { return String(pages[b]).localeCompare(String(pages[a])); }).slice(0, 100);
  return rels.map(function (rel) {
    const p = page(rel);
    if (!p || !p.title) return '';
    const label = p.title.replace(/\s*\|\s*TransformerPath Intel\s*$/, '');
    const line = '- [' + label + '](' + abs(rel) + '): Daily Intel item, ' + pages[rel] + '.';
    return banned(line) ? '' : line;
  });
}

function main() {
  const countries = countryPages();
  const tenders = page('tenders.html');
  const tenderCountries = page('tenders/countries.html');
  const lead = page('lead-times/index.html');
  const capacity = page('factory-capacity/index.html');
  const events = page('events.html');
  const speakers = page('speakers/index.html');
  const learn = page('learn.html');
  const calc = page('calculator.html');
  const directory = page('directory.html');
  const manufacturers = page('manufacturers.html');

  const cite = [];
  cite.push(section('Tenders, lead times and manufacturers by country', []));
  const tenderLines = [
    tenders && safeBullet('Open transformer tenders', tenders.rel, tenders.html),
    tenderCountries && safeBullet('Tenders by country', tenderCountries.rel, tenderCountries.html)
  ].filter(Boolean);
  const leadLines = [
    lead && safeBullet('Grid lead times', lead.rel, lead.html),
    capacity && safeBullet('Factory capacity', capacity.rel, capacity.html)
  ].filter(Boolean);
  const countryLines = countries.map(function (p) {
    const label = p.title.replace(/\s+transformer manufacturers.*$/i, '').trim() || p.title;
    return safeBullet(label, p.rel, p.html);
  }).filter(Boolean);

  let llms = read('llms.txt');
  const at = llms.indexOf(MARK);
  if (at !== -1) llms = llms.slice(0, at);
  llms = stampHeader(llms);
  if (!llms.endsWith('\n')) llms += '\n';
  llms += '\n## Tenders, lead times and manufacturers by country\n\n';
  llms += tenderLines.concat(leadLines).concat(countryLines).join('\n') + '\n';
  fs.writeFileSync(path.join(ROOT, 'llms.txt'), llms);

  function fullBullet(p, label) {
    if (!p) return '';
    return bullet(label || p.title || p.rel, p.rel, p.html);
  }
  const full = [];
  full.push('# TransformerPath\n\n> An independent global information platform for the transformer industry.\n\nExpanded map of citeable pages. Each line uses the description already published on that page.\n');
  full.push(section('Directory', [
    fullBullet(directory, 'Directory'),
    fullBullet(manufacturers, 'Manufacturers')
  ].filter(Boolean)));
  full.push(section('Directory by country', directoryCountries().map(function (p) {
    return fullBullet(p, p.title);
  })));
  full.push(section('Directory by region', directoryRegions().map(function (p) {
    return fullBullet(p, p.title);
  })));
  full.push(section('Manufacturers by country', countries.map(function (p) {
    return fullBullet(p, p.title);
  })));
  full.push(section('Directory verticals', [
    fullBullet(page('suppliers.html'), 'Suppliers, distributors and services'),
    fullBullet(page('components.html'), 'Components and materials'),
    fullBullet(page('accessories.html'), 'Accessories'),
    fullBullet(page('parts/index.html'), 'Transformer parts suppliers'),
    fullBullet(page('laboratories.html'), 'Testing laboratories'),
    fullBullet(page('services.html'), 'Service and repair'),
    fullBullet(page('epc.html'), 'EPC and substation builders'),
    fullBullet(page('machinery.html'), 'Machinery'),
    fullBullet(page('logistics.html'), 'Logistics'),
    fullBullet(page('utilities.html'), 'Utilities and buyers'),
    fullBullet(page('directory/supplier-search/index.html'), 'Supplier search'),
    fullBullet(page('directory/documented-deliveries/index.html'), 'Documented deliveries')
  ].filter(Boolean)));
  full.push(section('Markets', [fullBullet(page('markets.html'), 'Markets')].concat(dirPages('markets').map(function (p) {
    return fullBullet(p, p.title);
  })).filter(Boolean)));
  full.push(section('World grids', [fullBullet(page('grids.html'), 'World grids')].concat(dirPages('grids').map(function (p) {
    return fullBullet(p, p.title);
  })).filter(Boolean)));
  full.push(section('Projects and awards', [
    fullBullet(page('projects.html'), 'Projects'),
    fullBullet(page('awards.html'), 'Awards')
  ].filter(Boolean)));
  full.push(section('Tenders', [fullBullet(tenders), fullBullet(tenderCountries), fullBullet(page('rfq.html'), 'RFQ board')].filter(Boolean)));
  full.push(section('Lead times and factory capacity', [fullBullet(lead), fullBullet(capacity)].filter(Boolean)));
  full.push(section('Events', [fullBullet(events), fullBullet(speakers, 'Event speakers')]
    .concat(dirPages('events/country').map(function (p) { return fullBullet(p, p.title); }))
    .concat(dirPages('events/type').map(function (p) { return fullBullet(p, p.title); }))
    .concat(dirPages('events/region').map(function (p) { return fullBullet(p, p.title); }))
    .concat(flagshipEvents(8).map(function (ev) {
      const p = page('events/' + ev.id + '/index.html');
      if (!p) return '';
      const where = [ev.city, ev.country].filter(Boolean).join(', ');
      return fullBullet(p, String(ev.name || ev.id) + ' \u2014 ' + eventDateLabel(ev) + (where ? ', ' + where : ''));
    }))
    .filter(Boolean)));
  full.push(section('Intel', intelLines()));
  full.push(section('Guides', guides().map(function (p) { return fullBullet(p, p.title); })));
  full.push(section('Knowledge: transformer questions answered', [fullBullet(page('knowledge.html'), 'Knowledge library')].concat(knowledgeArticles().map(function (p) {
    return fullBullet(p, p.title);
  })).filter(Boolean)));
  full.push(section('Learn', [
    fullBullet(learn),
    fullBullet(page('book/index.html'), 'Design Curriculum book'),
    fullBullet(page('students.html'), 'Students'),
    fullBullet(page('learn/videos/why-protection-relays-operate-unnecessarily/index.html'))
  ].filter(Boolean)));
  full.push(section('Calculators', [fullBullet(calc, 'Design calculator')].filter(Boolean)));
  full.push(section('Tools', dirPages('tools').map(function (p) { return fullBullet(p, p.title); })));
  full.push(section('Energy Access & Education Programme', [
    fullBullet(page('charities.html'), 'Charities and NGOs directory'),
    fullBullet(page('energy-access.html'), 'Energy Access & Education Programme')
  ].concat(dirPages('charities').map(function (p) {
    return fullBullet(p, p.title);
  })).filter(Boolean)));
  const text = full.filter(function (block) { return block && String(block).trim(); }).join('\n').replace(/\n{3,}/g, '\n\n');
  fs.writeFileSync(path.join(ROOT, 'llms-full.txt'), text.endsWith('\n') ? text : text + '\n');
  console.log('llms.txt citeable links ' + (tenderLines.length + leadLines.length + countryLines.length) + ', llms-full.txt ' + (text.match(/^- \[/gm) || []).length + ' pages');
}

if (require.main === module) main();
module.exports = main;
module.exports.stampHeader = stampHeader;
module.exports.speakerProfileCount = speakerProfileCount;
module.exports.listingCount = listingCount;
