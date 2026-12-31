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
const example=readFileSync('website/examples/basics/121-packet-layout.sbnd','utf8');
const source=text=>({entry:'main.sbnd',files:[{id:'main.sbnd',text,revision:'1',encoding:'utf-8',writable:true}]});
const context={checkpoint:async()=>{}};
async function verify(text){const r=createRuntime(createCompleteRuntimeOptions());try{return await r.verifier.verifySources(source(text),{scope:{kind:'workarea'},purpose:'design',level:'review'});}finally{r.destroy();}}
async function scene(text){
 const runtime=createRuntime(createCompleteRuntimeOptions());
 try{
  await runtime.open(source(text));
  const snapshot=runtime.snapshot(),definition=createCompletePresentationPack().registrations.projections.find(p=>p.id===getProfile('packet.layout@1').projection);
  const input={snapshot,scope:{kind:'view',target:{file:'main.sbnd',id:'headers'}},resolvedProperties:{},fontGeneration:'f',styleGeneration:'s'};
  const requests=await definition.measure(input,context);
  return await definition.project(input,{revision:snapshot.revision,versions:snapshot.versions,fingerprint:snapshot.semanticFingerprint,fontGeneration:'f',coverage:snapshot.coverage,measurements:Object.fromEntries(requests.map(r=>[r.id,{width:r.text.length*9}]))},context);
 }finally{runtime.destroy();}
}
const texts=item=>(item.primitives??[]).filter(p=>p.kind==='text').flatMap(p=>p.runs.map(r=>r.text));
const find=(all,t)=>all.find(i=>texts(i).includes(t));
const codes=report=>report.diagnostics.filter(d=>d.severity!=='info').map(d=>d.code);
const udp=(rows,options='')=>`version sbnd_v1.00\n\nview "headers" as "packet.layout@1"\n    with\n        id "headers"${options}\n    element "UDP header" as record\n        with\n            content\n                shape "record"\n        data\n            field.bits:integer.start:integer\n${rows.map(r=>'            '+r).join('\n')}\n`;

test('the example verifies without warnings',async()=>{
 const report=await verify(example);
 assert.equal(report.outcome,'valid',JSON.stringify(report.diagnostics));
 assert.deepEqual(codes(report),[]);
});
test('fields are boxes proportional to their bits, on 32-bit rows, as in RFC 791',async()=>{
 const all=(await scene(example)).upsert,b=t=>find(all,t).bounds,unit=b('Version').width/4;
 assert.equal(b('Total length').width,16*unit);assert.equal(b('Version').y,b('Total length').y,'first row');
 assert.equal(b('Identification').y,b('Version').y+b('Version').height,'second row');assert.equal(b('Identification').x,b('Version').x);
 assert.equal(b('Flags').width,3*unit);assert.equal(b('Fragment offset').width,13*unit);
 assert.ok(texts(find(all,'IPv4 header')).includes('31'),'ruler numbered to 31');
 assert.ok(b('UDP header').y>b('Options …').y,'second packet drawn below');
 assert.match(find(all,'Version').target.id,/^sbn-field-/,'the box selects the field element');
});
test('row_bits wraps rows and a field crossing a row end continues; bit_origin right mirrors',async()=>{
 const wrap=udp(['"Source port".16.null','"Destination port".16.null','"Length".24.null'],'\n        projection\n            options\n                row_bits 20');
 const all=(await scene(wrap)).upsert,item=find(all,'Destination port');
 assert.ok(texts(item).includes('Destination port (cont.)'),'continuation drawn');
 assert.equal(item.primitives.filter(p=>p.kind==='rect').length,2,'two parts');
 const right=(await scene(udp(['"Source port".16.null','"Destination port".16.null'],'\n        projection\n            options\n                bit_origin right'))).upsert;
 assert.ok(find(right,'Source port').bounds.x>find(right,'Destination port').bounds.x,'bit 0 on the right');
});
test('overlaps and widths are errors; gaps are warnings',async()=>{
 assert.deepEqual(codes(await verify(udp(['"A".16.null','"B".8.8']))),['SBN-PACKET-OVERLAP']);
 assert.deepEqual(codes(await verify(udp(['"A".16.null','"B".8.20']))),['SBN-PACKET-GAP']);
 assert.deepEqual(codes(await verify(udp(['"A".0.null']))),['SBN-PACKET-WIDTH']);
 assert.deepEqual(codes(await verify('version sbnd_v1.00\n\nview "headers" as "packet.layout@1"\n    element "New packet" as record\n        with\n            content\n                shape "record"\n')),[],'a new record with no fields is valid');
});
