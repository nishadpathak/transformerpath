/* Static directory link sections for hub pages.
 *
 * Several hubs (education, services, logistics, events) render their profile
 * cards from embedded JSON, so the profile URLs exist only after JavaScript
 * runs. Crawlers that do not render, or render late, see orphan pages: the
 * 2026-12-10 indexation audit found 495 sitemap URLs with no static inlink,
 * 380 of them events. This module injects a plain HTML index of the
 * indexable pages under a segment into its hub page. The section is marked
 * so re-running a builder replaces it instead of duplicating it, and only
 * pages that are not noindex are linked, so the list cannot drift from the
 * sitemap's indexable set for that segment.
 */
'use strict';
const fs = require('fs');
const path = require('path');

const START = '<!-- tp-static-directory-links:start -->';
const END = '<!-- tp-static-directory-links:end -->';

function esc(s) {
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function decodeEntities(s) {
  return String(s || '')
    .replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'");
}

function isNoindex(html) {
  if (/http-equiv=["']refresh["']/i.test(html)) return true;
  const robots = html.match(/<meta[^>]*name=["']robots["'][^>]*>/i);
  return !!(robots && /noindex/i.test(robots[0]));
}

function labelFor(html, slug) {
  const title = html.match(/<title[^>]*>([^<]*)<\/title>/i);
  let label = title ? decodeEntities(title[1]).replace(/\s+/g, ' ').trim() : '';
  label = label
    .replace(/\s*\|\s*Transformer Events\s*\|\s*TransformerPath\s*$/i, '')
    .replace(/\s*\|\s*TransformerPath\s*$/i, '')
    .replace(/\s*[—-]\s*TransformerPath\s*$/i, '')
    .trim();
  return label || slug.replace(/-/g, ' ');
}

/* Indexable pages directly under <root>/<segment>/<slug>/index.html.
 * Locale subpages (…/<slug>/es/) are reached via hreflang from the parent
 * profile, so they are deliberately not listed here. */
function collect(root, segment) {
  const dir = path.join(root, segment);
  let names = [];
  try { names = fs.readdirSync(dir); } catch (e) { return []; }
  const items = [];
  names.sort().forEach(function (slug) {
    const file = path.join(dir, slug, 'index.html');
    let html = '';
    try {
      if (!fs.statSync(path.join(dir, slug)).isDirectory()) return;
      html = fs.readFileSync(file, 'utf8');
    } catch (e) { return; }
    if (isNoindex(html)) return;
    items.push({ slug: slug, href: '/' + segment + '/' + slug + '/', label: labelFor(html, slug) });
  });
  items.sort(function (a, b) { return a.label.localeCompare(b.label) || a.slug.localeCompare(b.slug); });
  return items;
}

function sectionHtml(items, heading) {
  if (!items.length) return '';
  const lis = items.map(function (item) {
    return '<li><a href="' + esc(item.href) + '">' + esc(item.label) + '</a></li>';
  }).join('');
  return START +
    '<section class="tp-static-directory" aria-label="' + esc(heading) + '">' +
    '<details><summary>' + esc(heading) + ' (' + items.length + ')</summary>' +
    '<ul style="columns:2;column-gap:32px;line-height:1.7;padding-left:20px">' + lis + '</ul>' +
    '</details></section>' + END;
}

/* Insert or replace the marked section in a hub page. Returns item count. */
function inject(hubFile, segment, heading, root) {
  root = root || process.cwd();
  const items = collect(root, segment);
  if (!items.length) return 0;
  let html = fs.readFileSync(hubFile, 'utf8');
  const section = sectionHtml(items, heading);
  const marked = new RegExp(START.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') +
    '[\\s\\S]*?' + END.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  if (marked.test(html)) {
    html = html.replace(marked, section);
  } else if (html.indexOf('</main>') !== -1) {
    html = html.replace('</main>', section + '</main>');
  } else if (html.indexOf('</body>') !== -1) {
    html = html.replace('</body>', section + '</body>');
  } else {
    html += section;
  }
  fs.writeFileSync(hubFile, html);
  return items.length;
}

module.exports = { collect: collect, sectionHtml: sectionHtml, inject: inject, START: START, END: END };
