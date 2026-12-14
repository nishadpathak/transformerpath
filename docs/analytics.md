# TransformerPath analytics (GA4)

Measurement is consent-gated and production-only. `analytics.js` loads GA4
(`G-98Q0V62L72`) only on the canonical `transformerpath.com` host and only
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

- Mark key events/conversions: `rfq_submitted`, `checkout_start`,
  `supplier_claim_started`, `signup_started`, `affiliate_click`,
  `newsletter_submit_attempt` (or a confirmed newsletter event once a
  sender exists).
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
