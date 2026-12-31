import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
const build=process.env.SBN_BUILD_ROOT||path.resolve('.work/builds/sbn');
const mod=async name=>import(pathToFileURL(path.join(build,'sbn/packages',name,'src/index.js')));
const {createCompletePack,getProfile}=await mod('profiles');
const {createVerifier}=await mod('verifier');
const language=await mod('language');
const {createRuntime,createCompleteRuntimeOptions}=await mod('runtime');
const {createCompletePresentationPack}=await mod('presentation');
const fixtures=path.resolve('project/tests/sbn/fixtures/conformance/continuations');
const versions={api:'1.0',language:'sbnd_v1.00',defaults:'sbnd_v1.00',packs:{'sbn-complete':'1.0.0'}};
const {cases}=JSON.parse(readFileSync(path.join(fixtures,'expected.json'),'utf8'));
const context={checkpoint:async()=>{}};
const input=(entry,body)=>({entry,files:[{id:entry,text:body??readFileSync(path.join(fixtures,entry),'utf8'),revision:'r1',encoding:'utf-8',writable:true}]});
const viewId=(entry,name,body)=>language.decodeSources(input(entry,body)).normalized.files[0].document.views.find(v=>v.name===name).id;
async function scene(entry,name,body){
 const runtime=createRuntime(createCompleteRuntimeOptions());
 try{
  await runtime.open(input(entry,body));
  const snapshot=runtime.snapshot(),definition=createCompletePresentationPack().registrations.projections.find(p=>p.id===getProfile('sbn@1').projection);
  const scope={snapshot,scope:{kind:'view',target:{file:entry,id:viewId(entry,name,body)}},resolvedProperties:{},fontGeneration:'f',styleGeneration:'s'};
  const requests=await definition.measure(scope,context);
  return await definition.project(scope,{revision:snapshot.revision,versions:snapshot.versions,fingerprint:snapshot.semanticFingerprint,fontGeneration:'f',coverage:snapshot.coverage,measurements:Object.fromEntries(requests.map(r=>[r.id,{width:r.text.length*9}]))},context);
 }finally{runtime.destroy();}
}
const texts=item=>(item.primitives??[]).filter(p=>p.kind==='text').flatMap(p=>p.runs.map(r=>r.text));
for(const item of cases)test(`continuation conformance: ${item.entry}`,async()=>{
 const report=await createVerifier({versions,packs:[createCompletePack()]}).verifySources(input(item.entry),{scope:{kind:'workarea'},level:'review',purpose:'design'});
 const codes=[...new Set(report.diagnostics.filter(d=>d.severity!=='info').map(d=>d.code))].sort();
 assert.equal(report.outcome,item.outcome,JSON.stringify(report.diagnostics));
 assert.deepEqual(codes,[...item.codes].sort(),JSON.stringify(report.diagnostics));
 for(const [name,expected] of Object.entries(item.views)){
  const result=await scene(item.entry,name),connectors=result.upsert.filter(i=>i.layer==='relations');
  assert.equal(connectors.length,expected.connectors,name);
  const labels=connectors.flatMap(texts).filter(t=>t.includes('→'));
  assert.deepEqual(labels.sort(),[...expected.labels].sort(),name);
  // A continuation keeps the real connector identity and lies wholly inside the reported bounds.
  for(const c of connectors)assert.ok(c.target&&c.bounds.width>0&&c.bounds.height>0,name);
 }
});
test('without continuations, a connector to a hidden item is not drawn, even when placed',async()=>{
 const body=readFileSync(path.join(fixtures,'warnings.sbnd'),'utf8').replace('        selection\n            continuations show\n    use Customer\n    use "places"\n        with\n            route\n                continue "Elsewhere"','    use Customer\n    use "places"');
 const result=await scene('warnings.sbnd','Customer view',body);
 assert.equal(result.upsert.filter(i=>i.layer==='relations').length,0);
});
test('gallery example 118: both placed connectors of the customer view continue to the orders view',async()=>{
 const example=readFileSync('website/examples/basics/118-continuations.sbnd','utf8');
 const result=await scene('main.sbnd','customer',example);
 const continuing=result.upsert.filter(i=>i.layer==='relations'&&texts(i).some(t=>t.includes('\u2192')));
 assert.deepEqual(continuing.flatMap(texts).filter(t=>t.includes('\u2192')).sort(),['billed to \u2192 Invoice','places \u2192 Order']);
});
