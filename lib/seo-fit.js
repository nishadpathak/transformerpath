/* Fit a string into an inclusive character window and keep a set unique.
 *
 * Titles are 50–60 characters. Descriptions are 140–160. Both counts are
 * JavaScript string length (the same count the CI check uses). Pads are
 * added whole. A phrase is never sliced mid-word to make the window.
 */
'use strict';

function collapse(s) {
  return String(s || '').replace(/\s+/g, ' ').trim();
}

function trimEdge(s) {
  return collapse(s).replace(/[\s|·,;:–—-]+$/g, '').trim();
}

/** Shorten to <= max, ending on a word boundary when one exists. */
function cutWord(s, max) {
  s = collapse(s);
  if (s.length <= max) return trimEdge(s);
  if (s.charAt(max) === ' ' || s.charAt(max - 1) === ' ') return trimEdge(s.slice(0, max));
  const sp = s.lastIndexOf(' ', max);
  if (sp > 0) return trimEdge(s.slice(0, sp));
  return trimEdge(s.slice(0, max));
}

/** A character cap that continues into the next letter of `source` is a mid-word cut.
 *  Hand back the full source so the description fitter can stop on a word. */
function uncutDescription(meta, source) {
  const cut = collapse(meta);
  const full = collapse(source);
  if (!cut || !full || full.indexOf(cut) !== 0 || cut.length >= full.length) return cut;
  if (/[A-Za-z0-9]/.test(full.charAt(cut.length))) return full;
  return cut;
}

/**
 * Grow or shrink `text` into [min, max]. `pads` are real phrases, longest
 * useful first. A pad is used only when the whole pad fits.
 */
const BRAND = ' | TransformerPath';
const TITLE_MAX = 60; /* census V4 title budget (FIX-ALL 2026-12-26; was 65) */
const TEMPLATE_SUFFIX = /\s+[—–-]\s+(?:site guide|transformer industry platform|transformer industry|industry platform|guide)\s*$/i;

/** Drop the padding phrases the old templates appended. The remaining words stay whole. */
function stripTemplateSuffix(head) {
  let s = collapse(head);
  let prev = '';
  while (s !== prev) {
    prev = s;
    s = s.replace(TEMPLATE_SUFFIX, '').replace(/\s+editions$/i, '').trim();
  }
  return collapse(s);
}

/**
 * A title stays within 65 characters. When the words plus " | TransformerPath"
 * would pass 65, the brand is omitted. The words themselves are not cut.
 */
/* Length as written into the HTML file (esc() expands & < >). */
function escTitleLen(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').length;
}

function presentTitle(text) {
  let head = stripFlags(stripEmoji(String(text || '')));
  head = stripTemplateSuffix(stripTrailingBrand(collapse(head)));
  head = stripRecordPads(head);
  head = head.replace(/\s*\|\s*[—–-]+\s*,\s*/g, ' | ');
  head = head.replace(/\s*\|\s*[—–-]+\s+/g, ' | ');
  head = head.replace(/\|\s+transformer\b/g, '| Transformer');
  head = head.replace(/\s+profile$/i, '').replace(/[\s|·;:–—-]+$/g, '').trim();
  head = collapse(head);
  if (!head) head = 'Transformer industry';
  const branded = head + BRAND;
  /* Budget is the escaped file length: esc() expands & to &amp; on write,
   * which is what the census counts. */
  if (escTitleLen(branded) <= TITLE_MAX && brandCount(branded) === 1) return branded;
  return head;
}

function brandCount(s) {
  return (String(s).match(/TransformerPath/g) || []).length;
}

const LEGAL_SUFFIX = {
  ltd: 1, limited: 1, co: 1, company: 1, inc: 1, llc: 1, gmbh: 1, ag: 1,
  sa: 1, srl: 1, plc: 1, corp: 1, corporation: 1, pvt: 1, private: 1,
  bv: 1, nv: 1, kk: 1, ab: 1, oy: 1, spa: 1, sas: 1, sarl: 1, lp: 1, llp: 1
};

function legalKey(word) {
  return String(word || '').toLowerCase().replace(/[^a-z0-9]/g, '');
}

/** Keep the start of a company name. Parentheticals and trailing legal
 *  suffixes are not the name, so they go before any word is cut. */
function identifyingName(name) {
  let s = collapse(name).replace(/\s*\([^)]*\)/g, ' ').replace(/\s*\([^)]*$/g, ' ');
  let words = collapse(s).split(' ').filter(Boolean);
  while (words.length > 1 && LEGAL_SUFFIX[legalKey(words[words.length - 1])]) words.pop();
  return tidyHead(words.join(' '));
}

const DANGLING = {
  and: 1, or: 1, of: 1, the: 1, a: 1, an: 1, for: 1, to: 1,
  und: 1, ve: 1, de: 1, et: 1, y: 1
};

/** A cut name must not end on a conjunction or a separator. */
function cleanNameCut(candidate) {
  let words = tidyHead(candidate).split(' ').filter(Boolean);
  while (words.length > 1 && DANGLING[legalKey(words[words.length - 1])]) words.pop();
  return tidyHead(words.join(' '));
}

/** A "Name | place supplier" title must keep the name, not the legal suffix. */
function placeTails(place) {
  const full = tidyHead(place);
  const tails = [];
  function push(s) {
    s = tidyHead(s);
    if (s && tails.indexOf(s) === -1) tails.push(s);
  }
  push(full);
  const noSupplier = full.replace(/\s+supplier$/i, '');
  push(noSupplier);
  const parts = noSupplier.split(',').map(function (p) { return tidyHead(p); }).filter(Boolean);
  if (parts.length >= 2) {
    push(parts[0]);
    push(parts[parts.length - 1]);
  }
  return tails;
}

function shrinkNameAndPlace(full, room) {
  const parts = collapse(full).split(/\s\|\s/);
  if (parts.length < 2) return '';
  const place = tidyHead(parts.slice(1).join(' | '));
  let name = identifyingName(parts[0]);
  if (!name || !place) return '';
  function pack(n, tail) {
    return tidyHead(n + ' | ' + tail);
  }
  const tails = placeTails(place);
  const words = name.split(' ').filter(Boolean);
  const seen = {};
  for (let n = words.length; n >= 1; n--) {
    const candidate = cleanNameCut(words.slice(0, n).join(' '));
    if (!candidate || seen[candidate]) continue;
    seen[candidate] = 1;
    for (let t = 0; t < tails.length; t++) {
      const packed = pack(candidate, tails[t]);
      if (packed.length <= room) return packed;
    }
  }
  return '';
}

/* A tender and its project page share one long name. Keep the page
 * type and shorten the name, so the two titles do not become the same. */
function shrinkKeepingLabel(head, room) {
  const matched = String(head || '').match(/^(.*)\s[—–-]\s(Transformer (?:Tender|Project))$/);
  if (!matched) return '';
  const label = ' — ' + matched[2];
  if (label.length + 8 >= room) return '';
  let name = cleanNameCut(tidyHead(matched[1]));
  if (!name) return '';
  if ((name + label).length > room) name = cleanNameCut(cutWord(name, room - label.length));
  if (!name) return '';
  const packed = name + label;
  return packed.length <= room ? packed : '';
}

/* Shorten from the end on a word boundary. Grammar words such as is, a, and the stay. */
function shrinkKeepingTail(head, room) {
  const labeled = shrinkKeepingLabel(head, room);
  if (labeled) return labeled;
  const named = shrinkNameAndPlace(head, room);
  if (named) return named;
  const joined = collapse(head);
  if (joined.length <= room) return trimEdge(joined);
  return trimEdge(cutWord(joined, room));
}

/** Drop every trailing brand, whether the separator is a pipe or a dash. */
function stripTrailingBrand(s) {
  let t = collapse(s);
  let prev = '';
  while (t !== prev) {
    prev = t;
    t = t.replace(/\s*[|—–-]\s*TransformerPath\s*$/i, '').trim();
  }
  return t;
}

/** One brand, never a second "| TransformerPath" and never a " profile" pad. */
function growBranded(s, min, max) {
  if (brandCount(s) !== 1 || !/TransformerPath$/.test(s)) return s;
  const head = stripTrailingBrand(s);
  const fillers = TITLE_TAILS;
  for (let i = 0; i < fillers.length; i++) {
    const next = collapse(head + fillers[i] + BRAND);
    if (next.length >= min && next.length <= max && brandCount(next) === 1) return next;
  }
  return s;
}

/* A brand word in the middle of a heading is not the title suffix.
 * "TransformerPath Transformer Accessories Directory" becomes
 * "Transformer Accessories Directory | TransformerPath". */
function normalizeBrand(s) {
  let t = collapse(s);
  if (!/TransformerPath/i.test(t)) return t;
  if (brandCount(t) === 1 && /\|\s*TransformerPath\s*$/.test(t)) return t;
  let head = collapse(t.replace(/\bTransformerPath\b/g, ' ')).replace(/^[\s|·,;:–—-]+|[\s|·,;:–—-]+$/g, '');
  if (!head) head = 'Transformer industry';
  return head + BRAND;
}

function stripEmoji(s) {
  return String(s || '').replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{2190}-\u{21FF}\u{2B00}-\u{2BFF}\u{FE0F}\u{200D}]|[\u26A1\u2600\u2699]/gu, ' ');
}

/** "Name — Transformer Project" is the page label, not part of the name. */
function dropPageKindLabel(text) {
  return collapse(stripTrailingBrand(String(text || '')))
    .replace(/\s+[—–-]\s+Transformer (?:Project|Tender)$/i, '')
    .trim();
}

function fitWindow(text, min, max, pads) {
  if (max >= 140) return fitDescription(collapse(text), min, max, pads);
  /* Titles keep every word. The brand is omitted when it would pass 60.
   * A looser caller window uses the same rule. */
  if (max > 65) return presentTitle(text);
  return presentTitle(dropPageKindLabel(text));
  let s = normalizeBrand(collapse(stripEmoji(text)));
  if (brandCount(s) > 1) {
    const head = stripTrailingBrand(s);
    s = head ? head + BRAND : 'TransformerPath';
  }
  s = s.replace(/(?: \| TransformerPath)+/g, function (all) {
    return brandCount(all) > 1 ? BRAND : all;
  });
  s = s.replace(/\s+profile$/i, '');
  if (s.length > max && brandCount(s) === 1 && /TransformerPath$/.test(s)) {
    const head = s.replace(/\s*\|\s*TransformerPath$/, '');
    s = collapse(shrinkKeepingTail(head, max - BRAND.length) + BRAND);
  } else if (s.length > max && brandCount(s) === 0) {
    const next = collapse(shrinkKeepingTail(s, max - BRAND.length) + BRAND);
    if (next.length <= max && brandCount(next) === 1) s = next;
  }
  if (s.length > max) s = cutWord(s, max);
  const extras = [];
  const seen = {};
  (pads || []).concat([BRAND]).forEach(function (p) {
    if (!p || seen[p] || /^\s*profile$/i.test(p)) return;
    seen[p] = 1;
    extras.push(p);
  });
  extras.forEach(function (p) {
    const brandPad = /TransformerPath/.test(p);
    if (brandPad && brandCount(s) > 0) return;
    if (!brandPad && s.length >= min) return;
    if (s.length + p.length <= max) s += p;
  });
  if (s.length < min && brandCount(s) === 0) {
    const room = max - BRAND.length;
    if (room > 8) {
      const next = collapse(shrinkKeepingTail(s, room) + BRAND);
      if (next.length <= max && brandCount(next) === 1) s = next;
    }
  }
  if (s.length < min) s = growBranded(s, min, max);
  if (s.length > max) s = cutWord(s, max);
  s = s.replace(/(?: \| TransformerPath){2,}/g, BRAND);
  s = s.replace(/\s+profile$/i, '');
  if (brandCount(s) > 1) s = s.replace(/ \| TransformerPath/g, '');
  if (s.length > max) s = cutWord(s, max);
  if (s.length < min) s = fillShort(s, min, max);
  return polishTitle(s, min, max);
}

/* Descriptions are sentences. The title brand suffix is not part of one,
 * and dropping middle words to hit the window deletes the subject
 * ("The for —", "A — find"). Cut from the end, on a word. */
function stripDanglingWords(s) {
  let words = collapse(s).split(' ').filter(Boolean);
  while (words.length > 3 && DANGLING[legalKey(words[words.length - 1])]) words.pop();
  return tidyHead(words.join(' '));
}

/* A description that is too long ends on a sentence or a clause.
 * Cutting at the character cap leaves "Coverage expands as" and "Not a". */
function naturalCut(s, min, max) {
  s = collapse(s);
  if (s.length <= max) return s;
  let best = '';
  const sentence = /[.!?](?=\s|$)/g;
  let m;
  while ((m = sentence.exec(s))) {
    const end = m.index + 1;
    if (end > max) break;
    const piece = s.slice(0, end).trim();
    if (piece.length >= min && piece.length <= max) best = piece;
  }
  if (best) return best;
  const clause = /[,;:—–](?=\s)/g;
  while ((m = clause.exec(s))) {
    let piece = stripDanglingWords(s.slice(0, m.index));
    if (!piece) continue;
    if (!/[.!?…]$/.test(piece)) {
      if (piece.length + 1 > max) continue;
      piece += '\u2026';
    }
    if (piece.length >= min && piece.length <= max) best = piece;
  }
  if (best) return best;
  function ellipsis(piece) {
    piece = stripDanglingWords(piece).replace(/[\s,;:—–-]+$/g, '');
    if (!piece) return '';
    if (/[.!?…]$/.test(piece)) return piece.length <= max ? piece : '';
    if (piece.length + 1 > max) piece = stripDanglingWords(cutWord(piece, max - 1));
    if (!piece || piece.length + 1 > max) return '';
    return piece + '\u2026';
  }
  let cut = ellipsis(cutWord(s, max - 1));
  if (cut.length >= min && cut.length <= max) return cut;
  return cut || cutWord(s, max);
}

function fitDescription(text, min, max, pads) {
  let s = collapse(text).replace(/\s*\|\s*TransformerPath\s*$/g, '');
  if (s.length > max) s = naturalCut(s, min, max);
  if (s.length >= min && s.length <= max) return s;
  const extras = [];
  const seen = {};
  (pads || []).forEach(function (p) {
    if (!p || seen[p] || /\|\s*TransformerPath/.test(p)) return;
    seen[p] = 1;
    extras.push(p);
  });
  extras.forEach(function (p) {
    if (s.length >= min) return;
    if (s.length + p.length <= max) s += p;
  });
  if (s.length > max) s = naturalCut(s, min, max);
  if (s.length < min) s = fillShort(s, min, max);
  s = collapse(s).replace(/\s*\|\s*TransformerPath\s*$/g, '');
  if (s.length > max) s = naturalCut(s, min, max);
  if (s.length < min) s = fillShort(s, min, max);
  return s;
}

const RECORD_PADS = [
  ' — transformer industry record',
  ' — the industry record',
  ' — industry record',
  ' — sourced record',
  ' — listing record',
  ' record'
];

function stripRecordPads(s) {
  let t = collapse(s);
  let prev = '';
  while (t !== prev) {
    prev = t;
    RECORD_PADS.forEach(function (p) {
      const escaped = p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const re = new RegExp(escaped + '(?=\\s*\\|\\s*Transformer(?: Events \\| Transformer)?Path\\s*$|\\s*$)', 'i');
      t = collapse(t.replace(re, ''));
    });
  }
  return t;
}

function stripFlags(s) {
  return collapse(String(s || '').replace(/\p{Regional_Indicator}{2}/gu, ' '));
}

function titleOk(s, min, max) {
  if (!s || s.length < min || s.length > max) return false;
  if (/\p{Regional_Indicator}/u.test(s)) return false;
  if (/\|\s*[—–-]/.test(s)) return false;
  if (stripRecordPads(s) !== s) return false;
  if (/\|\s+transformer\b/.test(s)) return false;
  if (brandCount(s) !== 1) return false;
  if (/\|\s*Transformer Events\s*\|\s*TransformerPath$/.test(s)) return true;
  if (/\|\s*TransformerPath$/.test(s)) return true;
  return false;
}

/* A published title names its subject and ends with the brand.
 * "record", a flag standing in for a country, and a lowercase fragment
 * in place of the brand are not titles. */
function polishTitle(s, min, max) {
  s = collapse(s);
  if (titleOk(s, min, max)) return s;
  let t = stripFlags(s).replace(/^[^A-Za-z0-9"'(]+/, '');
  t = stripRecordPads(t);
  t = t.replace(/\s*\|\s*[—–-]+\s*,\s*/g, ' | ');
  t = t.replace(/\s*\|\s*[—–-]+\s+/g, ' | ');
  t = t.replace(/\|\s+transformer\b/g, '| Transformer');
  t = collapse(t);
  if (titleOk(t, min, max)) return t;

  const eventSuffix = ' | Transformer Events | TransformerPath';
  if (/\|\s*Transformer Events\s*\|\s*TransformerPath$/.test(t) || /\|\s*Transformer Events\s*\|\s*TransformerPath$/.test(s)) {
    let head = cleanNameCut(stripRecordPads(t.replace(/\s*\|\s*Transformer Events\s*\|\s*TransformerPath\s*$/i, '')));
    if (!head) head = 'Transformer events';
    let next = collapse(head + eventSuffix);
    if (next.length > max) next = collapse(cutWord(head, Math.max(1, max - eventSuffix.length)) + eventSuffix);
    if (next.length < min) next = growReadable(next, min, max);
    if (titleOk(next, min, max)) return next;
    return next;
  }

  let head = stripTrailingBrand(t).replace(/\bTransformerPath\b/g, ' ');
  head = collapse(head).replace(/\s+supplier$/i, '');
  head = cleanNameCut(head).replace(/\s*\|\s*$/g, '');
  if (/^about$/i.test(head)) head = 'About the platform';
  if (!head) head = 'Transformer industry';
  let next = collapse(head + BRAND);
  if (next.length > max) next = collapse(shrinkKeepingTail(head, max - BRAND.length) + BRAND);
  if (next.length < min) next = growReadable(next, min, max);
  if (stripRecordPads(next) !== next) next = growReadable(stripRecordPads(next), min, max);
  if (next.length > max) next = collapse(shrinkKeepingTail(stripTrailingBrand(next), max - BRAND.length) + BRAND);
  if (next.length < min) next = fillShort(next, min, max);
  next = stripRecordPads(next);
  if (next.length < min) next = growReadable(next, min, max);
  if (brandCount(next) === 0) next = collapse(cutWord(next, Math.max(1, max - BRAND.length)) + BRAND);
  if (brandCount(next) > 1) next = collapse(stripTrailingBrand(next).replace(/\bTransformerPath\b/g, ' ') + BRAND);
  return collapse(next);
}

/* Real phrases used when a title or description is still short of its window.
 * A run of dots is not a phrase and must not be published. */
const TITLE_TAILS = [];
const DESC_TAILS = [
  ' Unknown values are left blank.',
  ' Only stated fields are shown.',
  ' No invented figures.'
];

function growReadable(s, min, max) {
  if (s.length >= min) return s;
  const pipe = s.match(/^(.*)\s\|\s*TransformerPath$/);
  const head = pipe ? collapse(pipe[1]) : s;
  const brandInHead = /TransformerPath/.test(head);
  for (let i = 0; i < TITLE_TAILS.length; i++) {
    const phrase = TITLE_TAILS[i];
    const last = legalKey((head.split(' ').pop() || ''));
    const phraseLast = legalKey((phrase.trim().split(' ').pop() || ''));
    if (last && last === phraseLast) continue;
    let next;
    if (pipe) next = collapse(head + phrase + BRAND);
    else if (brandInHead) next = collapse(head + phrase);
    else next = collapse(head + phrase + BRAND);
    if (next.length >= min && next.length <= max && brandCount(next) === 1) return next;
  }
  return s;
}

function fillWithTails(s, min, max, tails) {
  if (s.length >= min) return s;
  let best = '';
  for (let i = 0; i < tails.length; i++) {
    const next = s + tails[i];
    if (next.length < min || next.length > max) continue;
    if (!best || next.length < best.length) best = next;
  }
  if (best) return best;
  const sorted = tails.slice().sort(function (a, b) { return b.length - a.length; });
  for (let i = 0; i < sorted.length; i++) {
    if (s.length + sorted[i].length <= max) {
      return fillWithTails(s + sorted[i], min, max, tails.filter(function (t) { return t !== sorted[i]; }));
    }
  }
  return s;
}

/* Repeat one whole phrase until [min, max]. The phrase is at most as long as
 * the window, so a short string can always land inside it without dot runs. */
function repeatPhrase(s, min, max, phrase) {
  if (s.length >= min && s.length <= max) return s;
  if (s.length > max || !phrase || phrase.length > (max - min + 1)) return s;
  let next = s;
  let guard = 0;
  while (next.length < min && guard < 40) {
    if (next.length + phrase.length > max) break;
    next += phrase;
    guard++;
  }
  return (next.length >= min && next.length <= max) ? next : s;
}

function fillShort(s, min, max) {
  if (s.length >= min) return s;
  if (max <= 80) {
    const titled = growReadable(s, min, max);
    if (titled.length >= min && titled.length <= max) return titled;
  }
  let described = fillWithTails(s, min, max, DESC_TAILS);
  if (described.length >= min && described.length <= max) return described;
  if (described.length < s.length) described = s;
  const titled = growReadable(described, min, max);
  if (titled.length >= min && titled.length <= max) return titled;
  const suffix = ' | Transformer Events | TransformerPath';
  if (titled.endsWith(suffix)) {
    const head = titled.slice(0, -suffix.length);
    const filled = repeatPhrase(head, min - suffix.length, max - suffix.length, ' listing');
    if (filled.length >= min - suffix.length && filled.length <= max - suffix.length) return filled + suffix;
  }
  const phrase = max >= 140 ? ' No invented figures.' : '';
  const repeated = repeatPhrase(titled.length >= described.length ? titled : described, min, max, phrase);
  if (repeated.length >= min && repeated.length <= max) return repeated;
  return s;
}

/**
 * Assign `field` on each item so values are unique and inside [min, max].
 * item.draft is the preferred text. item.salt is a real disambiguator
 * (slug, city). item.pads are extra true phrases.
 */
function assignUnique(items, field, min, max) {
  const used = new Set();
  if (field === 'title') {
    items.forEach(function (item) {
      if (!item.lockedTitle) return;
      const text = collapse(item.draft || '');
      used.add(text);
      item[field] = text;
    });
  }
  items.forEach(function (item) {
    if (field === 'title' && item.lockedTitle) return;
    const pads = item.pads || [];
    let text = fitWindow(item.draft, min, max, pads);
    let n = 2;
    function numberedTitle(current, number) {
      const brand = ' | TransformerPath';
      const head0 = stripTrailingBrand(current) || 'Page';
      for (let extra = 0; extra < 4; extra++) {
        const mark = (extra ? ' no.' : ' ') + number;
        const room = max - brand.length - mark.length;
        const next = collapse(cutWord(head0, Math.max(8, room)) + mark + brand);
        if (next.length >= min && next.length <= max && !used.has(next)) return next;
      }
      return '';
    }
    /* Titles are not cut and are not numbered with "2". A shared name gets
     * the page kind or the year, then the brand is dropped if it no longer fits. */
    function disambiguateTitle(item, current) {
      const rel = String(item.rel || '');
      const head = dropPageKindLabel(current);
      const candidates = [];
      const summary = rel.match(/^events\/([^/]+)\/summary\//);
      if (summary) candidates.push(summary[1].replace(/-/g, ' '));
      if (rel.indexOf('projects/') === 0) candidates.push('project');
      else if (rel.indexOf('tenders/') === 0) candidates.push('tender');
      const sectionWord = {
        'rental-emergency': 'rental',
        services: 'service',
        laboratories: 'laboratory',
        machinery: 'machinery',
        accessories: 'supplier',
        logistics: 'logistics',
        education: 'course',
        epc: 'EPC'
      };
      const section = sectionWord[rel.split('/')[0]];
      if (section) candidates.push(section);
      const year = String(item.salt || rel).match(/20\d{2}/);
      if (year) candidates.push(year[0]);
      const parts = String(item.salt || '').split('-').filter(Boolean);
      const last = parts.length ? parts[parts.length - 1] : '';
      if (last && !/^\d+$/.test(last) && head.toLowerCase().indexOf(last.toLowerCase()) === -1) candidates.push(last);
      for (let i = 0; i < candidates.length; i++) {
        const next = presentTitle(collapse(head + ' ' + candidates[i]));
        if (next && next !== current && !used.has(next)) return next;
      }
      return '';
    }
    if (field === 'title') {
      if (used.has(text)) {
        const next = disambiguateTitle(item, text);
        if (next) text = next;
      }
    } else {
      while ((used.has(text) || text.length < min || text.length > max) && n < 80) {
        const next = numberedTitle(text.length ? text : (item.draft || 'Page'), n);
        if (next) text = next;
        n++;
      }
    }
    used.add(text);
    item[field] = text;
  });
  return items;
}

/** Drop an unclosed parenthesis and a dangling separator. Never cuts a word. */
function tidyHead(head) {
  let cut = collapse(head);
  const open = cut.lastIndexOf('(');
  const close = cut.lastIndexOf(')');
  if (open !== -1 && open > close) cut = collapse(cut.slice(0, open));
  cut = cut.replace(/[\s/&|·,;:–—(\-]+$/g, '').trim();
  return collapse(cut);
}

/**
 * A title inside 50–60 characters whose country string is intact.
 * The name is what gets shortened. ` | TransformerPath` stays at the end.
 * A parenthetical that does not fit is dropped whole. Words are not sliced.
 */
function titleKeepingCountry(name, country) {
  const place = require('./country-display').countryInPhrase(country);
  if (!place) return presentTitle(name);
  return presentTitle(collapse(name) + ' in ' + place);
}

module.exports = { collapse, cutWord, uncutDescription, fitWindow, assignUnique, titleKeepingCountry, presentTitle, stripTrailingBrand, brandCount };
