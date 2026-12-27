/* Every published public page carries the consent banner and analytics.
 *
 * GA4 audit (2026-12-10): of 6,090 source HTML pages, 5,693 loaded
 * analytics.js but only 104 loaded consent.js, so a first visit landing on
 * a manufacturer/event/tender/claim page never saw the banner and GA4
 * (consent-gated in analytics.js) never fired. 261 indexable public pages
 * loaded neither (all of learn/, guides/, machinery/, education/,
 * rental-emergency/, monitoring/, most utilities/ and services/).
 *
 * build-dist.js calls ensureAnalytics on every published page, the same
 * way it stamps the legal footer, so a generator that forgets the tags
 * cannot silently drop a page type out of measurement again. A second
 * call leaves the page unchanged.
 *
 * Excluded on purpose: admin pages (internal tooling, not audience),
 * hero-3d.html (visual-only homepage iframe; the parent page carries the
 * consent banner, a second one would draw under its scrim — same rule as
 * adsense-inject.js stampHtml), offline.html (service-worker fallback),
 * fo-verify.html and yandex_3a60c13f0b62b4c1.html (verification files,
 * skipped by build-dist before stamping), and meta-refresh redirect stubs
 * (the canonical target records the page_view; counting the stub would
 * double-count). analytics.js itself still refuses to load GA4 off the
 * canonical host or before consent, so stamping is not consent.
 */
'use strict';

var CONSENT_TAG = '<script src="/consent.js" defer></script>';
var ANALYTICS_TAG = '<script src="/analytics.js" defer></script>';

function isExcluded(html, rel) {
  var name = String(rel || '').split('/').pop();
  if (/^admin(?:[-.]|\/)/.test(String(rel || '')) || name === 'admin.html') return true;
  if (name === 'offline.html' || name === 'fo-verify.html' || name === 'yandex_3a60c13f0b62b4c1.html' || name === 'hero-3d.html') return true;
  if (/<meta[^>]+http-equiv\s*=\s*["']refresh["']/i.test(html)) return true;
  return false;
}

function hasScript(html, file) {
  // A mention in copy or a comment is not a loaded tag; require a script src
  // whose path ends with the file name (any relative prefix or ?v= suffix).
  var re = new RegExp('<script\\b[^>]*\\bsrc\\s*=\\s*["\'][^"\']*/' + file.replace('.', '\\.') +
    '(?:\\?[^"\']*)?["\']', 'i');
  var bare = new RegExp('<script\\b[^>]*\\bsrc\\s*=\\s*["\']' + file.replace('.', '\\.') +
    '(?:\\?[^"\']*)?["\']', 'i');
  return re.test(html) || bare.test(html);
}

function ensureAnalytics(html, rel) {
  var source = String(html || '');
  if (!/<\/body>/i.test(source)) return source;
  if (isExcluded(source, rel)) return source;
  var tags = [];
  if (!hasScript(source, 'consent.js')) tags.push(CONSENT_TAG);
  if (!hasScript(source, 'analytics.js')) tags.push(ANALYTICS_TAG);
  if (!tags.length) return source;
  return source.replace(/<\/body>/i, tags.join('\n') + '\n</body>');
}

module.exports = {
  CONSENT_TAG: CONSENT_TAG,
  ANALYTICS_TAG: ANALYTICS_TAG,
  isExcluded: isExcluded,
  hasScript: hasScript,
  ensureAnalytics: ensureAnalytics
};
