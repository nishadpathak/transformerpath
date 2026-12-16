'use strict';

/* Promotional STEP 2027 surfaces. The register URL is the same constant
 * as the events-page card. These blocks are omitted once the platform day
 * is after 5 March 2027, and the browser removes any copy that is still
 * on the page. Not a paid placement. */
const step = require('./event-step-spotlight');
const { platformToday } = require('./event-status');

const END = '2027-03-05';
const PAGE = step.EDITION;
const COUNTRIES = ['argentina', 'brazil', 'chile', 'colombia', 'mexico', 'peru'];

const LINE = {
  en: 'STEP 2027 is a power-transformer seminar in Medellín, 3–5 March 2027, at Hotel InterContinental Medellín.',
  es: 'STEP 2027 es un seminario de transformadores de potencia en Medellín, 3–5 de marzo de 2027, en el Hotel InterContinental.',
  'pt-BR': 'STEP 2027 é um seminário de transformadores de potência em Medellín, de 3 a 5 de março de 2027, no Hotel InterContinental.'
};
const LINK = { en: 'Event page', es: 'Página del evento', 'pt-BR': 'Página do evento' };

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
  return '<div data-step-promo data-end="' + END + '" style="margin:12px 0;padding:10px 12px;border-inline-start:3px solid var(--accent);background:var(--card);color:var(--text)">' +
    '<p style="margin:0 0 8px">' + LINE[language] + ' <a href="' + PAGE + '">' + LINK[language] + '</a></p>' +
    step.codeOffer(language === 'es' ? 'es' : 'en', { script: true }) + '</div>' + hideScript();
}

function countryCallout(slug, today) {
  if (COUNTRIES.indexOf(slug) < 0) return '';
  return callout('en', today);
}

/* The Spanish guide stays after the seminar. Only the discount chip is
 * dated, so the registration instructions remain and the code does not. */
function datedCode(lang, today) {
  if (!live(today)) return '';
  return '<div data-step-promo data-end="' + END + '">' +
    step.codeOffer(lang === 'es' ? 'es' : 'en', { script: true }) + '</div>' + hideScript();
}

function listingNote(today) {
  if (!live(today)) return '';
  return '<div data-step-promo data-end="' + END + '">' + step.codeOffer('en') + '</div>';
}

function editionPromo(today) {
  if (!live(today)) return '';
  const href = step.registrationUrl();
  if (!href) return '';
  return '<section id="step-about" data-step-promo data-end="' + END + '">' +
    '<h2>What the seminar covers</h2>' +
    '<p>STEP describes this as a power-transformers seminar in Latin America, on 3–5 March 2027 at Hotel InterContinental Medellín. The organiser lists technical talks on specifications, materials and technologies, supplier selection, design review, fault diagnosis and predictive maintenance, plus panel discussions and a supplier trade fair. Other listed sessions cover equipment acquisition (specifications, design review, factory acceptance and commissioning), service life, operating-condition assessment, protection equipment, and failure assessment.</p>' +
    '<p>The organiser says registration remains open and that existing registrations stay valid. The fee stated on the organiser site is USD 600. The published hours are 8:00–18:30. TransformerPath does not sell tickets for this event.</p>' +
    step.codeOffer('en') +
    '<p lang="es">Seminario de transformadores de potencia en Medellín, 3–5 de marzo de 2027, en el Hotel InterContinental. La inscripción se hace en el sitio del organizador.</p>' +
    step.codeOffer('es', { script: true }) +
    '<p><a class="btn btn-amber btn-sm" href="' + href + '" target="_blank" rel="noopener noreferrer">Register / event details</a></p>' +
    '</section>' + hideScript();
}

const HOME_START = '<!-- TP_STEP_HOME_START -->';
const HOME_END = '<!-- TP_STEP_HOME_END -->';
const HOME_ANCHOR = '<a class="card reveal" href="/events.html">';

function homeBlock(today) {
  if (!live(today)) return '';
  return HOME_START + '\n<div data-step-promo data-end="' + END + '" style="grid-column:1/-1;margin:0 0 8px;padding:12px 14px;border-inline-start:3px solid var(--accent);background:var(--card);color:var(--text)"><p style="margin:0 0 8px">Featured event: STEP 2027 — Power Transformers Seminar, 3–5 March 2027, Hotel InterContinental Medellín. <a href="' + PAGE + '">Event page</a></p>' +
    step.codeOffer('en', { script: true }) + '</div>\n' + hideScript() + '\n' + HOME_END + '\n';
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
  applyHome: applyHome,
  datedCode: datedCode,
  listingNote: listingNote
};
