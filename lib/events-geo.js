'use strict';
/* GEO citable hubs for events (2026-12-26): country, type and region
 * pages in the lib/directory-geo.js pattern.
 *
 * Baseline finding (2026-12-26 probe, 10 questions, same web-search
 * grounding method as the 25 Dec GEO baseline): TransformerPath is cited
 * #1 for the generic "transformer events 2027" and #4 for "transformer
 * testing conference 2027" — both through the all-events hub — and is
 * ABSENT from all eight country-, city- and event-specific questions
 * (Germany, Dubai, India, USA, CWIEME dates, CIGRE dates, Middle East
 * Energy dates, ELECRAMA dates). There was no citable page to cite:
 * no per-country, per-type or per-region event hub exists.
 *
 * A hub exists only when at least MIN_EVENTS upcoming editions are
 * recorded for the group. Every fact on the page comes from the edition
 * records in data/events.json: counts are record counts, dates are the
 * organiser's published dates as recorded, projected editions are
 * labelled projected, and nothing is estimated or invented. The as-of
 * date is bound to data/site-stats.json via lib/geo-cite.js, exactly
 * like the directory hubs, so it cannot go stale silently.
 */
const fs = require('fs');
const path = require('path');
const geoCite = require('./geo-cite');
const seoSchema = require('./seo-schema');
const eventSeo = require('./event-seo');
const eventJsonld = require('./event-jsonld');
const eventAeo = require('./event-aeo');
const { loadEvents } = require('./events-reader');
const { dubaiToday } = require('./event-display');
const { cutWord } = require('./seo-fit');

const ROOT = path.join(__dirname, '..');
const ORIGIN = 'https://transformerpath.com';
const MIN_EVENTS = 5;
const BRAND = ' | TransformerPath';

function esc(s) { return geoCite.esc(s); }
function collapse(s) { return String(s || '').replace(/\s+/g, ' ').trim(); }
function iso(d) { return /^\d{4}-\d{2}-\d{2}$/.test(String(d || '')); }
function slugify(s) {
  return String(s || '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim()
    .replace(/&/g, 'and').replace(/['’´]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/-+/g, '-').replace(/^-|-$/g, '');
}

/* Upcoming = the edition has a recorded end date on/after today. This is
 * the same basis as the events hub count (149 on 2026-12-26). */
function isUpcoming(ev, today) {
  const end = ev.end || ev.e;
  return iso(end) && end >= today && iso(ev.start || ev.s);
}
function confirmed(ev) {
  return String(ev.date_status || '').toUpperCase() === 'CONFIRMED';
}
function statusLabel(ev) {
  if (confirmed(ev)) return 'Confirmed';
  if (String(ev.date_status || '').toUpperCase() === 'PROJECTED') return 'Projected — not confirmed';
  return 'To confirm';
}
function byStart(a, b) {
  return String(a.start || a.s).localeCompare(String(b.start || b.s));
}

/* Group the upcoming editions by a record field, keeping groups that
 * meet the publish threshold. Groups are ordered by size, then name. */
function groups(events, today, field) {
  const map = {};
  events.forEach(function (ev) {
    if (!isUpcoming(ev, today)) return;
    const key = collapse(ev[field]);
    if (!key) return;
    (map[key] = map[key] || []).push(ev);
  });
  return Object.keys(map)
    .map(function (name) { return { name: name, slug: slugify(name), list: map[name].slice().sort(byStart) }; })
    .filter(function (g) { return g.list.length >= MIN_EVENTS && g.slug; })
    .sort(function (a, b) { return b.list.length - a.list.length || a.name.localeCompare(b.name); });
}

/* Confirmed upcoming editions of the group as full Event nodes — the
 * same eligibility rule lib/event-jsonld.js indexEvents() applies to
 * the all-events hub (projected editions stay out of the schema, as
 * they do there). */
function groupItemList(pageUrl, list) {
  const nodes = [];
  list.forEach(function (ev) {
    const input = eventSeo.editionInput(ev);
    if (input.status !== 'CONFIRMED_UPCOMING' && input.status !== 'LIVE') return;
    const url = eventJsonld.editionUrl(ev);
    if (!url) return;
    const node = seoSchema.eventNode(url, input);
    if (!node || node['@type'] !== 'Event' || !node.startDate || !node.location) return;
    nodes.push(node);
  });
  nodes.sort(function (a, b) { return String(a.startDate).localeCompare(String(b.startDate)); });
  if (!nodes.length) return null;
  return {
    '@type': 'ItemList',
    '@id': pageUrl + '#events',
    name: 'Confirmed upcoming transformer industry events in this listing',
    numberOfItems: nodes.length,
    itemListElement: nodes.map(function (node, i) {
      return { '@type': 'ListItem', position: i + 1, item: node };
    })
  };
}

function nextLine(list) {
  const n = list[0];
  if (!n) return '';
  const place = [collapse(n.city || n.c), collapse(n.country || n.co)].filter(Boolean).join(', ');
  return 'The next is ' + collapse(n.name || n.n) + ', ' +
    eventAeo.longRange(n.start || n.s, n.end || n.e) + (place ? ', in ' + place : '') + '.';
}

function fitTitle(base) {
  if ((base + BRAND).length <= 65) return base + BRAND;
  if (base.length <= 65) return base;
  return cutWord(base, 65);
}
function fitDescription(text) {
  const t = collapse(text);
  return t.length <= 170 ? t : cutWord(t, 167) + '…';
}

function eventRows(list) {
  return list.map(function (ev) {
    const name = collapse(ev.name || ev.n);
    const dates = iso(ev.start || ev.s) ? eventAeo.longRange(ev.start || ev.s, ev.end || ev.e) : 'Dates to confirm';
    const city = collapse(ev.city || ev.c) || '—';
    const venue = collapse(ev.venue || ev.v) || '—';
    return '<tr><td><a href="/events/' + esc(ev.id) + '/">' + esc(name) + '</a></td>' +
      '<td>' + esc(dates) + '</td><td>' + esc(city) + '</td><td>' + esc(venue) + '</td>' +
      '<td>' + esc(statusLabel(ev)) + '</td></tr>';
  }).join('');
}

function crossLinks(kind, group) {
  const links = [];
  if (kind === 'country') {
    if (fs.existsSync(path.join(ROOT, 'directory', 'country', group.slug, 'index.html'))) {
      links.push('<a href="/directory/country/' + group.slug + '/">Transformer manufacturers in ' + esc(group.name) + '</a>');
    }
    if (fs.existsSync(path.join(ROOT, 'manufacturers', group.slug + '.html'))) {
      links.push('<a href="/manufacturers/' + group.slug + '.html">' + esc(group.name) + ' transformer manufacturers</a>');
    }
    if (fs.existsSync(path.join(ROOT, 'markets', group.slug, 'index.html'))) {
      links.push('<a href="/markets/' + group.slug + '/">' + esc(group.name) + ' transformer market</a>');
    }
  }
  links.push('<a href="/events.html">All transformer industry events</a>');
  return links.length ? '<p class="ev-cross">Related: ' + links.join(' · ') + '</p>' : '';
}

function hubNav(docs, self) {
  const byKind = { country: [], type: [], region: [] };
  docs.forEach(function (d) { byKind[d.kind].push(d); });
  function line(label, rows) {
    if (!rows.length) return '';
    return '<p class="ev-cross">' + label + ': ' + rows.map(function (d) {
      return d === self ? esc(d.label) : '<a href="' + d.path + '">' + esc(d.label) + '</a>';
    }).join(' · ') + '</p>';
  }
  return '<h2 class="region-h">More event hubs</h2>' +
    line('By country', byKind.country) + line('By type', byKind.type) + line('By region', byKind.region);
}

function pageCss() {
  return '.geo-wrap{max-width:900px;margin:0 auto;padding:28px 16px 80px}' +
    '.geo-wrap h1{font-size:1.7rem;color:var(--ink);line-height:1.25;overflow-wrap:anywhere}' +
    '.geo-wrap .lead,.geo-wrap .count{color:var(--muted);font-size:1rem;line-height:1.6}' +
    '.geo-wrap a{color:var(--accent)}' +
    '.crumbs{font-size:.8rem;color:var(--muted);margin-bottom:12px;overflow-wrap:anywhere}' +
    '.region-h{font-size:1.05rem;font-weight:800;color:var(--ink);margin:22px 0 8px}' +
    '.geo-faq{margin-top:32px;border-top:1px solid var(--border);padding-top:8px}' +
    '.geo-faq h3{font-size:.98rem;font-weight:700;color:var(--ink);margin:18px 0 6px}' +
    '.ev-table{width:100%;border-collapse:collapse;font-size:.92rem;margin:14px 0}' +
    '.ev-table th,.ev-table td{text-align:left;padding:8px 6px;border-bottom:1px solid var(--border);vertical-align:top}' +
    '.ev-table th{color:var(--ink)}' +
    '.ev-cross{font-size:.9rem;line-height:1.7}' +
    '@media (max-width:560px){.ev-table th:nth-child(4),.ev-table td:nth-child(4){display:none}}' +
    '@media (max-width:420px){.geo-wrap{padding:20px 12px 64px}.geo-wrap h1{font-size:1.35rem}}';
}

function pageShell(doc) {
  const canonical = ORIGIN + doc.path;
  return '<!DOCTYPE html>\n<html lang="en" data-theme="dark"><head><meta charset="UTF-8">' +
    '<meta name="viewport" content="width=device-width, initial-scale=1.0">' +
    '<title>' + esc(doc.title) + '</title>' +
    '<meta name="description" content="' + esc(doc.description) + '">' +
    '<link rel="canonical" href="' + esc(canonical) + '">' +
    '<meta property="og:type" content="website"><meta property="og:site_name" content="TransformerPath">' +
    '<meta property="og:title" content="' + esc(doc.title) + '">' +
    '<meta property="og:description" content="' + esc(doc.description) + '">' +
    '<meta property="og:url" content="' + esc(canonical) + '">' +
    '<meta property="og:image" content="https://transformerpath.com/brand/og-image.png">' +
    '<meta name="robots" content="index,follow"><meta name="theme-color" content="#0d1b2e">' +
    '<link rel="icon" type="image/svg+xml" href="/brand/favicon.svg">' +
    '<link rel="stylesheet" href="/style.css?v=14"><link rel="stylesheet" href="/tp-nav.css?v=14"><link rel="stylesheet" href="/events-ui.css?v=1">' +
    '<style>' + pageCss() + '</style></head><body>\n';
}

/* kind: 'country' | 'type' | 'region'. copy: {h1, place, scope} */
function buildDoc(kind, group, copy, allDocs) {
  const list = group.list;
  const total = list.length;
  const conf = list.filter(confirmed).length;
  const proj = total - conf;
  const cities = {};
  list.forEach(function (ev) { const c = collapse(ev.city || ev.c); if (c) cities[c] = 1; });
  const relPath = 'events/' + kind + '/' + group.slug + '/';
  const pageUrl = ORIGIN + '/' + relPath;
  const noun = copy.noun || 'transformer and power events';
  const lead = 'As of ' + geoCite.DATE_LONG + ', TransformerPath tracks ' + total +
    ' upcoming ' + noun + ' ' + copy.scope + ' (' + conf +
    ' with organiser-confirmed dates' + (proj ? ', ' + proj + ' projected' : '') + ')' +
    (Object.keys(cities).length ? ', across ' + Object.keys(cities).length + ' cities' : '') +
    '. ' + nextLine(list) + ' Dates are the organiser\u2019s published schedule as recorded; ' +
    'TransformerPath does not sell tickets.';
  const first3 = list.slice(0, 3).map(function (ev) {
    return collapse(ev.name || ev.n) + ' (' + eventAeo.longRange(ev.start || ev.s, ev.end || ev.e) + ')';
  }).join('; ');
  const pairs = [
    {
      q: copy.q1,
      a: 'As of ' + geoCite.DATE_LONG + ', ' + total + ' upcoming ' + noun + ' ' +
        copy.scope + ' are tracked: ' + first3 + (total > 3 ? '; and ' + (total - 3) + ' more in the dated table on this page.' : '.')
    },
    {
      q: copy.q2,
      a: nextLine(list) + ' Dates are the organiser\u2019s published schedule as recorded on TransformerPath.'
    },
    {
      q: 'Does TransformerPath sell tickets for these events?',
      a: 'No. Listings are informational reference with links to each event\u2019s own page and the organiser; registration and ticket terms are set by the organiser.'
    }
  ];
  const faq = geoCite.answerFaq({ lead: lead, pairs: pairs });
  const cite = geoCite.citeThis({
    title: copy.h1,
    url: pageUrl,
    fact: 'As of ' + geoCite.DATE_LONG + ', ' + total + ' upcoming ' + noun + ' ' +
      copy.scope + ' are tracked (' + conf + ' confirmed, ' + proj + ' projected).'
  });
  const itemList = groupItemList(pageUrl, list);
  const crumbs = [
    { name: 'Home', item: ORIGIN + '/' },
    { name: 'Events', item: ORIGIN + '/events.html' },
    { name: copy.h1, item: pageUrl }
  ];
  const nodes = [seoSchema.breadcrumbNode(pageUrl, crumbs)];
  if (itemList) nodes.push(itemList);
  const ld = '<script type="application/ld+json">' +
    JSON.stringify(seoSchema.graph(nodes)) + '</script>';
  const description = fitDescription(total + ' upcoming ' + noun + ' ' + copy.scope +
    ' as of ' + geoCite.DATE_LONG + '. ' + nextLine(list) +
    ' Dated table with cities, venues and organiser-confirmed versus projected status.');
  const title = fitTitle(copy.titleBase);
  const body = '<!--HEAD-->\n<main id="main"><div class="geo-wrap">' +
    '<nav class="crumbs"><a href="/">Home</a> · <a href="/events.html">Events</a> · ' + esc(copy.h1) + '</nav>' +
    '<h1>' + esc(copy.h1) + '</h1>' +
    faq.lead + '\n' + cite + '\n' +
    '<table class="ev-table"><thead><tr><th>Event</th><th>Dates</th><th>City</th><th>Venue</th><th>Status</th></tr></thead>' +
    '<tbody>' + eventRows(list) + '</tbody></table>' +
    crossLinks(kind, group) +
    faq.faq + '\n' +
    '<!--HUBNAV-->' +
    '</div></main>\n<!--FOOT-->';
  return {
    kind: kind, slug: group.slug, label: copy.h1, path: '/' + relPath,
    file: relPath + 'index.html', title: title, description: description,
    count: total, confirmed: conf,
    html: pageShell({ title: title, description: description, path: '/' + relPath }) + ld + '\n' + body + '\n</body></html>'
  };
}

const TYPE_COPY = {
  exhibition: { noun: 'transformer exhibitions', h1: 'Transformer exhibitions', base: 'Transformer industry exhibitions', q1: 'What transformer exhibitions are coming up?', q2: 'What is the next transformer exhibition?' },
  conference: { noun: 'transformer conferences', h1: 'Transformer conferences', base: 'Transformer industry conferences', q1: 'What transformer conferences are coming up?', q2: 'What is the next transformer conference?' }
};

function buildDocuments() {
  const today = dubaiToday();
  const events = loadEvents();
  const docs = [];
  const countryGroups = groups(events, today, 'country');
  const regionGroups = groups(events, today, 'region');
  const typeGroups = groups(events, today, 'type')
    .filter(function (g) { return TYPE_COPY[g.slug]; });

  const meta = [];
  countryGroups.forEach(function (g) {
    meta.push({ kind: 'country', group: g, copy: {
      h1: 'Transformer events in ' + g.name,
      titleBase: 'Transformer & power events in ' + g.name,
      scope: 'in ' + g.name,
      q1: 'What transformer events are coming up in ' + g.name + '?',
      q2: 'What is the next transformer event in ' + g.name + '?'
    } });
  });
  regionGroups.forEach(function (g) {
    meta.push({ kind: 'region', group: g, copy: {
      h1: 'Transformer events in ' + g.name,
      titleBase: 'Transformer & power events in ' + g.name,
      scope: 'in ' + g.name,
      q1: 'What transformer events are coming up in ' + g.name + '?',
      q2: 'What is the next transformer event in ' + g.name + '?'
    } });
  });
  typeGroups.forEach(function (g) {
    const c = TYPE_COPY[g.slug];
    meta.push({ kind: 'type', group: g, copy: {
      h1: c.h1, titleBase: c.base, scope: 'worldwide', q1: c.q1, q2: c.q2, noun: c.noun
    } });
  });
  meta.forEach(function (m) { docs.push(buildDoc(m.kind, m.group, m.copy, docs)); });
  /* The hub cross-nav needs the complete doc set, so it is injected
   * after every doc exists. */
  docs.forEach(function (d) {
    d.html = d.html.replace('<!--HUBNAV-->', hubNav(docs, d));
  });
  return docs;
}

module.exports = {
  MIN_EVENTS: MIN_EVENTS,
  buildDocuments: buildDocuments,
  groups: groups,
  slugify: slugify
};
