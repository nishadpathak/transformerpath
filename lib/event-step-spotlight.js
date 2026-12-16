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
const STEP_REGISTRATION_URL = 'https://step-latam.com/en/registro/';
const STEP_REGISTRATION_ES = 'https://www.step-latam.com/registro/';
const REGISTER_LABELS = { en: 'Register on STEP’s website', es: 'Inscripción en el sitio de STEP', 'pt-BR': 'Inscrição no site da STEP (em inglês)' };
const REG_NOTES = {
  en: 'Power Transformer Engineering S.A.S. (PTE) handles tickets and payment. TransformerPath does not sell STEP tickets.',
  es: 'Power Transformer Engineering S.A.S. (PTE) gestiona las entradas y el pago. TransformerPath no vende entradas para STEP.',
  'pt-BR': 'A Power Transformer Engineering S.A.S. (PTE) gerencia ingressos e pagamentos. A TransformerPath não vende ingressos para a STEP.'
};

function escAttr(value) {
  return String(value).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
}

function registrationUrl(language) {
  const href = language === 'es' ? STEP_REGISTRATION_ES : STEP_REGISTRATION_URL;
  try {
    const url = new URL(href);
    return url.protocol === 'https:' && !url.username && !url.password ? href : '';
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
  const language = languageFor(placement, lang);
  const href = registrationUrl(language);
  if (!href || !active(event, today)) return '';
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
  <p class="step-note">${REG_NOTES[language]}</p>
  <div class="step-actions">
    <a class="btn btn-amber btn-sm" href="${escAttr(href)}" target="_blank" rel="noopener noreferrer" data-track="event_registration_click" data-track-event_id="${ID}" data-track-registration_type="organiser" data-track-placement="${escAttr(placement)}">${REGISTER_LABELS[language]}</a>
    ${details}
  </div>
  ${travel ? '<details style="margin-top:14px"><summary style="min-height:44px;padding-block:10px;cursor:pointer">Plan travel to Medellín (MDE)</summary><p class="step-note">Flights to Medellín (MDE, José María Córdova). Travel is separate from registration.</p>' + travel + '</details>' : ''}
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
})();</script>`;
}

module.exports = {
  ID, EDITORIAL_FEATURE_SLUG, EDITION, ES_EDITION, STEP_REGISTRATION_URL, LABELS,
  registrationUrl, REGISTER_LABELS, REG_NOTES, active, spotlight
};
