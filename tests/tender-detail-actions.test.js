#!/usr/bin/env node
'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { slugify } = require('../lib/tender-sitemap');

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'tp-tender-detail-'));
const write = (file, value) => fs.writeFileSync(path.join(dir, file), value);
const writeJson = (file, value) => write(file, JSON.stringify(value));
const href = 'https://ted.europa.eu/en/notice/-/detail/813139-2026';
const past = new Date(Date.now() - 2 * 86400000).toISOString();
const future = new Date(Date.now() + 2 * 86400000).toISOString();
const date = past.slice(0, 10);
function project(project, bid_deadline, status, sources) {
  return { project, status, country: 'Poland', utility: 'Fixture buyer', bid_deadline, transformer_requirement: 'CONFIRMED', sources };
}
function detail(title) {
  return fs.readFileSync(path.join(dir, 'tenders', slugify(title), 'index.html'), 'utf8');
}
function section(page, id) {
  return page.match(new RegExp('<section[^>]*id="' + id + '"[^>]*>([\\s\\S]*?)</section>'))?.[1];
}

try {
  fs.mkdirSync(path.join(dir, '_partials'));
  fs.mkdirSync(path.join(dir, 'data'));
  write('_partials/header.html', '<header>Fixture</header>');
  write('_partials/footer.html', '<footer>Fixture</footer>');
  write('sitemap.xml', '<urlset>\n</urlset>\n');
  writeJson('data/intel.json', {});
  writeJson('data/projects.json', {
    projects: [
      project('Expired transformer notice', past, 'tendering', [href + '/historical']),
      project('Awarded transformer notice', past, 'awarded', [href + '/award']),
      project('Undated transformer notice', '', 'tendering', [href + '/undated']),
      project('Unofficial transformer notice', future, 'tendering', ['https://publisher.example.org/notice']),
      project('Unusable portal link', future, 'tendering', ['https://reader@ted.europa.eu/en/notice/-/detail/813139-2026']),
      project('Unsecured portal link', future, 'tendering', [href.replace('https:', 'http:')])
    ]
  });
  writeJson('data/tender-notices.json', { notices: [{
    title: 'Open transformer notice',
    official_reference: 'FIXTURE-01',
    buyer: 'Fixture buyer',
    country: 'Poland',
    category: 'supply',
    official_source_url: href,
    date_found: date,
    last_verified: date,
    close_at: future,
    summary: 'Fixture transformer procurement. Check the official instructions.'
  }] });

  execFileSync(process.execPath, [path.join(__dirname, '..', 'build-tenders.js')], { cwd: dir, encoding: 'utf8' });
  const page = detail('Open transformer notice');
  const tender = section(page, 'tender-submission');
  const buyer = section(page, 'buyer-sourcing');
  assert.ok(tender && buyer);
  assert.match(tender, /class="btn btn-amber" href="https:\/\/ted\.europa\.eu\/en\/notice\/-\/detail\/813139-2026"[^>]*>Open official tender<\/a>/);
  assert.match(tender, /data-track="tender_notice_opened" data-track-placement="detail"/);
  assert.match(tender, /TransformerPath does not accept bids/);
  assert.doesNotMatch(tender, /rfq\.html|supplier_claim_started/);
  assert.ok(page.indexOf('id="tender-submission"') < page.indexOf('id="buyer-sourcing"'));
  assert.match(buyer, /This does not submit a bid to the tender buyer/);
  assert.match(buyer, /class="btn btn-outline btn-sm" href="\.\.\/\.\.\/rfq\.html"[^>]*>Request buyer sourcing help<\/a>/);
  assert.doesNotMatch(page, /Supply this requirement|Are you a supplier\? Get Verified/);

  for (const title of ['Expired transformer notice', 'Awarded transformer notice', 'Undated transformer notice']) {
    const archive = detail(title);
    assert.match(section(archive, 'tender-submission'), /class="btn btn-outline"[^>]*>View official record<\/a>/);
    assert.doesNotMatch(archive, /Open official tender|id="buyer-sourcing"/);
  }
  assert.match(detail('Expired transformer notice'), /name="robots" content="noindex,follow"/);
  for (const title of ['Unofficial transformer notice', 'Unusable portal link', 'Unsecured portal link']) {
    const unavailable = detail(title);
    assert.match(section(unavailable, 'tender-submission'), /No verified official tender link/);
    assert.doesNotMatch(unavailable, /Open official tender|View official record|id="buyer-sourcing"|significantLink/);
  }
  assert.match(detail('Unofficial transformer notice'), /Supporting sources/);
  assert.doesNotMatch(detail('Unusable portal link'), /reader@ted\.europa\.eu/);

  console.log('PASS — official tender link is primary; private sourcing is separate; closed and unverified cases cannot imply bidding');
} finally {
  fs.rmSync(dir, { recursive: true, force: true });
}
