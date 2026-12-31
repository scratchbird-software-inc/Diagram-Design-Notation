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
const {parseRailroad,railroadReferences}=await import(pathToFileURL(resolve(output,'sbn/packages/profiles/src/railroad.js')));
const example=readFileSync('website/examples/basics/126-railroad-syntax.sbnd','utf8');
const source=text=>({entry:'main.sbnd',files:[{id:'main.sbnd',text,revision:'1',encoding:'utf-8',writable:true}]});
const context={checkpoint:async()=>{}};
async function verify(text){const r=createRuntime(createCompleteRuntimeOptions());try{return await r.verifier.verifySources(source(text),{scope:{kind:'workarea'},purpose:'design',level:'review'});}finally{r.destroy();}}
async function scene(text){
 const runtime=createRuntime(createCompleteRuntimeOptions());
 try{
  await runtime.open(source(text));
  const snapshot=runtime.snapshot(),definition=createCompletePresentationPack().registrations.projections.find(p=>p.id===getProfile('railroad.syntax@1').projection);
  const input={snapshot,scope:{kind:'view',target:{file:'main.sbnd',id:'grammar'}},resolvedProperties:{},fontGeneration:'f',styleGeneration:'s'};
  const requests=await definition.measure(input,context);
  return await definition.project(input,{revision:snapshot.revision,versions:snapshot.versions,fingerprint:snapshot.semanticFingerprint,fontGeneration:'f',coverage:snapshot.coverage,measurements:Object.fromEntries(requests.map(r=>[r.id,{width:r.text.length*9}]))},context);
 }finally{runtime.destroy();}
}
const texts=item=>(item.primitives??[]).filter(p=>p.kind==='text').flatMap(p=>p.runs.map(r=>r.text));
const codes=report=>report.diagnostics.filter(d=>d.severity!=='info').map(d=>d.code);
const view=body=>`version sbnd_v1.00\n\nview "grammar" as "railroad.syntax@1"\n    with\n        id "grammar"\n${body}`;
const rule=(name,syntax)=>`    element "${name}" as rr.rule\n`+(syntax===undefined?'':`        with\n            properties\n                syntax "${syntax}"\n`);

test('the expression parser: precedence, suffixes, grouping and errors',()=>{
 const p=parseRailroad("'a' | b c* (d | 'e')+ f?");
 assert.equal(p.ok,true);assert.equal(p.node.kind,'choice');assert.equal(p.node.items[0].kind,'terminal');
 const seq=p.node.items[1];assert.equal(seq.kind,'sequence');assert.deepEqual(seq.items.map(i=>i.kind),['rule','zeroOrMore','oneOrMore','optional']);
 assert.equal(seq.items[2].item.kind,'choice');
 assert.deepEqual(railroadReferences(p.node),['b','c','d','f']);
 for(const bad of ["'open",'a (b','a | ) b','a ++',"''",'a # b']){const r=parseRailroad(bad);assert.equal(r.ok,false,bad);assert.ok(r.error.length&&r.at>=0,bad);}
});
test('the example verifies without warnings',async()=>{
 const report=await verify(example);
 assert.equal(report.outcome,'valid',JSON.stringify(report.diagnostics));
 assert.deepEqual(codes(report),[]);
});
test('each rule is a track: terminals in rounded boxes, references in square boxes, stacked in source order',async()=>{
 const all=(await scene(example)).upsert,track=n=>all.find(i=>texts(i)[0]===n);
 const names=['expression','term','factor','number','digit'];
 for(let i=1;i<names.length;i++)assert.ok(track(names[i]).bounds.y>track(names[i-1]).bounds.y,names[i]);
 const digit=track('digit').primitives;
 const roundedBox=p=>p.kind==='path'&&/Q/.test(p.d)&&/Z$/.test(p.d);
 assert.equal(digit.filter(roundedBox).length,10,'ten terminals, rounded');
 const factor=track('factor').primitives;
 assert.equal(factor.filter(p=>p.kind==='rect').length,3,'number, expression and factor are square references');
 assert.equal(factor.filter(roundedBox).length,3,"'(', ')' and '-' are rounded terminals");
 assert.ok(texts(track('factor')).includes('expression'));
});
test('a syntax error is an error and is drawn; an unknown rule warns; a first rule alone is clean',async()=>{
 const bad=view(rule('broken',"a (b"));
 const report=await verify(bad);assert.ok(codes(report).includes('SBN-RR-SYNTAX'));assert.equal(report.outcome,'invalid');
 assert.ok((await scene(bad)).upsert.some(i=>texts(i).some(t=>t.startsWith('syntax error'))));
 assert.ok(codes(await verify(view(rule('lonely',"missing 'x'")))).includes('SBN-RR-UNKNOWN'));
 assert.deepEqual(codes(await verify(view(rule('first')))),[]);
});
