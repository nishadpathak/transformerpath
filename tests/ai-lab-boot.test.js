'use strict';
/* tests/ai-lab-boot.test.js
 * The AI Lab tools are wired by an inline script that sits right after
 * <script src="/ai-lab/modules.js">. The build's CWV pass adds defer to
 * external scripts, so modules.js used to run after the inline block, which
 * found no window.TPAILab and returned: every button on /ai-lab/ did nothing.
 * This test runs the page's inline scripts in the deferred order with a small
 * stub DOM and checks that the tools still answer, and (with a dist dir) that
 * the published page keeps modules.js in parser order.
 * Run: node tests/ai-lab-boot.test.js [dist]
 */
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const root = path.join(__dirname, '..');
const cwv = require(path.join(root, 'lib/seo-cwv.js'));
let fails = 0;
function check(name, ok) { console.log((ok ? 'ok   ' : 'FAIL ') + name); if (!ok) fails++; }

check('build keeps /ai-lab/modules.js in parser order',
  cwv.scriptKeepsParserOrder(' src="/ai-lab/modules.js?v=abc"') === true);

const html = fs.readFileSync(path.join(root, 'ai-lab/index.html'), 'utf8');
const modulesSrc = fs.readFileSync(path.join(root, 'ai-lab/modules.js'), 'utf8');
// Only the lab's own inline scripts: the build also injects site-wide ones
// (theme toggle and the like) that need browser APIs this stub leaves out.
const inline = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1])
  .filter(code => /spec-finder|TPAILab/.test(code));

function makeEl(id) {
  const el = {
    id, value: '', children: [], attrs: {}, listeners: {}, className: '', href: '',
    get textContent() { return this._text || this.children.map(c => c.textContent).join(''); },
    set textContent(v) { this._text = String(v); this.children = []; },
    appendChild(c) { this._text = ''; this.children.push(c); return c; },
    addEventListener(t, fn) { (this.listeners[t] = this.listeners[t] || []).push(fn); },
    setAttribute(k, v) { this.attrs[k] = String(v); },
    getAttribute(k) { return k in this.attrs ? this.attrs[k] : null; },
    querySelector() { return makeEl(''); },
    fire(t) { (this.listeners[t] || []).forEach(fn => fn({ preventDefault() {}, target: {} })); },
    set innerHTML(v) { this._text = String(v).replace(/<[^>]+>/g, ''); },
  };
  return el;
}
const els = {};
const byId = id => els[id] || (els[id] = makeEl(id));
const chipBoxes = [...html.matchAll(/data-chips="([a-z]+)"/g)].map(m => { const b = makeEl('chips-' + m[1]); b.attrs['data-chips'] = m[1]; return b; });
const outs = ['tc-out', 'inq-out', 'qa-out', 'match-out'].map(byId);
const docListeners = {};
const document = {
  readyState: 'loading',
  getElementById: byId,
  querySelectorAll(sel) { return sel === '[data-chips]' ? chipBoxes : sel === '.lab-out' ? outs : []; },
  createElement: () => makeEl(''),
  createTextNode: t => ({ textContent: String(t) }),
  addEventListener(t, fn) { (docListeners[t] = docListeners[t] || []).push(fn); },
};
const window = {};
const ctx = vm.createContext({ window, document, performance: { now: () => 0 }, console });

// Deferred order: every inline script first, then modules.js, then DOMContentLoaded.
let threw = null;
try {
  inline.forEach(code => vm.runInContext(code, ctx));
  vm.runInContext(modulesSrc, ctx);
  document.readyState = 'interactive';
  (docListeners.DOMContentLoaded || []).forEach(fn => fn());
} catch (e) { threw = e; }
check('inline scripts and modules.js run without error in deferred order' + (threw ? ' (' + threw.message + ')' : ''), !threw);

check('starter prompt chips render for each tool', chipBoxes.length >= 4 && chipBoxes.every(b => b.children.length > 0));

byId('tc-text').value = 'SEC invites bids for supply of two 250 MVA, 380/132 kV power transformers with OLTC. Bids due 15 Feb 2027.';
byId('tc-run').fire('click');
check('Classify scope writes a CONFIRMED result', /Scope: CONFIRMED/.test(byId('tc-out').textContent));

byId('qa-text').value = 'What does one DGA sample actually prove?';
byId('qa-run').fire('click');
check('Q&A answers with a citation', /Citation:/.test(byId('qa-out').textContent));

byId('inq-mva').value = '50'; byId('inq-hv').value = '132'; byId('inq-lv').value = '33';
byId('inq-form').fire('submit');
check('Inquiry drafter writes a checklist', /inquiry checklist/i.test(byId('inq-out').textContent));

byId('m-kv').value = '400'; byId('m-type').value = 'power';
byId('match-form').fire('submit');
check('Supplier matcher returns routes', /capability hub/i.test(byId('match-out').textContent));

const dist = process.argv[2];
if (dist) {
  const page = fs.readFileSync(path.join(dist, 'ai-lab/index.html'), 'utf8');
  const tag = (page.match(/<script\b[^>]*src="\/ai-lab\/modules\.js[^"]*"[^>]*>/) || [''])[0];
  check('published AI Lab loads modules.js', !!tag);
  check('published AI Lab does not defer modules.js', tag && !/\b(defer|async)\b/.test(tag));
}

if (fails) { console.error(fails + ' AI Lab boot check(s) failed'); process.exit(1); }
console.log('AI Lab boot: all checks passed');
