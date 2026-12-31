import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
const build=process.env.SBN_BUILD_ROOT||path.resolve('.work/builds/sbn');
const mod=async name=>import(pathToFileURL(path.join(build,'sbn/packages',name,'src/index.js')));
const {createCompletePack,indexRecords,selectedItems,getProfile}=await mod('profiles');
const {createVerifier}=await mod('verifier');
const language=await mod('language');
const {createRuntime,createCompleteRuntimeOptions}=await mod('runtime');
const {createCompletePresentationPack}=await mod('presentation');
const fixtures=path.resolve('project/tests/sbn/fixtures/conformance/selections');
const versions={api:'1.0',language:'sbnd_v1.00',defaults:'sbnd_v1.00',packs:{'sbn-complete':'1.0.0'}};
const {cases}=JSON.parse(readFileSync(path.join(fixtures,'expected.json'),'utf8'));
const text=entry=>readFileSync(path.join(fixtures,entry),'utf8');
const input=(entry,body=text(entry))=>({entry,files:[{id:entry,text:body,revision:'r1',encoding:'utf-8',writable:true}]});
const context={checkpoint:async()=>{}};
function viewItems(entry,body){
 const decoded=language.decodeSources(input(entry,body)),records=indexRecords(decoded.normalized);
 const name=r=>r.record.name??r.ref.id,byKey=new Map(records.map(r=>[r.file+'\0'+r.ref.id,r]));
 const label=r=>{if(r.record.category!=='relation')return name(r);const ends=r.record.endpoints.map(e=>records.find(x=>x.owner==='definition'&&x.file===r.file&&(x.ref.id===e.definition.id||x.record.name===e.definition.name)));return r.record.role+':'+ends.map(name).join('>');};
 const result={};
 for(const view of records.filter(r=>r.owner==='view_definition')){const s=selectedItems(view,records,getProfile(view.record.profile).relation_roles);result[view.record.name]={labels:[...s.selected.values()].map(label),ids:[...s.selected.values()].map(r=>r.ref.id),viewId:view.ref.id};}
 return {result,byKey};
}
async function drawn(entry,viewId,body=text(entry)){
 const runtime=createRuntime(createCompleteRuntimeOptions());
 try{
  await runtime.open(input(entry,body));
  const snapshot=runtime.snapshot(),definition=createCompletePresentationPack().registrations.projections.find(p=>p.id===getProfile('sbn@1').projection);
  const scope={snapshot,scope:{kind:'view',target:{file:entry,id:viewId}},resolvedProperties:{},fontGeneration:'f',styleGeneration:'s'};
  const requests=await definition.measure(scope,context);
  const scene=await definition.project(scope,{revision:snapshot.revision,versions:snapshot.versions,fingerprint:snapshot.semanticFingerprint,fontGeneration:'f',coverage:snapshot.coverage,measurements:Object.fromEntries(requests.map(r=>[r.id,{width:r.text.length*9}]))},context);
  return scene.upsert.filter(item=>['content','relations'].includes(item.layer)&&item.target).map(item=>item.target.id);
 }finally{runtime.destroy();}
}
for(const item of cases)test(`selection conformance: ${item.entry}`,async()=>{
 const report=await createVerifier({versions,packs:[createCompletePack()]}).verifySources(input(item.entry),{scope:{kind:'workarea'},level:'review',purpose:'design'});
 const codes=[...new Set(report.diagnostics.filter(d=>d.severity!=='info').map(d=>d.code))].sort();
 assert.equal(report.outcome,item.outcome,JSON.stringify(report.diagnostics));
 assert.deepEqual(codes,[...item.codes].sort(),JSON.stringify(report.diagnostics));
 const {result}=viewItems(item.entry);
 for(const [view,expected] of Object.entries(item.views)){
  assert.deepEqual(result[view].labels,expected,view);
  // The renderer draws exactly the items the verifier checks.
  assert.deepEqual((await drawn(item.entry,result[view].viewId)).sort(),[...result[view].ids].sort(),'drawn '+view);
 }
});
test('a rule is live: a new matching item joins the view without editing it',()=>{
 const body=text('named-rule-inherited-level.sbnd').replace('    element Remark as note','    element Remark as note\n    element Invoice as entity');
 assert.deepEqual(viewItems('named-rule-inherited-level.sbnd',body).result['Logical entities'].labels,['Customer','Order','Invoice','assoc:Customer>Order']);
});
test('editing a named rule through a source patch keeps the declaration',()=>{
 const decoded=language.decodeSources(input('traversal.sbnd',text('named-rule-inherited-level.sbnd')));
 const rule=decoded.normalized.files[0].document.selections.find(r=>r.name==='stored');
 const patched=language.applySourcePatches(input('traversal.sbnd',text('named-rule-inherited-level.sbnd')),language.patchProperty(decoded,{file:'traversal.sbnd',id:rule.id},'description','Stored tables'));
 const again=language.decodeSources(patched);
 assert.deepEqual(again.diagnostics.filter(d=>d.severity==='error'),[]);
 const kept=again.normalized.files[0].document.selections.find(r=>r.name==='stored');
 assert.equal(kept.description,'Stored tables');
 assert.deepEqual(kept.filters,rule.filters);
 assert.match(patched.files[0].text,/^selection "stored"$/m);
});
test('depth is capped at 8 by the schema',async()=>{
 const body='version sbnd_v1.00\n\nelement A as entity\n\nview V as "sbn@1"\n    with\n        selection\n            from\n                item A\n            via\n                item assoc\n            depth 9\n';
 const report=await createVerifier({versions,packs:[createCompletePack()]}).verifySources(input('main.sbnd',body),{scope:{kind:'workarea'},level:'review',purpose:'design'});
 assert.equal(report.outcome,'invalid',JSON.stringify(report.diagnostics));
});
