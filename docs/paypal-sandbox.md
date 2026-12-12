# TransformerPath PayPal sandbox pilot

Stripe remains the only live payment and fulfilment path. The sandbox pilot is independent, uses no Stripe credentials, and only models the existing one-time US–EU buyer guide at its existing USD price. It does not deliver the PDF, grant access, invoice, take live funds, or support recurring billing. It uses PayPal-hosted approval and the [Orders v2 API](https://developer.paypal.com/api/orders/v2), not a browser SDK.

## Enable one Deploy Preview for a test

1. Use a dedicated PayPal Developer **Sandbox** business app and a separate sandbox personal buyer. Never use live credentials or a live buyer.
2. In Netlify, add site-level variables with a [**Branch** contextual value](https://docs.netlify.com/build/environment-variables/overview/#value-per-deploy-context) for the exact branch `draft/paypal-sandbox-pilot`, with **Functions** scope. Do not use All deploy contexts, Deploy Previews, Branch deploys, a wildcard, or shared team variables. If branch or Functions isolation is unavailable, use a separate isolated test project rather than widening access. Mark the credentials and signing secret as secret. Keep all values out of source, static HTML, chat and logs:
   - `TP_PAYPAL_SANDBOX=1`
   - `TP_PAYPAL_SANDBOX_ORIGIN=https://deploy-preview-635--transformerpath.netlify.app` (exact origin, no trailing slash)
   - `PAYPAL_SANDBOX_CLIENT_ID`, `PAYPAL_SANDBOX_CLIENT_SECRET`, and the same sandbox business account's `PAYPAL_SANDBOX_MERCHANT_ID`
   - `PAYPAL_SANDBOX_STATE_SECRET` (independent random secret of at least 32 characters).
3. Verify the branch and scope labels without revealing values. Rebuild only PR #635's preview, then open `/.netlify/functions/paypal-sandbox` on the exact host above. The URL check limits where the route responds, not where Netlify supplies variables. Test approval, cancellation, retry and capture using sandbox funds. Check the merchant, USD 19 and capture status in PayPal's sandbox dashboard. Record a funding refusal separately if tested with PayPal's controlled sandbox tooling. A capture verifies payment connectivity only; it does not deliver the PDF.
4. After the test, disable the flag, remove the pilot-only values, redeploy the preview alias, and confirm the route returns 404. [Netlify freezes runtime variables per deploy](https://docs.netlify.com/build/functions/environment-variables/#overrides-and-limitations), so revoke or rotate the dedicated PayPal sandbox secret as well; redeploying does not erase old snapshots.

Run the local mocked integration check with `node tests/paypal-sandbox.test.js`. It covers the production-host lockout, no-request disabled mode, same-origin/state binding, verified SKU and amount, merchant mismatch, no capture on return GET, capture confirmation, repeat callback, and cancellation. The provider's real sandbox behavior still requires credentials and a sandbox buyer.

## Before any live change

Confirm the legal merchant, charging currency, tax/receipt handling and one-time pilot SKU. Design a durable provider-neutral order/fulfilment record with unique PayPal order/capture IDs. Verify live signed webhooks before accepting them, reconcile capture/pending/refund/reversal, reuse the existing signed PDF helper only after verifying a paid PayPal order, and test replay/refund and Stripe parity. Do not pass a PayPal order ID to the existing Stripe-session verifier. This pilot intentionally has no webhook, production configuration or automatic fulfilment. Do not switch its API host to live.
