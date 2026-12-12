# TransformerPath PayPal sandbox pilot

Stripe remains the only live payment and fulfilment path. The sandbox pilot is independent, uses no Stripe credentials, and only models the existing one-time US–EU buyer guide at its existing USD price. It does not deliver the PDF, grant access, invoice, take live funds, or support recurring billing. It uses PayPal-hosted approval and the [Orders v2 API](https://developer.paypal.com/api/orders/v2), not a browser SDK.

## Enable one Deploy Preview for a test

1. Use an existing PayPal Developer **Sandbox** business app, or set up a dedicated test app and a separate sandbox personal buyer. Do not use real PayPal accounts or Live keys.
2. In Netlify, set the following in **Functions** scope for Deploy Previews only. Keep all credentials out of source, static HTML, chat and logs:
   - `TP_PAYPAL_SANDBOX=1`
   - `TP_PAYPAL_SANDBOX_ORIGIN=https://deploy-preview-<PR>--transformerpath.netlify.app` (exact origin, no trailing slash)
   - `PAYPAL_SANDBOX_CLIENT_ID`, `PAYPAL_SANDBOX_CLIENT_SECRET`, and the same sandbox business account's `PAYPAL_SANDBOX_MERCHANT_ID`
   - `PAYPAL_SANDBOX_STATE_SECRET` (independent random secret of at least 32 characters).
3. Rebuild the preview, then open `/.netlify/functions/paypal-sandbox` on that exact host. It fails closed on production, other previews and when configuration is missing. Test approval, cancellation, retry, refusal and capture using sandbox funds. Check the merchant, USD amount and capture status in the sandbox dashboard.
4. Disable the preview flag and redeploy when done.

Run the local mocked integration check with `node tests/paypal-sandbox.test.js`. It covers the production-host lockout, no-request disabled mode, same-origin/state binding, verified SKU and amount, merchant mismatch, no capture on return GET, capture confirmation, repeat callback, and cancellation. The provider's real sandbox behavior still requires credentials and a sandbox buyer.

## Before any live change

Confirm the legal merchant, charging currency, tax/receipt handling and one-time pilot SKU. Design a durable provider-neutral order/fulfilment record with unique PayPal order/capture IDs. Verify live signed webhooks before accepting them, reconcile capture/pending/refund/reversal, grant only the purchased download after server verification, and test replay/refund and Stripe parity. This pilot intentionally has no webhook, production configuration or automatic fulfilment. Do not switch its API host to live.
