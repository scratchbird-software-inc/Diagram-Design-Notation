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
const q=await import(pathToFileURL(resolve(output,'sbn/packages/profiles/src/rbac.js')));
const example=readFileSync('website/examples/basics/201-role-based-access.sbnd','utf8');
const source=text=>({entry:'main.sbnd',files:[{id:'main.sbnd',text,revision:'1',encoding:'utf-8',writable:true}]});
const context={checkpoint:async()=>{}};
async function verify(text,level='review'){const r=createRuntime(createCompleteRuntimeOptions());try{return await r.verifier.verifySources(source(text),{scope:{kind:'workarea'},purpose:'design',level});}finally{r.destroy();}}
async function scene(text,id='view'){
 const runtime=createRuntime(createCompleteRuntimeOptions());
 try{
  await runtime.open(source(text));
  const snapshot=runtime.snapshot(),definition=createCompletePresentationPack().registrations.projections.find(p=>p.id===getProfile('rbac.record@1').projection);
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
const meta=x=>Object.entries(x).filter(([,v])=>v!==undefined).map(([k,v])=>`metadata.x_rbac.${k} ${val(v)}`);
const entry=(id,title,m={})=>`    element ${id} as object : ${title}\n        with\n${meta(m).map(l=>'            '+l).join('\n')}\n`;
const ro=(id,m={})=>entry(id,id,{kind:'role',holders:'Ana',...m});
const re=(id,m={})=>entry(id,id,{kind:'resource',...m});
const gr=(id,m={})=>entry(id,'Grant '+id,{kind:'grant',role:'Staff',resource:'Orders',actions:'read',...m});
const OPT={rbac_record:'Shop access',rbac_scope:'The order screen'};
const view=(options,...parts)=>`version sbnd_v1.00\n\nview view as rbac.record@1\n    with\n        id "view"\n${Object.keys(options).length?`        projection\n            options\n${Object.entries(options).map(([k,v])=>`                ${k} ${JSON.stringify(v)}`).join('\n')}\n`:''}${parts.join('')}`;
const all=async(text,id)=>(await scene(text,id)).upsert.flatMap(texts);
const base=(...extra)=>view(OPT,ro('Staff'),re('Orders'),gr('G1'),...extra);
const cv=(...s)=>q.computeRbac(s.map((x,i)=>({key:'k'+i,title:'T'+i,...x})),{record:'P',scope:'U'});
const one=async(text)=>{const r=await verify(text,'review');assert.equal(r.outcome,'valid',JSON.stringify(r.diagnostics));return r;};

test('the example verifies with no diagnostic at review level and draws the band, the roles list, the matrix, the chips, Grants not placed is absent and the caption',async()=>{
 const report=await verify(example);
 assert.equal(report.outcome,'valid',JSON.stringify(report.diagnostics));
 assert.deepEqual(codes(report),[]);
 const t=await all(example,'shop-access');
 for(const s of ['Bakery shop systems, roles and access','Scope','Roles','Recorded grants','No.','Holders','Inherits','R1','R5','S1','S5','Counter staff','inherits: Counter staff','Accountant','deny delete','deny write','approve','admin','none','5 roles, 5 resources, 12 grants: 10 allow, 2 deny; 8 holders written'])assert.ok(t.some(x=>x.includes(s)),s);
 assert.ok(!t.includes('Grants not placed'));
});
test('roles, resources and grants match ignoring capital letters and spaces at both ends; the first title wins; the placement is by index',()=>{
 const r=cv({kind:'role',title:'Counter staff'},{kind:'role',title:'counter STAFF'},{kind:'resource',title:'Orders'},{kind:'grant',role:' COUNTER staff ',resource:'orders ',actions:'read'},{kind:'grant',role:'Nobody',resource:'Orders',actions:'read'},{kind:'grant',role:'Counter staff',resource:'',actions:'read'});
 assert.deepEqual(r.grants.map(g=>[g.roleAt,g.resourceAt]),[[0,0],[-1,0],[0,-1]]);
 assert.deepEqual(r.problems.map(p=>p.code).sort(),['SBN-RBAC-DUPLICATE','SBN-RBAC-HOLDERS','SBN-RBAC-HOLDERS','SBN-RBAC-RESOURCE','SBN-RBAC-ROLE']);
});
test('the caption counts are written as specified',()=>{
 const cap=(...s)=>q.rbacCaption(cv(...s));
 assert.equal(cap(),'0 roles, 0 resources, 0 grants: 0 allow, 0 deny; 0 holders written');
 assert.equal(cap({kind:'role',holders:'A; B; C'},{kind:'resource'},{kind:'grant',effect:'deny'},{kind:'grant'},{kind:'grant',effect:'maybe'}),'1 role, 1 resource, 3 grants: 1 allow, 1 deny; 3 holders written');
 assert.equal(cap({kind:'role',holders:'A'}),'1 role, 0 resources, 0 grants: 0 allow, 0 deny; 1 holder written');
});
test('an element with an unknown or missing kind is not counted and is listed under the last heading',()=>{
 const r=cv({kind:'payment'},{},{kind:'role'},{kind:'resource'});
 assert.equal(r.others.length,2);assert.equal(q.rbacCaption(r),'1 role, 1 resource, 0 grants: 0 allow, 0 deny; 0 holders written');
});
test('SBN-RBAC-RECORD is a warning while drafting and an error in a review',async()=>{
 const text=view({},ro('Staff'),re('Orders'),gr('G1'));
 const d=await verify(text,'semantic'),r=await verify(text,'review');
 assert.equal(d.outcome,'valid');assert.equal(severity(d,'SBN-RBAC-RECORD'),'warning');assert.equal(r.outcome,'invalid');assert.equal(severity(r,'SBN-RBAC-RECORD'),'error');
 assert.deepEqual(codes(await verify(base(),'review')),[]);
});
test('SBN-RBAC-KIND: an unknown kind is an error; a missing kind is a warning while drafting and an error in a review; the element is listed under the last heading',async()=>{
 const miss=base(entry('X','Something',{id:'x'}));
 const d=await verify(miss,'semantic'),r=await verify(miss,'review');
 assert.equal(d.outcome,'valid');assert.equal(severity(d,'SBN-RBAC-KIND'),'warning');assert.equal(r.outcome,'invalid');assert.equal(severity(r,'SBN-RBAC-KIND'),'error');
 const bad=base(entry('X','Something',{kind:'user'}));
 const u=await verify(bad,'semantic');assert.equal(u.outcome,'invalid');assert.equal(severity(u,'SBN-RBAC-KIND'),'error');
 for(const text of [miss,bad]){const t=await all(text);assert.ok(t.includes('Kind missing or unknown'));assert.ok(t.some(x=>x.includes('Something')));}
});
test('SBN-RBAC-ACTION: an unknown word (also a capital) is an error; none with another action and no action are warnings; the six words are accepted',async()=>{
 for(const w of ['Read','view','read; execute'])assert.equal(severity(await verify(base(gr('G2',{actions:w})),'semantic'),'SBN-RBAC-ACTION'),'error',w);
 for(const w of ['read','write','delete','admin','approve','none','read; write; delete; admin; approve'])assert.deepEqual(codes(await verify(base(gr('G2',{actions:w})),'review')),[],w);
 let r=await one(base(gr('G2',{actions:'none; read'})));assert.deepEqual(codes(r),['SBN-RBAC-ACTION']);
 r=await one(base(gr('G2',{actions:undefined})));assert.deepEqual(codes(r),['SBN-RBAC-ACTION']);
});
test('SBN-RBAC-EFFECT: an effect other than allow or deny is an error; missing means allow',async()=>{
 for(const w of ['Allow','permit','deny '.repeat(2).trim()]){const r=await verify(base(gr('G2',{effect:w})),'semantic');assert.equal(r.outcome,'invalid',w);assert.equal(severity(r,'SBN-RBAC-EFFECT'),'error',w);}
 for(const w of ['allow','deny',undefined])assert.deepEqual(codes(await verify(base(gr('G2',{effect:w,actions:'write'})),'review')),[],String(w));
 assert.equal(cv({kind:'grant'}).allow,1);
});
test('SBN-RBAC-ROLE and SBN-RBAC-RESOURCE are warnings (never an error in a review); an unplaced grant is drawn under Grants not placed as written text',async()=>{
 let r=await one(base(gr('G2',{role:'Somebody',note:'Written note'})));assert.deepEqual(codes(r),['SBN-RBAC-ROLE']);
 r=await one(base(gr('G2',{resource:'Elsewhere'})));assert.deepEqual(codes(r),['SBN-RBAC-RESOURCE']);
 r=await one(base(gr('G2',{role:undefined,resource:undefined})));assert.deepEqual(codes(r).sort(),['SBN-RBAC-RESOURCE','SBN-RBAC-ROLE']);
 const t=await all(base(gr('G2',{role:'Somebody',note:'Written note'})));
 assert.ok(t.includes('Grants not placed'));assert.ok(t.some(x=>x.includes('Somebody')&&x.includes('Written note')||x.includes('role: Somebody')));
});
test('SBN-RBAC-INHERIT: an unmatched title, self-inheritance and a cycle (reported once) are warnings; a chain is not',async()=>{
 let r=await one(view(OPT,ro('A',{inherits:'Ghost'}),re('Orders')));assert.deepEqual(codes(r),['SBN-RBAC-INHERIT']);
 r=await one(view(OPT,ro('A',{inherits:' a '}),re('Orders')));assert.deepEqual(codes(r),['SBN-RBAC-INHERIT']);assert.ok(r.diagnostics.some(d=>d.message.includes('inherits from itself')));
 r=await one(view(OPT,ro('A',{inherits:'B'}),ro('B',{inherits:'C'}),ro('C',{inherits:'A'}),re('Orders')));assert.deepEqual(codes(r),['SBN-RBAC-INHERIT']);assert.ok(r.diagnostics[0].message.includes('A, B, C'));
 r=await one(view(OPT,ro('A',{inherits:'B'}),ro('B',{inherits:'C'}),ro('C'),re('Orders')));assert.deepEqual(codes(r),[]);
 r=await one(view(OPT,ro('A',{inherits:'B'}),ro('B',{inherits:'A'}),ro('C',{inherits:'D'}),ro('D',{inherits:'C'}),re('Orders')));assert.deepEqual(codes(r),['SBN-RBAC-INHERIT','SBN-RBAC-INHERIT']);
});
test('SBN-RBAC-CONFLICT: an allow and a deny for the same role, resource and action are reported once; different actions or resources are not',async()=>{
 let r=await one(base(gr('G2',{effect:'deny'}),gr('G3',{effect:'allow'})));assert.deepEqual(codes(r),['SBN-RBAC-CONFLICT']);assert.ok(r.diagnostics[0].message.includes('both allow and deny'));
 r=await one(base(gr('G2',{effect:'deny',actions:'write'})));assert.deepEqual(codes(r),[]);
 r=await one(base(gr('G2',{effect:'deny',actions:'read; write'})));assert.deepEqual(codes(r),['SBN-RBAC-CONFLICT']);
 r=await one(base(gr('G2',{effect:'deny',resource:'Other'}),re('Other')));assert.deepEqual(codes(r),[]);
});
test('SBN-RBAC-DUPLICATE, HOLDERS and EMPTY are warnings; nothing is said about how powerful a role is',async()=>{
 let r=await one(view(OPT,ro('Staff'),ro(' staff '),re('Orders')));assert.deepEqual(codes(r),['SBN-RBAC-DUPLICATE']);
 r=await one(view(OPT,ro('Staff'),re('Orders'),re('ORDERS')));assert.deepEqual(codes(r),['SBN-RBAC-DUPLICATE']);
 r=await one(base(ro('Nobody',{holders:undefined})));assert.deepEqual(codes(r),['SBN-RBAC-HOLDERS']);
 r=await one(view(OPT,re('Orders')));assert.deepEqual(codes(r),['SBN-RBAC-EMPTY']);
 const many=[ro('Staff'),re('Orders'),...Array.from({length:40},(_,i)=>gr('G'+i,{actions:'admin; delete'}))];
 assert.deepEqual(codes(await verify(view(OPT,...many),'review')),[]);
 assert.ok(!(await verify(view(OPT,...many),'review')).diagnostics.some(d=>/power|risk|safe|least/i.test(d.message)));
});
test('all authored text is drawn and no score, risk or effective permission appears',async()=>{
 const long='word '.repeat(60).trim();
 const t=await all(view({...OPT,rbac_note:'A note, as written.',rbac_scope:long},ro('Staff',{holders:'Ana; '+long,inherits:'Ghost',note:'Role note',id:'role-1'}),re('Orders',{note:'Resource note',id:'res-1'}),gr('G1',{note:'Grant note',actions:'read; deny'})));
 for(const s of ['A note, as written.','Role note','role-1','Resource note','res-1','Grant note','Grant G1','inherits: Ghost'])assert.ok(t.some(x=>x.includes(s)),s);
 assert.ok(t.filter(x=>x.startsWith('word word')).length>=8);
 assert.ok(!t.some(x=>/%|score|risk|effective|safe/i.test(x)));
});
test('a deny grant has the prefix deny and a filled square; an allow grant has a dot',async()=>{
 const s=await scene(base(gr('G2',{effect:'deny',actions:'write'})));
 const prims=s.upsert.flatMap(i=>i.primitives??[]);
 assert.ok(prims.some(p=>p.kind==='text'&&p.runs.some(r=>r.text==='deny write')));
 assert.ok(prims.some(p=>p.kind==='text'&&p.runs.some(r=>r.text==='read')));
 const dots=prims.filter(p=>p.kind==='ellipse'&&p.bounds.width===8);
 assert.equal(dots.length,1);
 const squares=prims.filter(p=>p.kind==='path'&&p.paint&&p.paint.fill!=='none'&&(()=>{const n=[...p.d.matchAll(/Q(-?[\d.]+),(-?[\d.]+)/g)];if(n.length!==4)return false;const xs=n.map(m=>Number(m[1]));return Math.max(...xs)-Math.min(...xs)===8;})());
 assert.equal(squares.length,1);
});
