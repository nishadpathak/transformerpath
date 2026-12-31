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
  if (row.amount_total != null && row.amount_total !== '') {
    const cents = Number(row.amount_total);
    return isFinite(cents) ? cents / 100 : 0;
  }
  const raw = row.amount != null && row.amount !== '' ? String(row.amount).trim() : '';
  const amount = Number(raw);
  if (!isFinite(amount)) return 0;
  if (raw.indexOf('.') !== -1) return amount;
  return amount >= 1000 ? amount / 100 : amount;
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

function truthyFlag(value) {
  if (value === true || value === 1) return true;
  const raw = String(value == null ? '' : value).trim().toLowerCase();
  return raw === 'true' || raw === '1' || raw === 'yes';
}

function numericAmount(value) {
  if (value == null || value === '') return 0;
  const n = Number(value);
  return isFinite(n) ? n : 0;
}

function asObject(value) {
  if (!value) return null;
  if (typeof value === 'object') return value;
  const raw = String(value).trim();
  if (!raw || (raw.charAt(0) !== '{' && raw.charAt(0) !== '[')) return null;
  try { return JSON.parse(raw); }
  catch (e) { return null; }
}

function emptyToken(value) {
  const raw = String(value == null ? '' : value).trim().toLowerCase();
  return raw === '' || raw === '0' || raw === '[]' || raw === '{}' || raw === 'null' || raw === 'false' || raw === 'none';
}

function refundCounts(item) {
  if (item == null || item === '') return false;
  if (typeof item !== 'object') return !emptyToken(item);
  const status = String(item.status || '').toLowerCase();
  if (status === 'failed' || status === 'canceled' || status === 'cancelled') return false;
  return true;
}

function hasRefundList(value) {
  if (value == null || value === '') return false;
  const parsed = asObject(value);
  if (parsed) value = parsed;
  if (Array.isArray(value)) return value.some(refundCounts);
  if (value && typeof value === 'object') {
    if (Array.isArray(value.data)) return value.data.some(refundCounts);
    if (value.total_count != null) return Number(value.total_count) > 0;
    if (value.id || value.status || value.amount != null) return refundCounts(value);
    return Object.keys(value).length > 0;
  }
  return !emptyToken(value);
}

function disputeWon(status) {
  const raw = String(status || '').toLowerCase();
  return raw === 'won' || raw === 'prevented' || raw === 'warning_closed';
}

function disputeItems(value) {
  const parsed = asObject(value);
  if (Array.isArray(parsed)) return parsed;
  if (parsed && Array.isArray(parsed.data)) return parsed.data;
  if (parsed && typeof parsed === 'object') return [parsed];
  return null;
}

function hasDisputeValue(value) {
  if (value == null || value === '' || value === false) return false;
  const items = disputeItems(value);
  if (items) {
    if (!items.length) return false;
    return items.some(function (item) {
      if (!item || typeof item !== 'object') return !emptyToken(item);
      return !disputeWon(item.status);
    });
  }
  if (typeof value === 'object') return true;
  return !emptyToken(value);
}

function disputeOutcome(value) {
  const items = disputeItems(value);
  if (!items || !items.length) return '';
  const statuses = items.map(function (item) {
    return item && typeof item === 'object' ? String(item.status || '').toLowerCase() : '';
  }).filter(Boolean);
  if (!statuses.length) return '';
  if (statuses.every(disputeWon)) return 'won';
  return 'open';
}

function nestedObjects(row) {
  const out = [];
  function push(value) {
    const obj = asObject(value);
    if (!obj) return;
    out.push(obj);
    if (Array.isArray(obj)) obj.forEach(push);
    else if (Array.isArray(obj.data)) obj.data.forEach(push);
  }
  push(row);
  push(row && row.charge);
  push(row && row.charges);
  push(row && row.latest_charge);
  push(row && row.payment_intent);
  const intent = asObject(row && row.payment_intent);
  if (intent) {
    push(intent.latest_charge);
    push(intent.charges);
    push(intent.charge);
  }
  return out;
}

function refundOrDisputeStatus(row) {
  const objects = nestedObjects(row || {});
  const keys = Object.keys(row || {});
  let refunded = false;
  let disputed = false;
  let disputeWonSeen = false;
  objects.forEach(function (obj) {
    if (truthyFlag(obj.refunded) || String(obj.status || '').toLowerCase() === 'refunded') refunded = true;
    if (numericAmount(obj.amount_refunded) > 0) refunded = true;
    if (hasRefundList(obj.refunds) || hasRefundList(obj.refund)) refunded = true;
    const outcome = disputeOutcome(obj.dispute) || disputeOutcome(obj.disputes);
    if (outcome === 'won') disputeWonSeen = true;
    if (outcome === 'open') disputed = true;
    if ((truthyFlag(obj.disputed) || String(obj.status || '').toLowerCase() === 'disputed') && outcome !== 'won') disputed = true;
    if ((hasDisputeValue(obj.dispute) || hasDisputeValue(obj.disputes)) && outcome !== 'won') disputed = true;
  });
  keys.forEach(function (key) {
    const lower = key.toLowerCase();
    const value = row[key];
    if (/(^|_)refunded$/.test(lower) && truthyFlag(value)) refunded = true;
    if (/(^|_)amount_refunded$/.test(lower) && numericAmount(value) > 0) refunded = true;
    if (/(^|_)refunds?$/.test(lower) && hasRefundList(value)) refunded = true;
    if (/(^|_)dispute_status$/.test(lower) && disputeWon(value)) disputeWonSeen = true;
    if (/(^|_)dispute_status$/.test(lower) && value && !disputeWon(value) && !emptyToken(value)) disputed = true;
    if (/(^|_)disputed$/.test(lower) && truthyFlag(value) && !disputeWonSeen) disputed = true;
    if (/(^|_)disputes?$/.test(lower) && hasDisputeValue(value)) disputed = true;
    if (lower === 'status' && String(value || '').toLowerCase() === 'refunded') refunded = true;
    if (lower === 'status' && String(value || '').toLowerCase() === 'disputed' && !disputeWonSeen) disputed = true;
  });
  if (disputeWonSeen && !disputed) disputed = false;
  if (disputed) return 'disputed';
  if (refunded) return 'refunded';
  return '';
}

function statusOf(row, now) {
  const blocked = refundOrDisputeStatus(row);
  if (blocked) return blocked;
  const paid = String(row.payment_status || row.status || '').toLowerCase();
  if (!paid || (paid !== 'paid' && paid !== 'complete' && paid !== 'succeeded')) return 'unpaid';
  const when = paidAt(row);
  if (!when) return 'refund_hold';
  if ((now - when.getTime()) < HOLD_DAYS * 86400000) return 'refund_hold';
  return 'payable';
}

function customerKey(row) {
  return String(row.customer_email || row.customer || row.email || row.customer_details_email || '').trim().toLowerCase();
}

function reconcile(rows, now) {
  const at = now || Date.now();
  const prepared = rows.map(function (row) {
    const code = partner.cleanPartnerRef(row.partner_ref) ||
      partner.partnerRefFromSession(row) ||
      partner.partnerRefFromReference(row.client_reference_id);
    const product = productOf(row);
    const spec = RATES[product] || null;
    const amount = amountUsd(row);
    const status = !code ? 'no_partner_ref' : !spec ? 'unlisted' : statusOf(row, at);
    return {
      paid_at: paidAt(row) ? paidAt(row).toISOString() : '',
      stripe_session_id: row.id || row.session_id || '',
      partner_ref: code,
      product: product,
      amount_usd: amount.toFixed(2),
      commission_usd: code && spec && status !== 'unlisted' && status !== 'refunded' && status !== 'disputed' ? (amount * spec.rate).toFixed(2) : '0.00',
      status: status,
      notes: status === 'refunded' ? 'Refunded sessions are not payable' : status === 'disputed' ? 'Disputed sessions are not payable' : !spec ? 'Product is not in the published commission table' : spec.kind === 'retainer' ? '10% of this paid month' : '20% of this paid amount',
      customer_key: customerKey(row),
      kind: spec ? spec.kind : ''
    };
  }).filter(function (row) { return row.partner_ref; });

  const retainerCounts = {};
  prepared.slice().sort(function (a, b) {
    return String(a.paid_at).localeCompare(String(b.paid_at));
  }).forEach(function (row) {
    if (row.kind !== 'retainer' || (row.status !== 'payable' && row.status !== 'refund_hold')) return;
    const key = row.partner_ref + '|' + row.customer_key + '|' + row.product;
    retainerCounts[key] = (retainerCounts[key] || 0) + 1;
    if (retainerCounts[key] > 12) {
      row.status = 'capped';
      row.commission_usd = '0.00';
      row.notes = 'Retainer commission stops after 12 paid months';
    }
  });

  return prepared.map(function (row) {
    return {
      paid_at: row.paid_at,
      stripe_session_id: row.stripe_session_id,
      partner_ref: row.partner_ref,
      product: row.product,
      amount_usd: row.amount_usd,
      commission_usd: row.commission_usd,
      status: row.status,
      notes: row.notes
    };
  });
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
