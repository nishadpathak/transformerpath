'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { intelGeography } = require('../lib/intel-geography');
const { buildSnapshot, buildRss } = require('../build-intel-feed-snapshot');

assert.deepEqual(intelGeography({ title: 'China: transformer supply award' }, 'RoW'), { country: 'China', region: 'East Asia' });
assert.deepEqual(intelGeography({ country: 'Japan' }, 'AsiaPac'), { country: 'Japan', region: 'East Asia' });
assert.deepEqual(intelGeography({ country: 'Mexico' }, 'USA'), { country: 'Mexico', region: 'Latin America & the Caribbean' });
assert.deepEqual(intelGeography({ country: 'Oman' }, 'RoW'), { country: 'Oman', region: 'GCC' });
assert.deepEqual(intelGeography({ country: 'United Kingdom' }, 'RoW'), { country: 'United Kingdom', region: 'Europe' });
assert.deepEqual(intelGeography({ title: 'Argentina equipment order', country: 'Argentina' }, 'RoW'), { country: 'Argentina', region: 'Latin America & the Caribbean' });
assert.deepEqual(intelGeography({ title: 'Vietnam: energisation', country: 'Vietnam' }, 'RoW'), { country: 'Vietnam', region: 'Southeast Asia' });
assert.deepEqual(intelGeography({ title: 'Investment in China mentioned only as background' }, 'RoW'), { country: '', region: 'Region not stated' });
assert.deepEqual(intelGeography({ title: 'Transnational interconnection announced', editorial_region: 'Cross-regional' }, 'RoW'), { country: '', region: 'Cross-regional' });
assert.deepEqual(intelGeography({ title: 'Project location not given' }, 'RoW', { region: 'Africa' }), { country: '', region: 'Africa' });
assert.deepEqual(intelGeography({ title: 'Australia EV deployment' }, 'RoW', { country: 'Australia', region: 'AsiaPac' }), { country: 'Australia', region: 'Oceania' });

// Explicit island locations and literal prefixes survive the old RoW storage key.
for (const [region, names] of [
  ['Africa', ['Mauritius', 'Seychelles', 'Comoros', 'Cabo Verde', 'São Tomé and Príncipe']],
  ['Oceania', ['Vanuatu', 'Solomon Islands', 'Tonga', 'American Samoa', 'New Caledonia']],
  ['Latin America & the Caribbean', ['Trinidad and Tobago', 'Dominican Republic', 'Saint Lucia']]
]) {
  for (const country of names) {
    assert.deepEqual(intelGeography({ country }, 'RoW'), { country, region });
    assert.deepEqual(intelGeography({ title: country + ': transformer procurement' }, 'RoW'), { country, region });
  }
}
assert.deepEqual(
  intelGeography({ country: 'Trinidad & Tobago' }, 'RoW'),
  intelGeography({ country: 'Trinidad and Tobago' }, 'RoW')
);
assert.deepEqual(intelGeography({ title: 'Power transformers', url: 'https://ceb.mu/example' }, 'RoW'),
  { country: '', region: 'Region not stated' });

const source = [{ url: 'https://example.com/noticed', region: 'LatAm', country: 'Brazil' }];
const raw = {
  RoW: { label: 'Rest of World', items: [
    { title: 'Same record', url: source[0].url, publication_date: '2026-12-02' },
    { title: 'Unlocated project', url: 'https://example.com/unlocated', publication_date: '2026-12-01' }
  ]}
};
assert.deepEqual(buildSnapshot(raw, '2026-12-08', source).articles.map(x => x.label), ['Latin America & the Caribbean', 'Region not stated']);
const rss = buildRss(raw, '2026-12-08', source);
assert.match(rss, /<category>Latin America &amp; the Caribbean<\/category>/);
assert.match(rss, /<category>Region not stated<\/category>/);
assert.match(rss, /2 Dec 2026|02 Dec 2026/);
assert.doesNotMatch(rss, /Rest of World|\bRoW\b/);

const html = fs.readFileSync('intel.html', 'utf8');
assert.match(html, /country:"Iraq", editorial_region:"Middle East & West Asia", title:"Iraq Ministry/);
assert.match(html, /editorial_region:"Cross-regional", title:"Hitachi Energy wins €770m Elmed/);
assert.match(html, /const region = it\.editorial_region \|\| base\[key\] \|\| "Region not stated"/);
assert.doesNotMatch(html, /Rest of World \(Iraq|Americas, and Rest of World/);
console.log('Intel geography: explicit country, named regions, honest fallbacks and feed dates verified.');
