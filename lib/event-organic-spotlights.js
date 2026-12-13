'use strict';

/* Hub spotlight section: Enlit Europe 2027 (unchanged card from
 * lib/event-enlit-registration.js) and the organic STEP 2027 card.
 * Paid featured-event HTML is not used here. */
const enlit = require('./event-enlit-registration');
const step = require('./event-step-spotlight');

const ENLIT_OPEN = '<!-- TP_ENLIT_EUROPE_START -->\n<div class="container" style="max-width:860px">\n';
const ENLIT_CLOSE = '\n</div>\n<!-- TP_ENLIT_EUROPE_END -->';
const STEP_START = '<!-- TP_STEP_SPOTLIGHT_START -->';
const STEP_END = '<!-- TP_STEP_SPOTLIGHT_END -->';
const CONTAINER = '  <div class="container" style="max-width:860px">\n';
const SEARCH = '    <div style="display:flex; gap:12px; justify-content:center; flex-wrap:wrap; margin-bottom:16px">\n      <input id="event-search"';
const SECTION_OPEN = '<section id="organic-event-spotlights" aria-label="Industry event spotlights" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,320px),1fr));gap:16px;align-items:stretch">';

function stripMarked(html, start, end, label) {
  const before = html.indexOf(start);
  const after = html.indexOf(end);
  if (before < 0 && after < 0) return html;
  if (before < 0 || after < before || before !== html.lastIndexOf(start) || after !== html.lastIndexOf(end)) {
    throw new Error('Malformed ' + label + ' spotlight markers');
  }
  return html.slice(0, before) + html.slice(after + end.length).replace(/^\n/, '');
}

function section(card) {
  return SECTION_OPEN + '\n' + card + '\n</section>';
}

function insertBeforeSearch(html, card) {
  const search = html.indexOf(SEARCH);
  const index = search < 0 ? -1 : html.lastIndexOf(CONTAINER, search);
  if (index < 0 || search !== html.lastIndexOf(SEARCH)) throw new Error('Expected exactly one Events search anchor');
  const block = STEP_START + '\n<div class="container" style="max-width:860px">\n' +
    section(card) + '\n</div>\n' + STEP_END + '\n';
  return html.slice(0, index) + block + html.slice(index);
}

function spliceIntoEnlit(html, card) {
  const at = html.indexOf(ENLIT_OPEN);
  if (at < 0 || at !== html.lastIndexOf(ENLIT_OPEN)) throw new Error('Expected exactly one Enlit spotlight container');
  const insertAt = at + ENLIT_OPEN.length;
  const endAt = html.indexOf(ENLIT_CLOSE, insertAt);
  if (endAt < 0) throw new Error('Expected Enlit spotlight container end');
  return html.slice(0, insertAt) + section(card + '\n' + html.slice(insertAt, endAt)) + html.slice(endAt);
}

function applyOrganicSpotlights(html, enlitEvent, stepEvent, today) {
  html = stripMarked(html, STEP_START, STEP_END, 'STEP');
  html = enlit.applyEnlitRegistration(html, enlitEvent, today);
  const card = step.spotlight(stepEvent, today, 'events_hub');
  if (!card) return html;
  if (html.indexOf(ENLIT_OPEN) >= 0) return spliceIntoEnlit(html, card);
  return insertBeforeSearch(html, card);
}

module.exports = { applyOrganicSpotlights, SECTION_OPEN };
