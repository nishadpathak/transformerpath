# TransformerPath analytics (GA4)

Measurement is consent-gated and production-only. `analytics.js` loads GA4
(`G-SKPXXSB89T and legacy G-98Q0V62L72`) only on the canonical `transformerpath.com` host and only
after the visitor accepts cookies (`localStorage['tp-cookie-consent'] ===
'accepted'`, set by `consent.js`). This is basic consent mode: before
acceptance the Google tag is not loaded at all, so there are no consent-mode
pings and no modelled data. `allow_google_signals` and
`allow_ad_personalization_signals` are off. Revoking consent sets
`ga-disable-<id>` and stops events. Page locations/referrers are stripped to
clean paths; no form data, query text, email, token or checkout reference is
ever sent as an event parameter.

Every published public page gets `consent.js` + `analytics.js` stamped by
`build-dist.js` (`lib/analytics-stamp.js`), except admin pages,
`offline.html`, the ownership file and meta-refresh redirect stubs. Before
that stamp, only 104 of 6,090 source pages loaded `consent.js`, so most
first visits never saw the banner and never measured.

Meta Pixel, LinkedIn Insight and Google Ads IDs in `analytics.js` are empty
and those tags do not load. Do not fill them in without the real IDs and a
separate decision to enable ads measurement.

## Events

Intent events (click/submit) are named as attempts/starts. Confirmed events
fire only where code saw the server accept the action. A client-side
`purchase` is deliberately blocked in `track()`: a return URL is not proof
of payment.

| Event | Fires when |
| --- | --- |
| `page_view` | GA4 config, after consent |
| `pricing_view`, `verified_view`, `book_view` | Pricing / verified / books pages |
| `manufacturer_view`, `laboratory_view`, `accessory_view`, `logistics_view`, `epc_view`, `directory_profile_view` | Directory profile pages (`directory_profile_view` covers services, machinery, education, rental-emergency, monitoring, utilities, approved-vendors) |
| `event_view`, `tender_view` | Event / tender detail pages |
| `learn_view`, `learn_engaged` | Learn, guides, engineer-track, knowledge pages; engaged = 75% scroll |
| `paywall_view` | Premium-content gate shown |
| `generate_lead` (`form`) | Server accepted a lead form or profile quote request (or the claim / sourcing thank-you page) |
| `quote_request` (`form`) | RFQ Board, profile quote request or Sourcing Desk request accepted |
| `sign_up` (`method`) | First sign-in of an account created within the last hour |
| `begin_checkout` (`plan`, `value`, `currency`) | Hand-off to Stripe |
| `contact_click` (`method`) | Email, phone or WhatsApp link click; the address is never sent |
| `checkout_start` | Stripe payment-link / checkout / paid-plan click (`tier`/`plan`, `value`) |
| `checkout_return` | Return to pricing with an `unlocked` tier — not a purchase |
| `signup_started` | Create-account CTA, magic-link request, or Google sign-in click (`method`) — not a created account |
| `supplier_claim_started`, `supplier_verify_started`, `rfq_started`, `manufacturer_compare`, … | `data-track` CTAs across directory pages |
| `*_submit_attempt` | Tracked form submitted (claim, correction, contribution, RFQ, newsletter) |
| `form_submit_attempt` | Any other Netlify form submitted |
| `rfq_submitted` | RFQ accepted by the server (`TP_EVENT` from the RFQ code) |
| `tender_notice_opened`, `event_registration_click` | Tender notice / event registration CTAs (`data-track`) |
| `affiliate_click` | Travelpayouts/affiliate placement click (`sub_id`, `placement`) |
| `official_website_click`, `company_website_click`, `outbound_click` | Outbound clicks; `outbound_click` carries page `section` only, never the destination URL |
| `directory_search`, `filter_use` | Search/filter control used, once per control per page; query text and filter values are never sent |
| `calculator_started`, `calculator_completed`, `calculator_teaser_*`, `calculator_pdf_export` | Calculator/tool use (`tool` dimension) |
| `social_share`, `social_follow` | LinkedIn share/follow buttons |

## Account-side items (need GA4 admin access — not done in code)

- Mark key events: `generate_lead`, `quote_request`, `sign_up`,
  `begin_checkout`, `contact_click`, `affiliate_click`.
- The tag also runs on `sourcing.` and `services.` once those sites include
  `https://transformerpath.com/consent.js` and `/analytics.js`.
- Register custom dimensions for the parameters above (`section`, `tool`,
  `method`, `plan`, `tier`, `kind`, `source`, `manufacturer`, `country`,
  `sub_id`, `placement`) so they are reportable.
- Audiences/remarketing: none can build until the above collect data;
  Google Signals and ad personalization are off in code.
- Data retention, data filters (internal traffic), attribution settings,
  enhanced measurement toggles, and Search Console linking are property
  settings that cannot be verified from the repo.
- Confirmed `purchase` needs a server-side integration (Stripe webhook →
  GA4 Measurement Protocol with the visitor's GA client ID captured at
  checkout start). It must not be faked from the return URL.
- Confirmed account creation needs the auth callback to report
  `sign_up`; today only `signup_started` intent is measurable.
- Confirmed claim/newsletter conversions need their server/Netlify success
  paths to report back; today only submit attempts are measurable.

## AI Lab / pricing / RFQ funnel taxonomy (2026-12-17)

Shared properties on every event: `page_type` (ai_lab, tenders, markets,
manufacturers, guides, pricing, rfq, …) and `user_role` — always `unknown`
unless a page explicitly supplies a known role; role is never inferred from
behaviour. Enum dimensions (`scope_grade`, `offer_id`, `mode`, `rating`,
`cta_target`) are validated in `analytics.js`; unknown values are dropped.
No email, free-text query/inquiry, rating entered, country typed, commercial
terms, transaction ID or checkout reference is sent. All events go through
the same production-host + consent gate as above.

| Event | Fires when | Key properties |
| --- | --- | --- |
| `ai_lab_opened` | /ai-lab/ viewed after consent | `entry_source` (referring section, external, direct) |
| `ai_lab_mode_selected` | First use of a module per page view | `mode` |
| `ai_lab_starter_prompt_clicked` | Starter chip clicked | `prompt_id` (chip label slug), `mode` |
| `ai_lab_query_submitted` | Module run | `mode`, `has_rating_inputs` (boolean only) |
| `ai_lab_response_rendered` | Result card rendered | `citations_count`, `has_scope_tag`, `scope_grade`, `latency_ms` |
| `ai_lab_source_clicked` | Cited record/guide link in a result | `destination_type` |
| `ai_lab_cta_clicked` | Downstream offer/tool link in a result | `cta_target` |
| `ai_lab_feedback_submitted` | Helpful / needs-fix / scope / missing-data button | `rating`, `mode` |
| `pricing_page_viewed` | Pricing viewed (alongside legacy `pricing_view`) | `referrer_page_type` |
| `offer_card_viewed` | Offer card 40% in viewport, once per card | `offer_id` |
| `offer_cta_clicked` | Annotated offer link clicked | `offer_id` |
| `checkout_started` | Checkout/payment-link click (alongside legacy `checkout_start` — never sum both) | `offer_id`, `price_usd` (configured list price only) |
| `rfq_form_started` | First field focus in the RFQ form, once per view | `entry_source` |
| `rfq_submitted` | Server accepted the RFQ | `has_kv_mva`, `component_or_type` (controlled category) |
| `supplier_profile_clicked` | Manufacturer profile clicked from RFQ/AI Lab/directory | `manufacturer` (public slug), `is_verified`, `is_sponsored` |
| `verified_inquiry_clicked` | Verified-profile CTA from a sourcing context | `offer_id` |

`offer_id` values: `tenders_csv_99` ($99), `data_csvs` (no single price),
`learning_199` ($199), `engineering_pro_599` ($599), `verified_profile`
($499), `sponsorship` (no single price). Prices are the configured list
prices in `lib/paid-listings.js`, never amounts read from a URL.

Not fired client-side, by design: `purchase_completed` and
`refund_requested` need the Stripe webhook (→ GA4 Measurement Protocol);
a browser click or return URL cannot prove payment or a refund, and
`track()` blocks client `*_purchase` events. Refund copy note: the Terms
allow a refund to be *requested* within 14 days subject to conditions —
there is no blanket 14-day guarantee to measure against.

### Funnel definitions (GA4 explorations)

- AI Lab query-to-action = (`ai_lab_cta_clicked` + `ai_lab_source_clicked`) / `ai_lab_query_submitted`
- AI Lab quality issue rate = `ai_lab_feedback_submitted` (rating ≠ helpful) / `ai_lab_response_rendered`
- Tender-to-CSV = server `purchase_completed` (tenders_csv_99/data_csvs) / tender+market+AI-Lab-intel sessions — needs the webhook above; until then use `checkout_started` as the intent proxy and label it as such
- Guide/Lab-to-Learn/Pro = server `purchase_completed` (learning_199/engineering_pro_599) / guide+3D+calculator+Q&A sessions — same caveat
- RFQ completion = `rfq_submitted` / `rfq_form_started`
- Segment tender views by `scope_grade` (confirmed vs inferred/unknown)
  and every funnel by `page_type`; `user_role` segmentation only becomes
  meaningful if a future explicit role picker supplies it.

GA4 admin still needed: register the new parameters as custom dimensions
(`page_type`, `user_role`, `mode`, `prompt_id`, `scope_grade`, `offer_id`,
`entry_source`, `cta_target`, `destination_type`, `rating`,
`component_or_type`) and mark `ai_lab_query_submitted`, `checkout_started`,
`rfq_submitted` as key events. Until registered, parameters collect but do
not appear in standard reports.
