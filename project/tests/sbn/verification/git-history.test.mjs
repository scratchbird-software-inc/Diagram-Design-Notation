import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const output=process.env.SBN_BUILD_ROOT??resolve('.work/builds/sbn');
const load=name=>import(pathToFileURL(resolve(output,`sbn/packages/${name}/src/index.js`)));
const {createRuntime,createCompleteRuntimeOptions,createCommandService}=await load('runtime');
const {listRecords}=await load('model');
const {createCompletePresentationPack}=await load('presentation');
const {getProfile}=await load('profiles');
const example=readFileSync('website/examples/basics/123-git-history.sbnd','utf8');
const source=text=>({entry:'main.sbnd',files:[{id:'main.sbnd',text,revision:'1',encoding:'utf-8',writable:true}]});
const context={checkpoint:async()=>{}};
async function verify(text){const r=createRuntime(createCompleteRuntimeOptions());try{return await r.verifier.verifySources(source(text),{scope:{kind:'workarea'},purpose:'design',level:'review'});}finally{r.destroy();}}
async function scene(text){
 const runtime=createRuntime(createCompleteRuntimeOptions());
 try{
  await runtime.open(source(text));
  const snapshot=runtime.snapshot(),definition=createCompletePresentationPack().registrations.projections.find(p=>p.id===getProfile('git.history@1').projection);
  const input={snapshot,scope:{kind:'view',target:{file:'main.sbnd',id:'release'}},resolvedProperties:{},fontGeneration:'f',styleGeneration:'s'};
  const requests=await definition.measure(input,context);
  return await definition.project(input,{revision:snapshot.revision,versions:snapshot.versions,fingerprint:snapshot.semanticFingerprint,fontGeneration:'f',coverage:snapshot.coverage,measurements:Object.fromEntries(requests.map(r=>[r.id,{width:r.text.length*9}]))},context);
 }finally{runtime.destroy();}
}
const texts=item=>(item.primitives??[]).filter(p=>p.kind==='text').flatMap(p=>p.runs.map(r=>r.text));
const find=(all,t)=>all.find(i=>i.layer!=='relations'&&texts(i).includes(t));
const codes=report=>report.diagnostics.filter(d=>d.severity!=='info').map(d=>d.code);
const dot=item=>{const e=item.primitives.find(p=>p.kind==='ellipse').bounds,[,,,,dx,dy]=item.transform??[1,0,0,1,0,0];return [e.x+e.width/2+dx,e.y+e.height/2+dy];};
const points=d=>[...d.matchAll(/([ML])([-\d.]+),([-\d.]+)/g)].reduce((runs,[,c,x,y])=>{if(c==='M')runs.push([]);runs.at(-1).push([+x,+y]);return runs;},[]);
const view=body=>`version sbnd_v1.00\n\nview "release" as "git.history@1"\n    with\n        id "release"\n${body}`;

test('the example verifies without warnings',async()=>{
 const report=await verify(example);
 assert.equal(report.outcome,'valid',JSON.stringify(report.diagnostics));
 assert.deepEqual(codes(report),[]);
});
test('one lane per branch, main first; commits left to right in source order; tags drawn',async()=>{
 const all=(await scene(example)).upsert,at=t=>dot(find(all,t));
 const order=['Initial import','Add readme','Login form','Fix crash on start','Field validation','Merge hotfix','Merge login'];
 for(let i=1;i<order.length;i++)assert.ok(at(order[i])[0]>at(order[i-1])[0],order[i]+' is right of '+order[i-1]);
 assert.equal(at('Initial import')[1],at('Merge login')[1],'main lane');
 assert.ok(at('Login form')[1]>at('Add readme')[1]&&at('Fix crash on start')[1]>at('Login form')[1],'lanes by first appearance, main first');
 assert.equal(at('Login form')[1],at('Field validation')[1]);
 for(const t of ['v1.0','v1.0.1','v1.1'])assert.ok(all.some(i=>texts(i).includes(t)),t);
 const lanes=all.find(i=>texts(i).includes('feature/login'));assert.ok(texts(lanes).includes('main')&&texts(lanes).includes('hotfix'));
});
test('arrows have heads and pass over no commit and no commit title',async()=>{
 const all=(await scene(example)).upsert,arrows=all.filter(i=>i.layer==='relations');
 assert.equal(arrows.length,4);
 const commits=all.filter(i=>i.layer!=='relations'&&i.primitives?.some(p=>p.kind==='ellipse'));
 for(const arrow of arrows){
  const paths=arrow.primitives.filter(p=>p.kind==='path');assert.ok(paths.length>=2,'line and head');
  const [,,,,ex,ey]=arrow.transform??[1,0,0,1,0,0],runs=points(paths[0].d).map(run=>run.map(([x,y])=>[x+ex,y+ey])),route=runs.flat();
  for(const c of commits){const r=c.bounds;if([route[0],route.at(-1)].some(([x,y])=>x>=r.x-2&&x<=r.x+r.width+2&&y>=r.y-2&&y<=r.y+r.height+2))continue;
   for(const run of runs)for(let i=1;i<run.length;i++){const [a,b]=[run[i-1],run[i]];assert.ok(!(Math.max(a[0],b[0])>r.x+1&&Math.min(a[0],b[0])<r.x+r.width-1&&Math.max(a[1],b[1])>r.y+1&&Math.min(a[1],b[1])<r.y+r.height-1),`${texts(arrow)} crosses ${texts(c)}`);}}
 }
});
test('a commit without a branch is on the main branch, named by main_branch',async()=>{
 const all=(await scene(view('        projection\n            options\n                main_branch "trunk"\n    element "A"\n    element "B"\n'))).upsert;
 assert.ok(all.some(i=>texts(i).includes('trunk')));assert.equal(dot(find(all,'A'))[1],dot(find(all,'B'))[1]);
});
test('a connector back in time warns; a first commit alone is clean',async()=>{
 assert.deepEqual(codes(await verify(view('    element "A"\n    element "B"\n        with\n            metadata\n                x_git\n                    branch "f"\n    connect "B" to "A"\n'))),['SBN-GIT-ORDER']);
 assert.deepEqual(codes(await verify(view('    element "First"\n'))),[]);
});
