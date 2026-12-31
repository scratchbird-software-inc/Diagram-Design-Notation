import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const output=process.env.SBN_BUILD_ROOT??resolve('.work/builds/sbn');
const load=name=>import(pathToFileURL(resolve(output,`sbn/packages/${name}/src/index.js`)));
const {createRuntime,createCompleteRuntimeOptions,createCommandService}=await load('runtime');
const {createCompletePresentationPack}=await load('presentation');
const {getProfile}=await load('profiles');
const example=readFileSync('website/examples/basics/124-agent-flow.sbnd','utf8');
const source=text=>({entry:'main.sbnd',files:[{id:'main.sbnd',text,revision:'1',encoding:'utf-8',writable:true}]});
const context={checkpoint:async()=>{}};
async function verify(text){const r=createRuntime(createCompleteRuntimeOptions());try{return await r.verifier.verifySources(source(text),{scope:{kind:'workarea'},purpose:'design',level:'review'});}finally{r.destroy();}}
async function scene(text){
 const runtime=createRuntime(createCompleteRuntimeOptions());
 try{
  await runtime.open(source(text));
  const snapshot=runtime.snapshot(),definition=createCompletePresentationPack().registrations.projections.find(p=>p.id===getProfile('agent.flow@1').projection);
  const input={snapshot,scope:{kind:'view',target:{file:'main.sbnd',id:'support'}},resolvedProperties:{},fontGeneration:'f',styleGeneration:'s'};
  const requests=await definition.measure(input,context);
  return await definition.project(input,{revision:snapshot.revision,versions:snapshot.versions,fingerprint:snapshot.semanticFingerprint,fontGeneration:'f',coverage:snapshot.coverage,measurements:Object.fromEntries(requests.map(r=>[r.id,{width:r.text.length*9}]))},context);
 }finally{runtime.destroy();}
}
const texts=item=>(item.primitives??[]).filter(p=>p.kind==='text').flatMap(p=>p.runs.map(r=>r.text));
const find=(all,t)=>all.find(i=>i.layer!=='relations'&&texts(i).join(' ').replace(/\s+/g,' ').includes(t));
const codes=report=>report.diagnostics.filter(d=>d.severity!=='info').map(d=>d.code);
const points=d=>[...d.matchAll(/([ML])([-\d.]+),([-\d.]+)/g)].reduce((runs,[,c,x,y])=>{if(c==='M')runs.push([]);runs.at(-1).push([+x,+y]);return runs;},[]);
const view=body=>`version sbnd_v1.00\n\nview "support" as "agent.flow@1"\n    with\n        id "support"\n${body}`;

test('the example verifies without warnings',async()=>{
 const report=await verify(example);
 assert.equal(report.outcome,'valid',JSON.stringify(report.diagnostics));
 assert.deepEqual(codes(report),[]);
});
test('steps run left to right along the flow; each called resource sits under its caller',async()=>{
 const all=(await scene(example)).upsert,b=t=>find(all,t).bounds,cx=r=>r.x+r.width/2;
 const path=['Ticket received','Triage agent','Is it a','Answer agent','Refund agent','Supervisor approval','Reply sent'];
 for(let i=1;i<path.length;i++)assert.ok(b(path[i]).x>b(path[i-1]).x+b(path[i-1]).width,path[i]+' is right of '+path[i-1]);
 for(const [res,caller] of [['Language model','Triage agent'],['Order lookup','Refund agent'],['Knowledge base','Answer agent']]){
  assert.ok(b(res).y>b(caller).y+b(caller).height,res+' below '+caller);assert.ok(Math.abs(cx(b(res))-cx(b(caller)))<2,res+' centred under '+caller);}
});
test('arrows have heads and pass over no element',async()=>{
 const all=(await scene(example)).upsert,arrows=all.filter(i=>i.layer==='relations'),boxes=all.filter(i=>i.layer!=='relations'&&i.primitives?.length&&texts(i).length);
 assert.equal(arrows.length,11);
 for(const arrow of arrows){
  const paths=arrow.primitives.filter(p=>p.kind==='path');assert.ok(paths.length>=2,'line and head');
  const [,,,,ex,ey]=arrow.transform??[1,0,0,1,0,0],runs=points(paths[0].d).map(run=>run.map(([x,y])=>[x+ex,y+ey])),route=runs.flat();
  for(const n of boxes){const r=n.bounds;if(r.width>600)continue;if([route[0],route.at(-1)].some(([x,y])=>x>=r.x-2&&x<=r.x+r.width+2&&y>=r.y-2&&y<=r.y+r.height+2))continue;
   for(const run of runs)for(let i=1;i<run.length;i++){const [a,b]=[run[i-1],run[i]];assert.ok(!(Math.max(a[0],b[0])>r.x+1&&Math.min(a[0],b[0])<r.x+r.width-1&&Math.max(a[1],b[1])>r.y+1&&Math.min(a[1],b[1])<r.y+r.height-1),`${texts(arrow)} crosses ${texts(n)}`);}}
 }
});
test('one start; an end reachable; decisions branch; calls go from an agent to a tool, model or memory',async()=>{
 const two=view('    element "A" as agent.start\n    element "B" as agent.start\n');
 assert.ok(codes(await verify(two)).includes('SBN-AGENT-START'));
 const cut=view('    element "S" as agent.start\n    element "X" as agent.agent\n    element "E" as agent.end\n    connect "S" to "X" as agent.flow\n');
 assert.ok(codes(await verify(cut)).includes('SBN-AGENT-END'));
 const lone=view('    element "S" as agent.start\n    element "D" as flow.decision\n    element "E" as agent.end\n    connect "S" to "D" as agent.flow\n    connect "D" to "E" as agent.flow\n');
 assert.ok(codes(await verify(lone)).includes('SBN-AGENT-DECISION'));
 const wrong=view('    element "T" as agent.tool\n    element "X" as agent.agent\n    connect "T" to "X" as agent.call\n');
 assert.equal((await verify(wrong)).outcome,'invalid','a tool cannot call an agent');
 assert.deepEqual(codes(await verify(view('    element "First" as agent.agent\n'))),[]);
});
