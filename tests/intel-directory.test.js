#!/usr/bin/env node
/* Intel publish gate (Nishad, 23 Dec 2026): every company named in Intel
 * (buyer/awardee) must also be listed in a directory, or held with a
 * recorded reason in scripts/audit-intel-directory.js. Run before merging
 * any Intel edition; fix gaps with:
 *   node scripts/audit-intel-directory.js --apply
 * then rebuild directory pages (build-directory-batch.js, build-utilities.js).
 */
'use strict';
const { execFileSync } = require('child_process');
const path = require('path');
try {
  const out = execFileSync(process.execPath, [path.join(__dirname, '..', 'scripts', 'audit-intel-directory.js'), '--check'], { encoding: 'utf8' });
  console.log(out.trim().split('\n').slice(0, 2).join('\n'));
  console.log('intel-directory: OK — all Intel companies listed or held with reason');
} catch (e) {
  console.error(String(e.stdout || e.message));
  console.error('intel-directory: FAIL — run node scripts/audit-intel-directory.js --apply');
  process.exit(1);
}
