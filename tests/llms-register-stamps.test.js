'use strict';
/* llms.txt header counts must match the registers they describe.
 * A hand-edited stamp that drifts from speakers, listings, EPC, Intel,
 * tenders or suppliers fails this test. */
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const llms = require('../build-llms');

const root = path.join(__dirname, '..');
const text = fs.readFileSync(path.join(root, 'llms.txt'), 'utf8');
const stats = JSON.parse(fs.readFileSync(path.join(root, 'data/site-stats.json'), 'utf8'));
const intel = JSON.parse(fs.readFileSync(path.join(root, 'data/intel-news.json'), 'utf8'));
const intelCount = Array.isArray(intel) ? intel.length : (intel.items || intel.news || []).length;
const { loadEvents } = require('../lib/events-reader');
const { speakerSlug } = require('../lib/speaker-slug');
const publishedSpeakers = new Set();
loadEvents().forEach(function (ev) {
  (Array.isArray(ev && ev.speakers) ? ev.speakers : []).forEach(function (speaker) {
    if (!speaker || !speaker.name) return;
    const slug = speakerSlug(speaker.name);
    if (slug) publishedSpeakers.add(slug);
  });
});
const speakers = llms.speakerProfileCount();
assert.strictEqual(speakers, publishedSpeakers.size, 'speaker stamp must count published speaker profiles');
const eventsBuilder = fs.readFileSync(path.join(root, 'build-events.js'), 'utf8');
assert.match(eventsBuilder, /require\('\.\/lib\/speaker-slug'\)/, 'speakers index must use the shared speaker slug');
const listings = llms.listingCount('data/manufacturer-listings.json');
const epc = llms.listingCount('data/epc-contractors.json');
const suppliers = llms.listingCount('data/supplier-listings.json');

function claimed(re, label) {
  const match = text.match(re);
  assert(match, 'llms.txt is missing the ' + label + ' stamp');
  return Number(String(match[1]).replace(/,/g, ''));
}

assert.strictEqual(claimed(/census covers ([\d,]+) companies/, 'company census'), stats.manufacturers);
assert.strictEqual(claimed(/([\d,]+) tenders and/, 'tender count'), stats.tenders);
assert.strictEqual(claimed(/Intel register holds ([\d,]+) dated industry items/, 'Intel count'), intelCount);
assert.strictEqual(claimed(/speakers index ([\d,]+) profiles/, 'speaker count'), speakers);
assert.strictEqual(claimed(/listings hub shows ([\d,]+) listings/, 'manufacturer listings'), listings);
assert.strictEqual(claimed(/EPC and substation builders hub ([\d,]+) listings/, 'EPC count'), epc);
assert.strictEqual(claimed(/services hub ([\d,]+) listings/, 'supplier count'), suppliers);

const stamped = llms.stampHeader(text);
assert.strictEqual(stamped, text, 'stampHeader must be idempotent on the committed llms.txt');

console.log('llms-register-stamps.test.js PASS');
