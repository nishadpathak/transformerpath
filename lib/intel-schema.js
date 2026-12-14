/* CollectionPage + ItemList JSON-LD for intel.html.
 *
 * Items are read from the intel-post articles already rendered on the page
 * (id + headline), so the schema can only list what the page shows. The SEO
 * pass adds NewsArticle nodes for the same items in dist; this block is the
 * collection itself and is refreshed by stamp-intel.js on every build, so it
 * does not go stale as the timeline rotates.
 */
'use strict';

const PAGE_URL = 'https://transformerpath.com/intel.html';

function stripTags(s) {
  return String(s || '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function intelItems(html) {
  const out = [];
  const seen = {};
  const re = /<article class="intel-post"[^>]*\bid="([^"]+)"[^>]*>([\s\S]*?)<\/article>/g;
  let m;
  while ((m = re.exec(String(html || '')))) {
    if (seen[m[1]]) continue;
    const headline = stripTags((m[2].match(/<h3\b[^>]*>([\s\S]*?)<\/h3>/i) || [])[1] || '');
    if (!headline) continue;
    seen[m[1]] = 1;
    out.push({ id: m[1], headline: headline });
  }
  return out;
}

function buildIntelSchema(html) {
  const items = intelItems(html);
  const node = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    '@id': PAGE_URL + '#collection',
    url: PAGE_URL,
    name: 'Daily Transformer Intel — tenders and awards',
    description: 'Daily transformer industry intelligence: market news by region, power grid projects, tenders, copper and CRGO material rates, new factories, green hydrogen and technology watch.',
    isPartOf: { '@type': 'WebSite', name: 'TransformerPath', url: 'https://transformerpath.com/' },
    publisher: { '@type': 'Organization', name: 'TransformerPath', url: 'https://transformerpath.com/' }
  };
  if (items.length) {
    node.mainEntity = {
      '@type': 'ItemList',
      '@id': PAGE_URL + '#latest-intel',
      name: 'Latest transformer intel items',
      numberOfItems: items.length,
      itemListElement: items.map(function (it, i) {
        return {
          '@type': 'ListItem',
          position: i + 1,
          name: it.headline,
          url: PAGE_URL + '#' + it.id
        };
      })
    };
  }
  return node;
}

/* Upsert the schema block before </head>. Idempotent: an existing
 * id="intel-ld" block is replaced, never duplicated. */
function injectIntelSchema(html) {
  const block = '<script type="application/ld+json" id="intel-ld">' +
    JSON.stringify(buildIntelSchema(html)) + '</script>';
  const existing = /<script\b[^>]*\bid="intel-ld"[^>]*>[\s\S]*?<\/script>/i;
  if (existing.test(html)) return html.replace(existing, block);
  return html.replace(/<\/head>/i, block + '\n</head>');
}

module.exports = { buildIntelSchema, injectIntelSchema, intelItems, PAGE_URL };
