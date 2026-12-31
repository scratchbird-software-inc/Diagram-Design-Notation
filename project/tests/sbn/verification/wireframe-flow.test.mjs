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
const contracts=JSON.parse(readFileSync('standard/codex/profile-contracts.json','utf8'));
const roles=JSON.parse(readFileSync('standard/codex/role-contracts.json','utf8'));
const example=readFileSync('website/examples/basics/114-screen-flow.sbnd','utf8');
const source=text=>({entry:'main.sbnd',files:[{id:'main.sbnd',text,revision:'1',encoding:'utf-8',writable:true}]});
const context={checkpoint:async()=>{}};
async function verify(text){
 const runtime=createRuntime(createCompleteRuntimeOptions());
 try{return await runtime.verifier.verifySources(source(text),{scope:{kind:'workarea'},purpose:'design',level:'review'});}
 finally{runtime.destroy();}
}
async function scene(text){
 const runtime=createRuntime(createCompleteRuntimeOptions());
 try{
  await runtime.open(source(text));
  const snapshot=runtime.snapshot(),pack=createCompletePresentationPack(),definition=pack.registrations.projections.find(p=>p.id===getProfile('wireframe.flow@1').projection);
  const input={snapshot,scope:{kind:'workarea'},resolvedProperties:{},fontGeneration:'font1',styleGeneration:'style1'};
  const requests=await definition.measure(input,context);
  const metrics={revision:snapshot.revision,versions:snapshot.versions,fingerprint:snapshot.semanticFingerprint,fontGeneration:'font1',coverage:snapshot.coverage,measurements:Object.fromEntries(requests.map(r=>[r.id,{width:r.text.length*9}]))};
  return await definition.project(input,metrics,context);
 }finally{runtime.destroy();}
}
const texts=item=>(item.primitives??[]).filter(p=>p.kind==='text').flatMap(p=>p.runs.map(r=>r.text));
const codes=report=>report.diagnostics.map(d=>d.code);

test('navigation is a native RL25 token admitted by sbn@1 and the screen-flow profile',()=>{
 const token=roles['relation::navigation'];
 assert.equal(token.core,'RL25');assert.deepEqual(token.profiles,['sbn@1','wireframe.flow@1']);
 for(const id of ['sbn@1','wireframe.flow@1']){
  const p=contracts[id],c=p.relation_endpoint_contracts.find(e=>e.role==='navigation');
  assert.ok(p.relation_roles.includes('navigation'),id);assert.deepEqual(c.target_roles,['ui.frame']);assert.ok(c.source_roles.includes('ui.region'));assert.equal(c.member_endpoints,true);
 }
 assert.ok(!contracts['wireframe.ui@2'].relation_roles.includes('navigation'),'the single-screen stencil keeps assoc only');
 const flow=contracts['wireframe.flow@1'];
 assert.deepEqual(flow.primary_palette,contracts['wireframe.ui@2'].primary_palette);assert.deepEqual(flow.relation_roles,['assoc','navigation']);
});

test('the gallery screen flow is valid at review level',async()=>{
 const report=await verify(example);assert.equal(report.outcome,'valid',JSON.stringify(report.diagnostics));
});

test('navigation must lead to a screen and its fields are bounded',async()=>{
 const toControl=await verify(example.replace('connect CheckoutButton to Checkout as navigation','connect CheckoutButton to Address as navigation'));
 assert.equal(toControl.outcome,'invalid',JSON.stringify(toControl.diagnostics));
 const badTrigger=await verify(example.replace('                    trigger click\n                    action back','                    trigger swipe\n                    action back'));
 assert.equal(badTrigger.outcome,'invalid');
 const inStencil=await verify(example.replace('"wireframe.flow@1"','"wireframe.ui@2"'));
 assert.equal(inStencil.outcome,'invalid');assert.ok(codes(inStencil).some(code=>/RELATION|PROFILE/.test(code)),JSON.stringify(inStencil.diagnostics));
});

test('arrows end on screen frames and carry trigger, action and url as plain text',async()=>{
 const result=await scene(example);
 const arrows=result.upsert.filter(item=>item.layer==='relations');
 assert.equal(arrows.length,3);
 const labels=arrows.flatMap(texts);
 for(const value of ['click','click · back','click · overlay ·','https://example.com/help'])assert.ok(labels.some(t=>t.includes(value)),value);
 assert.ok(!result.upsert.some(item=>(item.primitives??[]).some(p=>p.kind==='link'||JSON.stringify(p).includes('href'))),'no link primitives');
 const frames=result.upsert.filter(item=>item.layer==='frames'),checkout=frames.find(f=>texts(f).includes('Checkout')).bounds;
 const toCheckout=arrows.find(a=>texts(a).some(t=>t==='click'));
 const head=toCheckout.primitives.filter(p=>p.kind==='path').at(-1).d.match(/M([\d.]+),([\d.]+)/);
 assert.ok(Math.abs(Number(head[1])-checkout.x)<20,'arrowhead meets the Checkout frame: '+head[0]+' vs '+JSON.stringify(checkout));
 const order=['Orders','Checkout','Help page'].map(name=>frames.find(f=>texts(f).includes(name)).bounds.x);
 assert.ok(order[0]<order[1]&&order[1]<order[2],'screens are placed left to right');
});

test('the rendered gallery SVG has no links',()=>{
 const svg=readFileSync('website/gallery/profiles/wireframe-flow-1.svg','utf8');
 assert.match(svg,/https:\/\/example\.com\/help/);assert.doesNotMatch(svg,/<a[\s>]|href=/);
});
