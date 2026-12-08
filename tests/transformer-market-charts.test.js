'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const root = 'guides/transformer-market-charts/';
const html = fs.readFileSync(root + 'index.html', 'utf8');
const expected = {lead:[1.5,3],grid:[25,15],'data-centres':[485,950],'regional-demand':[70,100],'country-demand':[175,15,240]};
for(const [id,values] of Object.entries(expected)){
 const match = html.match(new RegExp('data-chart="' + id + '" data-max="([0-9.]+)"[\\s\\S]*?</figure>'));
 assert.ok(match, id+' has a dedicated chart with a stated scale');
 const marks = [...match[0].matchAll(/--fill:([0-9.]+)%/g)].map(m=>Number(m[1]));
 assert.equal(marks.length,values.length);
 assert.match(match[0], /href="https:\/\/www\.iea\.org\//);
 marks.forEach((v,i)=>assert.ok(Math.abs(v-100*values[i]/Number(match[1]))<0.0001));
}
assert.match(html,/2025 · Estimate/);
assert.match(html,/2030 · Base case projection/);
assert.match(html,/not today’s delivery slots/);
assert.match(html,/type="image\/svg\+xml"/);
assert.doesNotMatch(html,/<script\b|<iframe\b|<form\b/i);
assert.match(fs.readFileSync('build-intel-news.js','utf8'),/id="intel-market-charts-link".*\/guides\/transformer-market-charts\//);
assert.match(fs.readFileSync('build-intelligence.js','utf8'),/\/guides\/transformer-market-charts\//);
assert.ok(html.indexOf('id="global"') < html.indexOf('id="regions"'));
assert.ok(html.indexOf('id="regions"') < html.indexOf('id="countries"'));
for (const id of ['global','regions','countries','europe','southeast-asia','china','japan','united-states']) {
 assert.ok(html.includes('href="#'+id+'"'));
 assert.equal(html.split('id="'+id+'"').length,2);
}
assert.match(html,/Southeast Asia[\s\S]*More than \+100%[\s\S]*lower-bound/);
assert.match(html,/East Asia[\s\S]*China[\s\S]*Japan[\s\S]*North America[\s\S]*United States/);
console.log('Five source-linked charts: zero-based scales and geographic navigation verified.');
