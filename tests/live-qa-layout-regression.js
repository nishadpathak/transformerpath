#!/usr/bin/env node
/* Guards live QA failures:
 * - learn.html price column used flex:none and widened a 390px screen
 * - methodology tables widened the document instead of scrolling inside the page
 * - the 14 Aug 2026 archive stamp rendered 3 Aug because the briefing date was not applied
 * - netlify.toml lost its [build] header, so every deploy was rejected before the build
 */
'use strict';
const fs = require('fs');

let failed = 0;
function check(label, pass, detail) {
  if (pass) console.log('  ✓ ' + label);
  else {
    console.error('  ✗ ' + label + (detail ? ' :: ' + detail : ''));
    failed++;
  }
}

const toml = fs.readFileSync('netlify.toml', 'utf8');
const commandAt = toml.search(/command\s*=/);
const buildAt = toml.indexOf('[build]');
const functionsTable = toml.indexOf('\n[functions]');
check('netlify.toml keeps build settings in the [build] table', buildAt === 0 && commandAt > buildAt && functionsTable > commandAt);

const learn = fs.readFileSync('learn.html', 'utf8');
check('learn price column can shrink', /class="price-side"/.test(learn) && !/flex:none;text-align:center/.test(learn));
check('learn plan line may wrap', /class="plan-line"/.test(learn) && /\.price-side \{[^}]*min-width:0/.test(learn));
const learnHero = (learn.match(/<section class="hero learn-hero">[\s\S]*?<\/section>/) || [''])[0];
const lessonUrl = '/learn/design/module-1/';
check('Learn primary action opens the public first lesson, not Learn again',
  learnHero.includes('href="' + lessonUrl + '">Start free lesson:') && learnHero.includes('No sign-in required'));
const jumpTo = [...learnHero.matchAll(/href="#([^"]+)"/g)].map((m) => m[1]);
check('Learn section links point to four unique static targets',
  jumpTo.join(',') === 'free-modules,design-curriculum,learning-tools,learning-plans' &&
  jumpTo.every((id) => learn.split('id="' + id + '"').length === 2));
check('Learn shows the curriculum before its first paid plan', learn.indexOf('id="design-curriculum"') < learn.indexOf('id="learning-plans"'));
check('Learn lays out low-width link groups without fixed-size columns',
  /\.learn-jumps a \{[^}]*min-height:44px/.test(learn) &&
  /grid-template-columns:repeat\(2,minmax\(0,1fr\)\)/.test(learn));
const chapterIds = (html) => [...html.matchAll(/id="(design-chapter-\d+)"/g)].map((m) => m[1]);
const chapterAnchors = chapterIds(learn);
check('Learn provides stable no-JavaScript anchors for all 26 chapters',
  chapterAnchors.length === 26 && chapterAnchors.every((id, i) => id === 'design-chapter-' + (i + 1)));
const enhance = (learn.match(/<script>\s*(\/\/ Design curriculum summaries;[\s\S]*?)<\/script>/) || [])[1];
const elements = {featured:{hidden:true}, curriculum:{}, seriespath:{}};
try {
  require('node:vm').runInNewContext(enhance, {document:{getElementById: (id) => elements[id]}});
  const spot = (elements.featured.innerHTML.match(/href="#([^"]+)"/) || [])[1];
  check('Learn spotlight stays hidden until it links to a real chapter overview',
    elements.featured.hidden === false && chapterIds(elements.curriculum.innerHTML).includes(spot));
  check('Learn enhanced curriculum preserves the static anchor sequence and specialist resource',
    chapterIds(elements.curriculum.innerHTML).join(',') === chapterAnchors.join(',') &&
    elements.curriculum.innerHTML.includes('knowledge/standard-transformer-oil-tests.html') &&
    !elements.curriculum.innerHTML.includes('href="learn.html"'));
} catch (err) {
  check('Learn curriculum script renders', false, err.message);
}
const designLesson = fs.readFileSync('learn/design/module-1/index.html', 'utf8');
const magneticLesson = fs.readFileSync('learn/volume-0/module-1/index.html', 'utf8');
check('First lesson offers a public magnetic-circuit lesson and returns to the real curriculum before checkout',
  designLesson.includes('data-free-module="1"') && magneticLesson.includes('data-free-module="1"') &&
  designLesson.includes('href="/learn/volume-0/module-1/">Magnetic circuit basics') &&
  designLesson.includes('href="/learn.html#design-curriculum">design curriculum') &&
  designLesson.indexOf('id="design-continue-title"') < designLesson.indexOf('data-upgrade="learning"'));
check('Academy offers the same free first lesson',
  fs.readFileSync('academy.html', 'utf8').includes('href="' + lessonUrl + '"') &&
  fs.readFileSync('academy.html', 'utf8').includes('Start the free design lesson'));


const method = fs.readFileSync('methodology.html', 'utf8');
check('methodology page scrolls wide tables inside the column', /\.mth-wrap\{[^}]*overflow-x:auto/.test(method));

const aug14 = fs.readFileSync('intel-2026-08-14.html', 'utf8');
check('14 Aug archive stamp is the briefing day', /id="stamp">14 Aug 2026</.test(aug14));
check('14 Aug archive copies the briefing date onto the stamp', /stampEl\.textContent = BRIEFING_DATE/.test(aug14));

[
  ['intel-2026-08-16.html', '16 Aug 2026'],
  ['intel-2026-08-18.html', '18 Aug 2026'],
  ['intel-2026-08-19.html', '19 Aug 2026'],
  ['intel-2026-08-21.html', '21 Aug 2026']
].forEach(function (pair) {
  const html = fs.readFileSync(pair[0], 'utf8');
  check(pair[0] + ' stamp matches the briefing', html.indexOf('id="stamp">' + pair[1] + '<') !== -1 && html.indexOf('BRIEFING_DATE = "' + pair[1] + '"') !== -1);
});

const courseCopy = ['index.html', 'learn.html', 'pricing.html'].map((f) => fs.readFileSync(f, 'utf8')).join('\n');
check('course copy does not repeat the word design', !/design design/.test(courseCopy));
const inbox = fs.readFileSync('supplier-inbox.html', 'utf8');
check('supplier preview is public, static and excludes lead data or payment controls',
  inbox.includes('public preview, not a private inbox') && inbox.includes('id="main"') &&
  !/supplier-inbox\.json|presentLead|data-jobs-rfq-pay|spec_rating/.test(inbox));
check('supplier fixture is denied by the static data allowlist',
  fs.readFileSync('build-dist.js', 'utf8').includes("rel.toLowerCase() === 'supplier-inbox.json'"));

const STATS = JSON.parse(fs.readFileSync('data/site-stats.json', 'utf8'));
const home = fs.readFileSync('index.html', 'utf8');
const projectsTitle = home.match(/title="Track (\d+) global grid and substation projects"/);
check('homepage project tooltip matches the canonical count', projectsTitle && Number(projectsTitle[1]) === STATS.projects, projectsTitle && projectsTitle[1]);

const faq = fs.readFileSync('faq.html', 'utf8');
check('FAQ does not repeat events', faq.indexOf('events, events') === -1);
const search = fs.readFileSync('search.html', 'utf8');
check('search description does not repeat events or a stale 500+ census', search.indexOf('events, events') === -1 && search.indexOf('500+ manufacturers') === -1);

const intelPro = fs.readFileSync('intel-pro.html', 'utf8');
['projects', 'tenders', 'awards'].forEach(function (key) {
  const hit = intelPro.match(new RegExp('data-stat="' + key + '">\\s*(\\d+)'));
  check('intel pro ' + key + ' fallback matches site-stats', hit && Number(hit[1]) === STATS[key], hit && hit[1]);
});
check('intel pro loads the canonical counter script', intelPro.indexOf('site-stats.js') !== -1);
check('intel pro fallbacks are rewritten from site-stats at build', /STAT_HTML = \[[^\]]*intel-pro\.html/.test(fs.readFileSync('build-site-stats.js', 'utf8')));
check('intel pro does not call the award total confirmed', intelPro.indexOf('Confirmed awards') === -1);

const intelPage = fs.readFileSync('intel.html', 'utf8');
check('Mission 300 source uses the live World Bank FAQ', intelPage.indexOf('https://www.worldbank.org/ext/en/energizingafrica/faq') !== -1 && intelPage.indexOf('/en/programs/energizing-africa/faq') === -1);

const health = fs.readFileSync('health.html', 'utf8');
check('health project subtitle uses canonical open tenders', health.indexOf('id="stat-projects-sub"') !== -1 && health.indexOf('s.openTenders') !== -1 && health.indexOf('21 open') === -1);

const css = fs.readFileSync('style.css', 'utf8');
check('directory provenance row wraps long URLs', /\.kg-comp-wrapper span\s*\{[^}]*overflow-wrap:\s*anywhere/.test(css));

const company = fs.readFileSync('company.html', 'utf8');
check('company shell is not titled Loading', !/<h1[^>]*>\s*Loading…/.test(company));
check('company shell is noindex', /name="robots" content="noindex, follow"/.test(company));
check('missing company sets a real document title', /document\.title = 'Company not found — TransformerPath'/.test(company));
check('bare company page does not download the census', /if \(!reqId && !reqC\) \{\s*showNotFound\(\);/.test(company));

const math = fs.readFileSync('viz/viz-math.js', 'utf8');
check('viz math does not throw module is not defined in the browser', !/^module\.exports\s*=/m.test(math));
const api = require('../viz/viz-math');
check('viz math still exports for node', typeof api.inrush === 'function' && typeof api.vecGroup === 'function');

check('mobile homepage shows the whole hero banner', /class="home-hero-banner"/.test(home) && /object-fit:\s*contain/.test(home) && /aspect-ratio:\s*1774 \/ 887/.test(home));
check('market shortcuts wrap in the normal flow below the mobile banner',
  /\.market-shortcuts\s*\{[^}]*display:\s*flex[^}]*flex-wrap:\s*wrap[^}]*position:\s*static/.test(home) &&
  home.indexOf('class="home-hero-banner"') < home.indexOf('id="market-shortcuts"') &&
  home.indexOf('id="market-shortcuts"') < home.indexOf('id="hero-live-pill"'));
check('mobile hides the old cover-cropped hero stage', /@media \(max-width: 768px\) \{\s*\.hero-stage__viz,\s*\.hero-stage__poster,\s*\.hero-stage__scrim \{ display: none; \}/.test(home));
check('desktop does not force the mobile banner', /\.home-hero-banner \{ display: none; \}/.test(home));
const labelLayout = fs.readFileSync('tp-label-layout.js', 'utf8');
check('callout layout clamps and avoids collisions', /function layout\(/.test(labelLayout) && /function separate\(/.test(labelLayout) && /obstacleRects/.test(labelLayout));
check('callout layout script is copied into the published site', /'tp-label-layout\.js'/.test(fs.readFileSync('build-dist.js', 'utf8')) && /tp-label-layout/.test(fs.readFileSync('lib/seo-cwv.js', 'utf8')));
['power3d.html', 'explorer.html'].forEach(function (file) {
  const src = fs.readFileSync(file, 'utf8');
  check(file + ' places callouts through the shared layout', src.indexOf('tp-label-layout.js') >= 0 && src.indexOf('TPLabelLayout.layout') >= 0 && src.indexOf('pinnedPart') >= 0);
});

const coil = fs.readFileSync('coilassembly.html', 'utf8');
check('coil assembly clips 3D labels inside the stage', /#c3d\{[^}]*overflow:hidden/.test(coil) && !/className='lbl'[^;]*document\.body\.appendChild/.test(coil) && !/className="lbl"[\s\S]{0,180}document\.body\.appendChild/.test(coil));
check('coil assembly keeps callouts inside the viewport', /function clampLabel\(/.test(coil));

const lab = fs.readFileSync('transformer-lab.html', 'utf8');
check('transformer lab clips 3D labels inside the stage', /#lab-canvas-host \{[^}]*overflow:\s*hidden/.test(lab) && /labelHost:\s*document\.getElementById\('lab-canvas-host'\)/.test(lab));
check('transformer lab has a page h1', /<h1 class="lab-title">Transformer Lab<\/h1>/.test(lab) && !/id="lab-topbar"[^>]*aria-hidden/.test(lab));
const engine = fs.readFileSync('tp-lab-engine.js', 'utf8');
check('transformer lab keeps callouts inside the viewport', /function clampCallout\(/.test(engine));

const vector = fs.readFileSync('viz/vector-group.js', 'utf8');
const outAt = vector.indexOf("var out = document.createElement('div')");
const controlsAt = vector.indexOf('V.controls(para');
check('vector group builds its result node before the controls that update it', outAt > 0 && controlsAt > outAt);

if (failed) {
  console.error('LIVE QA LAYOUT REGRESSION FAILED (' + failed + ')');
  process.exit(1);
}
console.log('PASS — live QA layout regression');
