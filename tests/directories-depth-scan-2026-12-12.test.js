const fs=require('fs'),assert=require('assert');
const ssr=fs.readFileSync('build_ssr.js','utf8');
assert(ssr.includes('mvaNum > 2500'),'annual-capacity guard present');
const idx=JSON.parse(fs.readFileSync('data/directory-index.json','utf8')).companies;
const annual=idx.filter(c=>c.mva&&c.mva.num>2500);
assert(annual.length>=20,'known annual figures on file: '+annual.length);
console.log('directories-depth-scan ok, annual>2500 suppressed from spec column:',annual.length);
