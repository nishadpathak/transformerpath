'use strict';
/* Fulfilment readiness reports env NAMES only. Recovery stays fail-closed
 * while Resend is unset, and jobs/RFQ payments stay off in the committed flag. */
const assert = require('assert');
const fs = require('fs');

const access = require('../functions/access-link');
const flags = JSON.parse(fs.readFileSync('data/feature-flags.json', 'utf8'));

assert.strictEqual(flags.jobs_rfq_payments, false, 'jobs/RFQ payments stay off until the owner enables them');

const rfq = fs.readFileSync('rfq.html', 'utf8');
assert(!/paid routing|we will route your RFQ to paying/i.test(rfq), 'RFQ copy must not promise paid routing while payments are off');

(async function () {
  const saved = {
    STRIPE_SECRET_KEY: process.env.STRIPE_SECRET_KEY,
    TP_PERSONAL_ACCESS_SECRET: process.env.TP_PERSONAL_ACCESS_SECRET,
    RESEND_API_KEY: process.env.RESEND_API_KEY,
    RESEND_FROM: process.env.RESEND_FROM
  };
  process.env.STRIPE_SECRET_KEY = 'sk_test_fulfilment';
  process.env.TP_PERSONAL_ACCESS_SECRET = 'personal-fulfilment-secret';
  delete process.env.RESEND_API_KEY;
  delete process.env.RESEND_FROM;

  const plain = await access.handler({ httpMethod: 'GET' });
  assert.deepStrictEqual(JSON.parse(plain.body), { configured: false });

  const probe = await access.handler({ httpMethod: 'GET', queryStringParameters: { probe: '1' } });
  const body = JSON.parse(probe.body);
  assert.strictEqual(body.configured, false);
  assert.strictEqual(body.present.STRIPE_SECRET_KEY, true);
  assert.strictEqual(body.present.TP_PERSONAL_ACCESS_SECRET, true);
  assert.strictEqual(body.present.RESEND_API_KEY, false);
  assert.strictEqual(body.present.RESEND_FROM, false);
  assert.strictEqual(JSON.stringify(body).indexOf('sk_test_fulfilment'), -1);
  assert.strictEqual(JSON.stringify(body).indexOf('personal-fulfilment-secret'), -1);

  Object.keys(saved).forEach(function (key) {
    if (saved[key] == null) delete process.env[key];
    else process.env[key] = saved[key];
  });
  console.log('fulfilment-readiness.test.js PASS');
})().catch(function (err) {
  console.error(err);
  process.exit(1);
});
