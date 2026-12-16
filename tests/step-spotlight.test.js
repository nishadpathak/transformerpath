'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const step = require('../lib/event-step-spotlight');
const { applyOrganicSpotlights } = require('../lib/event-organic-spotlights');
const { registration } = require('../lib/event-enlit-registration');
const hub = require('../lib/latam-hub');
const gate = require('../check-paid-badges');

const editions = require('../data/events-canonical.json').canonical_editions;
const edition = editions.find(e => e.id === 'step-power-transformers-2027');
const enlitEdition = editions.find(e => e.id === 'enlit-europe-2027');
const today = '2026-11-26';
const src = fs.readFileSync(path.join(__dirname, '../lib/event-step-spotlight.js'), 'utf8');
const organicSrc = fs.readFileSync(path.join(__dirname, '../lib/event-organic-spotlights.js'), 'utf8');
const card = step.spotlight(edition, today, 'events_hub');
const list = fs.readFileSync('events.html', 'utf8');
const stepBlock = list.slice(list.indexOf('<!-- TP_STEP_SPOTLIGHT_START -->'), list.indexOf('<!-- TP_STEP_SPOTLIGHT_END -->'));
const enlitBlock = list.slice(list.indexOf('<!-- TP_ENLIT_EUROPE_START -->'), list.indexOf('<!-- TP_ENLIT_EUROPE_END -->'));

assert.equal(step.STEP_REGISTRATION_URL, 'https://step-latam.com/en/');
assert.equal(step.STEP_PROMO_CODE, 'TRANSFORMERPATH');
assert.equal((src.match(/TRANSFORMERPATH/g) || []).length, 1, 'promo code lives on one line next to the register URL');
assert.equal((src.match(/https:\/\/step-latam\.com\/en\//g) || []).length, 1, 'registration URL lives on one swappable line');
assert.match(src, /STEP_REGISTRATION_URL = 'https:\/\/step-latam\.com\/en\/'/);
assert.doesNotMatch(src + organicSrc, /require\(['\"][^'\"]*paid-listings/);
assert.doesNotMatch(src + organicSrc, /featuredEventHtml\(/);
assert.equal(card.includes(step.STEP_REGISTRATION_URL), true);
assert.match(card, /id="step-registration"/);
assert.match(card, /Featured event/);
assert.match(card, /class="card tp-editorial-feature"/);
assert.match(card, /data-feature="editorial"/);
assert.match(card, /data-editorial-slug="step-power-transformers-2027"/);
assert.match(card, /class="step-kicker tp-editorial-feature-label"/);
assert.equal(gate.auditHtml('events.html', card, { listings: [] }).length, 0, 'editorial label is not a paid badge');
assert.equal(gate.auditHtml('events.html', '<span class="paid-badge" data-paid-badge="featured-event" data-event-id="step-power-transformers-2027">FEATURED</span>', { listings: [] }).length, 1, 'paid FEATURED for this slug still fails');
assert.match(card, /STEP 2027 — Power Transformers Seminar/);
assert.match(card, /3–5 March 2027/);
assert.match(card, /Hotel InterContinental Medellín, Medellín, Colombia/);
assert.match(card, /Power transformer seminar in Latin America for transformer engineers, suppliers and manufacturers/);
assert.match(card, /lang="es"/);
assert.match(card, /Seminario de transformadores de potencia en Medellín, 3-5 de marzo de 2027/);
assert.match(card, /Use code/);
assert.match(card, /not combinable with other offers/);
assert.match(card, /data-track="step_promo_code_copy"/);
assert.match(card, /data-step-code="TRANSFORMERPATH"/);
assert.match(card, /Register \/ event details/);
assert.match(card, /rel="noopener noreferrer"/);
assert.match(card, /data-track="event_registration_click"/);
assert.match(card, /data-track-event_id="step-power-transformers-2027"/);
assert.match(card, /data-track-registration_type="organiser"/);
assert.match(card, /data-track-placement="events_hub"/);
assert.match(card, /href="\/events\/step-power-transformers-2027\/"/);
assert.match(card, /#step-registration\{[^}]*color:var\(--text\)/);
assert.match(card, /#step-registration h2\{[^}]*color:var\(--ink\)/);
assert.match(card, /#step-registration a:not\(\.btn\)\{color:var\(--accent\)\}/);
assert.match(card, /#step-registration \.btn-outline\{color:var\(--accent\);border-color:var\(--accent\)\}/);
assert.match(card, /#step-registration \.btn-outline:hover,#step-registration \.btn-outline:focus-visible\{color:var\(--navy\);background:var\(--amber\);border-color:var\(--amber\)\}/);
assert.match(card, /data-end="2027-03-05"/);
assert.match(card, /end < day/);
assert.match(card, /EVENTS_DAY_OFFSET_MS = 4 \* 60 \* 60 \* 1000/);
assert.match(card, /Flights to Medellín \(MDE, José María Córdova\)/);
assert.match(card, /data-tp-dest="MDE"/);
assert.match(card, /data-tp-marker="736890"/);
assert.match(card, /t=548938/);
assert.match(card, /value="2027-03-02"/);
assert.match(card, /value="2027-03-06"/);
assert.match(card, /rel="noopener sponsored nofollow"/);
assert.match(card, /Affiliate links\. TransformerPath may earn a commission/);
assert.match(card, /href="\/affiliate-disclosure\.html"/);
assert.match(card, /Airport transfer in Medellín/);
assert.match(card, /eSIM for Colombia \(Yesim\)/);
assert.match(card, /welcomepickups\.com%2Fmedellin/);
assert.doesNotMatch(card, /search\.hotellook|booking\.com|visitorscoverage|hotels\.com|trip\.com/i);
assert.doesNotMatch(card, /data-paid-badge|official partner/i);
assert.doesNotMatch(card, /Portillo|Briotto|Branco/);
const visible = card.replace(/<[^>]+>/g, ' ');
assert.doesNotMatch(visible, /\bsponsored\b|\bpaid\b|\bpartner\b/i);
const register = card.match(/<a class="btn btn-amber[\s\S]*?<\/a>/)[0];
assert.match(register, /Register \/ event details/);
assert.equal(register.includes('sponsored'), false);
assert.match(register, /target="_blank"/);
assert.match(register, /rel="noopener noreferrer"/);
assert.equal(step.spotlight(edition, '2027-03-05', 'events_hub').includes('id="step-registration"'), true);
assert.equal(step.spotlight(edition, '2027-03-06', 'events_hub'), '');
assert.equal(step.spotlight({ ...edition, city: 'TBC' }, today, 'events_hub'), '');
assert.equal(step.spotlight({ ...edition, date_status: 'PROJECTED' }, today, 'events_hub'), '');

assert.equal(applyOrganicSpotlights(list, enlitEdition, edition, today), list);
const title = '<h1 style="font-size:2.2rem">Industry <span>Events</span></h1>';
const heroAt = list.indexOf('<section class="hero"');
const titleAt = list.indexOf(title);
const blockAt = list.indexOf('<section class="block">');
const stepAt = list.indexOf('id="step-registration"');
const enlitAt = list.indexOf('id="enlit-registration"');
const searchAt = list.indexOf('id="event-search"');
assert(heroAt > 0 && titleAt > heroAt && stepAt > titleAt && stepAt < blockAt && blockAt < enlitAt && enlitAt < searchAt);
assert.equal(list.slice(titleAt + title.length, list.indexOf('<!-- TP_STEP_SPOTLIGHT_START -->')).trim(), '');
assert(list.indexOf('id="step-registration"') < list.indexOf('Transformer & power industry'));
assert(stepBlock.includes('id="step-registration"'));
assert(!enlitBlock.includes('id="step-registration"'));
assert(enlitBlock.includes('id="enlit-registration"'));
assert.doesNotMatch(enlitBlock, /partner|featured|sponsored|data-paid-badge/i);
assert(list.includes(registration(enlitEdition, today, 'events_hub')), 'Enlit hub card is preserved byte-for-byte');
assert.equal((list.match(/id="enlit-registration"/g) || []).length, 1);
assert.equal((list.match(/id="step-registration"/g) || []).length, 1);

const dropped = applyOrganicSpotlights(list, enlitEdition, { ...edition, city: 'TBC' }, today);
assert.doesNotMatch(dropped, /id="step-registration"/);
assert.doesNotMatch(dropped, /TP_STEP_SPOTLIGHT_START/);
assert(dropped.includes(registration(enlitEdition, today, 'events_hub')));
const enlitOnly = applyOrganicSpotlights(list, { ...enlitEdition, city: 'TBC' }, edition, today);
assert.doesNotMatch(enlitOnly, /id="enlit-registration"/);
assert.match(enlitOnly, /id="step-registration"/);
assert(enlitOnly.indexOf('id="step-registration"') < enlitOnly.indexOf('id="event-search"'));
assert(enlitOnly.indexOf('<section class="hero"') < enlitOnly.indexOf('id="step-registration"'));

function editorial(html) {
  const at = html.indexOf('id="step-registration"');
  assert(at > 0, 'missing editorial STEP card');
  const open = html.lastIndexOf('<style>', at);
  const close = html.indexOf('</script>', at);
  return html.slice(open < 0 ? html.lastIndexOf('<aside', at) : open, close + '</script>'.length);
}
for (const [name, html, label, placement] of [
  ['english LATAM hub', hub.render('en', '<p>guide</p>'), 'Featured event', 'latam'],
  ['spanish LATAM hub', hub.render('es', '<p>guide</p>'), 'Evento destacado', 'latam_es'],
  ['portuguese LATAM hub', hub.render('pt-BR', '<p>guide</p>'), 'Evento em destaque', 'latam_pt']
]) {
  const block = editorial(html);
  assert(html.indexOf('id="step-registration"') < html.indexOf('id="markets"'), name + ' is above the markets section');
  assert.match(block, new RegExp('>' + label.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '<'));
  assert.match(block, /data-feature="editorial"/);
  assert.match(block, /class="card tp-editorial-feature"/);
  assert.match(block, new RegExp('data-track-placement="' + placement + '"'));
  assert.match(block, /href="https:\/\/step-latam\.com\/en\/"/);
  assert.match(block, /rel="noopener noreferrer"/);
  assert.match(block, /data-track="event_registration_click"/);
  assert.doesNotMatch(block, /utm_|data-paid-badge|>FEATURED</);
  const register = block.match(/<a class="btn btn-amber[\s\S]*?<\/a>/)[0];
  assert.equal(register.includes('sponsored'), false, name);
}
assert.match(editorial(hub.render('es', '<p>guide</p>')), /href="\/events\/step-power-transformers-2027\/es\/"/);
assert.equal(fs.existsSync('es/events.html'), false);
assert.equal(fs.existsSync('events/es/index.html'), false);
for (const [file, label] of [
  ['directory/region/latin-america/index.html', 'Featured event'],
  ['directory/region/latin-america/es/index.html', 'Evento destacado'],
  ['directory/region/latin-america/pt-br/index.html', 'Evento em destaque']
]) {
  const page = fs.readFileSync(file, 'utf8');
  const block = editorial(page);
  assert(page.indexOf('id="step-registration"') < page.indexOf('id="markets"'), file);
  assert.match(block, new RegExp('>' + label.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '<'));
  assert.match(block, /href="https:\/\/step-latam\.com\/en\/"/);
  assert.match(block, /data-feature="editorial"/);
  assert.doesNotMatch(block, /utm_|data-paid-badge|>FEATURED</);
}

console.log('STEP 2027 card is first under the events header, featured on the LATAM hub, unpaid, and Enlit stays intact.');
