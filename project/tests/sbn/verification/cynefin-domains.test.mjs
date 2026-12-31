import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const output=process.env.SBN_BUILD_ROOT??resolve('.work/builds/sbn');
const load=name=>import(pathToFileURL(resolve(output,`sbn/packages/${name}/src/index.js`)));
const {createRuntime,createCompleteRuntimeOptions}=await load('runtime');
const {createCompletePresentationPack}=await load('presentation');
const {getProfile}=await load('profiles');
const example=readFileSync('website/examples/basics/120-cynefin-domains.sbnd','utf8');
const source=text=>({entry:'main.sbnd',files:[{id:'main.sbnd',text,revision:'1',encoding:'utf-8',writable:true}]});
const context={checkpoint:async()=>{}};
async function verify(text){const r=createRuntime(createCompleteRuntimeOptions());try{return await r.verifier.verifySources(source(text),{scope:{kind:'workarea'},purpose:'design',level:'review'});}finally{r.destroy();}}
async function scene(text){
 const runtime=createRuntime(createCompleteRuntimeOptions());
 try{
  await runtime.open(source(text));
  const snapshot=runtime.snapshot(),definition=createCompletePresentationPack().registrations.projections.find(p=>p.id===getProfile('cynefin.domains@1').projection);
  const input={snapshot,scope:{kind:'view',target:{file:'main.sbnd',id:'situations'}},resolvedProperties:{},fontGeneration:'f',styleGeneration:'s'};
  const requests=await definition.measure(input,context);
  return await definition.project(input,{revision:snapshot.revision,versions:snapshot.versions,fingerprint:snapshot.semanticFingerprint,fontGeneration:'f',coverage:snapshot.coverage,measurements:Object.fromEntries(requests.map(r=>[r.id,{width:r.text.length*9}]))},context);
 }finally{runtime.destroy();}
}
const texts=item=>(item.primitives??[]).filter(p=>p.kind==='text').flatMap(p=>p.runs.map(r=>r.text));
const centre=b=>[b.x+b.width/2,b.y+b.height/2];

test('the example verifies; the item without a domain gives the domain warning',async()=>{
 const report=await verify(example);
 assert.equal(report.outcome,'valid',JSON.stringify(report.diagnostics));
 assert.deepEqual(report.diagnostics.filter(d=>d.severity!=='info').map(d=>d.code),['SBN-CYNEFIN-DOMAIN']);
});
test('items are drawn in their domain in the standard arrangement, with names, patterns and the cliff',async()=>{
 const result=await scene(example),all=result.upsert;
 const canvas=all.find(i=>texts(i).includes('Complex'));
 assert.ok(canvas,'canvas drawn');
 for(const t of ['Complicated','Chaotic','Clear','Confusion','probe – sense – respond','sense – analyse – respond','act – sense – respond','sense – categorise – respond'])assert.ok(texts(canvas).includes(t),t);
 const frame=canvas.bounds,mx=frame.x+frame.width/2,my=frame.y+frame.height/2;
 const at=title=>centre(all.find(i=>texts(i).includes(title)).bounds);
 const [ax,ay]=at('New market entry');assert.ok(ax<mx&&ay<my,'complex is top left');
 const [bx,by]=at('Capacity planning');assert.ok(bx>mx&&by<my,'complicated is top right');
 const [cx,cy]=at('Production outage');assert.ok(cx<mx&&cy>my,'chaotic is bottom left');
 const [dx,dy]=at('Password reset requests');assert.ok(dx>mx&&dy>my,'clear is bottom right');
 const [ex,ey]=at('Reorganisation proposal');assert.ok(Math.abs(ex-mx)<120&&Math.abs(ey-my)<80,'confusion is in the centre');
 const cliff=canvas.primitives.filter(p=>p.kind==='path'&&p.paint?.['stroke-width']===4);
 assert.equal(cliff.length,3,'the cliff and its fold');
 assert.ok(cliff.every(p=>Number(p.d.match(/^M([\d.]+)/)[1])===mx),'on the clear/chaotic boundary');
 assert.ok(all.some(i=>texts(i).includes('Vendor contract renewal (no domain)')));
 assert.ok(all.some(i=>i.layer==='relations'),'the movement arrow is drawn');
 assert.ok(all.filter(i=>i.layer==='relations').every(i=>i.primitives.filter(p=>p.kind==='path').length>=2),'drawn with an arrowhead');
});
test('an unknown domain is rejected',async()=>{
 assert.equal((await verify(example.replace('domain chaotic','domain disorder'))).outcome,'invalid');
});
