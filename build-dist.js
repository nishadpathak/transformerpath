#!/usr/bin/env node
/* build-dist.js — assemble the PUBLIC deploy artifact in dist/.
 *
 * WHY THIS EXISTS
 * ---------------
 * The site used publish = "." , which deploys the entire working folder. Every
 * internal file was therefore on the CDN by default, "protected" only by a
 * denylist of 404 redirects in netlify.toml. That denylist could not hold:
 *
 *   - Netlify matches redirect rules case-SENSITIVELY but serves files
 *     case-INSENSITIVELY, so /_docs/x.md returned 404 while /_Docs/x.md
 *     returned 200. Both book manuscripts, the RAKEZ feasibility workbook and
 *     a private customer reply were publicly downloadable this way.
 *   - A folder rule like "/Transformer Radiators/*" blocked the directory
 *     index but still served the files inside it.
 *   - Moving the folders out of the root is not durable either:
 *     audit-manufacturers.js:172 WRITES _private/census-audit.json on every
 *     run, so the directory reappears at the next build.
 *
 * The fix is an ALLOWLIST. Nothing reaches dist/ unless it is named here, so a
 * new internal file added next year is excluded by default rather than by
 * somebody remembering to add a rule.
 *
 * SERVERLESS FUNCTIONS ARE NOT AFFECTED. Netlify reads the functions directory
 * from netlify.toml's `functions` key, which is independent of `publish`. So
 * functions/lib/masterclass-chapters.js still bundles into the deployed
 * function and stays reachable through the gated endpoint — but is no longer
 * served as a static file. That closes the 210 KB paid-content exposure.
 *
 * This runs LAST, after every generator. It copies, then stamps the AdSense
 * loader and one in-content slot onto article and learn pages only. Every
 * other published page has those tags removed. Source files stay untouched.
 *
 * Run: node build-dist.js
 */
'use strict';
const fs = require('fs');
const path = require('path');
const { stampHtml } = require('./adsense-inject');
const { ensureLegalFooter } = require('./lib/legal-footer');
const { hasPage: hasEditorialAffiliate, render: renderEditorialAffiliate } = require('./lib/editorial-affiliates');
const { ensureSiteX, chromeGaps } = require('./lib/site-x');
const { ensureSkipTarget } = require('./lib/skip-target');
const { ensureAnalytics, isExcluded, hasScript } = require('./lib/analytics-stamp');
const { rootAbsoluteAssets } = require('./lib/shadow-asset-paths');

const DIST = 'dist';

/* ── The allowlist ────────────────────────────────────────────────────────
   Derived by scanning all 1,695 pages for the assets they actually reference
   (src/href/fetch), not by guessing. Re-derive if the site gains a new asset
   class: the verification gate below will fail loudly rather than silently
   shipping a broken page. */

// Whole directories copied verbatim — served content only.
const DIRS = [
  'accessories', 'ai-lab', 'ar', 'tr', 'fr', 'de', 'hi', 'es', 'pt-br', 'applications', 'admin', 'approved-vendors', 'book', 'books', 'brand', 'case-studies', 'checkout', 'claim-listing', 'tools', 'engineer-track', 'epc', 'guides', 'learn', 'laboratories', 'logistics', 'education', 'monitoring', 'recycling', 'services', 'rental-emergency', 'jobs',
  'components', 'directory', 'events', 'speakers', 'grids', 'intel', 'knowledge', 'machinery', 'manufacturers', 'suppliers',
  'markets', 'materials', 'media', 'parts', 'projects', 'buy-early', 'spare-capacity', 'lead-times', 'bottlenecks', 'factory-capacity', 'commissioning-jobs', 'templates', 'tenders', 'tender-watch', 'data-centre-stages', 'topics', 'utilities',
  'viz', 'vendor', 'workspace-hub',
  'resources', 'social', 'students', 'charities',
];

// Individual files from directories that are NOT wholly public.
const FILES_FROM_MIXED_DIRS = [
  'lib/event-search.js',        // event search resolution for search.html
  'lib/event-calendar-cards.js', // shared Events page grouping and location labels
  'lib/job-board.js',           // jobs page and the review queue; rules, not a data file
  'lib/rfq-leads.js',           // RFQ consent, redaction, and the 5-supplier cap
  'lib/rfq-board.js',           // public reply columns, stage, and record kind
  'lib/provenance-badge.js',    // shared provenance badge, loaded by public pages
  'lib/listing-media.js',       // Verified logo, catalogue PDF and photo gallery
  'lib/profile-claims.js',      // Structured manufacturer claims, empty field is an em dash
  'lib/supplier-passport.js',   // Passport form, off unless the flag is on
  'lib/component-availability.js', // Availability listings, off unless the flag is on
  'lib/saved-design.js',        // calculator save/open snapshot helper
  'lib/tender-saved-searches.js', // tender board saved searches and portal alert signup
  'lib/dga-interpret.js',       // free DGA interpreter; the PDF is built in the function
  'lib/eu-core-duty.js',        // duty checker: EU incorporated-core safeguard estimate
  'lib/bid-evaluator.js',       // quote evaluator: price plus buyer loss rates
  'lib/order-by-date.js',
  'lib/google-workspace.js',     // Google sign-in/export helpers; least-privilege scopes
  'lib/google-sync.js',          // Google revision sync; identity verified server-side only
  'lib/rfq-readiness.js',        // inquiry/RFQ readiness rules; unstated stays To confirm
  'lib/rfq-modal.js',            // RFQ brief modal from 3D views; copy-only, no submission
  'lib/ai-3d-engineering.js',    // AI+3D subsystem checklists/prompts/handoff; To confirm, never guessed
  'lib/tender-tracker.js',        // tender tracker ingestion/dedupe/classification/QA rules       // order planner: published lead times only
  'lib/commissioning-jobs.js',  // HV/MV board filter; payment does not publish a row
  'lib/learning-catalog.js',    // Skills Passport and engineer-track progress catalog
  'js/tp-grid-calc.js',         // Grid Lab formulas; js/ is not copied wholesale
  'js/tp-grid-lab.js',          // Grid Lab scene; production 404'd these and the canvas never started
];

// Runtime JavaScript at the root, derived from what pages actually load.
const ROOT_JS = [
  'analytics.js', 'breakeven-calculator.js', 'checkout-email.js', 'claim-listing.js', 'consent.js', 'course-gate.js', 'data-checkout.js', 'event-badges.js', 'fem-leakage.js',
  'follow-button.js', 'form-notify.js', 'intel-feed-ui.js', 'material-latest.js', 'quote-request.js', 'rfq-engine.js',
  'site-stats.js', 'supabase-config.js', 'supabase.js', 'sw.js',
  'directory-nav.js', // header link to directory sections; stamped pages and data.html load it
  'tp-affiliate.js', 'tp-directory.js', 'tp-feedback.js', 'tp-freshness.js', 'tp-nav.js', 'tp-pwa.js', 'tp-parts.js', 'tp-learn.js',
  'google-auth-config.js', 'tp-auth.js',
  'tp-theme.js', 'tp-shortlist.js', 'tp-shortlist-pilot.js', 'tp-watchlist.js', 'map.js',
  'tp-webgl-gate.js', 'paid-checkout.js', 'listing-payment.js', 'jobs-rfq-pay.js',
  'tp-3d-core.js', 'tp-canvas-scroll.js', 'tp-label-layout.js', 'tp-power-assembly.js', 'tp-oil-assembly.js',
  'tp-castresin-assembly.js', 'tp-ct-assembly.js',
  'part-ecosystem.js', 'component-3d-bridge.js',
  'tp-lab-geometry.js', 'tp-lab-engine.js',
];

// Everything else at the root that must ship.
const ROOT_OTHER = [
  'robots.txt', 'llms.txt', 'llms-full.txt', 'ads.txt', 'sitemap.xml', 'intel-feed.xml',
  '708542dc0d4469cd0eb65a3ffd32300c.txt', // IndexNow key file
  'manifest.webmanifest', 'favicon.ico', 'apple-touch-icon.png',
  '_redirects', '_headers',
];

// The example test report is the one public PDF. Paid guides are built inside
// functions and are not copied here. Any other PDF still fails the gate below.
const PUBLIC_PDFS = new Set(['test-report-sample.pdf']);

// Root stylesheets — small and fully enumerable.
const ROOT_CSS_RE = /\.css$/;

/* ── Forbidden in the output, whatever the allowlist says ──────────────────
   The gate is the real protection: if any of these ever appear in dist/, the
   build fails rather than deploying. Belt and braces. */
const FORBIDDEN_PATTERNS = [
  /\.pdf$/i, /\.sql$/i, /\.xlsx?$/i, /\.docx?$/i, /\.md$/i, /\.py$/i,
  /(^|\/)[^/]* \d{1,2}(\.[^./]+)?$/,   // conflict copies — backstop for the skip above
  /^_private\//, /^_docs\//, /^_partials\//, /^tests\//, /^supabase\//,
  /^functions\//, /^engine\//, /^archive\//, /^transformerpath-site\//,
  /^transformerpath\//,  // Maghreb nested fork — never publish alongside root site
  /^Transformer Equipments\//, /^Transformer Radiators\//,
  /^build-.*\.js$/, /^check-.*\.js$/, /^audit-.*\.js$/, /^merge-.*\.js$/,
  /^_region_.*\.json$/, /^_final_.*\.json$/, /^_sync_diag\.js$/,
  /^_merge_validate\.js$/, /^americas_transformer_projects.*\.json$/,
  /^asia_transformer_projects\.json$/, /^netlify\.toml$/, /^package(-lock)?\.json$/,
  /^stamp-intel\.js$/, /^bump-assets\.js$/, /^build_ssr\.js$/, /^build\.py$/,
  /^data\/commerce-intel\.json$/,
  /^data\/engineer-track-paid\.json$/,
  /^data\/backup/i,
  /pre-sprint/i,
  /^data\/paid-listings\.json$/,
  /^data\/csv-exports\//,
  /\.csv$/i,
];

/* iCloud Drive / macOS conflict copies ("index 2.html", "usa 2/"). The site folder
   lives in iCloud; concurrent writes on 10 Sept produced 83 of them, and one reached
   dist/ as a stale page with the old navigation. They are never deployable content. */
const CONFLICT_COPY = / \d{1,2}(\.[^./]+)?$/;
const skippedConflicts = [];

function rm(p) { try { fs.rmSync(p, { recursive: true, force: true }); } catch (e) {} }

const OUTREACH_KEYS = {
  never_contact: 1,
  do_not_contact: 1,
  outreach_flag: 1,
  contact_flag: 1,
  outreach_flags: 1,
  no_email_outreach: 1
};
function stripOutreach(value) {
  if (Array.isArray(value)) return value.map(stripOutreach);
  if (!value || typeof value !== 'object') return value;
  const out = {};
  Object.keys(value).forEach(function (key) {
    if (OUTREACH_KEYS[key]) return;
    out[key] = stripOutreach(value[key]);
  });
  return out;
}
function copyFile(src, destRel) {
  const dest = path.join(DIST, destRel);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  if (destRel.indexOf('data/') === 0 && /\.json$/i.test(destRel)) {
    const data = JSON.parse(fs.readFileSync(src, 'utf8'));
    fs.writeFileSync(dest, JSON.stringify(stripOutreach(data), null, 2) + '\n');
    return;
  }
  if (hasEditorialAffiliate(destRel)) {
    fs.writeFileSync(dest, renderEditorialAffiliate(destRel, fs.readFileSync(src, 'utf8')));
    return;
  }
  fs.copyFileSync(src, dest);
}

function copyDir(dir) {
  if (!fs.existsSync(dir)) return 0;
  let n = 0;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (e.name.startsWith('.')) continue;            // .DS_Store and friends
    if (CONFLICT_COPY.test(e.name)) { skippedConflicts.push(path.join(dir, e.name)); continue; }
    const p = path.join(dir, e.name);
    // Never copy internal prospect intelligence / discovery-ops artifacts to the public distribution
    if (p === 'data/commerce-intel.json' || p === 'data/engineer-track-paid.json') continue;
    if (p === 'data/paid-listings.json') continue;
    if (p === 'data/gcc-weekly-linkedin-pack.json') continue;
    if (p === 'data/gcc-sep-2026-discovery-input.json' || p === 'data/gcc-coverage-report.json') continue;
    // Pre-sprint CRM snapshots (data/backup-pre-sprint/commerce-intel.json and
    // the rest of that generation) must never reach the CDN. The root
    // commerce-intel 404 does not cover this copy.
    if (/(^|\/)backup[^/]*$/.test(p) || /pre-sprint/i.test(p)) continue;
    // Tracked ops files under a public directory (schemas, logo studies, notes,
    // and local generators such as brand/logo-concepts/render_previews.py)
    // stay in git but never ship on the CDN. Skipping them here keeps a
    // preview script in a public folder from failing the production build.
    // The dist gate rejects these extensions if a copy still gets through.
    if (/\.(sql|py|md)$/i.test(e.name)) continue;
    if (e.isDirectory()) n += copyDir(p);
    else { copyFile(p, p); n++; }
  }
  return n;
}

// ── Build ─────────────────────────────────────────────────────────────────
rm(DIST);
fs.mkdirSync(DIST, { recursive: true });

let count = 0;

// Internal operator/draft pages that must never ship.
const INTERNAL_ROOT_HTML = new Set(['gcc-weekly-pack.html', 'health.html']);

// 1. Every served HTML page at the root.
for (const f of fs.readdirSync('.')) {
  if (CONFLICT_COPY.test(f)) { skippedConflicts.push(f); continue; }
  if (INTERNAL_ROOT_HTML.has(f)) continue;
  if (f.endsWith('.html')) {
    copyFile(f, f);
    count++;
  }
  else if (ROOT_CSS_RE.test(f)) { copyFile(f, f); count++; }
}

// Link the pilot from generated directory pages without storing copies of their output.
for (const [file, wrap] of [['directory.html', 'directory-wrap'], ['accessories.html', 'acc-wrap']]) {
  const target = path.join(DIST, file);
  const html = fs.readFileSync(target, 'utf8');
  const main = '<main id="main" tabindex="-1" class="' + wrap + '">';
  if (!html.includes(main)) throw new Error('Find a Part link: missing ' + file + ' main element');
  const link = '<p style="margin:0 0 1rem"><a href="/find-a-part.html" style="font-weight:750;color:var(--accent)">Find a transformer part →</a> Browse bushings, gaskets and tap changers by model and specification.</p>';
  fs.writeFileSync(target, html.replace(main, main + '\n  ' + link));
}

// 2. Runtime JS + static root files.
for (const f of ROOT_JS.concat(ROOT_OTHER)) {
  if (fs.existsSync(f)) { copyFile(f, f); count++; }
  else console.warn('  ! allowlisted but missing: ' + f);
}
for (const f of PUBLIC_PDFS) {
  if (!fs.existsSync(f)) {
    console.error('DIST GATE FAILED — public PDF missing: ' + f);
    process.exit(1);
  }
  copyFile(f, f);
  count++;
}

// Partial sitemaps exist only after the URL or byte cap in lib/sitemap-split.js.
for (const f of fs.readdirSync('.')) {
  if (/^sitemap-[a-z0-9-]+\.xml$/.test(f)) { copyFile(f, f); count++; }
}

// 3. Public directories. data/ is NOT copied wholesale — only JSON files
// that shipped HTML/JS actually reference (see step 5).
for (const d of DIRS) count += copyDir(d);

// 4. Individual files from mixed directories.
for (const f of FILES_FROM_MIXED_DIRS) {
  if (fs.existsSync(f)) { copyFile(f, f); count++; }
  else console.warn('  ! allowlisted but missing: ' + f);
}

// 5. data/*.json allowlist, derived from references in the artifact.
const DATA_REF = /data\/([A-Za-z0-9_.\/-]+\.json)/g;
const dataRefs = new Set();
(function scanRefs(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) { scanRefs(p); continue; }
    if (!/\.(html|js|xml|webmanifest)$/i.test(e.name)) continue;
    const text = fs.readFileSync(p, 'utf8');
    let m;
    DATA_REF.lastIndex = 0;
    while ((m = DATA_REF.exec(text))) {
      if (m[1].includes('..')) continue;
      dataRefs.add(m[1]);
    }
  }
})(DIST);

function dataForbidden(rel) {
  return /backup/i.test(rel) || /pre-sprint/i.test(rel) ||
    rel === 'commerce-intel.json' || rel === 'engineer-track-paid.json' ||
    rel === 'paid-listings.json' ||
    rel.indexOf('csv-exports/') === 0 ||
    /\.csv$/i.test(rel) ||
    rel === 'gcc-sep-2026-discovery-input.json' || rel === 'gcc-coverage-report.json' ||
    /\.sql$/i.test(rel);
}

let dataCopied = 0;
const dataMissing = [];
for (const rel of dataRefs) {
  if (dataForbidden(rel)) {
    console.warn('  ! data reference not published: data/' + rel);
    continue;
  }
  const src = path.join('data', rel);
  if (!fs.existsSync(src) || !fs.statSync(src).isFile()) {
    dataMissing.push(rel);
    continue;
  }
  copyFile(src, path.join('data', rel));
  dataCopied++;
}
console.log('data allowlist: ' + dataCopied + ' JSON files referenced by dist HTML/JS');
if (dataMissing.length) {
  console.warn('  ! referenced data JSON not in source (' + dataMissing.length + '):');
  dataMissing.slice(0, 12).forEach(function (r) { console.warn('      data/' + r); });
}

// 6. AdSense loader and one collapsed in-content slot on article and learn
//    pages. Every other published page has the loader and manual slots removed.
let stamped = 0;
let stampErrors = 0;
(function stampWalk(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) { stampWalk(p); continue; }
    if (!e.name.endsWith('.html')) continue;
    const rel = path.relative(DIST, p).split(path.sep).join('/');
    // Ownership and webmaster verification files must be published byte-for-byte
    // (no footer, consent, or ads).
    if (rel === 'fo-verify.html' || rel === 'yandex_3a60c13f0b62b4c1.html') continue;
    let html;
    try { html = fs.readFileSync(p, 'utf8'); }
    catch (err) { console.error('  ! unreadable ' + rel); stampErrors++; continue; }
    let next;
    try {
      next = ensureAnalytics(ensureSkipTarget(ensureSiteX(ensureLegalFooter(stampHtml(html, rel)))), rel);
      // Netlify also serves published root files at /name/, even without an
      // explicit rewrite or sibling directory. Their links still belong to
      // the site root. Preserve intentional local links in real subdirectories.
      if (!rel.includes('/')) next = rootAbsoluteAssets(next);
    }
    catch (err) {
      console.error('  ! adsense stamp failed for ' + rel + ': ' + err.message);
      stampErrors++;
      continue;
    }
    if (next !== html) { fs.writeFileSync(p, next); stamped++; }
    if (!isExcluded(next, rel) && !(hasScript(next, 'consent.js') && hasScript(next, 'analytics.js'))) { console.error('  ! analytics stamp missing on ' + rel); stampErrors++; }
    const gaps = chromeGaps(next);
    if (gaps.length) {
      console.error('  ! X account link missing on ' + rel + ': ' + gaps.join(', '));
      stampErrors++;
    }
  }
})(DIST);
console.log('AdSense stamp: ' + stamped + ' HTML page(s) updated.');
if (stampErrors) {
  console.error('DIST GATE FAILED — AdSense stamp could not update ' + stampErrors + ' page(s).');
  process.exit(1);
}

// ── Verification gate ─────────────────────────────────────────────────────
const offenders = [];
(function scan(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) { scan(p); continue; }
    const rel = path.relative(DIST, p).split(path.sep).join('/');
    if (PUBLIC_PDFS.has(rel)) continue;
    if (FORBIDDEN_PATTERNS.some((re) => re.test(rel))) offenders.push(rel);
  }
})(DIST);

const bytes = (function size(dir) {
  let t = 0;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    t += e.isDirectory() ? size(p) : fs.statSync(p).size;
  }
  return t;
})(DIST);

if (skippedConflicts.length) {
  console.warn('  ! skipped ' + skippedConflicts.length + ' iCloud conflict cop' + (skippedConflicts.length === 1 ? 'y' : 'ies') + ' — clean them out of the source folder:');
  skippedConflicts.slice(0, 8).forEach((c) => console.warn('      ' + c));
}
console.log('dist/ assembled: ' + count + ' root/allowlisted entries, ' +
  (bytes / 1048576).toFixed(1) + ' MB total');

if (offenders.length) {
  console.error('\nDIST GATE FAILED — private or build-only files reached the artifact:');
  offenders.slice(0, 40).forEach((o) => console.error('  ' + o));
  if (offenders.length > 40) console.error('  … and ' + (offenders.length - 40) + ' more');
  process.exit(1);
}

// A page that references a same-origin script the allowlist did not copy 404s
// in production (Grid Lab's engine did this). Fail the build instead.
const SCRIPT_SRC = /<script\b[^>]*\bsrc=["']([^"']+)["']/gi;
const missingScripts = [];
(function scanScripts(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) { scanScripts(p); continue; }
    if (!e.name.endsWith('.html')) continue;
    const rel = path.relative(DIST, p);
    const html = fs.readFileSync(p, 'utf8');
    let m;
    SCRIPT_SRC.lastIndex = 0;
    while ((m = SCRIPT_SRC.exec(html))) {
      let src = m[1].split('#')[0].split('?')[0];
      if (!src || /^(https?:)?\/\//i.test(src) || src.startsWith('data:')) continue;
      if (src.startsWith('/')) src = src.slice(1);
      else src = path.posix.normalize(path.posix.join(path.posix.dirname(rel.split(path.sep).join('/')), src));
      if (src.startsWith('../') || src.includes('..')) continue;
      const abs = path.join(DIST, src);
      if (!fs.existsSync(abs) || !fs.statSync(abs).isFile()) missingScripts.push(rel + ' → ' + src);
    }
  }
})(DIST);
if (missingScripts.length) {
  console.error('\nDIST GATE FAILED — published HTML references a script that was not copied:');
  missingScripts.slice(0, 40).forEach((o) => console.error('  ' + o));
  if (missingScripts.length > 40) console.error('  … and ' + (missingScripts.length - 40) + ' more');
  process.exit(1);
}

// Sitemap locs are public URLs. A page that exists in git but is not copied
// (the commissioning board did this) is a production 404. Fail the build.
const { auditDistSitemap } = require('./scripts/check-dist-sitemap');
const sitemapMisses = auditDistSitemap(DIST);
if (sitemapMisses.length) {
  console.error('\nDIST GATE FAILED — a sitemap URL is not a file in dist:');
  sitemapMisses.slice(0, 40).forEach((o) => console.error('  ' + o));
  if (sitemapMisses.length > 40) console.error('  … and ' + (sitemapMisses.length - 40) + ' more');
  process.exit(1);
}
console.log('DIST GATE OK — no private, manuscript, build-script or internal file in the artifact.');
