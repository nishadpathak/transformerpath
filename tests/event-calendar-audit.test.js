#!/usr/bin/env node
'use strict';
const assert = require('node:assert/strict');
const fs = require('fs');
const cards = require('../lib/event-calendar-cards');
const { loadEvents } = require('../lib/events-reader');

const ids = ['em-power-europe-2027', 'intersolar-europe-2027', 'ees-europe-2027'];
const events = loadEvents();
const byId = id => events.find(e => e.id === id);
const members = ids.map(byId);
const [group] = cards.rows(members);
assert.equal(group.members.length, 3);
assert.equal(cards.rows([members[0], { ...members[1], s: '2027-06-09' }]).length, 2);
assert.equal(cards.rows([members[0], { ...members[1], v: 'A different venue' }]).length, 2);
assert.equal(cards.rows([members[0], { ...members[1], date_status: 'PROJECTED' }]).length, 2);
assert.equal(cards.rows([members[1]])[0].members.length, 1);
assert.equal(cards.venueLabel({ co: 'Denmark' }), 'Denmark');
assert.equal(cards.venueLabel({}), 'Location not yet published by organiser');
const groupHtml = cards.groupCard(group, { dates: '8 Jun 2027 → 10 Jun 2027' });
ids.forEach(id => assert.ok(groupHtml.includes('/events/' + id + '/')));
assert.ok(groupHtml.includes('Messe München — Munich, Germany'));

const pemd = byId('pemd-europe-power-electronics-machines-and-drives-2027');
assert.equal(pemd.c, 'Aalborg');
assert.equal(pemd.v, 'AAU INNOVATE, Aalborg University');
assert.equal(pemd.s, '2027-04-26');
assert.equal(pemd.e, '2027-04-27');

const enex = byId('enex-global-environment-and-energy-exhibition-2027');
assert.deepEqual([enex.s, enex.e, enex.c, enex.co], ['2026-12-16', '2026-12-18', 'Tokyo', 'Japan']);
const egypes = byId('egypes-egypt-energy-show-2027');
assert.deepEqual([egypes.s, egypes.e], ['2027-03-30', '2027-04-01']);
assert.match(egypes.d, /Dates follow the organiser’s 2027 visitor registration page/);
assert.equal(egypes.source_url, 'https://www.egypes.com/2027-forms/2027-visitor-registration/');

const page = fs.readFileSync('events.html', 'utf8');
const grid = page.split('<!--SSR:events-grid-->')[1].split('<!--/SSR:events-grid-->')[0];
if (new Date().toISOString().slice(0, 10) < '2027-06-10') {
  assert.equal((grid.match(/event-colocated/g) || []).length, 1);
  assert.ok(grid.includes('data-event-editions="3"'));
  ids.forEach(id => assert.ok(grid.includes('/events/' + id + '/')));
}
if (new Date().toISOString().slice(0, 10) <= egypes.e) {
  assert.match(grid, /Dates follow the organiser’s 2027 visitor registration page/);
}
assert.ok(!grid.includes('Not yet published by organiser — Not yet published by organiser'));
console.log('Event calendar audit regression passed.');
