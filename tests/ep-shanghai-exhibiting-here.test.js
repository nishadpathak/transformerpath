#!/usr/bin/env node
/* EP Shanghai 2026 exhibiting block: six sitemap profiles, featured_listing only. */
'use strict';
const fs = require('fs');
const path = require('path');
const showing = require('../lib/ep-shanghai-showing');

let failed = 0;
function check(label, pass, detail) {
  console.log((pass ? '  ✓ ' : '  ✗ ') + label + (pass || !detail ? '' : ' :: ' + detail));
  if (!pass) failed++;
}

const html = showing.eventBlock();
check('heading starts as Exhibiting here', html.indexOf('>Exhibiting here</h2>') >= 0);
check('past heading is available to the date check', html.indexOf('Exhibited at EP Shanghai 2026') >= 0 && html.indexOf(showing.FLIP) >= 0);
check('caption names the partial list', html.indexOf('Exhibitors per the published exhibitor list (partial)') >= 0);
check('source link is the published list', html.indexOf(showing.SOURCE) >= 0);
check('CTA is featured_listing only', html.indexOf('href="' + showing.CTA + '"') >= 0 && html.indexOf('featured_event') < 0 && html.indexOf('featured_exhibitor') < 0);
check('six rows', (html.match(/<tr><td>/g) || []).length === 6, String((html.match(/<tr><td>/g) || []).length));

const order = showing.sorted().map(function (row) { return row.booth; });
check('hall then booth, KEMA last', order.join(',') === 'N2B11,N2F16,N4A41,N4G22,N5S25,2F71', order.join(','));
check('KEMA link text is the group profile', html.indexOf('>KEMA Labs group profile</a>') >= 0 && html.indexOf('N2F71') < 0);
check('H-J and KEMA have no unconfirmed Chinese list names', html.indexOf('恒杰') < 0 && html.indexOf('凯码') < 0);
check('W5X01 is not linked', html.indexOf('W5X01') < 0);
check('no competitor magazine host', !/transformer-magazine\.com|transformers-magazine\.com/i.test(html));
check('CHINT, Huaming and DERUI are absent', html.indexOf('chint-transformers') < 0 && html.indexOf('huaming') < 0 && html.indexOf('derui-electric') < 0);

['/manufacturers/shanghai-electric-tandd-group/',
  '/accessories/h-j-enterprises-the-h-j-family-of-companies/',
  '/manufacturers/jiangsu-yawei-transformer/',
  '/manufacturers/jinguan-electric/',
  '/manufacturers/jiangsu-tianhua-transformer-co-ltd/',
  '/laboratories/kema-labs-chalfont-cesi-group/'
].forEach(function (href) {
  check('links ' + href, html.indexOf('href="' + href + '"') >= 0);
});

showing.ROWS.forEach(function (row) {
  const line = showing.profileHtml(row.slug);
  check(row.slug + ' stand line is not an H1', line.indexOf('<h1') < 0 && line.indexOf(row.booth) >= 0);
  check(row.slug + ' stand line cites a source', line.indexOf('rel="noopener"') >= 0);
});

const page = path.join(__dirname, '..', 'events/ep-shanghai-2026/index.html');
if (fs.existsSync(page)) {
  const built = fs.readFileSync(page, 'utf8');
  check('built edition contains the block', built.indexOf('id="ep-shanghai-exhibitors"') >= 0 && built.indexOf(showing.CTA) >= 0);
  check('built edition does not link W5X01 or the magazine', built.indexOf('W5X01') < 0 && !/transformer-magazine\.com|transformers-magazine\.com/i.test(built));
}

if (failed) {
  console.error('EP SHANGHAI EXHIBITING HERE FAILED (' + failed + ')');
  process.exit(1);
}
console.log('EP SHANGHAI EXHIBITING HERE OK');
