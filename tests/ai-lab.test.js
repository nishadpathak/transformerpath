'use strict';
const assert=require('assert'),fs=require('fs'),path=require('path');
const root=path.join(__dirname,'..');const read=r=>fs.readFileSync(path.join(root,r),'utf8');
const lab=read('ai-lab/index.html');
for(const href of['/calculator.html','/book/','/tools/dga/','/tools/bid-evaluator/','/tools/order-by-date/','/tools/duty-checker/','/tenders.html','/intel.html','/explorer.html','/grid-lab.html','/country-designer.html','/search.html']){
  assert(lab.includes('href="'+href+'"'),'lab links '+href);
  const rel=href.replace(/^\//,'');const file=rel.endsWith('/')?rel+'index.html':rel;
  assert(fs.existsSync(path.join(root,file)),'target exists '+file);
}
for(const t of['Spec finder','Rule-based','not generative AI','not a transformer factory or buyer','Evidence-graded','assumed'])assert(lab.includes(t),t);
assert(!/powered by (GPT|ChatGPT|Claude)|AI-certified|guaranteed/i.test(lab),'no fake AI claims');
assert(read('build-dist.js').includes("'ai-lab',"),'build-dist copies ai-lab/');
assert(read('sitemap-core.xml').includes('https://transformerpath.com/ai-lab/'),'sitemap ai-lab');
assert(read('llms.txt').includes('https://transformerpath.com/ai-lab/'),'llms ai-lab');
assert(read('tools.html').includes('/ai-lab/'),'tools links lab');
console.log('ai-lab PASS');
