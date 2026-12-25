// Regenerates social/index.html from data/social-posts.json.
// Daily social job: append the new post to data/social-posts.json, run
// `node build-social-hub.js`, then push data + social/index.html together.
const fs = require('fs');
const data = JSON.parse(fs.readFileSync('data/social-posts.json', 'utf8'));
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const posts = [...data.posts].sort((a, b) => String(b.date).localeCompare(String(a.date)));
const cards = posts.map(p => `<article class="card" id="${esc(p.id)}">
<p class="meta"><span class="badge">${esc(p.format)}</span> <span class="badge ${p.status}">${p.status === 'scheduled' ? 'Scheduled · ' + esc(p.date) : 'Published · ' + esc(p.date)}</span></p>
<h3>${esc(p.title)}</h3><p>${esc(p.summary)}</p>
<p><a class="cta" href="${esc(p.site_url)}">${esc(p.site_label)} on TransformerPath</a></p>
<p class="meta">${[['facebook_url','Facebook'],['x_url','X @Transformerpath'],['instagram_url','Instagram @transformer.path'],['linkedin_url','LinkedIn'],['quora_url','Quora']].filter(([k])=>p[k]).map(([k,label])=>`<a href="${esc(p[k])}" rel="noopener">${label}${p.status==='scheduled'?' (scheduled)':''}</a>`).join(' · ')}</p>
</article>`).join('\n');
const itemList = {
  '@context': 'https://schema.org', '@type': 'ItemList',
  name: 'TransformerPath social content hub',
  url: 'https://transformerpath.com/social/',
  numberOfItems: posts.length,
  itemListElement: posts.map((p, i) => ({
    '@type': 'ListItem', position: i + 1, name: p.title,
    url: 'https://transformerpath.com' + p.site_url
  }))
};
const html = `<!DOCTYPE html>
<html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Social content hub: every TransformerPath post, reflected on the website | TransformerPath</title>
<meta name="description" content="Every TransformerPath Facebook, X, Instagram, LinkedIn and Quora post reflected on the website: One Frame explainers, Reels, carousels, Intel headlines, physics questions and pain-point answers, each linked to its full guide or tool.">
<link rel="canonical" href="https://transformerpath.com/social/">
<meta property="og:type" content="website"><meta property="og:site_name" content="TransformerPath">
<meta property="og:title" content="TransformerPath social content hub">
<meta property="og:description" content="Every Facebook, X, Instagram, LinkedIn and Quora post, reflected on the website with its full guide or tool.">
<meta property="og:url" content="https://transformerpath.com/social/">
<meta property="og:image" content="https://transformerpath.com/brand/og-image.png">
<meta name="robots" content="index,follow">
<link rel="stylesheet" href="/style.css?v=14"><link rel="stylesheet" href="/tp-nav.css?v=14">
<link rel="icon" type="image/svg+xml" href="/brand/favicon.svg"><meta name="theme-color" content="#0d1b2e">
<style>.wrap{max-width:980px;margin:0 auto;padding:28px 16px 72px}.wrap p{line-height:1.6}.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:12px}.card{background:var(--card);border:1px solid var(--border);border-radius:12px;padding:16px 18px}.card h3{margin:.3em 0}.badge{display:inline-block;border:1px solid var(--border);border-radius:999px;padding:2px 10px;font-size:.8rem}.badge.scheduled{background:rgba(245,166,35,.15)}.meta{color:var(--muted);font-size:.9rem}.cta{display:inline-block;padding:9px 14px;border-radius:10px;background:var(--accent,#f5a623);color:#0d1b2e;font-weight:700;text-decoration:none}</style>
<script type="application/ld+json">${JSON.stringify(itemList)}</script>
</head><body><a class="skip-link" href="#main">Skip to content</a><main class="wrap" id="main">
<p><a href="/ecosystem.html">← Ecosystem hub</a></p>
<h1>Social content hub</h1>
<p><strong>Every TransformerPath Facebook, X, Instagram, LinkedIn and Quora post is reflected here on the website</strong> — One Frame explainers, Reels, carousels, Intel headlines, physics questions, speaker spotlights and pain-point answers — so the full guide, calculator or board behind each post stays searchable and citable. Published posts are labelled with their date; scheduled posts are labelled with their date and time (UTC+4) and are not claimed published. TransformerPath is a directory and intelligence platform, not a transformer factory or buyer.</p>
<p>Follow the brand accounts: <a href="https://www.facebook.com/profile.php?id=61597597895899" rel="noopener">Facebook Page</a> · <a href="https://x.com/Transformerpath" rel="noopener">X @Transformerpath</a> · <a href="https://www.instagram.com/transformer.path/" rel="noopener">Instagram @transformer.path</a> · <a href="https://www.linkedin.com/in/transformerpath-t-9bb2b9430/" rel="noopener">LinkedIn TransformerPath</a> · <a href="https://www.quora.com/profile/TransformerPath" rel="noopener">Quora TransformerPath</a></p>
<p>Same amber grid-path logo on navy on every channel. Census: 1,140 manufacturers in 102 countries. Links from social posts use <code>utm_source=facebook|x|instagram|linkedin|quora&amp;utm_medium=social&amp;utm_campaign=&lt;post-id&gt;</code>.</p>
<section><h2>Channel matrix</h2><ul><li>Facebook: daily posts and 09:00 Reels (UTC+4).</li><li>X: mirror at the same time as Facebook.</li><li>Instagram: Reels at 09:00.</li><li>LinkedIn: daily Intel as TransformerPath Team (same logo; 43+ pages and 15+ people followed, 9 groups joined, daily Intel, article and pain-point poll on 20 Dec 2026); Company Page posting when admin is available.</li><li>Quora: weekly pain-point answers, affiliation disclosed, link only when genuinely helpful.</li></ul></section>
<h2>What has TransformerPath posted?</h2>
<div class="grid">
${cards}
</div>
<section><h2>Where does each post lead?</h2>
<p>Each card links to the full TransformerPath guide, tool, event or board behind the post — the <a href="/tools/transformer-calculator/">transformer calculator</a>, <a href="/tools/power-transformer-formulas/">formula cheat sheet</a>, <a href="/learn/physics/">free Physics Foundations</a>, <a href="/guides/">practical guides</a>, <a href="/speakers/">event speakers</a>, <a href="/rfq.html">anonymised RFQ board</a> and <a href="/claim-profile.html">free company claim</a>.</p></section>
</main><footer><div class="container"><nav class="tp-legal" aria-label="Policies"><a href="/privacy.html">Privacy</a> <a href="/terms.html">Terms</a> <a href="/contact.html">Contact</a></nav><p style="margin:8px 0 0;color:var(--muted);font-size:.85rem">&#169; 2026 TransformerPath. All rights reserved.</p></div></footer>
<script src="/analytics.js" defer></script>
</body></html>
`;
fs.mkdirSync('social', { recursive: true });
fs.writeFileSync('social/index.html', html);
console.log('social hub:', posts.length, 'entries');
