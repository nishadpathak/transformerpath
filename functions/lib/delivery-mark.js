/* Record on the Stripe payment that the buyer received what they paid for.
 * Only metadata is written (tp_delivered). Best effort: it never blocks or
 * fails the delivery itself. If the key cannot write, the order stays
 * unmarked and the delivery check asks a person to look. */
'use strict';

async function markDelivered(session, fetcher) {
  try {
    const key = (process.env.STRIPE_SECRET_KEY || '').trim();
    const pi = session && session.payment_intent;
    const id = pi && typeof pi === 'object' ? pi.id : pi;
    if (!key || !/^pi_[A-Za-z0-9_]+$/.test(String(id || ''))) return false;
    const res = await (fetcher || fetch)('https://api.stripe.com/v1/payment_intents/' + id, {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + key, 'Content-Type': 'application/x-www-form-urlencoded' },
      body: 'metadata%5Btp_delivered%5D=' + encodeURIComponent(new Date().toISOString()),
      signal: typeof AbortSignal.timeout === 'function' ? AbortSignal.timeout(2500) : undefined
    });
    if (!res || !res.ok) { console.warn('delivery mark not saved'); return false; }
    return true;
  } catch (e) {
    console.warn('delivery mark not saved');
    return false;
  }
}

module.exports = { markDelivered };
