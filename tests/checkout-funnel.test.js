'use strict';
const assert = require('node:assert/strict');
const vm = require('node:vm');
const page = require('node:fs').readFileSync(require.resolve('../checkout/index.html'), 'utf8');
const script = page.split('<script src="/checkout-email.js"></script>')[1].split('<script>')[1].split('</script>')[0];
const tick = () => new Promise(resolve => setImmediate(resolve));

async function run(ok) {
  const events = [];
  const fields = {};
  const get = id => fields[id] ||= { value: '' };
  const form = get('checkout-gate');
  form.querySelector = get;
  form.querySelectorAll = () => [];
  form.addEventListener = (_, handler) => { form.submit = handler; };
  get('[data-checkout-email]').value = 'private@example.org';
  let calls = 0;
  const window = {
    addEventListener() {},
    TP_TRACK: (name, props) => events.push([name, Object.keys(props), props.plan]),
    tpCheckoutEmail: {
      validEmail: () => true, leadRow: x => x, rememberLead: () => null,
      continueCheckout: async () => ++calls === 1 ? { ok: false } : { ok: true, url: 'https://checkout.stripe.com/test' },
      isCheckoutSessionUrl: () => true
    }
  };
  vm.runInNewContext(script, {
    window, URLSearchParams, document: { getElementById: get },
    location: { search: '?product=learning', pathname: '/checkout/', assign() {} },
    fetch: async () => ({ ok, json: () => require('../data/checkout-plans.json') })
  });
  await tick();
  form.submit();
  form.submit();
  await tick();
  assert.equal(calls, ok ? 1 : 0);
  form.submit();
  await tick();
  const steps = ok ? ['checkout_submitted', 'checkout_failed', 'checkout_submitted', 'checkout_redirect'] : [];
  assert.deepEqual(events, steps.map(step => [step, ['plan'], 'learning']));
}
Promise.all([run(true), run(false)]).catch(err => { console.error(err); process.exitCode = 1; });
