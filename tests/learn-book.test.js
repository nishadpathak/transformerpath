'use strict';
const assert=require('assert'),fs=require('fs'),path=require('path');
const root=path.join(__dirname,'..');const read=r=>fs.readFileSync(path.join(root,r),'utf8');
const book=read('book/index.html'),tp=read('tp-learn.js');
const chapters=[...tp.matchAll(/\{ n: (\d+), id: 'ch-\d+', label: '([^']+)', href: '([^']+)' \}/g)];
assert.strictEqual(chapters.length,26,'26 design chapters in tp-learn.js');
for(const[,n,label,href]of chapters){
  assert(book.includes(`data-chapter="${n}"`),`book TOC chapter ${n}`);
  assert(book.includes(href),`book links ${href}`);
  assert(book.includes(label),`book label ${label}`);
  const rel=href.replace(/^\//,'')+'index.html';
  assert(fs.existsSync(path.join(root,rel)),`chapter page exists ${rel}`);
}
assert.strictEqual((book.match(/Calculator:/g)||[]).length,26,'calculator per chapter');
for(const a of['Students','Young engineers','Technicians'])assert(book.includes(a),a);
assert((book.match(/<details/g)||[]).length>=2,'hidden-answer questions');
assert(book.includes('tp-learn-progress-v1'),'progress from Learn storage');
assert(book.includes('bk-continue'),'Continue button');
assert(book.includes('Free sample chapter'),'free sample labelled');
assert(!/114 figures|27 live calculators|named instructor.*[A-Z][a-z]+ [A-Z]/.test(book),'no copied/fake counts');
assert(read('learn.html').includes('/book/'),'Learn links book');
assert(read('sitemap-core.xml').includes('https://transformerpath.com/book/'),'sitemap book');
assert(read('build-dist.js').includes("'book',"),'build-dist copies book/');
console.log('learn-book PASS');
