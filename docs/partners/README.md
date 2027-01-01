# Partner Network operations

Internal notes for the TransformerPath Partner Network. This folder is not published: `build-dist.js` copies an allowlist into `dist/`, and `.md` / `.csv` files are forbidden in the public artifact.

## Ledger

- `commission-ledger.json` and `commission-ledger.csv` start empty.
- Export paid Checkout Sessions from the Stripe Dashboard.
- Run `node scripts/reconcile-partner-commissions.js path/to/export.csv`.
- The script matches `metadata.partner_ref` or a `client_reference_id` that contains `ref_TP…` / `~ref_TP…`.
- Rows stay `refund_hold` for 14 days after payment. Only `payable` rows are candidates for a manual payout.

## Codes

Partner applications arrive through the Netlify form `partner-signup`. Confirm the generated code is unique before treating it as live. A generated code is not approval.

## Outreach

Drafts live in `outreach-drafts.md`. Nothing in that file is sent from this repository.
