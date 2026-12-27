/* SEO title/meta templates (2026-12-17 brief).
 * Budgets: title 50-60 chars (60 hard max — census V4 counts >60 as a defect),
 * meta 140-155 chars (160 hard max). Every value passed in must come
 * from a sourced record; missing fields are omitted, never invented.
 * Long official names are shortened only by dropping parentheticals and
 * legal suffixes in the title — words are never sliced mid-word, and
 * the full name stays in the page H1. */
'use strict';

const BRAND = ' | TransformerPath';
const TITLE_TARGET_MAX = 60;
const TITLE_HARD_MAX = 60;
const META_TARGET_MIN = 140;
const META_TARGET_MAX = 155;
const META_HARD_MAX = 160;

function collapse(s) { return String(s || '').replace(/\s+/g, ' ').trim(); }

/* Length as written into the HTML file: esc() expands & < > so a title
 * that measures 60 in JS can measure 64 in the file. The census counts
 * file text, so every title budget below is an escaped-length budget. */
function escTitleLen(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').length;
}


function cutWord(s, max) {
  s = collapse(s);
  if (s.length <= max) return s;
  const sp = s.lastIndexOf(' ', max);
  return (sp > 0 ? s.slice(0, sp) : s.slice(0, max)).replace(/[\s,;:—–(-]+$/g, '').trim();
}

const LEGAL = { ltd: 1, limited: 1, co: 1, company: 1, inc: 1, llc: 1, gmbh: 1, ag: 1, sa: 1, srl: 1, plc: 1, corp: 1, corporation: 1, pvt: 1, private: 1, bv: 1, nv: 1, kk: 1, ab: 1, oy: 1, spa: 1, sas: 1, sarl: 1, lp: 1, llp: 1, saog: 1, as: 1, a: 1 };

/** Identifying part of a company name for a title: no parenthetical, no legal tail. */
function shortName(name) {
  let s = collapse(name).replace(/\s*\([^)]*\)/g, ' ').replace(/\s*\([^)]*$/g, ' ');
  const words = collapse(s).split(' ').filter(Boolean);
  while (words.length > 1 && LEGAL[words[words.length - 1].toLowerCase().replace(/[^a-z0-9]/g, '')]) words.pop();
  return collapse(words.join(' ')).replace(/[\s,;:—–(-]+$/g, '');
}

/** First variant inside the title target; else first inside hard max; else
 * the shortest variant, word-cut to the hard max if even that is too long.
 * All lengths are escaped lengths (see escTitleLen). */
function pickTitle(variants) {
  const list = variants.map(collapse).filter(Boolean);
  // Variants are ordered best-first (count/code/country kept); a variant at
  // the top of the 50-60 window that keeps the template field beats a
  // shorter generic one.
  const chosen = list.find(function (v) { return escTitleLen(v) >= 50 && escTitleLen(v) <= TITLE_HARD_MAX; })
    || list.find(function (v) { return escTitleLen(v) <= TITLE_TARGET_MAX; })
    || list.find(function (v) { return escTitleLen(v) <= TITLE_HARD_MAX; })
    || list.sort(function (a, b) { return escTitleLen(a) - escTitleLen(b); })[0] || '';
  if (escTitleLen(chosen) <= TITLE_HARD_MAX) return chosen;
  /* Last resort (a bare entity name longer than the whole budget): cut the
   * head at a word edge and keep the brand suffix. Never slice mid-word. */
  const hasBrand = chosen.slice(chosen.length - BRAND.length) === BRAND;
  let head = hasBrand ? chosen.slice(0, chosen.length - BRAND.length) : chosen;
  let fitted = cutWord(head, TITLE_HARD_MAX - BRAND.length) + (hasBrand ? BRAND : '');
  let guard = 0;
  while (escTitleLen(fitted) > TITLE_HARD_MAX && head.indexOf(' ') > 0 && guard++ < 12) {
    head = cutWord(head, head.lastIndexOf(' '));
    fitted = head + (hasBrand ? BRAND : '');
  }
  return escTitleLen(fitted) <= TITLE_HARD_MAX ? fitted : cutWord(chosen, TITLE_HARD_MAX);
}

/** First variant inside 140-155; else first <=155; else cut the shortest on a word. */
function pickMeta(variants) {
  const list = variants.map(collapse).filter(Boolean);
  const pads = [' Unknowns are labelled, not guessed.', ' Unknowns are labelled.', ' Source-tracked.', ' Sourced and dated.'];
  for (let i = 0; i < list.length; i++) {
    const v = list[i];
    if (v.length >= META_TARGET_MIN && v.length <= META_TARGET_MAX) return v;
    if (v.length < META_TARGET_MIN) {
      for (let j = 0; j < pads.length; j++) {
        const padded = v + pads[j];
        if (padded.length >= META_TARGET_MIN && padded.length <= META_TARGET_MAX) return padded;
      }
    }
  }
  const under = list.filter(function (v) { return v.length <= META_TARGET_MAX; })
    .sort(function (a, b) { return b.length - a.length; })[0];
  if (under && under.length >= 120) return under;
  const shortest = list.sort(function (a, b) { return a.length - b.length; })[0] || '';
  return shortest.length > META_TARGET_MAX ? cutWord(shortest, META_TARGET_MAX - 1) + '…' : (under || shortest);
}

/* Capability / component hub: "{Capability} Manufacturers ({Count} tracked) | TransformerPath" */
function capabilityCopy(label, count, noun) {
  const cap = collapse(label);
  const n = Number(count);
  const counted = Number.isFinite(n) && n > 0;
  const kind = noun || 'manufacturers';
  const title = pickTitle([
    counted ? cap + ' (' + n + ' tracked)' + BRAND : '',
    counted ? cap + ' (' + n + ')' + BRAND : '',
    cap + BRAND
  ]);
  const lower = /^[A-Z][a-z]/.test(cap) ? cap.split(' ')[0].toLowerCase() + cap.slice(cap.split(' ')[0].length) : cap;
  const description = pickMeta([
    counted ? 'Browse ' + n + ' tracked ' + lower + ' by country, sourced ratings and scope on TransformerPath. Compare suppliers or post a free RFQ.' : '',
    'Browse sourced ' + lower + ' by country, ratings and scope on TransformerPath. Compare suppliers or post a free RFQ.',
    counted ? n + ' tracked ' + lower + ' with country, sourced voltage/MVA fields and evidence grade. Not a certification or ranking.' : ''
  ]);
  return { title: title, description: description };
}

/* Company profile: "{Company} — Transformer Maker ({Country}) | TransformerPath" */
function companyCopy(name, country, prods, city) {
  const full = collapse(name).replace(/[\s,;:]+$/g, '');
  const short = (full.length <= 40 ? full : shortName(full)) || full;
  const place = collapse(country);
  const makerRoom = TITLE_TARGET_MAX - BRAND.length - (place ? place.length + 11 : 8);
  const title = pickTitle([
    place ? short + ' — Maker (' + place + ')' + BRAND : '',
    place ? short + ' — Transformer Maker (' + place + ')' + BRAND : '',
    place ? cutWord(short, Math.max(12, makerRoom)) + ' — Maker (' + place + ')' + BRAND : '',
    place ? short + ' (' + place + ')' + BRAND : '',
    short + ' Transformer Manufacturer Profile' + BRAND,
    short + ' — Transformer Maker' + BRAND,
    short + BRAND
  ]);
  const scope = collapse(prods);
  const metaName = short.length > 48 ? cutWord(short, 48) : short;
  const town = collapse(city);
  const description = pickMeta([
    place ? 'Sourced profile for ' + metaName + ' in ' + place + ', covering tracked transformer scope, grid context and tenders on TransformerPath. Unknowns labelled.' : '',
    place ? 'Sourced profile for ' + metaName + ' in ' + place + ', covering tracked transformer scope, grid context and tenders on TransformerPath.' : '',
    place && scope ? 'Sourced profile for ' + metaName + ' in ' + place + ', listed for ' + scope + (town ? ' in ' + town : '') + '. Only sourced census fields are shown.' : '',
    scope ? 'Sourced profile for ' + metaName + ', listed for ' + scope + '. Tracked scope, grid context and tenders on TransformerPath; unknowns are labelled.' : '',
    'Sourced profile for ' + metaName + ' on TransformerPath, covering tracked transformer scope and grid context. Only sourced census fields are shown.'
  ]);
  return { title: title, description: description };
}

/* Tender / award detail: "{Country}: {Rating/Scope} Transformer {Tender/Award} | TransformerPath" */
function tenderCopy(rec) {
  const countryFull = collapse(rec.country || rec.region);
  const country = { 'United Arab Emirates': 'UAE', 'United States': 'USA', 'United Kingdom': 'UK' }[countryFull] || countryFull;
  const kind = rec.status === 'AWARDED' ? 'Award' : 'Tender';
  const rating = collapse(rec.rating || rec.voltage);
  const product = collapse(rec.product);
  let scope = rating || product;
  if (/^(n\/a|-|unknown)$/i.test(scope)) scope = '';
  const rawTitle = collapse(rec.title);
  if (scope && rawTitle) {
    // Keep same-rating tenders distinct with the project words from the title.
    const stop = { transformer: 1, tender: 1, project: 1, transmission: 1, line: 1, kv: 1, mva: 1 };
    const words = rawTitle.replace(/[()]/g, ' ').split(' ').filter(function (w) {
      const k = w.toLowerCase().replace(/[^a-z0-9]/g, '');
      return k && !stop[k] && scope.toLowerCase().indexOf(k) === -1 && countryFull.toLowerCase().indexOf(k) === -1;
    });
    if (words.length) scope = scope + ' ' + words.slice(0, 3).join(' ');
  }
  if (!scope) scope = rawTitle;
  // Avoid "Transformer Transformer": scope may already carry the word.
  const scopePhrase = /transformer/i.test(scope) ? scope : scope + ' Transformer';
  const head = (country ? country + ': ' : '') + scopePhrase + ' ' + kind;
  let title = head + BRAND;
  if (title.length > TITLE_TARGET_MAX) {
    const room = TITLE_TARGET_MAX - BRAND.length - (country ? country.length + 2 : 0) - kind.length - 1;
    const trimmed = /transformer/i.test(scope)
      ? cutWord(scopePhrase, Math.max(12, room))
      : cutWord(scope, Math.max(8, room - 12)) + ' Transformer';
    title = (country ? country + ': ' : '') + trimmed + ' ' + kind + BRAND;
  }
  if (title.length < 50 && rawTitle && scope !== rawTitle) {
    const longer = (country ? country + ': ' : '') + cutWord(rawTitle, 44) + ' ' + kind + BRAND;
    if (longer.length <= TITLE_TARGET_MAX) title = longer;
  }
  const buyer = collapse(rec.buyer || rec.utility);
  const scopeGrade = collapse(rec.transformer_scope).toLowerCase();
  const deadline = /^\d{4}-\d{2}-\d{2}$/.test(rec.deadline || '') ? rec.deadline : '';
  const subject = cutWord(rawTitle, 70);
  const description = pickMeta([
    (buyer ? buyer + ' ' : '') + kind.toLowerCase() + ' in ' + (country || 'the register') + ': ' + cutWord(rawTitle, 48) + '. Scope status' + (scopeGrade ? ' ' + scopeGrade : '') + (deadline && kind !== 'Award' ? ', bid deadline ' + deadline : '') + '. On TransformerPath.',
    (buyer ? buyer + ' ' : '') + kind.toLowerCase() + ' for ' + subject + (country ? ' in ' + country : '') + '. ' +
      (kind === 'Award' ? 'Check award and scope status' : 'Check bid deadline' + (deadline ? ' (' + deadline + ')' : '') + ' and scope status') +
      (scopeGrade ? ' — transformer scope ' + scopeGrade : '') + ' — on TransformerPath.',
    subject + (country ? ' — ' + country : '') + ' procurement record on TransformerPath. Status ' + collapse(rec.statusLabel || rec.status) +
      (scopeGrade ? ', transformer scope ' + scopeGrade : '') + '. Source-tracked.'
  ]);
  return { title: title, description: description };
}

/* Country / category tender hub: "{Country/Scope} Transformer Tenders & Awards | TransformerPath" */
function tenderHubCopy(label, count) {
  const name = collapse(label);
  const n = Number(count);
  const counted = Number.isFinite(n) && n > 0;
  const title = pickTitle([
    name + ' Transformer Tenders & Awards' + BRAND,
    counted ? name + ' Tenders & Awards (' + n + ')' + BRAND : '',
    name + ' Tenders & Awards' + BRAND
  ]);
  const description = pickMeta([
    'Track open and awarded transformer tenders in ' + name + ' with rating, deadline and scope transparency — confirmed, inferred or unknown — on TransformerPath.',
    'Track open and awarded transformer tenders in ' + name + ' with rating, deadline and scope transparency on TransformerPath.',
    counted ? n + ' sourced ' + name.toLowerCase() + ' tender and award records with country, status, scope grade, deadline and source on TransformerPath.' : ''
  ]);
  return { title: title, description: description };
}

/* Country market hub: "{Country} Transformer Market, Grids & Tenders | TransformerPath" */
function marketCopy(country) {
  const name = collapse(country);
  const title = pickTitle([
    name + ' Transformer Market, Grids & Tenders' + BRAND,
    name + ' Transformer Market & Tenders' + BRAND,
    name + ' Transformer Market' + BRAND
  ]);
  const description = pickMeta([
    'Explore ' + name + ' grid operators, voltage and frequency context, tracked transformer makers, active tenders and events on TransformerPath.',
    name + ' transformer market on TransformerPath: grid operators, tracked manufacturers, tenders, projects and industry events, sourced and dated.'
  ]);
  return { title: title, description: description };
}

/* IEC / IEEE guide: "{Topic} ({IEC/IEEE Code}): Transformer Guide | TransformerPath" */
function guideCopy(topic, code, codes) {
  const name = collapse(topic);
  const designation = collapse(code);
  const title = pickTitle([
    designation ? name + ' (' + designation + '): Transformer Guide' + BRAND : '',
    designation ? name + ' (' + designation + '): Guide' + BRAND : '',
    name + ': Transformer Guide' + BRAND,
    designation ? name + ' (' + designation + ')' + BRAND : '',
    name + BRAND
  ]);
  const all = collapse(codes || designation);
  const description = pickMeta([
    'Practical guide to ' + name.toLowerCase() + (all ? ' under ' + all : '') + ' for power transformers — key checks, limits and spec takeaways on TransformerPath.',
    'Practical guide to ' + name.toLowerCase() + (designation ? ' (' + designation + ')' : '') + ' for power transformers: key checks, limits and spec takeaways.',
    name + ' explained for transformer engineers' + (all ? ' (' + all + ')' : '') + ': practical checks, limits, pitfalls and spec takeaways on TransformerPath.'
  ]);
  return { title: title, description: description };
}

/* Intel item: the register headline is a full news sentence (source median
 * 123 chars, max 245) and was exempt from the title budget, so SERPs showed
 * a mid-sentence cut with the entity often behind the truncation point.
 * Budget it like every other template: keep the headline's own words, cut
 * only at a clause boundary (em dash / colon / semicolon) or a word edge,
 * and never invent wording. The full headline stays in the page H1. */
function intelCopy(headline) {
  const full = collapse(headline);
  if (!full) return { title: '', description: '' };
  const room = TITLE_TARGET_MAX - BRAND.length; // headline room inside 62
  const variants = [full + BRAND];
  const clause = full.search(/\s[—–:;]\s/);
  if (clause >= 24) variants.push(full.slice(0, clause).replace(/[\s,;:—–-]+$/g, '') + BRAND);
  /* Brandless long cut: headlines that share a long generic prefix (the
   * "General substation, not transformer-specific:" wire briefs, paired
   * tender notices) truncate to identical branded titles at the standard
   * room, and check-seo fails the build on duplicate titles. A cut at the
   * hard max keeps the distinguishing words (the named buyer/company sits
   * past the branded room); at this length the brand suffix no longer
   * fits, which check-seo's own brand rule accepts (>47 chars). */
  variants.push(cutWord(full, TITLE_HARD_MAX));
  variants.push(cutWord(full, room) + BRAND);
  variants.push(cutWord(full, Math.max(24, room - 12)) + BRAND);
  return { title: pickTitle(variants), description: '' };
}

/* Directory listing pages outside the manufacturer census (utilities,
 * laboratories, services, EPC, logistics, machinery, suppliers): their
 * generator titles are short generics ("— Utility listing",
 * "— Unclaimed laboratory listing") that spend none of the 50-62 char
 * budget on what the company does or where. Role + place + sourced scope
 * only; missing fields are omitted, never invented. */
function listingCopy(name, role, place, scope) {
  const full = collapse(name).replace(/[\s,;:]+$/g, '');
  const short = (full.length <= 40 ? full : shortName(full)) || full;
  const r = collapse(role);
  const p = collapse(place);
  const title = pickTitle([
    p && r ? short + ' — ' + r + ' (' + p + ')' + BRAND : '',
    p && r ? short + ' — ' + r + ' in ' + p + BRAND : '',
    r ? short + ' — ' + r + BRAND : '',
    short + ' — Company listing' + BRAND,
    short + BRAND
  ]);
  const metaName = short.length > 48 ? cutWord(short, 48) : short;
  const s = collapse(scope);
  const description = pickMeta([
    p && r ? 'Sourced profile for ' + metaName + ', a ' + r.toLowerCase() + (p ? ' in ' + p : '') + ', on TransformerPath. Only sourced fields are shown; unknowns are labelled.' : '',
    r ? 'Sourced profile for ' + metaName + ', listed as a ' + r.toLowerCase() + ' on TransformerPath, with tracked scope and directory context. Unknowns are labelled, not guessed.' : '',
    p && s ? 'Sourced profile for ' + metaName + ' in ' + p + ', listed for ' + s + '. Only sourced census fields are shown on TransformerPath.' : '',
    'Sourced profile for ' + metaName + ' on TransformerPath, covering tracked scope and directory context. Only sourced fields are shown.'
  ]);
  return { title: title, description: description };
}

module.exports = {
  BRAND: BRAND,
  TITLE_TARGET_MAX: TITLE_TARGET_MAX,
  TITLE_HARD_MAX: TITLE_HARD_MAX,
  META_TARGET_MIN: META_TARGET_MIN,
  META_TARGET_MAX: META_TARGET_MAX,
  META_HARD_MAX: META_HARD_MAX,
  shortName: shortName,
  capabilityCopy: capabilityCopy,
  companyCopy: companyCopy,
  intelCopy: intelCopy,
  listingCopy: listingCopy,
  tenderCopy: tenderCopy,
  tenderHubCopy: tenderHubCopy,
  marketCopy: marketCopy,
  guideCopy: guideCopy
};
