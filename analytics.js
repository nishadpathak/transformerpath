/* TransformerPath analytics. Production measurement uses Google Consent
   Mode v2 (2026-12-25): the Google tag loads on the canonical host in a
   denied-by-default state, so every visit is counted as a cookieless ping
   (and modelled by GA4) while NO analytics cookie is set until the visitor
   accepts in consent.js. Accepting updates consent to granted in place;
   choosing Essential only, or revoking, returns it to denied and sets the
   ga-disable flags. Microsoft Clarity stays fully consent-gated and starts
   the moment consent is granted, including mid-visit. Only an existing
   configured provider receives events. Never put form data, private query
   parameters, or an unverified purchase into telemetry. */
var PLAUSIBLE_DOMAIN = "";
// Dual-tag: new hello@ property first (the readable one), legacy
// property second so its history keeps collecting if access is restored.
// Sending only to the legacy ID left the readable property at zero visitors.
var GA4_IDS = ["G-SKPXXSB89T", "G-98Q0V62L72"];
var GA4_ID = GA4_IDS[0];
var ADS_AW_ID = "";                // Google Ads conversion ID, e.g. "AW-123456789" (optional)
var LINKEDIN_INSIGHT_ID = "";      // LinkedIn Insight Tag partner ID (optional)
var META_PIXEL_ID = "";            // Meta Pixel ID, e.g. "1234567890" (optional)
var CLARITY_ID = "zy0utbrxpb"; // Microsoft Clarity project ID (optional)

(function () {
  'use strict';

  // Run-once guard: even if a page includes analytics.js more than once (or a
  // template adds it after a hand-authored page already did), only the first
  // inclusion initialises — so the tag never double-loads and GA4 never
  // double-fires page_view on the same document.
  if (window.__TP_ANALYTICS__) return;
  window.__TP_ANALYTICS__ = true;

  var provider = null;
  // Production-domain guard + consent gate. The Google tag must only load and
  // fire on the CANONICAL transformerpath.com host (not www, so a www->canonical
  // redirect records a single page_view), and only after the visitor has
  // accepted cookies. This keeps www / transformerpath.polsia.io / the Netlify
  // hostname / deploy previews / localhost / staging from contaminating
  // production GA4, and respects the site consent implementation (consent.js
  // gates AdSense; we gate GA4 on the SAME choice so no non-essential
  // measurement cookie is set until the visitor opts in).
  // The apex plus the two TransformerPath subdomains that include this file.
  var PROD_HOST = /^(?:(?:sourcing|services|jobs)\.)?transformerpath\.com$/i.test(location.hostname);
  // One consent choice across those hosts. localStorage is per host, so the
  // choice is mirrored in a first-party cookie on .transformerpath.com.
  function syncSharedConsent() {
    if (!PROD_HOST) return;
    try {
      var m = /(?:^|;\s*)tp_consent=(accepted|essential)(?:;|$)/.exec(document.cookie || '');
      var local = localStorage.getItem('tp-cookie-consent');
      if (m) { if (m[1] !== local) localStorage.setItem('tp-cookie-consent', m[1]); }
      else if (local === 'accepted' || local === 'essential') {
        document.cookie = 'tp_consent=' + local + '; domain=.transformerpath.com; path=/; max-age=31536000; SameSite=Lax; Secure';
      }
    } catch (e) { /* storage blocked: stay with this host's choice */ }
  }
  syncSharedConsent();
  function consentOk() {
    try { return localStorage.getItem('tp-cookie-consent') === 'accepted'; } catch (e) { return false; }
  }

  var pageDimensionsSent = false;
  var disabledKeys = GA4_IDS.map(function (id) { return 'ga-disable-' + id; });

  function cleanPath(path) {
    path = path || '/';
    // An address, checkout token or query is not a report dimension.
    if (!/^\/(?:[a-z0-9._-]+\/)*[a-z0-9._-]*$/i.test(path)) return '/';
    if (/^\/(?:checkout|account|activate|claim)(?:[\/.]|$)/i.test(path)) {
      return '/' + path.split(/[\/.]/)[1] + '/';
    }
    if (/^\/pricing(?:\/|\.html)?$/.test(path)) return '/pricing.html';
    return path;
  }

  function baseLocation() { return location.origin + cleanPath(location.pathname); }

  function cleanReferrer() {
    try {
      var ref = new URL(document.referrer);
      if (!/^https?:$/.test(ref.protocol)) return '';
      // Keep search/referral attribution, not the referring visitor's query.
      return ref.origin + (ref.origin === location.origin ? cleanPath(ref.pathname) : '/');
    } catch (e) { return ''; }
  }

  function consentState() {
    return consentOk() ? 'granted' : 'denied';
  }

  function bootGa4() {
    if (!GA4_ID || !PROD_HOST) return;
    if (provider === 'ga4' || document.querySelector('script[data-tp-ga4]')) return;
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    // Consent Mode v2 defaults BEFORE the first config: denied unless this
    // browser already accepted on an earlier visit. Ads-related storage is
    // always denied (no ad personalisation on this site).
    window.gtag('consent', 'default', {
      analytics_storage: consentState(),
      ad_storage: 'denied',
      ad_user_data: 'denied',
      ad_personalization: 'denied',
      wait_for_update: 500
    });
    window.gtag('js', new Date());
    var config = {
      page_location: baseLocation(),
      page_referrer: cleanReferrer(),
      allow_google_signals: false,
      allow_ad_personalization_signals: false
    };
    // Use GA4's campaign fields, not arbitrary URL properties on every event.
    var q = new URLSearchParams(location.search);
    [['utm_source', 'campaign_source'], ['utm_medium', 'campaign_medium'],
     ['utm_campaign', 'campaign_name'], ['utm_content', 'campaign_content']].forEach(function (pair) {
      var value = q.get(pair[0]) || '';
      if (/^[a-z][a-z0-9_ -]{0,79}$/i.test(value) && !/\d{6}/.test(value)) config[pair[1]] = value;
    });
    GA4_IDS.forEach(function (id) { window.gtag('config', id, config); });
    var g = document.createElement('script');
    g.async = true;
    g.src = 'https://www.googletagmanager.com/gtag/js?id=' + GA4_ID;
    g.setAttribute('data-tp-ga4', '1');
    document.head.appendChild(g);
    provider = 'ga4';
  }

  var clarityStarted = false;
  function startClarity() {
    if (clarityStarted || !PROD_HOST || !consentOk() || !CLARITY_ID) return;
    clarityStarted = true;
    (function (c, l, a, r, i, t, y) { c[a] = c[a] || function () { (c[a].q = c[a].q || []).push(arguments); }; t = l.createElement(r); t.async = 1; t.src = 'https://www.clarity.ms/tag/' + i; y = l.getElementsByTagName(r)[0]; y.parentNode.insertBefore(t, y); })(window, document, 'clarity', 'script', CLARITY_ID);
  }

  function syncConsent() {
    // Explicit opt-out still hard-disables GA4 for this browser; a visitor
    // who simply has not decided is measured cookielessly instead of being
    // invisible (that invisibility is what produced the 50-vs-651 gap).
    var decided = false;
    try { decided = localStorage.getItem('tp-cookie-consent') !== null; } catch (e) {}
    disabledKeys.forEach(function (k) { window[k] = !PROD_HOST || (decided && !consentOk()); });
    if (PLAUSIBLE_DOMAIN) {
      if (!PROD_HOST || !consentOk() || provider) return;
      var s = document.createElement('script');
      s.defer = true;
      s.setAttribute('data-domain', PLAUSIBLE_DOMAIN);
      s.src = 'https://plausible.io/js/script.manual.js';
      document.head.appendChild(s);
      window.plausible = window.plausible || function () {
        (window.plausible.q = window.plausible.q || []).push(arguments);
      };
      window.plausible('pageview', { u: baseLocation() });
      provider = 'plausible';
    } else {
      bootGa4();
      if (provider === 'ga4' && window.gtag) {
        window.gtag('consent', 'update', { analytics_storage: consentState() });
      }
    }
    if (provider && consentOk()) { startClarity(); trackPageDimensions(); }
  }

  /* ── Optional ad/platform tags (drop-in IDs, silent when blank) ─────────
     Google Ads: enable "Enhanced conversions" in Google Ads and, if you wish,
     also load the conversion linker so on-site events can be attributed.
     LinkedIn Insight Tag partner ID, and the Meta Pixel. Each is only loaded
     each currently disabled; separate authorization is needed to enable ads. */
  try {
    if (PROD_HOST && consentOk() && ADS_AW_ID) {
      window.gtag = window.gtag || function () { (window.dataLayer = window.dataLayer || []).push(arguments); };
      window.gtag('js', new Date());
      window.gtag('config', ADS_AW_ID);
    }
    if (PROD_HOST && consentOk() && LINKEDIN_INSIGHT_ID) {
      var l = document.createElement('script'); l.async = true;
      l.src = 'https://snap.licdn.com/li.lms-analytics/insight.min.js';
      document.head.appendChild(l);
      window._li = window._li || [];
      window._li.push(['set', 'track', 'insight']);
      window._li.push(['enable', 'clickstream']);
      setTimeout(function () { (function (n) { if (!window._li._init) { window._li._init = 1; if (n && n.queue) n.queue.push(function () { window._li.retargetAds = window._li.retargetAds || []; var q = [['set', 'route'], ['set', 'track', 'insight']]; var d = n.queue[0].call; }); } })(window.LI); }, 0);
    }
    if (PROD_HOST && consentOk() && META_PIXEL_ID) {
      !(function (f, b, e, v, n, t, s) { if (f.fbq) return; n = f.fbq = function () { n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments); }; if (!f._fbq) f._fbq = n; n.push = n; n.loaded = !0; n.version = '2.0'; n.queue = []; t = b.createElement(e); t.async = !0; t.src = v; s = b.getElementsByTagName(e)[0]; s.parentNode.insertBefore(t, s); })(window, document, 'script', 'https://connect.facebook.net/en_US/fbevents.js');
      window.fbq('init', META_PIXEL_ID); window.fbq('track', 'PageView');
    }
    // Clarity is started by syncConsent()/startClarity() so a visitor who
    // accepts mid-visit is included; the old one-shot block here only ever
    // loaded for visitors who had accepted on a PREVIOUS visit.
  } catch (e) { /* ad tags must never break the page */ }

  // Only controlled product dimensions, never form data, dynamic URLs,
  // source parameters, personal identifiers, or checkout reference IDs.
  var DIMENSIONS = ('form tier plan country manufacturer category context book partner source kind region preset presets accessory laboratory logistics epc ' +
    'network paid used score reason pages cooldown_days outcome engaged checked currency value mode ' +
    'page section module tool method control event tender ' +
    'loadPercent faultType avr tap t1InService stageId stageName ' +
    /* AI Lab / pricing / RFQ funnel taxonomy (2026-12-17). Controlled
       dimensions only: no email, free-text query/inquiry, commercial terms,
       transaction or checkout reference ever travels in these. */
    'user_role page_type scope_grade offer_id entry_source prompt_id rating ' +
    'destination_type cta_target has_rating_inputs citations_count has_scope_tag latency_ms ' +
    'price_usd referrer_page_type has_kv_mva component_or_type is_verified is_sponsored ' +
    'supplier utility project component_category entity event_id registration_type path').split(' ');

  /* Enum dimensions are validated, not trusted: an unknown value is dropped
     rather than reported, so a stray data attribute cannot invent a segment.
     user_role is never inferred from behaviour — it stays "unknown" unless a
     page explicitly supplies a known role. */
  var ENUMS = {
    user_role: ['utility_epc', 'oem_manufacturer', 'component_supplier', 'engineer_consultant', 'unknown'],
    page_type: ['ai_lab', 'tenders', 'markets', 'manufacturers', 'guides', 'pricing', 'rfq', 'intel', 'data', 'learn', 'events', 'home', 'sourcing', 'services', 'checkout', 'claim', 'suppliers', 'tools', 'jobs', 'students', 'other'],
    scope_grade: ['confirmed', 'inferred', 'unknown'],
    offer_id: ['tenders_csv_99', 'data_csvs', 'learning_199', 'engineering_pro_599', 'verified_profile', 'sponsorship'],
    mode: ['tender_intel', 'inquiry_builder', 'iec_ieee_qa', 'supplier_matcher', 'spec_finder'],
    rating: ['helpful', 'needs_fix', 'scope_issue', 'missing_data'],
    cta_target: ['tenders_csv', 'data_csvs', 'learning_199', 'engineering_pro_599', 'rfq_board', '3d_explorer', 'design_calculator', 'verified_profile', 'sponsorship', 'daily_brief']
  };
  function pageType() {
    var path = cleanPath(location.pathname);
    var sub = /^(sourcing|services|jobs)\./i.exec(location.hostname || '');
    if (sub) return sub[1].toLowerCase();
    if (/^\/ai-lab(?:\/|$)/.test(path)) return 'ai_lab';
    if (/^\/pricing(?:\.html)?$/.test(path)) return 'pricing';
    if (/^\/rfq(?:\.html)?$/.test(path)) return 'rfq';
    if (/^\/(tenders|awards|projects)(?:\.html|\/|$)/.test(path)) return 'tenders';
    if (/^\/markets(?:\.html|\/|$)/.test(path)) return 'markets';
    if (/^\/(manufacturers|components|accessories|laboratories|services|machinery|directory)(?:\.html|\/|$)/.test(path)) return 'manufacturers';
    if (/^\/(guides|knowledge)(?:\.html|\/|$)/.test(path)) return 'guides';
    if (/^\/intel(?:\.html|\/|$)/.test(path)) return 'intel';
    if (/^\/data(?:\.html)?$/.test(path)) return 'data';
    if (/^\/(learn|book|academy|engineer-track)(?:\.html|\/|$)/.test(path)) return 'learn';
    if (/^\/events(?:\.html|\/|$)/.test(path)) return 'events';
    if (/^\/checkout(?:\/|$)/.test(path)) return 'checkout';
    if (/^\/claim-listing(?:\/|$)/.test(path)) return 'claim';
    if (/^\/suppliers(?:\.html|\/|$)/.test(path)) return 'suppliers';
    if (/^\/tools(?:\.html|\/|$)/.test(path)) return 'tools';
    if (/^\/jobs(?:\.html|\/|$)/.test(path)) return 'jobs';
    if (/^\/students(?:\.html|\/|$)/.test(path)) return 'students';
    if (path === '/' || path === '/index.html') return 'home';
    return 'other';
  }
  function entrySource() {
    try {
      var ref = new URL(document.referrer);
      if (ref.origin !== location.origin) return 'external';
      var seg = cleanPath(ref.pathname).split('/')[1] || 'home';
      seg = seg.replace(/\.html$/, '');
      return /^[a-z][a-z0-9_-]{0,40}$/.test(seg) ? seg : 'nav';
    } catch (e) { return 'direct'; }
  }

  // Public page section (first path segment), never a slug that could carry
  // a visitor-supplied value: cleanPath already rejected anything unusual.
  function pageSection() {
    var seg = cleanPath(location.pathname).split('/')[1] || 'home';
    return /^[a-z][a-z0-9_-]{0,40}$/i.test(seg) ? seg.replace(/\.html$/, '') : 'other';
  }
  var TOOL_PATHS = [
    [/^\/calculator(?:\.html)?$/, 'design_calculator'],
    [/^\/tools\/dga(?:\/|$)/, 'dga_interpreter'],
    [/^\/tools\/duty-checker(?:\/|$)/, 'duty_checker'],
    [/^\/autotransformer-sizing(?:\.html)?$/, 'autotransformer_sizing'],
    [/^\/grid-lab(?:\.html)?$/, 'grid_lab']
  ];
  function pageTool() {
    var path = cleanPath(location.pathname);
    for (var i = 0; i < TOOL_PATHS.length; i++) {
      if (TOOL_PATHS[i][0].test(path)) return TOOL_PATHS[i][1];
    }
    return '';
  }
  function track(name, props) {
    // No consentOk() gate here any more: gtag is loaded in Consent Mode, so
    // an event from a not-yet-decided visitor travels as a cookieless ping
    // and GA4 models it; storage is granted only after Accept. An explicit
    // opt-out sets the ga-disable flags in syncConsent, which stops GA4
    // client-side regardless of what is pushed to the dataLayer.
    if (!PROD_HOST || !/^[a-z][a-z0-9_]{0,39}$/.test(name || '')) return;
    // Client-side URL parameters, links and DOM events never prove a sale
    // or a refund: purchase_completed / refund_requested are server-only
    // (Stripe webhook), so the browser refuses to emit them at all.
    if (/(^|_)purchase(_|$)/.test(name) || name === 'refund_requested') return;
    try {
      var p = {};
      DIMENSIONS.forEach(function (key) {
        var value = (props || {})[key];
        if (typeof value === 'boolean' || (typeof value === 'number' && Number.isFinite(value))) p[key] = value;
        if (typeof value === 'string' && /^[\p{L}\p{N} _.,()+&–-]{1,95}$/u.test(value) &&
            !/\d[ .-]?(?:\d[ .-]?){6}/.test(value) && !/www\.|\.(?:com|org|net|io)\b/i.test(value)) p[key] = value;
      });
      // Calculator events fired by a tool page with no params still say
      // which tool they came from.
      if (/^calculator_/.test(name) && !p.tool && pageTool()) p.tool = pageTool();
      // Shared funnel context on every event; enum values outside the
      // controlled lists are dropped, never reported as invented segments.
      Object.keys(ENUMS).forEach(function (key) {
        if (p[key] !== undefined && ENUMS[key].indexOf(p[key]) === -1) delete p[key];
      });
      if (!p.page_type) p.page_type = pageType();
      if (!p.user_role) p.user_role = 'unknown';
      // Affiliate sub-IDs are public placement slugs, never visitor IDs.
      // Keep the existing report breakdown for this event only.
      // Live KKday buttons use the activities slug; kkday is accepted too.
      if (name === 'affiliate_click' && props) {
        if (/^(?:(?:event|trip)_[a-z][a-z0-9_]{1,80}_(?:hotel|flight|insurance|esim|transfer|car|kkday|activities)|(?:learn|academy|jobs)_pdh_pro|for_manufacturers_postiz|for_manufacturers_pandadoc|for_manufacturers_volza|for_manufacturers_snov|buyers_guide_qima|(?:guides|knowledge|markets)_[a-z0-9_]{1,80}_(?:qima|pdh_pro|volza|ctc|stallcup))$/.test(props.sub_id || '') &&
            !/\d{5}/.test(props.sub_id)) p.sub_id = props.sub_id;
        if (/^(?:hotel|flight|insurance|esim|learn|academy|jobs|for_manufacturers|buyers_guide|transfer|car|kkday|activities|guides|knowledge|markets)$/.test(props.placement || '')) p.placement = props.placement;
      }
      if (provider === 'plausible') {
        window.plausible(name, { props: p, u: baseLocation() });
      } else if (provider === 'ga4') {
        window.gtag('event', name, p);
      }
      // GA4 key event: checkout_started
      // with a plan comes only from /checkout/ just before the Stripe hand-off
      // (the link-click variant carries no plan).
      if (name === 'checkout_started' && props && props.plan) beginCheckout(props.plan);
    } catch (e) { /* analytics must never break the page */ }
  }
  window.TP_TRACK = track;

  function beginCheckout(plan) {
    var offer = PRODUCT_OFFER[plan] || '';
    var params = { plan: plan };
    if (OFFER_PRICE[offer]) { params.value = OFFER_PRICE[offer]; params.currency = 'USD'; }
    track('begin_checkout', params);
  }

  /* ── Confirmed leads ──────────────────────────────────────────────────
     Every on-site form saves with fetch() to "/" (Netlify Forms) and profile
     quote requests go to the quote_requests table. Watch for the server's OK
     and report only the form's own name. No field value is read or sent. */
  var NOT_A_LEAD = /feedback|correct|contribute|support|ecosystem/;
  function leadForm(input, init) {
    try {
      if (String((init && init.method) || '').toUpperCase() !== 'POST') return '';
      var url = new URL(String((input && input.url) || input), location.href);
      if (/\/rest\/v1\/quote_requests$/.test(url.pathname)) return 'quote_request';
      if (url.origin !== location.origin || url.pathname !== '/' || !init.body) return '';
      var body = typeof init.body === 'string' ? new URLSearchParams(init.body) : init.body;
      var name = String((body.get && body.get('form-name')) || '');
      if (body.get && body.get('bot-field')) return '';
      return /^[a-z][a-z0-9_-]{0,40}$/i.test(name) && !NOT_A_LEAD.test(name) ? name : '';
    } catch (e) { return ''; }
  }
  function confirmedLead(form) {
    track('generate_lead', { form: form });
    if (form === 'quote_request' || form === 'rfq') track('quote_request', { form: form });
  }
  if (typeof window.fetch === 'function') {
    var nativeFetch = window.fetch;
    window.fetch = function (input, init) {
      var form = leadForm(input, init);
      var result = nativeFetch.apply(window, arguments);
      if (form) result.then(function (r) { if (r && r.ok) confirmedLead(form); }, function () {});
      return result;
    };
  }

  var TIER_VALUE = { learner: 199, professional: 599, enterprise: 1999 };

  /* Offer taxonomy: only offers with a verified configured price carry
     price_usd (Tenders CSV $99, Learning $199, Engineering Pro $599,
     Verified $499 — lib/paid-listings.js). data_csvs and sponsorship have
     no single price, so none is reported. */
  var OFFER_PRICE = { tenders_csv_99: 99, learning_199: 199, engineering_pro_599: 599, verified_profile: 499 };
  var PRODUCT_OFFER = {
    csv_tenders: 'tenders_csv_99', csv_directory: 'data_csvs', csv_awards: 'data_csvs',
    csv_bundle: 'data_csvs', learning: 'learning_199', engineering_pro: 'engineering_pro_599',
    verified_manufacturer: 'verified_profile', featured_listing: 'sponsorship',
    featured_verified: 'sponsorship', component_sponsor: 'sponsorship', featured_event: 'sponsorship'
  };
  function offerFromLink(a) {
    var id = '';
    try {
      id = (a.getAttribute && a.getAttribute('data-offer-id')) || '';
      if (!id) {
        var href = (a.getAttribute && a.getAttribute('href')) || '';
        var product = /[?&]product=([a-z_]+)/.exec(href);
        var hash = /#(csv_[a-z_]+)/.exec(href);
        if (product) id = PRODUCT_OFFER[product[1]] || '';
        else if (hash) id = PRODUCT_OFFER[hash[1]] || '';
        else if (/\/data\.html/.test(href)) id = 'data_csvs';
        else if (/\/verified\.html/.test(href)) id = 'verified_profile';
        else if (/\/sponsor\.html/.test(href)) id = 'sponsorship';
      }
    } catch (e) { id = ''; }
    if (ENUMS.offer_id.indexOf(id) === -1) id = '';
    return { id: id, price: id ? (OFFER_PRICE[id] || 0) : 0 };
  }

  document.addEventListener('DOMContentLoaded', function () {

    // A return URL is useful funnel context but not a verified purchase.
    var tier = new URLSearchParams(location.search).get('unlocked');
    if (cleanPath(location.pathname) === '/pricing.html' && Object.prototype.hasOwnProperty.call(TIER_VALUE, tier)) {
      track('checkout_return', { tier: tier });
    }

    /* ── Checkout start ───────────────────────────────────────────────────
       Anchors whose href points at a Stripe Payment Link. Captures intent
       even when the payment is later abandoned, which is the number you need
       to judge whether ad traffic is converting or just bouncing. */
    // Existing prices on the claim-listing buttons. Not a new price list.
    var PAY_PLAN_VALUE = { verified_manufacturer: 499, featured_listing: 299, featured_verified: 699 };
    document.querySelectorAll('a[href*="buy.stripe.com"], a[href*="/checkout/"], [data-pay-plan]').forEach(function (a) {
      a.addEventListener('click', function () {
        var plan = a.getAttribute ? (a.getAttribute('data-pay-plan') || '') : '';
        var id = plan || (a.id || '').replace(/^cta/, '').toLowerCase();
        var value = plan ? (PAY_PLAN_VALUE[plan] || 0) : (TIER_VALUE[id] || 0);
        var props = { tier: id || 'unknown', value: value };
        if (plan) props.plan = plan;
        track('checkout_start', props);
        /* Funnel taxonomy name for the same click. checkout_start is the
           legacy series; do not sum the two. price_usd is the configured
           list price of the known offer, never an amount read off the URL. */
        var offer = offerFromLink(a);
        var started = { entry_source: pageType() };
        if (offer.id) started.offer_id = offer.id;
        if (offer.price) started.price_usd = offer.price;
        track('checkout_started', started);
        if (offer.id) track('offer_cta_clicked', { offer_id: offer.id, entry_source: pageType() });
      });
    });

    /* ── Lead ─────────────────────────────────────────────────────────────
       Every Netlify form on the site, identified by its own name so you can
       distinguish attempts without counting them as confirmed leads. */
    document.querySelectorAll('form[data-netlify="true"], form[name][method="post" i]').forEach(function (f) {
      f.addEventListener('submit', function () {
        if (!f.hasAttribute('data-track-form')) track('form_submit_attempt', { form: f.getAttribute('name') || 'unnamed' });
      });
    });

    // Native (non-fetch) form posts land on a thank-you page. Count it once,
    // and only when the visitor arrived there from a page on this host.
    var landed = cleanPath(location.pathname);
    var thanks = /^\/claim-listing\/received\/?$/.test(landed) ? 'claim-listing' :
      (/^\/request-received\/?$/.test(landed) && /^sourcing\./i.test(location.hostname) ? 'sourcing-rfq' : '');
    if (thanks && document.referrer.indexOf(location.origin + '/') === 0) {
      var seenKey = 'tp-lead-' + thanks;
      var seenLead = false;
      try { seenLead = !!sessionStorage.getItem(seenKey); sessionStorage.setItem(seenKey, '1'); } catch (e) {}
      if (!seenLead) {
        confirmedLead(thanks);
        if (thanks === 'sourcing-rfq') track('quote_request', { form: thanks });
      }
    }

    /* ── Gated-content hit ────────────────────────────────────────────────
       Someone reached a paid page without access. High-intent, and the
       clearest measure of whether the paywall is the thing losing the sale. */
    if (document.body.innerText.indexOf('Premium learning content') > -1) {
      track('paywall_view', { page: location.pathname.replace(/^\//, '') });
    }
  });

  /* ── LinkedIn — professional share + follow ─────────────────────────────
     No SDK, no cookies, no API key. Any element marked [data-linkedin-share]
     opens LinkedIn's official share composer (popup) prefilled for the page;
     [data-linkedin-follow] opens the TransformerPath company page. It reads
     the page's Open Graph tags so every link prefills correctly on any page,
     and injects its own lightweight button styles so it needs no stylesheet
     edits. Fires a conversion event through whichever analytics is active. */
  window.TP_FOLLOW_URL = 'https://www.linkedin.com/in/transformerpath-t-9bb2b9430/';
  (function () {
    function meta(name) {
      var el = document.querySelector('meta[property="' + name + '"]') ||
               document.querySelector('meta[name="' + name + '"]');
      return el ? (el.getAttribute('content') || '') : '';
    }
    function currentUrl() { return location.href.split('#')[0]; }
    var IN_GLYPH = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4.98 3.5a2.5 2.5 0 1 1 0 5.1 2.5 2.5 0 0 1 0-5.1zM3 9h4v12H3zM10 9h3.8v1.7h.05c.53-1 1.83-2 3.77-2 4.03 0 4.78 2.65 4.78 6.1V21h-4v-5.5c0-1.31-.02-3-1.83-3-1.83 0-2.11 1.43-2.11 2.9V21h-4z"/></svg>';

    function openShare(el) {
      var url = el.getAttribute('data-url') || currentUrl();
      // Open LinkedIn's official share composer in a NEW TAB (not a popup window).
      var href = 'https://www.linkedin.com/sharing/share-offsite/?url=' + encodeURIComponent(url);
      var win = window.open(href, '_blank', 'noopener');
      if (win) win.opener = null;
      track('social_share', { network: 'linkedin', page: url.replace(/^https?:\/\//, '') });
    }
    function openFollow() {
      window.open(window.TP_FOLLOW_URL, '_blank', 'noopener');
      track('social_follow', { network: 'linkedin' });
    }
    function ensureStyles() {
      if (document.getElementById('tp-li-styles')) return;
      var st = document.createElement('style');
      st.id = 'tp-li-styles';
      st.textContent =
        '.tp-li-btn{display:inline-flex;align-items:center;gap:6px;font-family:inherit;font-weight:700;font-size:.82rem;' +
        'text-decoration:none;cursor:pointer;border:0;border-radius:999px;padding:8px 14px;line-height:1;' +
        'color:#fff;box-shadow:0 2px 8px rgba(0,0,0,.16);transition:transform .12s ease,opacity .12s ease}' +
        '.tp-li-btn:hover{transform:translateY(-1px);opacity:.94}' +
        '.tp-li-btn svg{width:15px;height:15px;fill:currentColor;flex:none}' +
        '.tp-li-follow{background:#0a66c2}' +
        '.tp-li-share{background:#1b6fb3}' +
        '.tp-li-share-inline{margin-left:8px;font-size:.78rem;font-weight:600;color:#1b6fb3;text-decoration:none;cursor:pointer;white-space:nowrap}' +
        '.tp-li-share-inline:hover{text-decoration:underline}';
      document.head.appendChild(st);
    }
    function mount() {
      ensureStyles();
      document.querySelectorAll('[data-linkedin-follow]').forEach(function (b) {
        b.classList.add('tp-li-btn', 'tp-li-follow');
      });
      document.querySelectorAll('[data-linkedin-share]').forEach(function (b) {
        b.classList.add('tp-li-btn', 'tp-li-share');
      });
    }
    mount();

    // Delegated so it works for anything added later, and so the buttons need
    // no inline onclick. Capture phase avoids needing the class pre-applied.
    document.addEventListener('click', function (e) {
      var t = e.target && e.target.closest ? e.target.closest('[data-linkedin-share],[data-linkedin-follow]') : null;
      if (!t) return;
      e.preventDefault();
      if (t.hasAttribute('data-linkedin-share')) openShare(t);
      else openFollow();
    }, true);

    window.TPShare = openShare;
    window.TPFollow = openFollow;
  })();

  /* ── Commercial events (GA4 conversion funnel) ────────────────────────
     One convention for the whole site: any element with [data-track="<event>"]
     fires a commercial event on click; any form with [data-track-form="<event>"]
     fires on submit. Extra context travels in data-track-* attributes (e.g.
     data-track-plan="Verified", data-track-country="UAE", data-track-manufacturer=...).
     Delegated, so it works on any element on any page — including generated SEO
     pages — with no per-page script. The full funnel:

     DOM interactions are intent events only. RFQ storage calls TP_EVENT
     after server success to report rfq_submitted; Stripe revenue and any other
     confirmed conversions require an authoritative integration, not a click. */
  /* ── Standard funnel event set (2026-12-25) ────────────────────────────
     Canonical names are the ones already annotated across the generated
     pages; do not rename them (8,731 elements carry supplier_claim_started
     alone). Requested-name mapping:
       claim_start    -> supplier_claim_started  (data-track on claim CTAs;
                          claim_listing_view fires on the claim page itself)
       claim_submit   -> supplier_claim_submitted (form attempt via
                          data-track-form; confirmed claims are server-side)
       checkout_click -> checkout_start + checkout_started (same click, two
                          series — never sum them) + offer_cta_clicked
       rfq_view       -> rfq_view (added 2026-12-25 in trackPageDimensions;
                          alongside rfq_form_started and the server-confirmed
                          rfq_submitted)
       intel_view     -> intel_view (added 2026-12-25 in trackPageDimensions;
                          Intel items previously had NO view event at all) */
  window.TP_EVENT = function (name, params) { track(name, params || {}); };
  (function () {
    function paramsFrom(el) {
      var p = {};
      if (!el || !el.getAttributeNames) return p;
      el.getAttributeNames().forEach(function (a) {
        if (a.indexOf('data-track-') === 0) p[a.slice(11)] = el.getAttribute(a);
      });
      return p;
    }
    document.addEventListener('click', function (e) {
      var el = e.target && e.target.closest ? e.target.closest('[data-track]') : null;
      if (!el) return;
      var name = el.getAttribute('data-track');
      if (name) track(name, paramsFrom(el));
    }, true);
    document.addEventListener('submit', function (e) {
      var f = e.target;
      if (!f || !f.getAttribute || !f.getAttribute('data-track-form')) return;
      var eventName = f.getAttribute('data-track-form');
      // A submit is an attempt, never a confirmed lead: claim, correction,
      // contribution and RFQ forms all report *_submit_attempt here. The
      // confirmed event (e.g. rfq_submitted) fires only from the code that
      // saw the server accept it, via TP_EVENT.
      if (eventName === 'newsletter_signup') eventName = 'newsletter_submit_attempt';
      else eventName = eventName.replace(/_submitted$/, '_submit_attempt');
      if (!/(?:^|_)submitted$/.test(eventName)) track(eventName, paramsFrom(f));
    }, true);
  })();

  /* ── Offer / RFQ funnel delegation ────────────────────────────────────
     offer_card_viewed once per card when it actually enters the viewport
     (no impression is claimed for a card below the fold that was never
     seen); offer_cta_clicked for annotated offer links outside checkout;
     supplier/verified clicks only from sourcing contexts (RFQ, AI Lab,
     directory) so ordinary navigation does not flood the funnel;
     rfq_form_started on first field interaction, once per page view.
     No field value, profile slug beyond the public path, or free text is
     sent. purchase_completed / refund_requested are deliberately absent:
     they need the Stripe webhook, not a browser click. */
  (function () {
    var seenCards = typeof WeakSet !== 'undefined' ? new WeakSet() : null;
    function cardOffer(el) {
      var id = el.getAttribute && (el.getAttribute('data-offer-id') || el.getAttribute('data-tp-monetization') || '');
      var map = { dataset: 'tenders_csv_99', engineer: 'learning_199', supplier: 'verified_profile', intel: 'tenders_csv_99' };
      if (map[id]) id = map[id];
      return ENUMS.offer_id.indexOf(id) > -1 ? id : '';
    }
    function watchCards() {
      if (!document.querySelectorAll) return;
      var cards = document.querySelectorAll('[data-offer-card],[data-tp-monetization]');
      if (!cards.length) return;
      function fire(el) {
        if (!PROD_HOST || !consentOk()) return; // retry after consent, below
        if (seenCards) { if (seenCards.has(el)) return; seenCards.add(el); }
        var id = cardOffer(el);
        if (id) track('offer_card_viewed', { offer_id: id, entry_source: pageType() });
      }
      if (typeof IntersectionObserver !== 'undefined') {
        var io = new IntersectionObserver(function (rows) {
          rows.forEach(function (row) { if (row.isIntersecting) { fire(row.target); io.unobserve(row.target); } });
        }, { threshold: 0.4 });
        cards.forEach(function (el) { io.observe(el); });
      } else {
        cards.forEach(fire);
      }
    }
    if (document.addEventListener) document.addEventListener('DOMContentLoaded', watchCards);
    window.addEventListener('tp-consent-changed', watchCards);

    document.addEventListener('click', function (e) {
      var a = e.target && e.target.closest ? e.target.closest('a[href]') : null;
      if (!a) return;
      var href = a.getAttribute('href') || '';
      var isCheckout = /buy\.stripe\.com|\/checkout\/|\[data-pay-plan\]/.test(href) || a.hasAttribute && a.hasAttribute('data-pay-plan');
      if (!isCheckout && a.hasAttribute && a.hasAttribute('data-offer-id')) {
        var offer = offerFromLink(a);
        if (offer.id) track('offer_cta_clicked', { offer_id: offer.id, entry_source: pageType() });
      }
      var type = pageType();
      if (type === 'rfq' || type === 'ai_lab' || type === 'manufacturers') {
        var profile = /\/manufacturers\/([a-z0-9_-]+)\/?(?:[?#]|$)/.exec(href);
        if (profile && profile[1] !== 'capability') {
          track('supplier_profile_clicked', {
            manufacturer: profile[1], entry_source: type,
            is_verified: a.getAttribute && a.getAttribute('data-is-verified') === 'true',
            is_sponsored: a.getAttribute && a.getAttribute('data-is-sponsored') === 'true'
          });
        }
        if (/\/verified\.html/.test(href) || (a.hasAttribute && a.hasAttribute('data-verified-inquiry'))) {
          track('verified_inquiry_clicked', { offer_id: 'verified_profile', entry_source: type });
        }
      }
    }, true);

    var rfqStarted = false;
    document.addEventListener('focusin', function (e) {
      if (rfqStarted || pageType() !== 'rfq') return;
      var el = e.target;
      var form = el && el.closest ? el.closest('form[name="rfq"]') : null;
      if (!form) return;
      rfqStarted = true;
      track('rfq_form_started', { entry_source: entrySource() });
    }, true);
  })();

  function trackPageDimensions() {
    if (pageDimensionsSent) return;
    pageDimensionsSent = true;
    var path = cleanPath(location.pathname);
    if (path === '/pricing.html') {
      track('pricing_view', { plan: 'all' });
      track('pricing_page_viewed', { referrer_page_type: entrySource() });
    }
    if (/^\/ai-lab(?:\/|$)/.test(path)) track('ai_lab_opened', { entry_source: entrySource() });
    if (/^\/books(?:\/|\.html|$)/.test(path)) track('book_view', { book: 'series' });
    if (/^\/verified(?:\/|\.html|$)/.test(path)) track('verified_view', {});
    var claim = /^\/claim-listing\/([a-z0-9_-]+)\/?$/.exec(path);
    if (claim && claim[1] !== 'received') track('claim_listing_view', { manufacturer: claim[1] });
    var supplier = /^\/suppliers\/([a-z0-9_-]+)\/?$/.exec(path);
    if (supplier) track('directory_profile_view', { section: 'suppliers', supplier: supplier[1] });
    if (path === '/404.html' || /not found/i.test(document.title)) track('page_not_found', { path: path });
    var profile = /^\/manufacturers\/([a-z0-9_-]+)\/?$/.exec(path);
    if (profile) track('manufacturer_view', { manufacturer: profile[1] });
    var lab = /^\/laboratories\/([a-z0-9_-]+)\/?$/.exec(path);
    if (lab) track('laboratory_view', { laboratory: lab[1] });
    var accessory = /^\/accessories\/([a-z0-9_-]+)\/?$/.exec(path);
    if (accessory) track('accessory_view', { accessory: accessory[1] });
    var logistics = /^\/logistics\/([a-z0-9_-]+)\/?$/.exec(path);
    if (logistics) track('logistics_view', { logistics: logistics[1] });
    var epc = /^\/epc\/([a-z0-9_-]+)\/?$/.exec(path);
    if (epc) track('epc_view', { epc: epc[1] });
    // Directory sections that had no profile-view event (and, until the
    // dist stamp, often no tag at all): one event, section as dimension.
    var profileSection = /^\/(services|machinery|education|rental-emergency|monitoring|utilities|approved-vendors)\/([a-z0-9_-]+)\/?$/.exec(path);
    if (profileSection) track('directory_profile_view', { section: profileSection[1], source: profileSection[2] });
    var eventPage = /^\/events\/([a-z0-9_-]+)\/?$/.exec(path);
    if (eventPage) track('event_view', { event: eventPage[1] });
    var tenderPage = /^\/tenders\/([a-z0-9_-]+)\/?$/.exec(path);
    if (tenderPage) track('tender_view', { tender: tenderPage[1] });
    // Learn engagement starts with the view; learn_engaged (75% scroll)
    // is wired below. Module slug is the public course path, not user data.
    var learn = /^\/(learn|guides|engineer-track)(?:\/([a-z0-9_/-]+?))?\/?$/.exec(path);
    if (learn) track('learn_view', { section: learn[1], module: (learn[2] || 'hub').replace(/\//g, '_') });
    // Intel: item pages (/intel/YYYY/MM/<slug>/) and the hub previously had
    // no view event — page_view was the only signal for TP's freshest pages.
    var intelItem = /^\/intel\/(\d{4})\/(\d{2})\/([a-z0-9_-]+)\/?$/.exec(path);
    if (intelItem) track('intel_view', { kind: 'item', source: intelItem[3] });
    else if (path === '/intel.html' || path === '/intel/') track('intel_view', { kind: 'hub' });
    // RFQ board: a view event next to rfq_form_started / rfq_submitted.
    if (path === '/rfq.html' || path === '/rfq/') track('rfq_view', { entry_source: entrySource() });
    if (/^\/knowledge(?:\/|$)/.test(path)) track('learn_view', { section: 'knowledge', module: 'article' });
  }

  document.addEventListener('click', function (e) {
    var link = e.target && e.target.closest ? e.target.closest('a[href]') : null;
    if (!link) return;
    // The profile already records official_website_click. A second event on the same click is a double fire.
    if (link.getAttribute('data-track')) return;
    var href = link.getAttribute('href') || '';
    // Email, phone and WhatsApp clicks: the method only, never the address.
    var contact = /^mailto:/i.test(href) ? 'email' : /^tel:/i.test(href) ? 'phone' :
      /^https?:\/\/(?:wa\.me|api\.whatsapp\.com)\//i.test(href) ? 'whatsapp' : '';
    if (contact) { track('contact_click', { method: contact, section: pageSection() }); return; }
    // Direct Stripe Payment Link: the click is the hand-off.
    if (/^https:\/\/buy\.stripe\.com\//i.test(href)) { beginCheckout('payment_link'); return; }
    if (!/^https?:\/\//i.test(href)) return;
    // Own host, tag/checkout/social plumbing and affiliate placements have
    // their own events (checkout_start, social_*, affiliate_click).
    if (/transformerpath\.com|googletagmanager|google-analytics|stripe\.com|linkedin\.com|travelpayouts|emrldtp\.com/i.test(href)) return;
    var where = cleanPath(location.pathname);
    var section = where.match(/^\/(laboratories|accessories|logistics|epc)\/([a-z0-9_-]+)\/?$/);
    if (section) {
      track('company_website_click', { kind: section[1], source: section[2] });
      return;
    }
    // Every other outbound click, by page section only. The destination
    // URL/host is deliberately not sent: section (events, tenders,
    // manufacturers, knowledge…) is the reporting dimension, and a raw
    // href can carry tokens or visitor-specific paths.
    track('outbound_click', { section: pageSection(), kind: 'external' });
  }, true);

  /* ── Search/filter use, calculator first use, signup start, learn depth ──
     Delegated so generated directory/tool/learn pages need no per-page
     script. Each control reports at most once per page view, and no typed
     query, filter value or form field ever leaves the browser — only that
     the control was used, and on which section/tool. All of it goes
     through track(), so the production-host and consent gates apply. */
  (function () {
    var usedControls = typeof WeakSet !== 'undefined' ? new WeakSet() : null;
    function once(el) {
      if (!usedControls || !el) return true;
      if (usedControls.has(el)) return false;
      usedControls.add(el);
      return true;
    }
    function controlKind(el) {
      var id = (el.id || '') + ' ' + (el.getAttribute && el.getAttribute('name') || '');
      if (/search|keyword|query/i.test(id) || el.type === 'search') return 'search';
      if (/filter|region|country|category|scope|product|voltage|status|theme|availability|parts/i.test(id)) return 'filter';
      return '';
    }
    var searchTimers = typeof WeakMap !== 'undefined' ? new WeakMap() : null;
    var calculatorStarted = false;
    function calculatorFirstUse() {
      // Calculator first use: first field interaction on a tool page, once
      // per page view. calculator.html fires its own, so skip it there.
      var tool = pageTool();
      if (!tool || tool === 'design_calculator' || calculatorStarted) return false;
      calculatorStarted = true;
      track('calculator_started', { tool: tool });
      return true;
    }
    document.addEventListener('input', function (e) {
      var el = e.target;
      if (!el || !/^(INPUT|SELECT|TEXTAREA)$/.test(el.tagName || '')) return;
      if (calculatorFirstUse()) return;
      if (controlKind(el) !== 'search') return;
      // Settle first: one event for a typed query, not one per keystroke,
      // and the query text itself is never sent.
      if (searchTimers && typeof setTimeout !== 'undefined') {
        clearTimeout(searchTimers.get(el));
        searchTimers.set(el, setTimeout(function () {
          if (once(el)) track('directory_search', { section: pageSection(), kind: 'search' });
        }, 800));
      } else if (once(el)) {
        track('directory_search', { section: pageSection(), kind: 'search' });
      }
    }, true);
    document.addEventListener('change', function (e) {
      var el = e.target;
      if (!el || !/^(INPUT|SELECT)$/.test(el.tagName || '')) return;
      if (calculatorFirstUse()) return;
      if (controlKind(el) !== 'filter') return;
      if (once(el)) track('filter_use', { section: pageSection(), kind: 'filter', control: (el.tagName || '').toLowerCase() });
    }, true);

    // Signup start: requesting a sign-in link / Google sign-in on the
    // workspace page, or a create-account CTA elsewhere. This is intent,
    // not a created account — confirmation needs the auth callback, which
    // does not report to analytics today.
    document.addEventListener('submit', function (e) {
      if (e.target && e.target.id === 'magicForm') {
        track('signup_started', { method: 'magic_link', section: pageSection() });
      }
    }, true);
    document.addEventListener('click', function (e) {
      var el = e.target && e.target.closest ? e.target.closest('#googleBtn, a[href]') : null;
      if (!el) return;
      if (el.id === 'googleBtn') {
        track('signup_started', { method: 'google', section: pageSection() });
        return;
      }
      if (el.getAttribute('data-track')) return; // data-track handler owns it
      var href = el.getAttribute('href') || '';
      var text = (el.textContent || '').trim();
      if (/workspace(?:\.html)?(?:[?#]|$)/.test(href) && /create|sign up|join/i.test(text)) {
        track('signup_started', { method: 'cta', section: pageSection() });
      }
    }, true);

    // Learn depth: one learn_engaged when a learn/guide/knowledge reader
    // reaches 75% of the page. Consent granted after scrolling still
    // counts, because syncConsent re-checks.
    var learnEngagedSent = false;
    function checkLearnDepth() {
      if (learnEngagedSent) return;
      if (!/^\/(learn|guides|engineer-track|knowledge)(?:\/|$)/.test(cleanPath(location.pathname))) return;
      var doc = document.documentElement || {};
      var height = Math.max(doc.scrollHeight || 0, document.body && document.body.scrollHeight || 0);
      var seen = (window.scrollY || window.pageYOffset || 0) + (window.innerHeight || 0);
      if (height > 0 && seen >= height * 0.75) {
        if (!consentOk() || !PROD_HOST) return; // retry after consent
        learnEngagedSent = true;
        track('learn_engaged', { section: pageSection(), kind: 'scroll_75' });
      }
    }
    if (window.addEventListener) window.addEventListener('scroll', checkLearnDepth, { passive: true });
    window.addEventListener('tp-consent-changed', checkLearnDepth);
  })();

  window.addEventListener('tp-consent-changed', syncConsent);
  // Another TransformerPath host may have changed the choice while away.
  window.addEventListener('pageshow', function () { syncSharedConsent(); syncConsent(); });
  window.addEventListener('storage', function (event) {
    if (!event.key || event.key === 'tp-cookie-consent') syncConsent();
  });
  syncConsent();
})();
