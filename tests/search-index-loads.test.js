/* Site search must build its index from the published data.
   One record with an unexpected field shape (for example certs as the plain
   string "ISO 9001" instead of a list) once stopped the whole index from
   loading, and every search showed "Could not load the canonical industry index."
   This runs the page's own index builder against the built data files.
   Usage: node tests/search-index-loads.test.js [dir]   (default: dist, else .) */
'use strict';
const fs = require('fs');
const path = require('path');

const root = process.argv[2] || (fs.existsSync('dist/search.html') ? 'dist' : '.');
const page = fs.readFileSync(path.join(root, 'search.html'), 'utf8');
const start = page.indexOf('let INDEX = null');
const end = page.indexOf("const fh = document.getElementById('srcFilters')");
if (start < 0 || end < 0 || end <= start) {
  console.error('FAIL search index builder not found in search.html');
  process.exit(1);
}

const status = { textContent: '' };
const sandbox = {
  document: { getElementById: function () { return status; } },
  fetch: function (file) {
    return new Promise(function (resolve, reject) {
      try {
        const text = fs.readFileSync(path.join(root, file), 'utf8');
        resolve({ json: function () { return JSON.parse(text); } });
      } catch (e) { reject(e); }
    });
  },
  console: { log: console.log, warn: function () {}, error: function () {} }
};
const run = new Function('document', 'fetch', 'console',
  page.slice(start, end) + '\nreturn buildIndex();');

run(sandbox.document, sandbox.fetch, sandbox.console).then(function (ix) {
  const n = (ix || []).length;
  if (n < 1000) {
    console.error('FAIL search index built ' + n + ' records. Status: ' + status.textContent);
    process.exit(1);
  }
  console.log('PASS search index built ' + n + ' records');
}).catch(function (e) {
  console.error('FAIL search index threw: ' + (e && e.message));
  process.exit(1);
});
