#!/usr/bin/env node
/* UI/accessibility quick wins stay in place:
 *  - WCAG AA contrast for muted/accent/green text tokens (computed, not eyeballed)
 *  - visible :focus-visible ring, amber on dark surfaces
 *  - prefers-reduced-motion honoured in the shared sheets
 *  - >=44px touch targets for nav/filter controls
 *  - filter result counts announced via aria-live (central, in tp-nav.js)
 *  - main hubs keep a single h1 with no skipped heading levels
 */
'use strict';
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');

let failed = 0;
function check(cond, msg) {
  if (!cond) { failed++; console.error('FAIL ' + msg); }
  else console.log('ok ' + msg);
}

/* ── Contrast, computed from the actual design tokens ─────────────────── */
function lum(hex) {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((v) => (v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}
function ratio(a, b) {
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}
const style = read('style.css');
function token(blockRe, name) {
  const block = style.match(blockRe)[0];
  const m = block.match(new RegExp(name + ':\\s*(#[0-9a-fA-F]{6})'));
  return m && m[1].toLowerCase();
}
const light = /^:root \{[^}]*\}/m;
const dark = /^:root\[data-theme="dark"\] \{[^}]*\}/m;
const pairs = [
  ['light muted on bg', token(light, '--muted'), token(light, '--bg')],
  ['light muted on card', token(light, '--muted'), token(light, '--card')],
  ['light accent (link/outline text) on bg', token(light, '--accent'), token(light, '--bg')],
  ['light green-text on card', token(light, '--green-text'), token(light, '--card')],
  ['dark muted on bg', token(dark, '--muted'), token(dark, '--bg')],
  ['dark muted on card', token(dark, '--muted'), token(dark, '--card')],
  ['dark accent on bg', token(dark, '--accent'), token(dark, '--bg')],
  ['dark green-text on card', token(dark, '--green-text'), token(dark, '--card')],
  ['amber on navy (dark surfaces)', token(light, '--amber'), token(light, '--navy')],
];
pairs.forEach(([label, fg, bg]) => {
  check(!!fg && !!bg && ratio(fg, bg) >= 4.5,
    label + ' ' + fg + ' on ' + bg + ' = ' + (fg && bg ? ratio(fg, bg).toFixed(2) : '?') + ':1 >= 4.5 (WCAG AA)');
});
/* Amber/green must not come back as small text on light surfaces. */
check(!/\.badge-verified \{ color: var\(--green\)/.test(style),
  'badge-verified uses --green-text, not --green (3.30:1 on white)');
check(!/\.kg-quick-pill:hover[^{]*\{[^}]*color: var\(--amber\)/.test(style),
  'quick-pill hover text is not amber-on-light (2.03:1)');
check(!/\.kg-card-title:hover \{\s*color: var\(--amber\)/.test(style),
  'card-title hover text is not amber-on-light');

/* ── Focus visibility ─────────────────────────────────────────────────── */
check(/:focus-visible \{\s*outline: 3px solid var\(--accent\)/.test(style),
  'style.css: global 3px :focus-visible ring');
check(/header :focus-visible[^{]*\{[^}]*outline-color: var\(--amber\)/.test(style),
  'style.css: amber focus ring on dark header/footer/hero surfaces');
check(/\.tpnav a:focus-visible/.test(read('tp-nav.css')),
  'tp-nav.css: nav links have :focus-visible ring');
check(/\.tp-theme-toggle:focus-visible/.test(read('tp-theme.css')),
  'tp-theme.css: theme toggle has :focus-visible ring');

/* ── Reduced motion ───────────────────────────────────────────────────── */
['style.css', 'tp-nav.css', 'tp-theme.css'].forEach((f) => {
  check(read(f).includes('@media (prefers-reduced-motion: reduce)'),
    f + ': prefers-reduced-motion block present');
});
check(/@media \(prefers-reduced-motion: reduce\) \{\s*\*, \*::before, \*::after \{[^}]*animation-duration: 0\.001ms !important;[^}]*transition-duration: 0\.001ms !important;[^}]*scroll-behavior: auto !important;/.test(style),
  'style.css: reduced motion kills animation/transition/smooth-scroll site-wide');

/* ── Touch targets >= 44px for nav/filter controls ────────────────────── */
const targets = [
  ['style.css', /\.nav-links \.nav-group-label \{[^}]*min-height: 44px/, 'nav group label'],
  ['style.css', /\.nav-links \.nav-mega a \{[^}]*min-height: 44px/, 'nav mega-menu link'],
  ['style.css', /\.filters button \{[^}]*min-height: 44px/, 'filter button'],
  ['style.css', /\.kg-tab-btn \{[^}]*min-height: 44px/, 'directory tab button'],
  ['style.css', /\.kg-quick-pill \{[^}]*min-height: 44px/, 'quick filter pill'],
  ['style.css', /\.btn \{[^}]*min-height: 44px/, 'button'],
  ['style.css', /\.follow-btn \{[^}]*min-height: 44px/, 'follow button'],
  ['tp-nav.css', /\.tpnav a,\s*\.tpnav \.tpnav-more-btn \{[^}]*min-height: 44px/, 'top nav link / More button'],
  ['tp-nav.css', /\.tpnav-dropdown-panel a \{[^}]*min-height: 44px/, 'nav dropdown link'],
  ['tp-nav.css', /\.tpnav-more-panel a \{[^}]*min-height: 44px/, 'More panel link'],
  ['tp-theme.css', /\.tp-theme-toggle \{[^}]*min-height: 44px/, 'theme toggle'],
];
targets.forEach(([f, re, label]) => check(re.test(read(f)), f + ': ' + label + ' min-height 44px'));

/* ── Filter result counts announced ───────────────────────────────────── */
const navJs = read('tp-nav.js');
check(navJs.includes("setAttribute('aria-live', 'polite')"),
  'tp-nav.js: sets aria-live=polite on filter result counts');
['#count', '#vndVisibleCount', '#accCounts', '#kh-count', '[data-result-count]'].forEach((sel) => {
  check(navJs.includes(sel), 'tp-nav.js: live-region selector covers ' + sel);
});
check(read('tp-directory.js').includes('aria-live="polite"'),
  'tp-directory.js: directory results status keeps aria-live');

/* ── Heading hierarchy on main hubs ───────────────────────────────────── */
['index.html', 'manufacturers.html', 'directory.html', 'intel.html',
 'learn.html', 'tenders.html', 'events.html', 'pricing.html'].forEach((f) => {
  const levels = [...read(f).matchAll(/<h([1-6])[\s>]/g)].map((m) => Number(m[1]));
  const skips = levels.some((lvl, i) => i > 0 && lvl > levels[i - 1] + 1);
  check(levels.filter((l) => l === 1).length === 1 && !skips,
    f + ': single h1, no skipped heading levels');
});

if (failed) { console.error(failed + ' ui-a11y failure(s)'); process.exit(1); }
console.log('ui-a11y quick wins OK');
