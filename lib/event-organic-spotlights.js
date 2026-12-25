'use strict';

/* Hub cards: Enlit Europe 2027 stays in its own block above the search.
 * The STEP 2027 card is the first block under the events page header,
 * above Enlit and the general listing. Paid featured-event HTML is not
 * used here. */
const enlit = require('./event-enlit-registration');
const step = require('./event-step-spotlight');

const STEP_START = '<!-- TP_STEP_SPOTLIGHT_START -->';
const STEP_END = '<!-- TP_STEP_SPOTLIGHT_END -->';
const AFTER_TITLE = '<h1 style="font-size:2.2rem">Industry <span>Events</span></h1>\n';

function stripMarked(html, start, end, label) {
  const before = html.indexOf(start);
  const after = html.indexOf(end);
  if (before < 0 && after < 0) return html;
  if (before < 0 || after < before || before !== html.lastIndexOf(start) || after !== html.lastIndexOf(end)) {
    throw new Error('Malformed ' + label + ' spotlight markers');
  }
  return html.slice(0, before) + html.slice(after + end.length).replace(/^\n/, '');
}

function insertUnderHeader(html, card) {
  const at = html.indexOf(AFTER_TITLE);
  if (at < 0 || at !== html.lastIndexOf(AFTER_TITLE)) {
    throw new Error('Expected exactly one events page header');
  }
  const block = STEP_START + '\n<div data-step-spotlight style="max-width:860px;margin:8px auto 28px;text-align:left">\n' +
    card + '\n</div>\n' + STEP_END + '\n';
  let insertAt = at + AFTER_TITLE.length;
  /* The AEO citable-core answer block owns the slot directly below the H1
   * (tests/aeo-citable-ugc.test.js); when it is present, the STEP card
   * follows it instead of displacing it. */
  const rest = html.slice(insertAt);
  const citable = rest.match(/^\s*<!-- citable-core:start -->[\s\S]*?<!-- citable-core:end -->\n?/);
  if (citable) insertAt += citable[0].length;
  return html.slice(0, insertAt) + block + html.slice(insertAt);
}

function applyOrganicSpotlights(html, enlitEvent, stepEvent, today) {
  html = stripMarked(html, STEP_START, STEP_END, 'STEP');
  html = enlit.applyEnlitRegistration(html, enlitEvent, today);
  const card = step.spotlight(stepEvent, today, 'events_hub');
  if (!card) return html;
  return insertUnderHeader(html, card);
}

module.exports = { applyOrganicSpotlights };
