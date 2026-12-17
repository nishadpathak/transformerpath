'use strict';
const fs = require('fs');
const path = require('path');
const assert = require('assert');
const root = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'ecosystem.html'), 'utf8');
const { evaluateUgcSubmission } = require(path.join(root, 'lib/ugc-moderation.js'));

// Page: role entry, honest limits, moderated form, schema, no fakes.
for (const s of ['Student / new engineer', 'Professional engineer', 'Manufacturer / vendor',
  'Utility / buyer / EPC', 'Consultant / liaison', 'not a factory, not a buyer',
  'does not yet offer direct messaging', 'no invented member counts',
  'name="ecosystem-submission"', 'data-netlify="true"', 'CollectionPage',
  'Professional profile request (opt-in)', 'Community technical question',
  'Product / service listing', 'Knowledge document']) {
  assert(html.includes(s), 'ecosystem.html missing: ' + s);
}
assert(!/transfoloop/i.test(html), 'competitor name must not appear');
assert(!/\b\d{2,}\+?\s+(professionals|members|vendors)\b/i.test(html), 'no invented member counts');
for (const href of ['/directory.html', '/rfq.html', '/jobs.html', '/knowledge.html', '/book/', '/claim-profile.html']) {
  assert(html.includes('href="' + href + '"'), 'missing link ' + href);
  const file = href.endsWith('/') ? href.slice(1) + 'index.html' : href.slice(1);
  assert(fs.existsSync(path.join(root, file)), 'link target missing: ' + file);
}

// Moderation gate: new ecosystem types.
assert.strictEqual(evaluateUgcSubmission({ type: 'professional-profile' }).verdict, 'private');
assert.strictEqual(evaluateUgcSubmission({ type: 'professional-profile', wantsPublic: true }).verdict, 'review');
assert.strictEqual(evaluateUgcSubmission({ type: 'professional-profile', wantsPublic: true, consent: true, credentialsVerified: true, reviewed: true }).verdict, 'publish-labelled');
assert.strictEqual(evaluateUgcSubmission({ type: 'professional-profile', wantsPublic: true, publicContact: true }).verdict, 'reject');
assert.strictEqual(evaluateUgcSubmission({ type: 'community-question' }).verdict, 'review');
assert.strictEqual(evaluateUgcSubmission({ type: 'community-question', reviewed: true }).verdict, 'publish-labelled');
assert.strictEqual(evaluateUgcSubmission({ type: 'community-question', reviewed: true, claimsVerified: true }).verdict, 'reject');
assert.strictEqual(evaluateUgcSubmission({ type: 'product-listing', reviewed: true }).verdict, 'review');
assert.strictEqual(evaluateUgcSubmission({ type: 'product-listing', reviewed: true, hasSource: true }).verdict, 'publish-labelled');
assert.strictEqual(evaluateUgcSubmission({ type: 'document' }).verdict, 'park');
assert.strictEqual(evaluateUgcSubmission({ type: 'document', hasSource: true, rightsConfirmed: true, reviewed: true }).verdict, 'publish-labelled');
assert.strictEqual(evaluateUgcSubmission({ type: 'profile', paidStatusInfluences: true }).verdict, 'reject');

console.log('ecosystem-infra OK');
