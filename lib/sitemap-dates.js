#!/usr/bin/env node
/* Per-page sitemap dates.
 *
 * lastmod is the git commit date of the source record or template that drives
 * the page, or an item updated/checked date when that date actually varies
 * across the collection. A single stamp shared by every row is a file-level
 * build mark and is ignored. The build clock is never used.
 *
 * Full history is required to blame a line. A shallow clone (Netlify's
 * default) loads data/sitemap-content-dates.json, which this module rewrites
 * whenever history is available.
 */
'use strict';
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const { slugForCountry } = require('./tender-countries');
const { groupOfficial } = require('./tender-products');
const leadTimes = require('./lead-time-rows');
const gridLead = require('./grid-lead-times');
const stepLocale = require('./step-locale');

const ROOT = path.join(__dirname, '..');
const CACHE = path.join(ROOT, 'data', 'sitemap-content-dates.json');
const ISO = /^\d{4}-\d{2}-\d{2}$/;

function slugify(s) {
  return String(s || '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim()
    .replace(/&/g, 'and').replace(/['’´]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/-+/g, '-').replace(/^-|-$/g, '');
}
function norm(s) {
  return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim().replace(/\s+/g, ' ');
}
function readJson(rel) {
  try { return JSON.parse(fs.readFileSync(path.join(ROOT, rel), 'utf8')); } catch (e) { return null; }
}
function git(args, timeout) {
  return execFileSync('git', args, {
    cwd: ROOT,
    encoding: 'utf8',
    maxBuffer: 80 * 1024 * 1024,
    timeout: timeout || 120000
  });
}
function maxDate(a, b) {
  if (!a || !ISO.test(a)) return (b && ISO.test(b)) ? b : null;
  if (!b || !ISO.test(b)) return a;
  return a > b ? a : b;
}
function put(map, key, date) {
  if (!key || !date || !ISO.test(date)) return;
  map[key] = maxDate(map[key], date);
}

function fullHistory() {
  try {
    if (git(['rev-parse', '--is-shallow-repository'], 15000).trim() === 'true') return false;
    const n = parseInt(git(['rev-list', '--count', 'HEAD'], 15000).trim(), 10);
    return n > 1;
  } catch (e) {
    return false;
  }
}

function tryUnshallow() {
  try {
    if (git(['rev-parse', '--is-shallow-repository'], 15000).trim() !== 'true') return;
    git(['fetch', '--unshallow'], 90000);
  } catch (e) {
    console.warn('sitemap dates: full history unavailable (' + (e.message || e).split('\n')[0] + ')');
  }
}

function blame(rel) {
  // Blame the committed blob. Builders rewrite JSON in the worktree before
  // this runs; blaming that dirty file would stamp lastmod with the build day.
  const out = git(['blame', 'HEAD', '-w', '--date=short', '--', rel]);
  const rows = [];
  out.split('\n').forEach(function (line) {
    const m = line.match(/(\d{4}-\d{2}-\d{2})\s+\d+\)\s?(.*)$/);
    if (m) rows.push({ date: m[1], text: m[2] });
  });
  return rows;
}

function fileCommitDates() {
  const map = {};
  let date = null;
  git(['log', '--format=COMMIT:%cI', '--name-only']).split('\n').forEach(function (line) {
    if (line.indexOf('COMMIT:') === 0) {
      date = line.slice('COMMIT:'.length, 'COMMIT:'.length + 10);
      return;
    }
    if (!line || !date || map[line]) return;
    if (ISO.test(date)) map[line] = date;
  });
  return map;
}

/* A date field is per-item only when the collection does not share one value. */
function varyingBy(items, keyFn, dateFn) {
  const buckets = {};
  const values = {};
  (items || []).forEach(function (item) {
    const key = keyFn(item);
    const date = dateFn(item);
    if (!key || !date || !ISO.test(String(date).slice(0, 10))) return;
    const day = String(date).slice(0, 10);
    buckets[key] = maxDate(buckets[key], day);
    values[day] = 1;
  });
  if (Object.keys(values).length < 2) return {};
  return buckets;
}

function spanDates(rows, markerRe) {
  const spans = [];
  let cur = null;
  rows.forEach(function (row) {
    const m = row.text.match(markerRe);
    if (m) {
      if (cur) spans.push(cur);
      cur = { key: m[1], date: row.date };
      return;
    }
    if (cur) cur.date = maxDate(cur.date, row.date);
  });
  if (cur) spans.push(cur);
  const map = {};
  spans.forEach(function (s) { map[s.key] = maxDate(map[s.key], s.date); });
  return map;
}

function objectDates(rows, nameRe) {
  const map = {};
  let name = null;
  let date = null;
  function flush() {
    if (name) map[norm(name)] = maxDate(map[norm(name)], date);
    name = null;
    date = null;
  }
  rows.forEach(function (row) {
    const m = row.text.match(nameRe);
    if (m) {
      flush();
      name = m[1];
      date = row.date;
      return;
    }
    if (name) {
      date = maxDate(date, row.date);
      if (/^\s*\},?\s*$/.test(row.text)) flush();
    }
  });
  flush();
  return map;
}

function makerDates(rows) {
  const map = {};
  for (let i = 0; i < rows.length; i++) {
    if (!/\[\s*$/.test(rows[i].text)) continue;
    const nameLine = rows[i + 1];
    if (!nameLine) continue;
    const m = nameLine.text.match(/^\s*"([^"]+)"\s*,?\s*$/);
    if (!m) continue;
    let date = nameLine.date;
    for (let j = i + 1; j < rows.length && j < i + 8; j++) {
      date = maxDate(date, rows[j].date);
      if (/\]\s*,?\s*$/.test(rows[j].text)) break;
    }
    const key = norm(m[1]);
    map[key] = maxDate(map[key], date);
  }
  return map;
}

function loadCache() {
  const doc = readJson('data/sitemap-content-dates.json');
  return (doc && doc.pages) || {};
}

function compute() {
  const pages = {};
  const files = fileCommitDates();
  const makers = makerDates(blame('data/manufacturers.json'));
  const tiers = objectDates(blame('data/manufacturer-tiers.json'), /"name"\s*:\s*"([^"]+)"/);
  const prov = objectDates(blame('data/manufacturer-provenance.json'), /"name"\s*:\s*"([^"]+)"/);
  const devs = objectDates(blame('data/company-developments.json'), /"name"\s*:\s*"([^"]+)"/);
  const slugs = readJson('data/company-slugs.json') || [];
  const byCountry = {};
  slugs.forEach(function (c) {
    const key = norm(c.name);
    const date = maxDate(maxDate(makers[key], tiers[key]), maxDate(prov[key], devs[key]));
    put(pages, 'manufacturers/' + c.slug + '/index.html', date);
    const countrySlug = slugify(c.country);
    if (countrySlug) byCountry[countrySlug] = maxDate(byCountry[countrySlug], date);
  });
  Object.keys(byCountry).forEach(function (slug) {
    put(pages, 'manufacturers/' + slug + '.html', byCountry[slug]);
  });

  const projects = readJson('data/projects.json');
  const projectChecked = varyingBy(projects && projects.projects, function (p) { return slugify(p.project); }, function (p) { return p.last_verified; });
  const projectBlame = spanDates(blame('data/projects.json'), /"project"\s*:\s*"([^"]+)"/);
  Object.keys(projectBlame).forEach(function (title) {
    const slug = slugify(title);
    put(pages, 'projects/' + slug + '/index.html', maxDate(projectBlame[title], projectChecked[slug]));
  });

  const tenders = readJson('data/tenders.json');
  const tenderPages = tenderPageDates(tenders && tenders.tenders, spanDates(blame('data/tenders.json'), /"title"\s*:\s*"([^"]+)"/));
  Object.assign(pages, tenderPages);
  Object.assign(pages, countryTenderPageDates(tenders && tenders.tenders, tenderPages));
  Object.assign(pages, productTenderPageDates(tenders && tenders.tenders));
  const leadDay = leadTimes.pageDay(leadTimes.selectRows().rows);
  if (leadDay) put(pages, 'factory-capacity/index.html', leadDay);
  const gridDay = gridLead.pageDay();
  if (gridDay) put(pages, 'lead-times/index.html', gridDay);
  applyBottleneckDates(pages);

  const accessories = readJson('data/accessories.json');
  const accessorySlug = require('./accessory-slug').accessoryPublicSlug;
  const accByName = {};
  (accessories && accessories.suppliers || []).forEach(function (s) {
    if (s && s.name) accByName[s.name] = s;
  });
  const accChecked = varyingBy(accessories && accessories.suppliers, function (s) { return accessorySlug(s); }, function (s) {
    return s.updated || s.last_verified || s.checked || s.sourced_at;
  });
  const accRows = blame('data/accessories.json');
  const accBlame = objectDates(accRows, /"name"\s*:\s*"([^"]+)"/);
  Object.keys(accBlame).forEach(function (name) {
    const supplier = accByName[name];
    const slug = supplier ? accessorySlug(supplier) : slugify(name);
    if (!slug) return;
    put(pages, 'accessories/' + slug + '/index.html', maxDate(accBlame[name], accChecked[slug]));
  });
  (accessories && accessories.suppliers || []).forEach(function (s) {
    const slug = accessorySlug(s);
    const key = 'accessories/' + slug + '/index.html';
    if (!slug || pages[key]) return;
    let date = null;
    const needle = '"' + s.name + '"';
    accRows.forEach(function (row) {
      if (row.text.indexOf(needle) >= 0) date = maxDate(date, row.date);
    });
    put(pages, key, date);
  });

  const grids = readJson('data/grids.json') || [];
  const gridBlame = spanDates(blame('data/grids.json'), /"country"\s*:\s*"([^"]+)"/);
  const operatorUpdated = (readJson('data/grid-operator-dates.json') || {}).operators || {};
  grids.forEach(function (g) {
    put(pages, 'grids/' + slugify(g.country) + '/index.html', gridBlame[g.country]);
    (g.grids || []).forEach(function (op) {
      if (!op || !op[0]) return;
      put(pages, 'utilities/' + slugify(op[0]) + '/index.html', operatorUpdated[op[0]]);
    });
  });

  const knowledge = spanDates(blame('build-knowledge.js'), /slug:\s*'([^']+)'/);
  Object.keys(knowledge).forEach(function (slug) {
    put(pages, 'knowledge/' + slug + '.html', knowledge[slug]);
  });

  const events = spanDates(blame('build-events.js'), /slug:\s*'([^']+)'/);
  Object.keys(events).forEach(function (slug) {
    put(pages, 'events/' + slug + '/index.html', events[slug]);
  });
  const exhibitions = readJson('data/exhibitions.json');
  const exChecked = varyingBy(exhibitions && exhibitions.entries, function (e) { return slugify(e.event_name); }, function (e) { return e.verification_date; });
  const exBlame = spanDates(blame('data/exhibitions.json'), /"event_name"\s*:\s*"([^"]+)"/);
  Object.keys(exBlame).forEach(function (name) {
    const slug = slugify(name);
    put(pages, 'events/' + slug + '/index.html', maxDate(exBlame[name], exChecked[slug]));
  });

  const markets = spanDates(blame('build-markets.js'), /slug:\s*'([^']+)'/);
  Object.keys(markets).forEach(function (slug) {
    put(pages, 'markets/' + slug + '/index.html', markets[slug]);
  });

  // India also changes when the independently sourced hub dataset is updated.
  put(pages, 'markets/india/index.html', files['data/india-market-hub.json']);
  for (const slug of ['gcc','europe']) put(pages, 'markets/' + slug + '/index.html', files['data/' + slug + '-regional-market-hub.json']);

  const utilities = spanDates(blame('build-utilities.js'), /slug:\s*'([^']+)'/);
  Object.keys(utilities).forEach(function (slug) {
    put(pages, 'utilities/' + slug + '/index.html', utilities[slug]);
  });

  const apps = spanDates(blame('build-applications.js'), /slug:\s*'([^']+)'/);
  Object.keys(apps).forEach(function (slug) {
    put(pages, 'applications/' + slug + '.html', apps[slug]);
  });

  const cases = readJson('data/case-studies.json');
  const caseItems = Array.isArray(cases) ? cases : (cases && (cases.studies || cases.items || cases.cases)) || [];
  const caseBlame = spanDates(blame('data/case-studies.json'), /"slug"\s*:\s*"([^"]+)"/);
  Object.keys(caseBlame).forEach(function (slug) {
    put(pages, 'case-studies/' + slug + '/index.html', caseBlame[slug]);
  });
  caseItems.forEach(function (c) {
    if (!c || !c.slug) return;
    const day = c.updated || c.last_verified || c.date;
    if (day && ISO.test(String(day).slice(0, 10))) put(pages, 'case-studies/' + c.slug + '/index.html', String(day).slice(0, 10));
  });

  const topics = readJson('data/topic-hubs.json');
  /* data/topic-hubs.json stores its hubs under "pilot_topics", not
   * "topics" — reading .topics silently produced an empty list, so topic
   * pages fell back to the generated HTML file's commit (push) date
   * instead of the hub dataset's change date. Fixed 2026-12-25 (WS-B). */
  const topicItems = Array.isArray(topics) ? topics : (topics && (topics.pilot_topics || topics.topics)) || [];
  topicItems.forEach(function (t) {
    const key = t && (t.key || t.slug);
    if (!key) return;
    put(pages, 'topics/' + key + '/index.html', files['data/topic-hubs.json'] || files['build-topic-hubs.js']);
  });

  /* Components category pages are driven by the META table in build-seo.js. */
  const comp = spanDates(blame('build-seo.js'), /slug:\s*'([^']+)'/);
  Object.keys(comp).forEach(function (slug) {
    if (fs.existsSync(path.join(ROOT, 'components', slug, 'index.html'))) return;
    put(pages, 'components/' + slug + '.html', comp[slug]);
  });

  const specDoc = readJson('data/manufacturer-specs.json');
  const specDay = specDoc && ISO.test(String(specDoc.checked || '')) ? specDoc.checked : '';
  if (specDay) {
    put(pages, 'manufacturers/sourced/index.html', specDay);
    put(pages, 'manufacturers/sourced/power-transformers/index.html', specDay);
    put(pages, 'manufacturers/sourced/400-kv/index.html', specDay);
    put(pages, 'manufacturers/sourced/distribution-transformers/index.html', specDay);
    put(pages, 'manufacturers/sourced/dry-type-transformers/index.html', specDay);
  }

  /* Hub-expansion pages (build-hub-expansion.js) carry a per-page content
   * date in their manifest: newest last_verified among the page's records,
   * or the tender register's "updated" for buyer hubs. Added 2026-12-25. */
  const hubManifest = readJson('data/hub-expansion-manifest.json');
  (hubManifest && hubManifest.pages || []).forEach(function (p) {
    if (p && p.rel && p.content_date) put(pages, p.rel, p.content_date);
  });

  const geo = require('./directory-geo');
  const geoDays = geo.contentDates(makers, files['data/manufacturers.json'] || files['manufacturers.html']);
  Object.keys(geoDays).forEach(function (rel) { put(pages, rel, geoDays[rel]); });

  try {
    const sourcedSpec = require('./sourced-spec-fields');
    const sourcedDoc = sourcedSpec.load();
    const sourcedDay = sourcedDoc && ISO.test(String(sourcedDoc.checked_at || '')) ? sourcedDoc.checked_at : '';
    if (sourcedDay) {
      put(pages, 'manufacturers/specs/index.html', sourcedDay);
      sourcedSpec.landings(sourcedDoc).forEach(function (page) {
        put(pages, page.path, page.checked_at || sourcedDay);
      });
    }
  } catch (e) {}
  return { pages: pages, files: files };
}

function isoDay(v) {
  if (!v) return null;
  const day = String(v).slice(0, 10);
  return ISO.test(day) ? day : null;
}

/* Publication day from the linked notice, else a published status event,
 * else the record's capture day. last_verified is stamped on every tender
 * during the build, so it is not a content date. */
function tenderSourceDay(t) {
  if (!t) return null;
  const published = isoDay(t.publication_date);
  if (published) return published;
  let fromEvent = null;
  (t.status_events || []).forEach(function (e) {
    if (e && e.type === 'published') fromEvent = maxDate(fromEvent, isoDay(e.date));
  });
  if (fromEvent) return fromEvent;
  return isoDay(t.captured_at || t.capture_date);
}

/* Page directories use the full title slug (build-tenders.js). A 32-character
 * cut is only the tender_id, so it must not be the sitemap key. A tender the
 * build just added is absent from HEAD blame; its notice publication date, or
 * its capture date, is the content date. */
function tenderPageDates(tenderList, blameByTitle) {
  const pages = {};
  const list = tenderList || [];
  const blame = blameByTitle || {};
  const blamed = {};
  Object.keys(blame).forEach(function (title) {
    blamed[slugify(title)] = blame[title];
  });
  list.forEach(function (t) {
    if (!t || !t.title) return;
    const slug = slugify(t.title);
    if (!slug) return;
    put(pages, 'tenders/' + slug + '/index.html', tenderSourceDay(t) || blamed[slug] || null);
  });
  return pages;
}

/* Shallow clones never reach git blame. Fill only pages that are still undated. */
function fillTenderSourceDates(pages, tenders) {
  let filled = 0;
  (tenders || []).forEach(function (t) {
    if (!t || !t.title) return;
    const slug = slugify(t.title);
    const rel = slug ? 'tenders/' + slug + '/index.html' : '';
    const day = tenderSourceDay(t);
    if (!rel || !day || pages[rel]) return;
    pages[rel] = day;
    filled++;
  });
  if (filled) console.log('sitemap dates: ' + filled + ' tender pages dated from the source publication or capture date');
  return filled;
}

function applyTenderSourceDates(pages) {
  const tenders = readJson('data/tenders.json');
  return fillTenderSourceDates(pages, tenders && tenders.tenders);
}

/* Country pages take the newest dated tender in that country. The index
 * takes the newest of those. A country with no dated tender is left undated. */
function countryTenderPageDates(tenderList, tenderPages) {
  const bySlug = {};
  (tenderList || []).forEach(function (tender) {
    if (!tender || !tender.title) return;
    const slug = slugForCountry(tender.country);
    if (!slug) return;
    const rel = 'tenders/' + slugify(tender.title) + '/index.html';
    const day = tenderPages && tenderPages[rel];
    if (!day) return;
    bySlug[slug] = maxDate(bySlug[slug], day);
  });
  const out = {};
  let indexDay = null;
  Object.keys(bySlug).forEach(function (slug) {
    if (!bySlug[slug]) return;
    out['tenders/country/' + slug + '/index.html'] = bySlug[slug];
    indexDay = maxDate(indexDay, bySlug[slug]);
  });
  if (indexDay) out['tenders/countries.html'] = indexDay;
  return out;
}

function productTenderPageDates(tenderList) {
  const groups = groupOfficial(tenderList || []);
  const out = {};
  let indexDay = null;
  Object.keys(groups).forEach(function (slug) {
    let day = null;
    groups[slug].tenders.forEach(function (tender) {
      day = maxDate(day, tenderSourceDay(tender));
    });
    if (!day) return;
    out['tenders/product/' + slug + '/index.html'] = day;
    indexDay = maxDate(indexDay, day);
  });
  if (indexDay) out['tenders/products.html'] = indexDay;
  return out;
}

function applyProductSourceDates(pages) {
  const tenders = readJson('data/tenders.json');
  const extra = productTenderPageDates((tenders && tenders.tenders) || []);
  Object.keys(extra).forEach(function (rel) {
    if (!pages[rel] && extra[rel]) pages[rel] = extra[rel];
  });
  return extra;
}

function applyCountrySourceDates(pages) {
  const tenders = readJson('data/tenders.json');
  const list = (tenders && tenders.tenders) || [];
  const known = {};
  list.forEach(function (tender) {
    if (!tender || !tender.title) return;
    const day = tenderSourceDay(tender);
    const rel = 'tenders/' + slugify(tender.title) + '/index.html';
    if (day) known[rel] = maxDate(known[rel], day);
    else if (pages[rel]) known[rel] = pages[rel];
  });
  const extra = countryTenderPageDates(list, known);
  Object.keys(extra).forEach(function (rel) {
    if (!pages[rel] && extra[rel]) pages[rel] = extra[rel];
  });
  return extra;
}

function applyLeadTimeDate(pages) {
  const day = leadTimes.pageDay(leadTimes.selectRows().rows);
  if (day) pages['factory-capacity/index.html'] = day;
  const gridDay = gridLead.pageDay();
  if (gridDay) pages['lead-times/index.html'] = gridDay;
  return day;
}

const BOTTLENECK_DAY = '2026-10-18';
const BOTTLENECK_PAGES = [
  'bottlenecks/index.html',
  'bottlenecks/grain-oriented-electrical-steel/index.html',
  'bottlenecks/copper-conductors/index.html',
  'bottlenecks/bushings/index.html',
  'bottlenecks/insulation-pressboard-paper/index.html',
  'bottlenecks/test-bay-capacity/index.html'
];

function applyBottleneckDates(pages) {
  BOTTLENECK_PAGES.forEach(function (rel) {
    pages[rel] = BOTTLENECK_DAY;
  });
  return BOTTLENECK_DAY;
}

/* A generated event page is not in the content-date cache until a full-history
 * sitemap run commits it. Shallow builds (Netlify) still have the record.
 * source_checked_at is that record's check day. It fills only a page that has
 * no date yet, and it does not replace a date already chosen. */
function fillEventSourceDates(pages, events) {
  let filled = 0;
  const series = {};
  (events || []).forEach(function (ev) {
    if (!ev) return;
    const day = isoDay(ev.source_checked_at);
    if (!day) return;
    if (ev.id) {
      const rel = 'events/' + ev.id + '/index.html';
      if (!pages[rel]) {
        pages[rel] = day;
        filled++;
      }
    }
    const slug = ev.series_slug || ev.id;
    if (slug) series[slug] = maxDate(series[slug], day);
  });
  Object.keys(series).forEach(function (slug) {
    const rel = 'events/' + slug + '/index.html';
    if (pages[rel] || !series[slug]) return;
    pages[rel] = series[slug];
    filled++;
  });
  if (filled) console.log('sitemap dates: ' + filled + ' event pages dated from source_checked_at');
  return filled;
}

/* Speaker profile pages are generated from the same event records.
 * speakers_checked_at is the day that event's organiser-published speaker
 * list was checked, so it dates each named speaker's profile; the index
 * takes the latest check day. Fills only pages with no date yet. */
function fillSpeakerSourceDates(pages, events) {
  let filled = 0;
  let latest = null;
  (events || []).forEach(function (ev) {
    if (!ev || !Array.isArray(ev.speakers) || !ev.speakers.length) return;
    const day = isoDay(ev.speakers_checked_at) || isoDay(ev.source_checked_at);
    if (!day) return;
    latest = maxDate(latest, day);
    ev.speakers.forEach(function (s) {
      if (!s || !s.name) return;
      const slug = String(s.name).normalize('NFD').replace(/[\u0300-\u036f]/g, '')
        .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
      if (!slug) return;
      const rel = 'speakers/' + slug + '/index.html';
      if (!pages[rel]) {
        pages[rel] = day;
        filled++;
      }
    });
  });
  if (latest && !pages['speakers/index.html']) {
    pages['speakers/index.html'] = latest;
    filled++;
  }
  if (filled) console.log('sitemap dates: ' + filled + ' speaker pages dated from speakers_checked_at');
  return filled;
}

function applyEventSourceDates(pages) {
  const events = readJson('data/events.json');
  const list = Array.isArray(events) ? events : ((events && events.events) || []);
  if (list.some(function (ev) { return ev && ev.id === stepLocale.ID; })) {
    put(pages, stepLocale.ES_FILE, stepLocale.CHECKED);
  }
  return fillEventSourceDates(pages, list) + fillSpeakerSourceDates(pages, list);
}

/* Approved free listings are indexable after this batch. A shallow build has
 * no blame date for a page that was previously noindex, so the check day on
 * directory-publish.json fills only a page that has no date yet. */
function applyDirectoryPublishDates(pages) {
  const doc = readJson('data/directory-publish.json') || {};
  const day = isoDay(doc.checked);
  if (!day) return 0;
  const batch = readJson('data/directory-batch-manifest.json');
  const batchPages = (batch && batch.pages) || {};
  let filled = 0;
  function putMissing(prefix, slug) {
    if (!slug) return;
    const rel = prefix + slug + '/index.html';
    if (pages[rel]) return;
    pages[rel] = isoDay(batchPages[rel]) || day;
    filled++;
  }
  (doc.accessories || []).forEach(function (slug) { putMissing('accessories/', slug); });
  (doc.manufacturers || []).forEach(function (slug) { putMissing('manufacturers/', slug); });
  Object.keys(batchPages).forEach(function (rel) {
    const listed = isoDay(batchPages[rel]);
    const current = isoDay(pages[rel]);
    if (!listed || (current && current >= listed)) return;
    pages[rel] = listed;
    filled++;
  });
  if (filled) console.log('sitemap dates: ' + filled + ' approved listings dated ' + day);
  return filled;
}

function sourcedProfileDates() {
  const batch = readJson('data/directory-batch-manifest.json') || {};
  const dates = {};
  (batch.direct_profile_links || []).forEach(function (rel) {
    const day = isoDay((batch.pages || {})[rel]);
    if (day) dates[rel] = day;
  });
  return dates;
}

function dateFor(rel, computed, cache) {
  const localeDay = require('./company-profile-locales').localizedContentDate(rel);
  if (localeDay) return localeDay;
  // These profiles carry an explicit content date. A repo publish/merge
  // timestamp can cross midnight without changing the researched listing.
  const explicit = ((computed && computed.sourcedProfiles) || {})[rel];
  if (explicit) return explicit;
  const pages = (computed && computed.pages) || {};
  const files = (computed && computed.files) || {};
  let day = maxDate(pages[rel], files[rel]);
  if (cache && cache !== pages) day = maxDate(day, cache[rel]);
  return day;
}

/* Data timestamps that move when the published page moves.
 * A shared build clock is not used. An older cache value cannot freeze
 * a newer source date. */
function applyContentSignals(pages) {
  for (const slug of ['gcc','europe']) {
    const seed = readJson('data/' + slug + '-regional-market-hub.json');
    put(pages, 'markets/' + slug + '/index.html', isoDay(seed && seed.reviewed));
  }
  const buyerGuides = require('./buyer-regional-hubs');
  for (const slug of Object.keys(buyerGuides.guides)) put(pages, 'markets/' + slug + '/index.html', buyerGuides.reviewed);
  const status = readJson('data/intel-status.json') || {};
  const feed = readJson('data/intel-feed-ui.json') || {};
  const intelDay = maxDate(isoDay(status.latest_source_iso), isoDay(feed.honesty && feed.honesty.latest_source_iso));
  if (intelDay) {
    put(pages, 'index.html', intelDay);
    put(pages, 'intel.html', intelDay);
  }
  const intelItems = readJson('data/intel-item-pages.json') || {};
  Object.keys(intelItems.pages || {}).forEach(function (rel) {
    put(pages, rel, isoDay(intelItems.pages[rel]));
  });
  const partHubs = readJson('data/part-hubs.json') || {};
  put(pages, 'parts/index.html', isoDay(partHubs.updated));
  (partHubs.parts || []).forEach(function (p) {
    put(pages, 'parts/' + p.slug + '/index.html', isoDay(p.updated));
  });
  const guideDates = readJson('data/guide-dates.json') || {};
  Object.keys(guideDates.guides || {}).forEach(function (slug) {
    put(pages, 'guides/' + slug + '/index.html', isoDay(guideDates.guides[slug].updated));
  });
  const events = readJson('data/events.json');
  const eventList = Array.isArray(events) ? events : ((events && events.events) || []);
  let eventDay = null;
  const eventValues = {};
  eventList.forEach(function (ev) {
    const day = isoDay(ev && ev.source_checked_at);
    if (!day) return;
    eventValues[day] = 1;
    eventDay = maxDate(eventDay, day);
  });
  if (eventDay && Object.keys(eventValues).length >= 2) put(pages, 'events.html', eventDay);
  const tenders = readJson('data/tenders.json');
  let tenderDay = null;
  ((tenders && tenders.tenders) || []).forEach(function (tender) {
    tenderDay = maxDate(tenderDay, tenderSourceDay(tender));
  });
  if (tenderDay) put(pages, 'tenders.html', tenderDay);
  // Use the editorial dates displayed on these pages even in a shallow deploy.
  const gcc = readJson('data/gcc-regional-market-hub.json') || {};
  put(pages, 'markets/gcc/index.html', isoDay(gcc.reviewed));
  const europe = readJson('data/europe-regional-market-hub.json') || {};
  const pilots = europe.voltageRegulationPilots || {};
  put(pages, 'markets/europe/index.html', maxDate(isoDay(europe.reviewed), isoDay(pilots.reviewed)));
  return pages;
}

/* Type-country hubs (manufacturers/<type>/<country>/) are generated by
 * build-seo.js when a country crosses the three-maker gate, so a new hub has
 * no committed file and no cache entry — in a shallow Netlify clone nothing
 * can blame it, and build-sitemap.js then fails the whole deploy. The hub is
 * a filtered view of the country directory, so its content date is that
 * country page's date (falling back to the type hub's). Fills only undated
 * hubs; never replaces a chosen date. */
const TYPE_HUB_SLUGS = ['power-transformers', 'distribution-transformers', 'dry-type-transformers'];
function applyTypeCountryHubDates(pages) {
  let filled = 0;
  TYPE_HUB_SLUGS.forEach(function (type) {
    let names = [];
    try { names = fs.readdirSync(path.join(ROOT, 'manufacturers', type)); } catch (e) { return; }
    names.forEach(function (country) {
      const rel = 'manufacturers/' + type + '/' + country + '/index.html';
      if (pages[rel]) return;
      if (!fs.existsSync(path.join(ROOT, rel))) return;
      const day = isoDay(pages['manufacturers/' + country + '.html']) ||
        isoDay(pages['manufacturers/' + type + '/index.html']);
      if (!day) return;
      pages[rel] = day;
      filled++;
    });
  });
  if (filled) console.log('sitemap dates: ' + filled + ' type-country hubs dated from their country page');
  return filled;
}

function load() {
  tryUnshallow();
  const cache = loadCache();
  const sourcedProfiles = sourcedProfileDates();
  if (!fullHistory()) {
    console.log('sitemap dates: using committed content dates (' + Object.keys(cache).length + ' pages)');
    applyTenderSourceDates(cache);
    applyCountrySourceDates(cache);
    applyProductSourceDates(cache);
    applyLeadTimeDate(cache);
    applyBottleneckDates(cache);
    require('./directory-geo').applyCachedDates(cache);
    applyEventSourceDates(cache);
    applyContentSignals(cache);
    applyDirectoryPublishDates(cache);
    applyTypeCountryHubDates(cache);
    return { pages: cache, files: {}, sourcedProfiles: sourcedProfiles, fromCache: true };
  }
  const computed = compute();
  const merged = Object.assign({}, cache, computed.pages);
  applyContentSignals(merged);
  applyTypeCountryHubDates(merged);
  let sha = '';
  try { sha = git(['rev-parse', 'HEAD'], 15000).trim(); } catch (e) { sha = ''; }
  const doc = {
    source_commit: sha,
    note: 'Per-page content dates from git blame of the driving source, or an item updated/checked date when that date varies by item. Not the build clock.',
    pages: merged
  };
  fs.writeFileSync(CACHE, JSON.stringify(doc, null, 2) + '\n');
  applyEventSourceDates(merged);
  applyDirectoryPublishDates(merged);
  return { pages: merged, files: computed.files, sourcedProfiles: sourcedProfiles, fromCache: false };
}

module.exports = {
  load: load,
  dateFor: dateFor,
  tenderPageDates: tenderPageDates,
  tenderSourceDay: tenderSourceDay,
  fillTenderSourceDates: fillTenderSourceDates,
  fillEventSourceDates: fillEventSourceDates,
  applyEventSourceDates: applyEventSourceDates,
  applyContentSignals: applyContentSignals,
  countryTenderPageDates: countryTenderPageDates,
  productTenderPageDates: productTenderPageDates,
  applyProductSourceDates: applyProductSourceDates,
  applyCountrySourceDates: applyCountrySourceDates,
  applyLeadTimeDate: applyLeadTimeDate,
  applyBottleneckDates: applyBottleneckDates,
  applyTypeCountryHubDates: applyTypeCountryHubDates,
  ISO: ISO
};
