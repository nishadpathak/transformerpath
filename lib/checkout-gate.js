/* Public checkout gate. Pages link here. The Stripe Payment Link is added
 * only after a valid email, with prefilled_email and client_reference_id.
 * Payment Link URLs stay in lib/paid-listings.js. This file does not
 * contain them and does not change a price, product, or coupon.
 */
'use strict';

const { jobsRfqPaymentsEnabled } = require('./feature-flags');

const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const LEAD_ID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

/* Jobs / RFQ / Supplier Pro stay closed while jobs_rfq_payments is off.
 * Keep in sync with JOBS_RFQ_GROUPS in lib/paid-listings.js (tested). */
const JOBS_RFQ_PRODUCTS = [
  'job_standard', 'job_featured', 'job_bundle_5',
  'rfq_lead', 'rfq_lead_pro', 'supplier_pro'
];

/* Payment must name what it buys, or fulfilment cannot attach it to a
 * listing, event, or component. Products not listed here (Learning,
 * Engineering Pro / Team, CSVs, reports, guides) need no attribution. */
const ATTRIBUTION = {
  featured_listing: 'company_slug',
  verified_manufacturer: 'company_slug',
  featured_verified: 'company_slug',
  featured_verified_christmas: 'company_slug',
  featured_event: 'event_id',
  featured_exhibitor: 'event_id',
  component_sponsor: 'component'
};

/* Stored component values; keep in sync with COMPONENT_LABELS in
 * lib/paid-listings.js (tested). coresteel is the stored spelling. */
const COMPONENTS = ['pressboard', 'coresteel', 'copper', 'bushings'];

function checkoutPaused(product) {
  return product === 'featured_exhibitor';
}

function isJobsRfqProduct(product) {
  return JOBS_RFQ_PRODUCTS.indexOf(product) !== -1;
}

/* Fail closed: a gated product is open only when the flag is on. */
function jobsRfqCheckoutOpen(product) {
  return !isJobsRfqProduct(product) || jobsRfqPaymentsEnabled() === true;
}

function knownProduct(product) {
  return !!product && !!links()[product];
}

/* Unknown, paused, and flag-closed products must not open payment. */
function checkoutUnavailable(product) {
  return !knownProduct(product) || checkoutPaused(product) || !jobsRfqCheckoutOpen(product);
}

function attributionField(product) {
  return ATTRIBUTION[product] || '';
}

function normalizeComponent(value) {
  const key = String(value || '').trim().toLowerCase().replace(/[\s_-]+/g, '');
  return COMPONENTS.indexOf(key) !== -1 ? key : '';
}

/* Validate the attribution a product requires. opts: { slug, event,
 * component } (company_slug / event_id aliases accepted). Returns
 * { ok: true, field, value } or { ok: false, field, error } where error
 * is '<field> required' or 'invalid <field>'. Slug and event ids are
 * format-checked here; create-checkout additionally checks the Verified
 * slug and event id against the catalog. Format-only for Featured /
 * bundle keeps labs, machinery, services, and components listings —
 * which are not all in the manufacturer catalog — able to buy. */
function validateAttribution(product, opts) {
  opts = opts || {};
  const field = attributionField(product);
  if (!field) return { ok: true, field: '', value: '' };
  if (field === 'component') {
    const raw = String(opts.component || '').trim();
    const value = normalizeComponent(raw);
    if (value) return { ok: true, field: field, value: value };
    return { ok: false, field: field, error: raw ? 'invalid component' : 'component required' };
  }
  const raw = String(field === 'company_slug'
    ? (opts.slug || opts.company_slug || '')
    : (opts.event || opts.event_id || '')).trim();
  const value = cleanSlug(raw);
  if (value && value.length <= 160) return { ok: true, field: field, value: value };
  return { ok: false, field: field, error: raw ? 'invalid ' + field : field + ' required' };
}

const DISPLAY = {
  learning: { label: 'Learning', priceLabel: '$199 one-time payment · 12 months access' },
  engineering_pro: { label: 'Engineering Pro', priceLabel: '$599 one-time payment · 12 months access' },
  engineering_team: { label: 'Engineering Team', priceLabel: '$1,999 one-time payment · 12 months access' },
  csv_directory: { label: 'Directory CSV', priceLabel: '$149' },
  csv_tenders: { label: 'Tenders CSV', priceLabel: '$99' },
  csv_awards: { label: 'Awards CSV', priceLabel: '$49' },
  csv_bundle: { label: 'CSV bundle', priceLabel: '$249' },
  verified_manufacturer: { label: 'Verified Manufacturer', priceLabel: '$499 one-time payment · covers 12 months' },
  featured_event: { label: 'Featured Event', priceLabel: '$299 per event' },
  featured_exhibitor: { label: 'Featured Exhibitor', priceLabel: '$399 per event · planned' },
  featured_listing: { label: 'Featured Listing', priceLabel: '$299/yr plus tax' },
  featured_verified: { label: 'Featured + Verified', priceLabel: '$699/yr plus tax' },
  learning_christmas: { label: 'Learning — Christmas special', priceLabel: '$149 one-time payment · 12 months access · ends 31 Dec 2026' },
  featured_verified_christmas: { label: 'Featured + Verified — Christmas special', priceLabel: '$599 for 12 months plus tax · ends 31 Dec 2026' },
  component_sponsor: { label: 'Component Sponsor', priceLabel: '$199/mo plus tax' },
  job_standard: { label: 'Post a job', priceLabel: '$199 / 30 days' },
  job_featured: { label: 'Feature a job', priceLabel: '$299 / 30 days' },
  job_bundle_5: { label: '5-post bundle', priceLabel: '$799' },
  rfq_lead: { label: 'Unlock one lead', priceLabel: '$249' },
  rfq_lead_pro: { label: 'Extra lead for Supplier Pro', priceLabel: '$149' },
  supplier_pro: { label: 'Supplier Pro', priceLabel: '$1,499 / year' },
  dga_report: { label: 'DGA PDF report', priceLabel: '$19 PDF report' },
  report_template: { label: 'Test report template', priceLabel: '$49 template' },
  template_bundle: { label: 'Template bundle', priceLabel: '$149 bundle' },
  commissioning_job_post: { label: 'Commissioning job post', priceLabel: 'Post a job, $199' },
  buyer_guide_us_eu: { label: 'US–EU buyer guide', priceLabel: '$19 buyer guide' }
};

/* What the buyer gets. Prices stay in priceLabel / amountCents. */
const INCLUDES = {
  learning: '26-chapter design course, tutorial and academy, 11 interactive 3D models, the live design calculator, and the Design Engineer Track. 1 seat. Single payment for 12 months. No auto-renewal.',
  engineering_pro: 'Everything in Learning, plus BOM and active-material costing, PDF engineering reports, rating-plate drafting, factory test-report drafting, and the country design adapter. 1 seat. Single payment for 12 months. No auto-renewal. Saved designs and the project workspace are not included yet.',
  engineering_team: 'Everything in Engineering Pro, for up to 10 people on one shared access link. Single payment for 12 months. No auto-renewal. Shared design library and team rollout guide are not included yet.',
  csv_directory: 'The directory CSV. $149. The file is the export already described on the data page.',
  csv_tenders: 'The tenders CSV. $99. The file is the export already described on the data page.',
  csv_awards: 'The awards CSV. $49. The file is the export already described on the data page.',
  csv_bundle: 'The directory, tenders, and awards CSV files. $249. It is not a fourth dataset.',
  verified_manufacturer: 'Identity and contact details checked. Not a product certification. Covers 12 months. Single payment, no auto-renewal. The VERIFIED MANUFACTURER badge appears only after review.',
  featured_event: 'A labelled FEATURED placement for one event, shown only after review. $299 per event. Logo, banner, and analytics are not included yet.',
  featured_exhibitor: 'A labelled FEATURED exhibitor placement for one event, shown only after review. $399 per event. The exhibitor card with logo and booth number is not included yet. Planned. Checkout is not open.',
  featured_listing: 'A labelled Featured slot on the directory and country pages for 12 months, plus tax. Set up after the Stripe checkout is confirmed. Featured is a paid placement, not a recommendation.',
  featured_verified: 'The Featured directory slot plus the reviewed Verified Manufacturer badge, for 12 months, plus tax. Neither label is published before review.',
  learning_christmas: 'Christmas special until 31 Dec 2026: full Learning access for 12 months, single payment, no auto-renewal. Normally $199.',
  featured_verified_christmas: 'Christmas special until 31 Dec 2026: the Featured directory slot plus the reviewed Verified Manufacturer badge for 12 months, single payment, plus tax. Normally $699/yr. Neither label is published before review.',
  component_sponsor: 'One sponsor section on pressboard, core steel, copper, or bushings, billed monthly, plus tax. The section stays empty until a sponsor is reviewed.',
  job_standard: 'One job post for 30 days. $199.',
  job_featured: 'One featured job post for 30 days. $299.',
  job_bundle_5: 'Five job posts. $799.',
  rfq_lead: 'Unlock one RFQ lead. $249.',
  rfq_lead_pro: 'One extra lead for Supplier Pro. $149.',
  supplier_pro: 'Supplier Pro for one year. $1,499.',
  dga_report: 'One DGA PDF report. $19.',
  report_template: 'One test-report template. $49.',
  template_bundle: 'The template bundle. $149.',
  commissioning_job_post: 'One HV or MV commissioning vacancy. $199. Sending the form does not publish it. The row is added only after review and drops off 30 days after that review.',
  buyer_guide_us_eu: 'The US–EU grid-equipment reading as a PDF for a procurement folder: the order section by section, the revoked 2020 order, the request for information, the EU texts, and the same limits on what was not confirmed. $19. Payment does not change the web page.'
};

function links() {
  return require('./paid-listings').PAYMENT_LINKS;
}

function codeOf(url) {
  const match = String(url || '').match(/buy\.stripe\.com\/([A-Za-z0-9]+)/);
  return match ? match[1] : '';
}

function productForCode(code) {
  const table = links();
  const keys = Object.keys(table);
  for (let i = 0; i < keys.length; i++) {
    if (codeOf(table[keys[i]].url) === code) return keys[i];
  }
  return '';
}

function cleanSlug(value) {
  const s = String(value || '').trim().toLowerCase();
  return SLUG_RE.test(s) ? s : '';
}

function cleanLeadId(value) {
  const s = String(value || '').trim().toLowerCase();
  return LEAD_ID_RE.test(s) ? s : '';
}

function cleanCompany(value) {
  const s = String(value || '').replace(/[\u0000-\u001F\u007F]/g, ' ').replace(/\s+/g, ' ').trim();
  if (!s) return '';
  return s.slice(0, 160);
}

function gateQuery(opts) {
  opts = opts || {};
  const product = String(opts.product || '').trim();
  if (!product || !links()[product]) return '';
  if (product === 'featured_exhibitor') return '/sponsor.html#featured-exhibitor';
  const params = new URLSearchParams();
  params.set('product', product);
  const slug = cleanSlug(opts.slug);
  const eventId = cleanSlug(opts.event);
  const component = cleanSlug(opts.component);
  if (slug) params.set('slug', slug);
  if (eventId) params.set('event', eventId);
  if (component) params.set('component', component);
  return '/checkout/?' + params.toString();
}

function queryValue(raw, key) {
  const match = String(raw || '').match(new RegExp('[?&]' + key + '=([^&#]+)'));
  if (!match) return '';
  try { return decodeURIComponent(match[1].replace(/&amp;/g, '&')); }
  catch (e) { return match[1]; }
}

function parseStripeHref(href) {
  const raw = String(href || '').replace(/&amp;/g, '&');
  const product = productForCode(codeOf(raw));
  if (!product) return null;
  const ref = cleanSlug(queryValue(raw, 'client_reference_id'));
  const parsed = { product: product, slug: '', event: '', component: cleanSlug(queryValue(raw, 'component')) };
  if (ref && (product === 'featured_event' || product === 'featured_exhibitor')) parsed.event = ref;
  else if (ref) parsed.slug = ref;
  return parsed;
}

function paymentUrl(product, opts) {
  opts = opts || {};
  const spec = links()[product];
  if (checkoutUnavailable(product) || !spec || !spec.url) return '';
  const params = [];
  const slug = cleanSlug(opts.slug);
  const eventId = cleanSlug(opts.event);
  const ref = slug || eventId;
  if (ref) params.push('client_reference_id=' + encodeURIComponent(ref));
  const email = String(opts.email || '').trim();
  if (email) params.push('prefilled_email=' + encodeURIComponent(email));
  if (spec.promoCode) params.push('prefilled_promo_code=' + encodeURIComponent(spec.promoCode));
  if (!params.length) return spec.url;
  const join = spec.url.indexOf('?') === -1 ? '?' : '&';
  return spec.url + join + params.join('&');
}

function publicPlans() {
  const table = links();
  const out = {};
  Object.keys(table).forEach(function (key) {
    const spec = table[key];
    const display = DISPLAY[key] || {};
    /* The checkout page uses these to show a Coming soon state instead
     * of a priced form, and to capture missing attribution. The server
     * re-checks both; this copy is never the authority.
     * gated is the jobs / RFQ flag. paused is checkoutPaused(): Featured
     * Exhibitor is planned and checkout is not open, matching pricing. */
    const row = {
      label: display.label || spec.label || spec.plan || key,
      priceLabel: display.priceLabel || spec.priceLabel || spec.label || '',
      includes: INCLUDES[key] || '',
      amountCents: typeof spec.amountCents === 'number' ? spec.amountCents : null,
      gated: isJobsRfqProduct(key)
    };
    if (checkoutPaused(key)) row.paused = true;
    row.attribution = attributionField(key) || null;
    out[key] = row;
  });
  return out;
}

module.exports = {
  SLUG_RE: SLUG_RE,
  LEAD_ID_RE: LEAD_ID_RE,
  DISPLAY: DISPLAY,
  INCLUDES: INCLUDES,
  cleanLeadId: cleanLeadId,
  cleanCompany: cleanCompany,
  codeOf: codeOf,
  productForCode: productForCode,
  cleanSlug: cleanSlug,
  gateQuery: gateQuery,
  checkoutPaused: checkoutPaused,
  JOBS_RFQ_PRODUCTS: JOBS_RFQ_PRODUCTS,
  ATTRIBUTION: ATTRIBUTION,
  COMPONENTS: COMPONENTS,
  isJobsRfqProduct: isJobsRfqProduct,
  jobsRfqCheckoutOpen: jobsRfqCheckoutOpen,
  knownProduct: knownProduct,
  checkoutUnavailable: checkoutUnavailable,
  attributionField: attributionField,
  normalizeComponent: normalizeComponent,
  validateAttribution: validateAttribution,
  parseStripeHref: parseStripeHref,
  paymentUrl: paymentUrl,
  publicPlans: publicPlans
};
