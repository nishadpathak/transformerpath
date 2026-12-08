'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const root = 'guides/transformer-market-charts/';
const html = fs.readFileSync(root + 'index.html', 'utf8');
const rows = fs.readFileSync(root + 'market-chart-data.csv','utf8').trim().split('\n').slice(1).map(row=>row.split(','));
assert.equal(rows.length,6);
const expected = {lead:[1.5,3],grid:[25,15],'data-centres':[485,950]};
for(const [id,values] of Object.entries(expected)){
 const match = html.match(new RegExp('data-chart="' + id + '" data-max="([0-9.]+)"[\\s\\S]*?</figure>'));
 assert.ok(match, id+' has a dedicated chart with a stated scale');
 const valuesForChart = rows.filter(r=>r[0]===id).map(r=>Number(r[4]));
 assert.deepEqual(valuesForChart,values);
 const marks = [...match[0].matchAll(/--fill:([0-9.]+)%/g)].map(m=>Number(m[1]));
 assert.equal(marks.length,values.length);
 marks.forEach((v,i)=>assert.ok(Math.abs(v-100*values[i]/Number(match[1]))<0.0001));
 assert.ok(rows.filter(r=>r[0]===id).every(r=>match[0].includes(r[7])));
}
assert.match(html,/2025 · Estimate/);
assert.match(html,/2030 · Base case projection/);
assert.match(html,/not today’s delivery slots/);
assert.match(html,/type="image\/svg\+xml"/);
assert.doesNotMatch(html,/<script\b|<iframe\b|<form\b/i);
assert.match(html,/href="\.\/market-chart-data\.csv"/);
assert.match(fs.readFileSync('build-intel-news.js','utf8'),/id="intel-market-charts-link".*\/guides\/transformer-market-charts\//);
assert.match(fs.readFileSync('build-intelligence.js','utf8'),/\/guides\/transformer-market-charts\//);
console.log('Three source-linked charts: values, zero-based scales, CSV, and Intel navigation verified.');
