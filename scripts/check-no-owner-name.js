#!/usr/bin/env node
/* Fail if the owner name is in tracked text, in a tracked or dist
 * filename, or in binary metadata (e.g. PDF Creator/Author strings),
 * or if public HTML still offers a personal service. There are no
 * exceptions: owner-repo URLs must not appear on public surfaces either.
 *
 * Run: node scripts/check-no-owner-name.js
 */
'use strict';
const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const nameRe = new RegExp('\\b' + 'nis' + 'had' + '\\b|' + 'pat' + 'hak' + '|\\b' + 'nm' + 'p' + '\\b', 'i');
const phraseRe = new RegExp(
  ['web' + 'inar', 'consult' + 'ing', 'master' + 'class', 'onboarding ' + 'session', 'capstone ' + 'review'].join('|'),
  'i'
);
const skipPhrase = new Set(['tests', 'docs', 'node_modules', '.git', 'transformerpath', 'archive', '_private', 'functions']);

function maskAbsoluteUrls(text) {
  return text.replace(/https?:\/\/[^\s"'<>]+/gi, function (url) {
    return url.replace(/./g, ' ');
  });
}

function relOf(file) {
  return path.relative(root, file).split(path.sep).join('/');
}

function publicRel(rel) {
  const parts = rel.split('/');
  if (parts[0] === 'dist') parts.shift();
  return parts.join('/');
}

function isPublicHtml(rel) {
  if (!/\.html?$/i.test(rel)) return false;
  const parts = publicRel(rel).split('/');
  return !parts.some(function (part) { return skipPhrase.has(part); });
}

/* A third-party event can be a webinar. That is not TransformerPath
 * offering a personal webinar. The ban still applies on every other page. */
function isEventRecord(rel) {
  const cleaned = publicRel(rel);
  return cleaned === 'events.html' || cleaned.indexOf('events/') === 0;
}

/* Intel is reporting third-party news the same way event records list
 * third-party events: an ENTSO-E consultation webinar mentioned in an
 * evidence note is not TransformerPath offering a personal webinar.
 * Only the webinar word is exempted, only on intel pages; every other
 * banned phrase still applies there. */
function isIntelRecord(rel) {
  const cleaned = publicRel(rel);
  return cleaned === 'intel.html' || cleaned.indexOf('intel/') === 0;
}

function lineOf(text, index) {
  return text.slice(0, index).split('\n').length;
}

const problems = [];

function report(rel, text, index, why) {
  const line = lineOf(text, index);
  const snippet = text.split('\n')[line - 1].trim().slice(0, 160);
  problems.push(rel + ':' + line + ' ' + why + (snippet ? ' — ' + snippet : ''));
}

/* Official exhibitor-list names and product lines are quotations of that
 * list. They are not TransformerPath offering a personal service. */
/* An official event title can contain "webinar". That is the organiser's
 * name for the event, not TransformerPath offering one. Only titles that
 * themselves contain a banned phrase are removed, and only as a whole title. */
// Cache the immutable, ordered quotation tokens once per scan. The previous
// implementation reparsed both large registers and split for every HTML file.
// Keep the same exact, case-sensitive replacements in the same order.
let eventQuotationTokens;
let exhibitorQuotationTokens;
function replaceQuotationTokens(text, tokens) {
  tokens.forEach(function (token) {
    if (text.indexOf(token) !== -1) text = text.split(token).join(' ');
  });
  return text;
}
function stripEventTitles(text) {
  if (!eventQuotationTokens) {
    eventQuotationTokens = [];
    let events;
    try { events = JSON.parse(fs.readFileSync(path.join(root, 'data/events.json'), 'utf8')); }
    catch (e) { events = []; }
    const list = Array.isArray(events) ? events : [];
    list.forEach(function (ev) {
      const name = ev && (ev.n || ev.name);
      if (!name) return;
      const raw = String(name);
      if (raw.length < 12 || !phraseRe.test(raw)) return;
      phraseRe.lastIndex = 0;
      eventQuotationTokens.push(raw);
      const enc = raw.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
      if (enc !== raw) eventQuotationTokens.push(enc);
      [ev.id, ev.series_slug].forEach(function (slug) {
        const id = String(slug || '');
        if (id.length >= 8 && phraseRe.test(id)) eventQuotationTokens.push(id);
        phraseRe.lastIndex = 0;
      });
    });
  }
  phraseRe.lastIndex = 0;
  return replaceQuotationTokens(text, eventQuotationTokens);
}
function stripExhibitorQuotations(text) {
  if (!exhibitorQuotationTokens) {
    exhibitorQuotationTokens = [];
    let doc;
    try { doc = JSON.parse(fs.readFileSync(path.join(root, 'data/ep-shanghai-2026-exhibitors.json'), 'utf8')); }
    catch (e) { doc = {}; }
    (doc.listings || []).forEach(function (row) {
      [row && row.exhibitor_name, row && row.profile_name, row && row.products, row && row.slug].forEach(function (part) {
        if (!part) return;
        exhibitorQuotationTokens.push(String(part));
        const enc = encodeURIComponent(part);
        if (enc !== part) exhibitorQuotationTokens.push(enc);
      });
    });
  }
  return replaceQuotationTokens(text, exhibitorQuotationTokens);
}

/* Named third-party organisations whose legal name contains a banned word.
 * Quoting the company's name is reporting, not TransformerPath offering that
 * service. Only the exact name and its URL slug are removed. */
const THIRD_PARTY_NAMES = ['PFC Consulting', 'PFC%20Consulting', 'pfc-consulting',
  'Angenendt Consulting', 'Angenendt%20Consulting', 'angenendt-consulting',
  'CONSULTINGCO', 'consultingco',
  'PSC Consulting', 'PSC%20Consulting', 'psc-consulting',
  'ERM Consulting', 'ERM%20Consulting', 'erm-consulting-high-voltage-asset-specialists'];
function stripThirdPartyNames(text) {
  THIRD_PARTY_NAMES.forEach(function (name) { text = text.split(name).join(' '); });
  return text;
}

function scanText(rel, text) {
  const scrubbed = text;
  const nameHit = nameRe.exec(scrubbed);
  nameRe.lastIndex = 0;
  if (nameHit) report(rel, scrubbed, nameHit.index, 'owner name');
  if (isPublicHtml(rel)) {
    /* Titles first: a later quotation strip removes bare punctuation, which
     * would split an official name and leave the banned word behind. */
    let visible = stripThirdPartyNames(stripExhibitorQuotations(maskAbsoluteUrls(stripEventTitles(text))));
    if (isEventRecord(rel) || isIntelRecord(rel)) visible = visible.replace(/webinars?/gi, ' ');
    const phraseHit = phraseRe.exec(visible);
    phraseRe.lastIndex = 0;
    if (phraseHit) report(rel, visible, phraseHit.index, 'public HTML phrase "' + phraseHit[0] + '"');
  }
}

function scanFile(file) {
  const rel = relOf(file);
  /* Base64-encoded brand binaries: random substrings are not text; the
   * decoded binary is scanned in dist like any other image. */
  if (/\.b64$/i.test(rel)) return;
  /* Filenames are public URLs once published; the name must not be in one. */
  if (nameRe.test(rel)) { nameRe.lastIndex = 0; problems.push(rel + ' owner name in filename'); }
  nameRe.lastIndex = 0;
  let buf;
  try { buf = fs.readFileSync(file); }
  catch (e) { return; }
  if (buf.includes(0)) {
    /* Binary (PDF/image): still fail on the name in embedded metadata text. */
    const latin = buf.toString('latin1');
    /* Full name parts only: initials occur by chance in compressed data. */
    const hit = new RegExp('nis' + 'had|' + 'pat' + 'hak', 'i').exec(latin);
    if (hit) problems.push(rel + ' owner name in binary metadata');
    return;
  }
  scanText(rel, buf.toString('utf8'));
}

function trackedFiles() {
  const out = execFileSync('git', ['ls-files', '-z'], { cwd: root });
  return out.toString('utf8').split('\0').filter(Boolean);
}

function walk(dir, out) {
  if (!fs.existsSync(dir)) return out;
  fs.readdirSync(dir, { withFileTypes: true }).forEach(function (ent) {
    if (ent.name === '.git' || ent.name === 'node_modules') return;
    const p = path.join(dir, ent.name);
    if (ent.isDirectory()) walk(p, out);
    else out.push(p);
  });
  return out;
}

trackedFiles().forEach(function (rel) { scanFile(path.join(root, rel)); });
walk(path.join(root, 'dist'), []).forEach(scanFile);

if (problems.length) {
  console.error(problems.slice(0, 40).join('\n'));
  if (problems.length > 40) console.error('… and ' + (problems.length - 40) + ' more');
  console.error('\n' + problems.length + ' owner-name / public-HTML check failure(s)');
  process.exit(1);
}
console.log('owner-name check OK');
