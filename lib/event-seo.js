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
const MAX = 60;
const MIN = 50;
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
  if (!h) h = 'Event';
  if (h.length + SUFFIX.length >= MIN && h.length + SUFFIX.length <= MAX) return h + SUFFIX;
  const room = MAX - BRAND.length;
  if (h.length > room) h = dropOpenParen(cutWord(h, room).replace(/[\s|·,;:–—-]+$/g, ''));
  if (!h) h = 'Event';
  const shortTitle = h + BRAND;
  if (shortTitle.length >= MIN && shortTitle.length <= MAX) return shortTitle;
  if (h.length + SUFFIX.length <= MAX) return h + SUFFIX;
  return shortTitle;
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
  if (keepFullEventName(name)) return name + SUFFIX;
  let city = collapse((ev && (ev.city || ev.c)) || '');
  if (/^online$/i.test(city)) city = '';
  const range = confirmed(ev) ? shortRange(ev.start || ev.s, ev.end || ev.e) : '';
  const cityOk = city && !hasCity(name, city);
  const room = MAX - BRAND.length;
  const candidates = [];
  if (cityOk && range) candidates.push(name + ' \u2013 ' + city + ', ' + range);
  if (range) candidates.push(name + ' \u2013 ' + range);
  if (cityOk) candidates.push(name + ' \u2013 ' + city);
  candidates.push(name);
  const head = candidates.find(function (c) { return c.length <= room; }) || name;
  return chooseEventTitle(head);
}

function eventHubTitle(seriesName) {
  const name = collapse(seriesName || 'Event');
  if (keepFullEventName(name)) return name + ' editions' + SUFFIX;
  const room = MAX - BRAND.length;
  const tag = ' editions';
  let base = /editions$/i.test(name) ? name.replace(/\s+editions$/i, '') : name;
  // Drop a parenthetical before the editions tag. Cutting first can land
  // inside the parenthesis, and removing it afterwards also removes the tag.
  base = dropOpenParen(base);
  if (!base) base = 'Event';
  if (base.length + tag.length > room) {
    base = cutWord(base, Math.max(1, room - tag.length));
    base = dropOpenParen(base);
  }
  base = collapse(base).replace(/[\s|·,;:–—-]+$/g, '').trim();
  return chooseEventTitle((base || 'Event') + tag);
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
/* Dated editions the 27 Nov audit found missing from the sitemap.
 * industry-navigator-2028 stays out. The rejected Cairns row stays noindex. */
const SITEMAP_GAPS = new Set([
  'argentina-energy-week-2026', 'expo-energia-peru-2026', 'senenergy-expo-2026',
  'adipec-2027', 'adipec-2028', 'africa-energy-indaba-2027', 'all-energy-australia-2027',
  'asean-sustainable-energy-week-2027', 'asean-sustainable-energy-week-2028', 'cabex-2027',
  'cider-seapac-2027', 'cigre-international-symposium-bangkok-2027', 'cigre-paris-2028',
  'coiltech-2028', 'coiltech-italia-2028', 'cwieme-berlin-2028', 'cwieme-shanghai-2028',
  'distributech-2028', 'e-world-energy-and-water-2028', 'eei-annual-meeting-2027',
  'electric-and-power-indonesia-2028', 'enlit-europe-2028', 'entech-hanoi-2027', 'entech-hanoi-2028',
  'ep-shanghai-2027', 'ep-shanghai-2028', 'epower-2028', 'hannover-messe-2028',
  'power-line-trans-tech-india-2028', 'powergen-india-and-indian-utility-week-2027',
  'powergen-india-and-indian-utility-week-2028', 'powergen-international-2028', 'renwex-2027',
  'saudi-industrial-expo-2028', 't-and-d-africa-conference-and-expo-2027', 'tenaga-expo-and-forum-2027',
  'tenaga-expo-and-forum-2028', 'wetex-2027', 'wetex-2028', 'wire-brasil-2027', 'wire-eurasia-2027',
  'world-future-energy-summit-2028'
]);

function shouldNoindexEdition(ev, today) {
  if (!ev) return true;
  if (SITEMAP_GAPS.has(ev.id)) return false;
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
  const extra = rec.jsonld && typeof rec.jsonld === 'object' ? rec.jsonld : {};
  const regUrl = rec.registration && rec.registration.url;
  const hoursNote = extra.hours_note ? String(extra.hours_note) : '';
  const description = [rec.description || rec.d || '', hoursNote].filter(Boolean).join(' ');
  const input = {
    name: rec.name || rec.n || '',
    status: st.key,
    start: rec.start || rec.s || '',
    end: rec.end || rec.e || '',
    city: rec.city || rec.c || '',
    country: rec.country || rec.co || '',
    countryCode: extra.country_code || '',
    street: rec.street || '',
    addressRegion: extra.address_region || '',
    postalCode: extra.postal_code || '',
    venue: rec.venue || rec.v || '',
    description: description,
    organizer: rec.organiser || rec.organizer || '',
    organizers: Array.isArray(extra.organizers) ? extra.organizers : [],
    sponsor: extra.sponsor || '',
    startClock: extra.start_clock || '',
    endClock: extra.end_clock || '',
    officialUrl: officialUrl(rec),
    image: isRealEventImage(image) ? image : '',
    type: rec.type || '',
    tz: timezoneFor(rec),
    deadlines: Array.isArray(rec.deadlines) ? rec.deadlines : []
  };
  if (regUrl && /^https?:\/\//i.test(regUrl)) {
    const offer = { url: regUrl, availability: 'https://schema.org/InStock' };
    if (extra.offer_price) offer.price = String(extra.offer_price);
    if (extra.offer_currency) offer.priceCurrency = String(extra.offer_currency);
    input.offer = offer;
  }
  const day = require('./event-display').dubaiToday();
  const held = st.key === 'CANCELLED' || st.key === 'POSTPONED' || st.key === 'REJECTED_NO_EVIDENCE' || st.key === 'RESEARCH_REQUIRED';
  if (!held && rec.research_status !== 'REJECTED_NO_EVIDENCE' && rec.end && rec.end < day) input.status = 'COMPLETED';
  return input;
}

function hubInput(seriesName, blurb) {
  return {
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
  editionInput: editionInput,
  timezoneFor: timezoneFor,
  hubInput: hubInput,
  shortRange: shortRange,
  confirmed: confirmed
};
