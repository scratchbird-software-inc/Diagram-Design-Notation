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
const example=readFileSync('website/examples/basics/122-block-grid.sbnd','utf8');
const source=text=>({entry:'main.sbnd',files:[{id:'main.sbnd',text,revision:'1',encoding:'utf-8',writable:true}]});
const context={checkpoint:async()=>{}};
async function verify(text){const r=createRuntime(createCompleteRuntimeOptions());try{return await r.verifier.verifySources(source(text),{scope:{kind:'workarea'},purpose:'design',level:'review'});}finally{r.destroy();}}
async function scene(text){
 const runtime=createRuntime(createCompleteRuntimeOptions());
 try{
  await runtime.open(source(text));
  const snapshot=runtime.snapshot(),definition=createCompletePresentationPack().registrations.projections.find(p=>p.id===getProfile('block.grid@1').projection);
  const input={snapshot,scope:{kind:'view',target:{file:'main.sbnd',id:'overview'}},resolvedProperties:{},fontGeneration:'f',styleGeneration:'s'};
  const requests=await definition.measure(input,context);
  return await definition.project(input,{revision:snapshot.revision,versions:snapshot.versions,fingerprint:snapshot.semanticFingerprint,fontGeneration:'f',coverage:snapshot.coverage,measurements:Object.fromEntries(requests.map(r=>[r.id,{width:r.text.length*9}]))},context);
 }finally{runtime.destroy();}
}
const texts=item=>(item.primitives??[]).filter(p=>p.kind==='text').flatMap(p=>p.runs.map(r=>r.text));
const find=(all,t)=>all.find(i=>i.layer!=='relations'&&texts(i).includes(t));
const codes=report=>report.diagnostics.filter(d=>d.severity!=='info').map(d=>d.code);
const inside=(a,b)=>a.x>=b.x&&a.y>=b.y&&a.x+a.width<=b.x+b.width&&a.y+a.height<=b.y+b.height;
const view=body=>`version sbnd_v1.00\n\nview "overview" as "block.grid@1"\n    with\n        id "overview"\n${body}`;
const decoded=async text=>{const r=createRuntime(createCompleteRuntimeOptions());try{const o=await r.open(source(text));assert.ok(o.snapshot,JSON.stringify(o.diagnostics));return listRecords(r.snapshot().normalized);}finally{r.destroy();}};
const points=d=>[...d.matchAll(/([ML])([-\d.]+),([-\d.]+)/g)].reduce((runs,[,c,x,y])=>{if(c==='M')runs.push([]);runs.at(-1).push([+x,+y]);return runs;},[]);

test('the example verifies without warnings',async()=>{
 const report=await verify(example);
 assert.equal(report.outcome,'valid',JSON.stringify(report.diagnostics));
 assert.deepEqual(codes(report),[]);
});
test('blocks fill the grid in source order; spans widen; group blocks hold their members',async()=>{
 const all=(await scene(example)).upsert,b=t=>find(all,t).bounds;
 assert.equal(b('API gateway').width,b('Clients').width,'span 3 is full width');
 assert.ok(inside(b('Web app'),b('Clients'))&&inside(b('Mobile app'),b('Clients')),'members inside their group');
 assert.equal(b('Web app').y,b('Mobile app').y);assert.ok(b('Web app').x<b('Mobile app').x,'group grid of 2 columns');
 assert.equal(b('Services').y,b('Message bus').y,'span 2 then span 1 share a row');assert.ok(b('Services').width>b('Message bus').width);
 assert.ok(b('Data').y>b('Services').y+b('Services').height,'next row');
 assert.ok(inside(b('Orders'),b('Services'))&&inside(b('Search index'),b('Data')));
});
test('arrows have heads, avoid other blocks and do not share lanes',async()=>{
 const all=(await scene(example)).upsert,arrows=all.filter(i=>i.layer==='relations');
 assert.equal(arrows.length,5);
 const blocks=all.filter(i=>i.layer!=='relations'&&i.primitives?.some(p=>p.kind==='rect')&&!['Clients','Services','Data'].some(t=>texts(i).includes(t))&&texts(i).length===1);
 const segments=[];
 for(const arrow of arrows){
  const paths=arrow.primitives.filter(p=>p.kind==='path');assert.ok(paths.length>=2,'line and head');
  const [,,,,ex,ey]=arrow.transform??[1,0,0,1,0,0],runs=points(paths[0].d).map(run=>run.map(([x,y])=>[x+ex,y+ey])),route=runs.flat();
  for(const block of blocks){const r=block.bounds; // bounds are in drawn space; primitives are local to the item transformconst touches=[route[0],route.at(-1)].some(([x,y])=>x>=r.x-1&&x<=r.x+r.width+1&&y>=r.y-1&&y<=r.y+r.height+1);if(touches)continue;
   for(const run of runs)for(let i=1;i<run.length;i++){const [a,b]=[run[i-1],run[i]];const crosses=Math.max(a[0],b[0])>r.x+1&&Math.min(a[0],b[0])<r.x+r.width-1&&Math.max(a[1],b[1])>r.y+1&&Math.min(a[1],b[1])<r.y+r.height-1;assert.ok(!crosses,`${texts(arrow)} crosses ${texts(block)} ${JSON.stringify([a,b,r])}`);}}
  for(const run of runs)for(let i=1;i<run.length;i++)if(run[i-1][1]===run[i][1])segments.push({y:run[i][1],x0:Math.min(run[i-1][0],run[i][0]),x1:Math.max(run[i-1][0],run[i][0]),arrow});
 }
 for(const a of segments)for(const b of segments)if(a.arrow!==b.arrow&&Math.abs(a.y-b.y)<3)assert.ok(a.x1<=b.x0+1||b.x1<=a.x0+1,'two arrows share a horizontal lane');
});
test('indented elements under a group block become its members; a member without as is a block',async()=>{
 const records=await decoded(example),named=n=>records.find(r=>r.record.name===n);
 assert.deepEqual(named('Services').record.members.map(m=>m.id),['Orders','Payments','Catalogue'].map(n=>named(n).ref.id));
 assert.equal(named('Orders').record.role,'object');
 assert.equal((await verify(view('    element "Lonely"\n'))).outcome,'invalid','as stays required at the top level');
 const other='version sbnd_v1.00\n\nview "v" as "sbn@1"\n    element "Frontend" as container\n        element "Web" as object\n';
 assert.equal((await verify(other)).outcome,'invalid','other profiles keep rejecting nested elements');
});
test('editing a nested block keeps the nesting',async()=>{
 const runtime=createRuntime(createCompleteRuntimeOptions());
 try{
  await runtime.open(source(example));
  const grants=['model.edit'],commands=createCommandService(runtime,{authorize:async action=>({allowed:grants.includes(action),principal:'tester',grants})});
  const named=n=>listRecords(runtime.snapshot().normalized).find(r=>r.record.name===n);
  const prepared=await commands.prepare({kind:'set-property',target:named('Payments').ref,path:'title',value:'Payments service'});assert.equal(prepared.ok,true,JSON.stringify(prepared));
  assert.equal((await commands.commit(prepared.command.id)).ok,true);
  const text=runtime.sources().files[0].text,records=await decoded(text),again=n=>records.find(r=>r.record.name===n);
  assert.match(text,/\n        element "Payments"\n/,'still indented under its group');
  assert.equal(again('Payments').record.title,'Payments service');
  assert.deepEqual(again('Services').record.members.map(m=>m.id),['Orders','Payments','Catalogue'].map(n=>again(n).ref.id));
 }finally{runtime.destroy();}
});
test('spans wider than their grid warn; a block in two group blocks is an error; a first block alone is clean',async()=>{
 assert.deepEqual(codes(await verify(view('    element "Wide" as object\n        with\n            metadata\n                x_grid\n                    span 4\n'))),['SBN-GRID-SPAN']);
 const two='    element "A" as container\n        with\n            members\n                item\n                    id "b"\n    element "C" as container\n        with\n            members\n                item\n                    id "b"\n    element "B" as object\n        with\n            id "b"\n';
 assert.ok(codes(await verify(view(two))).includes('SBN-GRID-PARENT'));
 assert.deepEqual(codes(await verify(view('    element "First" as object\n'))),[]);
});
