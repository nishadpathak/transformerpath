#!/usr/bin/env node
/* Daily Brief newsletter build: preview honesty + sender gate documented.
 * Run: node tests/newsletter-daily-brief.test.js */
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

const subscribe = read('subscribe.html');
check(/Preview: what a Daily Brief issue looks like/.test(subscribe), 'subscribe page shows sample-issue preview');
check(/preview only/.test(subscribe) && /not yet sending/.test(subscribe), 'preview labelled not sending');
check(/127 transformers, 2,100 MVA/.test(subscribe), 'preview carries verified GETCO item');
check(/letter of intent, not a final award/i.test(subscribe), 'preview labels LOI honestly');
check(/not a transformer factory or buyer/.test(subscribe), 'preview carries platform clarifier');
check(!/check your (email|inbox) to confirm/i.test(subscribe), 'no false confirmation promise');

const doc = read('docs/newsletter-daily-brief.md');
check(/no SPF record \(fail\), no\s+DMARC record \(fail\)/.test(doc), 'audit records SPF/DMARC fail');
check(doc.includes('@ TXT v=spf1 include:_spf.google.com ~all'), 'exact SPF record documented');
check(doc.includes('_dmarc TXT v=DMARC1; p=none; rua=mailto:hello@transformerpath.com'), 'exact DMARC record documented');
check(/Welcome email template \(draft — do not send yet\)/.test(doc), 'welcome template is draft-gated');
check(/First issue draft/.test(doc) && /Atlanta Electricals/.test(doc), 'first issue draft present');
check(/No email may be sent until the sender domain is\s+verified/.test(doc), 'send gate stated');

if (failed) { console.error(failed + ' newsletter daily-brief check(s) failed'); process.exit(1); }
console.log('newsletter daily-brief checks passed');
