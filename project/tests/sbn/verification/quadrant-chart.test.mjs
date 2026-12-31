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
const example=readFileSync('website/examples/basics/119-quadrant-chart.sbnd','utf8');
const source=text=>({entry:'main.sbnd',files:[{id:'main.sbnd',text,revision:'1',encoding:'utf-8',writable:true}]});
const context={checkpoint:async()=>{}};
async function verify(text){const r=createRuntime(createCompleteRuntimeOptions());try{return await r.verifier.verifySources(source(text),{scope:{kind:'workarea'},purpose:'design',level:'review'});}finally{r.destroy();}}
async function scene(text){
 const runtime=createRuntime(createCompleteRuntimeOptions());
 try{
  await runtime.open(source(text));
  const snapshot=runtime.snapshot(),definition=createCompletePresentationPack().registrations.projections.find(p=>p.id===getProfile('quadrant.chart@1').projection);
  const input={snapshot,scope:{kind:'view',target:{file:'main.sbnd',id:'priorities'}},resolvedProperties:{},fontGeneration:'f',styleGeneration:'s'};
  const requests=await definition.measure(input,context);
  return await definition.project(input,{revision:snapshot.revision,versions:snapshot.versions,fingerprint:snapshot.semanticFingerprint,fontGeneration:'f',coverage:snapshot.coverage,measurements:Object.fromEntries(requests.map(r=>[r.id,{width:r.text.length*9}]))},context);
 }finally{runtime.destroy();}
}
const texts=item=>(item.primitives??[]).filter(p=>p.kind==='text').flatMap(p=>p.runs.map(r=>r.text));
const dot=item=>(item.primitives??[]).find(p=>p.kind==='ellipse');

test('the example verifies; the item without scores gives the position warning',async()=>{
 const report=await verify(example);
 assert.equal(report.outcome,'valid',JSON.stringify(report.diagnostics));
 assert.deepEqual(report.diagnostics.filter(d=>d.severity!=='info').map(d=>d.code),['SBN-QUADRANT-POSITION']);
});
test('items are placed by their scores, y upward, with labels and quadrant names drawn',async()=>{
 const result=await scene(example),all=result.upsert;
 const center=title=>{const item=all.find(i=>texts(i).includes(title)),b=dot(item).bounds;return [b.x+b.width/2,b.y+b.height/2];};
 const [sx,sy]=center('Saved searches'),[ox,oy]=center('Offline mode'),[dx,dy]=center('Dark theme');
 assert.ok(sx<ox,'x grows to the right');assert.ok(oy<dy,'higher y is drawn higher');
 assert.ok(Math.abs((ox-sx)/(0.8-0.2)-(sx-dx)/(0.2-0.15))<1,'x is linear in the score');
 const plot=all.find(i=>texts(i).includes('Quick wins'));
 assert.ok(plot,'quadrant names drawn');for(const t of ['Major projects','Fill-ins','Thankless tasks','Low effort','High effort','Low value','High value'])assert.ok(texts(plot).includes(t),t);
 assert.ok(all.some(i=>texts(i).includes('Audit export (no position)')));
 assert.ok(all.some(i=>i.layer==='relations'),'the builds-on arrow is drawn');
 assert.ok(all.filter(i=>i.layer==='relations').every(i=>i.primitives.filter(p=>p.kind==='path').length>=2),'drawn with an arrowhead');
});
test('as may be omitted; scores outside 0 to 1 are rejected',async()=>{
 const bad=example.replace('x 0.2\n','x 1.5\n');
 assert.equal((await verify(bad)).outcome,'invalid');
});
