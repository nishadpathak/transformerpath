'use strict';
/* Answer-first AEO blocks for event edition pages and series hubs.
 *
 * Every fact comes from the edition record: dates only when the record
 * confirms them, venue/city/country only when recorded, and unpublished
 * programme/deadline/metric fields are labelled "Not yet published by
 * organiser" instead of being guessed. Prices are read from
 * lib/paid-listings.js config. Refund wording is conditional, never a
 * blanket guarantee. Nothing here sells tickets or certifies anything.
 */
const { PAYMENT_LINKS } = require('./paid-listings');
const { fmtDay, dateLine, nullText, MONTHS } = require('./event-display');
const { statsLineWithDerived } = require('./event-derived');

const UNPUBLISHED = nullText(); // 'Not yet published by organiser'

function esc(s) {
  return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;')
    .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
function collapse(s) { return String(s || '').replace(/\s+/g, ' ').trim(); }
function iso(d) { return /^\d{4}-\d{2}-\d{2}$/.test(String(d || '')); }
function price(key) {
  const row = PAYMENT_LINKS[key];
  return row && row.amountCents ? '$' + Math.round(row.amountCents / 100) : '';
}

/* '3–5 March 2027' / '30 March–2 April 2027' / '5 March 2027'. */
function longRange(start, end) {
  if (!iso(start)) return '';
  const ys = +start.slice(0, 4), ms = +start.slice(5, 7), ds = +start.slice(8, 10);
  const monS = MONTHS[ms - 1] || '';
  if (!monS) return '';
  if (!iso(end) || end === start) return ds + ' ' + monS + ' ' + ys;
  const ye = +end.slice(0, 4), me = +end.slice(5, 7), de = +end.slice(8, 10);
  const monE = MONTHS[me - 1] || '';
  if (!monE) return ds + ' ' + monS + ' ' + ys;
  if (ys === ye && ms === me) return ds + '\u2013' + de + ' ' + monS + ' ' + ys;
  if (ys === ye) return ds + ' ' + monS + '\u2013' + de + ' ' + monE + ' ' + ys;
  return ds + ' ' + monS + ' ' + ys + '\u2013' + de + ' ' + monE + ' ' + ye;
}

function isPastEdition(ev, today) {
  return !!(ev && iso(ev.end || ev.e) && (ev.end || ev.e) < today);
}
function isLiveEdition(ev, today) {
  return !!(ev && iso(ev.start || ev.s) && iso(ev.end || ev.e) &&
    (ev.start || ev.s) <= today && today <= (ev.end || ev.e));
}
function isOnline(ev) {
  if (!ev) return false;
  if (String(ev.type || '').toLowerCase() === 'webinar') return true;
  return /^online\b/i.test(collapse(ev.city || ev.c)) || /^online\b/i.test(collapse(ev.venue || ev.v));
}
function confirmedDates(ev) {
  return !!(ev && String(ev.date_status || '').toUpperCase() === 'CONFIRMED' && iso(ev.start || ev.s));
}

/* Completed / Live now / Scheduled / Projected — not confirmed /
 * Dates not yet published / Cancelled. Relative to the build day, so a
 * finished edition never reads as upcoming. */
function statusLabel(ev, today) {
  const status = String((ev && ev.date_status) || '').toUpperCase();
  if (status === 'CANCELLED') return 'Cancelled';
  if (isPastEdition(ev, today)) return 'Completed';
  if (isLiveEdition(ev, today) && confirmedDates(ev)) return 'Live now';
  if (confirmedDates(ev)) return 'Scheduled';
  if (status === 'PROJECTED') return 'Projected \u2014 not confirmed';
  return 'Dates not yet published';
}

function placeLine(ev) {
  if (isOnline(ev)) return 'online';
  const venue = collapse(ev.venue || ev.v);
  const city = collapse(ev.city || ev.c);
  const country = collapse(ev.country || ev.co);
  const bits = [];
  if (venue && !/\btb[ac]\b|to be (confirmed|announced)/i.test(venue)) bits.push(venue);
  if (city) bits.push(city);
  if (country && country.toLowerCase() !== city.toLowerCase()) bits.push(country);
  return bits.join(', ');
}

function checkedNote(ev) {
  const day = ev && (ev.source_checked_at || '');
  return iso(day) ? 'checked ' + fmtDay(day) : '';
}

/* Opening 1–2 sentences: name, dates, place, sourced status + check date,
 * non-certification. Past editions are completed, never upcoming. */
function editionLead(ev, today) {
  const name = collapse(ev.name || ev.n) || 'This event';
  const status = String(ev.date_status || '').toUpperCase();
  const place = placeLine(ev);
  const checked = checkedNote(ev);
  let first;
  if (status === 'CANCELLED') {
    first = name + ' is recorded as cancelled' +
      (checked ? ' (organiser listing ' + checked + ')' : '') + '.';
  } else if (confirmedDates(ev)) {
    const when = longRange(ev.start || ev.s, ev.end || ev.e);
    const verb = isPastEdition(ev, today) ? 'took place on' : (isLiveEdition(ev, today) ? 'is taking place on' : 'takes place on');
    first = name + ' ' + verb + ' ' + when +
      (place ? (place === 'online' ? ' online' : ' at ' + place) : '') +
      ', per the organiser listing' + (checked ? ' ' + checked : '') + '.';
    if (isPastEdition(ev, today)) first += ' This is a completed edition.';
  } else if (status === 'PROJECTED') {
    first = name + ' is projected for ' + dateLine(ev).replace(/^Expected /, '') +
      (place && place !== 'online' ? ' in ' + place : '') +
      '; the organiser has not confirmed these dates' + (checked ? ' (listing ' + checked + ')' : '') + '.';
  } else {
    first = 'Dates for ' + name + ' are ' + UNPUBLISHED.toLowerCase() +
      (place && place !== 'online' ? '; the recorded location is ' + place : '') +
      (checked ? ' (listing ' + checked + ')' : '') + '.';
  }
  /* Concluded editions are historical reference records: past-tense framing,
   * no booking prompt, and a pointer to the next edition / series hub. */
  const second = isPastEdition(ev, today) && status !== 'CANCELLED'
    ? 'This page is kept as a historical reference record for the concluded edition; ' +
      'it is informational and not a product certification. For current dates, see the ' +
      'next confirmed edition and the series hub linked below, and verify details ' +
      'directly with the organiser.'
    : 'This listing is informational and not a product certification; ' +
      'TransformerPath does not sell tickets for this event \u2014 verify dates, venue and ' +
      'registration directly with the organiser before booking.';
  return '<p class="lead"><strong>' + esc(first) + '</strong> ' + esc(second) + '</p>';
}

/* Question heading matched to edition state, so a concluded edition is
 * never framed as upcoming attendance. */
function editionHeading(ev, today) {
  const name = collapse(ev.name || ev.n) || 'this event';
  if (String(ev.date_status || '').toUpperCase() === 'CANCELLED') {
    return 'What is the status of ' + name + '?';
  }
  if (isPastEdition(ev, today)) return 'When and where was ' + name + ' held?';
  return 'When and where is ' + name + ' taking place?';
}

/* Earliest CONFIRMED edition that has not concluded, excluding self.
 * Projected/TBA editions are never presented as the next confirmed one. */
function nextConfirmedEdition(list, today, excludeId) {
  return (list || []).filter(function (ev) {
    return ev && ev.id !== excludeId && confirmedDates(ev) && !isPastEdition(ev, today);
  }).sort(byStartAsc)[0] || null;
}

function statsLine(ev) {
  const s = (ev && ev.stats) || {};
  const labels = { exhibitors: 'exhibitors', visitors: 'visitors', speakers: 'speakers', countries: 'countries', area_sqm: 'm\u00b2' };
  const bits = Object.keys(labels).map(function (k) {
    const cell = s[k];
    if (!cell || cell.value == null || cell.value === '') return '';
    return cell.value + ' ' + labels[k] + (cell.as_of_edition ? ' (edition ' + cell.as_of_edition + ')' : '');
  }).filter(Boolean);
  return bits.join(', ');
}

/* Confirmed vs still-pending table. A field with no recorded value reads
 * "Not yet published by organiser" in indexable HTML. */
function confirmedVsPending(ev, today, opts) {
  opts = opts || {};
  const name = collapse(ev.name || ev.n) || 'this event';
  const programme = Array.isArray(ev.programme) ? ev.programme.filter(Boolean) : [];
  const deadlines = Array.isArray(ev.deadlines) ? ev.deadlines.filter(function (d) { return d && d.date; }) : [];
  /* Recorded stats first; counts of exhibitors/speakers already listed
   * on the page fill the gaps (lib/event-derived.js) so the table never
   * claims "not yet published" for numbers the page itself prints. */
  const stats = statsLineWithDerived(ev, opts.directoryEntries);
  const rows = [
    ['Dates', confirmedDates(ev)
      ? longRange(ev.start || ev.s, ev.end || ev.e) + ' (' + statusLabel(ev, today).toLowerCase() + ')'
      : (String(ev.date_status || '').toUpperCase() === 'PROJECTED'
        ? dateLine(ev) + ' \u2014 ' + UNPUBLISHED.toLowerCase() + ' as confirmed dates'
        : UNPUBLISHED)],
    ['Venue', isOnline(ev) ? 'Online' : (collapse(ev.venue || ev.v) || UNPUBLISHED)],
    ['City / country', [collapse(ev.city || ev.c), collapse(ev.country || ev.co)].filter(Boolean).join(', ') || UNPUBLISHED],
    ['Organiser', collapse(ev.organiser || ev.organizer) || UNPUBLISHED],
    ['Programme / schedule', programme.length
      ? programme.map(function (p) { return collapse(p.title || p); }).filter(Boolean).join('; ')
      : 'Detailed programme ' + UNPUBLISHED.toLowerCase()],
    ['Deadlines', deadlines.length
      ? deadlines.map(function (d) { return collapse(String(d.kind || 'deadline').replace(/_/g, ' ')) + ': ' + (fmtDay(d.date) || d.date); }).join('; ')
      : UNPUBLISHED],
    ['Exhibitor / visitor / speaker counts', stats || UNPUBLISHED],
    ['Source checked', iso(ev.source_checked_at) ? fmtDay(ev.source_checked_at) : UNPUBLISHED]
  ];
  const concluded = isPastEdition(ev, today);
  return '<h2>' + (concluded
    ? 'What was recorded for this concluded edition?'
    : 'What details are confirmed vs. still pending from the organiser?') + '</h2>' +
    '<div style="overflow-x:auto"><table><thead><tr><th scope="col">Field</th>' +
    '<th scope="col">' + (concluded ? 'Recorded detail / status' : 'Confirmed detail / status') +
    ' for ' + esc(name) + '</th></tr></thead><tbody>' +
    rows.map(function (r) {
      return '<tr><th scope="row">' + esc(r[0]) + '</th><td>' + esc(r[1]) + '</td></tr>';
    }).join('') + '</tbody></table></div>';
}

const GUIDES = [
  ['Factory acceptance tests (IEC 60076-1 &amp; IEEE C57.12.90)', '/guides/factory-acceptance-tests/'],
  ['Dissolved-gas results', '/guides/dissolved-gas-analysis/'],
  ['Insulating liquid', '/guides/insulating-liquid-acceptance/'],
  ['Write the inquiry', '/guides/transformer-inquiry/'],
  ['Cooling and temperature rise (IEC vs. IEEE/ANSI)', '/guides/cooling-and-temperature-rise/']
];

const OFFER_NOTE = 'CSV files are dated snapshots, not a live feed. Refunds are conditional \u2014 a request may be made ' +
  'within 14 days if learning material was not substantially accessed, and delivered digital files may be ' +
  'non-refundable; this is not a blanket guarantee.';

function linkList(items) {
  return items.filter(Boolean).map(function (it) {
    return '<a href="' + esc(it[1]) + '" style="color:var(--accent)">' + it[0] + '</a>';
  }).join(' \u00b7 ');
}

function offerLinks() {
  return [
    ['Export tender records with Tenders CSV (' + price('csv_tenders') + ')', '/data.html#csv_tenders'],
    ['Data CSVs', '/data.html'],
    ['Learning (' + price('learning') + ')', '/learn.html'],
    ['Engineering Pro (' + price('engineering_pro') + ')', '/pricing.html'],
    ['Post on the free RFQ Board', '/rfq.html']
  ];
}

/* Country hub (only when the caller verified it exists), series, guides,
 * directory and offers. Featured placement rules stay transparent. */
function relatedBlock(ev, opts) {
  opts = opts || {};
  const name = collapse(ev.name || ev.n) || 'this event';
  const market = opts.marketHref
    ? [esc(opts.marketName || 'Country') + ' market hub', opts.marketHref] : null;
  const series = opts.seriesSlug
    ? ['All ' + esc(opts.seriesName || 'series') + ' editions', '/events/' + opts.seriesSlug + '/'] : null;
  const featured = 'Featured Event (' + price('featured_event') + ') placement is shown only after review' +
    (opts.online ? '.' : '; Featured Exhibitor is planned at ' + price('featured_exhibitor') + ' and checkout is not open.');
  /* Concluded edition: link the next CONFIRMED edition directly (never a
   * projected/TBA guess), flag a recorded venue change, and say plainly
   * when no next edition is confirmed yet. */
  let nextHtml = '';
  if (opts.today && isPastEdition(ev, opts.today)) {
    const nxt = opts.nextEdition || null;
    if (nxt && nxt.id) {
      const nxtPlace = placeLine(nxt);
      const thisVenue = collapse(ev.venue || ev.v);
      const nxtVenue = collapse(nxt.venue || nxt.v);
      const venueNote = thisVenue && nxtVenue &&
        thisVenue.toLowerCase() !== nxtVenue.toLowerCase()
        ? ' The recorded venue differs from this edition (' + esc(thisVenue) +
          ' \u2192 ' + esc(nxtVenue) + '); verify the current venue with the organiser.'
        : '';
      nextHtml = '<p><strong>Next confirmed edition:</strong> <a href="/events/' + esc(nxt.id) +
        '/" style="color:var(--accent)">' + esc(collapse(nxt.name || nxt.n)) + '</a> \u2014 ' +
        esc(longRange(nxt.start || nxt.s, nxt.end || nxt.e)) +
        (nxtPlace ? ' at ' + esc(nxtPlace) : '') + '.' + venueNote + '</p>';
    } else {
      nextHtml = '<p><strong>Next edition:</strong> no next confirmed edition is currently ' +
        'recorded for this series \u2014 see the series hub above for tracked editions, and ' +
        'check with the organiser for announcements.</p>';
    }
  }
  return '<h2>Which TransformerPath markets, guides, and tools connect to this event?</h2>' +
    nextHtml +
    '<p><strong>Markets &amp; directory:</strong> ' + linkList([
      market, series,
      ['All transformer industry events', '/events.html'],
      ['Manufacturers directory', '/manufacturers.html'],
      ['Components', '/components.html'],
      ['Testing labs', '/laboratories.html'],
      ['Rental &amp; emergency providers', '/rental-emergency.html'],
      ['3D Explorer', '/power3d.html']
    ]) + '.</p>' +
    '<p><strong>Practical guides:</strong> ' + linkList(GUIDES) + '.</p>' +
    '<p><strong>Exports, learning &amp; RFQ:</strong> ' + linkList(offerLinks()) + '. ' + esc(OFFER_NOTE) + '</p>' +
    '<p>' + esc(featured) + ' Event listings are informational reference only \u2014 not a product ' +
    'certification, regulatory approval, or engineering sign-off.</p>';
}

function editionBlock(ev, today, opts) {
  opts = Object.assign({}, opts, { today: today });
  return '<h2>' + esc(editionHeading(ev, today)) + '</h2>' +
    editionLead(ev, today) +
    confirmedVsPending(ev, today) +
    relatedBlock(ev, opts);
}

/* ---- Series hub ---- */

function byStartAsc(a, b) { return String(a.start || a.s || '').localeCompare(String(b.start || b.s || '')); }

function nextEdition(list, today) {
  const upcoming = (list || []).filter(function (ev) { return !isPastEdition(ev, today); });
  return upcoming.filter(confirmedDates).sort(byStartAsc)[0] ||
    upcoming.filter(function (ev) { return iso(ev.start || ev.s); }).sort(byStartAsc)[0] ||
    upcoming[0] || null;
}

function seriesMetaDescription(seriesName, list) {
  let s = 'Tracked editions of ' + collapse(seriesName) + ' on TransformerPath: scheduled dates, ' +
    'cities and venues where recorded, related markets, guides, and sourcing tools.';
  if (s.length > 155) {
    s = 'Tracked editions of ' + collapse(seriesName) + ': dates, cities and venues where recorded, ' +
      'related markets, guides, and sourcing tools on TransformerPath.';
  }
  if (s.length > 160) s = s.slice(0, 157).replace(/\s+\S*$/, '') + '\u2026';
  return s;
}

function editionRow(ev, today) {
  const place = placeLine(ev);
  const summaries = (ev.intel_links || []).map(function (id) {
    return ' \u00b7 <a href="/events/' + esc(id) + '/summary/">post-event summary</a>';
  }).join('');
  return '<tr><th scope="row"><a href="/events/' + esc(ev.id) + '/">' + esc(ev.name || ev.n) + '</a>' + summaries + '</th>' +
    '<td>' + esc(confirmedDates(ev) ? longRange(ev.start || ev.s, ev.end || ev.e) : dateLine(ev)) + '</td>' +
    '<td>' + esc(place || UNPUBLISHED) + '</td>' +
    '<td>' + esc(statusLabel(ev, today)) + '</td></tr>';
}

function editionsTable(list, today) {
  const upcoming = list.filter(function (ev) { return !isPastEdition(ev, today); }).sort(byStartAsc);
  const past = list.filter(function (ev) { return isPastEdition(ev, today); })
    .sort(function (a, b) { return byStartAsc(b, a); });
  function table(title, rows) {
    if (!rows.length) return '';
    return '<h3>' + esc(title) + '</h3><div style="overflow-x:auto"><table><thead><tr>' +
      '<th scope="col">Edition</th><th scope="col">Recorded dates</th>' +
      '<th scope="col">Recorded location</th><th scope="col">Status</th></tr></thead><tbody>' +
      rows.map(function (ev) { return editionRow(ev, today); }).join('') + '</tbody></table></div>';
  }
  return table('Upcoming and scheduled editions', upcoming) + table('Past editions', past);
}

/* Answer-first series summary + tracked editions + related links.
 * opts.marketHref/marketName are verified by the caller from the next
 * edition's recorded market, when one exists. */
function seriesBlock(seriesName, list, today, opts) {
  opts = opts || {};
  const editions = list || [];
  const nxt = nextEdition(editions, today);
  const pastCount = editions.filter(function (ev) { return isPastEdition(ev, today); }).length;
  let lead;
  if (nxt && confirmedDates(nxt)) {
    lead = collapse(seriesName) + ' is a transformer industry event series tracked on TransformerPath; ' +
      'the next scheduled edition is ' + collapse(nxt.name || nxt.n) + ' on ' +
      longRange(nxt.start || nxt.s, nxt.end || nxt.e) +
      (placeLine(nxt) ? ' at ' + placeLine(nxt) : '') + '.';
  } else if (nxt) {
    lead = collapse(seriesName) + ' is a transformer industry event series tracked on TransformerPath; ' +
      'the next recorded edition is ' + collapse(nxt.name || nxt.n) + ' (' + dateLine(nxt).toLowerCase() + ').';
  } else {
    lead = collapse(seriesName) + ' is a transformer industry event series tracked on TransformerPath, ' +
      'with no upcoming edition currently recorded.';
  }
  lead += ' Each edition has its own page with recorded dates and location' +
    (pastCount ? ', and ' + pastCount + ' completed edition' + (pastCount === 1 ? ' is' : 's are') + ' archived below' : '') +
    '. Always confirm dates, venue, registration and programme directly with the organiser before booking.';
  const market = opts.marketHref
    ? [esc(opts.marketName || 'Country') + ' market hub', opts.marketHref] : null;
  return '<p class="lead"><strong>' + esc(lead) + '</strong> Sourced event series hub \u00b7 ' +
    'dates and venues reflect values stored per edition \u00b7 not a product certification.</p>' +
    '<h2>Tracked editions</h2>' + editionsTable(editions, today) +
    '<h2>Related markets, guides &amp; TransformerPath tools</h2>' +
    '<p><strong>Markets &amp; directory:</strong> ' + linkList([
      market,
      ['All transformer industry events', '/events.html'],
      ['Manufacturers directory', '/manufacturers.html'],
      ['Components', '/components.html']
    ]) + '.</p>' +
    '<p><strong>Practical guides:</strong> ' + linkList(GUIDES) + '.</p>' +
    '<p><strong>Exports, learning &amp; RFQ:</strong> ' + linkList(offerLinks()) + '. ' + esc(OFFER_NOTE) + '</p>' +
    '<p>Event listings on TransformerPath are informational reference only \u2014 not a product ' +
    'certification, regulatory approval, or engineering sign-off.</p>';
}

module.exports = {
  UNPUBLISHED: UNPUBLISHED,
  longRange: longRange,
  isPastEdition: isPastEdition,
  isLiveEdition: isLiveEdition,
  statusLabel: statusLabel,
  placeLine: placeLine,
  editionLead: editionLead,
  editionHeading: editionHeading,
  nextConfirmedEdition: nextConfirmedEdition,
  confirmedVsPending: confirmedVsPending,
  relatedBlock: relatedBlock,
  editionBlock: editionBlock,
  nextEdition: nextEdition,
  seriesMetaDescription: seriesMetaDescription,
  seriesBlock: seriesBlock,
  price: price
};
