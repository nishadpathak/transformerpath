/* EP Shanghai 2026 exhibitor block. Six sitemap profiles only.
 * The heading and Featured CTA flip on 6 Dec 2026 in Asia/Shanghai,
 * in the browser, so a static build does not go stale.
 * Stand lines render in the profile body, never in the H1.
 */
'use strict';

const FLIP = '2026-12-06';
const SOURCE = 'https://exhibitors.emagecompany.com/electricity/epshanghai2026.html';
const CTA = 'https://transformerpath.com/checkout/?product=featured_listing';
const HJ_POST = 'https://x.com/TheHJFamily/status/2125635910415044807';
const KEMA_POST = 'https://x.com/cesispa/status/2120182443353444679';

const ROWS = [
  {
    slug: 'shanghai-electric-tandd-group',
    href: '/manufacturers/shanghai-electric-tandd-group/',
    label: 'Shanghai Electric (T&D Group)',
    zh: '上海电气输配电集团有限公司',
    booth: 'N2B11',
    hall: 'N2',
    listMatch: true
  },
  {
    slug: 'h-j-enterprises-the-h-j-family-of-companies',
    href: '/accessories/h-j-enterprises-the-h-j-family-of-companies/',
    label: 'The H-J Family of Companies (H-J Enterprises)',
    zh: '',
    booth: 'N2F16',
    hall: 'N2',
    listMatch: false,
    source: HJ_POST
  },
  {
    slug: 'jiangsu-yawei-transformer',
    href: '/manufacturers/jiangsu-yawei-transformer/',
    label: 'Jiangsu Yawei Transformer',
    zh: '江苏亚威变压器有限公司',
    booth: 'N4A41',
    hall: 'N4',
    listMatch: true
  },
  {
    slug: 'jinguan-electric',
    href: '/manufacturers/jinguan-electric/',
    label: 'Jinguan Electric',
    zh: '金冠电气股份有限公司',
    booth: 'N4G22',
    hall: 'N4',
    listMatch: true
  },
  {
    slug: 'jiangsu-tianhua-transformer-co-ltd',
    href: '/manufacturers/jiangsu-tianhua-transformer-co-ltd/',
    label: 'Jiangsu Tianhua Transformer Co., Ltd.',
    zh: '江苏天华变压器有限公司',
    booth: 'N5S25',
    hall: 'N5',
    listMatch: true
  },
  {
    slug: 'kema-labs-chalfont-cesi-group',
    href: '/laboratories/kema-labs-chalfont-cesi-group/',
    label: 'KEMA Labs group profile',
    zh: '',
    booth: '2F71',
    hall: '',
    listMatch: false,
    source: KEMA_POST
  }
];

const SUPPRESS = {
  'chint-transformers-chint-group': true,
  'shanghai-huaming-power-equipment': true,
  'huaming-power-equipment-co-ltd': true
};

function esc(s) {
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function bySlug(slug) {
  return ROWS.filter(function (row) { return row.slug === slug; })[0] || null;
}

function sorted() {
  return ROWS.slice().sort(function (a, b) {
    if (!a.hall && b.hall) return 1;
    if (a.hall && !b.hall) return -1;
    if (a.hall !== b.hall) return a.hall < b.hall ? -1 : 1;
    return a.booth < b.booth ? -1 : a.booth > b.booth ? 1 : 0;
  });
}

function standSentence(row, past) {
  const verb = past ? 'Exhibited at' : 'Exhibiting at';
  if (row.listMatch) {
    return verb + ' EP Shanghai 2026, stand ' + row.booth + ' (per published exhibitor list)';
  }
  return verb + ' EP Shanghai 2026, stand ' + row.booth + ' (booth from the company\u2019s official post, not a confirmed list-name match)';
}

function flipScript(scope) {
  return '<script>(function(){var flip=' + JSON.stringify(FLIP) + ';var day;try{day=new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Shanghai",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date());}catch(e){day=new Date().toISOString().slice(0,10);}if(day<flip)return;var root=document.getElementById(' + JSON.stringify(scope) + ');if(!root)return;var h=root.querySelector("[data-ep-shanghai-heading]");if(h)h.textContent="Exhibited at EP Shanghai 2026";var cta=root.querySelector("[data-ep-shanghai-cta]");if(cta)cta.hidden=true;root.querySelectorAll("[data-ep-shanghai-stand-label]").forEach(function(el){el.textContent=el.textContent.replace(/^Exhibiting at/,"Exhibited at");});})();</script>';
}

function profileHtml(slug) {
  const row = bySlug(slug);
  if (!row) return '';
  const source = row.listMatch ? SOURCE : row.source;
  const id = 'ep-shanghai-stand-' + row.slug;
  return '<p id="' + esc(id) + '" class="ep-shanghai-stand" data-ep-shanghai-stand="' + esc(row.booth) + '" style="margin:10px 0 0">' +
    '<span data-ep-shanghai-stand-label>' + esc(standSentence(row, false)) + '</span> ' +
    '<a href="' + esc(source) + '" rel="noopener">Source</a></p>' +
    flipScript(id);
}

function eventBlock() {
  const rows = sorted().map(function (row) {
    return '<tr><td><a href="' + esc(row.href) + '">' + esc(row.label) + '</a></td>' +
      '<td>' + esc(row.zh) + '</td>' +
      '<td>' + esc(row.booth) + '</td>' +
      '<td>' + esc(row.hall) + '</td></tr>';
  }).join('');
  return '<section id="ep-shanghai-exhibitors" data-ep-shanghai-flip="' + FLIP + '">' +
    '<h2 id="ep-shanghai-exhibitors-heading" data-ep-shanghai-heading>Exhibiting here</h2>' +
    '<p>Exhibitors per the published exhibitor list (partial). <a href="' + esc(SOURCE) + '" rel="noopener">Published exhibitor list</a></p>' +
    '<div style="overflow-x:auto"><table class="tbl"><thead><tr><th>Exhibitor</th><th>Chinese name</th><th>Booth</th><th>Hall</th></tr></thead><tbody>' +
    rows + '</tbody></table></div>' +
    '<p>Booth N2F16 for The H-J Family of Companies is taken from the company\u2019s official post, not from a confirmed list-name match. <a href="' + esc(HJ_POST) + '" rel="noopener">Official post</a></p>' +
    '<p>Booth 2F71 for KEMA Labs is taken from the CESI group\u2019s official post and is printed as 2F71. The hall was not stated. The profile link is the KEMA Labs group profile. <a href="' + esc(KEMA_POST) + '" rel="noopener">Official post</a></p>' +
    '<p data-ep-shanghai-cta><a href="' + esc(CTA) + '">Exhibiting at EP Shanghai? Get Featured</a></p>' +
    flipScript('ep-shanghai-exhibitors') +
    '</section>';
}

module.exports = {
  FLIP: FLIP,
  SOURCE: SOURCE,
  CTA: CTA,
  ROWS: ROWS,
  SUPPRESS: SUPPRESS,
  bySlug: bySlug,
  sorted: sorted,
  standSentence: standSentence,
  profileHtml: profileHtml,
  eventBlock: eventBlock
};
