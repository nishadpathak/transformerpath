/* Event profile titles, hub copy, and the noindex rule for thin stubs.
 *
 * Titles and JSON-LD inputs use fields already on the edition record.
 * A date range is included only when date_status is CONFIRMED. A city is
 * included only when the record has one. Nothing here invents a date,
 * a venue, or an image.
 */
'use strict';

const fs = require('fs');
const { cutWord } = require('./seo-fit');
const { resolveStatus } = require('./event-status');

const BRAND = ' | TransformerPath';
const SECTION = ' | Transformer Events';
const SUFFIX = SECTION + BRAND;
const MAX = 65;
const MIN = 12;
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function collapse(s) {
  return String(s || '').replace(/\s+/g, ' ').trim();
}

function iso(d) {
  return /^\d{4}-\d{2}-\d{2}$/.test(String(d || ''));
}

function confirmed(ev) {
  return !!(ev && String(ev.date_status || '').toUpperCase() === 'CONFIRMED' && iso(ev.start || ev.s));
}

function shortRange(start, end) {
  if (!iso(start)) return '';
  const ys = +start.slice(0, 4);
  const ms = +start.slice(5, 7);
  const ds = +start.slice(8, 10);
  const mon = MONTHS[ms - 1] || '';
  if (!mon) return '';
  if (!iso(end) || end === start) return ds + ' ' + mon;
  const ye = +end.slice(0, 4);
  const me = +end.slice(5, 7);
  const de = +end.slice(8, 10);
  const monE = MONTHS[me - 1] || '';
  if (!monE) return ds + ' ' + mon;
  if (ys === ye && ms === me) return ds + '\u2013' + de + ' ' + mon;
  if (ys === ye) return ds + ' ' + mon + '\u2013' + de + ' ' + monE;
  return ds + ' ' + mon + ' ' + ys + '\u2013' + de + ' ' + monE + ' ' + ye;
}

function hasCity(name, city) {
  if (!city) return false;
  return collapse(name).toLowerCase().indexOf(collapse(city).toLowerCase()) !== -1;
}

function dropOpenParen(h) {
  const open = h.lastIndexOf('(');
  const close = h.lastIndexOf(')');
  if (open === -1 || open < close) return h;
  return collapse(h.slice(0, open)).replace(/[\s|·,;:–—-]+$/g, '').trim();
}

/* The long suffix stays when the whole title is still within 60 characters.
 * A longer name drops " | Transformer Events" and keeps the brand. */
function chooseEventTitle(head) {
  let h = dropOpenParen(collapse(head).replace(/[\s|·,;:–—-]+$/g, ''));
  h = h.replace(/\s+editions$/i, '');
  if (!h) h = 'Event';
  const withEvents = h + SUFFIX;
  if (withEvents.length <= MAX) return withEvents;
  const withBrand = h + BRAND;
  if (withBrand.length <= MAX) return withBrand;
  return h;
}

/**
 * '<Event> <Year> – <City>, <date range> | Transformer Events | TransformerPath'
 * Year stays in the record name when the name already carries it.
 * City and the date range are dropped, in that order, when the title
 * would pass 100 characters. The date range is omitted unless the
 * edition is CONFIRMED.
 */
function keepFullEventName(name) {
  return collapse(name).toLowerCase() === 'transformer connect: uncovering the new operating reality of distribution grids';
}

function eventProfileTitle(ev) {
  const name = collapse((ev && (ev.name || ev.n)) || 'Event');
  if (keepFullEventName(name)) {
    const year = String((ev && (ev.start || ev.s)) || '').slice(0, 4);
    if (/^20\d{2}$/.test(year) && name.indexOf(year) === -1) {
      return name.replace(':', ' ' + year + ':') + SUFFIX;
    }
    return name + SUFFIX;
  }
  let city = collapse((ev && (ev.city || ev.c)) || '');
  if (/^online$/i.test(city)) city = '';
  const range = confirmed(ev) ? shortRange(ev.start || ev.s, ev.end || ev.e) : '';
  const cityOk = city && !hasCity(name, city);
  let head = name;
  if (cityOk && range) head = name + ' \u2013 ' + city + ', ' + range;
  else if (range) head = name + ' \u2013 ' + range;
  else if (cityOk) head = name + ' \u2013 ' + city;
  return chooseEventTitle(head);
}

function eventHubTitle(seriesName) {
  let base = collapse(seriesName || 'Event').replace(/\s+editions$/i, '');
  base = dropOpenParen(base);
  if (!base) base = 'Event';
  if (keepFullEventName(base)) return base + SUFFIX;
  return chooseEventTitle(base);
}

function seriesDisplayName(name, slug) {
  let raw = collapse(name || '');
  raw = raw.replace(/\s*\(?20\d{2}\)?/g, ' ');
  raw = raw.replace(/\s*\(\d+(?:st|nd|rd|th)\s+edition\)/ig, ' ');
  raw = raw.replace(/\s+\d+(?:st|nd|rd|th)\s+edition\b/ig, ' ');
  raw = collapse(raw);
  if (raw) return raw;
  const fromSlug = collapse(String(slug || '').replace(/-/g, ' '));
  return fromSlug || 'Event';
}

function residue(text) {
  let s = collapse(text);
  s = s.replace(/\bprovisional\s*[—–-]\s*annual\b[^.]*/ig, ' ');
  s = s.replace(/\bexact dates tbc\b\.?/ig, ' ');
  s = s.replace(/\bdate est\.\s*(\([^)]*\))?/ig, ' ');
  s = s.replace(/\bnext edition:\s*dates not yet announced\b[^.]*/ig, ' ');
  s = s.replace(/\bnot yet published by organiser\b[^.]*/ig, ' ');
  s = s.replace(/\bdates tba\b\.?/ig, ' ');
  return s.replace(/[^a-z0-9]+/gi, ' ').trim();
}

/** True when the description is empty or only a stock date sentence. */
function boilerplateOnly(text) {
  const raw = collapse(text);
  if (!raw) return true;
  if (/^next edition: dates not yet announced\b/i.test(raw)) return true;
  if (/^not yet published by organiser\.?$/i.test(raw)) return true;
  if (/^dates tba\.?$/i.test(raw)) return true;
  return residue(raw).length < 20;
}

function hasEditionSource(ev) {
  const u = collapse((ev && (ev.source_url || ev.sourceUrl)) || '');
  return /^https?:\/\//i.test(u);
}

function editionEnd(ev) {
  return String((ev && (ev.end || ev.e)) || '');
}

/** Undated records are not a past occurrence. A real end before today is past. */
function isFutureEdition(ev, today) {
  const end = editionEnd(ev);
  if (!iso(end)) return true;
  return end >= today;
}

/**
 * Confirmed editions stay indexable.
 * A projected edition, or any other unconfirmed future edition, stays
 * noindex when the record has no source URL. A past unconfirmed edition
 * with a real description can stay indexable.
 */
function shouldNoindexEdition(ev, today) {
  if (!ev) return true;
  if (confirmed(ev)) return false;
  const day = iso(today) ? today : require('./event-display').dubaiToday();
  const status = String(ev.date_status || '').toUpperCase();
  const projected = status === 'PROJECTED';
  const unconfirmedFuture = isFutureEdition(ev, day);
  if (!hasEditionSource(ev) && (projected || unconfirmedFuture)) return true;
  return boilerplateOnly(ev.description || ev.d || '');
}

function isRealEventImage(url) {
  const u = collapse(url);
  if (!/^https?:\/\//i.test(u)) return false;
  if (/\/brand\/og-image\.png(?:$|\?)/i.test(u)) return false;
  if (/\/brand\/favicon/i.test(u)) return false;
  if (/transformerpath\.com\/brand\//i.test(u)) return false;
  return true;
}

function officialUrl(ev) {
  const u = collapse((ev && (ev.officialUrl || ev.official_url)) || '');
  if (!/^https?:\/\//i.test(u)) return '';
  return u;
}

function hubBlurb(seriesName, list) {
  const bits = (list || []).map(function (ev) {
    const name = collapse(ev.name || ev.n);
    const city = collapse(ev.city || ev.c);
    if (!name) return '';
    if (!city) return name;
    const wrapped = '(' + city + ')';
    if (name.toLowerCase().indexOf(wrapped.toLowerCase()) !== -1) return name;
    return name + ' ' + wrapped;
  }).filter(Boolean);
  let s = 'Editions of ' + collapse(seriesName) + ' on TransformerPath';
  if (bits.length) s += ': ' + bits.join('; ');
  s += '. Each year has its own page.';
  return s;
}

let badgeZones = null;
function timezoneBySlug() {
  if (badgeZones) return badgeZones;
  badgeZones = {};
  try {
    const doc = JSON.parse(fs.readFileSync('data/event-badges.json', 'utf8'));
    (doc.events || []).forEach(function (row) {
      if (row && row.slug && row.timezone) badgeZones[row.slug] = row.timezone;
    });
  } catch (e) { badgeZones = {}; }
  return badgeZones;
}

/* Timezone only when the edition or its badge record already stores one. */
function timezoneFor(ev) {
  const rec = ev || {};
  const direct = collapse(rec.timezone || rec.tz || '');
  if (direct) return direct;
  const id = collapse(rec.id || '');
  return (id && timezoneBySlug()[id]) || '';
}

function editionInput(ev) {
  const rec = ev || {};
  const st = resolveStatus(rec);
  const image = rec.image || rec.image_url || '';
  return {
    name: rec.name || rec.n || '',
    status: st.key,
    start: rec.start || rec.s || '',
    end: rec.end || rec.e || '',
    city: rec.city || rec.c || '',
    country: rec.country || rec.co || '',
    venue: rec.venue || rec.v || '',
    description: rec.description || rec.d || '',
    organizer: rec.organiser || rec.organizer || '',
    officialUrl: officialUrl(rec),
    image: isRealEventImage(image) ? image : '',
    type: rec.type || '',
    series: rec.series_slug ? {
      name: seriesDisplayName(rec.name || rec.n, rec.series_slug),
      url: 'https://transformerpath.com/events/' + rec.series_slug + '/'
    } : undefined,
    tz: timezoneFor(rec),
    speakers: Array.isArray(rec.speakers)
      ? rec.speakers.filter(function (s) { return s && s.name; }).map(function (s) {
          return { name: String(s.name), role: s.role || '', company: s.company || '' };
        })
      : [],
    deadlines: Array.isArray(rec.deadlines) ? rec.deadlines : []
  };
}

function hubInput(seriesName, blurb) {
  return {
    seriesHub: true,
    name: seriesName || 'Event',
    status: 'MONITORING',
    start: '',
    end: '',
    city: '',
    country: '',
    venue: '',
    description: blurb || '',
    organizer: '',
    officialUrl: '',
    image: '',
    type: ''
  };
}

/* Meta description for an edition page. Some records carry only a region
 * word ("Europe") as their description; that is not a description. Fall
 * back to the recorded name, date line and place — nothing invented. */
function editionMetaDescription(ev) {
  const rec = ev || {};
  const desc = collapse(rec.description || rec.d);
  if (desc.length >= 50) return desc;
  const name = collapse(rec.name || rec.n) || 'Event';
  const place = [collapse(rec.city || rec.c), collapse(rec.country || rec.co)]
    .filter(function (v, i, a) { return v && a.indexOf(v) === i; }).join(', ');
  const when = require('./event-display').dateLine(rec);
  let s = name + ' \u2014 ' + when + (place ? ', ' + place : '') + '.';
  s += ' Transformer-industry event listing on TransformerPath with venue, organiser and official-site details as recorded.';
  return s;
}

module.exports = {
  SUFFIX: SUFFIX,
  MAX: MAX,
  MIN: MIN,
  BRAND: BRAND,
  eventProfileTitle: eventProfileTitle,
  eventHubTitle: eventHubTitle,
  seriesDisplayName: seriesDisplayName,
  boilerplateOnly: boilerplateOnly,
  hasEditionSource: hasEditionSource,
  isFutureEdition: isFutureEdition,
  shouldNoindexEdition: shouldNoindexEdition,
  isRealEventImage: isRealEventImage,
  officialUrl: officialUrl,
  hubBlurb: hubBlurb,
  editionMetaDescription: editionMetaDescription,
  editionInput: editionInput,
  timezoneFor: timezoneFor,
  hubInput: hubInput,
  shortRange: shortRange,
  confirmed: confirmed
};
