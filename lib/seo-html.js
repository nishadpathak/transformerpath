/* Small HTML helpers for the dist SEO pass. */
'use strict';

const { ORIGIN } = require('./seo-schema');

/* Smart quotes inside JSON-LD string values are valid JSON but break naive
 * parsers and copy-paste reuse; emit straight quotes/apostrophes only. */
function jsonLd(data) {
  return JSON.stringify(data).replace(/[\u201c\u201d]/g, "'").replace(/[\u2018\u2019]/g, "'");
}
function esc(s) {
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function decode(s) {
  return String(s || '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&#(\d+);/g, function (_, n) { return String.fromCharCode(Number(n)); });
}

function stripTags(s) {
  return decode(String(s || '').replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();
}

function publicPath(rel) {
  const r = String(rel || '').split('\\').join('/');
  if (r === 'index.html') return '/';
  if (r.endsWith('/index.html')) return '/' + r.slice(0, -'index.html'.length);
  return '/' + r;
}

function publicUrl(rel) {
  return ORIGIN + publicPath(rel);
}

function isNoindex(html) {
  if (/http-equiv=["']refresh["']/i.test(html)) return true;
  const m = html.match(/<meta[^>]*name=["']robots["'][^>]*>/i);
  if (!m) return false;
  return /noindex/i.test(m[0]);
}

/* Drop one element and anything nested inside it. Badge links and the
 * sourced-label tooltip sit in the heading; they are not the page name. */
function dropClassed(html, className) {
  const re = new RegExp('<([a-z0-9]+)\\b[^>]*\\bclass\\s*=\\s*["\'][^"\']*\\b' + className + '\\b[^"\']*["\'][^>]*>', 'gi');
  const src = String(html || '');
  let out = '';
  let last = 0;
  let m;
  while ((m = re.exec(src))) {
    out += src.slice(last, m.index);
    const tag = m[1].toLowerCase();
    const open = '<' + tag;
    const close = '</' + tag + '>';
    let depth = 1;
    let i = re.lastIndex;
    const lower = src.toLowerCase();
    while (depth > 0 && i < src.length) {
      const nextOpen = lower.indexOf(open, i);
      const nextClose = lower.indexOf(close, i);
      if (nextClose < 0) { i = src.length; break; }
      if (nextOpen >= 0 && nextOpen < nextClose) {
        depth += 1;
        i = nextOpen + open.length;
      } else {
        depth -= 1;
        i = nextClose + close.length;
      }
    }
    last = i;
    re.lastIndex = i;
  }
  return out + src.slice(last);
}

function h1(html) {
  const m = html.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/i);
  if (!m) return '';
  let inner = m[1].replace(/<button\b[\s\S]*?<\/button>/gi, ' ');
  inner = dropClassed(inner, 'event-badge');
  inner = dropClassed(inner, 'event-stand');
  inner = dropClassed(inner, 'tp-prov(?!-)');
  return stripTags(inner);
}

function attr(tag, name) {
  const re = new RegExp('\\b' + name + '\\s*=\\s*("([^"]*)"|\'([^\']*)\')', 'i');
  const m = String(tag || '').match(re);
  if (!m) return '';
  return decode(m[2] != null ? m[2] : m[3]);
}

function metaContent(html, name) {
  const tagRe = /<meta\b[^>]*>/gi;
  let m;
  while ((m = tagRe.exec(html))) {
    if (attr(m[0], 'name').toLowerCase() !== String(name).toLowerCase()) continue;
    return attr(m[0], 'content');
  }
  return '';
}

function replaceTitle(html, title) {
  const tag = '<title>' + esc(title) + '</title>';
  if (/<title>[\s\S]*?<\/title>/i.test(html)) return html.replace(/<title>[\s\S]*?<\/title>/i, tag);
  return html.replace(/<\/head>/i, tag + '</head>');
}

function upsertMetaName(html, name, value) {
  const tag = '<meta name="' + name + '" content="' + esc(value) + '">';
  const re = new RegExp('<meta[^>]*name=["\']' + name + '["\'][^>]*>', 'i');
  if (re.test(html)) return html.replace(re, tag);
  return html.replace(/<\/head>/i, tag + '</head>');
}

function upsertMetaProperty(html, prop, value) {
  const tag = '<meta property="' + prop + '" content="' + esc(value) + '">';
  const re = new RegExp('<meta[^>]*property=["\']' + prop + '["\'][^>]*>', 'i');
  if (re.test(html)) return html.replace(re, tag);
  return html.replace(/<\/head>/i, tag + '</head>');
}

function setCanonical(html, url) {
  html = html.replace(/<link[^>]*rel=["']canonical["'][^>]*>/gi, '');
  return html.replace(/<\/head>/i, '<link rel="canonical" href="' + esc(url) + '"></head>');
}

const STRIP_TYPES = {
  Organization: 1,
  WebSite: 1,
  BreadcrumbList: 1,
  Event: 1,
  NewsArticle: 1,
  FAQPage: 1,
  LocalBusiness: 1,
  Dataset: 1,
  OfferCatalog: 1
};

function stripReplacedJsonLd(html) {
  /* The events index script is replaced by the SEO graph. Leaving it would
   * keep a second ItemList with the same @id, so every event is listed twice. */
  html = html.replace(/<script\b[^>]*\bid=["']events-ld["'][^>]*>[\s\S]*?<\/script>/gi, '');
  return html.replace(/<script[^>]*type=["']application\/ld\+json["'][^>]*>[\s\S]*?<\/script>/gi, function (full) {
    const body = full.replace(/^<script[^>]*>/i, '').replace(/<\/script>$/i, '');
    let data;
    try { data = JSON.parse(body); }
    catch (e) { return full; }
    if (data && data['@graph']) {
      data['@graph'] = data['@graph'].filter(function (n) { return !(n && STRIP_TYPES[n['@type']]); });
      if (!data['@graph'].length) return '';
      return '<script type="application/ld+json">' + jsonLd(data) + '</script>';
    }
    if (data && STRIP_TYPES[data['@type']]) return '';
    return '<script type="application/ld+json">' + jsonLd(data) + '</script>';
  });
}

/* The meta tag is fitted to 140–160 characters. A WebPage block that
 * still carries the uncut lead would disagree with that tag. */
function syncWebPageDescription(html, description) {
  if (!description) return html;
  return String(html).replace(/<script\b([^>]*type=["']application\/ld\+json["'][^>]*)>([\s\S]*?)<\/script>/gi, function (full, attrs, body) {
    let data;
    try { data = JSON.parse(body); }
    catch (e) { return full; }
    let changed = false;
    function visit(node) {
      if (!node || typeof node !== 'object') return;
      if (Array.isArray(node)) { node.forEach(visit); return; }
      if (node['@type'] === 'WebPage' && Object.prototype.hasOwnProperty.call(node, 'description') && node.description !== description) {
        node.description = description;
        changed = true;
      }
      if (Array.isArray(node['@graph'])) node['@graph'].forEach(visit);
    }
    visit(data);
    if (!changed) return full;
    return '<script' + attrs + '>' + jsonLd(data) + '</script>';
  });
}

function setGraph(html, obj) {
  html = html.replace(/<!--tp-seo-graph-->[\s\S]*?<!--\/tp-seo-graph-->/g, '');
  const block = '<!--tp-seo-graph--><script type="application/ld+json">' + jsonLd(obj) + '</script><!--/tp-seo-graph-->';
  return html.replace(/<\/head>/i, block + '</head>');
}

function setRelated(html, inner) {
  html = html.replace(/<section data-tp-seo="related"[\s\S]*?<\/section>/g, '');
  if (!inner) return html;
  if (/<\/main>/i.test(html)) return html.replace(/<\/main>/i, inner + '</main>');
  return html.replace(/<\/body>/i, inner + '</body>');
}

function ensureCrumbs(html, crumbs) {
  html = html.replace(/<nav data-tp-seo="crumbs"[\s\S]*?<\/nav>/g, '');
  /* Replace a template breadcrumb (often missing Home / country) with
   * the canonical trail that matches the BreadcrumbList JSON-LD. */
  html = html.replace(/<nav\b[^>]*aria-label=["']Breadcrumb["'][^>]*>[\s\S]*?<\/nav>/gi, '');
  const main = html.match(/<main\b[^>]*>/i);
  if (!main) return html;
  const nav = '<nav data-tp-seo="crumbs" class="container" aria-label="Breadcrumb" style="font-size:.8rem;color:var(--muted);margin:0 auto 12px;padding-top:14px">' +
    crumbs.map(function (c, i) {
      const last = i === crumbs.length - 1;
      const bit = last ? '<span aria-current="page">' + esc(c.name) + '</span>' : '<a href="' + esc(c.item.replace(ORIGIN, '') || '/') + '" style="color:var(--accent)">' + esc(c.name) + '</a>';
      return bit;
    }).join(' › ') + '</nav>';
  return html.replace(main[0], main[0] + nav);
}

/* Source FAQPage questions whose question and answer are both shown on
 * the page. stripReplacedJsonLd drops every FAQPage node so the SEO pass
 * can rebuild the graph; for pages whose own markup answered questions
 * (knowledge answers, market and component pages) this keeps the ones a
 * reader can actually see, so the markup never claims hidden content. */
function normText(s) {
  return stripTags(s).toLowerCase().replace(/[\u2018\u2019]/g, "'").replace(/[\u201c\u201d]/g, '"')
    .replace(/[\u2013\u2014]/g, '-').replace(/\s+/g, ' ').trim();
}

function sourceFaqEntities(html) {
  const out = [];
  String(html).replace(/<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi, function (full, body) {
    let data;
    try { data = JSON.parse(body); }
    catch (e) { return full; }
    const pool = [];
    (function visit(node) {
      if (!node || typeof node !== 'object') return;
      if (Array.isArray(node)) { node.forEach(visit); return; }
      if (node['@type'] === 'FAQPage') pool.push(node);
      if (Array.isArray(node['@graph'])) node['@graph'].forEach(visit);
    })(data);
    pool.forEach(function (faq) {
      [].concat(faq.mainEntity || []).forEach(function (q) {
        if (!q || q['@type'] !== 'Question' || !q.name) return;
        const a = q.acceptedAnswer && (Array.isArray(q.acceptedAnswer) ? q.acceptedAnswer[0] : q.acceptedAnswer);
        if (!a || !a.text) return;
        out.push({ name: stripTags(q.name), text: stripTags(a.text) });
      });
    });
    return full;
  });
  return out;
}

function visibleSourceFaq(html) {
  const entities = sourceFaqEntities(html);
  if (!entities.length) return [];
  const body = (String(html).match(/<body\b[^>]*>([\s\S]*)<\/body>/i) || [])[1] || '';
  const visible = normText(body.replace(/<script\b[\s\S]*?<\/script>/gi, ' ').replace(/<style\b[\s\S]*?<\/style>/gi, ' '));
  const seen = {};
  return entities.filter(function (e) {
    const q = normText(e.name).replace(/[?.\s]+$/, '');
    const a = normText(e.text).slice(0, 80).replace(/[.\s]+$/, '');
    if (q.length < 8 || a.length < 20 || seen[q]) return false;
    if (visible.indexOf(q) === -1 || visible.indexOf(a) === -1) return false;
    seen[q] = true;
    return true;
  }).map(function (e) {
    return { '@type': 'Question', name: e.name, acceptedAnswer: { '@type': 'Answer', text: e.text } };
  });
}

function hasFaqPage(html) {
  return /"@type"\s*:\s*"FAQPage"/.test(String(html));
}

function setFaqGraph(html, pageUrl, questions) {
  html = html.replace(/<!--tp-seo-faq-->[\s\S]*?<!--\/tp-seo-faq-->/g, '');
  if (!questions || !questions.length) return html;
  const obj = { '@context': 'https://schema.org', '@type': 'FAQPage', '@id': pageUrl + '#faq', url: pageUrl, mainEntity: questions };
  const block = '<!--tp-seo-faq--><script type="application/ld+json">' + jsonLd(obj) + '</script><!--/tp-seo-faq-->';
  return html.replace(/<\/head>/i, block + '</head>');
}

module.exports = {
  esc: esc,
  decode: decode,
  stripTags: stripTags,
  publicPath: publicPath,
  publicUrl: publicUrl,
  isNoindex: isNoindex,
  h1: h1,
  metaContent: metaContent,
  replaceTitle: replaceTitle,
  upsertMetaName: upsertMetaName,
  upsertMetaProperty: upsertMetaProperty,
  setCanonical: setCanonical,
  stripReplacedJsonLd: stripReplacedJsonLd,
  syncWebPageDescription: syncWebPageDescription,
  setGraph: setGraph,
  setRelated: setRelated,
  ensureCrumbs: ensureCrumbs,
  visibleSourceFaq: visibleSourceFaq,
  hasFaqPage: hasFaqPage,
  setFaqGraph: setFaqGraph
};
