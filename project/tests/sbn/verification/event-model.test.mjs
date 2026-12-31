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
const example=readFileSync('website/examples/basics/125-event-model.sbnd','utf8');
const source=text=>({entry:'main.sbnd',files:[{id:'main.sbnd',text,revision:'1',encoding:'utf-8',writable:true}]});
const context={checkpoint:async()=>{}};
async function verify(text){const r=createRuntime(createCompleteRuntimeOptions());try{return await r.verifier.verifySources(source(text),{scope:{kind:'workarea'},purpose:'design',level:'review'});}finally{r.destroy();}}
async function scene(text){
 const runtime=createRuntime(createCompleteRuntimeOptions());
 try{
  await runtime.open(source(text));
  const snapshot=runtime.snapshot(),definition=createCompletePresentationPack().registrations.projections.find(p=>p.id===getProfile('event.model@1').projection);
  const input={snapshot,scope:{kind:'view',target:{file:'main.sbnd',id:'shop'}},resolvedProperties:{},fontGeneration:'f',styleGeneration:'s'};
  const requests=await definition.measure(input,context);
  return await definition.project(input,{revision:snapshot.revision,versions:snapshot.versions,fingerprint:snapshot.semanticFingerprint,fontGeneration:'f',coverage:snapshot.coverage,measurements:Object.fromEntries(requests.map(r=>[r.id,{width:r.text.length*9}]))},context);
 }finally{runtime.destroy();}
}
const texts=item=>(item.primitives??[]).filter(p=>p.kind==='text').flatMap(p=>p.runs.map(r=>r.text));
const find=(all,t)=>all.find(i=>i.layer!=='relations'&&texts(i).includes(t));
const codes=report=>report.diagnostics.filter(d=>d.severity!=='info').map(d=>d.code);
const points=d=>[...d.matchAll(/([ML])([-\d.]+),([-\d.]+)/g)].reduce((runs,[,c,x,y])=>{if(c==='M')runs.push([]);runs.at(-1).push([+x,+y]);return runs;},[]);
const view=body=>`version sbnd_v1.00\n\nview "shop" as "event.model@1"\n    with\n        id "shop"\n${body}`;

test('the example verifies without warnings',async()=>{
 const report=await verify(example);
 assert.equal(report.outcome,'valid',JSON.stringify(report.diagnostics));
 assert.deepEqual(codes(report),[]);
});
test('bands top to bottom; a slice shares a column; time runs left to right',async()=>{
 const all=(await scene(example)).upsert,b=t=>find(all,t).bounds,cx=r=>r.x+r.width/2;
 assert.ok(b('Sign-up form').y<b('Register').y&&b('Register').y<b('Customer registered').y,'screen above command above event');
 assert.ok(Math.abs(cx(b('Sign-up form'))-cx(b('Register')))<1&&Math.abs(cx(b('Register'))-cx(b('Customer registered')))<1,'one slice, one column');
 assert.ok(b('Customer profile').x>b('Register').x&&b('Place order').x>b('Customer profile').x&&b('Order status').x>b('Ship order').x,'left to right');
 assert.ok(b('Order placed').y>b('Customer registered').y,'a second stream lane below the first');
 assert.equal(b('Order placed').y,b('Order shipped').y,'same stream, same lane');
 const lanes=all.find(i=>texts(i).includes('Fulfilment'));for(const t of ['Customer','Account','Order','Commands and read models'])assert.ok(texts(lanes).includes(t),t);
});
test('arrows pass over no element and do not loop',async()=>{
 const all=(await scene(example)).upsert,arrows=all.filter(i=>i.layer==='relations'),boxes=all.filter(i=>i.layer!=='relations'&&texts(i).length&&i.bounds.width<600);
 assert.equal(arrows.length,11);
 for(const arrow of arrows){
  const [,,,,ex,ey]=arrow.transform??[1,0,0,1,0,0],runs=points(arrow.primitives.find(p=>p.kind==='path').d).map(run=>run.map(([x,y])=>[x+ex,y+ey])),route=runs.flat();
  const xs=route.map(p=>p[0]),ys=route.map(p=>p[1]);const [s,t]=[route[0],route.at(-1)];
  assert.ok(Math.min(...xs)>=Math.min(s[0],t[0])-1&&Math.max(...xs)<=Math.max(s[0],t[0])+30&&Math.min(...ys)>=Math.min(s[1],t[1])-1&&Math.max(...ys)<=Math.max(s[1],t[1])+1,`${texts(arrow)} wanders outside its ends`);
  for(const n of boxes){const r=n.bounds;if([s,t].some(([x,y])=>x>=r.x-2&&x<=r.x+r.width+2&&y>=r.y-2&&y<=r.y+r.height+2))continue;
   for(const run of runs)for(let i=1;i<run.length;i++){const [a,b]=[run[i-1],run[i]];assert.ok(!(Math.max(a[0],b[0])>r.x+1&&Math.min(a[0],b[0])<r.x+r.width-1&&Math.max(a[1],b[1])>r.y+1&&Math.min(a[1],b[1])<r.y+r.height-1),`${texts(arrow)} crosses ${texts(n)}`);}}
 }
});
test('arrow pairs follow the method; commands produce events; read models are fed; a first element alone is clean',async()=>{
 assert.ok(codes(await verify(view('    element "S" as em.screen\n    element "E" as em.event\n    connect "S" to "E"\n'))).includes('SBN-EM-FLOW'));
 assert.ok(codes(await verify(view('    element "C" as em.command\n'))).includes('SBN-EM-COMMAND'));
 assert.ok(codes(await verify(view('    element "V" as em.view\n'))).includes('SBN-EM-VIEW'));
 assert.deepEqual(codes(await verify(view('    element "First" as em.screen\n'))),[]);
});
