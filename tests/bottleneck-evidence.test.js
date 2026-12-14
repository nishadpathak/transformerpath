#!/usr/bin/env node
/* Buyer evidence checklist: sourced rows cite pages already published here,
 * and buyer-dependent rows do not add a statistic or a new citation.
 */
'use strict';

const fs = require('fs');

let failed = 0;
function check(label, pass, detail) {
  if (pass) console.log('  ✓ ' + label);
  else { console.error('  ✗ ' + label + (detail ? ' :: ' + detail : '')); failed++; }
}

const SC = 'https://www.energy.gov/sites/default/files/2022-02/Electric%20Grid%20Supply%20Chain%20Report%20-%20Final.pdf';
const LPT = 'https://www.energy.gov/sites/default/files/2024-10/EXEC-2022-001242%20-%20Large%20Power%20Transformer%20Resilience%20Report%207-10-24.pdf';
const hub = fs.readFileSync('bottlenecks/index.html', 'utf8');
const bush = fs.readFileSync('bottlenecks/bushings/index.html', 'utf8');
const builder = fs.readFileSync('build-bottlenecks.js', 'utf8');

function mainOf(html) {
  const m = html.match(/<main\b[^>]*>([\s\S]*?)<\/main>/i);
  return m ? m[1] : '';
}

const hubMain = mainOf(hub);
const bushMain = mainOf(bush);
const hubChecklist = hubMain.slice(hubMain.indexOf('id="buyer-evidence"'));
const bushChecklist = bushMain.slice(bushMain.indexOf('id="buyer-evidence"'));

check('hub checklist is present', hubChecklist.indexOf('Buyer Evidence and Unknowns Checklist') >= 0);
check('hub sourced claims use only the two reports already on the page', (hubChecklist.match(/class="claim"/g) || []).length >= 4);
const sourced = hubChecklist.match(/<p class="claim">[\s\S]*?<\/p>/g) || [];
sourced.forEach(function (block, i) {
  const hrefs = block.match(/href="(https:[^"]+)"/g) || [];
  const ok = hrefs.length === 1 && (block.indexOf(SC) >= 0 || block.indexOf(LPT) >= 0) && /<time datetime="/.test(block) && block.indexOf('evidence-sourced') >= 0;
  if (!ok) check('sourced claim ' + i + ' stays on an existing report', false, block.slice(0, 180));
});
check('sourced claims were inspected', sourced.length >= 4, String(sourced.length));

['OEM slot confirmation', 'Sub-supplier bushing allocation', 'On-load tap changer allocation', 'Factory acceptance witness dates', 'Type-test validity'].forEach(function (label) {
  check('hub marks ' + label + ' buyer-dependent', hubChecklist.indexOf(label) >= 0 && hubChecklist.indexOf('data-evidence="buyer-dependent"') >= 0);
});
const unknowns = hubChecklist.match(/<li data-evidence="buyer-dependent">[\s\S]*?<\/li>/g) || [];
check('five buyer-dependent rows', unknowns.length === 5, String(unknowns.length));
unknowns.forEach(function (row, i) {
  if (/href="https:/.test(row)) check('unknown row ' + i + ' has no new citation', false);
  if (/\d+(?:\.\d+)?\s*%|\$\d/.test(row)) check('unknown row ' + i + ' has no new statistic', false);
});
check('unknown rows were inspected', unknowns.length === 5);

check('bushings checklist points at the hub', bushChecklist.indexOf('href="/bottlenecks/#buyer-evidence"') >= 0 && bushChecklist.indexOf('Sub-supplier bushing allocation') >= 0);
check('bushings checklist adds no external source', (bushChecklist.match(/href="https:/g) || []).length === 0);
check('builder is the source of the checklist', builder.indexOf('Buyer Evidence and Unknowns Checklist') >= 0 && builder.indexOf('data-evidence="buyer-dependent"') >= 0);
check('checklist does not name a person or a brand city', !/\bNishad\b|\bDubai\b|\bUAE\b/i.test(hubChecklist + bushChecklist));

if (failed) {
  console.error('BOTTLENECK EVIDENCE FAILED (' + failed + ')');
  process.exit(1);
}
console.log('BOTTLENECK EVIDENCE OK');
