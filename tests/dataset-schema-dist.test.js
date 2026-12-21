'use strict';
/* Search Console, 19 Dec 2026: "Invalid object type for field isPartOf" on
 * Dataset markup. Google accepts isPartOf on a Dataset only as a larger
 * Dataset (or its URL). This scans every published page's JSON-LD so a
 * WebSite, CollectionPage or plain name in that field fails the build. */
const fs = require('fs');
const path = require('path');
const dir = path.join(__dirname, '..', process.argv[2] || 'dist');
if (!fs.existsSync(dir)) { console.log('dataset-schema-dist: SKIP (no ' + dir + ')'); process.exit(0); }
const files = [];
(function walk(d) {
  for (const name of fs.readdirSync(d)) {
    const p = path.join(d, name);
    if (fs.statSync(p).isDirectory()) walk(p); else if (name.endsWith('.html')) files.push(p);
  }
})(dir);
const problems = []; let datasets = 0;
const isType = (n, t) => n && (n['@type'] === t || (Array.isArray(n['@type']) && n['@type'].includes(t)));
function check(node, file) {
  if (Array.isArray(node)) return node.forEach((x) => check(x, file));
  if (!node || typeof node !== 'object') return;
  if (isType(node, 'Dataset')) {
    datasets++;
    const parts = node.isPartOf == null ? [] : [].concat(node.isPartOf);
    for (const v of parts) {
      const ok = (typeof v === 'string' && /^https:\/\//.test(v)) || isType(v, 'Dataset') || (v && typeof v === 'object' && Object.keys(v).length === 1 && v['@id']);
      if (!ok) problems.push(path.relative(dir, file) + ': Dataset isPartOf is ' + JSON.stringify(v).slice(0, 80));
    }
    const cat = node.includedInDataCatalog;
    if (cat != null && !isType(cat, 'DataCatalog')) problems.push(path.relative(dir, file) + ': includedInDataCatalog is not a DataCatalog');
  }
  Object.values(node).forEach((v) => check(v, file));
}
for (const f of files) {
  const html = fs.readFileSync(f, 'utf8');
  if (!html.includes('Dataset')) continue;
  const re = /<script[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g; let m;
  while ((m = re.exec(html))) { try { check(JSON.parse(m[1]), f); } catch (e) { /* other tests cover JSON validity */ } }
}
if (problems.length) { console.error('dataset-schema-dist: FAIL\n  ' + problems.join('\n  ')); process.exit(1); }
console.log('dataset-schema-dist: PASS (' + datasets + ' Dataset nodes, isPartOf valid)');
