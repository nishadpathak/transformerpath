'use strict';
const a = require('node:assert/strict');
const {sourcedRepairScope} = require('../lib/directory-repair-scope');
const seed = require('../data/directory-repair-scopes.json');
const {directoryRoot,directoryCard}=require('../lib/directory-ssr');
for(const s of seed){
 const model={kind:'manufacturer',slug:s.slug,canonical_id:'cmp:'+s.slug,country:s.country,name:'Test provider'};
 const scope=sourcedRepairScope(model);
 a.equal(scope.source,s.url);
 for(const changed of [{sourcing_on_hold:true},{canonical_id:'cmp:similar-name'},{country:'Unknown'},{kind:'service_repair'}]) a.equal(sourcedRepairScope({...model,...changed}),null);
 const row={...model,repair_scope:scope};
 a.match(directoryCard(row),/Repair · provider-reported/);
 a.match(directoryCard(row),/Provider source/);
 a.doesNotMatch(directoryCard({...row,sourcing_on_hold:true}),/Provider source/);
 a.match(directoryRoot([row]),/Service & Repair <span class="badge-cnt">1<\/span>/);
 a.match(directoryRoot([row]),/All Ecosystem <span class="badge-cnt">1<\/span>/);
}
const o={id:'test:sites',kind:'manufacturer',slug:'unknown-test',name:'Test Locations',country:'UAE',factories:[{city:'Dubai',country:'UAE'},{city:' Dubai ',country:'UAE'},{city:'—',country:'UAE'}]};
a.match(directoryCard(o),/1 listed location/);
a.doesNotMatch(directoryCard(o),/1 Plant|2 listed location/);
console.log('Repair source, exact identity, hold and distinct directory counts passed.');
