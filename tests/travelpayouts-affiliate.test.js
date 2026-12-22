#!/usr/bin/env node
/* tests/travelpayouts-affiliate.test.js — Travelpayouts URL and placement rules. */
'use strict';
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const tp = require('../lib/travelpayouts');

assert.strictEqual(tp.MARKER, '736890');
assert.strictEqual(tp.TRS, '548938');
assert.strictEqual(tp.KIWI.campaign_id, '111');
assert.strictEqual(tp.KIWI.promo_id, '3413');
assert.ok(tp.AVIASALES_WIDGET_EMBED.indexOf('promo_id=7879') >= 0);
assert.ok(tp.AVIASALES_WIDGET_EMBED.indexOf('campaign_id=100') >= 0);
assert.ok(tp.AVIASALES_WIDGET_EMBED.indexOf('show_hotels=false') >= 0);
assert.strictEqual(tp.HOTEL_URL, '');
assert.deepStrictEqual(tp.HOTEL_SLOT_ORDER, ['trip.com', 'booking.com', 'expedia', 'hotels.com', 'agoda']);
assert.deepStrictEqual(tp.PER_EVENT_SHORT, {});

const flightSub = tp.subId(['event', 'middle-east-energy-2027', 'flight']);
assert.strictEqual(flightSub, 'event_middle_east_energy_2027_flight');
assert.ok(!/-/.test(flightSub));

const kiwi = tp.flightClickUrl(flightSub);
assert.strictEqual(kiwi, 'https://tp.media/click?campaign_id=111&promo_id=3413&shmarker=736890.event_middle_east_energy_2027_flight&source_type=link&trs=548938&type=click&sub_id=event_middle_east_energy_2027_flight');
assert.ok(!kiwi.includes('/deep'));
assert.ok(!kiwi.includes('3791'));
assert.ok(!kiwi.includes('3673'));

const avia = new URL(tp.aviasalesFormUrl({
  origin: 'lhr', destination: 'dxb', depart: '2027-05-11', ret: '2027-05-13', sub: flightSub,
}));
assert.strictEqual(avia.searchParams.get('params'), 'LHR1105DXB13051');
assert.strictEqual(avia.searchParams.get('marker'), '736890.event_middle_east_energy_2027_flight');
assert.strictEqual(tp.aviasalesFormUrl({ origin: '', destination: 'DXB', depart: '2027-05-11', ret: '2027-05-13', sub: 'x' }), '');

const business = new URL(tp.aviasalesFormUrl({
  origin: 'LHR', destination: 'DXB', depart: '2027-05-11', ret: '2027-05-13', sub: flightSub, cabin: 'c',
}));
assert.strictEqual(business.searchParams.get('params'), 'LHR1105DXB1305c1');

assert.strictEqual(tp.shiftIso('2027-05-11', -1), '2027-05-10');
assert.strictEqual(tp.shiftIso('2027-05-13', 1), '2027-05-14');
assert.strictEqual(tp.shiftIso('2027-01-18', -1), '2027-01-17');

const power = new URL(tp.aviasalesFormUrl({
  origin: 'LHR', destination: 'SLC', depart: '2027-01-18', ret: '2027-01-21', sub: 'event_powergen_international_2027_flight',
}));
assert.strictEqual(power.searchParams.get('params'), 'LHR1801SLC21011');

const mee = {
  slug: 'middle-east-energy-2027',
  city: 'Dubai',
  country: 'United Arab Emirates',
  checkIn: '2027-05-11',
  checkOut: '2027-05-13',
  today: '2026-12-06',
  confirmed: true,
  prefix: '../../',
  disclosureHref: '../../affiliate-disclosure.html',
};
const widgets = tp.eventWidgets(mee);
assert.ok(widgets.indexOf('id="tp-travel"') >= 0);
assert.ok(widgets.indexOf('Search flights to Dubai (DXB), 10–14 May 2027') >= 0);
assert.ok(widgets.indexOf('value="2027-05-10"') >= 0);
assert.ok(widgets.indexOf('value="2027-05-14"') >= 0);
assert.ok(widgets.indexOf('data-tp-cabin') >= 0);
assert.ok(widgets.indexOf(kiwi.replace(/&/g, '&amp;')) >= 0);
assert.ok(widgets.indexOf('Search on Kiwi.com') >= 0);
assert.ok(widgets.indexOf('<h2 class="tp-aff-title"') >= 0, 'travel block has a real heading');
const named = tp.eventWidgets(Object.assign({}, mee, { name: 'Middle East Energy 2027' }));
assert.ok(named.indexOf('Plan your trip to Middle East Energy 2027 in Dubai</h2>') >= 0, 'heading names the event and the city');

assert.ok(widgets.indexOf('Search other flights') >= 0);
assert.ok(tp.AVIASALES_WIDGET_EMBED.indexOf('destination=') < 0);
assert.ok(tp.AVIASALES_WIDGET_EMBED.indexOf('depart_date=') < 0);
assert.strictEqual(tp.iataFor('Augsburg'), 'MUC');
assert.strictEqual(tp.iataFor('Novi (Detroit area)'), 'DTW');
const cired = tp.eventWidgets({
  slug: 'cired-2027', city: 'Stockholm', country: 'Sweden',
  checkIn: '2027-06-08', checkOut: '2027-06-11', today: '2026-12-06', confirmed: true,
});
assert.ok(cired.indexOf('yesim.tpk.ro/msYkWmbc') >= 0);
assert.ok(cired.indexOf('kkday.tpk.ro/Lr3gFEJq') >= 0);
assert.ok(cired.indexOf('Search other flights') >= 0);
assert.ok(cired.indexOf('Search flights to') < 0);
assert.ok(cired.indexOf('data-track-placement="transfer"') < 0);
assert.ok(cired.indexOf('data-track-placement="car"') < 0);
const augsburg = tp.eventWidgets({
  slug: 'coiltech-2027', city: 'Augsburg', country: 'Germany',
  checkIn: '2027-03-25', checkOut: '2027-03-26', today: '2026-12-06', confirmed: true,
});
assert.ok(augsburg.indexOf('Search flights to Augsburg (MUC)') >= 0);
assert.ok(augsburg.indexOf('data-track-placement="transfer"') < 0);
assert.strictEqual(tp.eventWidgets({
  slug: 'cabex-2027', city: 'Moscow', country: 'Russia',
  checkIn: '2027-03-01', checkOut: '2027-03-03', today: '2026-12-06', confirmed: true,
}), '');
assert.ok(widgets.indexOf('rel="noopener sponsored nofollow"') >= 0);
const meeOffer = tp.eventOffer('middle-east-energy-2027');
assert.ok(meeOffer && meeOffer.transfer_url.indexOf('https://tp.media/r?') === 0);
assert.ok(widgets.indexOf(meeOffer.transfer_url.replace(/&/g, '&amp;')) >= 0);
assert.ok(widgets.indexOf(meeOffer.carhire_url.replace(/&/g, '&amp;')) >= 0);
assert.ok(widgets.indexOf(meeOffer.yesim_url.replace(/&/g, '&amp;')) >= 0);
assert.ok(widgets.indexOf('yesim.tpk.ro') < 0);
assert.ok(widgets.indexOf('https://kkday.tpk.ro/Lr3gFEJq') >= 0);
assert.ok(widgets.indexOf('promo_id=7879') >= 0);
assert.ok(widgets.indexOf('data-tp-widget-mount') >= 0);
assert.ok(widgets.indexOf('width:100%') >= 0);
const travelCss = fs.readFileSync(path.join(__dirname, '..', 'style.css'), 'utf8');
assert.ok(travelCss.indexOf('[data-tp-widget-mount] { width: 100%; min-height: 180px; }') >= 0);
assert.ok(travelCss.indexOf('@media (max-width: 500px)') >= 0 && travelCss.indexOf('[data-tp-widget-mount] { min-height: 340px; }') >= 0);
assert.ok(!/<script[^>]+tpwidg\.com/.test(widgets));
assert.ok(widgets.indexOf('campaign_id=120') >= 0);
assert.ok(widgets.indexOf('promo_id=8830') >= 0);
assert.ok(widgets.indexOf('id="tp-travel-hotel"') >= 0);
assert.ok(widgets.indexOf('hidden') >= 0);
assert.ok(!/href="[^"]*tp-travel-hotel/.test(widgets));
assert.ok(widgets.indexOf('search.hotellook.com') < 0);
assert.ok(widgets.indexOf('booking.com') < 0);
assert.ok(widgets.indexOf('visitorscoverage.com') < 0);
assert.ok(widgets.indexOf('airalo.com') < 0);
assert.ok(widgets.indexOf('https://airalo.tpk.ro/') < 0);
assert.ok(widgets.indexOf('klook.tpk.ro') < 0);
assert.ok(widgets.indexOf('kiwitaxi.tpk.ro') < 0);
assert.ok(widgets.indexOf('gettransfer.tpk.ro') < 0);
assert.ok(widgets.indexOf('economybookings.tpk.ro') < 0);
assert.ok(widgets.indexOf('?sub_id=') < 0 || widgets.indexOf('tp.media') >= 0);
assert.ok(!/tpk\.ro\/[^"?\s]+[^"\s]*\?sub_id=/.test(widgets));
assert.ok(widgets.indexOf('data-tp-widget=') >= 0);
assert.ok(widgets.indexOf('src="../../tp-affiliate.js"') >= 0);
assert.strictEqual(tp.eventWidgets(Object.assign({}, mee, { slug: 'elektro-2027-236' })), '');
const kanazawa = tp.eventWidgets({
  slug: 'ieej-national-convention-2027', city: 'Kanazawa', country: 'Japan',
  checkIn: '2027-03-08', checkOut: '2027-03-10', today: '2026-12-06', confirmed: true,
});
assert.ok(kanazawa.indexOf('car-rental') < 0);
assert.ok(kanazawa.indexOf('yesim.tech') >= 0);
const delhi = tp.eventWidgets({
  slug: 'india-smart-utility-week-2027', city: 'New Delhi', country: 'India',
  checkIn: '2027-04-05', checkOut: '2027-04-10', today: '2026-12-06', confirmed: true,
});
assert.ok(delhi.indexOf('car-rental') < 0);
const pordenone = tp.eventWidgets({
  slug: 'coiltech-italia-2027', city: 'Pordenone', country: 'Italy',
  checkIn: '2027-09-22', checkOut: '2027-09-23', today: '2026-12-06', confirmed: true,
});
assert.ok(pordenone.indexOf('pordenone') < 0 || pordenone.indexOf('car-rental') < 0);
assert.ok(pordenone.indexOf('car-rental') < 0);
assert.strictEqual(tp.iataFor('Dubai'), 'DXB');
assert.strictEqual(tp.iataFor('Greater Noida'), 'DEL');
assert.strictEqual(tp.iataFor('Salt Lake City'), 'SLC');

const card = tp.calendarLinks(Object.assign({}, mee, { pageHref: 'events/middle-east-energy-2027/', disclosureHref: 'affiliate-disclosure.html' }));
assert.ok(card.indexOf('Flights to DXB, 10–14 May 2027') >= 0);
assert.ok(card.indexOf('href="events/middle-east-energy-2027/"') >= 0);
assert.ok(card.indexOf('Plan travel') >= 0);
assert.ok(card.indexOf('id="tp-travel"') < 0);
assert.ok(card.indexOf('yesim.tpk.ro') < 0);
assert.ok(card.indexOf('search on Kiwi.com') < 0);
assert.ok(card.indexOf('search.hotellook.com') < 0);
assert.ok(card.indexOf('data-tp-cabin') < 0);

assert.strictEqual(tp.eventWidgets(Object.assign({}, mee, { today: '2027-06-01' })), '');
assert.strictEqual(tp.eventWidgets(Object.assign({}, mee, { confirmed: false })), '');
assert.strictEqual(tp.eventWidgets(Object.assign({}, mee, { online: true })), '');
assert.strictEqual(tp.eventWidgets(Object.assign({}, mee, { city: 'Online' })), '');
assert.strictEqual(tp.calendarLinks(Object.assign({}, mee, { past: true })), '');

const trip = tp.tripOffers({ slug: 'fat-vs-sat', place: 'a factory acceptance test', prefix: '../' });
assert.ok(trip.indexOf('https://yesim.tpk.ro/msYkWmbc') >= 0);
assert.ok(trip.indexOf('data-track-sub_id="trip_fat_vs_sat_esim"') >= 0);
assert.ok(trip.indexOf('visitorscoverage.com') < 0);
assert.ok(trip.indexOf('airalo.tpk.ro') < 0);
assert.ok(trip.indexOf('rel="noopener sponsored nofollow"') >= 0);
assert.ok(!/\$[0-9]/.test(trip));

for (const url of Object.values(tp.SHORT)) {
  const u = new URL(url);
  assert.strictEqual(u.search, '');
  assert.ok(/tpk\.ro$/.test(u.hostname) || u.hostname.endsWith('.tpk.ro'));
}

const src = fs.readFileSync('lib/travelpayouts.js', 'utf8');
assert.ok(!src.includes('search.hotellook.com'));
assert.ok(!src.includes('promo_id=3791'));
assert.ok(!src.includes('p=4552'));
assert.ok(!src.includes('p=8310'));
assert.ok(!src.includes('/deep?'));

const aff = fs.readFileSync('tp-affiliate.js', 'utf8');
assert.ok(!aff.includes('originIATA'));
assert.ok(aff.includes("cabinEl.value === 'c'"));

const stepTravel = tp.spotlightLinks({
  slug: 'step-power-transformers-2027',
  city: 'Medellín',
  country: 'Colombia',
  checkIn: '2027-03-03',
  checkOut: '2027-03-05',
  today: '2026-12-15',
  confirmed: true,
  pageHref: '/events/step-power-transformers-2027/',
  disclosureHref: '/affiliate-disclosure.html',
});
assert.ok(stepTravel.indexOf('data-tp-dest="MDE"') >= 0);
assert.ok(stepTravel.indexOf('value="2027-03-02"') >= 0);
assert.ok(stepTravel.indexOf('value="2027-03-06"') >= 0);
assert.ok(stepTravel.indexOf('marker=736890') >= 0);
assert.ok(stepTravel.indexOf('548938') >= 0);
assert.ok(stepTravel.indexOf('rel="noopener sponsored nofollow"') >= 0);
assert.ok(stepTravel.indexOf('Airport transfer in Medellín') >= 0);
assert.ok(stepTravel.indexOf('eSIM for Colombia (Yesim)') >= 0);
assert.ok(stepTravel.indexOf('search.hotellook.com') < 0);
assert.ok(stepTravel.indexOf('booking.com') < 0);
assert.ok(stepTravel.indexOf('visitorscoverage.com') < 0);
assert.strictEqual(tp.spotlightLinks(Object.assign({}, mee, { today: '2027-06-01' })), '');

/* Series hub: compact box for the next confirmed edition, linked to that
 * edition's full planner; no hotel slot; same eligibility as edition pages. */
const hubOpts = Object.assign({}, mee, { name: 'Middle East Energy 2027', pageHref: '../middle-east-energy-2027/' });
const hub = tp.hubTravel(hubOpts);
assert.ok(hub.indexOf('tp-aff-hub') >= 0);
assert.ok(hub.indexOf('id="tp-travel"') < 0, 'hub must not claim the edition page anchor');
assert.ok(hub.indexOf('Plan your trip to Middle East Energy 2027 in Dubai') >= 0);
assert.ok(hub.indexOf('data-tp-dest="DXB"') >= 0);
assert.ok(hub.indexOf('data-tp-marker="736890"') >= 0);
assert.ok(hub.indexOf('data-tp-sub="hub_middle_east_energy_2027_flight"') >= 0);
assert.ok(hub.indexOf('href="../middle-east-energy-2027/#tp-travel"') >= 0);
assert.ok(hub.indexOf('../../affiliate-disclosure.html') >= 0);
assert.ok(hub.indexOf('../../tp-affiliate.js') >= 0);
assert.ok(hub.indexOf('tp-travel-hotel') < 0);
(hub.match(/href="(https?:[^"]+)"/g) || []).forEach(function (h) {
  assert.ok(/736890|tpk\.ro\//.test(h), 'hub affiliate link without marker: ' + h);
});
assert.strictEqual(tp.hubTravel(Object.assign({}, hubOpts, { confirmed: false })), '');
assert.strictEqual(tp.hubTravel(Object.assign({}, hubOpts, { past: true })), '');
assert.strictEqual(tp.hubTravel(Object.assign({}, hubOpts, { online: true })), '');
assert.strictEqual(tp.hubTravel(Object.assign({}, hubOpts, { pageHref: '' })), '');
assert.strictEqual(tp.hubTravel(Object.assign({}, hubOpts, { today: '2027-06-01' })), '');

console.log('travelpayouts-affiliate.test.js OK');

require("./editorial-affiliates.test.js");
