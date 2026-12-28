#!/usr/bin/env node
/* lib/travelpayouts.js — Travelpayouts placements for TransformerPath.
 *
 * Marker 736890, project trs 548938.
 * Kiwi is the ready-made campaign 111 / promo 3413 click only. The dashboard
 * does not offer custom Kiwi deep links. Do not build /deep URLs and do not
 * use promo 3791 or the US promo 3673.
 * Aviasales prefilled search is the params= form already used on the site.
 * The flights-only search widget (promo 7879, campaign 100, no hotels tab)
 * is loaded by tp-affiliate.js after consent, and only on a dated event page.
 *
 * data/tp-event-links.csv holds the long tp.media/r links Revenue pulled.
 * Use those strings unchanged. Do not append sub_id to a *.tpk.ro short link.
 * KKday stays the shared short link because every kkday_url cell is blank.
 *
 * Hotel programmes are not approved. No hotel href is emitted.
 * When one is approved, use HOTEL_SLOT_ORDER and paste the generator URL
 * into HOTEL_URL. Do not invent a hotel campaign id.
 *   1. Trip.com
 *   2. Booking.com
 *   3. Expedia, then Hotels.com
 *   4. Agoda only if the earlier programmes cannot prefill that city
 *
 * Emerald stays consent- and viewport-gated. No White Label, no Drive,
 * no price calendar, no targeted offers.
 */
'use strict';
const fs = require('fs');

const MARKER = '736890';
const TRS = '548938';
const KIWI = { campaign_id: '111', promo_id: '3413' };
const AIRHELP = { campaign_id: '120', promo_id: '8830' };
const EMERALD_SRC = 'https://emrldtp.com/NTQ4OTM4.js?t=' + TRS + '&marker=' + MARKER;
const REL = 'noopener sponsored nofollow';

/* Flights-only Aviasales search widget. show_hotels=false. One script, shared. */
const AVIASALES_WIDGET_EMBED = 'https://tpwidg.com/content?currency=usd&trs=548938&shmarker=736890&show_hotels=false&powered_by=true&locale=en&searchUrl=www.aviasales.com%2Fsearch&primary_override=%2332a8dd&color_button=%2332a8dd&color_icons=%2332a8dd&dark=%23262626&light=%23FFFFFF&secondary=%23FFFFFF&special=%23C4C4C4&color_focused=%2332a8dd&border_radius=0&plain=false&promo_id=7879&campaign_id=100';

const HOTEL_SLOT_ORDER = ['trip.com', 'booking.com', 'expedia', 'hotels.com', 'agoda'];
const HOTEL_URL = '';

const SHORT = {
  kiwitaxi: 'https://kiwitaxi.tpk.ro/d5cEOrm8',
  welcome: 'https://tpk.ro/IDCtiXWs',
  gettransfer: 'https://gettransfer.tpk.ro/WOTR8EYZ',
  economybookings: 'https://economybookings.tpk.ro/xgB06UGN',
  localrent: 'https://localrent.tpk.ro/EbLDuso1',
  qeeq: 'https://qeeq.tpk.ro/wrOd3HpQ',
  airalo: 'https://airalo.tpk.ro/a5IRxbus',
  yesim: 'https://yesim.tpk.ro/msYkWmbc',
  kkday: 'https://kkday.tpk.ro/Lr3gFEJq',
  klook: 'https://klook.tpk.ro/IgmUbrQm',
  aviasales: 'https://aviasales.tpk.ro/kYGbjo8b',
};

/* Short-link overrides stay empty. Per-event sub_id belongs on tp.media/r only. */
const PER_EVENT_SHORT = {};

function parseCsv(text) {
  const rows = [];
  let row = [];
  let cell = '';
  let quoted = false;
  const src = String(text || '').replace(/^\uFEFF/, '');
  for (let i = 0; i < src.length; i++) {
    const ch = src[i];
    if (quoted) {
      if (ch === '"') {
        if (src[i + 1] === '"') { cell += '"'; i++; }
        else quoted = false;
      } else cell += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ',') { row.push(cell); cell = ''; }
    else if (ch === '\n') { row.push(cell); rows.push(row); row = []; cell = ''; }
    else if (ch !== '\r') cell += ch;
  }
  if (cell.length || row.length) { row.push(cell); rows.push(row); }
  return rows.filter(function (r) { return r.some(function (c) { return c !== ''; }); });
}

let _eventLinks = null;
function eventLinks() {
  if (_eventLinks) return _eventLinks;
  _eventLinks = {};
  const rows = parseCsv(fs.readFileSync('data/tp-event-links.csv', 'utf8'));
  const head = rows[0] || [];
  rows.slice(1).forEach(function (cols) {
    const rec = {};
    head.forEach(function (name, i) { rec[name] = cols[i] || ''; });
    if (rec.event_id) _eventLinks[rec.event_id] = rec;
  });
  return _eventLinks;
}

function noTravel(slug, country, city) {
  if (/^elektro-2027(?:-|$)/.test(String(slug || ''))) return true;
  return /\b(?:russia|moscow)\b/i.test(String(country || '') + ' ' + String(city || ''));
}

function dropCarHire(city) {
  return /\b(?:kanazawa|new delhi|pordenone)\b/i.test(String(city || ''));
}

function eventOffer(slug) {
  if (noTravel(slug)) return null;
  return eventLinks()[slug] || null;
}

const TRIP_KNOWLEDGE = {
  'fat-vs-sat': 'a factory acceptance test',
  'transformer-site-preparation': 'a transformer site visit',
};

const STATIC_TRIPS = [
  { file: 'construction-guide.html', slug: 'construction_guide', place: 'a factory or site visit', prefix: '', disclosureHref: 'affiliate-disclosure.html' },
  { file: 'guides/factory-acceptance-tests/index.html', slug: 'factory_acceptance_tests', place: 'a factory acceptance test', prefix: '/', disclosureHref: '/affiliate-disclosure.html' },
  { file: 'learn/factory-path/fat/index.html', slug: 'factory_path_fat', place: 'a factory acceptance test', prefix: '/', disclosureHref: '/affiliate-disclosure.html' },
];

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

let _iata = null;
function cityIataMap() {
  if (_iata) return _iata;
  _iata = {};
  try {
    const html = fs.readFileSync('events.html', 'utf8');
    const m = html.match(/const CITY_IATA = (\{.*?\});/);
    if (m) _iata = JSON.parse(m[1]);
  } catch (e) { _iata = {}; }
  return _iata;
}

function iataFor(city) {
  const map = cityIataMap();
  if (!city) return '';
  function valid(code) { return code && /^[A-Za-z]{3}$/.test(code) ? code.toUpperCase() : ''; }
  const direct = valid(map[city]);
  if (direct) return direct;
  const exact = Object.keys(map).find(function (k) { return k.toLowerCase() === String(city).toLowerCase(); });
  if (exact) return valid(map[exact]);
  const name = String(city).trim().toLowerCase().replace(/\s*\(.*$/, '').trim();
  const hits = Object.keys(map).filter(function (k) {
    if (!valid(map[k])) return false;
    return k.toLowerCase().replace(/\s*\(.*$/, '').trim() === name;
  });
  return hits.length === 1 ? valid(map[hits[0]]) : '';
}

function subId(parts) {
  const raw = parts.filter(Boolean).join('_').toLowerCase()
    .replace(/[^a-z0-9_]+/g, '_')
    .replace(/_+/g, '_')
    .replace(/^_|_$/g, '');
  return (raw || 'placement').slice(0, 80);
}

function esc(s) {
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function isoDate(d) {
  return /^\d{4}-\d{2}-\d{2}$/.test(d || '') ? d : '';
}

function shiftIso(iso, days) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || '');
  if (!m) return '';
  const t = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3] + days));
  const y = t.getUTCFullYear();
  const mo = String(t.getUTCMonth() + 1).padStart(2, '0');
  const da = String(t.getUTCDate()).padStart(2, '0');
  return y + '-' + mo + '-' + da;
}

function formatDay(iso) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || '');
  if (!m) return '';
  return String(+m[3]) + ' ' + MONTHS[+m[2] - 1] + ' ' + m[1];
}

function formatRange(a, b) {
  const ma = /^(\d{4})-(\d{2})-(\d{2})$/.exec(a || '');
  const mb = /^(\d{4})-(\d{2})-(\d{2})$/.exec(b || '');
  if (!ma || !mb) return '';
  if (ma[1] === mb[1] && ma[2] === mb[2]) {
    return String(+ma[3]) + '–' + String(+mb[3]) + ' ' + MONTHS[+ma[2] - 1] + ' ' + ma[1];
  }
  return formatDay(a) + '–' + formatDay(b);
}

function clickUrl(campaign, promo, sub) {
  return 'https://tp.media/click?campaign_id=' + campaign +
    '&promo_id=' + promo +
    '&shmarker=' + encodeURIComponent(MARKER + '.' + sub) +
    '&source_type=link&trs=' + TRS +
    '&type=click&sub_id=' + encodeURIComponent(sub);
}

function flightClickUrl(sub) {
  return clickUrl(KIWI.campaign_id, KIWI.promo_id, sub);
}

function aviasalesFormUrl(opts) {
  const origin = String(opts.origin || '').toUpperCase();
  const dest = String(opts.destination || '').toUpperCase();
  if (!/^[A-Z]{3}$/.test(origin) || !/^[A-Z]{3}$/.test(dest)) return '';
  function ddmm(iso) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || '');
    return m ? m[3] + m[2] : '';
  }
  const a = ddmm(opts.depart);
  const b = ddmm(opts.ret);
  if (!a || !b) return '';
  const cabin = opts.cabin === 'c' ? 'c' : '';
  const params = origin + a + dest + b + cabin + '1';
  return 'https://www.aviasales.com/?params=' + params +
    '&marker=' + encodeURIComponent(MARKER + '.' + opts.sub) +
    '&sub_id=' + encodeURIComponent(opts.sub);
}

function shortHref(programme, sub) {
  if (sub && PER_EVENT_SHORT[sub]) return PER_EVENT_SHORT[sub];
  return SHORT[programme] || '';
}

function trackAttrs(sub, placement) {
  return ' data-track="affiliate_click" data-track-sub_id="' + esc(sub) + '" data-track-placement="' + esc(placement) + '" data-tp-sub="' + esc(sub) + '"';
}

function btn(label, href, sub, placement) {
  return '<a class="btn btn-outline btn-sm" href="' + esc(href) + '" target="_blank" rel="' + REL + '"' + trackAttrs(sub, placement) + '>' + esc(label) + '</a>';
}

function disclosureHtml(href) {
  return '<p class="tp-aff-note" style="flex-basis:100%;font-size:.72rem;color:var(--muted);margin:0 0 8px">Affiliate links. TransformerPath may earn a commission. Prices are set by the provider. <a href="' + esc(href) + '">Affiliate disclosure</a>.</p>';
}

function scriptTag(prefix) {
  return '<script src="' + esc((prefix || '') + 'tp-affiliate.js') + '" defer></script>';
}

function eligibleEvent(opts) {
  if (!opts || opts.online || opts.past || opts.confirmed === false) return null;
  const city = String(opts.city || '').trim();
  if (!city || /^(online|tbc|tba|—|-)$/i.test(city)) return null;
  const checkIn = isoDate(opts.checkIn);
  const checkOut = isoDate(opts.checkOut);
  if (!checkIn || !checkOut) return null;
  const today = isoDate(opts.today);
  if (today && checkOut < today) return null;
  const iata = String(opts.iata || iataFor(city) || '').toUpperCase();
  if (!/^[A-Z]{3}$/.test(iata)) return null;
  return {
    city: city,
    country: String(opts.country || '').trim(),
    checkIn: checkIn,
    checkOut: checkOut,
    iata: iata,
    depart: shiftIso(checkIn, -1),
    ret: shiftIso(checkOut, 1),
  };
}

function hotelSlot(ev, sub, withId) {
  return '<div class="tp-travel-hotel"' + (withId ? ' id="tp-travel-hotel"' : '') +
    ' hidden data-city="' + esc(ev.city) + '" data-iata="' + esc(ev.iata) +
    '" data-check-in="' + esc(ev.checkIn) + '" data-check-out="' + esc(ev.checkOut) +
    '" data-tp-sub="' + esc(sub) + '"></div>';
}

const INPUT = 'min-height:36px;padding:6px 8px;border:1px solid var(--border);border-radius:8px;background:var(--bg);color:var(--text);font:inherit';
const LABEL = 'display:flex;flex-direction:column;gap:2px;font-size:.72rem;color:var(--muted);min-width:88px';

/* The flight button is rewritten to a prefilled Aviasales search by
 * tp-affiliate.js once the visitor enters a departure airport. Its static
 * href must still resolve with no JS (and for crawlers): on an event page
 * that is the page's own #tp-travel section; on a listing card it is the
 * event page's travel section. Never a bare "#tp-travel" on a page with
 * no such section. */
function flightControls(ev, flightSub, compact, fallbackHref) {
  const when = formatRange(ev.depart, ev.ret);
  const label = compact
    ? ('Flights to ' + ev.iata + (when ? ', ' + when : ''))
    : ('Search flights to ' + ev.city + ' (' + ev.iata + ')' + (when ? ', ' + when : ''));
  const cabin = compact ? '' :
    '<label style="' + LABEL + '">Cabin<select data-tp-cabin style="' + INPUT + '"><option value="">Economy</option><option value="c">Business</option></select></label>';
  const dates = compact
    ? '<input type="hidden" data-tp-depart value="' + esc(ev.depart) + '"><input type="hidden" data-tp-return value="' + esc(ev.ret) + '">'
    : '<label style="' + LABEL + '">Depart<input type="date" data-tp-depart value="' + esc(ev.depart) + '" style="' + INPUT + '"></label>' +
      '<label style="' + LABEL + '">Return<input type="date" data-tp-return value="' + esc(ev.ret) + '" style="' + INPUT + '"></label>';
  const destField = compact ? '' :
    '<label style="' + LABEL + '">To<input value="' + esc(ev.iata) + '" readonly style="' + INPUT + '"></label>';
  return '<div class="tp-aff-flight" data-tp-flight="1" data-tp-marker="' + esc(MARKER) + '" data-tp-dest="' + esc(ev.iata) + '" data-tp-sub="' + esc(flightSub) + '" style="display:flex;flex-wrap:wrap;gap:8px;align-items:flex-end">' +
    '<label style="' + LABEL + '">From (IATA)<input data-tp-origin maxlength="3" placeholder="LHR" autocomplete="off" style="' + INPUT + ';text-transform:uppercase;width:4.5rem"></label>' +
    destField + dates + cabin +
    '<a class="btn btn-outline btn-sm" data-tp-flight-go data-aff="flights" href="' + esc(fallbackHref || '#tp-travel') + '" target="_blank" rel="' + REL + '"' + trackAttrs(flightSub, 'flight') + '>' + esc(label) + '</a>' +
  '</div>';
}

function extraButtons(ev, subs, slug) {
  const parts = [];
  const row = eventOffer(slug);
  if (row && row.transfer_url) parts.push(btn('Airport transfer in ' + ev.city, row.transfer_url, subs.transfer, 'transfer'));
  if (row && row.carhire_url && !dropCarHire(ev.city) && !dropCarHire(row.city)) {
    parts.push(btn('Car hire in ' + ev.city, row.carhire_url, subs.car, 'car'));
  }
  if (row && row.yesim_url) {
    const where = ev.country || ev.city;
    parts.push(btn('eSIM for ' + where + ' (Yesim)', row.yesim_url, subs.esim, 'esim'));
  } else if (!row && SHORT.yesim) {
    const where = ev.country || ev.city;
    parts.push(btn('eSIM for ' + where + ' (Yesim)', SHORT.yesim, subs.esim, 'esim'));
  }
  parts.push(btn('Flight delay compensation', clickUrl(AIRHELP.campaign_id, AIRHELP.promo_id, subs.airhelp), subs.airhelp, 'airhelp'));
  if (row && row.kkday_url) parts.push(btn('Things to do in ' + ev.city, row.kkday_url, subs.activities, 'activities'));
  else if (SHORT.kkday) parts.push(btn('Things to do (KKday)', shortHref('kkday', subs.activities), subs.activities, 'activities'));
  return parts.join('');
}

function subsFor(prefix, slug) {
  function one(placement) { return subId([prefix, slug, placement]); }
  return {
    flight: one('flight'),
    transfer: one('transfer'),
    car: one('car'),
    esim: one('esim'),
    airhelp: one('airhelp'),
    hotel: one('hotel'),
    activities: one('activities'),
  };
}

function calendarLinks(opts) {
  if (noTravel(opts && opts.slug, opts && opts.country, opts && opts.city)) return '';
  const ev = eligibleEvent(opts);
  if (!ev) return '';
  const subs = subsFor('event', opts.slug || 'event');
  const disc = opts.disclosureHref || 'affiliate-disclosure.html';
  const page = opts.pageHref || '';
  const plan = page ? '<a class="btn btn-outline btn-sm" href="' + esc(page) + '">Plan travel</a>' : '';
  /* Listing pages mount no #tp-travel widget, so the static href points at
   * the event page's travel section; without an event page it falls back
   * to the real Kiwi click rather than a dead anchor. */
  const fallback = page ? page + '#tp-travel' : flightClickUrl(subs.flight);
  return '<div class="tp-aff tp-aff-compact" data-tp-emerald="' + esc(EMERALD_SRC) + '" style="flex-basis:100%;display:flex;flex-wrap:wrap;gap:8px;align-items:flex-end;margin:12px 0">' +
    disclosureHtml(disc) +
    flightControls(ev, subs.flight, true, fallback) +
    plan +
  '</div>';
}

/* Same builders as a listing card plus the partner buttons eventWidgets
 * already emits (transfer, car hire, eSIM, AirHelp, KKday). Hotel programmes
 * are not approved — HOTEL_URL stays empty — and there is no insurance
 * partner, so neither button is emitted. Flight dates are the listing
 * window: the day before check-in through the day after check-out. */
function spotlightLinks(opts) {
  if (noTravel(opts && opts.slug, opts && opts.country, opts && opts.city)) return '';
  const ev = eligibleEvent(opts);
  if (!ev) return '';
  const subs = subsFor('event', opts.slug || 'event');
  const disc = opts.disclosureHref || 'affiliate-disclosure.html';
  const page = opts.pageHref || '';
  const fallback = page ? page + '#tp-travel' : flightClickUrl(subs.flight);
  return '<div class="tp-aff tp-aff-compact" data-tp-emerald="' + esc(EMERALD_SRC) + '" style="flex-basis:100%;display:flex;flex-wrap:wrap;gap:8px;align-items:flex-end;margin:12px 0 0">' +
    disclosureHtml(disc) +
    flightControls(ev, subs.flight, true, fallback) +
    '<div class="tp-aff-extras" style="display:flex;flex-wrap:wrap;gap:8px;flex-basis:100%">' + extraButtons(ev, subs, opts.slug || 'event') + '</div>' +
  '</div>';
}

function pageEvent(opts) {
  if (!opts || opts.online || opts.past || opts.confirmed === false) return null;
  const city = String(opts.city || '').trim();
  if (!city || /^(online|tbc|tba|—|-)$/i.test(city)) return null;
  const checkIn = isoDate(opts.checkIn);
  const checkOut = isoDate(opts.checkOut);
  if (!checkIn || !checkOut) return null;
  const today = isoDate(opts.today);
  if (today && checkOut < today) return null;
  const iata = String(opts.iata || iataFor(city) || '').toUpperCase();
  return {
    city: city,
    country: String(opts.country || '').trim(),
    checkIn: checkIn,
    checkOut: checkOut,
    iata: /^[A-Z]{3}$/.test(iata) ? iata : '',
    depart: shiftIso(checkIn, -1),
    ret: shiftIso(checkOut, 1),
  };
}

/* A real heading that names the event and the city, so the travel block
   reads as "how to get to X in Y" to people and to search, not a generic label. */
function eventTravelHeading(name, city) {
  const n = String(name || '').trim();
  const c = String(city || '').trim();
  const text = n && c ? 'Plan your trip to ' + n + ' in ' + c
    : n ? 'Plan your trip to ' + n
    : c ? 'Plan your trip to ' + c
    : 'Travel for this event';
  return '<h2 class="tp-aff-title" style="font-size:1.05rem;font-weight:700;margin:0 0 4px">' + esc(text) + '</h2>';
}

function eventWidgets(opts) {
  if (noTravel(opts && opts.slug, opts && opts.country, opts && opts.city)) return '';
  const ev = pageEvent(opts);
  if (!ev) return '';
  const subs = subsFor('event', opts.slug || 'event');
  const prefix = opts.prefix || '';
  const disc = opts.disclosureHref || (prefix + 'affiliate-disclosure.html');
  const when = formatRange(ev.depart, ev.ret);
  const kiwi = flightClickUrl(subs.flight);
  const widget = AVIASALES_WIDGET_EMBED
    ? ' data-tp-widget="' + esc(AVIASALES_WIDGET_EMBED) + '"'
    : '';
  const prefilled = ev.iata
    ? '<p style="font-size:.82rem;color:var(--muted);margin:0 0 8px">Flights are prefilled for ' + esc(ev.city) + ' (' + esc(ev.iata) + ')' + (when ? ', ' + esc(when) : '') + '. The departure airport is yours to enter. Confirm the dates with the organiser before booking.</p>' +
      flightControls(ev, subs.flight, false)
    : '';
  const otherFlights = AVIASALES_WIDGET_EMBED
    ? '<p class="tp-aff-widget-label" style="font-weight:700;margin:12px 0 6px">Search other flights</p>' +
      '<div data-tp-widget-mount style="width:100%"></div>'
    : '';
  return '<section class="tp-aff" id="tp-travel" data-tp-emerald="' + esc(EMERALD_SRC) + '"' + widget + ' style="border:1px solid var(--border);border-radius:12px;padding:12px 14px;margin:32px 0;background:var(--card, transparent)">' +
    eventTravelHeading(opts.name, ev.city) +
    disclosureHtml(disc) +
    prefilled +
    '<p style="font-size:.78rem;margin:8px 0"><a href="' + esc(kiwi) + '" target="_blank" rel="' + REL + '"' + trackAttrs(subs.flight, 'flight') + '>Search on Kiwi.com</a> (dates are not prefilled).</p>' +
    otherFlights +
    '<div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:8px">' + extraButtons(ev, subs, opts.slug || 'event') + '</div>' +
    (opts.hotelAlternativeHtml || hotelSlot(ev, subs.hotel, true)) +
    scriptTag(prefix) +
  '</section>';
}

/* Series hub (/events/<series>/): the evergreen page people land on from
 * search. It names the next confirmed edition, so it gets a compact travel
 * box for that edition: flights prefilled for its dates, the same partner
 * buttons as the edition page, and a link to the edition's full planner.
 * Same eligibility as the edition page; no hotel slot (no hotel programme
 * is approved). The hub has no #tp-travel section of its own, so the
 * flight button's no-JS href is the edition page's #tp-travel. */
function hubTravel(opts) {
  if (noTravel(opts && opts.slug, opts && opts.country, opts && opts.city)) return '';
  const ev = eligibleEvent(opts);
  if (!ev) return '';
  const page = String(opts.pageHref || '');
  if (!page) return '';
  const slug = opts.slug || 'event';
  const subs = subsFor('hub', slug);
  const prefix = opts.prefix || '';
  const disc = opts.disclosureHref || (prefix + 'affiliate-disclosure.html');
  return '<section class="tp-aff tp-aff-hub" data-tp-emerald="' + esc(EMERALD_SRC) + '" style="border:1px solid var(--border);border-radius:12px;padding:12px 14px;margin:24px 0;background:var(--card, transparent)">' +
    eventTravelHeading(opts.name, ev.city) +
    disclosureHtml(disc) +
    flightControls(ev, subs.flight, true, page + '#tp-travel') +
    '<div class="tp-aff-extras" style="display:flex;flex-wrap:wrap;gap:8px;margin-top:8px">' + extraButtons(ev, subs, slug) + '</div>' +
    '<p style="font-size:.82rem;margin:8px 0 0"><a href="' + esc(page) + '#tp-travel">Full travel planner for ' + esc(opts.name || 'this edition') + '</a></p>' +
    scriptTag(prefix) +
  '</section>';
}

function tripOffers(opts) {
  const slug = String(opts.slug || 'trip');
  const place = opts.place || 'a factory or site visit';
  const prefix = opts.prefix || '';
  const disc = opts.disclosureHref || (prefix + 'affiliate-disclosure.html');
  const subs = subsFor('trip', slug);
  const esimHref = shortHref('yesim', subs.esim) || shortHref('airalo', subs.esim);
  const parts = [];
  if (esimHref) {
    const name = esimHref === SHORT.airalo ? 'Airalo' : 'Yesim';
    parts.push(btn('Travel eSIM (' + name + ')', esimHref, subs.esim, 'esim'));
  }
  parts.push(btn('Flight delay compensation', clickUrl(AIRHELP.campaign_id, AIRHELP.promo_id, subs.airhelp), subs.airhelp, 'airhelp'));
  if (SHORT.kkday) parts.push(btn('Things to do (KKday)', shortHref('kkday', subs.activities), subs.activities, 'activities'));
  return '<section class="tp-aff" data-tp-emerald="' + esc(EMERALD_SRC) + '" style="border:1px solid var(--border);border-radius:12px;padding:12px 14px;margin:32px 0;background:var(--card, transparent)">' +
    '<p class="tp-aff-title" style="font-size:1.05rem;font-weight:700;margin:0 0 4px">Travel for ' + esc(place) + '</p>' +
    '<p style="font-size:.86rem;color:var(--text);margin:0 0 8px">For a factory acceptance test or a site visit. The provider sets the price.</p>' +
    disclosureHtml(disc) +
    '<div style="display:flex;flex-wrap:wrap;gap:8px">' + parts.join('') + '</div>' +
    scriptTag(prefix) +
  '</section>';
}

function stampStaticTrips() {
  STATIC_TRIPS.forEach(function (row) {
    if (!fs.existsSync(row.file)) return;
    const block = tripOffers(row);
    let html = fs.readFileSync(row.file, 'utf8');
    const re = /<section class="tp-aff"[\s\S]*?<\/section>/;
    if (re.test(html)) html = html.replace(re, block);
    else if (html.indexOf('</main>') >= 0) html = html.replace('</main>', block + '</main>');
    else if (html.indexOf('<footer') >= 0) html = html.replace('<footer', block + '\n<footer');
    else return;
    fs.writeFileSync(row.file, html);
  });
}

module.exports = {
  MARKER: MARKER,
  TRS: TRS,
  KIWI: KIWI,
  AIRHELP: AIRHELP,
  EMERALD_SRC: EMERALD_SRC,
  AVIASALES_WIDGET_EMBED: AVIASALES_WIDGET_EMBED,
  HOTEL_SLOT_ORDER: HOTEL_SLOT_ORDER,
  HOTEL_URL: HOTEL_URL,
  SHORT: SHORT,
  PER_EVENT_SHORT: PER_EVENT_SHORT,
  TRIP_KNOWLEDGE: TRIP_KNOWLEDGE,
  eventOffer: eventOffer,
  noTravel: noTravel,
  subId: subId,
  iataFor: iataFor,
  shiftIso: shiftIso,
  flightClickUrl: flightClickUrl,
  aviasalesFormUrl: aviasalesFormUrl,
  shortHref: shortHref,
  eventWidgets: eventWidgets,
  calendarLinks: calendarLinks,
  spotlightLinks: spotlightLinks,
  hubTravel: hubTravel,
  tripOffers: tripOffers,
  stampStaticTrips: stampStaticTrips,
  scriptTag: scriptTag,
};
