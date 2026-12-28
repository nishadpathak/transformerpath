#!/usr/bin/env node
/* Build the TransformerPath Learn PDF edition from the chapter HTML.
 *
 * Single source of truth: learn/design/ (module-1 + chapter-2..27, four
 * parts each) — the same files that build the live Learn pages. This
 * script extracts each part's <main>, applies the print conversion rules
 * (interactive controls removed, hidden answers moved to an end-of-volume
 * answer key, calculator links printed as URLs, animated figures kept as
 * their static-phase SVG frame), renders each part with headless Chromium
 * through learn/design/book-print.css, then assembles volumes with
 * pdf-lib: cover, edition page, two-pass TOC with real page numbers,
 * parts, answer key, stamped page footers.
 *
 * Output masters (unstamped by buyer — watermarking happens at delivery
 * in lib/book-download.js):
 *   data/book-pdfs/tp-design-curriculum-vol1-edition1.pdf
 *   data/book-pdfs/tp-design-curriculum-vol2-edition1.pdf
 *   data/book-pdfs/tp-design-curriculum-vol3-edition1.pdf
 *   data/book-pdfs/tp-design-curriculum-complete-set-edition1.pdf
 * Plus chunked base64 copies (*.b64-00, -01, ...) beside each master:
 * the snapshot push route cannot carry binaries, so the masters travel
 * as text and lib/book-download.js reassembles them in memory.
 *
 * Requires: a Chromium binary (TP_CHROME_BIN env, else common paths)
 * and the pdf-lib package (declared in package.json dependencies).
 *
 * Usage: node scripts/build-book-pdfs.js [--out DIR] [--only vol1|vol2|vol3|set]
 */
'use strict';
const fs = require('fs');
const path = require('path');
const http = require('http');
const { execFileSync, execFile } = require('child_process');
const { promisify } = require('util');
const execFileAsync = promisify(execFile);

const ROOT = path.join(__dirname, '..');
const DESIGN = path.join(ROOT, 'learn', 'design');
const BUILD_DIR = path.join(ROOT, 'book-pdf-build');
const EDITION = 'Edition 1';
const EDITION_DATE = 'December 2026';

const VOLUMES = [
  { id: 'vol1', n: 1, title: 'Volume 1 — Design Core', chapters: [1, 2, 3, 4, 5, 6, 7, 8, 9],
    file: 'tp-design-curriculum-vol1-edition1.pdf' },
  { id: 'vol2', n: 2, title: 'Volume 2 — Performance, Testing & System', chapters: [10, 11, 12, 13, 14, 15, 16, 17, 18],
    file: 'tp-design-curriculum-vol2-edition1.pdf' },
  { id: 'vol3', n: 3, title: 'Volume 3 — Specialist Topics & Data', chapters: [19, 20, 21, 22, 23, 24, 25, 26, 27],
    file: 'tp-design-curriculum-vol3-edition1.pdf' }
];
const SET_FILE = 'tp-design-curriculum-complete-set-edition1.pdf';

/* Lesson-text word counts verified from the source <main> content on
 * 2026-12-28 (web furniture — parts navs, access banners — excluded):
 * Vol 1 (Ch.1-9) 35,147; Vol 2 (Ch.10-18) 43,571; Vol 3 (Ch.19-27)
 * 51,400; total 130,118. Front matter rounds these, never inflates. */
const VERIFIED_WORDS = { vol1: 35147, vol2: 43571, vol3: 51400, set: 130118 };

function chromeBin() {
  const cands = [process.env.TP_CHROME_BIN, '/opt/meta-chromium/chrome',
    'google-chrome', 'chromium', 'chromium-browser'].filter(Boolean);
  for (const c of cands) {
    try { execFileSync(c, ['--version'], { stdio: 'pipe' }); return c; } catch (e) { /* next */ }
  }
  throw new Error('No Chromium binary found (set TP_CHROME_BIN)');
}

function readPart(ch, partIdx) {
  // partIdx 0=lesson 1=decisions 2=practice 3=review
  if (ch === 1) return { file: path.join(DESIGN, 'module-1', 'index.html'), single: true };
  const names = ['index.html', 'decisions/index.html', 'practice/index.html', 'review/index.html'];
  return { file: path.join(DESIGN, 'chapter-' + ch, names[partIdx]) };
}

function chapterTitle(ch) {
  const html = fs.readFileSync(readPart(ch, 0).file, 'utf8');
  const m = html.match(/<title>Chapter \d+ — ([^|]+)\|/);
  if (m) return m[1].trim();
  if (ch === 1) return 'Fundamentals';
  throw new Error('chapter title not found for ' + ch);
}

function partTitles(ch) {
  if (ch === 1) return ['Fundamentals'];
  const html = fs.readFileSync(readPart(ch, 0).file, 'utf8');
  const nav = html.match(/<nav aria-label="Parts of chapter \d+"[\s\S]*?<\/nav>/);
  if (!nav) throw new Error('parts nav not found for chapter ' + ch);
  const titles = [];
  const re = /<a href="[^"]*"[^>]*>Part \d+\.\s*([^<]+)<\/a>/g;
  let m;
  while ((m = re.exec(nav[0]))) titles.push(m[1].trim());
  if (titles.length !== 4) throw new Error('expected 4 parts for chapter ' + ch + ', got ' + titles.length);
  return titles;
}

function stripTags(html, tag) {
  return html.replace(new RegExp('<' + tag + '(\\s[^>]*)?>[\\s\\S]*?</' + tag + '>', 'gi'), '');
}

/* Convert one part's <main> to print HTML. Returns { html, answers[] }. */
function convertPart(ch, partIdx, partTitle) {
  const src = fs.readFileSync(readPart(ch, partIdx).file, 'utf8');
  const mainM = src.match(/<main[\s\S]*?<\/main>/);
  if (!mainM) throw new Error('no <main> in chapter ' + ch + ' part ' + partIdx);
  let h = mainM[0].replace(/^<main[^>]*>/, '').replace(/<\/main>$/, '');
  const answers = [];
  // Access banner is web-only sales furniture, not book content.
  h = h.replace(/<p class="guide-note"><strong>Learning plan lesson\.[\s\S]*?<\/p>/, '');
  // Parts nav and prev/next furniture: replaced by the volume TOC.
  h = stripTags(h, 'nav');
  h = h.replace(/<div class="chapter-move">[\s\S]*?<\/div>/g, '');
  // Interactive controls and scripts never print.
  h = stripTags(h, 'script');
  h = stripTags(h, 'form');
  h = h.replace(/<button[^>]*>[\s\S]*?<\/button>/g, '');
  h = h.replace(/<input[^>]*>/g, '');
  h = h.replace(/<div class="tp-anim-ui">[\s\S]*?<\/div>/g, '');
  // Hidden answers -> answer key at the end of the volume.
  let q = 0;
  h = h.replace(/<details[^>]*>([\s\S]*?)<\/details>/g, function (_, inner) {
    q += 1;
    const body = inner.replace(/<summary>[\s\S]*?<\/summary>/, '').trim();
    answers.push({ n: q, html: body });
    return '<p class="tp-answer-ref">Answer to question ' + q + ' is in the Answer Key at the end of this volume (Chapter ' + ch + ', Part ' + (partIdx + 1) + ', Question ' + q + ').</p>';
  });
  // Links: chapter-internal links become plain text; tool/calculator and
  // external links keep their text plus the printed URL.
  h = h.replace(/<a href="([^"]*)"[^>]*>([\s\S]*?)<\/a>/g, function (_, href, text) {
    const t = text.replace(/<[^>]+>/g, '').trim();
    if (!t) return '';
    if (href.indexOf('/learn/design/') === 0 || href.indexOf('#') === 0 || href.indexOf('mailto:') === 0) return t;
    let url = href;
    if (url.indexOf('/') === 0) url = 'transformerpath.com' + url;
    url = url.replace(/^https?:\/\//, '').replace(/\/$/, '');
    return t + ' <span class="tp-url">(' + url + ')</span>';
  });
  const kicker = 'Chapter ' + ch + ' · Part ' + (partIdx + 1) + ' of ' + (ch === 1 ? 1 : 4);
  const head = '<p class="tp-part-kicker">' + kicker + '</p>' +
    '<h1 class="tp-part-title">' + partTitle + '</h1>' +
    '<p class="tp-part-sub">Transformer Design Curriculum — Chapter ' + ch + ': ' + chapterTitle(ch) + '</p>';
  return { html: head + h, answers };
}

function printDoc(bodyHtml, title) {
  return '<!DOCTYPE html>\n<html lang="en"><head><meta charset="UTF-8">' +
    '<title>' + title + '</title>' +
    '<link rel="stylesheet" href="/learn/design/book-print.css">' +
    '<script src="/learn/design/lesson-anim.js" defer></script>' +
    '</head><body>' + bodyHtml + '</body></html>';
}

function coverHtml(volTitle, chaptersLabel, wordsLabel, isSet) {
  return '<div class="tp-cover">' +
    '<p class="tp-brand">Transformer<span>Path</span></p>' +
    '<h1>Transformer Design Curriculum</h1>' +
    '<h2>' + volTitle + '</h2>' +
    '<p class="tp-edition">' + EDITION + ' — ' + EDITION_DATE + '</p>' +
    '<div class="tp-cover-meta">' +
    '<p>' + chaptersLabel + '<br>' + wordsLabel + '</p>' +
    '<p>A static snapshot of the TransformerPath Learn book as published on transformerpath.com in ' + EDITION_DATE + '. ' +
    'The living edition — with the interactive calculators, animated figures and every new chapter — is the Learning plan on the website.</p>' +
    (isSet ? '' : '<p>This volume is one of three. The complete set covers Chapters 1–27.</p>') +
    '</div></div>';
}

function editionHtml(scopeLabel) {
  return '<h1 class="tp-part-title">About this edition</h1>' +
    '<p><strong>' + EDITION + ' — ' + EDITION_DATE + '.</strong> This PDF is a numbered, dated snapshot of ' + scopeLabel + ' of the TransformerPath Design Curriculum as published on transformerpath.com. The text is the book text: nothing has been added, and no value has been changed for print.</p>' +
    '<h2>What the PDF does not include</h2>' +
    '<p>The web edition carries interactive calculators beside the chapters, animated figures, hidden-answer practice with instant reveal, progress tracking and every correction and new chapter published during your access period. In this PDF the figures are static frames, the practice answers sit in an Answer Key at the end of the volume, calculator references are printed as links to the live tools, and the text is fixed at this edition. Corrections after ' + EDITION_DATE + ' appear in the web edition and in a free errata note for this edition on the book page; they are not silently swapped into this file.</p>' +
    '<h2>Teaching values</h2>' +
    '<p>Worked examples use stated, labelled teaching values. Standards (IEC 60076 / IEEE C57) are cited at topic level, not reproduced. This book is informational reference, not a product certification, and high-voltage work requires qualified teams and approved procedures.</p>' +
    '<h2>Licence</h2>' +
    '<p>Licensed to a single company for its own internal use. No resale, redistribution, or sublicensing. Your copy is stamped with the email address used at purchase.</p>' +
    '<p>Questions: hello@transformerpath.com</p>';
}

function tocHtml(entries, title, keyPage) {
  let items = '';
  for (const e of entries) {
    items += '<li><span class="pg">' + e.page + '</span><strong>Chapter ' + e.ch + ' — ' + e.title + '</strong></li>';
    for (const p of e.parts) items += '<p class="tp-toc-part">' + p + '</p>';
  }
  if (keyPage) items += '<li><span class="pg">' + keyPage + '</span><strong>Answer Key</strong></li>';
  return '<div class="tp-toc"><h1>Contents</h1><ol>' + items + '</ol></div>';
}

function keyHtml(keyEntries) {
  let out = '<div class="tp-key"><h1>Answer Key</h1><p>Answers to the practice, decision and review questions, in chapter order. The questions themselves are printed in the chapters, where the answer references point here.</p>';
  for (const k of keyEntries) {
    out += '<h2>Chapter ' + k.ch + ' — ' + k.title + '</h2>';
    for (const part of k.parts) {
      out += '<h3>Part ' + part.idx + ' — ' + part.title + '</h3>';
      for (const a of part.answers) {
        out += '<div class="tp-key-item"><p class="tp-key-q">Question ' + a.n + '</p>' + a.html + '</div>';
      }
    }
  }
  return out + '</div>';
}

function serve(root) {
  return new Promise(function (resolve) {
    const srv = http.createServer(function (req, res) {
      const p = path.join(root, decodeURIComponent(req.url.split('?')[0]));
      fs.readFile(p, function (err, data) {
        if (err) { res.writeHead(404); res.end(); return; }
        const ext = path.extname(p);
        const type = ext === '.css' ? 'text/css' : ext === '.js' ? 'text/javascript' : ext === '.html' ? 'text/html' : 'application/octet-stream';
        res.writeHead(200, { 'Content-Type': type });
        res.end(data);
      });
    });
    srv.listen(0, '127.0.0.1', function () { resolve(srv); });
  });
}

async function main() {
  const args = process.argv.slice(2);
  const only = args.includes('--only') ? args[args.indexOf('--only') + 1] : null;
  const outDir = args.includes('--out') ? path.resolve(args[args.indexOf('--out') + 1]) : path.join(ROOT, 'data', 'book-pdfs');
  const { PDFDocument, StandardFonts, rgb } = require('pdf-lib');
  const chrome = chromeBin();
  fs.mkdirSync(BUILD_DIR, { recursive: true });
  fs.mkdirSync(outDir, { recursive: true });
  const srv = await serve(ROOT);
  const port = srv.address().port;

  async function printPdf(htmlFile) {
    const out = htmlFile.replace(/\.html$/, '.pdf');
    // Async spawn: the static server lives in this same process, so a
    // blocking spawn would deadlock the page load.
    await execFileAsync(chrome, ['--headless=new', '--disable-gpu', '--no-sandbox',
      '--disable-dev-shm-usage', '--disable-extensions', '--no-first-run',
      '--user-data-dir=' + path.join(BUILD_DIR, '.chrome-profile'),
      '--hide-scrollbars', '--no-pdf-header-footer',
      '--print-to-pdf=' + out, 'http://127.0.0.1:' + port + '/book-pdf-build/' + path.basename(htmlFile)],
      { timeout: 90000 });
    return out;
  }
  async function pageCount(pdfPath) {
    const doc = await PDFDocument.load(fs.readFileSync(pdfPath));
    return doc.getPageCount();
  }
  function writeDoc(name, bodyHtml, title) {
    const f = path.join(BUILD_DIR, name);
    fs.writeFileSync(f, printDoc(bodyHtml, title));
    return f;
  }

  // 1. Convert + print every part once; reuse across volumes and the set.
  const partPdf = {};   // "ch-part" -> pdf path
  const partPages = {}; // "ch-part" -> pages
  const answersByChapter = {};
  const wordsByChapter = {};
  for (let ch = 1; ch <= 27; ch++) {
    const titles = partTitles(ch);
    answersByChapter[ch] = [];
    let words = 0;
    for (let p = 0; p < titles.length; p++) {
      const conv = convertPart(ch, p, titles[p]);
      words += conv.html.replace(/<[^>]+>/g, ' ').split(/\s+/).filter(Boolean).length;
      if (conv.answers.length) answersByChapter[ch].push({ idx: p + 1, title: titles[p], answers: conv.answers });
      const f = writeDoc('part-' + ch + '-' + (p + 1) + '.html', conv.html, 'Chapter ' + ch + ' Part ' + (p + 1));
      const pdf = await printPdf(f);
      partPdf[ch + '-' + (p + 1)] = pdf;
      partPages[ch + '-' + (p + 1)] = await pageCount(pdf);
    }
    wordsByChapter[ch] = words;
    console.log('chapter', ch, 'done');
  }

  async function assemble(spec) {
    // spec: { chapters, volTitle, chaptersLabel, file, isSet }
    const words = VERIFIED_WORDS[spec.id];
    const wordsLabel = 'About ' + (Math.round(words / 100) * 100).toLocaleString('en-US') + ' words of lesson text across ' +
      spec.chapters.reduce(function (s, c) { return s + partTitles(c).length; }, 0) + ' lessons';
    const cover = await printPdf(writeDoc(spec.id + '-cover.html', coverHtml(spec.volTitle, spec.chaptersLabel, wordsLabel, spec.isSet), spec.volTitle));
    const edition = await printPdf(writeDoc(spec.id + '-edition.html', editionHtml(spec.isSet ? 'the complete 27-chapter book' : spec.volTitle.toLowerCase()), 'About this edition'));
    const frontPages = (await pageCount(cover)) + (await pageCount(edition));
    // TOC pass 1 (placeholder numbers) to measure TOC length, then pass 2.
    function tocEntries(firstContentPage) {
      let page = firstContentPage;
      const entries = [];
      for (const ch of spec.chapters) {
        const titles = partTitles(ch);
        entries.push({ ch: ch, title: chapterTitle(ch), page: page, parts: titles.map(function (t, i) { return 'Part ' + (i + 1) + ' — ' + t; }) });
        for (let p = 0; p < titles.length; p++) page += partPages[ch + '-' + (p + 1)];
      }
      return { entries: entries, keyPage: page };
    }
    let tocPages = 1;
    let built = null;
    for (let pass = 0; pass < 3; pass++) {
      const t = tocEntries(frontPages + tocPages + 1);
      const tocPdf = await printPdf(writeDoc(spec.id + '-toc.html', tocHtml(t.entries, spec.volTitle, t.keyPage), 'Contents'));
      const n = await pageCount(tocPdf);
      built = { tocPdf: tocPdf, keyPage: t.keyPage };
      if (n === tocPages) break;
      tocPages = n;
    }
    const keyEntries = spec.chapters.filter(function (c) { return answersByChapter[c].length; })
      .map(function (c) { return { ch: c, title: chapterTitle(c), parts: answersByChapter[c] }; });
    const key = await printPdf(writeDoc(spec.id + '-key.html', keyHtml(keyEntries), 'Answer Key'));

    const merged = await PDFDocument.create();
    async function append(pdfPath) {
      const doc = await PDFDocument.load(fs.readFileSync(pdfPath));
      const pages = await merged.copyPages(doc, doc.getPageIndices());
      pages.forEach(function (pg) { merged.addPage(pg); });
    }
    await append(cover);
    await append(edition);
    await append(built.tocPdf);
    for (const ch of spec.chapters) {
      const titles = partTitles(ch);
      for (let p = 0; p < titles.length; p++) await append(partPdf[ch + '-' + (p + 1)]);
    }
    await append(key);
    // Stamp footers + page numbers on every page after the cover.
    const font = await merged.embedFont(StandardFonts.Helvetica);
    const total = merged.getPageCount();
    const footerText = 'TransformerPath — Transformer Design Curriculum · ' + EDITION + ' (' + EDITION_DATE + ') · ' + spec.volTitle;
    merged.getPages().forEach(function (page, i) {
      if (i === 0) return;
      const w = page.getWidth();
      page.drawText(footerText, { x: 48, y: 26, size: 7.2, font: font, color: rgb(0.42, 0.47, 0.54) });
      const label = 'Page ' + (i + 1) + ' of ' + total;
      page.drawText(label, { x: w - 48 - font.widthOfTextAtSize(label, 7.2), y: 26, size: 7.2, font: font, color: rgb(0.42, 0.47, 0.54) });
    });
    merged.setTitle('Transformer Design Curriculum — ' + spec.volTitle + ' (' + EDITION + ', ' + EDITION_DATE + ')');
    merged.setAuthor('TransformerPath');
    merged.setSubject('PDF snapshot edition of the TransformerPath Learn book. The living edition is on transformerpath.com.');
    const bytes = await merged.save();
    const outPath = path.join(outDir, spec.file);
    fs.writeFileSync(outPath, bytes);
    // Chunked base64 for the text-only push route (mirrors brand/*.b64).
    const b64 = Buffer.from(bytes).toString('base64');
    const CHUNK = 3000000;
    let nChunks = 0;
    for (let i = 0; i * CHUNK < b64.length; i++) {
      fs.writeFileSync(outPath + '.b64-' + String(i).padStart(2, '0'), b64.slice(i * CHUNK, (i + 1) * CHUNK));
      nChunks++;
    }
    console.log(spec.file + ': ' + total + ' pages, ' + bytes.length + ' bytes, ' + nChunks + ' b64 chunks, key starts p.' + built.keyPage);
    return { file: spec.file, pages: total, bytes: bytes.length, chunks: nChunks, words: words };
  }

  const results = [];
  for (const v of VOLUMES) {
    if (only && only !== v.id && only !== 'set') continue;
    if (only === 'set' ) break;
    results.push(await assemble({
      id: v.id, chapters: v.chapters, volTitle: v.title, file: v.file, isSet: false,
      chaptersLabel: 'Chapters ' + v.chapters[0] + '–' + v.chapters[v.chapters.length - 1] + ' of the Transformer Design Curriculum'
    }));
  }
  if (!only || only === 'set') {
    results.push(await assemble({
      id: 'set', chapters: Array.from({ length: 27 }, function (_, i) { return i + 1; }),
      volTitle: 'Complete Set — Volumes 1–3', file: SET_FILE, isSet: true,
      chaptersLabel: 'Chapters 1–27 of the Transformer Design Curriculum — the complete book'
    }));
  }
  fs.writeFileSync(path.join(outDir, 'manifest.json'), JSON.stringify({
    edition: EDITION, editionDate: EDITION_DATE, builtAt: new Date().toISOString(),
    source: 'learn/design/ chapter HTML (same source as the live Learn pages)',
    files: results
  }, null, 2));
  srv.close();
  console.log('done:', JSON.stringify(results));
}

main().catch(function (e) { console.error(e); process.exit(1); });
