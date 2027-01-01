#!/usr/bin/env node
/* Build the sourcing RFQ review queue from a Netlify Forms JSON export.
 *
 * Usage:
 *   node scripts/export-sourcing-queue.js path/to/sourcing-rfq.json
 *
 * The input is a local export. This script does not call Netlify, does not
 * email suppliers, and does not publish buyer contact details. Full packets
 * for Verified suppliers and masked teasers are written under
 * _private/sourcing-queue/ which is not part of the public dist.
 *
 * Fail-closed: missing input exits 1. Email send is a later manual step.
 */
'use strict';

const fs = require('fs');
const path = require('path');
const desk = require('../lib/sourcing-desk');
const route = require('../functions/lib/sourcing-route');

const root = path.join(__dirname, '..');
const inputPath = process.argv[2];

if (!inputPath) {
  console.error('Usage: node scripts/export-sourcing-queue.js <netlify-form-export.json>');
  console.error('Export the sourcing-rfq form from Netlify Forms, then run this script.');
  console.error('Supplier email is not sent from this script.');
  process.exit(1);
}

const abs = path.resolve(inputPath);
if (!fs.existsSync(abs)) {
  console.error('Export file not found: ' + abs);
  process.exit(1);
}

let raw;
try {
  raw = JSON.parse(fs.readFileSync(abs, 'utf8'));
} catch (e) {
  console.error('Export file is not JSON.');
  process.exit(1);
}

const rows = Array.isArray(raw) ? raw : (Array.isArray(raw.submissions) ? raw.submissions : []);
if (!rows.length) {
  console.error('No submissions in the export.');
  process.exit(1);
}

const accessories = JSON.parse(fs.readFileSync(path.join(root, 'data/accessories.json'), 'utf8'));
const paid = JSON.parse(fs.readFileSync(path.join(root, 'data/paid-listings.json'), 'utf8'));

function field(row, key) {
  if (!row) return '';
  if (row[key] != null) return row[key];
  if (row.data && row.data[key] != null) return row.data[key];
  return '';
}

const queue = [];
const teasers = [];
const verifiedPackets = [];

rows.forEach(function (row, index) {
  const rfq = {
    id: String(field(row, 'id') || ('row-' + (index + 1))),
    created_at: field(row, 'created_at') || field(row, 'createdAt') || null,
    email: field(row, 'email'),
    company: field(row, 'company'),
    country: field(row, 'country'),
    notes: field(row, 'notes'),
    attachment_name: field(row, 'attachment') || field(row, 'attachment_name'),
    items: field(row, 'line_items') || field(row, 'items'),
    status: 'pending_review'
  };
  const check = desk.validateBuyer(rfq);
  const matched = desk.matchRfq({ items: check.items }, accessories.suppliers || [], paid);
  const routed = route.queueRoute(rfq.country);
  const queued = {
    id: rfq.id,
    created_at: rfq.created_at,
    status: check.ok ? 'pending_review' : 'incomplete',
    reasons: check.reasons,
    country: rfq.country,
    email: rfq.email,
    company: rfq.company,
    notes: rfq.notes,
    attachment_name: rfq.attachment_name,
    items: check.items,
    matches: matched.items
  };
  if (routed.tag) queued.routing_tag = routed.tag;
  queue.push(queued);
  if (routed.public_teaser) {
    teasers.push(Object.assign({ id: rfq.id, status: 'pending_review' }, desk.maskForUnverified(rfq)));
  }
  if (routed.verified_distribution) {
    matched.items.forEach(function (item) {
      item.verified.forEach(function (supplier) {
        verifiedPackets.push({
          rfq_id: rfq.id,
          supplier_name: supplier.name,
          supplier_href: supplier.href,
          hold_for_manual_send: true,
          rfq: desk.fullForVerified(rfq)
        });
      });
    });
  }
});

const outDir = path.join(root, '_private', 'sourcing-queue');
fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(path.join(outDir, 'queue.json'), JSON.stringify({ generated_at: new Date().toISOString(), queue: queue }, null, 2) + '\n');
fs.writeFileSync(path.join(outDir, 'teasers.json'), JSON.stringify({ generated_at: new Date().toISOString(), teasers: teasers }, null, 2) + '\n');
fs.writeFileSync(path.join(outDir, 'verified-packets.json'), JSON.stringify({
  generated_at: new Date().toISOString(),
  note: 'Full matched RFQs for Verified suppliers. Hold for manual review. Do not email from this file automatically.',
  packets: verifiedPackets
}, null, 2) + '\n');

console.log('Wrote ' + queue.length + ' queue rows to _private/sourcing-queue/');
console.log('Masked teasers: ' + teasers.length);
console.log('Verified packets held for manual send: ' + verifiedPackets.length);
console.log('No email was sent.');
