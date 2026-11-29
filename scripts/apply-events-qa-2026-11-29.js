#!/usr/bin/env node
/* Apply the 27 Nov events QA pass to data/events.json. No invented fields. */
'use strict';
const fs = require('fs');
const path = require('path');
const file = path.join(__dirname, '..', 'data', 'events.json');
const events = JSON.parse(fs.readFileSync(file, 'utf8'));
const byId = {};
events.forEach(function (ev) { byId[ev.id] = ev; });

function withUtm(url) {
  const raw = String(url || '').trim();
  if (!/^https?:\/\//i.test(raw)) return raw;
  if (/transformer-magazine\.com|transformers-magazine\.com/i.test(raw)) return '';
  if (/MasterGuid=/i.test(raw)) return raw;
  const hash = raw.indexOf('#');
  const base = hash >= 0 ? raw.slice(0, hash) : raw;
  const frag = hash >= 0 ? raw.slice(hash) : '';
  if (/[?&]utm_source=/i.test(base)) return base + frag;
  return base + (base.indexOf('?') >= 0 ? '&' : '?') + 'utm_source=transformerpath' + frag;
}

function mirror(ev) {
  ev.n = ev.name || '';
  ev.s = ev.start || '';
  ev.e = ev.end || '';
  ev.c = ev.city || '';
  ev.co = ev.country || '';
  ev.r = ev.region || '';
  ev.v = ev.venue || '';
  ev.u = ev.official_url || '';
  ev.d = ev.description || '';
}

function upsert(row) {
  mirror(row);
  const i = events.findIndex(function (ev) { return ev.id === row.id; });
  if (i >= 0) events[i] = Object.assign({}, events[i], row);
  else events.push(row);
  byId[row.id] = i >= 0 ? events[i] : row;
}

const STEP_DESC = '2nd edition of STEP, which the organiser calls Latin America\'s leading power transformers event. 3–5 March 2027 at Hotel InterContinental Medellín - Movich, Medellín, Colombia. The official site lists 3 days, 5 expert panels and 25 speakers, covering power-transformer acquisition, diagnosis, operation, maintenance and life extension, plus a trade fair. The event was rescheduled to these dates; the organiser says registration remains open and existing registrations remain valid.';
const step = byId['step-power-transformers-2027'];
Object.assign(step, {
  venue: 'Hotel InterContinental Medellín - Movich',
  organiser: 'Power Transformer Engineering S.A.S. (PTE)',
  official_url: 'https://step-latam.com/en/?utm_source=transformerpath',
  source_url: 'https://step-latam.com/en/?utm_source=transformerpath',
  source_checked_at: '2026-11-27',
  description: STEP_DESC,
  street: 'Calle 16 # 28-51, Variante Las Palmas',
  timezone: 'America/Bogota',
  hours_label: 'timezone not labelled by the organiser; treated as America/Bogota (UTC-5)',
  attendance: 'offline',
  hours: [
    { date: '2027-03-03', open: '08:00', close: '18:30' },
    { date: '2027-03-04', open: '08:00', close: '18:30' },
    { date: '2027-03-05', open: '08:00', close: '18:30' }
  ],
  ics_dtstart: '20270303T130000Z',
  ics_dtend: '20270303T233000Z',
  ics_rrule: 'FREQ=DAILY;COUNT=3',
  ics_location: 'Hotel InterContinental Medellín - Movich, Calle 16 # 28-51, Variante Las Palmas, Medellín, Colombia',
  registration: {
    url: 'https://step-latam.com/en/registro/?utm_source=transformerpath',
    cost_note: 'General access USD 600, described by the organiser as excluded from VAT. Corporate discounts: 5–9 tickets 5%, 10–14 tickets 10%, 15+ tickets 15%. Payment is collected in Colombian pesos. Existing registrations remain valid for the new dates.',
    free_for_qualified: false
  },
  stats: { exhibitors: null, visitors: null, countries: null, area_sqm: null, speakers: 25 },
  programme: null,
  jsonld: { country_code: 'CO', start_clock: '08:00', end_clock: '18:30', offer_price: '600', offer_currency: 'USD' }
});
mirror(step);

function edition(row) {
  return Object.assign({
    edition_label: null,
    type: 'conference',
    date_status: 'CONFIRMED',
    lifecycle_status: 'CONFIRMED_UPCOMING',
    source_checked_at: '2026-11-27',
    research_status: null,
    stats: { exhibitors: null, visitors: null, countries: null, area_sqm: null, speakers: null },
    key_exhibitors: null,
    programme: null,
    deadlines: null,
    markets: null,
    intel_links: null,
    attendance: 'offline',
    ics_all_day: true
  }, row);
}

upsert(edition({
  id: 'edist-2027',
  series_slug: 'edist',
  travel_sub: 'edist-2027',
  name: 'EDIST 2027',
  start: '2027-01-19',
  end: '2027-01-21',
  venue: 'The Westin Harbour Castle, Toronto',
  city: 'Toronto',
  country: 'Canada',
  region: 'Americas',
  organiser: 'Electricity Distributors Association',
  official_url: 'https://www.eda-on.ca/EVENTS/EDIST?utm_source=transformerpath',
  source_url: 'https://www.eda-on.ca/EVENTS/EDIST?utm_source=transformerpath',
  relevance_tier: 'HIGH',
  relevance_reason: 'Electricity distribution conference and tradeshow with an official engineering stream covering asset management, grid modernization and system reliability, and transformer manufacturers on the official exhibitor list.',
  description: 'EDIST Conference & Exhibition 2027, themed Powering Growth: From Vision to Execution, 19–21 January 2027 at The Westin Harbour Castle, Toronto. Organised by the Electricity Distributors Association. Technical sessions and a tradeshow for the electricity distribution sector. Official pages list 39 speaker sessions across five streams, including Engineering.',
  registration: {
    url: 'https://www.eda-on.ca/EVENTS/EDIST/en/registration?utm_source=transformerpath',
    cost_note: 'Paid attendee registration is open. Official page lists full delegate, day-pass and trade-show options, priced in dollars plus HST. The 2027 tradeshow is sold out.',
    free_for_qualified: false
  },
  street: '1 Harbour Square',
  notes: ['Street address is the hotel’s published address: 1 Harbour Square, Toronto, Ontario, Canada, M5J 1A6. The organiser names the hotel and city, not the street.'],
  ics_location: 'The Westin Harbour Castle, Toronto, Ontario, Canada',
  jsonld: { country_code: 'CA', address_region: 'ON', postal_code: 'M5J 1A6' }
}));

upsert(edition({
  id: 'ieee-pes-international-meeting-2027',
  series_slug: 'ieee-pes-international-meeting',
  travel_sub: 'ieee-pes-international-meeting-2027',
  name: 'IEEE PES International Meeting 2027',
  start: '2027-01-10',
  end: '2027-01-13',
  venue: 'China National Convention Center (CNCC)',
  city: 'Beijing',
  country: 'China',
  region: 'Asia',
  organiser: 'IEEE Power & Energy Society',
  official_url: 'https://www.pes-im.org/?utm_source=transformerpath',
  source_url: 'https://www.pes-im.org/?utm_source=transformerpath',
  relevance_tier: 'HIGH',
  relevance_reason: 'IEEE PES international meeting on power and energy systems. Not a transformer-only event.',
  description: '2nd IEEE Power & Energy Society International Meeting, 10–13 January 2027 at the China National Convention Center, Beijing, themed AI-Empowered Low-Carbon Energy Transition. Organised by IEEE PES in partnership with North China Electric Power University and Tsinghua University.',
  registration: {
    url: 'https://pesim2027.uauuu.com/registration.html?utm_source=transformerpath',
    cost_note: 'Paid registration open; early-bird rates before 1 Dec 2026 (e.g. Non-Member Full Conference RMB 5,000 / US$ 735; RMB 5,500 / US$ 800 from 1 Dec 2026).',
    free_for_qualified: false
  },
  notes: ['Venue street address not published by the organiser.'],
  jsonld: { country_code: 'CN' }
}));

upsert(edition({
  id: 'ieee-pes-grid-edge-2027',
  series_slug: 'ieee-pes-grid-edge',
  travel_sub: 'ieee-pes-grid-edge-2027',
  name: 'IEEE PES Grid Edge 2027',
  start: '2027-04-19',
  end: '2027-04-22',
  venue: 'Calvin L. Rampton Salt Palace Convention Center',
  city: 'Salt Lake City',
  country: 'USA',
  region: 'Americas',
  organiser: 'IEEE Power & Energy Society',
  official_url: 'https://pes-gridedge.org/?utm_source=transformerpath',
  source_url: 'https://pes-gridedge.org/?utm_source=transformerpath',
  relevance_tier: 'HIGH',
  relevance_reason: 'IEEE PES conference on the customer-utility interface. Not a transformer-only event. PacifiCorp is the host utility on the official home page.',
  description: '2027 IEEE PES Grid Edge Technologies Conference & Exposition, 19–22 April 2027 at the Calvin L. Rampton Salt Palace Convention Center, Salt Lake City, Utah. Official focus is innovation at the customer-utility interface, including distributed energy resources, storage and demand management.',
  registration: {
    url: 'https://pes-gridedge.org/attend/registration-information/?utm_source=transformerpath',
    cost_note: 'Paid; advance rates through 15 Mar 2027 (e.g. Non-Member $1,065, IEEE PES Member $710), late rates after.',
    free_for_qualified: false
  },
  notes: ['Street address of the Salt Palace is not published on the official home page.'],
  jsonld: { country_code: 'US', address_region: 'UT' }
}));

upsert(edition({
  id: 'ieee-eic-2027',
  series_slug: 'ieee-eic-and-ipmhvc',
  travel_sub: 'ieee-eic-2027',
  edition_label: '45th Electrical Insulation Conference',
  name: 'IEEE EIC 2027',
  start: '2027-06-06',
  end: '2027-06-09',
  venue: 'Crowne Plaza, Kitchener',
  city: 'Kitchener',
  country: 'Canada',
  region: 'Americas',
  organiser: 'IEEE Dielectrics and Electrical Insulation Society',
  official_url: 'https://ieee-eic.org/?utm_source=transformerpath',
  source_url: 'https://ieee-eic.org/?utm_source=transformerpath',
  relevance_tier: 'HIGH',
  relevance_reason: 'Electrical insulation conference. Official pages list transformers among the application topics. The 2027 pages describe EIC only, not a co-located IPMHVC meeting.',
  description: '45th Electrical Insulation Conference (EIC), 6–9 June 2027 at the Crowne Plaza, Kitchener, Ontario, Canada. Sponsored by the IEEE Dielectrics and Electrical Insulation Society. Official scope is the practical application of electrical insulating systems, materials and diagnostics, including transformers among other equipment.',
  registration: {
    url: 'https://ieee-eic.org/?utm_source=transformerpath',
    cost_note: 'A dedicated public registration URL was not published on the pages checked.',
    free_for_qualified: false
  },
  notes: ['The organiser says “the Crowne Plaza” in Kitchener and does not publish a street address.'],
  jsonld: { country_code: 'CA', address_region: 'ON' }
}));

upsert(edition({
  id: 'the-transformer-association-spring-meeting-2027',
  series_slug: 'the-transformer-association-spring-meeting',
  travel_sub: 'the-transformer-association-spring-meeting-2027',
  name: 'TTA 2027 Spring Meeting',
  start: '2027-04-20',
  end: '2027-04-22',
  venue: 'Hilton Rosemont/Chicago O\'Hare',
  city: 'Rosemont',
  country: 'USA',
  region: 'Americas',
  organiser: 'The Transformer Association',
  official_url: 'https://www.transformer-assn.org/events/tta-2027-spring-meeting?utm_source=transformerpath',
  source_url: 'https://www.transformer-assn.org/events/tta-2027-spring-meeting?utm_source=transformerpath',
  relevance_tier: 'CORE',
  relevance_reason: 'The Transformer Association’s own spring meeting.',
  description: 'TTA 2027 Spring Meeting, 20–22 April 2027 at the Hilton Rosemont/Chicago O\'Hare, Rosemont, Illinois. Organised by The Transformer Association. Official page says additional details are to be announced.',
  registration: {
    url: 'https://www.transformer-assn.org/events/tta-2027-spring-meeting?utm_source=transformerpath',
    cost_note: 'Additional details to be announced. No public ticket link was confirmed.',
    free_for_qualified: false
  },
  street: '5550 North River Road',
  notes: ['The official page also prints a stray “TTA 2026 Spring Meeting” sub-heading above the April 2027 dates. The meeting title and dates used here are 2027.'],
  jsonld: { country_code: 'US', address_region: 'IL', postal_code: '60018-5231' }
}));

upsert(edition({
  id: 'ieee-pes-gtd-latin-america-2027',
  series_slug: 'ieee-pes-gtd-latin-america',
  travel_sub: 'ieee-pes-gtd-latin-america-2027',
  name: 'IEEE PES GT&D Latin America 2027',
  start: '2027-03-08',
  end: '2027-03-10',
  venue: 'Venue not yet published by the organiser',
  city: 'Medellín',
  country: 'Colombia',
  region: 'Latin America',
  organiser: 'IEEE PES',
  official_url: 'https://gtdla27.ieee.org.co/?utm_source=transformerpath',
  source_url: 'https://gtdla27.ieee.org.co/?utm_source=transformerpath',
  relevance_tier: 'HIGH',
  relevance_reason: 'IEEE PES generation, transmission and distribution conference and exposition. Same city and week cluster as STEP 2027. Not merged with STEP.',
  description: 'IEEE PES GT&D Latin America Conference & Exposition 2027, 8–10 March 2027 in Medellín, Colombia. Official pages confirm the dates and city. The organiser has not yet published the exact venue. Conference and exposition format; paper submission was open on 27 Nov 2026; registration was described as coming soon.',
  registration: {
    url: 'https://gtdla27.ieee.org.co/?utm_source=transformerpath',
    cost_note: 'Registration was described as coming soon on 27 Nov 2026. Paper submission was open.',
    free_for_qualified: false
  },
  notes: ['The exact venue is not yet published. The official plan page says the address will be published later.'],
  jsonld: { country_code: 'CO' }
}));

const eurasia = byId['electricity-eurasia-2027'];
Object.assign(eurasia, {
  venue: 'WOW Istanbul Hotel',
  organiser: 'TG Expo',
  official_url: 'https://electricityeurasia.com/en/?utm_source=transformerpath',
  source_url: 'https://electricityeurasia.com/en/?utm_source=transformerpath',
  source_checked_at: '2026-11-27',
  description: 'Electricity Eurasia, 20–22 January 2027 at WOW Istanbul Hotel, Istanbul. The organiser lists fair visiting hours and does not print a street address or a timezone.',
  timezone: 'Europe/Istanbul',
  hours_label: 'timezone not printed by the organiser; treated as Europe/Istanbul (UTC+3)',
  attendance: 'offline',
  ics_span: true,
  hours: [
    { date: '2027-01-20', open: '10:00', close: '18:00' },
    { date: '2027-01-21', open: '10:00', close: '18:00' },
    { date: '2027-01-22', open: '10:00', close: '17:00' }
  ],
  ics_location: 'WOW Istanbul Hotel, Istanbul, Turkey'
});
mirror(eurasia);

const jtcm = byId['ieee-pes-joint-technical-committee-meeting-2027'];
Object.assign(jtcm, {
  venue: 'San Antonio Marriott Rivercenter on the River Walk',
  city: 'San Antonio',
  country: 'USA',
  date_status: 'CONFIRMED',
  lifecycle_status: 'CONFIRMED_UPCOMING',
  organiser: 'IEEE Power & Energy Society',
  official_url: 'https://pestechnical.org/?utm_source=transformerpath',
  source_url: 'https://pestechnical.org/?utm_source=transformerpath',
  source_checked_at: '2026-11-27',
  description: 'IEEE PES Joint Technical Committee Meeting, 17–21 January 2027 at the San Antonio Marriott Rivercenter on the River Walk, San Antonio, Texas. Registration is open.',
  street: '101 Bowie Street',
  attendance: 'offline',
  ics_all_day: true,
  registration: {
    url: 'https://web.cvent.com/event/61db1465-a5e6-4c44-8de6-b200d82e4c50/summary?utm_source=transformerpath',
    cost_note: 'Registration is open. Hours were not published as a single show clock.',
    free_for_qualified: false
  },
  jsonld: { country_code: 'US', address_region: 'TX', postal_code: '78205' }
});
mirror(jtcm);

const elec = byId['elec-expo-morocco-2026'];
Object.assign(elec, {
  official_url: 'https://elecexpo.ma/?utm_source=transformerpath',
  source_url: 'https://elecexpo.ma/?utm_source=transformerpath'
});
mirror(elec);

const doble = byId['doble-life-of-a-transformer-seminar-2027'];
Object.assign(doble, {
  venue: 'Hilton New Orleans Riverside',
  city: 'New Orleans',
  country: 'USA',
  region: 'Americas',
  street: 'Two Poydras Street',
  attendance: 'offline',
  ics_all_day: true,
  description: 'Doble Life of a Transformer seminar, 11–15 January 2027 at the Hilton New Orleans Riverside, New Orleans. Hours differ between the registration page and Doble’s calendar export, so the calendar file stays all-day.',
  jsonld: { country_code: 'US', address_region: 'LA', postal_code: '70130' }
});
mirror(doble);

const enex = byId['enex-global-environment-and-energy-exhibition-2027'];
enex.notes = ['The organiser moved this edition to 16–18 December 2026. Tokyo Big Sight is closed in January and February 2027. Source: https://www.low-cf.jp/east/en/outline.html'];
enex.official_url = withUtm(enex.official_url);
mirror(enex);

const cwieme = byId['cwieme-shanghai-2027'];
cwieme.hours_label = 'China Standard Time (Asia/Shanghai, UTC+8)';
cwieme.official_url = withUtm(cwieme.official_url);
mirror(cwieme);

const TODAY = '2026-11-29';
events.forEach(function (ev) {
  const upcoming = !ev.end || ev.end >= TODAY;
  if (!upcoming && ev.id !== 'elec-expo-morocco-2026') return;
  ['official_url', 'u'].forEach(function (key) {
    if (ev[key]) ev[key] = withUtm(ev[key]);
  });
  if (ev.registration && ev.registration.url) ev.registration.url = withUtm(ev.registration.url);
  if (ev.end && ev.end < TODAY && ev.research_status !== 'REJECTED_NO_EVIDENCE' && ev.date_status !== 'CANCELLED') {
    ev.lifecycle_status = 'COMPLETED';
  }
  mirror(ev);
});

fs.writeFileSync(file, JSON.stringify(events, null, 2) + '\n');
console.log('events', events.length, 'edist', !!byId['edist-2027']);
