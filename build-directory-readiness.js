'use strict';
const fs = require('fs'), path = require('path');
const { readiness } = require('./lib/directory-readiness');
const read = f => JSON.parse(fs.readFileSync(f, 'utf8'));
function pageStats(dir) {
  let pages = 0, schema = 0, claim = 0, canonical = 0, noindex = 0;
  (function walk(d) {
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      const p = path.join(d, e.name);
      if (e.isDirectory()) walk(p);
      else if (e.name === 'index.html') {
        const t = fs.readFileSync(p, 'utf8'); pages++;
        if (t.includes('application/ld+json')) schema++;
        if (/claim/i.test(t)) claim++;
        if (t.includes('rel="canonical"')) canonical++;
        if (t.includes('noindex')) noindex++;
      }
    }
  })(dir);
  return { pages, schema, claim, canonical, noindex };
}
const companies = read('data/companies.json').companies;
const names = new Map();
for (const c of companies) {
  const k = String(c.name || '').toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
  names.set(k, (names.get(k) || 0) + 1);
}
const specs = read('data/manufacturer-specs.json').companies;
const report = readiness({
  generated_at: '2026-12-13', companies, specs,
  facilityCity: Object.fromEntries(read('data/facilities.json').facilities.map(f => [f.id, f.city])),
  labs: read('data/laboratories.json').laboratories,
  machinery: read('data/machinery.json').machinery,
  pages: { manufacturers: pageStats('manufacturers'), laboratories: pageStats('laboratories'),
    machinery: pageStats('machinery'), services: pageStats('services'),
    accessories: pageStats('accessories') },
  integrity: {
    exact_duplicate_groups: [...names.values()].filter(v => v > 1).length,
    implausible_mva: specs.filter(s => ((s.mva || {}).max || 0) > 3500).length } });
fs.writeFileSync('data/directory-readiness.json', JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify(report, null, 2));
