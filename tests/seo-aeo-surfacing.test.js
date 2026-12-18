#!/usr/bin/env node
/* SEO/AEO surfacing regression (2026-12-18): students/ecosystem/AI Lab
 * linked from nav+footer, llms.txt dated with those sections, students in
 * sitemap-core, homepage title/meta inside SERP budgets. */
'use strict';
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');
let failed = 0;
const check = (label, pass) => {
  if (pass) console.log('  ✓ ' + label);
  else { console.error('  ✗ ' + label); failed++; }
};
for (const p of ['_partials/header.html', '_partials/header-standalone.html', '_partials/footer.html']) {
  const t = read(p);
  check(p + ' links students', t.includes('/students.html'));
  check(p + ' links ecosystem', t.includes('/ecosystem.html'));
  check(p + ' links ai-lab', t.includes('/ai-lab/'));
}
const llms = read('llms.txt');
check('llms dated', /Last updated: \d{4}-\d{2}-\d{2}/.test(llms));
for (const u of ['students.html', 'ecosystem.html', 'ai-lab/']) {
  check('llms links ' + u, llms.includes('https://transformerpath.com/' + u));
}
check('sitemap-core lists students', read('sitemap-core.xml').includes('https://transformerpath.com/students.html'));
const index = read('index.html');
const title = (index.match(/<title>([^<]*)<\/title>/) || [])[1] || '';
check('homepage title <=60 (' + title.length + ')', title.length > 0 && title.length <= 60);
const desc = (index.match(/<meta name="description" content="([^"]*)"/) || [])[1] || '';
check('homepage meta 120-160 (' + desc.length + ')', desc.length >= 120 && desc.length <= 160);
if (failed) { console.error(failed + ' failed'); process.exit(1); }
console.log('seo-aeo surfacing checks passed');
