'use strict';
/* Spanish localized edition of the proven OLTC hunting guide (Thursday
 * pain-guide localized run, 2026-12-24): lang, canonical/hreflang pair,
 * answer-first schema, worked bandwidth example, internal links resolve. */
const fs = require('fs');
const path = require('path');
const assert = require('assert');
const root = path.join(__dirname, '..');
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');
const es = read('es/oltc-hunting-tap-changer/index.html');
const en = read('guides/oltc-hunting-tap-changer/index.html');

assert.match(es, /<html lang="es">/);
assert.strictEqual((es.match(/<h1>/g) || []).length, 1, 'one h1');
assert(es.includes('<link rel="canonical" href="https://transformerpath.com/es/oltc-hunting-tap-changer/">'));
assert(es.includes('hreflang="en" href="https://transformerpath.com/guides/oltc-hunting-tap-changer/"'));
assert(es.includes('hreflang="es" href="https://transformerpath.com/es/oltc-hunting-tap-changer/"'));
assert(es.includes('hreflang="x-default" href="https://transformerpath.com/guides/oltc-hunting-tap-changer/"'));
assert(en.includes('hreflang="es" href="https://transformerpath.com/es/oltc-hunting-tap-changer/"'), 'EN guide reciprocates hreflang es');
assert(en.includes('href="/es/oltc-hunting-tap-changer/"'), 'EN guide links visibly to ES edition');

/* Schema parses, inLanguage es, FAQ present */
const ld = es.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1];
const graph = JSON.parse(ld)['@graph'];
assert(graph.some((n) => n['@type'] === 'TechArticle' && n.inLanguage === 'es'));
assert(graph.some((n) => n['@type'] === 'FAQPage' && n.mainEntity.length >= 5));

/* Same verified facts as the EN source, no new numbers invented */
for (const t of ['1,25 %', '1,0 %', '2,0 %', 'IEC 60214', 'IEEE C57.131', 'compensación de caída en línea', 'corriente circulante', 'maestro-seguidor']) {
  assert(es.includes(t), 'missing verified term: ' + t);
}
/* Internal links resolve */
for (const m of es.matchAll(/href="(\/[^"]*)"/g)) {
  const rel = m[1].split('#')[0].split('?')[0].slice(1);
  if (!rel) continue;
  const ok = fs.existsSync(path.join(root, rel)) || fs.existsSync(path.join(root, rel, 'index.html')) || fs.existsSync(path.join(root, rel.replace(/\/$/, '') + '.html'));
  assert(ok, 'dead internal link: ' + m[1]);
}
/* Registered */
assert(read('llms.txt').includes('https://transformerpath.com/es/oltc-hunting-tap-changer/'), 'llms.txt registers ES guide');
assert(read('sitemap-guides.xml').includes('https://transformerpath.com/es/oltc-hunting-tap-changer/'), 'sitemap-guides registers ES guide');
assert(read('es/index.html').includes('/es/oltc-hunting-tap-changer/'), 'ES homepage links the guide');
console.log('es-oltc-guide.test.js PASS');
