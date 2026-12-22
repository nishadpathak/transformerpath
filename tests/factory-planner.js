'use strict';
const assert = require('node:assert/strict');
const {render,totals} = require('../lib/factory-planner');
assert.deepEqual(totals([100,.5,2,25]),{units:102,monthly:100,annual:1200});
assert.equal(totals([0,0,1,40]).annual,480);
for(const v of [[1.1,2,0,0],[-1,1,0,0],[1,0,0,0],[0,1,0,0],[1,NaN,0,0],[1,Infinity,0,0]]) assert.equal(totals(v),null);
const html=render();
assert.equal(html.split('<input ').length-1,4);
new Function(html.split('<script>')[1].split('</script>')[0]);
