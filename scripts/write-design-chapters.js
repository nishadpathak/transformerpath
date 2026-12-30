#!/usr/bin/env node
/* Write learn/design/chapter-2 … chapter-26 from chapter-lessons.js
 * and add unlock links to the static curriculum cards in learn.html.
 * Chapter 27 is maintained as static pages outside this generator;
 * the parts loop below skips chapters with no chapter-lessons entry.
 */
'use strict';

var fs = require('fs');
var path = require('path');
var lessons = require('../learn/design/chapter-lessons');

var ROOT = path.join(__dirname, '..');
var shell = fs.readFileSync(path.join(ROOT, 'learn/design/module-1/index.html'), 'utf8');
var headerEnd = shell.indexOf('</header>');
var footerStart = shell.indexOf('<footer>');
if (headerEnd < 0 || footerStart < 0) throw new Error('shell markers missing');
var header = shell.slice(0, headerEnd + '</header>'.length);
var footer = shell.slice(footerStart);
if (!footer.includes('</body>')) throw new Error('footer has no body close');
footer = footer.replace('</body>', '<script src="/tp-learn.js" defer></script>\n</body>');

var GATE_HEAD = [
  '<style>',
  'html[data-chapter-locked="1"]{overflow:hidden}',
  'html[data-chapter-locked="1"] #tp-chapter-gate{display:flex !important}',
  'html[data-chapter-locked="1"] body > *:not(#tp-chapter-gate){display:none !important}',
  '#tp-chapter-gate{display:none;position:fixed;inset:0;z-index:99999;background:#0d1b2e;color:#fff;',
  'align-items:flex-start;justify-content:center;padding:24px 16px;text-align:center;overflow:auto;',
  'font-family:"Segoe UI",system-ui,-apple-system,sans-serif}',
  '#tp-chapter-gate .gate-card{max-width:34rem;width:100%;margin:auto}',
  '#tp-chapter-gate a.gate-buy{display:inline-flex;align-items:center;justify-content:center;min-height:44px;',
  'background:#f5a623;color:#0d1b2e;font-weight:800;padding:12px 18px;border-radius:10px;text-decoration:none;',
  'max-width:100%}',
  '#tp-chapter-gate p{line-height:1.5}',
  '#tp-chapter-gate .gate-back{border:1px solid #2c3e57;border-radius:10px;padding:14px 16px;margin:0 0 16px}',
  '#tp-chapter-gate a.gate-recover{display:inline-flex;align-items:center;justify-content:center;min-height:44px;',
  'border:1px solid #f5a623;color:#f5a623;font-weight:800;padding:10px 16px;border-radius:10px;text-decoration:none;',
  'max-width:100%}',
  '.chapter-move{display:flex;flex-wrap:wrap;gap:10px;margin:22px 0}',
  '.chapter-move a{flex:1 1 16rem;min-height:44px;display:inline-flex;align-items:center;justify-content:center;',
  'text-align:center;padding:12px 14px;border-radius:10px;text-decoration:none;font-weight:800}',
  '.chapter-move a.btn-amber{background:#f5a623;color:#0d1b2e}',
  '.chapter-move a.btn-ghost{background:transparent;color:var(--accent);border:1px solid var(--border)}',
  '</style>',
  '<script>',
  '(function(){function paid(){try{var record=JSON.parse(localStorage.getItem("tp-course-access")||"null");',
  'if(record&&Number(record.expiry)>Date.now())return true;}catch(e){}',
  'return /(?:^|;\\s*)tp_ent=[^;]+/.test(document.cookie||"");} ',
  'if(paid())document.documentElement.removeAttribute("data-chapter-locked");})();',
  '</script>'
].join('\n');

function esc(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function gateDiv(n) {
  return [
    '<div id="tp-chapter-gate" role="region" aria-label="Learning plan lesson" hidden>',
    '<div class="gate-card">',
    '<p style="font-size:1.4rem;margin:0 0 8px">Learning plan lesson</p>',
    '<p id="tp-chapter-gate-title" style="font-size:1.35rem;font-weight:800;line-height:1.3;margin:0 0 12px">Chapter ' + n + ' is part of the Learning plan</p>',
    '<div class="gate-back">',
    '<p style="margin:0 0 6px;font-weight:800">Already paid? Get back in first</p>',
    '<p style="color:#b8c4d4;margin:0 0 10px">Open the personal access link from your purchase email on this device, or ask for a new one. It goes only to the email you paid with, and this chapter opens again once access is on. You do not pay twice.</p>',
    '<p style="margin:0"><a class="gate-recover" href="/learn.html#access-help">Get my access link</a></p>',
    '</div>',
    '<p style="color:#b8c4d4">New to the plan? Chapter 1 is free. Chapters 2–27 open in a browser that already has Learning access, the same check that removes ads on Learn pages. $199, one payment, 12 months, no auto-renewal.</p>',
    '<p><a class="gate-buy" href="/checkout/?product=learning" data-upgrade="learning" data-track="learning_checkout_started" data-track-plan="Learning">Unlock with Learning — $199</a></p>',
    '<p><a href="/learn.html#design-chapter-' + n + '" style="color:#f5a623">Back to the chapter card</a></p>',
    '</div></div>'
  ].join('\n');
}

function nav(href) {
  var learn = require('../tp-learn');
  var prev = learn.previousLesson(href);
  var next = learn.nextLesson(href, '', { steps: {}, visited: {}, last: null });
  var parts = ['<p class="chapter-move">'];
  if (prev) {
    parts.push('<a class="btn-ghost" data-tp-prev-lesson="' + prev.id + '" href="' + prev.href + '">Previous lesson: ' + esc(prev.label) + '</a>');
  }
  if (next) {
    parts.push('<a class="btn-amber" data-tp-next-lesson="' + next.id + '" href="' + next.href + '">Next lesson: ' + esc(next.label) + '</a>');
  }
  parts.push('</p>');
  return parts.join('\n');
}

function partsNav(n, href) {
  var learn = require('../tp-learn');
  var items = learn.lessonList().filter(function (lesson) { return lesson.n === n; });
  if (items.length < 2) return '';
  return '<nav aria-label="Parts of chapter ' + n + '" style="margin:0 0 18px">\n<p style="margin:0 0 6px;font-weight:800">Parts of this chapter</p>\n<ol>\n' +
    items.map(function (lesson) {
      var here = lesson.href === href;
      var label = 'Part ' + lesson.part + '. ' + esc(lesson.label);
      if (here) return '<li><a href="' + lesson.href + '" aria-current="page">' + label + '</a></li>\n';
      return '<li><a href="' + lesson.href + '">' + label + '</a></li>\n';
    }).join('') + '</ol>\n</nav>\n';
}

function page(ch, part) {
  var n = ch.n;
  var href = part ? part.href : '/learn/design/chapter-' + n + '/';
  var h1 = part ? part.h1 : ch.h1;
  var description = part ? part.description : ch.description;
  var title = part ? part.title : (ch.h1 + ' | TransformerPath');
  var body = part ? part.body : ch.body;
  var canonical = 'https://transformerpath.com' + href;
  if (title.length < 12 || title.length > 65) throw new Error('title length ' + title.length + ' ' + title);
  if (description.length < 140 || description.length > 160) {
    throw new Error('description length ' + description.length + ' ch ' + n + ': ' + description);
  }
  var head = header
    .replace('<html lang="en" data-theme="dark">', '<html lang="en" data-theme="dark" data-chapter-locked="1">')
    .replace(/<title>[^<]*<\/title>/, '<title>' + esc(title) + '</title>')
    .replace(/<meta name="description" content="[^"]*">/, '<meta name="description" content="' + esc(description) + '">')
    .replace(/<link rel="canonical" href="[^"]*">/, '<link rel="canonical" href="' + canonical + '">')
    .replace(/<meta property="og:title" content="[^"]*">/, '<meta property="og:title" content="' + esc(h1) + '">')
    .replace(/<meta property="og:description" content="[^"]*">/, '<meta property="og:description" content="' + esc(description) + '">')
    .replace(/<meta property="og:url" content="[^"]*">/, '<meta property="og:url" content="' + canonical + '">')
    .replace('</head>', GATE_HEAD + '\n</head>');
  if (head.indexOf('<body>') < 0) throw new Error('body missing');
  head = head.replace('<body>', '<body>\n' + gateDiv(n));
  var hero = '<section class="hero" style="padding:48px 0 28px"><div class="container">' +
    '<p style="margin:0 0 8px"><a href="/learn.html#design-curriculum" style="color:var(--accent);font-weight:700">Design curriculum</a></p>' +
    '<p style="margin:0 0 10px"><span class="free-pill" style="display:inline-block;background:#8a6a12;color:#fff;font-size:.72rem;font-weight:800;letter-spacing:.5px;text-transform:uppercase;padding:3px 10px;border-radius:999px">Learning plan</span></p>' +
    '<h1 style="font-size:clamp(1.45rem,4vw,2.05rem)">' + esc(h1) + '</h1>' +
    '<p>Chapter ' + n + ' of 27. ' + esc(description) + '</p></div></section>\n';
  var sheet = require('../learn/design/design-sheet');
  var anim = require('../learn/design/lesson-anim');
  var main = '<main id="main" class="guide-wrap" tabindex="-1" data-design-chapter="' + n + '">\n' +
    '<p class="guide-note"><strong>Learning plan lesson.</strong> Chapter 1 is free. This chapter opens when Learning access is already on this browser. It does not offer a class or a call. Questions: <a href="mailto:hello@transformerpath.com">hello@transformerpath.com</a>.</p>\n' +
    partsNav(n, href) +
    (part ? '' : anim.block(n)) +
    body + '\n' +
    (part ? '' : sheet.added(n)) +
    nav(href) +
    '<h2>Continue</h2>\n<ul>\n<li><a href="/learn.html#design-curriculum">Design curriculum</a></li>\n<li><a href="/pricing.html">Plans</a></li>\n</ul>\n</main>\n';
  return head + '\n' + hero + main + footer;
}

var seen = {};
lessons.chapters.forEach(function (ch) {
  if (seen[ch.description]) throw new Error('duplicate description ' + ch.n);
  seen[ch.description] = ch.n;
  if (ch.n < 2 || ch.n > 26) throw new Error('chapter number ' + ch.n);
  var rel = path.join('learn', 'design', 'chapter-' + ch.n, 'index.html');
  var dest = path.join(ROOT, rel);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.writeFileSync(dest, page(ch));
  process.stdout.write('wrote ' + rel + '\n');
});
if (lessons.chapters.length !== 25) throw new Error('expected 25 lessons, got ' + lessons.chapters.length);

var subParts = []
  .concat(require('../learn/design/sublesson-a'))
  .concat(require('../learn/design/sublesson-b'))
  .concat(require('../learn/design/sublesson-b4'))
  .concat(require('../learn/design/sublesson-b67'))
  .concat(require('../learn/design/sublesson-c'))
  .concat(require('../learn/design/sublesson-d'))
  .concat(require('../learn/design/sublesson-e'));
var byKey = {};
subParts.forEach(function (part) {
  var key = part.n + '/' + part.slug;
  if (byKey[key]) throw new Error('duplicate part ' + key);
  byKey[key] = part;
  if (seen[part.description]) throw new Error('duplicate description ' + key);
  seen[part.description] = key;
});
var learnApi = require('../tp-learn');
learnApi.lessonList().forEach(function (lesson) {
  if (!lesson.slug) return;
  var part = byKey[lesson.n + '/' + lesson.slug];
  if (!part) {
    /* Chapters maintained outside chapter-lessons.js (27+) are static
     * pages; skip them instead of aborting the whole run. */
    var known = lessons.chapters.some(function (item) { return item.n === lesson.n; });
    if (!known) return;
    throw new Error('missing sub-lesson ' + lesson.n + '/' + lesson.slug);
  }
  part.href = lesson.href;
  var ch = lessons.chapters.filter(function (item) { return item.n === lesson.n; })[0];
  var rel = path.join('learn', 'design', 'chapter-' + lesson.n, lesson.slug, 'index.html');
  fs.mkdirSync(path.dirname(path.join(ROOT, rel)), { recursive: true });
  fs.writeFileSync(path.join(ROOT, rel), page(ch, part));
  process.stdout.write('wrote ' + rel + '\n');
});

var sheet = require('../learn/design/design-sheet');
var sheetTitle = 'Design sheet: two teaching units | TransformerPath';
var sheetDesc = 'The running 1000 kVA distribution example and the separate 500 MVA power example, with every calculated cell taken from the course arithmetic.';
if (sheetTitle.length > 65) throw new Error('sheet title ' + sheetTitle.length);
if (sheetDesc.length < 140 || sheetDesc.length > 160) throw new Error('sheet description ' + sheetDesc.length);
var sheetCanonical = 'https://transformerpath.com/learn/design/sheet/';
var sheetHead = header
  .replace('<html lang="en" data-theme="dark">', '<html lang="en" data-theme="dark" data-chapter-locked="1">')
  .replace(/<title>[^<]*<\/title>/, '<title>' + esc(sheetTitle) + '</title>')
  .replace(/<meta name="description" content="[^"]*">/, '<meta name="description" content="' + esc(sheetDesc) + '">')
  .replace(/<link rel="canonical" href="[^"]*">/, '<link rel="canonical" href="' + sheetCanonical + '">')
  .replace(/<meta property="og:title" content="[^"]*">/, '<meta property="og:title" content="Design sheet: two teaching units">')
  .replace(/<meta property="og:description" content="[^"]*">/, '<meta property="og:description" content="' + esc(sheetDesc) + '">')
  .replace(/<meta property="og:url" content="[^"]*">/, '<meta property="og:url" content="' + sheetCanonical + '">')
  .replace('</head>', GATE_HEAD + '\n</head>')
  .replace('<body>', '<body>\n' + gateDiv(0)
    .replace('Chapter 0 is part of the Learning plan', 'The design sheet is part of the Learning plan')
    .replace('href="/learn.html#design-chapter-0"', 'href="/learn.html#design-curriculum"')
    .replace('Back to the chapter card', 'Back to the curriculum'));
var sheetHtml = sheetHead + '\n' +
  '<section class="hero" style="padding:48px 0 28px"><div class="container">' +
  '<p style="margin:0 0 8px"><a href="/learn.html#design-curriculum" style="color:var(--accent);font-weight:700">Design curriculum</a></p>' +
  '<h1 style="font-size:clamp(1.45rem,4vw,2.05rem)">Design sheet: two teaching units</h1>' +
  '<p>' + esc(sheetDesc) + '</p></div></section>\n' +
  '<main id="main" class="guide-wrap" tabindex="-1">\n' + sheet.pageBody() +
  '<p><a href="/learn.html#design-curriculum">Design curriculum</a></p>\n</main>\n' + footer;
var sheetRel = path.join('learn', 'design', 'sheet', 'index.html');
fs.mkdirSync(path.dirname(path.join(ROOT, sheetRel)), { recursive: true });
fs.writeFileSync(path.join(ROOT, sheetRel), sheetHtml);
process.stdout.write('wrote ' + sheetRel + '\n');

var hubPath = path.join(ROOT, 'learn.html');
var hub = fs.readFileSync(hubPath, 'utf8');
hub = hub.replace(
  /(<a href="\/learn\/design\/chapter-(\d+)\/" data-chapter-lesson="\2" hidden>Read the lesson<\/a><a href="\/checkout\/\?product=learning" data-chapter-lock="\2" data-upgrade="learning">Unlock this lesson<\/a>)+/g,
  function (_all, one) { return one; }
);
hub = hub.replace(
  /(<div class="module learn-chapter" id="design-chapter-(\d+)">[\s\S]*?<div class="links">)/g,
  function (lead, _all, num, offset, full) {
    var n = Number(num);
    if (n < 2) return lead;
    var end = full.indexOf('id="design-chapter-', offset + lead.length);
    var card = full.slice(offset, end < 0 ? full.length : end);
    if (card.indexOf('data-chapter-lock="' + n + '"') !== -1) return lead;
    return lead +
      '<a href="/learn/design/chapter-' + n + '/" data-chapter-lesson="' + n + '" hidden>Read the lesson</a>' +
      '<a href="/checkout/?product=learning" data-chapter-lock="' + n + '" data-upgrade="learning">Unlock this lesson</a>';
  }
);
fs.writeFileSync(hubPath, hub);

var cachePath = path.join(ROOT, 'data', 'sitemap-content-dates.json');
var doc = JSON.parse(fs.readFileSync(cachePath, 'utf8'));
lessons.chapters.forEach(function (ch) {
  var rel = 'learn/design/chapter-' + ch.n + '/index.html';
  if (!doc.pages[rel]) doc.pages[rel] = '2026-12-16';
});
if (!doc.pages['learn/design/sheet/index.html']) doc.pages['learn/design/sheet/index.html'] = '2026-12-16';
learnApi.lessonList().forEach(function (lesson) {
  if (!lesson.slug) return;
  var rel = 'learn/design/chapter-' + lesson.n + '/' + lesson.slug + '/index.html';
  if (!doc.pages[rel]) doc.pages[rel] = '2026-12-16';
});
fs.writeFileSync(cachePath, JSON.stringify(doc, null, 2) + '\n');
console.log('chapters written: ' + lessons.chapters.length);
