// Run after node build-directory-batch.js
'use strict';
const fs = require('node:fs');
const assert = require('node:assert/strict');
const sections = [
  [
    "data/approved-vendors.json",
    "approved-vendors",
    "approved-vendors.html"
  ],
  [
    "data/epc-contractors.json",
    "epc",
    "epc.html"
  ],
  [
    "data/monitoring-software.json",
    "monitoring",
    "monitoring.html"
  ],
  [
    "data/recycling.json",
    "recycling",
    "recycling.html"
  ],
  [
    "data/manufacturer-listings.json",
    "manufacturers",
    "manufacturer-listings.html"
  ],
  [
    "data/supplier-listings.json",
    "suppliers",
    "suppliers.html"
  ]
];
for (const [path, dir, hub] of sections) {
  const rows = JSON.parse(fs.readFileSync(path, 'utf8')).companies;
  const index = fs.readFileSync(hub, 'utf8');
  assert.equal(index.split('id="tp-buying-guide"').length - 1, 1, hub);
  assert.equal(index.split('itemprop="position"').length - 1, rows.length, hub);
  for (const row of rows) {
    const page = fs.readFileSync(dir + '/' + row.slug + '/index.html', 'utf8');
    const published = row.directory_publish === true;
    assert.equal(page.includes('aria-label="Buyer checklist"'), published, row.slug);
    const quote = published && ['manufacturers','suppliers','monitoring'].includes(dir);
    assert.equal(page.includes('data-track="directory_rfq_start"'), quote, row.slug);
    if (quote) assert(page.includes('/rfq.html?company=' + encodeURIComponent(row.name)), row.slug);
  }
}
