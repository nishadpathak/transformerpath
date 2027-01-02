/* Email gate. Saves a checkout lead, then opens a Stripe Checkout Session
 * for the price already on the Payment Link. The buyer is sent only to that
 * session, which carries customer_email and a TransformerPath cancel_url.
 * When Stripe refuses POST /v1/checkout/sessions, payment still opens on the
 * existing Payment Link with prefilled_email and client_reference_id.
 * Promo codes are off. No new price, product, or coupon is created.
 *
 * Jobs / RFQ / Supplier Pro products stay closed while the
 * jobs_rfq_payments flag is off, exactly as in create-checkout, and
 * unknown products fail closed. Featured / Verified / bundle, Featured
 * Event, and Component Sponsor must name the company slug, event id, or
 * component they buy; that attribution rides in Stripe metadata and
 * client_reference_id so fulfilment can attach the payment.
 *
 * Env: STRIPE_SECRET_KEY. A lead row also needs SUPABASE_URL and
 * SUPABASE_SERVICE_ROLE_KEY or SUPABASE_SECRET_KEY. When those are unset the
 * session email is still required before payment opens.
 */
'use strict';

const crypto = require('crypto');
const { isConfigured, client } = require('./lib/supabase-server');
const gate = require('../lib/checkout-gate');
const emailGate = require('../checkout-email');
const checkoutSession = require('../lib/checkout-session');
const { cleanPartnerRef } = require('../lib/partner-ref');

const STRIPE_API = 'https://api.stripe.com/v1/checkout/sessions';

function json(statusCode, body) {
  return {
    statusCode: statusCode,
    headers: {
      'content-type': 'application/json',
      'cache-control': 'no-store',
      'access-control-allow-origin': '*',
      'access-control-allow-headers': 'content-type, accept',
      'access-control-allow-methods': 'POST, OPTIONS'
    },
    body: JSON.stringify(body)
  };
}

function header(event, name) {
  const headers = event && event.headers ? event.headers : {};
  const want = name.toLowerCase();
  const keys = Object.keys(headers);
  for (let i = 0; i < keys.length; i++) {
    if (keys[i].toLowerCase() === want) return String(headers[keys[i]] || '');
  }
  return '';
}

function parseBody(event) {
  const raw = event && event.isBase64Encoded
    ? Buffer.from(event.body || '', 'base64').toString('utf8')
    : String(event && event.body || '');
  const type = header(event, 'content-type');
  if (type.indexOf('application/json') !== -1) {
    try { return JSON.parse(raw || '{}'); }
    catch (e) { return {}; }
  }
  const params = new URLSearchParams(raw);
  const out = {};
  params.forEach(function (value, key) { out[key] = value; });
  return out;
}

function wantsJson(event) {
  const accept = header(event, 'accept');
  const type = header(event, 'content-type');
  return accept.indexOf('application/json') !== -1 || type.indexOf('application/json') !== -1;
}

function leadPayload(row, includeCompany) {
  const payload = {
    email: row.email,
    listing_slug: row.listing_slug,
    product_name: row.product_name,
    price_id: row.price_id,
    page_path: row.page_path
  };
  if (row.id) payload.id = row.id;
  if (includeCompany && row.company) payload.company = row.company;
  return payload;
}

function missingCompanyColumn(error) {
  const message = String(error && (error.message || error.details || error.hint) || '');
  return /company/i.test(message) && /column|schema cache|Could not find/i.test(message);
}

async function writeLead(supabase, row, includeCompany) {
  const payload = leadPayload(row, includeCompany);
  if (payload.id) {
    return supabase.from('checkout_leads').upsert(payload, { onConflict: 'id', ignoreDuplicates: true });
  }
  return supabase.from('checkout_leads').insert(payload);
}

/* When the service-role key is not in the Netlify env, fall back to the
 * publishable (anon) key: checkout_leads has an insert-only anon policy,
 * so the lead is still stored server-side before Stripe opens. Failure
 * here fails open to payment (the browser insert may already have saved
 * the same lead id); it never blocks a buyer. */
async function insertLeadAnon(row) {
  const url = String(process.env.SUPABASE_URL || '').trim().replace(/\/$/, '');
  const key = String(process.env.SUPABASE_PUBLISHABLE_KEY || process.env.SUPABASE_ANON_KEY || '').trim();
  if (!url || !key) return { saved: false, configured: false };
  try {
    const payload = leadPayload(row, true);
    const res = await fetch(url + '/rest/v1/checkout_leads?on_conflict=id', {
      method: 'POST',
      headers: {
        apikey: key,
        Authorization: 'Bearer ' + key,
        'content-type': 'application/json',
        Prefer: 'return=minimal,resolution=ignore-duplicates'
      },
      body: JSON.stringify(payload)
    });
    if (res.ok) return { saved: true, configured: true };
    if (row.company) {
      const retry = await fetch(url + '/rest/v1/checkout_leads?on_conflict=id', {
        method: 'POST',
        headers: {
          apikey: key,
          Authorization: 'Bearer ' + key,
          'content-type': 'application/json',
          Prefer: 'return=minimal,resolution=ignore-duplicates'
        },
        body: JSON.stringify(leadPayload(row, false))
      });
      if (retry.ok) return { saved: true, configured: true };
    }
    console.warn('checkout lead anon insert failed status=' + res.status);
    return { saved: false, configured: true };
  } catch (e) {
    console.warn('checkout lead anon insert failed');
    return { saved: false, configured: true };
  }
}

async function insertLead(row) {
  if (typeof exports._leadInsertForTests === 'function') {
    const out = await exports._leadInsertForTests(row);
    if (!out || out.saved !== true) throw new Error('checkout_leads insert failed');
    return { saved: true, configured: true };
  }
  if (!isConfigured()) return insertLeadAnon(row);
  const supabase = client();
  let result = await writeLead(supabase, row, true);
  if (result.error && row.company && missingCompanyColumn(result.error)) {
    result = await writeLead(supabase, row, false);
  }
  if (result.error) throw new Error('checkout_leads insert failed');
  return { saved: true, configured: true };
}

function stripeSecret() {
  return String(process.env.STRIPE_SECRET_KEY || '').trim();
}

async function openSession(opts) {
  const secret = stripeSecret();
  if (!secret) {
    const err = new Error('missing');
    err.missing = ['STRIPE_SECRET_KEY'];
    throw err;
  }
  const spec = require('../lib/paid-listings').PAYMENT_LINKS[opts.product];
  const isChristmas = !!(spec && spec.christmas);
  if (isChristmas && !checkoutSession.christmasOpen(spec)) {
    const err = new Error('christmas_ended');
    err.code = 'christmas_ended';
    throw err;
  }
  /* Christmas specials use inline price_data (see checkout-session);
   * no Payment Link price lookup and no full-price fallback. */
  const price = isChristmas
    ? { priceId: '', automaticTax: true, billingAddressCollection: 'auto', metadata: {} }
    : await checkoutSession.priceForProduct(opts.product, secret, opts.fetchImpl);
  if (!price) {
    const err = new Error('price');
    throw err;
  }
  const form = checkoutSession.sessionFields({
    product: opts.product,
    email: opts.email,
    priceId: price.priceId,
    slug: opts.slug,
    event: opts.eventId,
    component: opts.component,
    from: opts.from,
    placement: opts.placement,
    leadId: opts.leadId,
    company: opts.company,
    automaticTax: price.automaticTax,
    billingAddressCollection: price.billingAddressCollection,
    metadata: price.metadata
  });
  if (!form) {
    const err = new Error('fields');
    throw err;
  }
  const res = await (opts.fetchImpl || fetch)(STRIPE_API, {
    method: 'POST',
    headers: {
      Authorization: 'Bearer ' + secret,
      'Content-Type': 'application/x-www-form-urlencoded'
    },
    body: form.toString()
  });
  let session = null;
  try { session = await res.json(); } catch (e) { session = null; }
  if (!res.ok || !session || !session.url) {
    const err = new Error('stripe');
    err.status = res.status;
    err.step = 'session';
    const code = session && session.error && session.error.code;
    if (typeof code === 'string' && /^[a-z0-9_]{1,64}$/.test(code)) err.code = code;
    throw err;
  }
  return { url: session.url, priceId: price.priceId };
}

function buyerMessage(kind) {
  if (kind === 'lead') return 'We could not save your email, so payment did not start. Try again, or email hello@transformerpath.com.';
  return 'Checkout could not be opened, so payment did not start. Try again, or email hello@transformerpath.com.';
}

function safeToken(value) {
  const s = String(value || '');
  return /^[a-z0-9_]{1,64}$/.test(s) ? s : '';
}

function sessionUrlOk(url) {
  try {
    const parsed = new URL(String(url || ''));
    return parsed.protocol === 'https:' && parsed.hostname === 'checkout.stripe.com';
  } catch (e) {
    return false;
  }
}

function failure(event, statusCode, error, extra) {
  extra = extra || {};
  const payload = {
    error: error,
    saved: extra.saved === true,
    payment_link: false,
    message: extra.message
  };
  if (extra.missing) payload.missing = extra.missing;
  if (extra.stripe_code) payload.stripe_code = extra.stripe_code;
  if (extra.step) payload.step = extra.step;
  if (extra.enabled === false) payload.enabled = false;
  if (extra.configured === false) payload.configured = false;
  if (extra.field) payload.field = extra.field;
  if (!wantsJson(event)) {
    return {
      statusCode: statusCode,
      headers: {
        'content-type': 'text/html; charset=utf-8',
        'cache-control': 'no-store'
      },
      body: '<!doctype html><meta charset="utf-8"><title>Checkout</title><p>' + payload.message + '</p><p><a href="/pricing.html">Back to pricing</a></p>'
    };
  }
  return json(statusCode, payload);
}

exports.handler = async function (event) {
  if (!event || event.httpMethod === 'OPTIONS') return json(204, {});
  if (!event || event.httpMethod !== 'POST') return json(405, { error: 'method not allowed' });

  const body = parseBody(event);
  const query = event.queryStringParameters || {};
  const product = String(body.product || query.product || '').trim();
  /* Fail closed before any lead is saved or Stripe is called: unknown
   * products, the paused Featured Exhibitor, and jobs / RFQ / Supplier
   * Pro while jobs_rfq_payments is off never open payment here. */
  if (!gate.knownProduct(product)) {
    return failure(event, 400, 'unknown product', {
      message: 'This link does not name a TransformerPath plan, so payment did not start. Open pricing and choose a plan.'
    });
  }
  if (gate.checkoutPaused(product)) {
    return failure(event, 409, 'checkout_unavailable', {
      message: 'Featured Exhibitor checkout is not available. See Sponsorship for details.'
    });
  }
  if (!gate.jobsRfqCheckoutOpen(product)) {
    return failure(event, 403, 'payments_disabled', {
      configured: false,
      enabled: false,
      message: 'This checkout is not open yet, so payment did not start. It is coming soon — email hello@transformerpath.com to register interest.'
    });
  }
  /* Email-first consent: the checkout form requires the consent box.
   * An explicit refusal stops payment; an absent field is a legacy
   * client and is left to the form gate. */
  const consent = body.consent != null ? body.consent : query.consent;
  if (consent === false || consent === 'false' || consent === 'no' || consent === '') {
    return failure(event, 400, 'consent_required', {
      field: 'consent',
      message: 'Tick the email consent box so we can send your receipt, access details and a reminder if you do not finish. Payment did not start.'
    });
  }
  const email = String(body.email || query.email || '').trim();
  const company = gate.cleanCompany(body.company || query.company);
  const attribution = gate.validateAttribution(product, {
    slug: body.slug || body.company_slug || query.slug || query.company_slug,
    event: body.event || body.event_id || query.event || query.event_id,
    component: body.component || query.component
  });
  if (!attribution.ok) {
    const messages = {
      company_slug: 'Add your company listing slug — the slug in your TransformerPath profile or claim URL — so this payment is attached to the right listing. Payment did not start.',
      event_id: 'Add the event ID — the slug in the TransformerPath event page URL — so this payment is attached to the right event. Payment did not start.',
      component: 'Choose the component section this sponsorship covers, so this payment is attached to the right section. Payment did not start.'
    };
    return failure(event, 400, attribution.error, {
      field: attribution.field,
      message: messages[attribution.field] || 'Payment did not start.'
    });
  }
  const slug = attribution.field === 'company_slug' ? attribution.value
    : gate.cleanSlug(body.slug || body.company_slug || query.slug || query.company_slug);
  const eventId = attribution.field === 'event_id' ? attribution.value
    : gate.cleanSlug(body.event || body.event_id || query.event || query.event_id);
  if ((product === 'featured_event' || product === 'featured_exhibitor') && require('../lib/paid-listings').eventEnded(eventId)) {
    return failure(event, 400, 'event_ended', {
      field: 'event_id',
      message: 'That event has already ended, so it cannot be featured. Payment did not start.'
    });
  }
  const component = attribution.field === 'component' ? attribution.value
    : gate.normalizeComponent(body.component || query.component);
  const token = String(body.tp_placement || query.tp_placement || '');
  const placement = /^(directory_promotion|directory_claim|directory_nav|country_directory|company_profile|specialist_directory)$/.test(token) ? token : '';
  const from = String(body.from || query.from || '').trim();
  const partnerRef = cleanPartnerRef(body.partner_ref || query.partner_ref);
  if (!emailGate.validEmail(email)) return json(400, { error: 'email required' });

  /* A lead id is the Stripe client_reference_id. Products with no directory
   * slug still get one, so an abandoned Payment Link can be joined to the row. */
  const leadId = gate.cleanLeadId(body.lead_id || query.lead_id) || (!slug && !eventId && !component ? crypto.randomUUID() : '');

  const row = emailGate.leadRow({
    id: leadId,
    email: email,
    company: company,
    listingSlug: slug || eventId || component,
    productName: product,
    priceId: '',
    pagePath: '/checkout/?product=' + product + (placement ? '&tp_placement=' + placement : '')
  });
  let lead;
  try {
    lead = await insertLead(row);
  } catch (e) {
    console.warn('checkout lead save failed');
    return failure(event, 502, 'lead_not_saved', { saved: false, message: buyerMessage('lead') });
  }

  let opened;
  try {
    opened = await openSession({
      product: product,
      email: email,
      slug: slug,
      eventId: eventId,
      component: component,
      from: from,
      placement: placement,
      leadId: leadId,
      company: company,
      partnerRef: partnerRef
    });
  } catch (err) {
    const step = safeToken(err && (err.missing ? 'config' : (err.step || (err.message === 'price' ? 'price' : ''))));
    const stripeCode = safeToken(err && (err.missing ? 'missing_key' : err.code));
    const status = err && err.status ? String(err.status) : '';
    console.warn('checkout session failed step=' + (step || 'unknown') + ' status=' + (status || 'none') + ' code=' + (stripeCode || 'none'));
    if (err && err.missing) {
      return failure(event, 503, 'not_configured', {
        saved: !!(lead && lead.saved),
        message: buyerMessage('stripe'),
        missing: err.missing
      });
    }
    const csvProduct = product.indexOf('csv_') === 0;
    const priceLookupFailed = err && (err.message === 'price' || err.step === 'payment_links' || err.step === 'line_items' || err.step === 'prices');
    const isChristmas = product.indexOf('_christmas') !== -1;
    if (!isChristmas && err && err.code !== 'payment_link_inactive' && (err.step === 'session' || (csvProduct && priceLookupFailed))) {
      const fallbackUrl = checkoutSession.paymentLinkFallback(product, {
        placement: placement,
        email: email,
        slug: slug,
        event: eventId,
        component: component,
        leadId: leadId,
        company: company,
        partnerRef: partnerRef
      });
      if (fallbackUrl.indexOf('https://buy.stripe.com/') === 0) {
        const reason = status === '403' ? 'stripe_403' : (stripeCode === 'more_permissions_required' ? 'more_permissions_required' : (status ? 'stripe_' + status : 'stripe_error'));
        console.warn('checkout session skipped; using Payment Link; reason=' + reason);
        if (wantsJson(event)) {
          return json(200, {
            url: fallbackUrl,
            saved: !!(lead && lead.saved),
            payment_link: true,
            fallback_reason: reason
          });
        }
        return {
          statusCode: 302,
          headers: { Location: fallbackUrl, 'cache-control': 'no-store' },
          body: ''
        };
      }
    }
    const extra = { saved: !!(lead && lead.saved), message: buyerMessage('stripe') };
    if (stripeCode) extra.stripe_code = stripeCode;
    if (step) extra.step = step;
    return failure(event, 502, 'checkout_failed', extra);
  }

  if (!opened || !sessionUrlOk(opened.url)) {
    console.warn('checkout session failed step=session status=none code=bad_url');
    return failure(event, 502, 'checkout_failed', { saved: !!(lead && lead.saved), message: buyerMessage('stripe') });
  }

  if (wantsJson(event)) {
    return json(200, { url: opened.url, saved: !!(lead && lead.saved), payment_link: false });
  }
  return {
    statusCode: 302,
    headers: { Location: opened.url, 'cache-control': 'no-store' },
    body: ''
  };
};

exports._openSessionForTests = openSession;
