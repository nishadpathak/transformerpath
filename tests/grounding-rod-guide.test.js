const fs=require('fs'),assert=require('assert');
const h=fs.readFileSync('guides/deep-grounding-rod-resistance/index.html','utf8');
for(const s of ['soil resistivity','Dwight','fall-of-potential','one rod length','Seasonal','FAQPage','TechArticle','not a transformer factory or buyer','≈ 34 Ω','≈ 93 Ω'])assert(h.includes(s),s);
const ld=JSON.parse(h.match(/application\/ld\+json">([^<]+)</)[1]);assert(ld['@graph'].length===3);
for(const f of ['guides/index.html','llms.txt','sitemap-core.xml'])assert(fs.readFileSync(f,'utf8').includes('deep-grounding-rod-resistance'),f);
console.log('GROUNDING ROD OK');
