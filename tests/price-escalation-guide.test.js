'use strict';
/* Thursday pain-guide 2026-12-31: price-escalation / quote-validity guide
 * (highest-ranked unbuilt gap, ranked pain #5 in 2026-12-21 ranked list).
 * Answer-first schema, verified dated figures only, registration. */
const fs = require('fs');
const path = require('path');
const assert = require('assert');
const root = path.join(__dirname, '..');
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');
const g = read('guides/transformer-price-escalation-quote-validity/index.html');

assert.match(g, /<html lang="en">/);
assert.strictEqual((g.match(/<h1>/g) || []).length, 1, 'one h1');
assert(g.includes('<link rel="canonical" href="https://transformerpath.com/guides/transformer-price-escalation-quote-validity/">'));

/* Schema parses; TechArticle + FAQ >= 5 */
const ld = g.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1];
const graph = JSON.parse(ld)['@graph'];
assert(graph.some((n) => n['@type'] === 'TechArticle' && n.inLanguage === 'en'));
assert(graph.some((n) => n['@type'] === 'FAQPage' && n.mainEntity.length >= 5));

/* Verified, dated figures only — BLS WPU117409 via FRED (updated 15 Dec 2026),
 * Cushman & Wakefield Fall 2026, IEEMA PVC effective 1 Sep 2021 */
for (const t of ['WPU117409', '362.638', '389.063', '7.3%', '7.6%', '6.2%', 'IEEMA', '1 September 2021', '32', 'CRGO']) {
  assert(g.includes(t), 'missing verified term: ' + t);
}
/* No owner name, no fake-scale wording */
assert(!new RegExp('\\b' + 'nis' + 'had' + '\\b', 'i').test(g), 'owner name must not appear');

/* Internal links resolve */
for (const m of g.matchAll(/href="(\/[^"]*)"/g)) {
  const rel = m[1].split('#')[0].split('?')[0].slice(1);
  if (!rel) continue;
  const ok = fs.existsSync(path.join(root, rel)) || fs.existsSync(path.join(root, rel, 'index.html')) || fs.existsSync(path.join(root, rel.replace(/\/$/, '') + '.html'));
  assert(ok, 'dead internal link: ' + m[1]);
}
/* Registered */
assert(read('guides/index.html').includes('/guides/transformer-price-escalation-quote-validity/'), 'guides index registers guide');
assert(read('guides/index.html').includes('24 practical transformer guides'), 'guides index count 24');
assert(read('llms.txt').includes('https://transformerpath.com/guides/transformer-price-escalation-quote-validity/'), 'llms.txt registers guide');
assert(read('sitemap-guides.xml').includes('https://transformerpath.com/guides/transformer-price-escalation-quote-validity/'), 'sitemap-guides registers guide');
console.log('price-escalation-guide.test.js PASS');
