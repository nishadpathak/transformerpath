/* lib/meta-description.js — one rule for profile meta descriptions.
 *
 * Directory data sometimes records a placeholder ("—", "-", "n/a") or
 * nothing as the description. Emitting that verbatim gives pages a meta
 * description of "—" (63 pages in the December 2026 audit) or a bare
 * company name. A real description is used as recorded; a placeholder
 * falls back to a template built only from fields the record actually
 * has (name, category, place) — nothing invented about the company.
 */
'use strict';

function clean(s) {
  return String(s == null ? '' : s).replace(/\s+/g, ' ').trim();
}

function isPlaceholder(s) {
  const t = clean(s);
  return !t || /^[-—–_.\s]+$/.test(t) || /^(n\/?a|none|unknown|tbc|tba)$/i.test(t);
}

/* metaDescription(recorded, fallback)
 * recorded: the description on file (may be a placeholder).
 * fallback: templated string from known fields, used when recorded is a
 * placeholder or too short to describe anything (< 25 chars). */
function metaDescription(recorded, fallback, max) {
  const limit = max || 180;
  const real = clean(recorded);
  const text = (!isPlaceholder(real) && real.length >= 25) ? real : clean(fallback);
  if (text.length <= limit) return text;
  const cut = text.slice(0, limit);
  const sp = cut.lastIndexOf(' ');
  return (sp > 60 ? cut.slice(0, sp) : cut).replace(/[\s,.;:—-]+$/g, '').trim();
}

/* "Name — Category in City, Country. Unclaimed TransformerPath listing;
 * check the recorded scope and evidence before shortlisting." Parts that
 * are missing or placeholders are dropped, never guessed. */
function profileFallback(opts) {
  const o = opts || {};
  const name = clean(o.name);
  const category = isPlaceholder(o.category) ? '' : clean(o.category);
  const place = [o.city, o.country].map(clean).filter(function (p) { return p && !isPlaceholder(p); }).join(', ');
  let head = name;
  if (category) head += ' — ' + category;
  if (place) head += (category ? ' in ' : ' — ') + place;
  const tail = o.tail || 'TransformerPath directory listing; check the recorded scope and evidence before shortlisting.';
  return head ? head + '. ' + tail : tail;
}

/* Visible body copy: a placeholder description renders as nothing,
 * never as a lone "—" paragraph. */
function visibleText(s) {
  return isPlaceholder(s) ? '' : String(s).trim();
}

module.exports = {
  clean: clean,
  isPlaceholder: isPlaceholder,
  metaDescription: metaDescription,
  profileFallback: profileFallback,
  visibleText: visibleText,
};
