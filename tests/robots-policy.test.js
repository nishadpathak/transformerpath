'use strict';
/* Robots policy: public hubs/guides/events/3D/learning/directory pages stay
 * crawlable for search and AI answer engines; faceted query-string variants
 * and private account/checkout/API routes are disallowed. A named
 * user-agent group replaces the wildcard group for that bot, so every named
 * AI group must repeat the full disallow set (parity). Sitemap lines must
 * point at real root sitemap files (no invented /sitemaps/ subdir), private
 * disallows must be real routes (no invented /account/ or /api/), and the
 * public /workspace-hub/ hub must not be blocked with the private account page.
 * robots.txt alone does not de-index: private pages keep their noindex and
 * /search.html stays crawlable so its noindex can be seen. */
const fs = require('fs');
const path = require('path');
const assert = require('assert');
const root = path.join(__dirname, '..');
const robots = fs.readFileSync(path.join(root, 'robots.txt'), 'utf8');

/* Parse groups: agent -> {allow:[], disallow:[]} */
const groups = {};
let current = null;
for (const raw of robots.split('\n')) {
  const line = raw.trim();
  if (!line || line.startsWith('#')) continue;
  const m = line.match(/^(User-agent|Allow|Disallow|Sitemap):\s*(.+)$/i);
  assert(m, 'parseable robots line: ' + line);
  const [, key, value] = m;
  if (/user-agent/i.test(key)) {
    current = value;
    assert(!groups[current], 'single group for ' + current);
    groups[current] = { allow: [], disallow: [] };
  } else if (/sitemap/i.test(key)) {
    (groups.__sitemaps = groups.__sitemaps || []).push(value);
  } else {
    assert(current, key + ' inside a group');
    groups[current][key.toLowerCase()].push(value);
  }
}

const QUERY_BLOCKS = ['/*?*sort=', '/*?*filter=', '/*?*page=', '/*?*q=',
  '/*?*utm_', '/*?*ref='];
const PRIVATE = ['/admin.html', '/admin/', '/checkout/', '/workspace.html',
  '/me.html', '/manufacturer-dashboard.html', '/supplier-inbox.html',
  '/.netlify/functions/'];
const GATED = ['/claim-listing/', '/data/download', '/data/csv-pay-plans.json'];
const AI_BOTS = ['GPTBot', 'OAI-SearchBot', 'ChatGPT-User', 'PerplexityBot',
  'Perplexity-User', 'ClaudeBot', 'Claude-User', 'Google-Extended',
  'Applebot-Extended', 'CCBot', 'Meta-ExternalAgent', 'Amazonbot',
  'cohere-ai', 'Diffbot'];

assert(groups['*'], 'wildcard group present');
assert.deepStrictEqual(groups['*'].allow, ['/'], 'wildcard allows /');
for (const d of [...QUERY_BLOCKS, ...PRIVATE, ...GATED]) {
  assert(groups['*'].disallow.includes(d), 'wildcard disallows ' + d);
}

/* Parity: named groups replace the wildcard group, so they must repeat it. */
for (const bot of AI_BOTS) {
  assert(groups[bot], 'AI group present: ' + bot);
  assert.deepStrictEqual(groups[bot].allow, ['/'], bot + ' allows /');
  assert.deepStrictEqual([...groups[bot].disallow].sort(),
    [...groups['*'].disallow].sort(), bot + ' disallow parity with wildcard');
}

/* No invented routes or sitemap paths; public surfaces stay crawlable. */
for (const bad of ['/account/', '/api/', '/sitemaps/', '/workspace-hub/',
  '/search.html', '/manufacturers', '/guides/', '/events/', '/learn.html',
  '/pricing.html', '/power3d.html', '/explorer.html']) {
  assert(!groups['*'].disallow.some((d) => d === bad || d.startsWith(bad)),
    'not disallowed: ' + bad);
}
assert(!/googlebot|bingbot/i.test(robots),
  'search engines follow the wildcard group, unnamed (bot-access rule)');

/* Private disallows are real routes on disk (functions dir for the API). */
for (const d of PRIVATE) {
  const rel = d === '/.netlify/functions/' ? 'functions' : d.replace(/^\//, '');
  assert(fs.existsSync(path.join(root, rel)) ||
    fs.existsSync(path.join(root, rel, 'index.html')),
    'private route exists: ' + d);
}

/* Sitemap lines: real root files only, index first, sections match index. */
const sitemaps = groups.__sitemaps || [];
assert.strictEqual(sitemaps[0], 'https://transformerpath.com/sitemap.xml',
  'sitemap index listed first');
for (const s of sitemaps) {
  const rel = s.replace('https://transformerpath.com/', '');
  assert(!rel.includes('/'), 'root sitemap file, no subdir: ' + s);
  assert(fs.existsSync(path.join(root, rel)), 'sitemap file exists: ' + rel);
}
const index = fs.readFileSync(path.join(root, 'sitemap.xml'), 'utf8');
for (const m of index.matchAll(/<loc>https:\/\/transformerpath\.com\/([^<]+)<\/loc>/g)) {
  assert(sitemaps.includes('https://transformerpath.com/' + m[1]),
    'section sitemap listed in robots: ' + m[1]);
}

/* Noindex pairing: disallowed private pages keep noindex where they had it,
 * and search stays crawlable so its noindex is seen. */
const noindex = (f) => /<meta[^>]*name="robots"[^>]*noindex/i
  .test(fs.readFileSync(path.join(root, f), 'utf8'));
for (const f of ['search.html', 'workspace.html', 'me.html',
  'checkout/index.html', 'admin.html', 'manufacturer-dashboard.html',
  'supplier-inbox.html']) {
  assert(noindex(f), f + ' keeps noindex');
}
assert(!noindex('workspace-hub/index.html'), 'public workspace hub stays indexable');
for (const f of fs.readdirSync(root).filter((f) => /^sitemap.*\.xml$/.test(f))) {
  const xml = fs.readFileSync(path.join(root, f), 'utf8');
  assert(!xml.includes('supplier-inbox.html'), f + ' omits disallowed supplier inbox');
  assert(!/<loc>[^<]*\?/.test(xml), f + ' has no query-string locs to block');
}

/* Dist wiring: robots.txt ships. */
const dist = fs.readFileSync(path.join(root, 'build-dist.js'), 'utf8');
assert(dist.includes("'robots.txt'"), 'robots.txt in dist allowlist');

console.log('robots-policy PASS');
