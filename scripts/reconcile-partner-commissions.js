#!/usr/bin/env node
/* Reconcile a Stripe Checkout Session export against Partner Network codes.
 *
 * Free tooling only: Node plus a CSV or JSON export from the Stripe Dashboard.
 * No paid affiliate SaaS.
 *
 * Usage:
 *   node scripts/reconcile-partner-commissions.js path/to/stripe-export.csv
 *   node scripts/reconcile-partner-commissions.js path/to/stripe-export.json
 *
 * The export must include at least:
 *   id, created, amount_total or amount, payment_status or status,
 *   client_reference_id, and metadata.partner_ref when present.
 *
 * Commission is 20% of the first paid amount for one-off products, and 10%
 * of each paid retainer month. Rows still inside the 14-day refund hold, or
 * not marked paid, stay pending. Output is written next to the ledger in
 * docs/partners/ and printed to stdout. Nothing is emailed or paid here.
 */
'use strict';

const fs = require('fs');
const path = require('path');
const partner = require('../lib/partner-ref');

const ROOT = path.join(__dirname, '..');
const HOLD_DAYS = 14;
const RATES = {
  learning: { kind: 'first', rate: 0.2 },
  engineering_pro: { kind: 'first', rate: 0.2 },
  professional: { kind: 'first', rate: 0.2 },
  verified_manufacturer: { kind: 'first', rate: 0.2 },
  supplier_pro: { kind: 'first', rate: 0.2 },
  growth_audit: { kind: 'first', rate: 0.2 },
  growth_search_answers: { kind: 'retainer', rate: 0.1 },
  growth_four_pillar: { kind: 'retainer', rate: 0.1 },
  growth_all_in: { kind: 'retainer', rate: 0.1 }
};

function parseCsv(text) {
  const lines = String(text || '').replace(/^\uFEFF/, '').split(/\r?\n/).filter(Boolean);
  if (!lines.length) return [];
  const headers = splitCsvLine(lines[0]).map(function (h) { return h.trim(); });
  return lines.slice(1).map(function (line) {
    const cols = splitCsvLine(line);
    const row = {};
    headers.forEach(function (h, i) { row[h] = cols[i] == null ? '' : cols[i]; });
    return row;
  });
}

function splitCsvLine(line) {
  const out = [];
  let cur = '';
  let quoted = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (quoted) {
      if (ch === '"' && line[i + 1] === '"') { cur += '"'; i++; }
      else if (ch === '"') quoted = false;
      else cur += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ',') { out.push(cur); cur = ''; }
    else cur += ch;
  }
  out.push(cur);
  return out;
}

function loadExport(file) {
  const raw = fs.readFileSync(file, 'utf8');
  if (/\.json$/i.test(file)) {
    const doc = JSON.parse(raw);
    if (Array.isArray(doc)) return doc;
    if (Array.isArray(doc.data)) return doc.data;
    return [];
  }
  return parseCsv(raw);
}

function amountUsd(row) {
  const cents = row.amount_total != null && row.amount_total !== '' ? Number(row.amount_total)
    : row.amount != null && row.amount !== '' ? Number(row.amount)
    : NaN;
  if (!isFinite(cents)) return 0;
  return cents > 1000 ? cents / 100 : cents;
}

function paidAt(row) {
  if (row.created) {
    const n = Number(row.created);
    if (isFinite(n) && n > 100000) return new Date(n * (n < 1e12 ? 1000 : 1));
    const d = new Date(row.created);
    if (!isNaN(d.getTime())) return d;
  }
  return null;
}

function productOf(row) {
  const meta = row.metadata && typeof row.metadata === 'object' ? row.metadata : {};
  return String(meta.product || row.product || row.metadata_product || '').trim();
}

function statusOf(row, now) {
  const paid = String(row.payment_status || row.status || '').toLowerCase();
  if (paid && paid !== 'paid' && paid !== 'complete' && paid !== 'succeeded') return 'unpaid';
  const when = paidAt(row);
  if (when && (now - when.getTime()) < HOLD_DAYS * 86400000) return 'refund_hold';
  return 'payable';
}

function reconcile(rows, now) {
  const at = now || Date.now();
  return rows.map(function (row) {
    const code = partner.cleanPartnerRef(row.partner_ref) ||
      partner.partnerRefFromSession(row) ||
      partner.partnerRefFromReference(row.client_reference_id);
    const product = productOf(row);
    const spec = RATES[product] || { kind: 'first', rate: 0.2 };
    const amount = amountUsd(row);
    return {
      paid_at: paidAt(row) ? paidAt(row).toISOString() : '',
      stripe_session_id: row.id || row.session_id || '',
      partner_ref: code,
      product: product,
      amount_usd: amount.toFixed(2),
      commission_usd: code ? (amount * spec.rate).toFixed(2) : '0.00',
      status: code ? statusOf(row, at) : 'no_partner_ref',
      notes: spec.kind === 'retainer' ? '10% of this paid month' : '20% of this paid amount'
    };
  }).filter(function (row) { return row.partner_ref; });
}

function toCsv(rows) {
  const headers = ['paid_at', 'stripe_session_id', 'partner_ref', 'product', 'amount_usd', 'commission_usd', 'status', 'notes'];
  const lines = [headers.join(',')];
  rows.forEach(function (row) {
    lines.push(headers.map(function (h) { return String(row[h] == null ? '' : row[h]); }).join(','));
  });
  return lines.join('\n') + '\n';
}

function main(argv) {
  const file = argv[2];
  if (!file) {
    console.error('Usage: node scripts/reconcile-partner-commissions.js <stripe-export.csv|json>');
    process.exit(2);
  }
  const rows = reconcile(loadExport(file));
  const outDir = path.join(ROOT, 'docs', 'partners');
  fs.mkdirSync(outDir, { recursive: true });
  const csvPath = path.join(outDir, 'commission-ledger.csv');
  const jsonPath = path.join(outDir, 'commission-ledger.json');
  fs.writeFileSync(csvPath, toCsv(rows));
  fs.writeFileSync(jsonPath, JSON.stringify({
    currency: 'USD',
    refund_hold_days: HOLD_DAYS,
    generated_at: new Date().toISOString(),
    entries: rows
  }, null, 2) + '\n');
  console.log(toCsv(rows));
  console.error('Wrote ' + rows.length + ' partner row(s) to docs/partners/commission-ledger.csv');
}

if (require.main === module) main(process.argv);

module.exports = { parseCsv: parseCsv, reconcile: reconcile, toCsv: toCsv, RATES: RATES };
