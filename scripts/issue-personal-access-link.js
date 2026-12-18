#!/usr/bin/env node
/* Issue a personal Learning access link for a known buyer.
 *
 * Usage (secret comes from the environment, never from the repo):
 *   TP_PERSONAL_ACCESS_SECRET=... node scripts/issue-personal-access-link.js \
 *     --email buyer@example.com --plan learning --until 2027-12-14 \
 *     [--next /learn/design/chapter-4/]   (lesson to reopen after unlocking)
 *
 * Prints the link (token in the URL fragment) plus the jti to record
 * privately for revocation (TP_PERSONAL_ACCESS_REVOKED_JTIS). The same
 * secret must be set in Netlify env for the link to redeem; rotating it
 * revokes all links. Send the link only to the bound email address.
 */
'use strict';
const personal = require('../functions/lib/personal-access');

function arg(name, fallback) {
  const i = process.argv.indexOf('--' + name);
  return i >= 0 && process.argv[i + 1] ? process.argv[i + 1] : fallback;
}

const email = arg('email', '');
const plan = arg('plan', 'learning');
const until = arg('until', '');
const days = Number(arg('days', '365'));
const base = arg('base', 'https://transformerpath.com/learn.html');
const version = Number(arg('version', '1'));

if (!personal.configured()) {
  console.error('TP_PERSONAL_ACCESS_SECRET is not set in this environment; refusing to issue an unverifiable link.');
  process.exit(1);
}
if (!email) { console.error('--email is required (the link is bound to it).'); process.exit(1); }

const issued = personal.issue({
  email, plan, version,
  expiresAt: until ? until + 'T23:59:59Z' : undefined,
  ttlSeconds: until ? undefined : days * 24 * 3600,
});
if (!issued) { console.error('Could not issue link (check email, plan and expiry).'); process.exit(1); }

const next = arg('next', '');
const safeNext = require('../functions/lib/access-link-mail').safeNext(next);
if (next && !safeNext) { console.error('--next must be a site path such as /learn/design/chapter-4/'); process.exit(1); }
console.log('link: ' + base + '#access=' + issued.token + (safeNext ? '&next=' + encodeURIComponent(safeNext) : ''));
console.log('jti (record privately for revocation): ' + issued.jti);
console.log('plan: ' + issued.plan + '  expires: ' + new Date(issued.exp * 1000).toISOString());
