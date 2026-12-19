'use strict';
/* Plain-language supplier search for European transformer makers.
 *
 * A buyer types a question such as "132/33 kV, 50 MVA, European
 * manufacturers". parse() reads the highest voltage in kV and the power in
 * MVA (kVA is converted). match() sorts makers into three groups:
 *
 *   matches  - a published source covers both values (a documented delivery
 *              first, then the maker's own stated capability)
 *   near     - a source covers one value, or a value falls short
 *   missing  - a European power-transformer maker with no sourced kV or MVA
 *
 * Every match and near match carries the source for each value it relies
 * on. Order depends only on the kind of evidence and the name: listing
 * plans, badges and claims are never read, so paying cannot move a maker.
 * The functions are plain ES5 so the page can embed them with toString(). */

function parse(q) {
  var text = String(q == null ? '' : q).replace(/\u00a0/g, ' ')
    .replace(/\b(\d{1,3}(?:[. ]\d{3})+),(\d+)\b/g, function (all, whole, dec) { return whole.replace(/[. ]/g, '') + '.' + dec; })
    .replace(/(^|[^\w#.])(\d{1,3}(?: \d{3})+)((?:\s*\/\s*\d+(?:[. ]\d+)*)*\s*-?\s*)(mva|kva|kv)\b/gi, function (all, pre, num, gap, unit, at, str) {
      /* Join '1 500 MVA' only when the joined figure is a plausible rating and
         is not a lot, phase or item number followed by a rating. */
      var joined = parseFloat(num.replace(/ /g, ''));
      var u = unit.toLowerCase();
      var max = u === 'kv' ? 1200 : (u === 'mva' ? 3000 : 3000000);
      var before = str.slice(Math.max(0, at - 12), at + pre.length);
      if (joined > max || /(lot|phase|item|no\.?|nr\.?|unit)\s*$/i.test(before)) return all;
      /* Inside a slash list, join the other space-grouped windings too. */
      gap = gap.replace(/\b(\d{1,3}(?: \d{3})+)\b/g, function (g) { var n = parseFloat(g.replace(/ /g, '')); return n > max ? g : String(n); });
      return pre + String(joined) + gap + unit;
    })
    .replace(/,(?=\d{3}\b)/g, '').replace(/(\d),(\d{1,2})(?!\d)/g, function (all, a, b) { return a + '.' + b; }).replace(/\u00a0/g, ' ');
  var out = { kv: null, mva: null, kvAll: [], europeOnly: true, outside: null };
  var kvRe = /(\d+(?:\.\d+)?(?:\s*\/\s*\d+(?:\.\d+)?)*)\s*-?\s*kv\b/gi;
  var m;
  while ((m = kvRe.exec(text))) {
    m[1].split('/').forEach(function (v) { var n = parseFloat(v); if (n > 0) out.kvAll.push(n); });
  }
  var toRe = /(\d+(?:\.\d+)?)\s*(?:kv)?\s*(?:to|-)\s*(\d+(?:\.\d+)?)\s*kv\b/gi;
  while ((m = toRe.exec(text))) { out.kvAll.push(parseFloat(m[1]), parseFloat(m[2])); }
  if (out.kvAll.length) out.kv = Math.max.apply(null, out.kvAll);
  /* A slash rating such as 280/140/140 MVA is read at its highest winding. */
  var mvaRe = /(\d+(?:\.\d+)?(?:\s*\/\s*\d+(?:\.\d+)?)*)\s*-?\s*(mva|kva)\b/gi;
  var best = null;
  while ((m = mvaRe.exec(text))) {
    var div = m[2].toLowerCase() === 'kva' ? 1000 : 1;
    m[1].split('/').forEach(function (part) {
      var v = parseFloat(part) / div;
      if (v > 0 && (best == null || v > best)) best = v;
    });
  }
  out.mva = best;
  var other = /\b(chin(a|ese)|india(n)?|korea(n)?|japan(ese)?|turk(ey|ish)|brazil(ian)?|americ(a|an)|usa|mexic(o|an)|saudi|egypt(ian)?|vietnam(ese)?)\b/i.exec(text);
  if (!other) other = /\bu\.s\b\.?(?:a\b\.?)?/i.exec(text) || /\bUS\b/.exec(text);
  if (other && !/europe/i.test(text)) out.outside = other[0];
  return out;
}

function fmt(n) {
  return Number(n).toLocaleString('en-US', { maximumFractionDigits: 3 });
}

/* data: { makers: [{ slug, name, country, kv?:{value,source_url,verified,quote},
 *          mva?:{max,source_url,verified,quote} }],
 *         deliveries: [rows of data/europe-documented-deliveries.json],
 *         unsourced: [{ slug, name, country }] } */
function match(question, data) {
  var q = typeof question === 'string' ? parse(question) : question;
  var res = { query: q, matches: [], near: [], missing: [], note: null };
  if (q.kv == null && q.mva == null) {
    res.note = 'Add a voltage in kV or a power in MVA, for example "132/33 kV, 50 MVA".';
    return res;
  }
  var bySlug = {};
  function maker(slug, name, country) {
    if (!bySlug[slug]) bySlug[slug] = { slug: slug, name: name, country: country, deliveries: [], cap: null };
    return bySlug[slug];
  }
  (data.makers || []).forEach(function (c) {
    var m = maker(c.slug, c.name, c.country);
    m.href = c.href || '';
    m.cap = { kv: c.kv || null, mva: c.mva || null };
  });
  (data.deliveries || []).forEach(function (d) {
    var m = maker(d.slug, d.maker, d.country);
    if (!m.href) m.href = '/manufacturers/' + d.slug + '/';
    m.deliveries.push(d);
  });

  function covers(have, want) { return want == null || (have != null && have >= want); }
  function deliveryText(d) {
    return 'Delivered ' + (d.kv != null ? fmt(d.kv) + ' kV' : 'kV not stated') + ', ' + (d.mva != null ? fmt(d.mva) + ' MVA' : 'MVA not stated') +
      ' to ' + d.customer + ' (' + d.country + ', source dated ' + d.date + ')';
  }

  Object.keys(bySlug).sort().forEach(function (slug) {
    var m = bySlug[slug];
    var entry = { slug: m.slug, name: m.name, country: m.country, href: m.href || '', kind: null, reasons: [], gaps: [] };
    // 1. One delivery that covers every value asked for.
    // A single unit far larger than the question is not evidence for it.
    function tooBig(d) { return (q.mva != null && d.mva != null && d.mva >= 10 * q.mva) || (q.kv != null && d.kv != null && d.kv >= 3 * q.kv); }
    var covering = m.deliveries.filter(function (d) { return covers(d.kv, q.kv) && covers(d.mva, q.mva); });
    var full = covering.filter(function (d) { return !tooBig(d); })
      .sort(function (a, b) { return ((a.mva || 0) - (b.mva || 0)) || ((a.kv || 0) - (b.kv || 0)) || b.date.localeCompare(a.date); })[0];
    if (full) {
      entry.kind = 'delivery';
      entry.reasons.push({ kv: full.kv, mva: full.mva, text: deliveryText(full), source: full.source_url, source_name: full.source_name, checked: full.checked });
      res.matches.push(entry);
      return;
    }
    // 2. The maker's own stated capability covers every value asked for.
    var cap = m.cap || {};
    var capKv = cap.kv ? cap.kv.value : null;
    var capMva = cap.mva ? cap.mva.max : null;
    if ((capKv != null || capMva != null) && covers(capKv, q.kv) && covers(capMva, q.mva)) {
      entry.kind = 'capability';
      if (q.kv != null) entry.reasons.push({ kv: capKv, text: 'Maker states up to ' + fmt(capKv) + ' kV', source: cap.kv.source_url, source_name: 'maker’s page', checked: cap.kv.verified, quote: cap.kv.quote });
      if (q.mva != null) entry.reasons.push({ mva: capMva, text: 'Maker states up to ' + fmt(capMva) + ' MVA', source: cap.mva.source_url, source_name: 'maker’s page', checked: cap.mva.verified, quote: cap.mva.quote });
      res.matches.push(entry);
      return;
    }
    // 3. Near: some sourced value, but not enough to cover the question.
    var any = false;
    m.deliveries.forEach(function (d) {
      any = true;
      entry.reasons.push({ text: deliveryText(d), source: d.source_url, source_name: d.source_name, checked: d.checked });
    });
    if (capKv != null) { any = true; entry.reasons.push({ text: 'Maker states up to ' + fmt(capKv) + ' kV', source: cap.kv.source_url, source_name: 'maker’s page', checked: cap.kv.verified, quote: cap.kv.quote }); }
    if (capMva != null) { any = true; entry.reasons.push({ text: 'Maker states up to ' + fmt(capMva) + ' MVA', source: cap.mva.source_url, source_name: 'maker’s page', checked: cap.mva.verified, quote: cap.mva.quote }); }
    if (!any) { res.missing.push({ slug: m.slug, name: m.name, country: m.country, href: m.href || '' }); return; }
    var bestKv = Math.max.apply(null, [capKv].concat(m.deliveries.map(function (d) { return d.kv; })).filter(function (x) { return x != null; }).concat([-1]));
    var bestMva = Math.max.apply(null, [capMva].concat(m.deliveries.map(function (d) { return d.mva; })).filter(function (x) { return x != null; }).concat([-1]));
    if (q.kv != null) {
      if (bestKv < 0) entry.gaps.push('No source on file states a voltage');
      else if (bestKv < q.kv) entry.gaps.push('Highest sourced voltage is ' + fmt(bestKv) + ' kV, below your ' + fmt(q.kv) + ' kV');
    }
    if (q.mva != null) {
      if (bestMva < 0) entry.gaps.push('No source on file states a power rating');
      else if (bestMva < q.mva) entry.gaps.push('Highest sourced power is ' + fmt(bestMva) + ' MVA, below your ' + fmt(q.mva) + ' MVA');
    }
    if (!entry.gaps.length && covering.length) entry.gaps.push('Its documented deliveries are much larger units than your rating, so they do not show it builds your size');
    if (!entry.gaps.length) entry.gaps.push('Your values are covered by different sources, not by one delivery or one stated rating');
    entry.kind = 'near';
    res.near.push(entry);
  });
  // Makers with no sourced rating: power-transformer makers, plus
  // distribution and dry-type makers when the question is 36 kV / 10 MVA or less.
  var small = (q.kv == null || q.kv <= 36) && (q.mva == null || q.mva <= 10);
  (data.unsourced || []).forEach(function (u) {
    if (bySlug[u.slug]) return;
    var codes = u.codes || [];
    var fits = codes.indexOf('PT') !== -1 || (small && (codes.indexOf('DT') !== -1 || codes.indexOf('DRY') !== -1));
    if (fits) res.missing.push({ slug: u.slug, name: u.name, country: u.country, href: u.href || '' });
  });
  // Evidence far above the question shows larger units, not this rating.
  res.matches.forEach(function (e) {
    if (e.kind !== 'capability') return;
    var big = e.reasons.some(function (r) { return r.kv != null && q.kv != null && r.kv >= 3 * q.kv; }) ||
      e.reasons.some(function (r) { return r.mva != null && q.mva != null && r.mva >= 10 * q.mva; });
    if (big) e.scale = 'The stated range tops out far above your rating and gives no lower limit; ask the maker whether it builds your size.';
  });
  var rank = { delivery: 0, capability: 1 };
  res.matches.sort(function (a, b) { return rank[a.kind] - rank[b.kind] || a.name.localeCompare(b.name); });
  res.near.sort(function (a, b) { return a.name.localeCompare(b.name); });
  res.missing.sort(function (a, b) { return a.name.localeCompare(b.name); });
  return res;
}

module.exports = { parse: parse, match: match, fmt: fmt };
