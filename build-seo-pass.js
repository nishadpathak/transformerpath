#!/usr/bin/env node
/* build-seo-pass.js — stamp titles, canonicals, JSON-LD, links and CWV
 * onto dist/ HTML. Source templates are left alone; the Netlify build
 * regenerates them before build-dist copies them here.
 *
 * Run after stamp-dist-provenance.js: node build-seo-pass.js
 */
'use strict';

const fs = require('fs');
const path = require('path');
const { assignUnique } = require('./lib/seo-fit');
const schema = require('./lib/seo-schema');
const html = require('./lib/seo-html');
const cwv = require('./lib/seo-cwv');
const catalog = require('./lib/seo-catalog');
const monetization = require('./lib/monetization-cta');
const directoriesAeo = require('./lib/directories-aeo');
const tendersAeo = require('./lib/tenders-aeo');
const citableCore = require('./lib/citable-core');

const DIST = process.argv[2] || 'dist';

function walk(dir, out) {
  if (!fs.existsSync(dir)) return out;
  fs.readdirSync(dir, { withFileTypes: true }).forEach(function (e) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p, out);
    else if (e.name.endsWith('.html') && e.name !== 'fo-verify.html' && e.name !== 'yandex_3a60c13f0b62b4c1.html') out.push(p);
  });
  return out;
}

function relOf(file) {
  return path.relative(DIST, file).split(path.sep).join('/');
}

function relatedHtml(links, heading) {
  if (!links || !links.length) return '';
  return '<section data-tp-seo="related" aria-label="Related pages" class="container" style="margin-top:28px;padding-bottom:32px">' +
     '<h2>' + html.esc(heading || 'Related on TransformerPath') + '</h2><ul>' +
    links.map(function (l) {
      return '<li><a href="' + html.esc(l.href) + '">' + html.esc(l.text) + '</a></li>';
    }).join('') + '</ul></section>';
}

function plantAnchors(source) {
  return source.replace(/<h2(\s[^>]*)?>(\s*Confirmed manufacturing[^<]*)<\/h2>/gi, function (full, attrs, text) {
    if (attrs && /\bid\s*=/.test(attrs)) return full;
    return '<h2 id="plants"' + (attrs || '') + '>' + text + '</h2>';
  });
}


/* Reach stamps (2026-12-19): complete OG/Twitter cards, RSS
 * discoverability, footer Facebook/Instagram/RSS links and page-level
 * share buttons on guides/intel/tenders. Plain links only — no SDK,
 * no embed, no tracking script. Idempotent: re-running replaces the
 * share block and never duplicates head/footer links. */
const TP_X = 'https://x.com/transformerpath';
const TP_FACEBOOK = 'https://www.facebook.com/profile.php?id=61597597895899';
const TP_INSTAGRAM = 'https://www.instagram.com/transformer.path/';
const TP_RSS = 'https://transformerpath.com/intel-feed.xml';
const TP_OG_IMAGE = 'https://transformerpath.com/brand/og-image.png';

function ogContent(source, prop) {
  const re = new RegExp('<meta[^>]*property=["\']' + prop + '["\'][^>]*content=["\']([^"\']*)["\']', 'i');
  const m = String(source).match(re);
  return m ? m[1] : '';
}

function ensureHeadReach(source, item) {
  let out = String(source);
  if (!ogContent(out, 'og:type')) out = html.upsertMetaProperty(out, 'og:type', 'website');
  if (!ogContent(out, 'og:site_name')) out = html.upsertMetaProperty(out, 'og:site_name', 'TransformerPath');
  if (!ogContent(out, 'og:image')) out = html.upsertMetaProperty(out, 'og:image', TP_OG_IMAGE);
  const image = ogContent(out, 'og:image') || TP_OG_IMAGE;
  out = html.upsertMetaName(out, 'twitter:card', 'summary_large_image');
  out = html.upsertMetaName(out, 'twitter:site', '@transformerpath');
  out = html.upsertMetaName(out, 'twitter:title', item.title);
  out = html.upsertMetaName(out, 'twitter:description', item.description);
  out = html.upsertMetaName(out, 'twitter:image', image);
  if (out.indexOf('rel="alternate" type="application/rss+xml"') === -1 &&
      out.indexOf("rel='alternate' type='application/rss+xml'") === -1) {
    out = out.replace(/<\/head>/i,
      '<link rel="alternate" type="application/rss+xml" title="TransformerPath Daily Intel" href="' + TP_RSS + '"></head>');
  }
  return out;
}

function ensureFooterSocial(source) {
  let out = String(source);
  const links = [];
  if (!/tp-x-follow/.test(out)) {
    links.push('<a class="tp-li-btn tp-x-follow" href="' + TP_X + '" target="_blank" rel="noopener" aria-label="TransformerPath on X">Follow us on X</a>');
  }
  if (out.indexOf(TP_FACEBOOK) === -1) {
    links.push('<a class="tp-li-btn tp-fb-follow" href="' + TP_FACEBOOK + '" target="_blank" rel="noopener" aria-label="TransformerPath on Facebook">Follow us on Facebook</a>');
  }
  if (out.indexOf(TP_INSTAGRAM) === -1) {
    links.push('<a class="tp-li-btn tp-ig-follow" href="' + TP_INSTAGRAM + '" target="_blank" rel="noopener" aria-label="TransformerPath on Instagram">Follow us on Instagram</a>');
  }
  if (out.indexOf('href="/intel-feed.xml"') === -1 && out.indexOf('href="' + TP_RSS + '"') === -1) {
    links.push('<a class="tp-li-btn tp-rss-follow" href="/intel-feed.xml" aria-label="TransformerPath Daily Intel RSS feed">Daily Intel RSS</a>');
  }
  if (!links.length || !/<\/footer>/i.test(out)) return out;
  const block = links.join('');
  const liFollow = /(<a\b[^>]*\btp-li-follow\b[^>]*>[\s\S]*?<\/a>)/i;
  if (liFollow.test(out)) return out.replace(liFollow, '$1' + block);
  const xFollow = /(<a\b[^>]*\btp-x-follow\b[^>]*>[\s\S]*?<\/a>)/i;
  if (xFollow.test(out)) return out.replace(xFollow, '$1' + block);
  if (/<div class="copyright">/.test(out)) return out.replace('<div class="copyright">', block + '<div class="copyright">');
  return out.replace(/<\/footer>/i, block + '</footer>');
}

function shareBlock(item) {
  const url = item.canonical;
  const utm = function (source) {
    return url + (url.indexOf('?') === -1 ? '?' : '&') +
      'utm_source=' + source + '&utm_medium=social&utm_campaign=page_share';
  };
  const x = 'https://x.com/intent/post?text=' + encodeURIComponent(item.title) +
    '&url=' + encodeURIComponent(utm('x')) + '&via=transformerpath';
  const linkedin = 'https://www.linkedin.com/sharing/share-offsite/?url=' + encodeURIComponent(utm('linkedin'));
  const facebook = 'https://www.facebook.com/sharer/sharer.php?u=' + encodeURIComponent(utm('facebook'));
  const mail = 'mailto:?subject=' + encodeURIComponent(item.title) +
    '&body=' + encodeURIComponent(item.title + '\n' + utm('email'));
  const link = function (href, label) {
    return '<a class="btn btn-outline" href="' + html.esc(href) + '" target="_blank" rel="noopener">' + label + '</a>';
  };
  return '<section data-tp-share="1" aria-label="Share this page" class="container" ' +
    'style="margin-top:28px;padding-bottom:8px"><h2 style="margin:0 0 10px;font-size:1.05rem">Share this page</h2>' +
    '<p style="margin:0;display:flex;flex-wrap:wrap;gap:8px">' +
    link(x, 'Share on X') + link(linkedin, 'Share on LinkedIn') +
    link(facebook, 'Share on Facebook') +
    '<a class="btn btn-outline" href="' + html.esc(mail) + '">Share by email</a>' +
    '<a class="btn btn-outline" href="/intel-feed.xml">Daily Intel RSS</a>' +
    '</p></section>';
}

function stampShare(source, item, rel) {
  let out = String(source).replace(/<section data-tp-share="1"[\s\S]*?<\/section>/g, '');
  if (item.noindex) return out;
  const n = String(rel || '').split('\\').join('/');
  const shareable = n === 'intel.html' || /^intel\//.test(n) ||
    n === 'tenders.html' || /^tenders\//.test(n) || /^guides\//.test(n);
  if (!shareable) return out;
  const block = shareBlock(item);
  const relatedAt = out.indexOf('<section data-tp-seo="related"');
  if (relatedAt >= 0) return out.slice(0, relatedAt) + block + out.slice(relatedAt);
  if (/<\/main>/i.test(out)) return out.replace(/<\/main>/i, block + '</main>');
  return out.replace(/<\/body>/i, block + '</body>');
}

function applyOne(file, item, fontFiles, cache) {
  let source = fs.readFileSync(file, 'utf8');
  const lang = (source.match(/<html[^>]*\blang=["']([^"']+)["']/i) || [])[1] || 'en';
  item.lang = lang;
  source = plantAnchors(source);
  if (item.noindex && !/noindex/i.test(html.metaContent(source, 'robots'))) {
    source = html.upsertMetaName(source, 'robots', 'noindex, follow');
  }
  source = html.replaceTitle(source, item.title);
  source = html.upsertMetaName(source, 'description', item.description);
  source = html.upsertMetaProperty(source, 'og:title', item.title);
  source = html.upsertMetaProperty(source, 'og:description', item.description);
  source = html.upsertMetaProperty(source, 'og:url', item.canonical);
  source = html.upsertMetaProperty(source, 'og:site_name', 'TransformerPath');
  source = html.upsertMetaName(source, 'author', 'TransformerPath');
  source = html.upsertMetaProperty(source, 'og:locale', /^es\\b/i.test(lang) ? 'es_ES' : 'en_US');
  // Keep page-specific social images, but give pages without one a useful
  // crawl/share preview and expose accessible alternative text to platforms.
  if (!/<meta[^>]+property=["']og:image["']/i.test(source)) {
    source = html.upsertMetaProperty(source, 'og:image', schema.ORIGIN + '/brand/og-image.png');
  }
  const socialImage = (source.match(/<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["']/i) || [])[1] || '';
  if (socialImage && !/<meta[^>]+property=["']og:image:alt["']/i.test(source)) {
    source = html.upsertMetaProperty(source, 'og:image:alt', item.title + ' — TransformerPath');
  }
  if (socialImage && !/<meta[^>]+name=["']twitter:image:alt["']/i.test(source)) {
    source = html.upsertMetaName(source, 'twitter:image:alt', item.title + ' — TransformerPath');
  }
  source = html.setCanonical(source, item.canonical);
  source = ensureHeadReach(source, item);
  const keptFaq = html.visibleSourceFaq(source);
  source = html.stripReplacedJsonLd(source);
  const nodes = schema.siteNodes().concat([
    schema.breadcrumbNode(item.self, item.crumbs)
  ]).concat(item.nodes || []);
  source = html.setGraph(source, schema.graph(nodes));
  source = html.syncWebPageDescription(source, item.description);
  source = html.ensureCrumbs(source, item.crumbs);
  source = html.setRelated(source, relatedHtml(item.related, item.relatedHeading));
  if (!item.noindex) source = monetization.stampCta(source, relOf(file));
  source = stampShare(source, item, relOf(file));
  source = ensureFooterSocial(source);
  /* Directory hubs regenerate before dist; stamp the answer-first AEO
   * block + FAQPage here so it survives (stripReplacedJsonLd above
   * removes source FAQPage nodes). No-op on non-hub pages. */
  source = directoriesAeo.stamp(source, relOf(file));
  /* Tenders hub Q&A + FAQPage, same regeneration reason; stamped
   * before citable-core so the citable answer still leads. */
  source = tendersAeo.stamp(source, relOf(file));
  /* Citable-core AEO answer below the H1 of the main hubs; re-stamped
   * here so it survives hub regeneration. No-op elsewhere. */
  source = citableCore.stamp(source, relOf(file));
  /* Source FAQ markup that stripReplacedJsonLd removed comes back when
   * nothing above produced a FAQPage, limited to questions shown on the
   * page (see visibleSourceFaq). */
  if (!item.noindex && keptFaq.length && !html.hasFaqPage(source)) {
    source = html.setFaqGraph(source, item.canonical, keptFaq);
  }
  source = cwv.apply(source, relOf(file), DIST, cache, fontFiles);
  fs.writeFileSync(file, source);
}

function hrefsIn(source, fromRel) {
  const out = [];
  const re = /\shref=["']([^"']+)["']/gi;
  let m;
  while ((m = re.exec(source))) {
    let href = m[1].split('#')[0].split('?')[0];
    if (!href || /^(?:mailto:|tel:|javascript:|data:)/i.test(href)) continue;
    if (/^https?:\/\//i.test(href)) {
      if (href.indexOf(schema.ORIGIN) !== 0) continue;
      href = href.slice(schema.ORIGIN.length) || '/';
    } else if (href.charAt(0) !== '/') {
      const dir = fromRel.indexOf('/') === -1 ? '' : fromRel.replace(/[^/]+$/, '');
      href = '/' + path.posix.normalize(dir + href);
    }
    if (href.endsWith('/index.html')) href = href.slice(0, -'index.html'.length);
    if (href === '/index.html') href = '/';
    if (href.length > 1 && href.endsWith('/')) href = href;
    out.push(href);
  }
  return out;
}

function orphanNav(links) {
  return '<nav data-tp-seo="orphans" aria-label="Pages in this section" style="margin-top:22px"><h2>Also in this section</h2><ul>' +
    links.map(function (l) {
      return '<li><a href="' + html.esc(l.href) + '">' + html.esc(l.text) + '</a></li>';
    }).join('') + '</ul></nav>';
}

async function main() {
  if (!fs.existsSync(DIST)) {
    console.error('build-seo-pass: ' + DIST + '/ is missing — run node build-dist.js first');
    process.exit(1);
  }
  const cat = catalog.create();
  const files = walk(DIST, []);
  const fontFiles = await cwv.latinFontFiles();
  const cache = {};
  const items = files.map(function (file) {
    const rel = relOf(file);
    const source = fs.readFileSync(file, 'utf8');
    const d = catalog.draft(rel, source, cat);
    d.file = file;
    d.pads = d.padsTitle;
    d.draft = d.draftTitle;
    return d;
  });
  const eventProfiles = [];
  const otherPages = [];
  items.forEach(function (item) {
    if (item.eventProfile) eventProfiles.push(item);
    else otherPages.push(item);
  });
  /* Title window max is 60 (census V4 counts >60 as a defect; FIX-ALL
   * 2026-12-26). Was 65, which let the disambiguator re-lengthen fitted
   * titles back over the budget. */
  assignUnique(otherPages, 'title', 12, 60);
  assignUnique(eventProfiles, 'title', 12, 60);
  items.forEach(function (item) {
    item.draft = item.draftDesc;
    item.pads = item.padsDesc;
  });
  assignUnique(items, 'description', 140, 160);

  items.forEach(function (item) { applyOne(item.file, item, fontFiles, cache); });

  const byPath = {};
  items.forEach(function (item) { byPath[html.publicPath(item.rel)] = item; });
  const inbound = {};
  Object.keys(byPath).forEach(function (p) { inbound[p] = 0; });
  items.forEach(function (item) {
    const source = fs.readFileSync(item.file, 'utf8');
    hrefsIn(source, item.rel).forEach(function (href) {
      if (inbound[href] != null) inbound[href]++;
      else if (inbound[href + '/'] != null) inbound[href + '/']++;
      else if (href.length > 1 && href.endsWith('/') && inbound[href.slice(0, -1)] != null) inbound[href.slice(0, -1)]++;
    });
  });

  const extra = {};
  items.forEach(function (item) {
    if (item.noindex) return;
    const pub = html.publicPath(item.rel);
    if (pub === '/') return;
    if (inbound[pub]) return;
    let hubRel = 'index.html';
    if (item.rel.indexOf('/') !== -1) {
      const top = item.rel.split('/')[0];
      if (fs.existsSync(path.join(DIST, top + '.html'))) hubRel = top + '.html';
      else if (fs.existsSync(path.join(DIST, top, 'index.html'))) hubRel = top + '/index.html';
    }
    if (hubRel === item.rel) hubRel = 'index.html';
    if (!extra[hubRel]) extra[hubRel] = [];
    extra[hubRel].push({ href: pub, text: item.title });
  });

  Object.keys(extra).forEach(function (hubRel) {
    const file = path.join(DIST, hubRel);
    if (!fs.existsSync(file)) return;
    let source = fs.readFileSync(file, 'utf8');
    source = source.replace(/<nav data-tp-seo="orphans"[\s\S]*?<\/nav>/g, '');
    const nav = orphanNav(extra[hubRel]);
    if (/<\/main>/i.test(source)) source = source.replace(/<\/main>/i, nav + '</main>');
    else source = source.replace(/<\/body>/i, nav + '</body>');
    fs.writeFileSync(file, source);
  });

  const robots = path.join(DIST, 'robots.txt');
  let robotsTxt = fs.existsSync(robots) ? fs.readFileSync(robots, 'utf8') : 'User-agent: *\nAllow: /\n';
  if (!/Sitemap:\s*https:\/\/transformerpath\.com\/sitemap\.xml/i.test(robotsTxt)) {
    robotsTxt = robotsTxt.replace(/\s*$/, '\n') + 'Sitemap: https://transformerpath.com/sitemap.xml\n';
    fs.writeFileSync(robots, robotsTxt);
  }

  const langs = {};
  items.forEach(function (item) { langs[item.lang || 'en'] = 1; });
  console.log('SEO pass: ' + items.length + ' pages, orphan hubs ' + Object.keys(extra).length +
    ', font preloads ' + fontFiles.length + ', languages ' + Object.keys(langs).join(','));
}

main().catch(function (err) {
  console.error(err);
  process.exit(1);
});
