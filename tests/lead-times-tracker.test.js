#!/usr/bin/env node
/* The lead-time tracker publishes only rows the selector kept. A year-only
 * record and an undated record stay off the page.
 */
'use strict';
const fs = require('fs');
const { selectRows, pageDay, isCapacityText } = require('../lib/lead-time-rows');

let failed = 0;
function check(label, pass, detail) {
  if (pass) console.log('  ✓ ' + label);
  else { console.error('  ✗ ' + label + (detail ? ' :: ' + detail : '')); failed++; }
}

const selected = selectRows();
const html = fs.readFileSync('factory-capacity/index.html', 'utf8');
const rows = html.match(/<tr data-kind="[^"]+"[\s\S]*?<\/tr>/g) || [];
check('page is the free tracker', html.indexOf('>Lead times and factory capacity<') >= 0 && /Free tracker/.test(html));
check('row count matches the selector', rows.length === selected.rows.length, rows.length + ' vs ' + selected.rows.length);
check('there is at least one lead-time row and one capacity row', selected.rows.some(function (row) { return row.kind === 'lead_time'; }) && selected.rows.some(function (row) { return row.kind === 'factory_capacity'; }));
check('the page has fewer than twenty rows', rows.length > 0 && rows.length < 20, String(rows.length));

selected.rows.forEach(function (row) {
  check(row.lastChecked + ' is on the page', html.indexOf('data-last-checked="' + row.lastChecked + '"') >= 0);
  check(row.sourceUrl + ' is linked', html.indexOf(row.sourceUrl.replace(/&/g, '&amp;')) >= 0 || html.indexOf(row.sourceUrl) >= 0);
  check(row.lastChecked + ' has a label', !!row.lastCheckedLabel);
});

rows.forEach(function (row) {
  check('row has a last-checked value', /data-last-checked="(20\d{2}-\d{2}-\d{2}|20\d{2}-\d{2})"/.test(row), row.slice(0, 180));
  check('row has a source url', /data-source-url="https?:\/\/[^"]+"/.test(row));
});

check('year-only 120–150 week headline is not a row', html.indexOf('120–150') < 0 && html.indexOf('120-150') < 0);
check('undated four-year pv magazine figure is not a row', html.indexOf('128-week') < 0 && html.indexOf('128 week') < 0);
check('Virginia capacity is the company figure', html.indexOf('67000 MVA/year') >= 0 && html.indexOf('Company-reported') >= 0);
check('a transformer rating is not annual factory output',
  !isCapacityText('The award is for two 25 MVA transformers and does not name a transformer factory.') &&
  !isCapacityText('A new transformer plant will make units up to 250 MVA.') &&
  !isCapacityText('The transformer factory makes 100 MVA units. A tender was awarded for $20m.') &&
  isCapacityText('The transformer plant targets 78,000 MVA of annual manufacturing capacity.') &&
  isCapacityText('The new transformer plant will add 6,000 MVA/yr.') &&
  isCapacityText('The company will invest USD 150m to expand transformer manufacturing capacity.'));
check('the Lithuanian award stays in Intel but is not a factory-capacity row',
  fs.readFileSync('data/intel.json', 'utf8').includes('859763-2026') &&
  !rows.some((row) => /859763-2026/.test(row)));
check('Halol planned yearly output is retained without its unit rating',
  selected.rows.some((row) => /Halol/.test(row.subject) &&
    row.figures.some((figure) => /78,000 MVA.*annual/.test(figure)) &&
    !row.figures.some((figure) => /500 MVA/.test(figure))));
check('Virginia check day is 15 Oct 2026', html.indexOf('15 Oct 2026') >= 0);
check('month rows say the day is not stated', /day not stated on the source label/.test(html));
const newestDay = selected.rows.map(function (row) { return row.lastChecked; })
  .filter(function (day) { return /^\d{4}-\d{2}-\d{2}$/.test(day); }).sort().pop();
check('page day is the newest day-precision check', !!newestDay && pageDay(selected.rows) === newestDay, pageDay(selected.rows) + ' vs ' + newestDay);
check('directory lead-time notes are named as left off', /Directory lead-time notes/.test(html));

const planned = (html.match(/<section id="planned-component-capacity"[\s\S]*?<\/section>/) || [])[0] || '';
check('delfort is a dated, planned component project outside the figure tables',
  /tervakoski-oy-delfort/.test(planned) && /Planned, not operating/.test(planned) &&
  /operations planned for 2027/.test(planned) && /Annual output and a start month were not disclosed/.test(planned) &&
  /Isotek/.test(planned) && /22 May 2026/.test(planned) && /10 July 2026/.test(planned) &&
  !rows.some((row) => /delfort|tervakoski/i.test(row)));
check('planned project links the existing supplier and both official sources',
  fs.existsSync('accessories/tervakoski-oy-delfort/index.html') &&
  (planned.match(/href="https:\/\/delfortgroup\.com\/press\//g) || []).length === 2);

if (failed) {
  console.error('LEAD TIMES TRACKER FAILED (' + failed + ')');
  process.exit(1);
}
console.log('LEAD TIMES TRACKER OK — ' + rows.length + ' rows');
