# TransformerPath Daily Brief — newsletter build (17 Dec 2026)

Status: **built, not sending.** No email may be sent until the sender domain is
verified (SPF + DMARC published and checked, Beehiiv/Poptin sending domain
verified) and a test send passes authentication. Nothing in this file is a
claim that the newsletter is live.

## Audit (checked 17 Dec 2026)

- **Beehiiv** (connected): publication "TransformerPath's Newsletter",
  https://transformerpaths-newsletter.beehiiv.com/ — 1 active subscriber,
  0 posts, no custom web/email/branded-link domain, no description, no
  mailing address set. Automations and even creating a draft post via the connector are not
  available on the current (free) plan — both report they start at the Lite
  plan (checked 17 Dec: `save_post` and `list_automations` both refused).
  So no Beehiiv draft/automation could be created programmatically; the
  first-issue text below is ready to paste into the Beehiiv UI, or the plan
  must be upgraded with explicit approval. Do not upgrade without approval.
- **Poptin** (connected): 0 popups/forms. Preference topic
  "TransformerPath Daily Brief" (uid 6b1c13a92a3ae) exists with 0 contacts and
  honest copy ("no confirmation email promised until sending is live").
  Creating a campaign draft requires `from_email`/`reply_to` on an active
  verified sending domain, which does not exist yet — so no Poptin campaign
  draft was created.
- **DNS / SPF** (DNS Doctor scan, 17 Dec 2026): **no SPF record (fail), no
  DMARC record (fail)**, DKIM selector `google` published (pass), MX
  `smtp.google.com` (pass), not blacklisted, TLS valid to 2027-02-10, domain
  expires 2027-07-10. DNS host is NS1 / Netlify DNS.
- **Site capture**: `subscribe.html` and the Intel-page box already capture
  founding-list signups via Netlify Forms with honest "not yet sending / no
  confirmation email" copy (guarded by
  `tests/newsletter-counts-truth.test.js`). This build adds a sample-issue
  preview to `subscribe.html`.

## Sender verification gate (must pass before any send)

Publish in Netlify DNS (Google Workspace is the only confirmed sender; do not
add guessed includes for Beehiiv/Poptin until each platform issues its exact
records):

- `@ TXT v=spf1 include:_spf.google.com ~all`
- `_dmarc TXT v=DMARC1; p=none; rua=mailto:hello@transformerpath.com`

Then: re-scan with DNS Doctor until SPF and DMARC pass; configure the custom
sending domain in Beehiiv (and Poptin if used) with the exact DKIM/SPF records
each platform provides; send a test to hello@ and verify SPF/DKIM/DMARC
alignment; set the Beehiiv mailing address/footer (legal entity/address is
still undecided — do not invent one); only then enable the welcome email and
send issue 1. Reject third-party DMARC report delegation (e.g. DNS Doctor's
rua address) — reports go to hello@.

## Welcome email template (draft — do not send yet)

Subject: Welcome to the TransformerPath Daily Brief
Preview: Verified transformer intel, tenders and one engineering note — source and date on every item.

> Welcome to the TransformerPath Daily Brief.
>
> Each issue carries the day's verified transformer-industry intel — orders,
> tenders, factory and grid developments from all regions and languages —
> with the source, date and evidence label beside every item, plus upcoming
> tender deadlines and one engineering or directory note.
>
> TransformerPath is a directory and intelligence platform for manufacturers,
> utilities, EPCs, suppliers and engineers. It is not a transformer factory
> or buyer, and payment buys visibility or verification labour, never ranking
> or evidence.
>
> Start here: Daily Intel (transformerpath.com/intel.html) · Open tenders
> (transformerpath.com/tenders.html) · Free Chapter 1 of the Design
> Curriculum (transformerpath.com/book/).
>
> You can unsubscribe at any time from the link in every email.
> — TransformerPath Team, hello@transformerpath.com

## Daily Brief template

Subject pattern: `Daily Brief {date}: {top item, number first}`
Preview: `{second item} · {nearest tender deadline}`

1. **Top intel (max 4)** — headline with number + date, one-line what it
   means, evidence label (CONFIRMED / SUPPORTED / PIPELINE / WATCH), source
   name + date + link. Planned vs operating and letter-of-intent vs final
   award must be labelled; unknowns stated, never filled in.
2. **Tender deadlines** — next 3 open deadlines with date and link.
3. **One engineering / directory note** — calculator, lesson or verified
   profile change, honestly labelled.
4. **Footer** — platform-not-factory-or-buyer line, vendor-neutral note,
   unsubscribe, mailing address (once set), hello@ contact.

## First issue draft (from verified Intel, 16 Dec 2026)

Subject: Daily Brief: 127 transformers / 2,100 MVA GETCO LOI; two bids due 23 Dec
Preview: Syria Daraa tender and Rosario Belgrano substation both close 23 Dec.

- **India — Atlanta Electricals** receives GETCO letter of intent for 127
  transformers, 2,100 MVA, approx. Rs 305.08 crore (CNBC-TV18 reporting the
  exchange disclosure, 16 Dec 2026). SUPPORTED. A letter of intent is not a
  final award; GST basis was unresolved in reporting.
- **Syria — Daraa** water-utility transformers tendered for pumping stations
  and wells, bids due 23 Dec 2026 (SANA, tender 122-A-2026, 16 Dec 2026).
  CONFIRMED. Count, MVA and kV were not stated.
- **India — Supreme Power Equipment** wins approx. Rs 11.40 crore order for
  20 MVA power transformers (NSE Regulation 30 filing, 16 Dec 2026).
  SUPPORTED.
- **Argentina — Santa Fe** tenders the new 132 kV, 80 MW Estación
  Transformadora Belgrano in Rosario, bid opening 23 Dec 2026 (El Ciudadano,
  9–10 Dec 2026). SUPPORTED / PIPELINE.

Engineering note: the Design Curriculum book is live at
transformerpath.com/book/ — Chapter 1 free, Chapters 2–26 in the $199
Learning plan (12 months, no auto-renew).

This text is ready to paste as a Beehiiv draft in the UI (connector draft
creation is Lite-gated, see audit). Publishing/sending remains a human action
after the sender gate passes.

## Launch checklist

1. Publish SPF + DMARC above; DNS Doctor re-scan pass.
2. Beehiiv custom sending domain + DKIM verified; mailing address set.
3. Test send to hello@; authentication aligned; links/UTM checked.
4. Import founding-list signups (Netlify Forms) with consent record; suppress
   opt-outs.
5. Enable welcome email (needs Beehiiv Lite for automations, or send welcome
   manually until approved).
6. Send issue 1; measure visitors → claims → sales; report real numbers only.
