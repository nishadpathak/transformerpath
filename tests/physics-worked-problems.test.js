const fs=require('fs');const p=fs.readFileSync('learn/physics/worked-problems/index.html','utf8');
const need=['Kirchhoff','internal resistance','0.20','7,026','98.5%','canonical','analytics.js','window.print'];
for(const s of need){if(!p.includes(s))throw new Error('missing '+s)}
for(const m of p.matchAll(/application\/ld\+json">([^<]+)</g))JSON.parse(m[1]);
const hub=fs.readFileSync('learn/physics/index.html','utf8');if(!hub.includes('/learn/physics/worked-problems/'))throw new Error('hub link');
console.log('WORKED PROBLEMS OK');
