'use strict';
/* Role-based Learn entry (lesson from competitor review, original copy):
 * student/design/factory/utility/buyer/specialist routes to existing TP
 * surfaces, honest boundaries, no named contributor until verified. */
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
const learn = fs.readFileSync(path.join(root, 'learn.html'), 'utf8');
let fails = 0;
const ok = (c, m) => { if (!c) { console.error('FAIL', m); fails++; } };
ok(learn.includes('id="role-start"'), 'role-start section present');
for (const role of ['Student or new engineer', 'Design engineer', 'Factory, QA or test engineer', 'Utility, maintenance or asset engineer', 'Buyer, EPC or commercial', 'Experienced specialist'])
  ok(learn.includes(role), 'role route: ' + role);
for (const href of ['/learn/design/module-1/', '/book/', '#design-path', '#core-path', '/guides/', '/resources.html', '/tools/rfq-readiness/', '/contribute.html'])
  ok(learn.includes('href="' + href + '"'), 'role link: ' + href);
ok(/is a product certification or accredited PDH/.test(learn), 'honest boundary stated');
ok(/no contributor is named until their credentials are verified/.test(learn), 'contributor verification rule');
ok(!/transfoloop/i.test(learn), 'no competitor name/copy on page');
if (fails) process.exit(1);
console.log('learn-role-start OK');
