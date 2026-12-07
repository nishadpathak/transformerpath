'use strict';

const assert = require('node:assert/strict');
const { applyEventVisitorSpotlight } = require('../lib/event-visitor-spotlight');

const anchor = '  <div class="container" style="max-width:860px">\n    <div style="display:flex; gap:12px; justify-content:center; flex-wrap:wrap; margin-bottom:16px">\n      <input id="event-search"';
const base = '<main>\n' + anchor + ' type="search">\n</main>';

function event(end) {
  return {
    id: 'ep-shanghai-2026',
    date_status: 'CONFIRMED',
    end,
    visitor_cta: {
      href: 'https://www.epchinashow.com/EP/visitor',
      href_after: 'https://www.epchinashow.com/EP/visitor',
      label: 'Register for EP Shanghai',
    },
  };
}

const expired = applyEventVisitorSpotlight(base, event('2026-12-05'));
assert.equal(expired.includes('TP_EVENT_VISITOR_SPOTLIGHT_START'), false, 'expired spotlight must not be generated');

const upcoming = applyEventVisitorSpotlight(base, event('2027-12-05'));
assert.equal(upcoming.includes('TP_EVENT_VISITOR_SPOTLIGHT_START'), true, 'upcoming spotlight should be generated');

console.log('EVENT VISITOR SPOTLIGHT REGRESSION OK');
