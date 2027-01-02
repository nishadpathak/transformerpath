#!/usr/bin/env node
/* build-events.js — series hubs and edition pages from the canonical feed.
 * No hardcoded edition years. The hub names the next CONFIRMED edition.
 * If none is confirmed, it names the next upcoming edition that already
 * has a concrete date in data/events-canonical.json. Otherwise it says
 * the next edition is not yet announced.
 */
'use strict';
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
/* A filtered rebuild can skip this. Regenerating the canonical file also
 * rewrites lifecycle status for every other edition. */
if (process.env.TP_SKIP_CANON !== '1') {
  execFileSync(process.execPath, [path.join(__dirname, 'build-event-canonicalization.js')], { stdio: 'inherit' });
}
const { dubaiToday, fmtDay, dateLine, nullText, allowsCalendar, badgeText } = require('./lib/event-display');
const { seriesFeature } = require('./lib/event-hub-copy');
const { eventBadge } = require('./lib/provenance-badge');
const { eventIcs, calendarIcs } = require('./lib/event-ics');
const tpAff = require('./lib/travelpayouts');
const paidListings = require('./lib/paid-listings');
const schema = require('./lib/seo-schema');
const eventSeo = require('./lib/event-seo');
const eventAeo = require('./lib/event-aeo');
const eventJsonld = require('./lib/event-jsonld');
const eventChips = require('./lib/event-chips');
const eventDerived = require('./lib/event-derived');
const eventAlerts = require('./lib/event-alerts');
const stepLocale = require('./lib/step-locale');
const { applyEventVisitorSpotlight } = require('./lib/event-visitor-spotlight');
const enlit = require('./lib/event-enlit-registration');
const organic = require('./lib/event-organic-spotlights');
const epFloor = require('./lib/ep-shanghai-floor');
const { speakerSlug } = require('./lib/speaker-slug');
const PAID_LISTINGS = paidListings.load();

const abs = (html) => html.replace(/(href|src)="(?!https?:|mailto:|tel:|#|\/|data:)([^"]+)"/g, '$1="/$2"');
const HEAD = abs(fs.readFileSync('_partials/header.html', 'utf8').trim());
const FOOT = abs(fs.readFileSync('_partials/footer.html', 'utf8').trim());
const CFG = JSON.parse(fs.readFileSync('data/config.json', 'utf8'));
const CSSV = (CFG.assets && CFG.assets.css) || 12;
function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }

const TODAY = dubaiToday();
const CANON = JSON.parse(fs.readFileSync('data/events-canonical.json', 'utf8'));
const byId = {};
(CANON.canonical_editions || []).forEach((e) => { byId[e.id] = e; });
const SERIES_FILTER = String(process.env.TP_EVENT_SERIES || '').split(',').map((s) => s.trim()).filter(Boolean);
const EVENT_DIRECTORY = (function () {
  try { return JSON.parse(fs.readFileSync('data/event-directory.json', 'utf8')).sections || {}; }
  catch (e) { return {}; }
})();
const ALL = (CANON.canonical_editions || []).map((e) => {
  e.n = e.name || '';
  e.s = e.start || '';
  e.e = e.end || '';
  return e;
});

function isPast(ev) { return !!(ev.end && ev.end < TODAY); }
function travelBlock(ev) {
  const online = ev.type === 'webinar' || /online/i.test(ev.city || '') || /online/i.test(ev.venue || '');
  return tpAff.eventWidgets({
    slug: ev.id,
    name: ev.name || ev.n,
    city: ev.city,
    country: ev.country,
    checkIn: ev.start,
    checkOut: ev.end,
    today: TODAY,
    confirmed: allowsCalendar(ev),
    online: online,
    past: isPast(ev),
    prefix: '../../',
    disclosureHref: '../../affiliate-disclosure.html',
  });
}

/* The series hub's travel box for its next confirmed edition. Same
 * eligibility as travelBlock (confirmed, in person, not past, known airport);
 * links to that edition page's full planner. */
function hubTravelBlock(ev) {
  const online = ev.type === 'webinar' || /online/i.test(ev.city || '') || /online/i.test(ev.venue || '');
  return tpAff.hubTravel({
    slug: ev.id,
    name: ev.name || ev.n,
    city: ev.city,
    country: ev.country,
    checkIn: ev.start,
    checkOut: ev.end,
    today: TODAY,
    confirmed: allowsCalendar(ev),
    online: online,
    past: isPast(ev),
    pageHref: '../' + ev.id + '/',
    prefix: '../../',
    disclosureHref: '../../affiliate-disclosure.html',
  });
}

/* Visitor guide is data, not a hardcoded page list. Absent field → no block. */
function visitorGuideBlock(ev) {
  const url = ev && typeof ev.languagepath_visit_url === 'string' ? ev.languagepath_visit_url : '';
  if (!/^https:\/\/languagepath\.org\/events\/visiting\/[a-z0-9-]+\/$/.test(url)) return '';
  return '<aside class="lp-visit" style="margin:16px 0;padding:12px 14px;border:1px solid var(--border);border-radius:10px;background:var(--card)">' +
    '<a href="' + esc(url) + '" rel="noopener" target="_blank">Travelling there? Phrases, etiquette and local tips for visitors</a>' +
    '</aside>';
}

const groups = {};
ALL.forEach((ev) => {
  const k = ev.series_slug || ev.id;
  (groups[k] = groups[k] || []).push(ev);
});

const written = new Set();
function writePage(rel, html) {
  const dir = path.dirname(rel);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(rel, html);
  written.add(dir);
}

function publishedHref(href) {
  const raw = String(href || '');
  if (raw.charAt(0) !== '/') return '';
  const rel = raw.split('?')[0].split('#')[0].replace(/^\/+/, '').replace(/\/+$/, '');
  if (!rel || rel.indexOf('..') !== -1) return '';
  if (fs.existsSync(rel + '/index.html') || fs.existsSync(rel + '.html') || fs.existsSync(rel)) return raw;
  return '';
}
/* Country market hub for an edition, only when that hub page exists. */
function marketFor(ev) {
  const slugs = Array.isArray(ev && ev.markets) ? ev.markets : [];
  for (let i = 0; i < slugs.length; i++) {
    const slug = String(slugs[i] || '');
    if (/^[a-z0-9-]+$/.test(slug) && fs.existsSync('markets/' + slug + '/index.html')) {
      const label = slug === 'usa' ? 'USA' : slug === 'uae' ? 'UAE'
        : slug.split('-').map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
      return { marketHref: '/markets/' + slug + '/', marketName: label };
    }
  }
  return {};
}
function directorySection(ev) {
  const block = EVENT_DIRECTORY[ev.id];
  if (!block || !block.entries || !block.entries.length) return '';
  const items = block.entries.map((row) => {
    const label = esc(row.name);
    // A directory row can name a lab that has no profile page. Linking it
    // would 404. The name still appears in the list.
    const href = publishedHref(row.href);
    const link = href ? '<a href="' + esc(href) + '">' + label + '</a>' : label;
    const booth = row.booth ? ' <span style="color:var(--muted)">Booth ' + esc(row.booth) + '</span>' : '';
    return '<li>' + link + booth + '</li>';
  }).join('');
  const source = httpHref(block.source_url);
  let heading = block.section;
  if (ev.id === 'ep-shanghai-2026' && isPast(ev) && heading === 'Exhibiting at EP Shanghai 2026') heading = 'Exhibited at EP Shanghai 2026';
  return '<div class="ev-exhibitors"><h2' + (ev.id === 'ep-shanghai-2026' ? ' id="ep-shanghai-exhibitors"' : '') + '>' + esc(heading) + '</h2><ul>' + items + '</ul>' +
    (source ? '<p><a href="' + esc(source) + '" rel="noopener">Source: event organiser</a></p>' : '') + '</div>';
}
function exhibitorHtml(ev) {
  if (!ev.key_exhibitors || !ev.key_exhibitors.length) {
    /* The directory section above may already list this edition's
     * exhibitors with booths; point at it instead of claiming the list is
     * unpublished. */
    const listed = eventDerived.directoryEntriesFor(EVENT_DIRECTORY, ev.id);
    if (listed.length) return '<p>' + listed.length + ' exhibiting companies are listed in the exhibitor section above.</p>';
    return '<p>' + esc(nullText()) + '</p>';
  }
  return '<ul>' + ev.key_exhibitors.map((x) => {
    const label = esc(x.name);
    const link = x.entity_slug ? '<a href="../../manufacturers/' + esc(x.entity_slug) + '/">' + label + '</a>' : label;
    return '<li>' + link + (x.source_url ? ' <a href="' + esc(x.source_url) + '" rel="noopener">source</a>' : '') + '</li>';
  }).join('') + '</ul>';
}
function programmeHtml(ev) {
  if (!ev.programme || !ev.programme.length) return '<p>' + esc(nullText()) + '</p>';
  return '<ul>' + ev.programme.map((p) => '<li>' + esc(p.title) + ' <span style="color:var(--muted)">(' + esc(p.kind) + ')</span></li>').join('') + '</ul>';
}
/* Speakers: organiser-published names only (data/events.json speakers[]).
   Each row carries its source; checked-but-unpublished editions say so
   plainly instead of borrowing a previous edition's line-up. Brief speaker
   profiles aggregate speaking appearances only — not expert profiles. */
function linkedinHref(url) {
  const u = String(url || '').trim();
  return /^https:\/\/([a-z]{2}\.|www\.)?linkedin\.com\/in\/[A-Za-z0-9_%-]+\/?$/.test(u) ? u : '';
}
function speakersSection(ev) {
  const rows = Array.isArray(ev.speakers) ? ev.speakers.filter((s) => s && s.name) : [];
  const checked = ev.speakers_checked_at || '';
  if (!rows.length && !checked) return '';
  const heading = '<h2>Who is speaking at ' + esc(ev.name) + '?</h2>';
  if (!rows.length) {
    return heading + '<p>' + esc(ev.speakers_note ||
      ('Speakers are to be announced by the organiser' +
      (checked ? ' (checked ' + (fmtDay(checked) || checked) + ')' : '') + '.')) + '</p>';
  }
  const when = [fmtDay(ev.start), ev.city, ev.country].filter(Boolean).join(', ');
  const lead = '<p>' + esc(ev.name) + (when ? ' (' + esc(when) + ')' : '') +
    ' has ' + rows.length + ' organiser-published speaker' + (rows.length === 1 ? '' : 's') +
    ' listed on TransformerPath, with role, company and session topic as published by the organiser' +
    (checked ? ' and checked ' + esc(fmtDay(checked) || checked) : '') +
    '. Each name links to a brief speaker profile aggregating their TransformerPath event appearances; ' +
    'listing is informational and implies no endorsement or certification.</p>';
  const items = rows.map((s) => {
    const slug = speakerSlug(s.name);
    const name = '<a href="../../speakers/' + esc(slug) + '/">' + esc(s.name) + '</a>';
    const company = s.company_slug
      ? '<a href="../../manufacturers/' + esc(s.company_slug) + '/">' + esc(s.company) + '</a>'
      : esc(s.company || '—');
    const li = linkedinHref(s.linkedin_url)
      ? ' <a href="' + esc(linkedinHref(s.linkedin_url)) + '" rel="noopener">LinkedIn</a>' : '';
    const source = httpHref(s.source_url)
      ? ' <a href="' + esc(httpHref(s.source_url)) + '" rel="noopener">source</a>' : '';
    return '<tr><td>' + name + li + '</td><td>' + esc(s.role || '—') + '</td><td>' + company +
      '</td><td>' + esc(s.talk || '—') + source + '</td></tr>';
  }).join('');
  return heading + lead +
    '<div class="ev-tablewrap"><table class="ev-table"><thead><tr><th>Speaker</th><th>Role</th><th>Company</th><th>Session / topic</th></tr></thead>' +
    '<tbody>' + items + '</tbody></table></div>' +
    (ev.speakers_note ? '<p>' + esc(ev.speakers_note) + '</p>' : '');
}
const SPEAKER_GUIDES = [
  [/oltc|tap.changer|maintenance|monitoring|diagnostic|asset|condition/i, '/guides/site-tests-before-energization/', 'Site tests before energization guide'],
  [/dga|dissolved|gas|oil|fluid|ester|insulat/i, '/guides/dissolved-gas-analysis/', 'Dissolved-gas analysis guide'],
  [/specification|design review|procurement|factory acceptance|fat/i, '/guides/factory-acceptance-tests/', 'Factory acceptance tests guide'],
  [/cooling|temperature|loading|nameplate/i, '/guides/cooling-and-temperature-rise/', 'Cooling and temperature rise guide'],
  [/grid|interconnection|transmission|distribution/i, '/guides/us-eu-grid-equipment/', 'US/EU grid equipment guide']
];
function speakerProfilePages() {
  const bySlug = {};
  ALL.forEach((ev) => {
    (Array.isArray(ev.speakers) ? ev.speakers : []).forEach((s) => {
      if (!s || !s.name) return;
      const slug = speakerSlug(s.name);
      const rec = bySlug[slug] || (bySlug[slug] = { slug: slug, name: s.name, appearances: [] });
      rec.appearances.push({ ev: ev, s: s });
    });
  });
  const slugs = Object.keys(bySlug).sort();
  slugs.forEach((slug) => {
    const rec = bySlug[slug];
    const first = rec.appearances[0].s;
    const url = 'https://transformerpath.com/speakers/' + slug + '/';
    const roleLine = [first.role, first.company].filter(Boolean).join(', ');
    const talks = rec.appearances.map((a) => a.s.talk).filter(Boolean);
    const lead = '<p><strong>' + esc(rec.name) + '</strong>' + (roleLine ? ' (' + esc(roleLine) + ')' : '') +
      ' is listed by event organisers as a speaker at ' +
      rec.appearances.map((a) => esc(a.ev.name)).join('; ') +
      (talks.length ? ', speaking on ' + esc(talks[0]) : '') +
      '. This brief profile aggregates organiser-published speaking appearances on TransformerPath only; ' +
      'it is not an endorsement, certification or verified expert profile.</p>';
    const apps = rec.appearances.map((a) => {
      const li = linkedinHref(a.s.linkedin_url)
        ? ' · <a href="' + esc(linkedinHref(a.s.linkedin_url)) + '" rel="noopener">LinkedIn profile</a>' : '';
      const source = httpHref(a.s.source_url)
        ? ' · <a href="' + esc(httpHref(a.s.source_url)) + '" rel="noopener">Organiser source</a>' : '';
      return '<li><a href="../../events/' + esc(a.ev.id) + '/">' + esc(a.ev.name) + '</a>' +
        (a.ev.start ? ' (' + esc(fmtDay(a.ev.start) || a.ev.start) + ')' : '') +
        (a.s.talk ? ' — ' + esc(a.s.talk) : '') + li + source + '</li>';
    }).join('');
    const topicText = rec.appearances.map((a) => (a.s.talk || '') + ' ' + a.ev.name).join(' ');
    const guide = SPEAKER_GUIDES.find((g) => g[0].test(topicText));
    const eco = '<h2>Connected on TransformerPath</h2><ul>' +
      (first.company_slug ? '<li><a href="../../manufacturers/' + esc(first.company_slug) + '/">' + esc(first.company) + ' directory listing</a></li>' : '') +
      (guide ? '<li><a href="../..' + guide[1] + '">' + esc(guide[2]) + '</a></li>' : '') +
      '<li><a href="../../tools/transformer-calculator/">Transformer power loss calculator</a></li>' +
      '<li><a href="../../rfq.html">RFQ board</a> · <a href="../../events.html">Transformer industry events</a> · ' +
      '<a href="../../ecosystem.html">TransformerPath ecosystem</a> · <a href="../../students.html">Students hub</a></li>' +
      (first.company ? '<li>For ' + esc(first.company) + ': <a href="../../claim-listing/">claim the free company listing</a> · ' +
        '<a href="../../marketing-partner.html">Marketing Partner pilot</a></li>' : '') +
      '</ul>';
    const checked = rec.appearances.map((a) => a.ev.speakers_checked_at).filter(Boolean).sort().pop() || '';
    const body = '<nav style="font-size:.8rem"><a href="../../">Home</a> › <a href="../../events.html">Events</a> › ' +
      '<a href="../">Speakers</a> › ' + esc(rec.name) + '</nav>' +
      '<h1>' + esc(rec.name) + ' — event speaker profile</h1>' + lead +
      '<h2>What will ' + esc(rec.name) + ' speak about?</h2><ul>' + apps + '</ul>' + eco +
      '<p>Source: organiser-published speaker listings' + (checked ? ', checked ' + esc(fmtDay(checked) || checked) : '') +
      '. Corrections or removal: <a href="mailto:hello@transformerpath.com">hello@transformerpath.com</a>.</p>';
    const person = { '@type': 'Person', '@id': url + '#person', name: rec.name };
    if (first.role) person.jobTitle = first.role;
    if (first.company) person.affiliation = { '@type': 'Organization', name: first.company };
    const liUrl = rec.appearances.map((a) => linkedinHref(a.s.linkedin_url)).filter(Boolean)[0];
    if (liUrl) person.sameAs = [liUrl];
    const ld = '<script type="application/ld+json">' + JSON.stringify(schema.graph([
      schema.breadcrumbNode(url, [
        { name: 'Home', item: 'https://transformerpath.com/' },
        { name: 'Events', item: 'https://transformerpath.com/events.html' },
        { name: 'Speakers', item: 'https://transformerpath.com/speakers/' },
        { name: rec.name, item: url }
      ]), person])) + '</script>';
    writePage('speakers/' + slug + '/index.html', shell(
      rec.name + ' — event speaker profile | TransformerPath',
      rec.name + (roleLine ? ' (' + roleLine + ')' : '') + ' speaking at ' +
        rec.appearances.map((a) => a.ev.name).join('; ') + '. Organiser-published appearances on TransformerPath.',
      url, body, ld, '', { role: 'speaker' }));
  });
  const indexUrl = 'https://transformerpath.com/speakers/';
  const indexBody = '<nav style="font-size:.8rem"><a href="/">Home</a> › <a href="/events.html">Events</a> › Speakers</nav>' +
    '<h1>Transformer industry event speakers</h1>' +
    '<p>Brief profiles for ' + slugs.length + ' speakers published by organisers of transformer and power-industry events listed on TransformerPath, ' +
    'each aggregating that person\'s speaking appearances, session topics and organiser sources. Listing implies no endorsement or certification.</p><ul>' +
    slugs.map((slug) => {
      const rec = bySlug[slug];
      const f = rec.appearances[0].s;
      return '<li><a href="/speakers/' + esc(slug) + '/">' + esc(rec.name) + '</a>' +
        ([f.role, f.company].filter(Boolean).length ? ' — ' + esc([f.role, f.company].filter(Boolean).join(', ')) : '') +
        ' · ' + rec.appearances.map((a) => esc(a.ev.name)).join('; ') + '</li>';
    }).join('') + '</ul>' +
    '<p>Part of the <a href="/ecosystem.html">TransformerPath ecosystem</a>. Corrections or removal: ' +
    '<a href="mailto:hello@transformerpath.com">hello@transformerpath.com</a>.</p>';
  const indexLd = '<script type="application/ld+json">' + JSON.stringify(schema.graph([
    schema.breadcrumbNode(indexUrl, [
      { name: 'Home', item: 'https://transformerpath.com/' },
      { name: 'Events', item: 'https://transformerpath.com/events.html' },
      { name: 'Speakers', item: indexUrl }
    ])])) + '</script>';
  /* Shell asset paths assume depth 2; the index sits at depth 1. */
  const indexHtml = shell('Transformer industry event speakers | TransformerPath',
    'Brief profiles for organiser-published speakers at transformer and power-industry events, with session topics and sources.',
    indexUrl, indexBody, indexLd, '', { role: 'speakers' }).split('../../').join('/').replace(/((?:href|src)=")\.\.\//g, '$1/');
  writePage('speakers/index.html', indexHtml);
  return slugs.length;
}
function deadlineLabel(kind) {
  if (kind === 'call_for_papers') return 'Call for papers';
  if (kind === 'abstract') return 'Abstract deadline';
  return kind || 'Deadline';
}
function httpHref(url) {
  const u = String(url || '').trim();
  return /^https?:\/\//i.test(u) ? u : '';
}
/* Paper deadline sits above the venue block so it is visible without
   scrolling past the travel search. Other deadline kinds stay in the list. */
function deadlineCallout(ev) {
  const paper = (ev.deadlines || []).find((d) => d && d.kind === 'call_for_papers' && d.date);
  if (!paper) return '';
  const when = fmtDay(paper.date) || paper.date;
  const note = paper.note ? '<p style="margin:6px 0 0">' + esc(paper.note) + '</p>' : '';
  const href = httpHref(paper.source_url);
  const link = href ? '<p style="margin:8px 0 0"><a href="' + esc(href) + '">Official call for papers</a></p>' : '';
  return '<aside class="cfp-deadline" style="margin:16px 0;padding:14px 16px;border:2px solid var(--accent);border-radius:10px;background:rgba(245,166,35,.14)">' +
    '<p style="margin:0;font-size:1.15rem"><strong>Paper deadline: ' + esc(when) + '</strong></p>' +
    note + link + '</aside>';
}
function deadlineHtml(ev) {
  if (!ev.deadlines || !ev.deadlines.length) return '<p>' + esc(nullText()) + '</p>';
  return '<ul>' + ev.deadlines.map((d) => {
    const when = d.date ? fmtDay(d.date) : '';
    const note = d.note ? ' — ' + esc(d.note) : '';
    const href = httpHref(d.source_url);
    const link = href ? ' <a href="' + esc(href) + '" rel="noopener">source</a>' : '';
    return '<li><strong>' + esc(deadlineLabel(d.kind)) + '</strong>' + (when ? ': ' + esc(when) : '') + note + link + '</li>';
  }).join('') + '</ul>';
}
function hoursHtml(ev) {
  const rows = Array.isArray(ev.hours) ? ev.hours.filter((h) => h && h.date && h.open && h.close) : [];
  if (!rows.length) return '';
  const bits = rows.map((h) => esc(fmtDay(h.date) || h.date) + ' ' + esc(h.open) + '\u2013' + esc(h.close));
  const label = ev.hours_label ? ' (' + esc(ev.hours_label) + ')' : '';
  const source = httpHref(ev.hours_source_url);
  return '<span><b>Hours</b> ' + bits.join(', ') + label + (source ? ' · <a href="' + esc(source) + '" rel="noopener">Official opening hours</a>' : '') + '</span>';
}
function attendanceHtml(ev) {
  if (ev.attendance !== 'offline') return '';
  return '<span><b>Format</b> In person</span>';
}
function relatedHtml(ev) {
  const rows = Array.isArray(ev.related) ? ev.related.filter((r) => r && r.id && r.id !== ev.id && r.name) : [];
  if (!rows.length) return '';
  return '<h2>Related editions</h2><ul>' + rows.map((r) => '<li><a href="../' + esc(r.id) + '/">' + esc(r.name) + '</a></li>').join('') + '</ul>';
}
function sectionHtml(ev, title, body, empty) {
  if (empty && ev.omit_unpublished) return '';
  return '<h2>' + esc(title) + '</h2>' + body;
}
function notesHtml(ev) {
  const notes = Array.isArray(ev.notes) ? ev.notes.filter(Boolean) : [];
  if (!notes.length) return '';
  return notes.map((note) => '<p>' + esc(note) + '</p>').join('');
}
/* A static, cacheable page always offers ordinary registration. The
 * optional organizer campaign is selected only while the live clock is
 * inside its published window; JavaScript-disabled visitors can still register. */
function visitorCtaHtml(ev) {
  const cta = ev && ev.visitor_cta;
  if (!cta || !cta.href || !cta.label || isPast(ev)) return '';
  const id = esc(ev.id || 'event');
  const normal = cta.href_after || cta.href;
  const hasCampaign = Boolean(cta.href_after && cta.cutoff && Number.isFinite(Date.parse(cta.cutoff)));
  const perks = Array.isArray(cta.perks) ? cta.perks.filter(Boolean) : [];
  const isShanghai = ev.id === 'ep-shanghai-2026';
  const genericLabel = cta.label;
  const campaignLabel = isShanghai ? 'Pre-register through the organiser’s campaign' : cta.label;
  const perksBlock = hasCampaign && perks.length ? '<details id="' + id + '-perks" hidden>' +
    '<summary>Campaign benefits and eligibility</summary>' +
    (cta.perks_intro ? '<p>' + esc(cta.perks_intro) + '</p>' : '') +
    '<ul>' + perks.map((item) => '<li>' + esc(item) + '</li>').join('') + '</ul>' +
    (cta.eligibility ? '<p>' + esc(cta.eligibility) + '</p>' : '') + '</details>' : '';
  const expiryId = id + '-campaign-ended';
  const expiry = hasCampaign && cta.expired_note ? '<p id="' + expiryId + '"' +
    (Date.now() <= Date.parse(cta.cutoff) ? ' hidden' : '') + '>' + esc(cta.expired_note) + '</p>' : '';
  const attrs = hasCampaign
    ? ' data-campaign-url="' + esc(cta.href) + '" data-campaign-cutoff="' + esc(cta.cutoff) +
      '" data-campaign-label="' + esc(campaignLabel) + '"' : '';
  const script = hasCampaign
    ? '<script>(function(){var a=document.getElementById(' + JSON.stringify(ev.id + '-cta') + ');' +
      'if(!a)return;var cutoff=Date.parse(a.dataset.campaignCutoff),normal=a.href,label=a.textContent,timer;' +
      'var perks=document.getElementById(' + JSON.stringify(ev.id + '-perks') + ');' +
      'var expiry=document.getElementById(' + JSON.stringify(ev.id + '-campaign-ended') + ');' +
      'function refresh(){clearTimeout(timer);var remaining=cutoff-Date.now()+1;var active=Number.isFinite(remaining)&&remaining>0;' +
      'a.href=active?a.dataset.campaignUrl:normal;a.textContent=active?a.dataset.campaignLabel:label;' +
      'a.setAttribute("data-track-registration_type",active?"organiser_campaign":"organiser");' +
      'if(perks)perks.hidden=!active;if(expiry)expiry.hidden=active;if(active)timer=setTimeout(refresh,Math.min(remaining,2147483647));}' +
      'refresh();window.addEventListener("pageshow",refresh);document.addEventListener("visibilitychange",refresh);})();</script>'
    : '';
  return '<section class="event-visit card" id="visitor-registration" aria-labelledby="' + id + '-visit-title">' +
    '<h2 id="' + id + '-visit-title">Visitor registration</h2>' +
    (cta.registration_note ? '<p>' + esc(cta.registration_note) + '</p>' : '') +
    '<div class="event-visit-actions"><a class="btn btn-amber" id="' + id + '-cta" href="' + esc(normal) + '"' +
    ' data-track="event_registration_click" data-track-event_id="' + id +
    '" data-track-registration_type="organiser" data-track-placement="edition"' + attrs + '>' + esc(genericLabel) + '</a>' +
    (isShanghai && EVENT_DIRECTORY[ev.id] && EVENT_DIRECTORY[ev.id].entries.length ? '<a class="event-visit-secondary" href="#ep-shanghai-exhibitors">Browse exhibitors</a>' : '') +
    (ev.post_show ? '<a class="event-visit-secondary" href="#post-show">Post-show updates</a>' : '') +
    '</div>' + expiry + perksBlock + script + '</section>';
}
function postShowHtml(ev) {
  if (!ev.post_show) return '';
  const block = ev.post_show;
  const news = httpHref(block.news_url);
  const linked = (ev.intel_links || []).map((slug) => ({
    slug,
    href: /^[a-z0-9-]+$/.test(slug) ? publishedHref('/events/' + slug + '/summary/') : ''
  })).filter((row) => row.href);
  return '<section id="post-show" aria-labelledby="post-show-title"><h2 id="post-show-title">Post-show updates</h2>' +
    (linked.length ? '<ul>' + linked.map((row) => '<li><a href="' + esc(row.href) + '">Read the verified post-show summary</a></li>').join('') + '</ul>'
      : '<p>' + esc(block.pending_note) + '</p>') +
    (news ? '<p><a href="' + esc(news) + '" rel="noopener">Organiser’s news centre</a></p>' : '') + '</section>';
}
function statsHtml(ev) {
  const s = ev.stats || {};
  /* Self-consistency: when a stats cell is empty but the page itself lists
   * exhibitors (directory section / key exhibitors) or speakers, show that
   * listed count labelled as such instead of "Not yet published". Recorded
   * stats always win; visitors/area/countries are never derived. */
  const derived = eventDerived.derivedCounts(ev, eventDerived.directoryEntriesFor(EVENT_DIRECTORY, ev.id));
  /* UI pack (2026-12-26): valued cells render as stat tiles (big number +
   * label); cells with no value are named once in a muted line instead of
   * five identical "not yet published" rows. Same values, same labels'
   * provenance — presentation only. When nothing is valued, the original
   * per-key list is kept verbatim. */
  const labels = { exhibitors: 'Exhibitors', visitors: 'Visitors', area_sqm: 'Exhibition area (m\u00b2)', countries: 'Countries', speakers: 'Speakers' };
  const tiles = [];
  const missing = [];
  ['exhibitors', 'visitors', 'area_sqm', 'countries', 'speakers'].forEach((k) => {
    const cell = s[k];
    if (cell && cell.value != null) {
      tiles.push('<li class="ev-stat"><span class="ev-stat-num">' + esc(cell.value) + '</span>' +
        '<span class="ev-stat-label">' + labels[k] +
        (cell.as_of_edition ? ' <span class="ev-stat-note">(edition ' + esc(cell.as_of_edition) + ')</span>' : '') + '</span></li>');
    } else if (derived[k] != null) {
      tiles.push('<li class="ev-stat"><span class="ev-stat-num">' + esc(derived[k]) + '</span>' +
        '<span class="ev-stat-label">' + labels[k] + ' <span class="ev-stat-note">(listed on this page)</span></span></li>');
    } else {
      missing.push(labels[k]);
    }
  });
  if (!tiles.length) {
    return '<ul>' + ['exhibitors', 'visitors', 'area_sqm', 'countries', 'speakers'].map((k) => {
      return '<li>' + esc(k) + ': ' + esc(nullText()) + '</li>';
    }).join('') + '</ul>';
  }
  return '<ul class="ev-stats">' + tiles.join('') + '</ul>' +
    (missing.length ? '<p class="ev-stats-missing">' + esc(missing.join(', ')) + ': ' + esc(nullText()) + '</p>' : '');
}

/* UI pack (2026-12-26): hero summary panel for edition pages. Every value
 * shown here is a field the page already rendered further down (dates,
 * venue/city/country, organiser, hours/format, official site, calendar
 * file) — the hero replaces those scattered lines, it does not add data.
 * The develop pack's chips move inside it; the status badge sits in its
 * top row. */
function heroHtml(ev, slug, seriesName, badge, pastEd) {
  const when = (ev.start || ev.s) ? eventAeo.longRange(ev.start || ev.s, ev.end || ev.e) : dateLine(ev);
  const placeBits = [ev.venue, ev.city, ev.country].filter(Boolean);
  const place = placeBits.length ? placeBits.join(' \u00b7 ') : nullText();
  const actions = [];
  if (ev.official_url) {
    actions.push('<a class="btn btn-amber" href="' + esc(ev.official_url) + '" rel="noopener">Official site \u2192</a>');
  }
  if (allowsCalendar(ev) && ev.end >= TODAY) {
    actions.push('<a class="btn btn-outline ev-hero-btn" href="../../events/ics/' + esc(ev.id) + '.ics" download="' + esc(ev.id) + '.ics">\u{1F4C5} Add to calendar</a>');
  }
  actions.push('<a class="btn btn-outline ev-hero-btn" href="../' + esc(slug) + '/">All ' + esc(seriesName) + ' editions</a>');
  const meta = [];
  if (ev.organiser) meta.push('<span><b>Organiser</b> ' + esc(ev.organiser) + '</span>');
  const hours = hoursHtml(ev);
  if (hours) meta.push(hours);
  const attendance = attendanceHtml(ev);
  if (attendance) meta.push(attendance);
  return '<section class="ev-hero' + (pastEd ? ' ev-hero-past' : '') + '" aria-label="Event summary">' +
    '<div class="ev-hero-top">' + (badge || '') + eventChips.chipsHtml(ev, TODAY) + '</div>' +
    '<p class="ev-hero-dates">' + esc(when) + '</p>' +
    '<p class="ev-hero-place">\u{1F4CD} ' + esc(place) + '</p>' +
    (meta.length ? '<div class="ev-hero-meta">' + meta.join('') + '</div>' : '') +
    '<div class="ev-hero-actions">' + actions.join('') + '</div></section>';
}

function ldScript(pageUrl, crumbs, input, extraNodes) {
  /* An edition with no firm date or place is a WebPage, not an Event. The SEO
     pass writes that WebPage into its own graph, so it is left out here to
     avoid a second copy on the page. extraNodes (2026-12-26 AEO pack): the
     series hub passes its editions ItemList so the hub graph names every
     edition; edition pages pass nothing. */
  const node = schema.eventNode(pageUrl, input);
  const graph = schema.graph([
    schema.breadcrumbNode(pageUrl, crumbs)
  ].concat(node && node['@type'] !== 'WebPage' ? [node] : [])
    .concat((extraNodes || []).filter(Boolean)));
  return '<script type="application/ld+json">' + JSON.stringify(graph) + '</script>';
}

function shell(title, desc, canonical, body, ld, eventId, flags) {
  flags = flags || {};
  const badge = eventId ? paidListings.featuredEventHtml(eventId, PAID_LISTINGS) + paidListings.featuredExhibitorsHtml(eventId, PAID_LISTINGS) : '';
  const withBadge = badge && body.indexOf('</h1>') >= 0 ? body.replace('</h1>', '</h1>' + badge) : (badge + body);
  const pay = paidListings.featuredEventPayHtml({
    eventId: eventId || '',
    formHref: '../../events.html#submit-event',
    className: 'btn btn-amber btn-sm',
    style: 'margin:0 8px 8px 0'
  });
  /* An online session has no exhibitor floor, so the $399 exhibitor offer is
   * omitted. A paid Featured Event badge still renders. */
  const exhibitorPay = flags.online ? '' : paidListings.featuredExhibitorPayHtml({
    eventId: eventId || '',
    className: 'btn btn-outline'
  });
  const offerLine = flags.online
    ? 'Feature this event on TransformerPath — Featured Event is $299 per event.'
    : 'Feature your company on TransformerPath — Featured Event is $299 per event. Featured Exhibitor is $399 per event.';
  /* Nothing is sold against an event that has ended. */
  const offerBlock = flags.ended
    ? '<div style="font-size:.85rem;color:var(--muted);margin-bottom:12px">This event has ended, so Featured Event checkout is closed for it.</div>' +
      '<a class="btn btn-outline btn-sm" href="../../events.html">See upcoming events</a>'
    : '<div style="font-size:.8rem;color:var(--muted);margin-bottom:12px">' + offerLine + '</div>' + pay + exhibitorPay;
  const robots = flags.noindex ? 'noindex,follow' : 'index,follow';
  const role = flags.role ? ' data-tp-event-role="' + esc(flags.role) + '"' : '';
  const eid = flags.eventId ? ' data-tp-event-id="' + esc(flags.eventId) + '"' : '';
  return '<!DOCTYPE html>\n<html lang="en" data-theme="dark"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0">' +
    '<title>' + esc(title) + '</title>' +
    '<meta name="description" content="' + esc(String(desc || '').slice(0, 300)) + '">' +
    '<link rel="canonical" href="' + canonical + '">' + (flags.alternates || '') +
    '<meta property="og:type" content="website"><meta property="og:site_name" content="TransformerPath">' +
    '<meta property="og:title" content="' + esc(title) + '"><meta property="og:url" content="' + canonical + '">' +
    (flags.ogDescription ? '<meta property="og:description" content="' + esc(flags.ogDescription) + '">' : '') +
    '<meta property="og:image" content="https://transformerpath.com/brand/og-image.png"><meta name="robots" content="' + robots + '">' +
    '<link rel="stylesheet" href="../../style.css?v=' + CSSV + '"><link rel="stylesheet" href="../../tp-nav.css?v=' + CSSV + '"><link rel="stylesheet" href="../../events-ui.css?v=1">' +
    '<link rel="icon" type="image/svg+xml" href="../../brand/favicon.svg">' +
    '<style>.c-wrap{max-width:900px;margin:0 auto;padding:44px 20px 90px}.c-wrap h1{font-size:1.8rem;color:var(--ink)}.c-wrap .lead{color:var(--muted)}.c-wrap h2{font-size:1.2rem;margin-top:22px}.c-wrap p{overflow-wrap:anywhere}.evmeta{display:flex;flex-wrap:wrap;gap:8px 18px;color:var(--muted);font-size:.92rem}.event-visit{margin:16px 0 20px;padding:16px 18px;border-inline-start:3px solid var(--accent);scroll-margin-top:6rem}.c-wrap .event-visit h2{margin:0 0 8px}.event-visit p{margin:0 0 12px}.event-visit-actions{display:flex;gap:8px 14px;flex-wrap:wrap;align-items:center}.event-visit-actions a,.event-visit summary{min-height:44px;box-sizing:border-box;display:inline-flex;align-items:center;line-height:1.3}.event-visit summary{display:list-item;padding-top:13px;cursor:pointer;color:var(--accent);font-weight:700}.event-visit [hidden]{display:none}.event-visit a:focus-visible,.event-visit summary:focus-visible{outline:2px solid var(--accent);outline-offset:3px}#ep-shanghai-exhibitors{scroll-margin-top:6rem}@media(max-width:500px){.event-visit-actions{align-items:stretch;flex-direction:column}.event-visit-actions a{justify-content:center;text-align:center}}</style>' +
    (ld || '') +
    '</head>\n<body>\n' + HEAD + '\n<main id="main" tabindex="-1" class="c-wrap"' + role + eid + '>' + withBadge +
    '<div class="card" style="background:rgba(245,166,35,.08);border-color:var(--accent);padding:16px 18px;text-align:center;margin-top:24px">' +
    offerBlock + '</div>' +
    '<p style="font-size:.85rem;color:var(--muted);text-align:center;margin-top:12px"><a href="../../events.html">Events</a> · <a href="../../exhibitions.html">Exhibitions</a></p>' +
    '</main>\n' + FOOT + '\n<script src="../../analytics.js?v=2" defer></script>\n</body>\n</html>';
}

function seriesTitle(slug, list) {
  const names = list.map(function (ev) {
    return eventSeo.seriesDisplayName(ev && ev.name, slug);
  }).filter(Boolean);
  names.sort(function (a, b) { return a.length - b.length || a.localeCompare(b); });
  return names[0] || eventSeo.seriesDisplayName('', slug);
}

Object.keys(groups).forEach((slug) => {
  if (SERIES_FILTER.length && SERIES_FILTER.indexOf(slug) < 0) return;
  const list = groups[slug].slice().sort((a, b) => String(b.start || '').localeCompare(String(a.start || '')));
  const feature = seriesFeature(list, TODAY);
  const nxt = feature.featured;
  const seriesName = seriesTitle(slug, list);
  const h1 = seriesName;
  const cta = feature.text;
  const hubUrl = 'https://transformerpath.com/events/' + slug + '/';
  const blurb = eventAeo.seriesMetaDescription(seriesName, list);
  const onlineSeries = list.length > 0 && list.every(function (ev) { return schema.isOnlineEvent(ev); });
  const hubEvent = onlineSeries ? eventSeo.editionInput(list[0]) : eventSeo.hubInput(seriesName, blurb);
  if (onlineSeries) {
    hubEvent.name = seriesName;
    hubEvent.omitDates = true;
    hubEvent.seriesHub = true;
    hubEvent.description = blurb;
  }
  const featured = nxt ? visitorGuideBlock(nxt) : '';
  const hubTrip = nxt && nxt.id !== slug ? hubTravelBlock(nxt) : '';
  const body = '<nav style="font-size:.8rem;color:var(--muted)"><a href="../../">Home</a> › <a href="../../events.html">Events</a> › ' + esc(seriesName) + '</nav>' +
    '<h1>' + esc(h1) + '</h1>' +
    /* UI pack: tag the upcoming-editions table so CSS can emphasise its
     * first row (the next edition). No-op when a series has no upcoming
     * table — the replace simply does not match. */
    '<div class="ev-series">' + eventAeo.seriesBlock(seriesName, list, TODAY, nxt ? marketFor(nxt) : {})
      .replace('<h3>Upcoming and scheduled editions</h3><div style="overflow-x:auto"><table>',
        '<h3>Upcoming and scheduled editions</h3><div style="overflow-x:auto"><table class="ev-editions-next">') + '</div>' +
    hubTrip +
    featured +
    '<p id="series-cta" data-hub-asof="' + esc(TODAY) + '"><b>' + esc(cta) + '</b></p>';
  const hubCrumbs = [
    { name: 'Home', item: 'https://transformerpath.com/' },
    { name: 'Events', item: 'https://transformerpath.com/events.html' },
    { name: seriesName, item: hubUrl }
  ];
  writePage('events/' + slug + '/index.html', shell(
    eventSeo.eventHubTitle(seriesName),
    blurb,
    hubUrl,
    body,
    ldScript(hubUrl, hubCrumbs, hubEvent, [eventJsonld.seriesEditionsList(hubUrl, list)]),
    slug,
    { role: 'hub', ended: list.every(isPast), online: onlineSeries }
  ));

  list.forEach((ev) => {
    const pastEd = isPast(ev);
    const badge = pastEd
      ? '<span class="badge">Completed</span>'
      : (eventBadge(ev) || (badgeText(ev) ? '<span class="badge">' + esc(badgeText(ev)) + '</span>' : ''));
    const siblings = list.filter((other) => other.id !== ev.id);
    const siblingHtml = siblings.length
      ? '<h2>Other years</h2><ul>' + siblings.map((other) => '<li><a href="../' + esc(other.id) + '/">' + esc(other.name) + '</a></li>').join('') + '</ul>'
      : '';
    const edUrl = 'https://transformerpath.com/events/' + ev.id + '/';
    const stepGuide = ev.id === stepLocale.ID && !eventSeo.shouldNoindexEdition(ev, TODAY);
    /* UI pack (2026-12-26): the alerts form and the Other-years list move
     * into a sticky rail; the old .evmeta run-on line, the standalone
     * Official-site / Add-to-calendar paragraphs and the badge+chips line
     * are replaced by the hero panel above the layout. Section order in
     * the main column: summary table → about → stats → exhibitors →
     * speakers → deadlines → programme → related. No content is added or
     * dropped — blocks are repositioned only. */
    const alertsHtml = pastEd ? '' : eventAlerts.alertsFormHtml({ region: ev.region || '', eventId: ev.id, heading: 'Event alerts \u2014 ' + (ev.region || 'all regions') });
    const railHtml = '<aside class="ev-rail">' +
      (alertsHtml ? '<div class="ev-rail-block">' + alertsHtml + '</div>' : '') +
      (siblingHtml ? '<div class="ev-rail-block ev-rail-years">' + siblingHtml + '</div>' : '') +
      '</aside>';
    const edBody = '<nav style="font-size:.8rem"><a href="../../">Home</a> › <a href="../../events.html">Events</a> › <a href="../' + esc(slug) + '/">' + esc(seriesName) + '</a> › ' + esc(ev.name) + '</nav>' +
      '<h1>' + esc(ev.name) + '</h1>' + (stepGuide ? stepLocale.handoffLink('en') : '') +
      heroHtml(ev, slug, seriesName, badge, pastEd) +
      '<div class="ev-layout"><div class="ev-main">' +
      '<h2>' + esc(eventAeo.editionHeading(ev, TODAY)) + '</h2>' +
      eventAeo.editionLead(ev, TODAY) +
      eventAeo.confirmedVsPending(ev, TODAY, { directoryEntries: eventDerived.directoryEntriesFor(EVENT_DIRECTORY, ev.id) }) +
      (ev.id === 'step-power-transformers-2027' ? require('./lib/event-step-promo').editionPromo(TODAY) : '') +
      deadlineCallout(ev) + visitorCtaHtml(ev) + epFloor.editionBlock(ev.id) + enlit.registration(ev, TODAY, 'edition') +
      '<p>This page is the ' + esc(ev.name) + ' edition. <a href="../' + esc(slug) + '/">All ' + esc(seriesName) + ' editions</a> are listed on the series hub.</p>' +
      '<p>' + esc(ev.description || '') + '</p>' +
      notesHtml(ev) +
      (ev.id === 'oman-sustainability-week-2027' && httpHref(ev.registration && ev.registration.url)
        ? '<p><a href="' + esc(httpHref(ev.registration.url)) + '">Registration page</a></p>'
        : '') +
      (ev.relevance_reason ? '<p>' + esc(ev.relevance_reason) + '</p>' : '') +
      travelBlock(ev) + visitorGuideBlock(ev) +
      (ev.stats == null ? '' : '<h2>Stats</h2>' + statsHtml(ev)) +
      directorySection(ev) +
      sectionHtml(ev, 'Key exhibitors', exhibitorHtml(ev), !(ev.key_exhibitors && ev.key_exhibitors.length)) +
      speakersSection(ev) +
      sectionHtml(ev, 'Deadlines', deadlineHtml(ev), !(ev.deadlines && ev.deadlines.length)) +
      sectionHtml(ev, 'Programme', programmeHtml(ev), !(ev.programme && ev.programme.length)) +
      postShowHtml(ev) +
      (!ev.post_show && (ev.intel_links || []).length ? '<h2>Post-event summary</h2><ul>' + ev.intel_links.map((id) => '<li><a href="../' + esc(id) + '/summary/">' + esc(id) + '</a></li>').join('') + '</ul>' : '') +
      relatedHtml(ev) +
      eventAeo.relatedBlock(ev, Object.assign({}, marketFor(ev),
        { seriesSlug: slug, seriesName: seriesName, online: schema.isOnlineEvent(ev),
          today: TODAY, nextEdition: eventAeo.nextConfirmedEdition(list, TODAY, ev.id) })) +
      (pastEd ? '' : '<p id="series-cta"><b>Meet the industry at ' + esc(ev.name) + '</b></p>') +
      '</div>' + railHtml + '</div>';
    const edCrumbs = [
      { name: 'Home', item: 'https://transformerpath.com/' },
      { name: 'Events', item: 'https://transformerpath.com/events.html' },
      { name: seriesName, item: 'https://transformerpath.com/events/' + slug + '/' },
      { name: ev.name, item: edUrl }
    ];
    const noindex = eventSeo.shouldNoindexEdition(ev, TODAY);
    const eventInput = eventSeo.editionInput(ev);
    if (ev.id === 'ep-shanghai-2026' && ev.visitor_cta && httpHref(ev.visitor_cta.href_after)) {
      eventInput.offer = { name: ev.visitor_cta.label, price: '0', priceCurrency: 'CNY', url: ev.visitor_cta.href_after };
    }
    writePage('events/' + ev.id + '/index.html', shell(
      eventSeo.eventProfileTitle(ev),
      eventSeo.editionMetaDescription(ev),
      edUrl,
      edBody,
      ldScript(edUrl, edCrumbs, eventInput),
      ev.id,
      { role: 'edition', ended: pastEd, eventId: ev.id, noindex: noindex, online: schema.isOnlineEvent(ev),
        alternates: stepGuide ? stepLocale.alternateTags() : '',
        ogDescription: ev.id === 'step-power-transformers-2027' ? eventSeo.editionMetaDescription(ev) : '' }
    ));
    if (stepGuide) {
      writePage(stepLocale.ES_FILE, stepLocale.renderGuide({ event: ev, sponsorLinked: Boolean(publishedHref('/services/reinhausen-brasil/')) }));
    } else if (ev.id === stepLocale.ID) {
      fs.rmSync(path.dirname(stepLocale.ES_FILE), { recursive: true, force: true });
    }
  });
});

/* A filtered rebuild writes the named series only. It leaves every other
 * event directory and the shared calendar files where they are. */
if (!SERIES_FILTER.length) speakerProfilePages();
const confirmedUpcoming = ALL.filter((ev) => allowsCalendar(ev) && ev.end >= TODAY);
if (!SERIES_FILTER.length) {
const eventsHub = fs.readFileSync('events.html', 'utf8');
const eventsSpotlight = organic.applyOrganicSpotlights(
  applyEventVisitorSpotlight(eventsHub, byId['ep-shanghai-2026']),
  byId['enlit-europe-2027'], byId['step-power-transformers-2027'], TODAY);
if (eventsSpotlight !== eventsHub) fs.writeFileSync('events.html', require('./lib/shadow-asset-paths').rootAbsoluteAssets(eventsSpotlight));
/* Calendars: CONFIRMED upcoming only. */
fs.mkdirSync('events/ics', { recursive: true });
confirmedUpcoming.forEach((ev) => {
  fs.writeFileSync('events/ics/' + ev.id + '.ics', eventIcs(ev));
});
fs.writeFileSync('events/calendar.ics', calendarIcs(confirmedUpcoming, 'TransformerPath events'));
const regions = {};
confirmedUpcoming.forEach((ev) => {
  const r = ev.region || 'Other';
  (regions[r] = regions[r] || []).push(ev);
});
Object.keys(regions).forEach((r) => {
  const slug = r.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  fs.writeFileSync('events/calendar-' + slug + '.ics', calendarIcs(regions[r], 'TransformerPath — ' + r));
});

/* Old public slugs 301. Do not also publish an HTML copy: two pages for
   one series is the duplicate the redirect exists to remove. */
const eventRedirects = require('./lib/event-redirects');
function syncRedirectFile(file, block) {
  const prev = fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : '';
  const next = eventRedirects.spliceMarked(prev, block);
  if (next !== prev) fs.writeFileSync(file, next.endsWith('\n') ? next : next + '\n');
}
syncRedirectFile('_redirects', eventRedirects.redirectsBlock());
syncRedirectFile('netlify.toml', eventRedirects.tomlBlock());

/* Post-event summaries live beside edition pages and use their own slugs.
   Keep those directories even when the slug is not an edition id. */
const summarySlugs = new Set();
try {
  const summaries = JSON.parse(fs.readFileSync('data/post-event-summaries.json', 'utf8'));
  (summaries.summaries || summaries || []).forEach((s) => { if (s && s.slug) summarySlugs.add(s.slug); });
} catch (e) { /* summaries file is optional for this build */ }

/* Drop curated directories this build did not rewrite, so a past edition
   cannot keep a stale "Meet the industry at … 2026" hub. */
if (fs.existsSync('events')) {
  fs.readdirSync('events', { withFileTypes: true }).forEach((ent) => {
    if (!ent.isDirectory()) return;
    if (ent.name === 'ics') return;
    if (summarySlugs.has(ent.name)) return;
    const dir = path.join('events', ent.name);
    if (!written.has(dir)) {
      fs.rmSync(dir, { recursive: true, force: true });
      console.log('removed stale events/' + ent.name);
    }
  });
}
/* Static index of every indexable series hub and edition: hub cards link
 * only featured/upcoming editions, leaving the rest orphaned. */
console.log('events static links:', require('./lib/static-directory-links').inject('events.html', 'events', 'All recorded events and series'));
}

const noindexSeries = {};
ALL.forEach(function (ev) {
  if (eventSeo.shouldNoindexEdition(ev, TODAY)) noindexSeries[ev.series_slug || ev.id] = 1;
});
console.log('OK series hubs ' + Object.keys(groups).length + ' | edition pages ' + ALL.length + ' | ics ' + confirmedUpcoming.length + (SERIES_FILTER.length ? ' | filtered ' + SERIES_FILTER.join(',') : ''));
console.log('series with a noindex unsourced edition: ' + Object.keys(noindexSeries).length);
