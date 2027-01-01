#!/usr/bin/env node
/* Last build step: keep near-empty profile pages out of search.
 * A page in a templated family whose own text (sentences found on at most
 * three pages) is under MIN words gets robots noindex,follow and leaves the
 * sitemaps. The page stays published. Partner and paid listings are exempt.
 * Added 2 Jan 2027 after the AdSense "low value content" review.
 * Run: node noindex-thin.js [dir]   Revert: drop it from netlify.toml. */
'use strict';
const fs = require('fs');
const path = require('path');

const MIN = 40;
const FAMILIES = new Set(('manufacturers events tenders projects utilities laboratories grids services epc ' +
  'accessories directory logistics suppliers machinery books education rental-emergency monitoring recycling').split(' '));
const root = path.resolve(process.argv[2] || 'dist');

function walk(dir, out) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p, out); else if (e.name.endsWith('.html')) out.push(p);
  }
  return out;
}

function sentences(html) {
  return html
    .replace(/<(script|style|header|footer|nav|svg)\b[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<[^>]+>/g, '\n')
    .split(/(?<=[.!?])\s+|\n/)
    .map((s) => s.trim())
    .filter((s) => s.split(/\s+/).length > 4);
}

function exemptSlugs() {
  const out = new Set();
  for (const file of ['supplier-listings.json', 'paid-listings.json']) {
    try {
      const doc = JSON.parse(fs.readFileSync(path.join(__dirname, 'data', file), 'utf8'));
      for (const row of doc.companies || doc.listings || []) {
        for (const key of [row.slug, row.company_slug, row.id, row.event_id]) {
          if (key) out.add(String(key).toLowerCase());
        }
      }
    } catch (e) { /* no file, nothing to exempt */ }
  }
  return out;
}

/* Pages that already earn search clicks, impressions or visits stay indexed. */
const keep = new Set(JSON.parse(fs.readFileSync(path.join(__dirname, 'data', 'noindex-keep.json'), 'utf8')).paths);
const urlPath = (rel) => '/' + rel.replace(/(^|\/)index\.html$/, '$1');

const files = walk(root, []);
const seen = new Map();
const docs = files.map((file) => {
  const list = sentences(fs.readFileSync(file, 'utf8'));
  for (const s of new Set(list)) seen.set(s, (seen.get(s) || 0) + 1);
  return { file, rel: path.relative(root, file).split(path.sep).join('/'), list };
});

const exempt = exemptSlugs();
const dropped = new Set();
let kept = 0;
for (const d of docs) {
  const parts = d.rel.split('/');
  /* Family hubs (family/index.html, family/usa.html) stay as they are. */
  if (parts.length < 3 || !FAMILIES.has(parts[0])) continue;
  if (parts.some((p) => exempt.has(p.replace(/\.html$/, '').toLowerCase()))) continue;
  const url = urlPath(d.rel);
  if (keep.has(url) || keep.has(url.replace(/\.html$/, ''))) { kept++; continue; }
  const own = d.list.reduce((n, s) => n + (seen.get(s) <= 3 ? s.split(/\s+/).length : 0), 0);
  if (own >= MIN) continue;
  let html = fs.readFileSync(d.file, 'utf8');
  if (/<meta[^>]+name=["']robots["'][^>]*noindex/i.test(html)) continue;
  const tag = '<meta name="robots" content="noindex,follow">';
  html = /<meta[^>]+name=["']robots["'][^>]*>/i.test(html)
    ? html.replace(/<meta[^>]+name=["']robots["'][^>]*>/i, tag)
    : html.replace(/<\/head>/i, tag + '</head>');
  fs.writeFileSync(d.file, html);
  dropped.add(url);
}

let removed = 0;
for (const name of fs.readdirSync(root)) {
  if (!/^sitemap.*\.xml$/.test(name)) continue;
  const file = path.join(root, name);
  const xml = fs.readFileSync(file, 'utf8').replace(/\s*<url>[\s\S]*?<\/url>/g, (block) => {
    const loc = (block.match(/<loc>https?:\/\/[^/]+([^<]*)<\/loc>/) || [])[1];
    if (loc && (dropped.has(loc) || dropped.has(loc + '/') || dropped.has(loc + '.html'))) { removed++; return ''; }
    return block;
  });
  fs.writeFileSync(file, xml);
}
console.log('noindex-thin: ' + dropped.size + ' pages set to noindex, ' + removed + ' sitemap entries removed, ' + kept +
  ' kept for search traffic, ' + docs.length + ' pages read');
if (dropped.size > docs.length * 0.6) throw new Error('noindex-thin: more than 60% of pages matched; refusing to ship');
