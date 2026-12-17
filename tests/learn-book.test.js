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
// 1000x batch: live calculators verified arithmetic, projects, reader tools
const calc=require('../book/book.js');
const near=(a,b,t)=>assert(Math.abs(a-b)<t,a+' vs '+b);
near(calc.ratedCurrentA(1600,0.4),2309.4,0.1);
near(calc.coreAreaCm2(12.83,50,1.65),350.3,0.1);
near(calc.faultKa(1.6,0.4,6),38.49,0.01);
near(calc.maxEffLoad(1.8,16),0.3354,0.001);
near(calc.efficiency(1600,0.9,1.8,16,1),98.78,0.01);
for(const id of['calc-current-out','calc-core-out','calc-eff-out','calc-fault-out','calc-reg-out','calc-toc-out','bk-search','bk-notes'])assert(book.includes(id),id);
assert.strictEqual((book.match(/data-bookmark=/g)||[]).length,26,'bookmark per chapter');
for(const t of['Design projects','Project A','Project B','Project C','See it move','prefers-reduced-motion','101'])assert(book.includes(t),t);
assert(tp.includes('tp-read-progress')&&tp.includes('tp-nav-bookmark')&&tp.includes('/book/'),'reader toolbar');
console.log('learn-book-1000x PASS');
// transfoloop-book gaps: level/prereq/filter/read/export, original copy
assert.strictEqual((book.match(/data-level=/g)||[]).length,26,'level per chapter');
assert.strictEqual((book.match(/data-read=/g)||[]).length,26,'mark-read per chapter');
for(const t of['Foundation','Core design','Applied','Specialist','Bookmarked','bk-export','bk-print','After Ch. 25'])assert(book.includes(t),t);
const bookJs=read('book/book.js');
for(const t of['tp-book-read-v1','data-filter','transformerpath-book-notes.txt'])assert(bookJs.includes(t),t);
console.log('learn-book-gaps PASS');
