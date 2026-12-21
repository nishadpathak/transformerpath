#!/usr/bin/env node
/* Six primary destinations with focused dropdowns (2026-12-17 UX):
 * Intel, Directory, Engineering, Learn, For Buyers, Pricing.
 * The phone panel is closed until the menu opens. */
'use strict';
const fs = require('fs');

let failed = 0;
function check(label, pass, detail) {
  if (pass) console.log('  ✓ ' + label);
  else { console.error('  ✗ ' + label + (detail ? ' :: ' + detail : '')); failed++; }
}

const PRIMARY = ['Intel', 'Directory', 'Engineering', 'Learn', 'For Buyers', 'Pricing'];
const html = fs.readFileSync('index.html', 'utf8');
const nav = html.slice(html.indexOf('<nav class="tpnav"'), html.indexOf('</nav>'));
const bar = nav.slice(0, nav.indexOf('class="tpnav-utils"'));
const css = fs.readFileSync('tp-nav.css', 'utf8');

console.log('=== NAV TRIM ===');
PRIMARY.forEach(function (label) {
  check(label + ' stays in the bar', bar.indexOf('>' + label + '<') >= 0 || bar.indexOf('>' + label + '</a>') >= 0);
});
check('bar has six primary labels', PRIMARY.filter(function (label) {
  return bar.indexOf('>' + label + '<') >= 0 || bar.indexOf('>' + label + '</a>') >= 0;
}).length === 6);
check('six dropdowns', (bar.match(/tpnav-dropdown-btn/g)||[]).length === 6);
check('no More menu', nav.indexOf('tpnav-more') < 0);
['Daily Intel','Manufacturers','Practical Guides (IEC/IEEE)','26-Chapter Design Book',"Buyer's Guide",'Tenders CSV ($99)','RFQ Board'].forEach(function(l){
  check('dropdown link '+l, bar.indexOf('>'+l+'<') >= 0);
});
check('hamburger starts closed', /aria-expanded="false"/.test(html.slice(html.indexOf('menu-toggle'), html.indexOf('menu-toggle') + 180)));
check('phone panel is hidden until open', /@media \(max-width: 1023px\)[\s\S]*\.tpnav \{\s*display: none;/.test(css) && /\.tpnav\.open \{\s*display: flex;/.test(css));
check('hamburger is shown on a phone', /@media \(max-width: 1023px\)[\s\S]*\.menu-toggle \{\s*display: block;/.test(css));
['map.html', 'logistics.html', 'associations.html', 'buyers.html', 'match.html', 'compare.html', 'education.html', 'media.html', 'affiliate-disclosure.html'].forEach(function (file) {
  check(file + ' exists', fs.existsSync(file));
});

if (failed) {
  console.error('NAV TRIM FAILED (' + failed + ')');
  process.exit(1);
}
console.log('NAV TRIM OK');
