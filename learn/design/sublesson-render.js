/* Renders one sub-lesson page body. Numbers in the specs come from course-math.js. */
'use strict';

function p(t) { return '<p>' + t + '</p>\n'; }
function h2(t) { return '<h2>' + t + '</h2>\n'; }
function ul(items) {
  return '<ul>\n' + items.map(function (item) { return '<li>' + item + '</li>\n'; }).join('') + '</ul>\n';
}
function escAttr(s) {
  return String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
}
function fig(label, lines, caption) {
  var y = 36;
  var inner = lines.map(function (line) {
    var row = '<text x="20" y="' + y + '" fill="' + (line.color || '#e8edf4') + '" font-size="15">' + line.text + '</text>';
    y += 34;
    return row;
  }).join('');
  return '<figure style="margin:16px 0"><svg viewBox="0 0 360 150" width="100%" role="img" aria-label="' + escAttr(label) + '" style="display:block;max-width:100%;height:auto;background:#0d1b2e;border:1px solid #1e3a5c;border-radius:12px">' + inner + '</svg><figcaption style="margin-top:8px;color:var(--muted);font-size:.9rem">' + caption + '</figcaption></figure>\n';
}
function fitDescription(seed) {
  var s = String(seed).replace(/\s+/g, ' ').trim();
  if (s.length < 140) s = (s + ' This teaching page is not a rating, a test limit, or a quoted price.').trim();
  if (s.length < 140) s = (s + ' Assumed inputs are labelled as assumed.').trim();
  if (s.length > 160) {
    s = s.slice(0, 160);
    var cut = s.lastIndexOf(' ');
    if (cut >= 140) s = s.slice(0, cut);
  }
  if (s.length < 140 || s.length > 160) throw new Error('description ' + s.length + ': ' + s);
  return s;
}
function fitTitle(short) {
  var t = short + ' | TransformerPath';
  if (t.length < 12 || t.length > 65) throw new Error('title ' + t.length + ' ' + t);
  return t;
}
function render(spec) {
  var partNo = spec.slug === 'decisions' ? 2 : spec.slug === 'practice' ? 3 : 4;
  var title = fitTitle('Ch ' + spec.n + ' part ' + partNo + ': ' + spec.short);
  var description = fitDescription(spec.description);
  if (spec.quiz.length < 4) throw new Error('quiz short ' + spec.n + ' ' + spec.slug);
  if (spec.examples.length < 2) throw new Error('examples short ' + spec.n + ' ' + spec.slug);
  var quiz = spec.quiz.map(function (item, i) {
    return '<li><p>' + item.q + '</p><details class="guide-card"><summary>Show answer to question ' + (i + 1) + '</summary><p>' + item.a + '</p></details></li>\n';
  }).join('');
  var examples = spec.examples.map(function (ex) {
    return h2('Worked example: ' + ex.title) +
      '<p class="guide-note">This is a teaching example. It is not a rating, a test result, or a limit from IEC 60076 or IEEE C57. Where a number depends on the edition or the manufacturer, the lesson says so.</p>\n' +
      ex.paras.map(p).join('') +
      ul(ex.lines);
  }).join('');
  var body = [
    h2('What you will learn'),
    ul(spec.learn),
    h2('Derivation'),
    spec.derivation.map(p).join(''),
    fig(spec.svg.label, spec.svg.lines, spec.svg.caption),
    h2('Design trade-off'),
    spec.tradeoff.map(p).join(''),
    h2('The decision'),
    spec.decision.map(p).join(''),
    h2('Common mistakes'),
    ul(spec.mistakes),
    h2('Reviewer\'s checklist'),
    ul(spec.checks),
    examples,
    h2('Key formulas'),
    ul(spec.formulas),
    h2('Part summary'),
    ul(spec.summary),
    h2('Quick quiz: check your understanding'),
    p('Try each question before opening the answer. No sign-in or score is required.'),
    '<ol id="design-part-quiz">\n' + quiz + '</ol>\n'
  ].join('');
  return {
    n: spec.n,
    slug: spec.slug,
    h1: 'Chapter ' + spec.n + ', part ' + partNo + ' — ' + spec.short,
    title: title,
    description: description,
    body: body
  };
}

module.exports = { render: render };
