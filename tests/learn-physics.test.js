/* Physics Foundations: free, animated, linked. Run from repo root. */
const fs = require('fs'), path = require('path');
const root = process.cwd();
let fail = 0;
const ok = (c, m) => { if (!c) { console.error('FAIL', m); fail++; } };
const hub = fs.readFileSync(path.join(root, 'learn/physics/index.html'), 'utf8');
ok(hub.includes('All 10 lessons free'), 'hub free claim');
const lessons = fs.readdirSync(path.join(root, 'learn/physics'), { withFileTypes: true })
  .filter(d => d.isDirectory()).map(d => d.name);
ok(lessons.length === 10, '10 lessons, got ' + lessons.length);
for (const s of lessons) {
  const h = fs.readFileSync(path.join(root, 'learn/physics', s, 'index.html'), 'utf8');
  ok(h.includes('FREE · animated'), s + ' free badge');
  ok(!h.includes('data-chapter-locked') && !h.includes('tp-chapter-gate'), s + ' not gated');
  ok(h.includes('data-ph-anim') && h.includes('data-ph-pause'), s + ' animation + pause');
  ok(h.includes('prefers-reduced-motion'), s + ' reduced motion');
  ok((h.match(/<details class="ph-q">/g) || []).length >= 3, s + ' quiz');
  ok(h.includes('Worked example'), s + ' worked example');
  ok(h.includes(`rel="canonical" href="https://transformerpath.com/learn/physics/${s}/"`), s + ' canonical');
  ok(h.includes('/analytics.js'), s + ' analytics');
  for (const m of h.matchAll(/application\/ld\+json">([^<]+)</g)) JSON.parse(m[1]);
  ok(hub.includes(`/learn/physics/${s}/`), s + ' linked from hub');
}
ok(fs.readFileSync(path.join(root, 'book/index.html'), 'utf8').includes('/learn/physics/'), 'book links physics');
ok(fs.readFileSync(path.join(root, 'learn.html'), 'utf8').includes('/learn/physics/'), 'learn links physics');
ok(fs.readFileSync(path.join(root, 'llms.txt'), 'utf8').includes('/learn/physics/'), 'llms links physics');
if (fail) process.exit(1);
console.log('learn-physics PASS (10/10 free, 10/10 animated)');
