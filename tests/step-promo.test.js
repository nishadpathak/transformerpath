'use strict';
const assert = require('node:assert/strict');
const promo = require('../lib/event-step-promo');
const step = require('../lib/event-step-spotlight');

const today = '2026-12-15';
const card = step.spotlight(
  { id: step.ID, date_status: 'CONFIRMED', relevance_tier: 'CORE', city: 'Medellín', venue: 'Hotel InterContinental Medellín', country: 'Colombia', start: '2027-03-03', end: '2027-03-05' },
  today,
  'events_hub'
);
const about = promo.editionPromo(today);
const home = promo.applyHome('<a class="card reveal" href="/events.html">Events</a>', today);
const colombia = promo.countryCallout('colombia', today);
const france = promo.countryCallout('france', today);

assert.equal(promo.PAGE, step.EDITION);
assert.equal((about.match(new RegExp(step.STEP_REGISTRATION_URL.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g')) || []).length, 1);
assert.match(about, /Register \/ event details/);
assert.match(about, /rel="noopener noreferrer"/);
assert.equal(about.includes('sponsored'), false);
assert.match(about, /Use code/);
assert.match(about, /Use el código/);
assert.match(about, /no acumulable con otras promociones/);
assert.match(about, /data-track="step_promo_code_copy"/);
assert.match(about, /lang="es"/);
assert.match(colombia, /Use code/);
assert.match(home, /Use code/);
assert.match(about, /Seminario de transformadores de potencia en Medellín/);
assert.match(about, /factory acceptance/);
assert.match(about, /USD 600/);
assert.doesNotMatch(about, /Portillo|Briotto|Branco|Dubai|UAE|utilities/i);
assert.match(colombia, /href="\/events\/step-power-transformers-2027\/"/);
assert.match(colombia, /data-end="2027-03-05"/);
assert.equal(france, '');
assert.match(promo.callout('es', today), /Página del evento/);
assert.match(promo.callout('pt-BR', today), /Página do evento/);
assert.match(home, /Featured event: STEP 2027/);
assert(home.indexOf('data-step-promo') < home.indexOf('href="/events.html"'));
assert.equal(promo.editionPromo('2027-03-06'), '');
assert.equal(promo.countryCallout('colombia', '2027-03-06'), '');
assert.equal(promo.applyHome(home, '2027-03-06').includes('data-step-promo'), false);
assert.match(card, /href="\/events\/step-power-transformers-2027\/"/);
assert.doesNotMatch(colombia + home + about, />Sponsored<|>sponsored</i);

assert.doesNotMatch(home + about + colombia, /Copy at registration|Copiar al inscribirse|  at registration/);
assert.match(home, /TRANSFORMERPATH<\/code><\/span> at registration for 5% off \(not combinable with other offers\)\.<button/);

console.log('STEP 2027 promo blocks share the registration URL and expire after 5 March 2027.');
