"use strict";
/* Parametric 3D builder: quotes/CSP safety, To-confirm honesty, wiring. */
const assert = require("assert");
const fs = require("fs");
const path = require("path");
const root = path.join(__dirname, "..");
const read = (p) => fs.readFileSync(path.join(root, p), "utf8");

const html = read("tools/parametric-3d/index.html");
const js = read("tools/parametric-3d/transformer-3d.js");
const api = require(path.join(root, "tools/parametric-3d/transformer-3d.js"));

// No smart-quote delimiters anywhere in the new files (supplied copy bug).
for (const [name, text] of [["index.html", html], ["transformer-3d.js", js]]) {
  assert(!/[“”‘’]/.test(text), name + " contains smart quotes");
}
// CSP: self-hosted three only - no CDN, no importmap, no module scripts.
assert(!/<script[^>]+src="https?:/.test(html), "external script src present");
assert(!/<script type="importmap"/.test(html), "importmap present");
assert(html.includes('<script src="/vendor/three.min.js"></script>'), "vendored three not loaded");
assert(html.includes('<script src="/tools/parametric-3d/transformer-3d.js"></script>'), "builder script not loaded");
assert(!/<script type="module"/.test(html), "module script present");
// No innerHTML injection path for entered values.
assert(!/\.innerHTML\s*=/.test(js), "innerHTML assignment in builder");

// Honesty: blanks/invalid stay To confirm, never defaulted ratings.
assert.deepStrictEqual(api.normalizeDesign({}),
  { ratedMVA: null, hvKV: null, lvKV: null, coolingMode: null, tankType: null, hasOLTC: null });
assert.strictEqual(api.normalizeDesign({ ratedMVA: "63", hvKV: "132", lvKV: "33" }).ratedMVA, 63);
assert.strictEqual(api.normalizeDesign({ ratedMVA: "-5" }).ratedMVA, null);
assert.strictEqual(api.normalizeDesign({ coolingMode: "BOGUS" }).coolingMode, null);
assert.strictEqual(api.normalizeDesign({ hasOLTC: "" }).hasOLTC, null);
const emptySummary = api.summaryLines({}).join(" ");
assert(emptySummary.includes("rated power To confirm"), "blank MVA not To confirm");
assert(!/63 MVA|132 kV/.test(emptySummary), "example values leaked into blank summary");
assert(api.summaryLines({ ratedMVA: 63, hvKV: 132, lvKV: 33, coolingMode: "ONAN", tankType: "oil-immersed", hasOLTC: true })
  .join(" ").includes("63 MVA"), "stated values not echoed");
assert(/not a product certification/.test(emptySummary), "non-certification note missing");
assert(/illustrative, not to scale/.test(emptySummary), "illustrative-proportions note missing");

// Proportions: monotonic-ish scale, cooling drives radiators, cast-resin ok.
const small = api.deriveDimensions({ ratedMVA: 10, hvKV: 33, coolingMode: "ONAN" });
const large = api.deriveDimensions({ ratedMVA: 500, hvKV: 400, coolingMode: "OFAF" });
assert(large.tankW > small.tankW, "tank does not scale with MVA");
assert(large.bushingHeight > small.bushingHeight, "bushings do not scale with kV");
assert.strictEqual(small.radiatorCount, 3);
assert.strictEqual(large.radiatorCount, 6);
assert.strictEqual(api.deriveDimensions({ coolingMode: "AN" }).radiatorCount, 0);

// Page wiring: canonical, controls, links, schema parses.
assert(html.includes('<link rel="canonical" href="https://transformerpath.com/tools/parametric-3d/">'));
for (const id of ["mva", "hv", "lv", "cooling", "oltc", "tankType", "explode", "focusPart", "rebuildBtn", "specSummary", "canvas-wrap"]) {
  assert(html.includes('id="' + id + '"'), "missing control " + id);
}
for (const href of ["/calculator.html", "/tools/rfq-readiness/", "/rfq.html", "/power3d.html", "/explorer.html", "/learn.html", "/pricing.html"]) {
  assert(html.includes('href="' + href + '"'), "missing link " + href);
  const target = href.endsWith("/") ? href.slice(1) + "index.html" : href.slice(1);
  assert(fs.existsSync(path.join(root, target)), "link target missing: " + href);
}
const ld = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
assert(ld, "JSON-LD missing");
const parsed = JSON.parse(ld[1]);
assert.strictEqual(parsed["@graph"][0]["@type"], "WebApplication");
assert.strictEqual(parsed["@graph"][0].url, "https://transformerpath.com/tools/parametric-3d/");
assert(!/14-day refund policy/.test(html), "blanket refund phrasing present");

// Discovery: tools index card + sitemap entry.
assert(read("tools.html").includes('href="/tools/parametric-3d/"'), "tools.html card missing");
assert(read("sitemap-core.xml").includes("https://transformerpath.com/tools/parametric-3d/"),
  "sitemap-core entry missing");

// Raycasting: clean-click vs drag, NDC, tank-shell-aware picking.
assert.strictEqual(api.isCleanClick({ x: 10, y: 10 }, { x: 13, y: 14 }), true);
assert.strictEqual(api.isCleanClick({ x: 10, y: 10 }, { x: 40, y: 10 }), false, "orbit drag treated as click");
assert.strictEqual(api.isCleanClick(null, { x: 1, y: 1 }), false);
assert.deepStrictEqual(api.ndcFromPointer(150, 50, { left: 50, top: 0, width: 200, height: 100 }), { x: 0, y: 0 });
assert.strictEqual(api.ndcFromPointer(0, 0, { left: 0, top: 0, width: 0, height: 0 }), null);
const hit = (sub) => ({ object: { userData: { subsystem: sub } } });
// Transparent tank shell is nearest but must not block inner parts.
assert.strictEqual(api.pickPartKey([hit("tankEnclosure"), hit("tapChanger")]), "tapChanger");
assert.strictEqual(api.pickPartKey([hit("tankEnclosure")]), "tankEnclosure");
assert.strictEqual(api.pickPartKey([hit("tank"), hit("core")]), "core");
assert.strictEqual(api.pickPartKey([hit("bogus"), {}]), null, "unknown part guessed");
assert.strictEqual(api.pickPartKey([]), null);
// Brief context carries stated inputs only; blanks omitted, not defaulted.
assert.deepStrictEqual(api.designContextForBrief({ ratedMVA: "63", hvKV: "132", coolingMode: "ONAF" }),
  { ratedMVA: 63, hvKV: 132, coolingMode: "ONAF" });
assert.deepStrictEqual(api.designContextForBrief({}), {});
assert.deepStrictEqual(api.designContextForBrief({ ratedMVA: "", coolingMode: "BOGUS" }), {});
// Wiring: vendored Raycaster, mesh tagging, modal open, no CDN imports.
assert(js.includes("new THREE.Raycaster()"), "raycaster missing");
assert(js.includes("tagSubsystemMeshes"), "mesh tagging missing");
assert(js.includes("openRfqReadinessBriefModal"), "modal open call missing");
assert(js.includes("multiTouch"), "pinch guard missing");
assert(!/^import\s/m.test(js), "ES-module import present");
assert(html.includes('value="tankEnclosure"'), "tank focus option missing");
assert(/click any 3D part/i.test(html), "click hint missing from page");
assert(read("lib/rfq-modal.js").includes("window.openRfqReadinessBriefModal = open"),
  "modal global alias missing");

// Hover tooltip + highlight.
assert.strictEqual(api.tooltipText("tapChanger"), "Tap-Changer (OLTC / Off-Circuit) \u2014 click for RFQ brief");
assert.strictEqual(api.tooltipText("tankEnclosure"), "Tank & Enclosure \u2014 click for RFQ brief");
assert.strictEqual(api.tooltipText("bogus"), null);
for (const marker of ["tp-3d-tooltip", "applyHover", "clearHover", "scheduleHover", "pointerleave", "emissiveIntensity"]) {
  assert(js.includes(marker), "hover marker missing: " + marker);
}
assert(html.includes(".tp-3d-tooltip{"), "tooltip CSS missing");
assert(/hover to identify/i.test(html), "hover hint missing from page");

console.log("parametric-3d PASS");
