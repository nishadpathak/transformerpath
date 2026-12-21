'use strict';
const assert = require('node:assert/strict');
const { computeIntelStatus } = require('../lib/intel-status');
const { isUpcoming } = require('../lib/event-status');
const { homepageEventsHtml } = require('../lib/homepage-events');
const status = computeIntelStatus({
  now: '2026-12-18T11:00:00Z', gcc: {}, adapters: {}, intel: {},
  feed: { honesty: { latest_source_iso: '2026-12-17' } },
  curated: [{ url: 'https://example.org', source_checked_at: '2026-12-18' }]
});
assert.equal(status.latest_source_checked_at, '2026-12-18');
assert.equal(status.latest_source_iso, '2026-12-17');
const event = require('../data/events.json').find(e => e.id === 'enex-global-environment-and-energy-exhibition-2027');
const original = Date.now;
try {
  for (const delta of [-1, 0]) {
    Date.now = () => Date.parse(event.closes_at) + delta;
    assert.equal(isUpcoming(event, event.end), delta < 0);
    assert.equal(homepageEventsHtml([event], event.end).includes('ENEX'), delta < 0);
  }
} finally {
  Date.now = original;
}
