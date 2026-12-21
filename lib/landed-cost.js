'use strict';
/* Landed-cost view for the Quote Equalizer.
 * Adds up what each quote actually prices to the same delivery point. A cost a
 * quote leaves out is "not quoted", never zero, and the total is then a floor
 * ("at least"), not a landed cost. Quotes are compared only when they share the
 * same technical scope and delivery point. TransformerPath holds no stock and
 * takes no commission on equipment, so no supplier is favoured. */
const ITEMS = [
  { key: 'equipment', label: 'Transformer, as specified' },
  { key: 'fat', label: 'Factory acceptance testing (FAT)' },
  { key: 'freight', label: 'Freight and insurance to the delivery point' }
];

/* A fictional example. The suppliers, prices and specification are made up. */
const EXAMPLE = {
  fictional: true,
  currency: 'US dollars',
  scope: '31.5 MVA, 132/33 kV, ONAN/ONAF, the same guaranteed losses in both quotes',
  delivery_point: 'Buyer’s substation site',
  quotes: [
    { name: 'Example Supplier A', scope: '31.5 MVA, 132/33 kV, ONAN/ONAF, the same guaranteed losses in both quotes', delivery_point: 'Buyer’s substation site', items: { equipment: 405000, fat: null, freight: null } },
    { name: 'Example Supplier B', scope: '31.5 MVA, 132/33 kV, ONAN/ONAF, the same guaranteed losses in both quotes', delivery_point: 'Buyer’s substation site', items: { equipment: 412500, fat: 9500, freight: 26000 } }
  ]
};

function isAmount(v) { return typeof v === 'number' && Number.isFinite(v) && v >= 0; }

function landed(q) {
  const quoted = ITEMS.filter((i) => isAmount(q.items[i.key]));
  const missing = ITEMS.filter((i) => !isAmount(q.items[i.key]));
  const sum = quoted.reduce((t, i) => t + q.items[i.key], 0);
  return { name: q.name, sum, complete: missing.length === 0, missing: missing.map((i) => i.label), lines: ITEMS.map((i) => ({ label: i.label, amount: isAmount(q.items[i.key]) ? q.items[i.key] : null })) };
}

/* Returns { error } when the quotes cannot be compared, otherwise the rows and a plain reading. */
function compare(quotes) {
  if (!Array.isArray(quotes) || quotes.length < 2) return { error: 'Enter at least two quotes.' };
  const scopes = new Set(quotes.map((q) => (q.scope || '').trim()));
  const points = new Set(quotes.map((q) => (q.delivery_point || '').trim()));
  if (scopes.has('') || scopes.size > 1) return { error: 'These quotes do not cover the same technical scope, so a landed-cost comparison would mislead. Ask for quotes on the same scope first.' };
  if (points.has('') || points.size > 1) return { error: 'These quotes do not name the same delivery point. Compare them to one delivery point first.' };
  for (const q of quotes) for (const i of ITEMS) {
    const v = q.items ? q.items[i.key] : undefined;
    if (v !== null && v !== undefined && !isAmount(v)) return { error: q.name + ': ' + i.label + ' must be an amount or not quoted.' };
  }
  const rows = quotes.map(landed);
  const complete = rows.filter((r) => r.complete);
  const lowestComplete = complete.length ? complete.reduce((a, b) => (b.sum < a.sum ? b : a)) : null;
  const lowerButIncomplete = rows.filter((r) => !r.complete && lowestComplete && r.sum < lowestComplete.sum);
  return { rows, lowestComplete, lowerButIncomplete, comparable: rows.every((r) => r.complete) };
}

function money(n, currency) { return Number(n).toLocaleString('en-GB') + ' ' + currency; }
function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }

function totalText(r, currency) {
  return r.complete ? money(r.sum, currency) : 'At least ' + money(r.sum, currency) + ', plus ' + r.missing.length + ' cost' + (r.missing.length === 1 ? '' : 's') + ' not quoted';
}

function renderSection(ex) {
  const e = ex || EXAMPLE;
  const c = compare(e.quotes);
  if (c.error) throw new Error(c.error);
  const head = '<tr><th scope="col">Cost</th>' + c.rows.map((r) => '<th scope="col">' + esc(r.name) + '</th>').join('') + '</tr>';
  const body = ITEMS.map((it, idx) => '<tr><th scope="row">' + esc(it.label) + '</th>' + c.rows.map((r) => {
    const a = r.lines[idx].amount;
    return a == null ? '<td class="lc-nq">Not quoted</td>' : '<td>' + esc(money(a, e.currency)) + '</td>';
  }).join('') + '</tr>').join('');
  const foot = '<tr><th scope="row">Landed cost to the delivery point</th>' + c.rows.map((r) => '<td><strong>' + esc(totalText(r, e.currency)) + '</strong></td>').join('') + '</tr>';
  const lower = c.lowerButIncomplete[0];
  const reading = lower
    ? esc(lower.name) + ' looks ' + esc(money(c.lowestComplete.sum - lower.sum, e.currency)) + ' cheaper, but it leaves out ' + esc(lower.missing.map((m) => m.charAt(0).toLowerCase() + m.slice(1)).join(' and ')) + '. Until those are quoted, its landed cost is unknown and the two quotes are not yet comparable. Ask ' + esc(lower.name) + ' to price them to the same delivery point; do not fill them in with an estimate.'
    : 'Every cost is quoted, so the landed costs can be compared directly.';
  return '<!-- landed-cost:start -->\n<div class="card" id="landed-cost"><h2>Landed cost: what each quote prices to site</h2>' +
    '<p class="lc-note"><strong>Fictional example.</strong> The suppliers, prices and specification below are made up to show the method. They are not real offers.</p>' +
    '<p>A lower price can hide costs the quote leaves out. This view adds up only what each quote actually prices, to the same delivery point. A cost a quote leaves out shows as “not quoted”, never as zero.</p>' +
    '<p class="lc-meta">Both quotes: ' + esc(e.scope) + '. Delivery point: ' + esc(e.delivery_point) + '. Amounts in ' + esc(e.currency) + '.</p>' +
    '<div class="lc-scroll"><table class="lc-table"><thead>' + head + '</thead><tbody>' + body + '</tbody><tfoot>' + foot + '</tfoot></table></div>' +
    '<p>' + reading + '</p>' +
    '<ul><li>Compare landed cost only between quotes with the same technical scope and the same delivery point.</li>' +
    '<li>A total with a cost not quoted is a floor (“at least”), not a landed cost.</li>' +
    '<li>TransformerPath holds no stock and takes no commission on equipment, so the result does not favour any supplier.</li></ul>' +
    '<p class="lc-meta">Free to use. Prepared by the TransformerPath Team.</p></div>\n<!-- landed-cost:end -->';
}

const CSS = '.lc-note{border-left:4px solid var(--accent);padding:8px 12px;background:var(--bg);border-radius:8px}.lc-meta{color:var(--muted);font-size:.88rem}.lc-scroll{overflow-x:auto}.lc-table td,.lc-table th{white-space:normal}.lc-table tfoot td,.lc-table tfoot th{border-top:2px solid var(--border)}.lc-nq{color:#e8c46a;font-weight:700}';

module.exports = { ITEMS, EXAMPLE, landed, compare, renderSection, CSS };
