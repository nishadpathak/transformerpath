'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const html = fs.readFileSync('services.html', 'utf8');
const dir = fs.readFileSync('directory.html', 'utf8');
const js = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m=>m[1]).find(x=>x.includes('window.__TP_SERVICES__ ='));
assert.ok(js, 'generated directory filter code');
assert.ok(dir.includes('/services.html?type=independent-design#design-offices'), 'main directory link');
function open(search) {
  const nodes = {};
  const document = {
    createElement(){ return {}; },
    getElementById(id){ return nodes[id] ??= {
      value:'', hidden:true, innerHTML:'', addEventListener(event,fn){ this[event]=fn; }, appendChild(){}
    }; }
  };
  const window = {location:{search}};
  vm.runInNewContext(js, {window,document,URLSearchParams});
  return {nodes, rows:window.__TP_SERVICES__};
}
const names = ['Reactance Power Engineering','Saifi Brothers','Trafotech'];
const nodeCount = (s) => (s.match(/class="srv-card"/g)||[]).length;
const {nodes:n,rows} = open('?type=independent-design');
assert.equal(n.srvType.value,'independent-design');
assert.equal(n['design-offices'].hidden,false);
assert.deepEqual(Array.from(rows.filter(r=>r.independent_design_office).map(r=>r.company_name)),names);
assert.equal(nodeCount(n.srvGrid.innerHTML),3);
assert.equal((n.srvGrid.innerHTML.match(/Provider-published design evidence/g)||[]).length,3);
assert.ok(!/Chirab/.test(n.srvGrid.innerHTML));
n.srvCountry.value='India'; n.srvCountry.change();
assert.equal(nodeCount(n.srvGrid.innerHTML),1);
assert.match(n.srvGrid.innerHTML,/Saifi Brothers/);
n.srvSearch.value='converter'; n.srvSearch.input();
assert.match(n.srvGrid.innerHTML,/No matching/);
n.srvReset.click();
assert.equal(n['design-offices'].hidden,true);
assert.equal(nodeCount(n.srvGrid.innerHTML),rows.length);
n.srvType.value='Testing';n.srvType.change();
assert.ok(nodeCount(n.srvGrid.innerHTML)>0);
assert.ok(nodeCount(n.srvGrid.innerHTML)<rows.length);
assert.doesNotMatch(n.srvGrid.innerHTML,/Saifi Brothers/);
assert.equal(open('?type=bogus').nodes.srvType.value,'');
console.log('PASS: directory deep link, 3 cited design offices, country + search composition, empty state, reset and existing testing filter.');
