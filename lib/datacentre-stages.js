'use strict';
/* Data-centre power projects tracked by stage.
 *   announced → grid connection confirmed → transformer tender open → awarded → energised
 * Each stage has its own date and source. Campus MW stays apart from transformer
 * MVA, which is filled only where a source states it. Records whose transformers
 * are already bought carry a marker with its basis (stated or inferred).
 * Energised records leave the active list; records with no dated stage are held back.
 * Data: data/datacentre-stages.json. Page: /data-centre-stages/. */
const ORIGIN = 'https://transformerpath.com';
const PATH = '/data-centre-stages/';
const STAGES = ['announced', 'grid_connection_confirmed', 'transformer_tender_open', 'awarded', 'energised'];
const STAGE_LABEL = { announced: 'Announced', grid_connection_confirmed: 'Grid connection confirmed', transformer_tender_open: 'Transformer tender open', awarded: 'Awarded', energised: 'Energised' };
const WATCH = ['buying_soon', 'watch', 'equipment_bought', 'energised'];
const WATCH_LABEL = { buying_soon: 'Buying likely soon', watch: 'Watch', equipment_bought: 'Already bought', energised: 'Energised' };
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
function day(d) {
  const m = /^(\d{4})-(\d{2})(?:-(\d{2}))?$/.exec(d || '');
  if (!m) return null;
  return (m[3] ? Number(m[3]) + ' ' : '') + MONTHS[Number(m[2]) - 1] + ' ' + m[1];
}
function num(n) { return Number(n).toLocaleString('en-GB'); }
function https(u) { return typeof u === 'string' && /^https:\/\/[^\s"'<>]+$/.test(u); }

/* The furthest stage a record has reached, by stage order (not by date). */
function currentStage(r) {
  let best = -1;
  for (const s of r.stages || []) best = Math.max(best, STAGES.indexOf(s.stage));
  return best < 0 ? null : STAGES[best];
}
function isActive(r) { return currentStage(r) !== 'energised' && r.watch !== 'energised'; }
function isDated(r) { return (r.stages || []).some((s) => day(s.date)); }

/* Active list order: buying soon first, then watch, then already bought; newest stage date breaks ties. */
function ordered(records) {
  const latest = (r) => (r.stages || []).map((s) => s.date || '').sort().pop() || '';
  return records.slice().sort((a, b) => (WATCH.indexOf(a.watch) - WATCH.indexOf(b.watch)) || (latest(b) < latest(a) ? -1 : latest(b) > latest(a) ? 1 : 0));
}

function validate(data) {
  const errors = [];
  if (!data || !Array.isArray(data.records)) return ['no records'];
  const ids = new Set();
  for (const r of data.records) {
    const at = r.id || '(no id)';
    if (!r.id || ids.has(r.id)) errors.push(at + ': id missing or repeated');
    ids.add(r.id);
    for (const k of ['name', 'country', 'owner', 'call']) if (!r[k]) errors.push(at + ': ' + k + ' missing');
    if (!WATCH.includes(r.watch)) errors.push(at + ': watch must be one of ' + WATCH.join(', '));
    if (!Array.isArray(r.stages) || !r.stages.length) errors.push(at + ': needs at least one stage');
    for (const s of r.stages || []) {
      if (!STAGES.includes(s.stage)) errors.push(at + ': unknown stage ' + s.stage);
      if (s.date != null && !day(s.date)) errors.push(at + ': stage ' + s.stage + ' date must be YYYY-MM or YYYY-MM-DD');
      if (!https(s.source)) errors.push(at + ': stage ' + s.stage + ' needs its own https source');
      if (!s.source_label || !s.note) errors.push(at + ': stage ' + s.stage + ' needs a source label and a note');
    }
    const mw = r.campus_mw || {};
    for (const k of ['planned', 'built']) if (mw[k] != null && !(Number.isFinite(mw[k]) && mw[k] > 0)) errors.push(at + ': campus_mw.' + k + ' must be a positive number or null');
    if ((mw.planned != null || mw.built != null) && !https(mw.source)) errors.push(at + ': campus MW needs a source');
    const t = r.transformer || {};
    if ((t.mva != null || t.units != null) && (!https(t.source) || !t.label)) errors.push(at + ': transformer MVA or units must come with a source and a label');
    if (t.mva != null && t.mva === mw.planned) errors.push(at + ': transformer MVA copies campus MW; keep them apart');
    const sub = r.substation;
    if (sub && (sub.mva == null || !https(sub.source) || !sub.label)) errors.push(at + ': substation capacity must come with a value, a source and a label');
    if (sub && t.mva != null && t.mva === sub.mva) errors.push(at + ': transformer MVA copies substation capacity; keep them apart');
    if (r.already_bought) {
      if (!['stated', 'inferred'].includes(r.already_bought.basis)) errors.push(at + ': already_bought.basis must be stated or inferred');
      if (!r.already_bought.note) errors.push(at + ': already_bought needs a note');
      if (!r.stages.some((s) => ['awarded', 'energised'].includes(s.stage))) errors.push(at + ': already bought needs an awarded or energised stage');
    }
    if (r.watch === 'equipment_bought' && !r.already_bought) errors.push(at + ': watch says already bought but there is no already_bought marker');
    if (currentStage(r) === 'energised' && r.watch !== 'energised') errors.push(at + ': energised records leave the active list (watch: energised)');
    if (r.watch === 'energised' && currentStage(r) !== 'energised') errors.push(at + ': watch energised needs an energised stage');
    if (r.intel_url && !/^\/[a-z0-9\-./]*$/.test(r.intel_url)) errors.push(at + ': intel_url must be a site path');
    if (/new albany/i.test(r.name) && /lyka/i.test(JSON.stringify(r.stages))) errors.push(at + ': name says New Albany but the source is about Lyka');
  }
  return errors;
}

function summary(data) {
  const recs = data.records;
  const shown = recs.filter(isDated);
  return {
    records: recs.length,
    active: shown.filter(isActive).length,
    energised: shown.filter((r) => !isActive(r)).length,
    heldBack: recs.length - shown.length,
    alreadyBought: recs.filter((r) => r.already_bought).length,
    buyingSoon: recs.filter((r) => r.watch === 'buying_soon').map((r) => r.id)
  };
}

function mwText(r) {
  const m = r.campus_mw || {};
  if (m.planned == null && m.built == null) return m.note ? esc(m.note) : 'Not stated';
  const parts = [];
  if (m.planned != null) parts.push(num(m.planned) + ' MW planned');
  if (m.built != null) parts.push(num(m.built) + ' MW built');
  return esc(parts.join(', ')) + (m.note ? '. <span class="ds-muted">' + esc(m.note) + '</span>' : '');
}
function mvaText(r) {
  const t = r.transformer || {};
  if (t.mva == null && t.units == null) return 'Not stated by any source';
  return esc(t.label) + ' · <a href="' + esc(t.source) + '" rel="noopener" target="_blank">source</a>';
}

function stageRow(r) {
  const byStage = {};
  for (const s of r.stages) (byStage[s.stage] = byStage[s.stage] || []).push(s);
  const reachedIdx = Math.max.apply(null, r.stages.map((s) => STAGES.indexOf(s.stage)));
  return '<ol class="ds-steps">' + STAGES.map((k) => {
    const list = byStage[k] || [];
    if (!list.length) return '<li class="ds-step ds-off"><span class="ds-name">' + esc(STAGE_LABEL[k]) + '</span><span class="ds-muted">' + (STAGES.indexOf(k) < reachedIdx ? 'No source found for this stage' : 'Not reported yet') + '</span></li>';
    return '<li class="ds-step ds-on"><span class="ds-name">' + esc(STAGE_LABEL[k]) + '</span>' + list.map((s) =>
      '<span class="ds-when">' + esc(day(s.date) || 'Date not stated') + (s.phase ? ' · ' + esc(s.phase) : '') + '</span>' +
      '<span>' + esc(s.note) + '</span> <a href="' + esc(s.source) + '" rel="noopener" target="_blank">' + esc(s.source_label) + '</a>').join('<br>') + '</li>';
  }).join('') + '</ol>';
}

function card(r) {
  const cur = currentStage(r);
  const bought = r.already_bought
    ? '<p class="ds-bought"><span class="cls-badge cls-bought">Already bought</span> ' + esc(r.already_bought.scope) + ': ' + esc(r.already_bought.note) + ' <span class="ds-muted">(' + (r.already_bought.basis === 'stated' ? 'stated by the source' : 'our reading of the source') + ')</span></p>'
    : '';
  return '<article class="card ds-card" id="' + esc(r.id) + '" data-stage="' + esc(cur) + '" data-watch="' + esc(r.watch) + '">' +
    '<h3>' + esc(r.name) + '</h3>' +
    '<p class="ds-muted">' + esc(r.country) + ' · ' + esc(r.owner) + ' · ' + esc(r.kind) + '</p>' +
    '<p><strong>' + esc(WATCH_LABEL[r.watch]) + '.</strong> ' + esc(r.call) + '</p>' + bought +
    '<dl class="ds-facts"><dt>Stage reached</dt><dd>' + esc(STAGE_LABEL[cur]) + '</dd>' +
    '<dt>Campus or plant MW</dt><dd>' + mwText(r) + '</dd>' +
    '<dt>Transformer MVA or units</dt><dd>' + mvaText(r) + '</dd>' +
    (r.substation ? '<dt>Substation capacity</dt><dd>' + esc(r.substation.label) + ' · <a href="' + esc(r.substation.source) + '" rel="noopener" target="_blank">source</a></dd>' : '') + '</dl>' +
    stageRow(r) +
    (r.correction ? '<p class="ds-fix">' + esc(r.correction) + '</p>' : '') +
    (r.intel_url && r.intel_url !== '/intel.html' ? '<p class="ds-muted"><a href="' + esc(r.intel_url) + '">Project record</a></p>' : '') +
    '</article>';
}

function render(data, opts) {
  const o = opts || {};
  const shown = ordered(data.records.filter(isDated));
  const active = shown.filter(isActive);
  const done = shown.filter((r) => !isActive(r));
  const s = summary(data);
  const title = 'Data-centre power projects by stage: who still needs transformers';
  const desc = 'Data-centre grid and power projects tracked stage by stage, from announced to energised, with a dated source for each stage, campus MW kept apart from transformer MVA, and a marker where the transformers are already bought.';
  const ld = { '@context': 'https://schema.org', '@graph': [
    { '@type': 'WebPage', '@id': ORIGIN + PATH + '#page', name: title, url: ORIGIN + PATH, dateModified: data.checked, description: desc, publisher: { '@type': 'Organization', name: 'TransformerPath Team', url: ORIGIN + '/' } },
    { '@type': 'ItemList', name: 'Active data-centre power projects', numberOfItems: active.length, itemListElement: active.map((r, i) => ({ '@type': 'ListItem', position: i + 1, name: r.name, url: ORIGIN + PATH + '#' + r.id })) },
    { '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'Projects', item: ORIGIN + '/projects.html' }, { '@type': 'ListItem', position: 2, name: 'Data-centre stages', item: ORIGIN + PATH }] }
  ] };
  const css = '.wrap{max-width:960px;margin:0 auto;padding:28px 16px 72px}.wrap p,.wrap li{line-height:1.6}.card{background:var(--card);border:1px solid var(--border);border-radius:12px;padding:16px 18px;margin:14px 0}' +
    '.ds-muted{color:var(--muted);font-size:.88rem}.ds-note{border-left:4px solid var(--accent);padding:10px 14px;background:var(--card);border-radius:8px}' +
    '.ds-facts{display:grid;grid-template-columns:minmax(0,210px) minmax(0,1fr);gap:6px 16px;margin:10px 0}.ds-facts dt{font-weight:700}.ds-facts dd{margin:0;overflow-wrap:anywhere}' +
    '.ds-steps{list-style:none;padding:0;margin:12px 0 0;display:grid;gap:6px}.ds-step{display:grid;grid-template-columns:minmax(0,210px) minmax(0,1fr);gap:4px 16px;padding:6px 0;border-top:1px dashed var(--border)}' +
    '.ds-step>span:not(.ds-name),.ds-step>a,.ds-step>br{grid-column:2}.ds-name{font-weight:700;grid-row:span 9}.ds-off .ds-name{color:var(--muted);font-weight:600}.ds-when{font-weight:600}' +
    '.ds-fix{font-size:.88rem;border-left:3px solid #e8c46a;padding-left:10px}.ds-bought{font-size:.92rem}' +
    '@media(max-width:600px){.ds-facts,.ds-step{grid-template-columns:1fr}.ds-step>span:not(.ds-name),.ds-step>a{grid-column:1}.ds-name{grid-row:auto}}';
  const body = '<main class="wrap" id="main">' +
    '<p><a href="/projects.html">← Grid and substation projects</a></p>' +
    '<h1>' + esc(title) + '</h1>' +
    '<p>We follow each data-centre power project through five stages: announced, grid connection confirmed, transformer tender open, awarded and energised. Every stage shows the date of the source that reports it and a link to that source.</p>' +
    '<p class="ds-note">' + s.active + ' active projects, ' + s.alreadyBought + ' with transformers already bought, ' + s.energised + ' energised and off the active list. Campus MW is the data-centre or plant load; it is not the transformer rating. Transformer MVA appears only where a source states it. No transformer tender is open on these projects today.</p>' +
    '<h2>Active projects</h2>' + active.map(card).join('') +
    (done.length ? '<h2>Energised, no longer on the active list</h2>' + done.map(card).join('') : '') +
    '<section class="card"><h2>How this list is kept</h2><ul>' +
    '<li>A stage counts only when a source reports it; the date shown is that source’s date.</li>' +
    '<li>“Already bought” is marked as stated when the source says the transformers are paid for or ordered, and as our reading when it follows from a financial close or finished construction.</li>' +
    '<li>Awarded projects are kept apart from open bids. Open bids are on the <a href="/tenders.html">tender board</a>.</li>' +
    '<li>Projects with no dated source are held back until one is found.</li></ul>' +
    '<p class="ds-muted">Checked ' + esc(day(data.checked)) + '. Prepared by the TransformerPath Team.</p></section></main>';
  return '<!DOCTYPE html>\n<html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1">\n' +
    '<title>' + esc(title) + ' | TransformerPath</title>\n<meta name="description" content="' + esc(desc) + '">\n' +
    '<link rel="canonical" href="' + ORIGIN + PATH + '">\n<meta property="og:type" content="article"><meta property="og:site_name" content="TransformerPath">\n' +
    '<meta property="og:title" content="' + esc(title) + '">\n<meta property="og:description" content="' + esc(desc) + '">\n<meta property="og:url" content="' + ORIGIN + PATH + '">\n<meta property="og:image" content="' + ORIGIN + '/brand/og-image.png">\n' +
    '<meta name="robots" content="index,follow"><link rel="stylesheet" href="/style.css?v=14"><link rel="stylesheet" href="/tp-nav.css?v=14">\n<link rel="icon" type="image/svg+xml" href="/brand/favicon.svg"><meta name="theme-color" content="#0d1b2e">\n' +
    '<style>' + css + '</style>\n<script type="application/ld+json">' + JSON.stringify(ld).replace(/</g, '\\u003c') + '</script>\n<script src="/consent.js" defer></script></head><body>\n<a class="skip-link" href="#main">Skip to content</a>\n' +
    body +
    (o.footer || '<footer><div class="container"><nav class="tp-legal" aria-label="Policies"><a href="/privacy.html">Privacy</a> <a href="/terms.html">Terms</a> <a href="/contact.html">Contact</a></nav><p style="margin:8px 0 0;color:var(--muted);font-size:.85rem">&#169; 2026 TransformerPath. All rights reserved.</p></div></footer>') +
    '\n</body></html>\n';
}

module.exports = { PATH, STAGES, currentStage, isActive, ordered, validate, summary, render };
