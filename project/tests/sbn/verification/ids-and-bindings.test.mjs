import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
const build=process.env.SBN_BUILD_ROOT||path.resolve('.work/builds/sbn');
const mod=async name=>import(pathToFileURL(path.join(build,'sbn/packages',name,'src/index.js')));
const {createCompletePack}=await mod('profiles');
const {createVerifier}=await mod('verifier');
const {decodeSources}=await mod('language');
const {listRecords}=await mod('model');
const fixtures=path.resolve('project/tests/sbn/fixtures/conformance/ids-and-bindings');
const versions={api:'1.0',language:'sbnd_v1.00',defaults:'sbnd_v1.00',packs:{'sbn-complete':'1.0.0'}};
const {cases}=JSON.parse(readFileSync(path.join(fixtures,'expected.json'),'utf8'));
const input=item=>({entry:item.entry,files:[item.entry,...(item.includes??[])].map(id=>({id,text:readFileSync(path.join(fixtures,id),'utf8'),revision:'r1',encoding:'utf-8',writable:true}))});
for(const item of cases)test(`ids and bindings conformance: ${item.entry}`,async()=>{
 const report=await createVerifier({versions,packs:[createCompletePack()]}).verifySources(input(item),{scope:{kind:'workarea'},level:'review',purpose:'design'});
 const codes=[...new Set(report.diagnostics.filter(d=>d.severity!=='info').map(d=>d.code))].sort();
 assert.equal(report.outcome,item.outcome,JSON.stringify(report.diagnostics));
 assert.deepEqual(codes,[...item.codes].sort(),JSON.stringify(report.diagnostics));
});
test('bind decodes to a file-level binds relation whose member is the dataset column',()=>{
 const decoded=decodeSources(input({entry:'bind-column.sbnd'}));
 const relation=listRecords(decoded.normalized).find(r=>r.record.category==='relation');
 assert.equal(relation.record.role,'binds');
 const [source,target]=relation.record.endpoints;
 assert.equal(source.member,undefined);
 assert.deepEqual(target.member,{file:'bind-column.sbnd',id:'name'});
 const dataset=listRecords(decoded.normalized).find(r=>r.kind==='data');
 assert.equal(target.definition.id,dataset.ref.id);
 assert.ok(!listRecords(decoded.normalized).some(r=>r.kind==='appearance'&&r.record.target?.id===relation.ref.id),'a binding is not drawn unless a view places it');
});
test('a reference spelled as an id resolves to the element that declares it',()=>{
 const decoded=decodeSources(input({entry:'reference-by-id.sbnd'}));
 const relation=listRecords(decoded.normalized).find(r=>r.record.category==='relation');
 assert.equal(relation.record.endpoints[0].definition.id,'c-1');
});
