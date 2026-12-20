'use strict';

/* Editorial events card for STEP 2027. Not a paid placement: do not route
 * this through paidListings.featuredEventHtml, and do not add a paid-badge,
 * partner, or sponsored label. The visible "Featured" mark is editorial
 * (data-feature="editorial") on this slug only. The register URL is one
 * constant so it can later become a tracked referral link. Travel buttons
 * reuse lib/travelpayouts.js (marker 736890, project 548938). Hotel and
 * insurance programmes are not wired, so those buttons are not emitted. */
const tp = require('./travelpayouts');

const ID = 'step-power-transformers-2027';
const EDITORIAL_FEATURE_SLUG = ID;
const EDITION = '/events/' + ID + '/';
const ES_EDITION = EDITION + 'es/';
const LABELS = {
  en: 'Featured event',
  es: 'Evento destacado',
  'pt-BR': 'Evento em destaque'
};
const DETAIL_LABELS = {
  en: 'TransformerPath event page',
  es: 'Página del evento',
  'pt-BR': 'Página do evento'
};
/* Outbound registration URL. Replace this one line with a tracked
 * referral link after promo materials are approved. */
const STEP_REGISTRATION_URL = 'https://step-latam.com/en/';
/* STEP gave TransformerPath this registration code. 5% off, and it
 * cannot be combined with other promotions or corporate discounts. */
const STEP_PROMO_CODE = 'TRANSFORMERPATH';
/* Off until the organiser confirms the code works at its own checkout.
 * A 19 Dec 2026 review reported the code failing there, and the
 * organiser's registration page does not list it. While this is false,
 * no page shows the code or a discount figure. Turn it back on only
 * with the organiser's written confirmation. */
const STEP_PROMO_CODE_VERIFIED = false;

function escAttr(value) {
  return String(value).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
}

function escText(value) {
  return String(value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function promoCopy(lang) {
  const code = STEP_PROMO_CODE;
  if (lang === 'es') {
    return {
      before: 'Use el código ',
      after: ' al inscribirse y obtenga un 5 % de descuento (no acumulable con otras promociones).',
      copy: 'Copiar',
      copied: 'Copiado',
      label: 'Copiar el código ' + code
    };
  }
  return {
    before: 'Use code ',
    after: ' at registration for 5% off (not combinable with other offers).',
    copy: 'Copy',
    copied: 'Copied',
    label: 'Copy code ' + code
  };
}

/* The copy listener is installed once per page. Listing cards are injected
 * later, so the listener stays on document rather than on the button. */
function codeScript() {
  return '<script>(function(){if(window.__stepCodeCopy)return;window.__stepCodeCopy=1;document.addEventListener("click",function(e){var btn=e.target&&e.target.closest?e.target.closest(".step-code-copy"):null;if(!btn)return;var code=btn.getAttribute("data-step-code")||"";if(!code||!navigator.clipboard||!navigator.clipboard.writeText)return;navigator.clipboard.writeText(code).then(function(){var t=btn.textContent;btn.textContent=btn.getAttribute("data-copied")||"Copied";setTimeout(function(){btn.textContent=t;},1200);}).catch(function(){});});})();</script>';
}

function codeOffer(lang, opts) {
  if (!STEP_PROMO_CODE_VERIFIED) return '';
  const copy = promoCopy(lang === 'es' ? 'es' : 'en');
  const code = escAttr(STEP_PROMO_CODE);
  const html = '<p class="step-code" lang="' + (lang === 'es' ? 'es' : 'en') + '" style="display:flex;flex-wrap:wrap;gap:6px 8px;align-items:center;margin:0 0 8px">' +
    escText(copy.before) +
    '<span class="step-code-chip" style="display:inline-flex;align-items:center;gap:6px;padding:2px 10px;border:1px solid var(--accent);border-radius:999px;background:rgba(245,166,35,.12)">' +
    '<code style="font-weight:800;letter-spacing:.04em">' + code + '</code></span>' +
    escText(copy.after) +
    /* Copy button after the sentence: text extraction otherwise reads
       "Copy at registration" as stray UI copy inside the offer. */
    '<button type="button" class="step-code-copy" data-step-code="' + code + '" data-copied="' + escAttr(copy.copied) + '" data-track="step_promo_code_copy" data-track-event_id="' + ID + '" data-track-code="' + code + '" aria-label="' + escAttr(copy.label) + '" style="min-height:44px;padding:4px 12px;border:0;border-radius:999px;background:var(--accent);color:var(--navy);font:inherit;font-weight:700;cursor:pointer">' +
    escText(copy.copy) + '</button></p>';
  return html + (opts && opts.script ? codeScript() : '');
}

function registrationUrl() {
  try {
    const url = new URL(STEP_REGISTRATION_URL);
    return url.protocol === 'https:' && !url.username && !url.password ? STEP_REGISTRATION_URL : '';
  } catch (e) {
    return '';
  }
}

function active(event, today) {
  return !!(event && event.id === ID && event.date_status === 'CONFIRMED' &&
    event.relevance_tier === 'CORE' && event.city === 'Medellín' &&
    event.venue === 'Hotel InterContinental Medellín' && event.country === 'Colombia' &&
    event.start === '2027-03-03' && event.end === '2027-03-05' && today <= event.end);
}

function travelHtml(event, today) {
  return tp.spotlightLinks({
    slug: event.id,
    city: event.city,
    country: event.country,
    checkIn: event.start,
    checkOut: event.end,
    today: today,
    confirmed: true,
    pageHref: EDITION,
    disclosureHref: '/affiliate-disclosure.html',
  });
}

function languageFor(placement, lang) {
  if (LABELS[lang]) return lang;
  if (placement === 'latam_es') return 'es';
  if (placement === 'latam_pt') return 'pt-BR';
  return 'en';
}

function spotlight(event, today, placement, lang) {
  const href = registrationUrl();
  if (!href || !active(event, today)) return '';
  const language = languageFor(placement, lang);
  const hub = placement === 'events_hub';
  const latam = String(placement || '').indexOf('latam') === 0;
  const travel = hub ? travelHtml(event, today) : '';
  const detailsHref = language === 'es' ? ES_EDITION : EDITION;
  const details = (hub || latam)
    ? '<a href="' + detailsHref + '">' + DETAIL_LABELS[language] + '</a>'
    : '';
  return `<style>
  #step-registration{margin:0;padding:18px 18px 16px;border-inline-start:3px solid var(--accent);text-align:left;color:var(--text)}
  #step-registration .step-kicker{margin:0 0 4px;color:var(--muted);font-size:.85rem;font-weight:700;letter-spacing:.04em;text-transform:uppercase}
  #step-registration h2{margin:0 0 8px;font-size:1.35rem;font-weight:700;line-height:1.25;color:var(--ink)}
  #step-registration p{margin:0 0 8px;max-width:none;color:var(--text);font-size:.95rem}
  #step-registration .step-when{font-weight:700}
  #step-registration .step-kicker,#step-registration .step-es,#step-registration .step-note{color:var(--muted)}
  #step-registration .step-note{font-size:.88rem}
  #step-registration a:not(.btn){color:var(--accent)}
  #step-registration .btn-outline{color:var(--accent);border-color:var(--accent)}
  #step-registration .btn-outline:hover,#step-registration .btn-outline:focus-visible{color:var(--navy);background:var(--amber);border-color:var(--amber)}
  #step-registration .step-actions{display:flex;flex-wrap:wrap;gap:8px 14px;align-items:center;margin-top:4px}
  #step-registration .step-actions a{display:inline-flex;align-items:center;justify-content:center;min-height:44px;text-align:center}
  @media(max-width:640px){
    #step-registration .step-actions,#step-registration .step-actions a{width:100%}
    #step-registration .tp-aff-flight{flex-direction:column;align-items:stretch}
    #step-registration .tp-aff-flight .btn,#step-registration .tp-aff-extras .btn{width:100%}
  }
</style>
<aside class="card tp-editorial-feature" id="step-registration" data-feature="editorial" data-editorial-slug="${ID}" data-end="2027-03-05" aria-labelledby="step-registration-title">
  <p class="step-kicker tp-editorial-feature-label" data-feature="editorial">${LABELS[language]}</p>
  <h2 id="step-registration-title">STEP 2027 — Power Transformers Seminar</h2>
  <p class="step-when">3–5 March 2027 · Hotel InterContinental Medellín, Medellín, Colombia</p>
  <p>Power transformer seminar in Latin America for transformer engineers, suppliers and manufacturers.</p>
  <p class="step-es" lang="es">Seminario de transformadores de potencia en Medellín, 3-5 de marzo de 2027</p>
  ${codeOffer(language)}
  <p class="step-note">This button opens the organiser site. TransformerPath does not sell tickets for this event.</p>
  <div class="step-actions">
    <a class="btn btn-amber btn-sm" href="${escAttr(href)}" target="_blank" rel="noopener noreferrer" data-track="event_registration_click" data-track-event_id="${ID}" data-track-registration_type="organiser" data-track-placement="${escAttr(placement)}">Register / event details</a>
    ${details}
  </div>
  ${travel ? '<p class="step-note" style="margin-top:14px">Flights to Medellín (MDE, José María Córdova).</p>' + travel : ''}
</aside>
<script>(function () {
  var card = document.getElementById('step-registration');
  if (!card) return;
  var end = card.getAttribute('data-end') || '';
  var EVENTS_DAY_OFFSET_MS = 4 * 60 * 60 * 1000; // UTC+4, no DST — same platform day as the events list
  var g = new Date(Date.now() + EVENTS_DAY_OFFSET_MS);
  function p(n) { return (n < 10 ? '0' : '') + n; }
  var day = g.getUTCFullYear() + '-' + p(g.getUTCMonth() + 1) + '-' + p(g.getUTCDate());
  if (/^\\d{4}-\\d{2}-\\d{2}$/.test(end) && end < day) {
    var wrap = card.parentNode;
    if (wrap && wrap.hasAttribute('data-step-spotlight')) wrap.remove();
    else card.remove();
  }
})();</script>` + codeScript();
}

module.exports = {
  ID, EDITORIAL_FEATURE_SLUG, EDITION, ES_EDITION, STEP_REGISTRATION_URL, STEP_PROMO_CODE, STEP_PROMO_CODE_VERIFIED, LABELS,
  registrationUrl, active, spotlight, codeOffer
};
