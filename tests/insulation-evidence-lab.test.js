'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const lab = 'learn/factory-path/insulation-evidence';
const html = fs.readFileSync(lab + '/index.html','utf8');
const js = fs.readFileSync(lab + '/evidence.js','utf8');
const cases = require('../' + lab + '/evidence.js');
assert.deepEqual(Object.keys(cases), ['drawing','cleanliness','lab','greener-bid']);
assert.equal(615 - 8 - 8, 599);
assert.match(html, /599 mm/);
for (const [id, config] of Object.entries(cases)) {
  assert.ok(html.includes('id="' + id + '"'));
  assert.ok(html.includes('data-choice="' + id + '"'));
  assert.match(html, new RegExp('name="' + id + '-choice" value="' + config.answer + '"'));
  assert.match(config.yes, /Correct in this case/);
  assert.notEqual(config.no, config.yes);
}
assert.equal((html.match(/<summary>Reveal the worked answer<\/summary>/g)||[]).length, 4);
assert.ok(html.includes('K19') && html.includes('PB-804') && html.includes('SIM-D14 Rev C'));
assert.ok(html.includes('Learning only.'));
assert.match(html,/3\.20 kW for A[\s\S]*3\.15 kW for B/);
assert.equal((1.2+8*0.5**2).toFixed(2),'3.20');
assert.equal((1.4+7*0.5**2).toFixed(2),'3.15');
assert.match(html,/id="team-session"[\s\S]*45 minutes/);
assert.doesNotMatch(html,/Weidmann|Hitachi|rel="author"/i);
assert.ok(html.includes('id="print-cases"'));
assert.ok(!/<form\b|type="submit"/i.test(html));
assert.ok(!/\b(fetch|sendBeacon|localStorage|sessionStorage|indexedDB|XMLHttpRequest|innerHTML)\b/.test(js));
for (const file of ['learn.html','learn/factory-path/index.html','learn/factory-path/materials/index.html']) {
  assert.ok(fs.readFileSync(file, 'utf8').includes('href="/' + lab + '/"'),file + ' links the evidence lab');
}
console.log('Insulation Evidence Lab: 4 cases, correct evidence logic, direct navigation and local practice.');
