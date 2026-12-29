/* Paid Learn PDF edition (Edition 1, December 2026).
 *
 * functions/csv-download.js verifies the Stripe session, then this
 * module issues a short-lived HMAC link (same pattern as the CSV and
 * buyer-guide downloads). The link returns the purchased volume PDF
 * stamped at delivery time with the buyer's email: a licence block on
 * the cover and a licence line on every page. Masters are never stamped
 * in advance and are never a public URL.
 *
 * Masters travel as chunked base64 text in data/book-pdfs/
 * (<file>.b64-00, -01, ...) because the snapshot push route cannot
 * carry binary files; they are reassembled here in memory. A plain
 * .pdf beside the chunks (local builds) is used when present.
 *
 * The complete set is delivered as its three volume files: one merged
 * 457-page response would exceed the function response limit, and each
 * volume is the audited unit of Edition 1.
 */
'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const csv = require('./csv-exports');

const FAIL = "We couldn't verify this payment, contact hello@transformerpath.com";
const EDITION_LABEL = 'Edition 1 (December 2026)';

const VOLUMES = {
  vol1: {
    master: 'tp-design-curriculum-vol1-edition1.pdf',
    filename: 'TransformerPath-Design-Curriculum-Vol1-Edition1.pdf',
    label: 'Volume 1 — Design Core (Chapters 1–9)'
  },
  vol2: {
    master: 'tp-design-curriculum-vol2-edition1.pdf',
    filename: 'TransformerPath-Design-Curriculum-Vol2-Edition1.pdf',
    label: 'Volume 2 — Performance, Testing & System (Chapters 10–18)'
  },
  vol3: {
    master: 'tp-design-curriculum-vol3-edition1.pdf',
    filename: 'TransformerPath-Design-Curriculum-Vol3-Edition1.pdf',
    label: 'Volume 3 — Specialist Topics & Data (Chapters 19–27)'
  }
};

const PRODUCTS = {
  book_pdf_vol1: { parts: ['vol1'], label: 'Design Curriculum PDF — Volume 1' },
  book_pdf_vol2: { parts: ['vol2'], label: 'Design Curriculum PDF — Volume 2' },
  book_pdf_vol3: { parts: ['vol3'], label: 'Design Curriculum PDF — Volume 3' },
  book_pdf_set: { parts: ['vol1', 'vol2', 'vol3'], label: 'Design Curriculum PDF — Complete Set (Volumes 1–3)' }
};

function esc(value) {
  return String(value == null ? '' : value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function htmlPage(body) {
  return {
    statusCode: 200,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Robots-Tag': 'noindex, nofollow',
      'X-Content-Type-Options': 'nosniff'
    },
    body: '<!DOCTYPE html>\n<html lang="en" data-theme="dark"><head><meta charset="UTF-8">' +
      '<meta name="viewport" content="width=device-width, initial-scale=1.0">' +
      '<title>Design Curriculum PDF — TransformerPath</title>' +
      '<meta name="robots" content="noindex, nofollow">' +
      '<link rel="stylesheet" href="/style.css?v=14">' +
      '<link rel="icon" href="/brand/favicon.svg" type="image/svg+xml"></head><body>' +
      '<header><div class="container nav"><a href="/" class="logo"><span class="word">Transformer<span class="accent">Path</span></span></a></div></header>' +
      '<main id="main" class="container" style="padding:32px 0 64px;max-width:760px">' +
      '<h1>Transformer Design Curriculum — PDF edition</h1>' + body +
      '<p>Questions: <a href="mailto:hello@transformerpath.com">hello@transformerpath.com</a>.</p>' +
      '</main></body></html>'
  };
}

function failed() {
  return htmlPage(
    '<p id="book-verify-failed">' + esc(FAIL) + '</p>' +
    '<p>The download page did not release the PDF. If you have just paid, use the link in the redirect from checkout, or email us your receipt and we will re-issue your download.</p>' +
    '<p><a href="/book/">Back to the book page</a></p>'
  );
}

function masterDir() {
  const env = String(process.env.BOOK_PDF_DIR || '').trim();
  if (env) return env;
  const candidates = [
    path.join(__dirname, '..', 'data', 'book-pdfs'),
    path.join(process.cwd(), 'data', 'book-pdfs'),
    path.join(__dirname, 'data', 'book-pdfs'),
    path.join('/var/task', 'data', 'book-pdfs')
  ];
  for (let i = 0; i < candidates.length; i++) {
    try {
      if (fs.existsSync(path.join(candidates[i], 'manifest.json'))) return candidates[i];
    } catch (e) { /* try the next location */ }
  }
  return candidates[0];
}

function readMaster(part) {
  const spec = VOLUMES[part];
  if (!spec) return null;
  const dir = masterDir();
  const plain = path.join(dir, spec.master);
  try {
    if (fs.existsSync(plain)) return fs.readFileSync(plain);
  } catch (e) { /* fall through to chunks */ }
  let names = [];
  try {
    names = fs.readdirSync(dir).filter(function (n) {
      return n.indexOf(spec.master + '.b64-') === 0;
    }).sort();
  } catch (e) { return null; }
  if (!names.length) return null;
  const b64 = names.map(function (n) { return fs.readFileSync(path.join(dir, n), 'utf8'); }).join('');
  return Buffer.from(b64.replace(/\s+/g, ''), 'base64');
}

function signFile(secret, sid, product, part, exp) {
  const payload = ['v1', sid, product + ':' + part, String(exp)].join('\n');
  return crypto.createHmac('sha256', String(secret)).update(payload).digest('hex');
}

function verifyFile(secret, sid, product, part, exp, sig, now) {
  if (!secret) return false;
  if (!PRODUCTS[product] || PRODUCTS[product].parts.indexOf(part) === -1) return false;
  if (!/^[A-Za-z0-9_]+$/.test(String(sid || ''))) return false;
  if (!/^[a-f0-9]{64}$/.test(String(sig || ''))) return false;
  const expNum = Number(exp);
  if (!Number.isSafeInteger(expNum)) return false;
  const clock = now == null ? Date.now() : now;
  if (expNum <= clock) return false;
  if (expNum > clock + csv.TTL_MS + 60 * 1000) return false;
  const expected = signFile(secret, sid, product, part, expNum);
  const a = Buffer.from(String(sig));
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

function signedHref(secret, sid, product, part) {
  const exp = Date.now() + csv.TTL_MS;
  const sig = signFile(secret, sid, product, part, exp);
  return '/data/download?dl=' + encodeURIComponent(product) +
    '&part=' + encodeURIComponent(part) +
    '&sid=' + encodeURIComponent(sid) +
    '&exp=' + encodeURIComponent(String(exp)) +
    '&sig=' + encodeURIComponent(sig);
}

async function buyerEmail(secret, sid) {
  try {
    const res = await fetch('https://api.stripe.com/v1/checkout/sessions/' + encodeURIComponent(sid), {
      headers: { Authorization: 'Bearer ' + secret }
    });
    if (!res.ok) return '';
    const session = await res.json();
    return String((session.customer_details && session.customer_details.email) || session.customer_email || '').trim();
  } catch (e) {
    return '';
  }
}

async function stampPdf(masterBytes, email, sid) {
  const { PDFDocument, StandardFonts, rgb } = require('pdf-lib');
  const doc = await PDFDocument.load(masterBytes);
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const fontBold = await doc.embedFont(StandardFonts.HelveticaBold);
  const who = email || ('checkout session ' + String(sid || '').slice(0, 24));
  const line = 'Licensed to ' + who + ' — TransformerPath Design Curriculum, ' + EDITION_LABEL + '. No resale or redistribution.';
  const pages = doc.getPages();
  pages.forEach(function (page, i) {
    if (i === 0) {
      page.drawText('Licensed to ' + who, { x: 48, y: 168, size: 10.5, font: fontBold, color: rgb(0.08, 0.13, 0.19) });
      page.drawText('Personalised copy · ' + EDITION_LABEL + ' · transformerpath.com', { x: 48, y: 152, size: 8.4, font: font, color: rgb(0.42, 0.47, 0.54) });
    } else {
      page.drawText(line, { x: 48, y: 13.5, size: 6.3, font: font, color: rgb(0.42, 0.47, 0.54) });
    }
  });
  return Buffer.from(await doc.save());
}

function fulfilled(secret, sid, params, product) {
  const spec = PRODUCTS[product];
  if (!spec) return failed();
  const links = spec.parts.map(function (part) {
    const v = VOLUMES[part];
    return '<p><a class="btn btn-amber" href="' + esc(signedHref(secret, sid, product, part)) + '">Download ' +
      esc(v.label) + ' (PDF)</a></p>';
  }).join('');
  let extra = '';
  if (product === 'book_pdf_set') {
    extra = '<p><strong>Your $110 upgrade credit:</strong> this set includes $110 toward the $199 Learning web access, valid for 12 months from today. Email ' +
      '<a href="mailto:hello@transformerpath.com">hello@transformerpath.com</a> with this receipt and we will send your personal single-use code — upgrading then costs $89, not $199.</p>';
  }
  return htmlPage(
    '<p id="book-paid">Payment confirmed for the ' + esc(spec.label) + ', ' + EDITION_LABEL + '. ' +
    'These links expire in 15 minutes. Your copy is stamped with the email address used at purchase.</p>' +
    links + extra +
    '<p>This PDF is a dated snapshot: no calculators, animations or updates. The web edition on the book page is the living version.</p>' +
    '<p><a href="/book/">Back to the book page</a></p>'
  );
}

async function signedDownload(secret, query) {
  const product = String(query.dl || '').trim();
  const part = String(query.part || '').trim();
  if (!verifyFile(secret, query.sid, product, part, query.exp, query.sig)) return failed();
  const master = readMaster(part);
  if (!master) return failed();
  const email = await buyerEmail(secret, String(query.sid || ''));
  let bytes;
  try {
    bytes = await stampPdf(master, email, String(query.sid || ''));
  } catch (e) {
    return failed();
  }
  return {
    statusCode: 200,
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': 'attachment; filename="' + VOLUMES[part].filename + '"',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
      'X-Robots-Tag': 'noindex, nofollow'
    },
    body: bytes.toString('base64'),
    isBase64Encoded: true
  };
}

module.exports = {
  FAIL: FAIL,
  PRODUCTS: PRODUCTS,
  VOLUMES: VOLUMES,
  signFile: signFile,
  verifyFile: verifyFile,
  readMaster: readMaster,
  stampPdf: stampPdf,
  failed: failed,
  fulfilled: fulfilled,
  signedDownload: signedDownload
};
