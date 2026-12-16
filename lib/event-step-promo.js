'use strict';

/* Promotional STEP 2027 surfaces. The register URL is the same constant
 * as the events-page card. These blocks are omitted once the platform day
 * is after 5 March 2027, and the browser removes any copy that is still
 * on the page. Not a paid placement. */
const step = require('./event-step-spotlight');
const { platformToday } = require('./event-status');

const END = '2027-03-05';
const PAGE = step.EDITION;
const eventLabel = 'STEP 2027 Medellín: dates and registration';
const COUNTRIES = ['argentina', 'brazil', 'chile', 'colombia', 'mexico', 'peru'];

const LINE = {
  en: 'STEP 2027 is a power-transformer seminar in Medellín, 3–5 March 2027, at Hotel InterContinental Medellín.',
  es: 'STEP 2027 es un seminario de transformadores de potencia en Medellín, 3–5 de marzo de 2027, en el Hotel InterContinental.',
  'pt-BR': 'STEP 2027 é um seminário de transformadores de potência em Medellín, de 3 a 5 de março de 2027, no Hotel InterContinental.'
};
const LINK = { en: eventLabel, es: 'STEP 2027 Medellín: fechas e inscripción', 'pt-BR': 'STEP 2027 Medellín: datas e inscrição (em inglês)' };

function live(today) {
  const day = today || platformToday();
  return day <= END;
}

function hideScript() {
  return '<script>(function(){var nodes=document.querySelectorAll("[data-step-promo]");if(!nodes.length)return;var end=nodes[0].getAttribute("data-end")||"";var g=new Date(Date.now()+4*60*60*1000);function p(n){return (n<10?"0":"")+n;}var day=g.getUTCFullYear()+"-"+p(g.getUTCMonth()+1)+"-"+p(g.getUTCDate());if(/^\\d{4}-\\d{2}-\\d{2}$/.test(end)&&end<day){nodes.forEach(function(n){n.remove();});}})();</script>';
}

function callout(lang, today) {
  if (!live(today)) return '';
  const language = LINE[lang] ? lang : 'en';
  return '<p data-step-promo data-end="' + END + '" style="margin:12px 0;padding:10px 12px;border-inline-start:3px solid var(--accent);background:var(--card);color:var(--text)">' +
    LINE[language] + ' <a href="' + (language === 'es' ? step.ES_EDITION : PAGE) + '">' + LINK[language] + '</a></p>' + hideScript();
}

function countryCallout(slug, today) {
  if (COUNTRIES.indexOf(slug) < 0) return '';
  return callout('en', today);
}

function editionPromo(today) {
  if (!live(today)) return '';
  const href = step.registrationUrl();
  if (!href) return '';
  return '<section id="step-about" class="card event-visit" data-step-promo data-end="' + END + '" aria-labelledby="step-about-title">' +
    '<h2 id="step-about-title">Dates, venue and registration</h2>' +
    '<p><strong>3–5 March 2027 · Medellín, Colombia</strong><br>Hotel InterContinental Medellín – Movich, Calle 16 # 28-51, Variante Las Palmas.</p>' +
    '<p>STEP lists general admission at <strong>USD 600</strong>. Confirm the current price and ticket terms before paying. If you registered for October 2026, STEP says your registration remains valid for the new dates.</p>' +
    '<div class="event-visit-actions"><a class="btn btn-amber btn-sm" href="' + href + '" target="_blank" rel="noopener noreferrer" data-track="event_registration_click" data-track-event_id="' + step.ID + '" data-track-registration_type="organiser" data-track-placement="edition">' + step.REGISTER_LABELS.en + '</a>' +
    '<a href="https://step-latam.com/en/terminos-y-condiciones/">STEP ticket terms</a><a href="#tp-travel">Travel to Medellín</a></div>' +
    '<p>' + step.REG_NOTES.en + '</p></section>' +
    '<section aria-labelledby="step-programme"><h2 id="step-programme">What the power transformers seminar covers</h2>' +
    '<p>Published topics include transformer specifications, design review, factory acceptance testing, commissioning, fault diagnosis and predictive maintenance. Check the <a href="https://www.step-latam.com/en/">official STEP programme information</a> for the latest sessions and timings.</p>' +
    '<p>Bring one decision you need to make: which tests should be witnessed at the factory, what evidence supports a supplier’s proposed design, or who covers field service after delivery.</p></section>' + hideScript();
}

const HOME_START = '<!-- TP_STEP_HOME_START -->';
const HOME_END = '<!-- TP_STEP_HOME_END -->';
const HOME_ANCHOR = '<a class="card reveal" href="/events.html">';

function homeBlock(today) {
  if (!live(today)) return '';
  return HOME_START + '\n<p data-step-promo data-end="' + END + '" style="grid-column:1/-1;margin:0 0 8px;padding:12px 14px;border-inline-start:3px solid var(--accent);background:var(--card);color:var(--text)">Featured event: STEP 2027 — Power Transformers Seminar, 3–5 March 2027, Hotel InterContinental Medellín. <a href="' + PAGE + '">STEP 2027 Medellín: dates and registration</a></p>\n' + hideScript() + '\n' + HOME_END + '\n';
}

function applyHome(html, today) {
  const start = html.indexOf(HOME_START);
  const end = html.indexOf(HOME_END);
  if (start !== -1 || end !== -1) {
    if (start < 0 || end < start) throw new Error('Malformed STEP homepage markers');
    html = html.slice(0, start) + html.slice(end + HOME_END.length).replace(/^\n/, '');
  }
  const block = homeBlock(today);
  if (!block) return html;
  const at = html.indexOf(HOME_ANCHOR);
  if (at < 0 || at !== html.lastIndexOf(HOME_ANCHOR)) throw new Error('Expected one homepage events card');
  return html.slice(0, at) + block + html.slice(at);
}

module.exports = {
  END: END,
  PAGE: PAGE,
  COUNTRIES: COUNTRIES,
  live: live,
  callout: callout,
  countryCallout: countryCallout,
  editionPromo: editionPromo,
  applyHome: applyHome
};
