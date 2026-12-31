/* JSON-LD builders and validators for the public site.
 *
 * Facts come from the caller. This module does not invent addresses, ratings,
 * reviews, authors, or dates. LocalBusiness is used only when the caller
 * passes a sourced street address and does not ask for an Organization.
 * Organization JSON-LD never includes streetAddress.
 */
'use strict';

const { statedPlace } = require('./stated-place');
const { resolveCountry } = require('./country-codes');
const ORIGIN = 'https://transformerpath.com';
const SCHEDULED = { CONFIRMED_UPCOMING: 1, LIVE: 1, COMPLETED: 1 };

function graph(nodes) {
  return { '@context': 'https://schema.org', '@graph': nodes.filter(Boolean) };
}

function siteNodes() {
  return [
    {
      '@type': 'Organization',
      '@id': ORIGIN + '/#organization',
      name: 'TransformerPath',
      url: ORIGIN + '/',
      email: 'hello@transformerpath.com',
      description: 'Independent directory and intelligence platform for the transformer industry. Informational and educational reference only — not a transformer factory or buyer, and not a product certification.',
      logo: { '@type': 'ImageObject', url: ORIGIN + '/brand/logo-1024.png', width: 1024, height: 1024 },
      sameAs: ['https://www.linkedin.com/in/transformerpath-t-9bb2b9430/', 'https://x.com/transformerpath', 'https://www.facebook.com/profile.php?id=61597597895899', 'https://www.instagram.com/transformer.path/', 'https://www.quora.com/profile/TransformerPath', 'https://www.youtube.com/@TransformerPath']
    },
    {
      '@type': 'WebSite',
      '@id': ORIGIN + '/#website',
      name: 'TransformerPath',
      url: ORIGIN + '/',
      publisher: { '@id': ORIGIN + '/#organization' }
    }
  ];
}

/* Homepage OfferCatalog: prices read from the payment config so schema can
 * never drift from checkout. URLs are the real routes (data.html anchor for
 * the CSV, pricing.html for plans) — supplied /pricing does not exist.
 * Refund wording is the conditional Terms wording, never a blanket policy. */
function offerCatalogNode() {
  const links = require('./paid-listings').PAYMENT_LINKS;
  function offer(key, name, url, description) {
    const cents = links[key] && links[key].amountCents;
    if (!cents) return null;
    return {
      '@type': 'Offer',
      name: name,
      price: String(cents / 100),
      priceCurrency: 'USD',
      availability: 'https://schema.org/InStock',
      url: url,
      description: description
    };
  }
  const items = [
    offer('csv_tenders', 'Tenders CSV', ORIGIN + '/data.html#csv_tenders',
      'Dated CSV snapshot of tracked transformer tenders. One-time checkout, no auto-renewal. Refund requests within 14 days are handled under the Terms (conditions apply; delivered digital files may be non-refundable), not a blanket guarantee.'),
    offer('learning', 'Learning (12 months access)', ORIGIN + '/pricing.html#engineers',
      '27-chapter design course, 11 interactive 3D models and live IEC 60076 design calculator. 12 months access, single payment, no auto-renewal. Refund requests within 14 days are handled under the Terms (conditions apply), not a blanket guarantee. Educational reference, not a product certification.'),
    offer('engineering_pro', 'Engineering Pro', ORIGIN + '/pricing.html#engineers',
      'Expanded engineering and design workflows on top of Learning. 12 months access, single payment, no auto-renewal. Refund requests within 14 days are handled under the Terms (conditions apply), not a blanket guarantee. Informational reference, not a product certification.')
  ].filter(Boolean);
  return {
    '@type': 'OfferCatalog',
    '@id': ORIGIN + '/#offer-catalog',
    name: 'TransformerPath Datasets, Courses & Engineering Plans',
    url: ORIGIN + '/pricing.html',
    itemListElement: items
  };
}

function breadcrumbNode(pageUrl, crumbs) {
  return {
    '@type': 'BreadcrumbList',
    '@id': pageUrl + '#breadcrumb',
    itemListElement: crumbs.map(function (c, i) {
      return { '@type': 'ListItem', position: i + 1, name: c.name, item: c.item };
    })
  };
}

function dropEmpty(obj) {
  Object.keys(obj).forEach(function (k) {
    if (obj[k] == null || obj[k] === '') delete obj[k];
  });
  return obj;
}

/* ISO 3166-1 alpha-2 when the stated country resolves; otherwise the stated
 * name itself. A regional label (GCC, SIEPAC) is not a country and is omitted
 * rather than coded. Nothing is inferred from a city or a website. */
function countryCode(raw) {
  const name = statedPlace(raw);
  if (!name) return '';
  const resolved = resolveCountry(name);
  if (resolved && resolved.iso) return resolved.iso;
  if (resolved && resolved.regional) return '';
  return name;
}

function websiteNode() {
  return { '@type': 'WebSite', name: 'TransformerPath', url: ORIGIN + '/' };
}

function validDay(v) {
  const day = String(v || '').slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return '';
  const d = new Date(day + 'T00:00:00Z');
  return (!isNaN(d) && d.toISOString().slice(0, 10) === day) ? day : '';
}

/**
 * Directory or manufacturer entry.
 * City, region and country are included only when the caller supplies them.
 * A dash or blank cell is missing and is left off the address. A sourced
 * street is emitted only on LocalBusiness. Organization JSON-LD keeps a
 * real city and country and omits streetAddress.
 */
function entryNode(pageUrl, rec) {
  const publishAsOrganization = !rec.street || !!rec.asOrganization;
  const address = dropEmpty({
    '@type': 'PostalAddress',
    streetAddress: publishAsOrganization ? undefined : statedPlace(rec.street),
    addressLocality: statedPlace(rec.city) || undefined,
    addressRegion: statedPlace(rec.region) || undefined,
    addressCountry: countryCode(rec.country) || undefined
  });
  const node = dropEmpty({
    '@type': publishAsOrganization ? 'Organization' : 'LocalBusiness',
    '@id': pageUrl + '#entry',
    name: rec.name,
    url: pageUrl,
    sameAs: rec.website ? [rec.website] : undefined,
    isPartOf: websiteNode(),
    mainEntityOfPage: pageUrl,
    description: rec.description || undefined,
    email: rec.email || undefined,
    logo: rec.logo || undefined
  });
  if (address.addressLocality || address.addressRegion || address.addressCountry || address.streetAddress) {
    node.address = address;
  }
  if (rec.parent && rec.parent.name) {
    node.parentOrganization = dropEmpty({
      '@type': 'Organization',
      name: rec.parent.name,
      url: rec.parent.url || undefined
    });
  }
  return node;
}

/** ItemList of directory entries. Each item is an Organization with the facts passed in. */
function itemListNode(pageUrl, name, entries) {
  const list = (entries || []).filter(function (e) { return e && e.name && e.url; });
  return {
    '@type': 'ItemList',
    '@id': pageUrl + '#list',
    name: name,
    numberOfItems: list.length,
    itemListElement: list.map(function (e, i) {
      return {
        '@type': 'ListItem',
        position: i + 1,
        item: dropEmpty({
          '@type': 'Organization',
          name: e.name,
          url: e.url,
          address: countryCode(e.country) ? { '@type': 'PostalAddress', addressCountry: countryCode(e.country) } : undefined
        })
      };
    })
  };
}

const STATUS_URL = {
  CONFIRMED_UPCOMING: 'https://schema.org/EventScheduled',
  LIVE: 'https://schema.org/EventScheduled',
  POSTPONED: 'https://schema.org/EventPostponed',
  CANCELLED: 'https://schema.org/EventCancelled'
};

const UPCOMING_STATUS = { CONFIRMED_UPCOMING: 1, LIVE: 1 };

/* A calendar date plus an IANA zone already on the record. Noon UTC is only
 * used to read that zone's offset, so the clock time is not published. */
function zoneOffset(day, tz) {
  if (!tz || !/^\d{4}-\d{2}-\d{2}$/.test(String(day || ''))) return '';
  let name = '';
  try {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: tz,
      timeZoneName: 'longOffset',
      hour: '2-digit'
    }).formatToParts(new Date(day + 'T12:00:00Z'));
    parts.forEach(function (p) { if (p.type === 'timeZoneName') name = p.value; });
  } catch (e) {
    return '';
  }
  const m = String(name).match(/GMT([+-])(\d{1,2})(?::(\d{2}))?/i);
  if (!m) return '';
  return m[1] + String(m[2]).padStart(2, '0') + ':' + (m[3] || '00');
}

function zonedDate(day, tz) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(day || ''))) return '';
  return day; /* date-only: date+offset without time is invalid ISO 8601 */
}

function venueIsReal(venue) {
  if (!venue) return false;
  if (/^online\b/i.test(String(venue).trim())) return false;
  return !/\btbd\b|\btbc\b|\btba\b|to be confirmed|to be announced|venue tbc/i.test(venue);
}

/* A webinar, or a record whose city or venue is already "Online". */
function isOnlineEvent(ev) {
  ev = ev || {};
  if (String(ev.type || '').toLowerCase() === 'webinar') return true;
  if (/^online\b/i.test(String(ev.city || '').trim())) return true;
  if (/^online\b/i.test(String(ev.venue || '').trim())) return true;
  return false;
}

const CLOCK_ZONE = {
  utc: '+00:00',
  cet: '+01:00',
  cest: '+02:00',
  gst: '+04:00',
  cst: '-06:00',
  cdt: '-05:00',
  est: '-05:00',
  edt: '-04:00',
  pst: '-08:00',
  pdt: '-07:00'
};

/* Clock times already written on the record. Nothing is inferred from a city. */
function clocksIn(text) {
  const re = /(\d{1,2}):(\d{2})\s*(a\.?m\.?|p\.?m\.?)?\s*(gmt\s*([+-])(\d{1,2})(?::(\d{2}))?|utc|cet|cest|gst|cst|cdt|est|edt|pst|pdt)/ig;
  const hits = [];
  let m;
  while ((m = re.exec(String(text || '')))) {
    let hour = Number(m[1]);
    const minute = m[2];
    const ap = String(m[3] || '').replace(/\./g, '').toLowerCase();
    if (ap === 'pm' && hour < 12) hour += 12;
    if (ap === 'am' && hour === 12) hour = 0;
    if (hour > 23) continue;
    let off = '';
    if (m[5]) off = m[5] + String(m[6]).padStart(2, '0') + ':' + (m[7] || '00');
    else off = CLOCK_ZONE[String(m[4] || '').toLowerCase()] || '';
    if (!off) continue;
    hits.push({
      hh: String(hour).padStart(2, '0'),
      mm: minute,
      off: off
    });
  }
  return hits;
}

function stampClock(day, clock) {
  if (!clock || !/^\d{4}-\d{2}-\d{2}$/.test(String(day || ''))) return '';
  return day + 'T' + clock.hh + ':' + clock.mm + ':00' + clock.off;
}

/* First clock is the start. A later clock is the end only when the record
 * has a different end date, so parenthetical equivalents of one moment
 * (14:00 CET / 13:00 UTC) are not turned into an earlier end. */
function datedWithClocks(start, end, text, tz) {
  const clocks = clocksIn(text);
  if (!clocks.length) {
    return {
      start: zonedDate(start, tz),
      end: end && /^\d{4}-\d{2}-\d{2}$/.test(end) ? zonedDate(end, tz) : ''
    };
  }
  const startAt = stampClock(start, clocks[0]);
  let endAt = '';
  if (end && /^\d{4}-\d{2}-\d{2}$/.test(end) && end !== start && clocks.length > 1) {
    endAt = stampClock(end, clocks[clocks.length - 1]);
  }
  return { start: startAt, end: endAt };
}

function httpUrl(url) {
  const u = String(url || '').trim();
  return /^https?:\/\//i.test(u) ? u : '';
}

/** A real event image. The site brand graphic is not an event image. */
function realEventImage(url) {
  const u = httpUrl(url);
  if (!u) return '';
  if (/\/brand\/og-image\.png(?:$|\?)/i.test(u)) return '';
  if (/\/brand\/favicon/i.test(u)) return '';
  if (/transformerpath\.com\/brand\//i.test(u)) return '';
  return u;
}

/**
 * Event node. Firm dates are emitted only for confirmed statuses
 * (CONFIRMED_UPCOMING, LIVE, COMPLETED) that also have a real start date
 * and a real place. EventScheduled is only for an upcoming or live event.
 * A completed event keeps its dates and is not marked as upcoming.
 * A recorded IANA timezone is written on the date. A missing timezone,
 * organizer, image or offer is omitted. streetAddress is set only when the
 * caller passes a street already on the record.
 */
function eventNode(pageUrl, ev) {
  ev = ev || {};
  /* A series hub is not one occurrence. It has no single start date or venue. */
  if (ev.seriesHub) {
    return dropEmpty({
      '@type': 'CollectionPage',
      '@id': pageUrl + '#series',
      name: ev.name,
      description: ev.description || undefined,
      url: pageUrl
    });
  }
  const scheduled = !!(SCHEDULED[ev.status] && ev.start && /^\d{4}-\d{2}-\d{2}$/.test(ev.start));
  const upcoming = !!(UPCOMING_STATUS[ev.status]);
  const online = isOnlineEvent(ev);
  const placeBits = dropEmpty({
    streetAddress: !online && ev.street ? ev.street : undefined,
    addressLocality: !online && ev.city ? ev.city : undefined,
    addressCountry: !online && (ev.countryCode || ev.country) ? (countryCode(ev.countryCode || ev.country) || undefined) : undefined
  });
  const hasAddress = !!(placeBits.addressLocality || placeBits.addressCountry);
  const realVenue = !online && venueIsReal(ev.venue);
  const hasPlace = hasAddress || realVenue;
  const node = dropEmpty({
    '@type': 'Event',
    '@id': pageUrl + '#event',
    name: ev.name,
    description: ev.description || undefined,
    url: pageUrl
  });
  if (hasPlace) {
    const place = { '@type': 'Place' };
    if (realVenue) place.name = ev.venue;
    if (hasAddress) place.address = Object.assign({ '@type': 'PostalAddress' }, placeBits);
    node.location = place;
  }
  if (ev.series && ev.series.name && httpUrl(ev.series.url)) {
    node.isPartOf = { '@type': 'EventSeries', name: String(ev.series.name), url: httpUrl(ev.series.url) };
  }
  const official = httpUrl(ev.officialUrl || ev.official_url || '');
  const tz = String(ev.tz || ev.timezone || '').trim();
  const when = datedWithClocks(ev.start, ev.end, [ev.venue, ev.description].filter(Boolean).join(' '), tz);
  if (scheduled && online && official) {
    node.eventAttendanceMode = 'https://schema.org/OnlineEventAttendanceMode';
    /* A series hub names the session without claiming its clock time. */
    if (upcoming && !ev.omitDates) node.eventStatus = 'https://schema.org/EventScheduled';
    if (!ev.omitDates) {
      if (when.start) node.startDate = when.start;
      if (when.end) node.endDate = when.end;
    }
    node.location = { '@type': 'VirtualLocation', url: official };
  } else if (scheduled && hasPlace) {
    node.eventAttendanceMode = 'https://schema.org/OfflineEventAttendanceMode';
    if (upcoming) node.eventStatus = 'https://schema.org/EventScheduled';
    if (when.start) node.startDate = when.start;
    if (when.end) node.endDate = when.end;
  } else if (STATUS_URL[ev.status] && !UPCOMING_STATUS[ev.status]) {
    node.eventStatus = STATUS_URL[ev.status];
  }
  applyRecordedClocks(node, ev, tz);
  const organizers = Array.isArray(ev.organizers) ? ev.organizers.map(function (name) {
    return String(name || '').trim();
  }).filter(Boolean) : [];
  if (organizers.length) {
    node.organizer = organizers.map(function (name) {
      return { '@type': 'Organization', name: name };
    });
  } else {
    const org = String(ev.organizer || ev.organiser || '').trim();
    if (org) node.organizer = { '@type': 'Organization', name: org };
  }
  if (ev.sponsor) node.sponsor = { '@type': 'Organization', name: String(ev.sponsor) };
  /* Organiser-published speakers only; mirrors the visible Speakers list. */
  const speakers = Array.isArray(ev.speakers) ? ev.speakers.filter(function (s) { return s && s.name; }) : [];
  if (speakers.length) {
    node.performer = speakers.map(function (s) {
      return dropEmpty({
        '@type': 'Person',
        name: String(s.name),
        jobTitle: s.role ? String(s.role) : undefined,
        affiliation: s.company ? { '@type': 'Organization', name: String(s.company) } : undefined
      });
    });
  }
  const image = realEventImage(ev.image || ev.image_url || '');
  if (image) node.image = image;
  if (ev.offer && httpUrl(ev.offer.url)) {
    node.offers = dropEmpty({
      '@type': 'Offer',
      name: ev.offer.name,
      price: ev.offer.price,
      priceCurrency: ev.offer.priceCurrency,
      availability: ev.offer.availability,
      url: httpUrl(ev.offer.url)
    });
  } else {
    const offers = eventOffers(ev, official);
    if (offers) node.offers = offers;
  }
  return eventOrListing(pageUrl, node);
}

/* Google reads an Event without startDate or location as an invalid item and
 * reports it as an error in Search Console. A page whose dates or place are not
 * confirmed is still a page about that event, so it is described as a WebPage
 * that is about the event. Nothing is guessed to make it an Event. */
function eventOrListing(pageUrl, node) {
  if (node.startDate && node.location) return node;
  return dropEmpty({
    '@type': 'WebPage',
    '@id': pageUrl + '#webpage',
    name: node.name,
    description: node.description,
    url: pageUrl,
    about: node.name ? { '@type': 'Thing', name: node.name } : undefined
  });
}

/* A caller-supplied opening and closing clock replaces the date-only stamp.
 * Events without those clocks keep the date the block above already wrote. */
function applyRecordedClocks(node, ev, tz) {
  if (!tz) return;
  if (node.startDate && /^\d{2}:\d{2}$/.test(String(ev.startClock || ''))) {
    const day = String(ev.start || node.startDate).slice(0, 10);
    const off = zoneOffset(day, tz);
    if (off) node.startDate = day + 'T' + ev.startClock + ':00' + off;
  }
  if (node.endDate && /^\d{2}:\d{2}$/.test(String(ev.endClock || ''))) {
    const day = String(ev.end || node.endDate).slice(0, 10);
    const off = zoneOffset(day, tz);
    if (off) node.endDate = day + 'T' + ev.endClock + ':00' + off;
  }
}

/**
 * The conference page stays an Offer whose url is the official site.
 * A sourced call-for-papers date is a second Offer: name describes the
 * call, url is the official call page, and validThrough is that deadline.
 * A date with no http source is omitted. Nothing else is invented.
 */
function paperDeadlineOffer(ev) {
  const list = Array.isArray(ev && ev.deadlines) ? ev.deadlines : [];
  const paper = list.find(function (d) {
    return d && d.kind === 'call_for_papers' && /^\d{4}-\d{2}-\d{2}$/.test(String(d.date || ''));
  });
  if (!paper) return null;
  const url = httpUrl(paper.source_url || paper.url || '');
  if (!url) return null;
  const offer = {
    '@type': 'Offer',
    name: 'Call for papers',
    url: url,
    validThrough: String(paper.date).slice(0, 10)
  };
  const note = String(paper.note || '').trim();
  if (note) offer.description = note;
  return offer;
}

function eventOffers(ev, official) {
  const offers = [];
  if (official) offers.push({ '@type': 'Offer', url: official });
  const paper = paperDeadlineOffer(ev);
  if (paper) offers.push(paper);
  if (!offers.length) return null;
  return offers.length === 1 ? offers[0] : offers;
}

/** Structural checks for an Event node. Returns a list of problems. */
function validateEventNode(node) {
  const errors = [];
  if (!node || node['@type'] !== 'Event') {
    errors.push('missing Event');
    return errors;
  }
  if (!node.name) errors.push('missing name');
  if (!node.startDate) errors.push('missing startDate');
  if (!node.location) errors.push('missing location');
  if (node.location) {
    const loc = node.location;
    if (loc['@type'] === 'Place') {
      if (loc.address) {
        if (loc.address['@type'] !== 'PostalAddress') errors.push('location address is not PostalAddress');
        if (loc.address.streetAddress != null && typeof loc.address.streetAddress !== 'string') {
          errors.push('streetAddress is not text');
        }
      }
    } else if (loc['@type'] === 'VirtualLocation') {
      if (!httpUrl(loc.url)) errors.push('VirtualLocation missing url');
    } else errors.push('location type ' + loc['@type']);
  }
  const dateRe = /^\d{4}-\d{2}-\d{2}(?:T\d{2}:\d{2}:\d{2}[+-]\d{2}:\d{2})?$/;
  if (node.startDate && !dateRe.test(node.startDate)) errors.push('startDate is not a date');
  if (node.endDate && !dateRe.test(node.endDate)) errors.push('endDate is not a date');
  if (node.startDate && node.endDate && node.endDate < node.startDate) errors.push('endDate before startDate');
  if (node.organizer) {
    const organizers = Array.isArray(node.organizer) ? node.organizer : [node.organizer];
    if (!organizers.length || organizers.some(function (org) {
      return !org || org['@type'] !== 'Organization' || !org.name;
    })) errors.push('organizer is not an Organization');
  }
  if (node.eventAttendanceMode && String(node.eventAttendanceMode).indexOf('https://schema.org/') !== 0) {
    errors.push('eventAttendanceMode');
  }
  /* EventStatusType has exactly five members. There is no EventCompleted:
   * EventScheduled covers "is taking place or has taken place", so a
   * concluded edition keeps its past dates and omits eventStatus rather
   * than emitting an invalid value. */
  const EVENT_STATUS = {
    'https://schema.org/EventScheduled': 1,
    'https://schema.org/EventCancelled': 1,
    'https://schema.org/EventPostponed': 1,
    'https://schema.org/EventRescheduled': 1,
    'https://schema.org/EventMovedOnline': 1
  };
  if (node.eventStatus && !EVENT_STATUS[node.eventStatus]) {
    errors.push('eventStatus not in EventStatusType: ' + node.eventStatus);
  }
  if (node.image && !realEventImage(node.image)) errors.push('image is not a real event image');
  if (node.offers) {
    const offers = Array.isArray(node.offers) ? node.offers : [node.offers];
    if (!offers.length) errors.push('offers.url');
    offers.forEach(function (offer) {
      if (!offer || offer['@type'] !== 'Offer' || !httpUrl(offer.url)) errors.push('offers.url');
      if (offer && offer.validThrough && !/^\d{4}-\d{2}-\d{2}/.test(String(offer.validThrough))) {
        errors.push('offers.validThrough');
      }
    });
  }
  const withoutStreet = JSON.parse(JSON.stringify(node));
  if (withoutStreet.location && withoutStreet.location.address) delete withoutStreet.location.address.streetAddress;
  if (JSON.stringify(withoutStreet).indexOf('streetAddress') !== -1) errors.push('streetAddress present');
  return errors;
}

function newsArticleNode(pageUrl, item) {
  if (!item || !item.headline || !validDay(item.datePublished) || !item.publisher) return null;
  /* TransformerPath authors and publishes every Intel item. The source
   * outlet (item.publisher) is provenance only: it is carried as
   * citation/isBasedOn and is never emitted as author or publisher, so
   * answer engines attribute the item to TransformerPath. The
   * !item.publisher guard stays: an item with no sourced outlet on
   * record is not emitted. A named byline stays visible on the page;
   * schema authorship is the brand. */
  const brandRef = { '@id': ORIGIN + '/#organization' };
  const node = {
    '@type': 'NewsArticle',
    '@id': pageUrl + '#' + item.id,
    /* The article's own canonical URL: the item's permanent page when the
     * caller supplies one (item.pageUrl, resolved by the catalog from the
     * same selection that builds /intel/YYYY/MM/<slug>/), else the page
     * carrying the node — which for an item page is the article itself. */
    url: httpUrl(item.pageUrl) || pageUrl,
    headline: item.headline,
    datePublished: validDay(item.datePublished),
    /* No per-item photograph is on record for Intel items; the image is
     * the brand og-image, the same default build-seo-pass.js stamps as
     * the page's og:image. */
    image: ORIGIN + '/brand/og-image.png',
    mainEntityOfPage: pageUrl + '#' + item.id,
    isPartOf: websiteNode(),
    author: brandRef,
    publisher: brandRef,
    articleSection: 'Transformer industry intelligence'
  };
  if (item.description) node.description = item.description;
  /* dateModified is always emitted alongside datePublished. The preferred
   * value is the item's source-checked date (tp-intel-checked meta). Most
   * register records carry no checked date, so fall back to datePublished:
   * an item never revised since publication was last modified on its
   * publication date. A checked date earlier than publication is a data
   * error and is never emitted (dateModified must not precede
   * datePublished). */
  const checkedDay = validDay(item.dateModified);
  node.dateModified = (checkedDay && checkedDay >= node.datePublished) ? checkedDay : node.datePublished;
  if (item.sourceUrl) {
    node.isBasedOn = item.sourceUrl;
    node.citation = item.sourceUrl;
  }
  return node;
}

/* Article for a TransformerPath tender/intel record page. Dates are emitted
 * only when the record carries a real sourced day: datePublished is the
 * notice publication date, dateModified the last-verified date. A deadline
 * is never dressed up as a publication date, and an undated record simply
 * has no date fields. Author/publisher are the brand, never a person. */
function articleNode(pageUrl, item) {
  if (!item || !item.headline) return null;
  const brand = { '@type': 'Organization', name: 'TransformerPath', url: ORIGIN + '/' };
  const node = dropEmpty({
    '@type': 'Article',
    '@id': pageUrl + '#article',
    headline: item.headline,
    description: item.description ? (item.description.replace(/\.*$/, '') + '. Informational reference only — not a product certification.') : undefined,
    url: pageUrl,
    mainEntityOfPage: pageUrl,
    isPartOf: websiteNode(),
    author: brand,
    publisher: brand,
    inLanguage: 'en'
  });
  if (validDay(item.datePublished)) node.datePublished = validDay(item.datePublished);
  if (validDay(item.dateModified) && validDay(item.dateModified) >= (node.datePublished || '')) {
    node.dateModified = validDay(item.dateModified);
  }
  if (item.sourceUrl) node.isBasedOn = item.sourceUrl;
  if (item.aboutCountry && countryCode(item.aboutCountry)) {
    node.about = { '@type': 'Country', name: statedPlace(item.aboutCountry), identifier: countryCode(item.aboutCountry) };
  }
  if (item.articleSection) node.articleSection = item.articleSection;
  return node;
}

/* Dataset for the tender register / manufacturer census. Coverage and dates
 * come from the caller, computed from the records themselves; a distribution
 * or licence is emitted only when the caller supplies a real public URL /
 * licence. Counts belong in the description, computed at build time. */
function datasetNode(pageUrl, ds) {
  if (!ds || !ds.name || !ds.description) return null;
  const brand = { '@type': 'Organization', name: 'TransformerPath', url: ORIGIN + '/' };
  const node = dropEmpty({
    '@type': 'Dataset',
    '@id': pageUrl + '#dataset',
    name: ds.name,
    description: ds.description,
    url: pageUrl,
    creator: brand,
    publisher: brand,
    /* Google's Dataset rules accept isPartOf only for a larger Dataset; a
       WebSite there is "Invalid object type for field isPartOf" (Search
       Console, 19 Dec 2026). The site's data collection is a DataCatalog. */
    includedInDataCatalog: { '@type': 'DataCatalog', name: 'TransformerPath data', url: ORIGIN + '/' },
    inLanguage: 'en',
    license: ds.license || undefined,
    isAccessibleForFree: ds.isAccessibleForFree === true ? true : undefined
  });
  if (validDay(ds.dateModified)) node.dateModified = validDay(ds.dateModified);
  if (ds.temporalCoverage) node.temporalCoverage = ds.temporalCoverage;
  if (ds.spatialCoverage) {
    node.spatialCoverage = { '@type': 'Place', name: ds.spatialCoverage };
  }
  if (Array.isArray(ds.variableMeasured) && ds.variableMeasured.length) {
    node.variableMeasured = ds.variableMeasured.slice();
  }
  if (ds.distributionUrl) {
    node.distribution = {
      '@type': 'DataDownload',
      contentUrl: ds.distributionUrl,
      encodingFormat: ds.encodingFormat || 'application/json'
    };
  }
  return node;
}

/* CollectionPage for a country market hub. Items are the manufacturer
 * profiles actually listed for that market; about is the stated country. */
function collectionPageNode(pageUrl, item) {
  if (!item || !item.name) return null;
  const node = dropEmpty({
    '@type': 'CollectionPage',
    '@id': pageUrl + '#collection',
    name: item.name,
    description: item.description || undefined,
    url: pageUrl,
    isPartOf: websiteNode(),
    publisher: { '@type': 'Organization', name: 'TransformerPath', url: ORIGIN + '/' },
    inLanguage: 'en',
    /* Only a real content/census date, never the build clock. */
    dateModified: /^\d{4}-\d{2}-\d{2}$/.test(String(item.dateModified || '')) ? item.dateModified : undefined
  });
  if (validDay(item.dateModified)) node.dateModified = validDay(item.dateModified);
  if (item.aboutCountry && statedPlace(item.aboutCountry)) {
    node.about = dropEmpty({
      '@type': 'Country',
      name: statedPlace(item.aboutCountry),
      identifier: countryCode(item.aboutCountry) || undefined
    });
  }
  const items = (item.items || []).filter(function (i) { return i && i.name && i.url; });
  if (items.length) {
    node.mainEntity = {
      '@type': 'ItemList',
      '@id': pageUrl + '#items',
      name: item.name,
      itemListOrder: 'https://schema.org/ItemListUnordered',
      numberOfItems: items.length,
      itemListElement: items.map(function (i, idx) {
        return { '@type': 'ListItem', position: idx + 1, name: i.name, url: i.url };
      })
    };
  }
  return node;
}

/* Original TransformerPath guide. Author is the brand desk, never an
 * invented person; dates are supplied from data/guide-dates.json.
 * Publisher/isPartOf/breadcrumb are @id references: build-seo-pass stamps
 * siteNodes() (Organization #organization, WebSite #website) and the
 * BreadcrumbList (#breadcrumb) into the same @graph, so the references
 * resolve instead of duplicating inline copies that can drift. Author
 * stays inline because the visible byline is the Team desk, not the
 * Organization node itself. */
function techArticleNode(pageUrl, item) {
  if (!item || !item.headline) return null;
  const node = {
    '@type': 'TechArticle',
    '@id': pageUrl + '#article',
    headline: item.headline,
    description: item.description ? (item.description.replace(/\.*$/, '') + '. Informational reference only — not a product certification.') : undefined,
    url: pageUrl,
    mainEntityOfPage: { '@type': 'WebPage', '@id': pageUrl },
    breadcrumb: { '@id': pageUrl + '#breadcrumb' },
    proficiencyLevel: 'Intermediate',
    author: { '@type': 'Organization', name: 'TransformerPath Team', url: ORIGIN + '/about.html' },
    publisher: { '@id': ORIGIN + '/#organization' },
    isPartOf: { '@id': ORIGIN + '/#website' },
    articleSection: 'Transformer engineering guides',
    inLanguage: 'en'
  };
  if (validDay(item.datePublished)) node.datePublished = validDay(item.datePublished);
  if (validDay(item.dateModified)) node.dateModified = validDay(item.dateModified);
  const about = (item.about || []).filter(Boolean);
  if (about.length) node.about = about.map(function (name) { return { '@type': 'Thing', name: name }; });
  return dropEmpty(node);
}

/* Learn curriculum chapter pages: a TechArticle that is part of the
 * /book/ Course (the Course node itself lives on book/index.html).
 * Headline and description are the page's own; nothing is invented. */
function courseChapterNode(pageUrl, item) {
  if (!item || !item.headline) return null;
  const node = {
    '@type': 'TechArticle',
    '@id': pageUrl + '#article',
    headline: item.headline,
    description: item.description || undefined,
    author: { '@id': ORIGIN + '/#organization' },
    publisher: { '@id': ORIGIN + '/#organization' },
    isPartOf: { '@id': ORIGIN + '/book/#course' },
    mainEntityOfPage: pageUrl
  };
  return dropEmpty(node);
}

function typesOf(node, into) {
  if (!node || typeof node !== 'object') return into;
  if (Array.isArray(node)) {
    node.forEach(function (n) { typesOf(n, into); });
    return into;
  }
  if (node['@type']) into.push(node);
  if (node['@graph']) typesOf(node['@graph'], into);
  Object.keys(node).forEach(function (k) {
    if (k === '@graph') return;
    const v = node[k];
    if (v && typeof v === 'object') typesOf(v, into);
  });
  return into;
}

function extractJsonLd(html) {
  const blocks = [];
  const re = /<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;
  let m;
  while ((m = re.exec(html))) {
    try { blocks.push(JSON.parse(m[1])); }
    catch (e) { blocks.push({ __invalid: true, error: e.message, raw: m[1].slice(0, 120) }); }
  }
  return blocks;
}

function flatten(blocks) {
  const nodes = [];
  blocks.forEach(function (b) {
    if (b && b.__invalid) nodes.push(b);
    else typesOf(b, nodes);
  });
  return nodes;
}

module.exports = {
  ORIGIN: ORIGIN,
  SCHEDULED: SCHEDULED,
  graph: graph,
  siteNodes: siteNodes,
  offerCatalogNode: offerCatalogNode,
  breadcrumbNode: breadcrumbNode,
  entryNode: entryNode,
  itemListNode: itemListNode,
  eventNode: eventNode,
  zonedDate: zonedDate,
  zoneOffset: zoneOffset,
  paperDeadlineOffer: paperDeadlineOffer,
  validateEventNode: validateEventNode,
  eventOrListing: eventOrListing,
  newsArticleNode: newsArticleNode,
  articleNode: articleNode,
  datasetNode: datasetNode,
  collectionPageNode: collectionPageNode,
  countryCode: countryCode,
  techArticleNode: techArticleNode,
  courseChapterNode: courseChapterNode,
  extractJsonLd: extractJsonLd,
  flatten: flatten,
  venueIsReal: venueIsReal,
  isOnlineEvent: isOnlineEvent,
  clocksIn: clocksIn
};
