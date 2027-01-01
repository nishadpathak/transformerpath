#!/usr/bin/env node
'use strict';

const fs = require('fs');
const path = require('path');
const { ensureSourcingFooter, HREF, LABEL } = require('../lib/sourcing-desk-link');

const root = path.join(__dirname, '..');
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');
let failed = 0;
function check(cond, msg) {
  if (!cond) { failed++; console.error('FAIL ' + msg); }
  else console.log('ok ' + msg);
}

const needle = 'href="' + HREF + '">' + LABEL + '</a>';
['_partials/header.html', '_partials/header-standalone.html', '_partials/footer.html', 'accessories.html'].forEach(function (rel) {
  check(read(rel).indexOf(needle) !== -1, rel + ' links the Sourcing Desk with the site-wide label');
});

const rfq = read('rfq.html');
check(rfq.indexOf('Need spares or accessories?') !== -1, 'RFQ Board keeps a spares pointer');
check(rfq.indexOf('href="' + HREF + '">Use the Sourcing Desk.</a>') !== -1, 'RFQ pointer links the Sourcing Desk');
check(rfq.indexOf('name="rfq"') !== -1 || rfq.indexOf('part-rfq-form') !== -1, 'RFQ Board form stays on the page');
check(!fs.existsSync(path.join(root, 'sourcing', 'index.html')), 'no in-site sourcing form is published');
check(!fs.existsSync(path.join(root, 'lib', 'sourcing-desk.js')), 'no sourcing match library is shipped');

const toml = read('netlify.toml');
['/sourcing', '/sourcing/', '/sourcing-desk', '/sourcing-desk/'].forEach(function (from) {
  const block = 'from = "' + from + '"\n  to = "https://sourcing.transformerpath.com/"\n  status = 301';
  check(toml.indexOf(block) !== -1, 'netlify.toml 301s ' + from + ' to the standalone Sourcing Desk');
});

const bare = '<footer><div class="cols"><div><p class="footer-col-label">DIRECTORY</p><a href="rfq.html">RFQ Board</a></div></div></footer>';
const stamped = ensureSourcingFooter(bare);
check(stamped.indexOf(needle) !== -1, 'a published footer gains the Sourcing Desk link');
check(ensureSourcingFooter(stamped) === stamped, 'a second footer stamp does not duplicate the link');
check(ensureSourcingFooter('<p>No footer</p>') === '<p>No footer</p>', 'a page without a footer is left alone');

if (failed) {
  console.error(failed + ' failed');
  process.exit(1);
}
console.log('sourcing desk link checks passed');
