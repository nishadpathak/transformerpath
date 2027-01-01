'use strict';
const assert = require('assert');
const check = require('../functions/delivery-check');
const { markDelivered } = require('../functions/lib/delivery-mark');

const now = Math.floor(Date.parse('2027-01-10T12:00:00Z') / 1000);
function session(extra, pi) {
  return Object.assign({ id: 'cs_1', status: 'complete', payment_status: 'paid', created: now - 7200,
    payment_intent: Object.assign({ id: 'pi_ABCDEFGH12345678', metadata: {} }, pi) }, extra);
}
assert.deepStrictEqual(check._undelivered([session()], now), [{ ref: '12345678', date: '2027-01-10' }]);
assert.strictEqual(check._undelivered([session({}, { metadata: { tp_delivered: 'x' } })], now).length, 0);
assert.strictEqual(check._undelivered([session({}, { latest_charge: { refunded: true } })], now).length, 0);
assert.strictEqual(check._undelivered([session({ payment_status: 'unpaid' })], now).length, 0);
assert.strictEqual(check._undelivered([session({ created: now - 60 })], now).length, 0);
assert.strictEqual(check._undelivered([session({ created: Date.parse('2026-12-14T00:00:00Z') / 1000 })], now).length, 0);

(async function () {
  process.env.STRIPE_SECRET_KEY = 'sk_test_x';
  let seen;
  assert.strictEqual(await markDelivered({ payment_intent: 'pi_123' }, async (url, o) => { seen = [url, o.body]; return { ok: true }; }), true);
  assert.ok(seen[0].endsWith('/pi_123') && seen[1].startsWith('metadata%5Btp_delivered%5D='));
  assert.strictEqual(await markDelivered({ payment_intent: 'pi_123' }, async () => { throw new Error('down'); }), false);
  assert.strictEqual(await markDelivered({}, async () => { throw new Error('never'); }), false);
  console.log('delivery-check PASS');
})();
