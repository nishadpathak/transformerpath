const fs=require('fs');const p=fs.readFileSync('ai-lab/prompting-rules/index.html','utf8');
const need=['10 rules for prompting like an engineer','To confirm','Confirmed','Inferred','Unknown','RFQ','DGA','datasheet','canonical','analytics.js','not a transformer factory or buyer'];
for(const s of need){if(!p.includes(s))throw new Error('missing '+s)}
for(let i=1;i<=10;i++){if(!p.includes('pr-num">'+i+'<'))throw new Error('missing rule '+i)}
for(const m of p.matchAll(/application\/ld\+json">([^<]+)</g))JSON.parse(m[1]);
const hub=fs.readFileSync('ai-lab/index.html','utf8');if(!hub.includes('/ai-lab/prompting-rules/'))throw new Error('hub link');
console.log('AI PROMPTING RULES OK');
