/* Match a mixed accessory RFQ to directory suppliers.
 * The request may include line items only. Buyer email, name and phone are
 * ignored if sent, and they are never written into the response.
 * Nothing is emailed.
 */
'use strict';

const fs = require('fs');
const path = require('path');
const desk = require('../lib/sourcing-desk');

function json(statusCode, body) {
  return {
    statusCode: statusCode,
    headers: { 'content-type': 'application/json', 'cache-control': 'no-store' },
    body: JSON.stringify(body)
  };
}

function readJson(name) {
  const candidates = [
    path.join(__dirname, '..', 'data', name),
    path.join(process.cwd(), 'data', name)
  ];
  for (let i = 0; i < candidates.length; i++) {
    try {
      return JSON.parse(fs.readFileSync(candidates[i], 'utf8'));
    } catch (e) { /* try next */ }
  }
  return null;
}

function readBody(event) {
  const raw = event && event.body ? event.body : '';
  const text = event && event.isBase64Encoded ? Buffer.from(raw, 'base64').toString('utf8') : raw;
  if (!text) return {};
  try { return JSON.parse(text); }
  catch (e) { return null; }
}

exports.handler = async function (event) {
  if (!event || event.httpMethod !== 'POST') return json(405, { ok: false, reasons: ['POST required'] });
  const body = readBody(event);
  if (!body || typeof body !== 'object') return json(400, { ok: false, reasons: ['JSON body required'] });
  if (String(body['bot-field'] || body.bot_field || '').trim()) {
    return json(200, { ok: false, items: [], match_note: 'Not accepted.' });
  }
  const accessories = readJson('accessories.json');
  const paid = readJson('paid-listings.json') || { listings: [] };
  if (!accessories || !Array.isArray(accessories.suppliers)) {
    return json(503, { ok: false, reasons: ['Directory data is unavailable.'] });
  }
  const items = desk.parseItems(body.items);
  if (!items.length) return json(400, { ok: false, reasons: ['Add at least one line item with a quantity.'] });
  const matched = desk.matchRfq({ items: items }, accessories.suppliers, paid);
  return json(200, Object.assign({ ok: true }, desk.publicMatchPayload(matched)));
};
