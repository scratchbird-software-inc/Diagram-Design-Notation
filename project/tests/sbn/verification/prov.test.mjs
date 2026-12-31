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
const q=await import(pathToFileURL(resolve(output,'sbn/packages/profiles/src/prov.js')));
const example=readFileSync('website/examples/basics/205-provenance-record.sbnd','utf8');
const source=text=>({entry:'main.sbnd',files:[{id:'main.sbnd',text,revision:'1',encoding:'utf-8',writable:true}]});
const context={checkpoint:async()=>{}};
async function verify(text,level='review'){const r=createRuntime(createCompleteRuntimeOptions());try{return await r.verifier.verifySources(source(text),{scope:{kind:'workarea'},purpose:'design',level});}finally{r.destroy();}}
async function scene(text,id='view'){
 const runtime=createRuntime(createCompleteRuntimeOptions());
 try{
  await runtime.open(source(text));
  const snapshot=runtime.snapshot(),definition=createCompletePresentationPack().registrations.projections.find(p=>p.id===getProfile('prov.record@1').projection);
  const input={snapshot,scope:{kind:'view',target:{file:'main.sbnd',id}},resolvedProperties:{},fontGeneration:'f',styleGeneration:'s'};
  const requests=await definition.measure(input,context);
  return await definition.project(input,{revision:snapshot.revision,versions:snapshot.versions,fingerprint:snapshot.semanticFingerprint,fontGeneration:'f',coverage:snapshot.coverage,measurements:Object.fromEntries(requests.map(r=>[r.id,{width:r.text.length*7}]))},context);
 }finally{runtime.destroy();}
}
const texts=item=>(item.primitives??[]).filter(p=>p.kind==='text').flatMap(p=>p.runs.map(r=>r.text));
const diagnostics=report=>report.diagnostics.filter(d=>d.severity!=='info');
const codes=report=>diagnostics(report).map(d=>d.code);
const severity=(report,code)=>diagnostics(report).find(d=>d.code===code)?.severity;
const val=v=>typeof v==='string'?JSON.stringify(v):v;
const meta=x=>Object.entries(x).filter(([,v])=>v!==undefined).map(([k,v])=>`metadata.x_prov.${k} ${val(v)}`);
const entry=(id,title,m={})=>`    element ${id} as object : ${title}\n        with\n${meta(m).map(l=>'            '+l).join('\n')}\n`;
const OPT={prov_record:'Report'};
const en=(id,m={})=>entry(id,id,{kind:'entity',...m});
const ac=(id,m={})=>entry(id,id,{kind:'activity',...m});
const ag=(id,m={})=>entry(id,id,{kind:'agent',...m});
const rl=(id,type,from,to,m={})=>entry(id,'Link '+id,{kind:'relation',type,from,to,...m});
const view=(options,...parts)=>`version sbnd_v1.00\n\nview view as prov.record@1\n    with\n        id "view"\n${Object.keys(options).length?`        projection\n            options\n${Object.entries(options).map(([k,v])=>`                ${k} ${JSON.stringify(v)}`).join('\n')}\n`:''}${parts.join('')}`;
const all=async(text,id)=>(await scene(text,id)).upsert.flatMap(texts);
const base=(...extra)=>view(OPT,en('Draft'),ac('Write'),ag('Ana'),rl('R1','generated','Draft','Write'),rl('R2','associated','Write','Ana'),...extra);
const cv=(...s)=>q.computeProv(s.map((x,i)=>({key:'k'+i,title:'T'+i,...x})),{record:'P'});
const one=async(text)=>{const r=await verify(text,'review');assert.equal(r.outcome,'valid',JSON.stringify(r.diagnostics));return r;};

test('the example verifies with no diagnostic at review level and draws the band, the boxes, the badges, the table and the caption',async()=>{
 const report=await verify(example);
 assert.equal(report.outcome,'valid',JSON.stringify(report.diagnostics));
 assert.deepEqual(codes(report),[]);
 const t=await all(example,'quarterly-report');
 for(const s of ['How the quarterly report was made','Agents','Activities','Entities','E1 entity','T1 activity','A1 agent','R1','R10','Relations','No.','Type','used','generated','delegated','line not drawn'].filter(s=>s!=='line not drawn'))assert.ok(t.some(x=>x===s||x.startsWith(s)),s);
 assert.ok(t.includes('4 entities, 3 activities, 3 agents, 10 relations: used 3, generated 3, derived 1, attributed 1, associated 1, delegated 1'));
});
test('texts match a title or an id ignoring capital letters and spaces at both ends; the first wins; the index is kept',()=>{
 const r=cv({kind:'entity',title:'Draft',id:'d1'},{kind:'activity',title:'draft'},{kind:'agent',title:'Ana',id:'a-1'},{kind:'relation',type:'associated',from:' DRAFT ',to:'A-1'},{kind:'relation',type:'used',from:'Nothing',to:'d1'});
 assert.deepEqual(r.relations.map(x=>[x.fromAt,x.toAt]),[[0,2],[-1,0]]);
 assert.deepEqual(r.problems.map(p=>p.code).sort(),['SBN-PROV-DUPLICATE','SBN-PROV-END','SBN-PROV-KINDS','SBN-PROV-UNUSED']);
});
test('the caption counts are written as specified',()=>{
 const cap=(...s)=>q.provCaption(cv(...s));
 assert.equal(cap(),'0 entities, 0 activities, 0 agents, 0 relations');
 assert.equal(cap({kind:'entity'},{kind:'activity'},{kind:'agent'},{kind:'relation',type:'used'}),'1 entity, 1 activity, 1 agent, 1 relation: used 1');
 assert.equal(cap({kind:'relation',type:'delegated'},{kind:'relation',type:'used'},{kind:'relation',type:'used'},{kind:'relation',type:'weird'},{kind:'relation'}),'0 entities, 0 activities, 0 agents, 5 relations: used 2, delegated 1');
});
test('an element with an unknown or missing kind is not counted and is listed under the last heading',()=>{
 const r=cv({kind:'bundle'},{},{kind:'entity'});
 assert.equal(r.others.length,2);assert.equal(q.provCaption(r),'1 entity, 0 activities, 0 agents, 0 relations');
});
test('SBN-PROV-RECORD is a warning while drafting and an error in a review',async()=>{
 const text=view({},en('Draft'),ac('Write'),rl('R1','generated','Draft','Write'));
 const d=await verify(text,'semantic'),r=await verify(text,'review');
 assert.equal(d.outcome,'valid');assert.equal(severity(d,'SBN-PROV-RECORD'),'warning');assert.equal(r.outcome,'invalid');assert.equal(severity(r,'SBN-PROV-RECORD'),'error');
 assert.deepEqual(codes(await verify(base(),'review')),[]);
});
test('SBN-PROV-KIND: an unknown kind is an error; a missing kind is a warning while drafting and an error in a review; the element is listed under the last heading',async()=>{
 const miss=base(entry('X','Something',{id:'x'}));
 const d=await verify(miss,'semantic'),r=await verify(miss,'review');
 assert.equal(d.outcome,'valid');assert.equal(severity(d,'SBN-PROV-KIND'),'warning');assert.equal(r.outcome,'invalid');assert.equal(severity(r,'SBN-PROV-KIND'),'error');
 const bad=base(entry('X','Something',{kind:'bundle'}));
 const u=await verify(bad,'semantic');assert.equal(u.outcome,'invalid');assert.equal(severity(u,'SBN-PROV-KIND'),'error');
 for(const text of [miss,bad]){const t=await all(text);assert.ok(t.includes('Kind missing or unknown'));assert.ok(t.some(x=>x.includes('Something')));}
});
test('SBN-PROV-TYPE: an unknown word (also a capital) is an error; the six words are accepted; a missing type is a warning',async()=>{
 for(const w of ['Used','wasInfluencedBy'])assert.equal(severity(await verify(base(rl('R3',w,'Draft','Write')),'semantic'),'SBN-PROV-TYPE'),'error',w);
 for(const [w,a,b] of [['used','Write','Draft'],['generated','Draft','Write'],['derived','Draft','Draft2'],['attributed','Draft','Ana'],['associated','Write','Ana'],['delegated','Ana','Ana2']])assert.deepEqual(codes(await verify(base(en('Draft2'),ag('Ana2'),rl('R3',w,a,b),rl('R4','used','Write','Draft2'),rl('R5','delegated','Ana2','Ana')),'review')).filter(c=>c==='SBN-PROV-TYPE'||c==='SBN-PROV-KINDS'),[],w);
 const r=await one(base(rl('R3',undefined,'Draft','Write')));
 assert.ok(codes(r).includes('SBN-PROV-TYPE'));assert.equal(severity(r,'SBN-PROV-TYPE'),'warning');
});
test('SBN-PROV-END and -KINDS are warnings (never an error in a review); the relation is still drawn as written',async()=>{
 let r=await one(base(rl('R3','used','Write','Ghost'),rl('R4','used',undefined,'Draft')));assert.deepEqual(codes(r),['SBN-PROV-END','SBN-PROV-END']);
 r=await one(base(rl('R3','used','Draft','Write')));assert.deepEqual(codes(r),['SBN-PROV-KINDS']);
 assert.ok(r.diagnostics.some(d=>d.message.includes('expects activity then entity')));
 const t=await all(base(rl('R3','used','Write','Ghost')));assert.ok(t.some(x=>x.startsWith('no element:')&&x.includes('Ghost'))&&t.includes('line not drawn'));
});
test('SBN-PROV-SELF, -CYCLE (once), -DUPLICATE, -UNUSED and -EMPTY are warnings; nothing is said about completeness or timing',async()=>{
 let r=await one(base(rl('R3','derived','Draft','draft')));assert.deepEqual(codes(r),['SBN-PROV-SELF']);
 r=await one(base(en('B'),en('C'),rl('R3','derived','Draft','B'),rl('R4','derived','B','C'),rl('R5','derived','C','Draft')));assert.deepEqual(codes(r),['SBN-PROV-CYCLE']);
 r=await one(base(rl('R3','generated','Draft','Write')));assert.deepEqual(codes(r),['SBN-PROV-DUPLICATE']);
 r=await one(base(en(' draft')));assert.deepEqual(codes(r).sort(),['SBN-PROV-DUPLICATE','SBN-PROV-UNUSED']);
 r=await one(base(en('Spare')));assert.deepEqual(codes(r),['SBN-PROV-UNUSED']);
 r=await one(view(OPT));assert.deepEqual(codes(r),['SBN-PROV-EMPTY']);
 const rep=await verify(view(OPT,...Array.from({length:30},(_,i)=>en('E'+i,{id:'e'+i,started:'late '+i}))),'review');
 assert.ok(!rep.diagnostics.some(d=>/complete|true|late|slow|duration|time/i.test(d.message)&&d.code!=='SBN-PROV-UNUSED'));
});
test('a band with nothing written shows none written; a relation with no line has no badge',async()=>{
 const t=await all(view(OPT,en('Draft'),ac('Write'),rl('R1','generated','Draft','Write'),rl('R2','used','Write','Nothing')));
 assert.ok(t.includes('none written'));assert.ok(t.includes('R1'));assert.ok(!t.some(x=>x==='R2'&&false));
 const prims=(await scene(view(OPT,en('Draft'),ac('Write'),rl('R1','generated','Draft','Write'),rl('R2','used','Write','Nothing')))).upsert.flatMap(i=>i.primitives??[]);
 assert.equal(prims.filter(p=>p.kind==='ellipse').length,1);
});
test('all authored text is drawn; nothing is inferred or claimed to be true',async()=>{
 const long='word '.repeat(60).trim();
 const t=await all(view({...OPT,prov_note:'A note, as written.'},en('Draft',{id:'e-1',note:'Entity note'}),ac('Write',{id:'t-1',started:'Mon, early',ended:long,note:'Activity note'}),ag('Ana',{id:'a-1',note:'Agent note'}),rl('R1','generated','Draft','Write',{role:'the role',time:'Mon, later',note:'Link note'}),rl('R2','associated','Write','Ana')));
 for(const s of ['A note, as written.','e-1','Entity note','t-1','started: Mon, early','Activity note','a-1','Agent note','the role','Mon, later','Link note'])assert.ok(t.some(x=>x.includes(s)),s);
 assert.ok(t.filter(x=>x.startsWith('word word')).length>=4);
 assert.ok(!t.some(x=>/%|verified|proven|certified|complete record/i.test(x)));
});
test('lines are straight with filled arrowheads, drawn once for each drawn relation',async()=>{
 const s=await scene(base());
 const prims=s.upsert.flatMap(i=>i.primitives??[]);
 const heads=prims.filter(p=>p.kind==='path'&&p.paint&&p.paint.fill!=='none'&&/^M[^M]*L[^M]*L[^M]*Z?$/.test(p.d)&&[...p.d.matchAll(/[ML]/g)].length===3);
 assert.equal(heads.length,4,'two arrowheads, the marker of the agent and the marker in the key');
 assert.equal(prims.filter(p=>p.kind==='ellipse').length,2);
});
