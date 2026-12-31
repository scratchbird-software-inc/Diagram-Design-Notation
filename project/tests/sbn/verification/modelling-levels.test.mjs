import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
const build=process.env.SBN_BUILD_ROOT||path.resolve('.work/builds/sbn');
const mod=async name=>import(pathToFileURL(path.join(build,'sbn/packages',name,'src/index.js')));
const {createCompletePack}=await mod('profiles');
const {createVerifier}=await mod('verifier');
const {decodeSources}=await mod('language');
const {listRecords}=await mod('model');
const fixtures=path.resolve('project/tests/sbn/fixtures/conformance/modelling-levels');
const versions={api:'1.0',language:'sbnd_v1.00',defaults:'sbnd_v1.00',packs:{'sbn-complete':'1.0.0'}};
const {cases}=JSON.parse(readFileSync(path.join(fixtures,'expected.json'),'utf8'));
const input=entry=>({entry,files:[{id:entry,text:readFileSync(path.join(fixtures,entry),'utf8'),revision:'r1',encoding:'utf-8',writable:true}]});
for(const item of cases)test(`modelling levels conformance: ${item.entry}`,async()=>{
 const report=await createVerifier({versions,packs:[createCompletePack()]}).verifySources(input(item.entry),{scope:{kind:'workarea'},level:'review',purpose:'design'});
 const codes=[...new Set(report.diagnostics.filter(d=>d.severity!=='info').map(d=>d.code))].sort();
 assert.equal(report.outcome,item.outcome,JSON.stringify(report.diagnostics));
 assert.deepEqual(codes,[...item.codes].sort(),JSON.stringify(report.diagnostics));
 if(item.levels){
  const decoded=decodeSources(input(item.entry));
  const levels=Object.fromEntries(listRecords(decoded.normalized).filter(r=>r.kind==='definition'&&r.record.category!=='relation').map(r=>[r.record.name??r.record.title,r.record.model?.level]));
  for(const [name,level] of Object.entries(item.levels))assert.equal(levels[name],level,name);
 }
});
test('an item used in another view keeps the level of the view that declares it',()=>{
 const decoded=decodeSources(input('view-default-and-refines.sbnd'));
 const customer=listRecords(decoded.normalized).find(r=>r.record.name==='Customer');
 assert.equal(customer.record.model.level,'physical');
});
