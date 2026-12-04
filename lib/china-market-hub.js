'use strict';

const fs = require('node:fs');
const { accessoryPublicSlug } = require('./accessory-slug');
const OEM_LABELS = {
  PT: 'Power transformers / 电力变压器',
  DT: 'Distribution transformers / 配电变压器',
  DRY: 'Dry-type transformers / 干式变压器',
  SR: 'Reactors / 电抗器',
  TX: 'Specialty transformers / 特种变压器',
  IT: 'Instrument transformers / 互感器'
};
const PART_LABELS = {
  'Bushings (HV, LV)': '套管',
  'Tap changers (OLTC / DETC)': '分接开关',
  'CRGO (core steel)': '取向硅钢',
  'Pressboard / insulation materials': '绝缘纸板 绝缘材料',
  'Radiators / cooling systems': '散热器 冷却系统',
  'Transformer oil / ester fluids': '变压器油 酯类绝缘液',
  'Copper / CTC conductors': '铜导体 换位导线'
};
const collator = new Intl.Collator('en', { sensitivity: 'base' });
const esc = (value) => String(value ?? '').replace(/[&<>"']/g, (c) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
}[c]));

function profilePath(dir, slug) {
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug || '')) return '';
  const path = dir + '/' + slug + '/';
  return fs.existsSync(path + 'index.html') ? '/' + path : '';
}

function directoryRows(makers, suppliers, makerSlug) {
  const rows = new Map();
  function add(kind, name, city, categories, slug) {
    const href = profilePath(kind === 'oem' ? 'manufacturers' : 'accessories', slug);
    const key = kind + ':' + (href || name.trim().toLowerCase());
    const prior = rows.get(key);
    if (prior) {
      prior.categories = [...new Set([...prior.categories, ...categories])];
      return;
    }
    rows.set(key, { kind, name, city, categories, slug: href ? slug : '', href });
  }
  for (const oem of makers) {
    const categories = String(oem.types || '').split(/[\s,]+/).map((code) => OEM_LABELS[code]).filter(Boolean);
    add('oem', oem.name, oem.city, categories, makerSlug(oem.name));
  }
  for (const part of suppliers) {
    const categories = (part.categories || []).map((label) => PART_LABELS[label] ? label + ' / ' + PART_LABELS[label] : label);
    add('parts', part.name, part.city, categories, accessoryPublicSlug(part));
  }
  return Array.from(rows.values()).sort((a, b) => collator.compare(a.name, b.name) || a.kind.localeCompare(b.kind));
}

function renderHeader() {
  return `<section class="china-hero" aria-label="China sourcing routes">
<div data-china-switch></div>
<p lang="zh-Hans" class="china-eyebrow">中国变压器采购与供应商目录</p>
<p>Find transformer manufacturers and component suppliers in China. Shortlist the companies you want reviewed, then carry the list into a private RFQ. Directory entries are starting points, not proof of stock, factory capability or project approval.</p>
<div class="china-actions"><a class="btn btn-amber" href="#china-directory">Browse suppliers</a><a class="btn btn-outline" data-china-local-link href="/rfq.html#part-rfq-form">Start a private RFQ</a><a class="btn btn-outline" data-china-local-link href="/list-company.html">List or update your company</a></div>
<nav class="china-actions china-jump" aria-label="China hub sections"><a href="#china-quote-check">Compare lead times</a> <a href="#china-plant-evidence">Factory evidence</a> <a href="#market-open-tenders">Procurement notices</a> <a href="#china-events">Events</a></nav>
</section>`;
}

function renderDirectory(rows) {
  const options = [...new Set(rows.flatMap((row) => row.categories))].sort(collator.compare);
  const cards = rows.map((row) => {
    const title = row.href ? '<a href="' + esc(row.href) + '">' + esc(row.name) + '</a>' : '<strong>' + esc(row.name) + '</strong>';
    const cats = row.categories.length ? row.categories.join(' · ') : 'Product scope not recorded';
    return '<li class="china-row" data-china-kind="' + row.kind + '" data-china-categories="' + esc(JSON.stringify(row.categories)) + '" data-china-name="' + esc(row.name) + '">' +
      '<div class="china-row-info">' + title + '<small>' +
      '<span data-china-listing-label>' + esc(row.kind === 'oem' ? 'Transformer manufacturer' : 'Component / material supplier') + '</span>' + ' · ' + '<span data-china-listing-location>' + esc(!row.city || row.city === '—' ? 'Location not recorded' : row.city) + '</span>' + '</small><small>' + esc(cats) + '</small></div>' +
      (row.href ? '<button class="btn btn-outline" type="button" data-china-select="' + esc(row.slug) + '" aria-label="Shortlist ' + esc(row.name) + '" aria-pressed="false" hidden>Shortlist</button>' : '') + '</li>';
  }).join('\n');
  return `<section class="china-section" id="china-directory" aria-labelledby="china-directory-title">
<h2 id="china-directory-title">China supplier directory <small lang="zh-Hans">供应商目录</small></h2>
<p>Search the directory by company, listed location or product. An unrecorded product scope is not a negative match. Before awarding, ask for the exact legal seller, producing factory, model and dated evidence for your destination.</p>
<div class="china-actions"><a href="/manufacturers/china.html">Full China manufacturer census</a><a href="/directory/country/china/">All China directory entries</a></div>
<div class="china-filters" data-china-controls hidden>
<label>Company, location or product<input type="search" id="china-query" placeholder="e.g. Jiangsu, bushings, 套管"></label>
<label>Supplier type<select id="china-type"><option value="">All supplier types</option><option value="oem">Transformer manufacturers</option><option value="parts">Components &amp; materials</option></select></label>
<label>Listed product<select id="china-product"><option value="">All listed products</option>${options.map((label) => '<option>' + esc(label) + '</option>').join('')}</select></label>
<button type="button" class="btn btn-outline" id="china-reset">Clear filters</button>
</div>
<div class="china-shortlist" data-china-shortlist hidden>
<strong>Your shortlist (up to 4)</strong><p>Only directory selections go to the RFQ form. Nothing is submitted from this page, and this list does not decide which suppliers are contacted.</p>
<ul id="china-picked" aria-label="Shortlisted suppliers"></ul>
<div class="china-actions"><a class="btn btn-amber" id="china-rfq" href="/rfq.html">Continue to private RFQ</a><button class="btn btn-outline" id="china-clear" type="button" hidden>Clear shortlist</button></div>
<p id="china-list-status" role="status"></p>
</div>
<p id="china-results" role="status">${rows.length} directory entries</p>
<p data-china-empty hidden>No matches. Try a broader product or clear filters. A missing match does not establish that no supplier exists.</p>
<ol class="china-list" id="china-list" aria-label="China suppliers">${cards}</ol>
<button class="btn btn-outline" id="china-more" type="button" hidden>Show more suppliers</button>
</section>`;
}

function renderQuoteCheck() {
  return `<section class="china-section" id="china-quote-check" aria-labelledby="china-quote-title">
<h2 id="china-quote-title">What does the quoted lead time cover? <small lang="zh-Hans">交期核对</small></h2>
<p>A factory release date, delivery to site and a unit ready to energize are different milestones. Ask each supplier to quote the same milestones in writing before comparing offers.</p>
<ol><li><strong>Factory:</strong> Confirm what starts the clock, the drawing approval deadline, the factory acceptance test date and release for shipment.</li>
<li><strong>Transport:</strong> Ask for the shipping date, the named Incoterms place, who handles customs and inland freight, and the estimated arrival on site.</li>
<li><strong>Site:</strong> Record who owns unloading, installation and site acceptance, and which items are excluded. Treat energization as a separate milestone.</li></ol>
<p><a href="/buy-early/">Read the buying and factory-slot guide</a> · <a href="/learn.html">Explore transformer learning paths</a></p>
</section>`;
}

// Plant-specific manufacturer evidence, separate from group profiles and canonical counts.
const PLANTS = [
  ['Chongqing', '重庆日立能源变压器有限公司', 'chongqing', 'Power transformers, shunt reactors and HVDC converter transformers'],
  ['Hefei', '合肥日立能源变压器有限公司', 'hefei', 'Power and distribution transformers, pad-mounted units, bushings and tap changers'],
  ['Shanghai', '上海日立能源电力变压器有限公司', 'shanghai', 'Dry-type distribution transformers, including vacuum-cast units'],
  ['Zhongshan', '中山日立能源变压器有限公司', 'zhongshan', 'Power and specialty transformers']
];

function renderPlantEvidence() {
  const base = 'https://www.hitachienergy.cn/cn/zh/company/company-profile/business-in-china/';
  return `<section class="china-section" id="china-plant-evidence" aria-labelledby="china-plant-title">
<h2 id="china-plant-title">Factory evidence <small lang="zh-Hans">工厂资料</small></h2>
<p>Four Hitachi Energy sites illustrate why the producing factory matters. These are manufacturer-reported product scopes, not current offers, stock or destination approvals. Ask which plant will build the quoted unit and request its dated drawing and test evidence.</p>
<ul class="china-list">${PLANTS.map(([city, name, path, products]) => '<li class="china-row"><div class="china-row-info"><strong>' + esc(city) + '</strong> · <span lang="zh-Hans">' + esc(name) + '</span><small>' + esc(products) + '</small><a href="' + base + path + '-transformer">Manufacturer’s ' + esc(city) + ' plant page</a></div></li>').join('')}</ul>
<p><small>Source pages checked <time datetime="2026-12-02">2 Dec 2026</time>. These references are separate from the independently sourced facility register below.</small></p>
</section>`;
}

module.exports = { directoryRows, renderHeader, renderDirectory, renderQuoteCheck, renderPlantEvidence };
