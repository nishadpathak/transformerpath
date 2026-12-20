const fs=require('fs'),assert=require('assert');
const d=JSON.parse(fs.readFileSync('data/social-posts.json','utf8'));
const h=fs.readFileSync('social/index.html','utf8');
assert(d.posts.length>=20,'entries');
for(const p of d.posts){assert(h.includes(p.title.replace(/&/g,'&amp;')),p.id);assert(p.site_url.startsWith('/'),p.id);assert(['published','scheduled'].includes(p.status),p.id);}
assert(h.includes('rel="canonical" href="https://transformerpath.com/social/"'));
assert(h.includes('"@type":"ItemList"')||h.includes('"@type": "ItemList"'));
assert(!new RegExp('nis'+'had'+'pat'+'hak|@'+'nis'+'had','i').test(h),'no personal handles');
console.log('social-hub.test PASS',d.posts.length);
