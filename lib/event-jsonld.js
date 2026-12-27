/* Event JSON-LD for the events index and edition pages.
 *
 * The index list is the same upcoming set the events page renders.
 * A field is copied only when the edition record already has it.
 * A past edition is not given EventScheduled.
 */
'use strict';

const fs = require('fs');
const schema = require('./seo-schema');
const eventSeo = require('./event-seo');
const { isUpcoming, platformToday } = require('./event-status');
const { loadEvents } = require('./events-reader');

function publishedEventUrl(slug) {
  if (!slug || !/^[a-z0-9-]+$/.test(slug)) return '';
  if (!fs.existsSync('events/' + slug + '/index.html')) return '';
  return schema.ORIGIN + '/events/' + slug + '/';
}

/* The edition page when that file exists, otherwise the series page when
 * that file exists. A slug with no page is not a URL. The official site
 * is the fallback, and only when the record has one. */
function editionUrl(ev) {
  const edition = publishedEventUrl(ev && ev.id);
  if (edition) return edition;
  const hub = publishedEventUrl(ev && ev.series_slug);
  if (hub) return hub;
  return eventSeo.officialUrl(ev);
}

/* Confirmed upcoming or live editions whose record can fill an Event.
 * This is a narrower set than the events page count, which also includes
 * projected editions — the ItemList name says so. */
function indexEvents(today) {
  const day = today || platformToday();
  const out = [];
  loadEvents().forEach(function (ev) {
    if (!isUpcoming(ev, day)) return;
    const input = eventSeo.editionInput(ev);
    if (input.status !== 'CONFIRMED_UPCOMING' && input.status !== 'LIVE') return;
    const url = editionUrl(ev);
    if (!url) return;
    const node = schema.eventNode(url, input);
    if (!node.name || !node.startDate || !node.location || !node.eventAttendanceMode || !node.url) return;
    if (node.eventStatus !== 'https://schema.org/EventScheduled') return;
    out.push(node);
  });
  out.sort(function (a, b) { return String(a.startDate).localeCompare(String(b.startDate)); });
  return out;
}

function indexGraph(pageUrl, today) {
  const events = indexEvents(today);
  return {
    '@type': 'ItemList',
    '@id': pageUrl + '#events',
    name: 'Confirmed upcoming transformer industry events with published dates and venues',
    numberOfItems: events.length,
    itemListElement: events.map(function (node, i) {
      return { '@type': 'ListItem', position: i + 1, item: node };
    })
  };
}


/* Series hub ItemList (2026-12-26 events AEO/GEO pack): every edition of
 * the series as a ListItem, newest first, so answer engines can resolve
 * "when is the next {series}" from the hub itself instead of a stale
 * past-edition page. URL presence is validated against the edition slug
 * pattern only: build-events.js writes the hub before its editions in
 * the same run, so a filesystem check here would always miss them. */
function seriesEditionsList(pageUrl, editions) {
  const items = [];
  (editions || []).forEach(function (ev) {
    const id = String((ev && ev.id) || '');
    if (!/^[a-z0-9][a-z0-9-]*$/.test(id)) return;
    const name = String((ev && (ev.name || ev.n)) || '').replace(/\s+/g, ' ').trim();
    if (!name) return;
    items.push({ ev: ev, id: id, name: name });
  });
  items.sort(function (a, b) {
    return String(b.ev.start || b.ev.s || '').localeCompare(String(a.ev.start || a.ev.s || ''));
  });
  if (!items.length) return null;
  return {
    '@type': 'ItemList',
    '@id': pageUrl + '#editions',
    name: 'All editions',
    numberOfItems: items.length,
    itemListElement: items.map(function (it, i) {
      return {
        '@type': 'ListItem', position: i + 1,
        name: it.name,
        url: schema.ORIGIN + '/events/' + it.id + '/'
      };
    })
  };
}

module.exports = {
  editionUrl: editionUrl,
  seriesEditionsList: seriesEditionsList,
  indexEvents: indexEvents,
  indexGraph: indexGraph
};
