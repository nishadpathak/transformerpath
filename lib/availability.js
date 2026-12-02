/* Dated company evidence. A general inventory page never proves identified shippable stock. */
'use strict';
const fs = require('fs');
const path = require('path');
const claimListing = require('./claim-listing');

const VALUES = Object.freeze({ capability: 'Can make (sourced scope)', factory_slot: 'Factory slot (dated evidence)', unit_stock: 'In-stock evidence', stock_reference: 'Availability reference only' });
const HAS_KIND = (kind) => Object.prototype.hasOwnProperty.call(VALUES, kind);

const PRICES = 'Featured $299/yr, Featured + Verified $699/yr, Component Sponsor $199/mo.';

function esc(s) {
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function validDate(input) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(input || '')) return false;
  const ms = Date.parse(input + 'T00:00:00Z');
  return Number.isFinite(ms) && new Date(ms).toISOString().slice(0,10) === input;
}

function hasText(str) { return typeof str === 'string' && str.trim().length > 0 && str.trim().length <= 120; }
function valid(row) {
  if (!row || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(row.slug || '') || !HAS_KIND(row.availability)) return false;
  try {
    const origin = new URL(row.availability_source);
    if (origin.protocol !== 'https:' || origin.username || origin.password) return false;
  } catch (_) { return false; }
  if (!validDate(row.availability_checked)) return false;
  if (row.availability === 'stock_reference') return true;
  if (!hasText(row.availability_scope)) return false;
  if (row.availability === 'capability') return true;
  if (!validDate(row.availability_expires) || row.availability_expires < row.availability_checked) return false;
  if (row.availability === 'factory_slot') return hasText(row.availability_reference);
  const span = (Date.parse(row.availability_expires) - Date.parse(row.availability_checked)) / 864e5;
  return hasText(row.availability_reference) && hasText(row.availability_location) && span <= 7;
}
function shippable(row, date = new Date().toISOString().slice(0,10)) {
  return !!row && row.availability === 'unit_stock' && valid(row) && row.availability_checked <= date && date <= row.availability_expires;
}

function load(root) {
  const file = path.join(root || path.join(__dirname, '..'), 'data', 'company-availability.json');
  let doc = { companies: [] };
  try { doc = JSON.parse(fs.readFileSync(file, 'utf8')); }
  catch (e) { doc = { companies: [] }; }
  const bySlug = {};
  (doc.companies || []).forEach(function (row) {
    if (!valid(row)) return;
    bySlug[String(row.slug).trim().toLowerCase()] = {
      slug: String(row.slug).trim().toLowerCase(),
      availability: row.availability,
      availability_source: row.availability_source,
      availability_checked: row.availability_checked,
      availability_scope: row.availability_scope,
      availability_reference: row.availability_reference,
      availability_location: row.availability_location,
      availability_expires: row.availability_expires
    };
  });
  return bySlug;
}

function forSlug(slug, map) {
  if (!slug) return null;
  const table = map || load();
  return table[String(slug).trim().toLowerCase()] || null;
}

function chipHtml() {
  return '<button type="button" class="avail-chip" data-shippable-filter="1" aria-pressed="false">Shippable units</button>';
}

function emptyHtml() {
  return '<p class="avail-empty" id="avail-empty" hidden>No listing in this view has a sourced shippable-unit flag.</p>';
}

function chipCss() {
  return '.avail-chip{min-height:44px;border-radius:999px;border:1px solid var(--border);background:var(--card);color:var(--text);padding:8px 14px;font:inherit;font-size:.82rem;font-weight:700;cursor:pointer}' +
    '.avail-chip[aria-pressed="true"]{border-color:var(--amber);box-shadow:inset 0 0 0 1px var(--amber)}' +
    '.avail-filters{display:flex;flex-wrap:wrap;gap:8px;margin:0 0 12px}' +
    '.avail-empty{color:var(--muted)}' +
    '.avail-claim{font-size:.78rem;color:var(--muted);line-height:1.45}';
}

function markHtml(row, slug) {
  if (!valid(row)) return '';
  const href = claimListing.href(slug || row.slug);
  return '<span class="avail-mark" data-availability="' + esc(row.availability) + '"' + stockAttrs(row) + '>' +
    '<span class="avail-badge" style="display:inline-block;font-size:.62rem;font-weight:800;letter-spacing:.04em;text-transform:uppercase;padding:2px 7px;border-radius:999px;background:rgba(245,166,35,.16);border:1px solid var(--amber);color:var(--ink);vertical-align:middle">' +
    esc(VALUES[row.availability]) + '</span> ' +
    '<a class="avail-source" href="' + esc(row.availability_source) + '" target="_blank" rel="noopener">Source</a> ' +
    '<span class="avail-checked">checked ' + esc(row.availability_checked) + '</span> ' +
    (row.availability_expires ? '<span>Evidence through ' + esc(row.availability_expires) + '; reconfirm before ordering.</span> ' : '') +
    (row.availability_scope ? '<span>' + esc(row.availability_scope) + (row.availability_reference ? ' · ' + esc(row.availability_reference) : '') + (row.availability_location ? ' · ' + esc(row.availability_location) : '') + '</span> ' : '') +
    '<span class="avail-claim">Seller: <a class="avail-claim-link" href="' + esc(href) + '">claim this listing</a>. ' +
    esc(PRICES) + '</span></span>';
}

function stockAttrs(row) {
  return shippable(row) ? ' data-shippable="1" data-stock-until="' + esc(row.availability_expires) + '"' : '';
}
function rowAttrs(row) {
  if (!valid(row)) return '';
  return stockAttrs(row) + ' data-availability="' + esc(row.availability) + '"';
}

function filterScript() {
  return '<script>(function(){' +
    'var btn=document.querySelector("[data-shippable-filter=\\"1\\"]");' +
    'if(!btn)return;' +
    'var empty=document.getElementById("avail-empty");' +
    'function apply(){' +
    'var on=btn.getAttribute("aria-pressed")==="true";' +
    'var shown=0;' +
    'var nodes=[].slice.call(document.querySelectorAll(".mk-row"));' +
    'nodes.forEach(function(row){' +
    'var evidence=row.getAttribute("data-shippable")==="1"?row:row.querySelector("[data-shippable]");var ok=!on||!!(evidence&&evidence.getAttribute("data-stock-until")>=new Date().toISOString().slice(0,10));' +
    'row.hidden=!ok;' +
    'if(ok)shown++;' +
    '});' +
    'if(empty)empty.hidden=!(on&&shown===0);' +
    '}' +
    'btn.addEventListener("click",function(){' +
    'var on=btn.getAttribute("aria-pressed")==="true";' +
    'btn.setAttribute("aria-pressed",on?"false":"true");' +
    'apply();' +
    '});' +
    'apply();' +
    '})();</script>';
}

module.exports = {
  VALUES: VALUES,
  PRICES: PRICES,
  esc: esc,
  load: load,
  forSlug: forSlug,
  chipHtml: chipHtml,
  emptyHtml: emptyHtml,
  chipCss: chipCss,
  markHtml: markHtml,
  rowAttrs: rowAttrs,
  shippable: shippable,
  filterScript: filterScript
};
