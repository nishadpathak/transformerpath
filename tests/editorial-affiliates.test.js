'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { buildRender, render } = require('../lib/editorial-affiliates');
const fixture = {
  learn_edx: ['learn.html', 'https://www.edx.org/learn/power-engineering?fixture_only=1&x=2'],
  guides_springer: ['guides/index.html', 'https://link.springer.com/book/fixture-only'],
  site_tests_distrimesure: ['guides/site-tests-before-energization/index.html', 'https://www.distrimesure.com/fr/fixture-only'],
};
const owned = url => ({ approvedFor: 'transformerpath.com', url });
const active = buildRender(Object.fromEntries(Object.entries(fixture).map(([id, [, url]]) => [id, owned(url)])));
for (const [id, [file, url]] of Object.entries(fixture)) {
  const html = fs.readFileSync(file, 'utf8');
  assert.equal(render(file, html), html, 'empty registry must preserve served markup');
  const output = active(file, html);
  assert.match(output, /Affiliate link: TransformerPath may earn a commission/);
  assert.match(output, /rel="sponsored noopener nofollow" data-track="affiliate_click"/);
  assert.ok(output.includes('data-track-context="' + id + '"'));
  assert.ok(output.includes('href="' + url.replaceAll('&', '&amp;') + '"'));
  assert.equal((output.match(/data-track="affiliate_click" data-track-partner=/g) || []).length, 1);
}
assert.equal(active('rfq.html', '<main>RFQ</main>'), '<main>RFQ</main>');
assert.throws(() => active('learn.html', '<html>'));
for (const url of ['http://www.edx.org/learn/test','https://www.edx.org:444/learn/test','https://evil.example/www.edx.org','https://www.edx.org/affiliate-program','https://www.edx.org@evil.example/path','https://www.edx.org/learn/test#frag'])
  assert.throws(() => buildRender({learn_edx: owned(url)}), /destination/);
assert.throws(() => buildRender({ learn_edx: { approvedFor: 'languagepath.org', url: fixture.learn_edx[1] } }));
console.log('TP affiliate checks passed: 3 placements, disabled default, disclosures, destination/brand checks, and RFQ isolation.');

const { buildEventHotel, eventHotel } = require('../lib/editorial-affiliates');
const travel = require('../lib/travelpayouts');
const cj = 'https://www.anrdoezrs.net/click-123-456?sid=mock&event=only';
const testCases = {
  calculator_autodesk: ['calculator.html', cj, 'CJ'],
  construction_autodesk: ['construction-guide.html', cj, 'CJ'],
  learn_windings_autodesk: ['learn/volume-6/module-1/index.html', cj, 'CJ'],
  installation_us_training: ['learn/installation-path/index.html', 'https://www.360training.com/course/lockout-tagout?mock=1'],
  site_tests_farnell_uk: ['guides/site-tests-before-energization/index.html', 'https://uk.farnell.com/c/test-measurement?mock=1'],
};
const enable = (url, network) => network ? {...owned(url), network} : owned(url);
const pilot = buildRender(Object.fromEntries(Object.entries(testCases).map(([k,[, url, net]]) => [k, enable(url, net)])));
for (const [id, [file, url]] of Object.entries(testCases)) {
  const html = fs.readFileSync(file, 'utf8');
  assert.equal(render(file, html), html);
  const output = pilot(file, html);
  assert.ok(output.includes('aria-labelledby="' + id + '"'));
  assert.ok(output.includes('href="' + url.replaceAll('&', '&amp;') + '"'));
  assert.equal((output.match(/data-track="affiliate_click" data-track-partner=/g) || []).length, 1);
  assert.match(output, /Affiliate link: TransformerPath may earn a commission/);
  if (id === 'installation_us_training') assert.match(output, /For U.S. readers only/);
  if (id === 'site_tests_farnell_uk') assert.match(output, /UK storefront only/);
}
for (const file of ['rfq.html', 'directory.html', 'pricing.html', 'manufacturers.html'])
  assert.equal(pilot(file, '<main>Unrelated page</main>'), '<main>Unrelated page</main>');
for (const [id, url, network] of [
  ['calculator_autodesk', cj],
  ['calculator_autodesk', 'https://www.autodesk.com/products/fusion-360/overview', 'CJ'],
  ['calculator_autodesk', 'https://www.anrdoezrs.net/affiliate', 'CJ'],
  ['calculator_autodesk', 'https://www.dpbolvw.net.evil.example/click-123-456', 'CJ'],
  ['installation_us_training', 'https://www.360training.com/partners'],
  ['installation_us_training', 'https://www.360training.com/course/food-handler'],
  ['site_tests_farnell_uk', 'https://de.farnell.com/c/test-measurement'],
  ['site_tests_farnell_uk', 'https://uk.farnell.com/c/electrical'],
  ['dtech_atlanta_hotel', 'https://www.expedia.com/Paris-Hotels.d179898.Travel-Guide-Hotels'],
]) assert.throws(() => buildRender({[id]: enable(url, network)}), /editorial affiliate/);
const dtech = require('../data/events-canonical.json').canonical_editions.find(e => e.id === 'distributech-2027');
assert.ok(dtech);
const date = '2026-12-06';
const hotel = buildEventHotel({dtech_atlanta_hotel: owned('https://www.expedia.com/Downtown-Atlanta-Atlanta-Hotels.0-n800004-0.Travel-Guide-Filter-Hotels?mock=1')});
const officialOnly = eventHotel(dtech, date);
const officialUrl = 'https://www.distributech.com/event-information/hotel-travel';
assert.ok(officialOnly.includes(officialUrl));
assert.doesNotMatch(officialOnly, /expedia|affiliate_click|rel="sponsored"/i);
assert.equal(eventHotel(dtech, '2027-03-01'), '');
assert.equal(eventHotel({...dtech, venue:'Different venue'}, date), '');
assert.equal(hotel(dtech, '2027-03-01'), '');
assert.equal(hotel(dtech, '2027-03-05'), '');
assert.equal(hotel({...dtech, city:'New York'}, date), '');
assert.equal(hotel({...dtech, type:'webinar'}, date), '');
assert.equal(hotel({...dtech, date_status:'PROJECTED'}, date), '');
assert.equal(hotel({...dtech, id:'distributech-2028'}, date), '');
const hotelHtml = hotel(dtech, date);
assert.equal(hotelHtml.split(officialUrl).length, 2);
assert.ok(hotelHtml.indexOf(officialUrl) < hotelHtml.indexOf('Compare downtown Atlanta'));
assert.match(hotelHtml, /not the official room block/);
assert.match(hotelHtml, /rel="sponsored noopener nofollow"/);
const travelOpts = {slug:dtech.id, city:dtech.city, country:dtech.country, checkIn:dtech.start, checkOut:dtech.end, today:date};
const off = travel.eventWidgets(travelOpts);
const on = travel.eventWidgets({...travelOpts, hotelAlternativeHtml: hotelHtml});
const official = travel.eventWidgets({...travelOpts, hotelAlternativeHtml: officialOnly});
assert.equal(official.split(officialUrl).length, 2);
assert.doesNotMatch(official, /data-track-partner="expedia"|id="tp-travel-hotel"/);
assert.match(official, /Search on Kiwi.com/);
assert.match(official, /Things to do/);
assert.match(off, /id="tp-travel-hotel"/);
assert.doesNotMatch(off, /data-track-partner="expedia"/);
assert.doesNotMatch(on, /id="tp-travel-hotel"/);
assert.equal((on.match(/data-track-partner="expedia"/g) || []).length, 1);
assert.match(on, /Search on Kiwi.com/);
assert.match(on, /Things to do/);
console.log('TP affiliate expansion passed: Autodesk CJ guard, US/UK gates, DTECH replacement and expiry, disabled defaults.');
