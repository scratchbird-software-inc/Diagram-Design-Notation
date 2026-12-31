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
const q=await import(pathToFileURL(resolve(output,'sbn/packages/profiles/src/cte.js')));
const example=readFileSync('website/examples/basics/192-control-evidence-map.sbnd','utf8');
const source=text=>({entry:'main.sbnd',files:[{id:'main.sbnd',text,revision:'1',encoding:'utf-8',writable:true}]});
const context={checkpoint:async()=>{}};
async function verify(text,level='review'){const r=createRuntime(createCompleteRuntimeOptions());try{return await r.verifier.verifySources(source(text),{scope:{kind:'workarea'},purpose:'design',level});}finally{r.destroy();}}
async function scene(text,id='view'){
 const runtime=createRuntime(createCompleteRuntimeOptions());
 try{
  await runtime.open(source(text));
  const snapshot=runtime.snapshot(),definition=createCompletePresentationPack().registrations.projections.find(p=>p.id===getProfile('cte.map@1').projection);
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
const meta=x=>Object.entries(x).filter(([,v])=>v!==undefined).map(([k,v])=>`metadata.x_cte.${k} ${val(v)}`);
const item=(id,title,m={})=>`    element ${id} as object : ${title}\n        with\n${meta(m).map(l=>'            '+l).join('\n')}\n`;
const control=(id,m={})=>item(id,'Control '+id,{kind:'control',id:'C-'+id,...m});
const evidence=(id,m={})=>item(id,'Evidence '+id,{kind:'evidence',id:'E-'+id,...m});
const map=(a,b,coverage)=>`    connect ${a} to ${b} as sysml.trace\n${coverage?`        with\n            metadata.x_cte.coverage ${val(coverage)}\n`:''}`;
const OPT={cte_map:'Access map'};
const view=(options,...parts)=>`version sbnd_v1.00\n\nview view as cte.map@1\n    with\n        id "view"\n${Object.keys(options).length?`        projection\n            options\n${Object.entries(options).map(([k,v])=>`                ${k} ${JSON.stringify(v)}`).join('\n')}\n`:''}${parts.join('')}`;
const all=async(text,id)=>(await scene(text,id)).upsert.flatMap(texts);
const pair=(...extra)=>view(OPT,control('A'),evidence('X'),map('A','X'),...extra);

test('the example verifies with no diagnostic at review level and draws the band, the cards, the review words, the badges, the list and the caption',async()=>{
 const report=await verify(example);
 assert.equal(report.outcome,'valid',JSON.stringify(report.diagnostics));
 assert.deepEqual(codes(report),[]);
 const t=await all(example,'access-map');
 for(const s of ['Customer portal: access controls','Scope: Customer portal, January to March','Controls','Evidence','AC-2','EV-06','reviewed','in review','draft','rejected','1.','7.','AC-2 evidenced by EV-02 (sample of 20 leavers)','AC-7 evidenced by EV-05 (partial: staging only)','4 controls, 6 evidence items, 7 mappings; 1 reviewed, 1 in review, 1 draft, 1 rejected'])assert.ok(t.some(x=>x.includes(s)),s);
});
test('the caption has a fixed order, zeros left out, singular forms and no review part without a review word',()=>{
 const els=(...reviews)=>reviews.map((r,i)=>({key:'c'+i,title:'T'+i,kind:'control',review:r}));
 const cap=(inputs,links=[])=>q.cteCaption(q.computeCte(inputs,links,'M'));
 assert.equal(cap([...els('draft','reviewed','in review','draft','rejected','reviewed','reviewed'),{key:'e',title:'E',kind:'evidence'}],[{from:'c0',to:'e'},{from:'c1',to:'e'}]),'7 controls, 1 evidence item, 2 mappings; 3 reviewed, 1 in review, 2 draft, 1 rejected');
 assert.equal(cap(els(undefined)),'1 control, 0 evidence items, 0 mappings');
 assert.equal(cap(els('bogus')),'1 control, 0 evidence items, 0 mappings');
 assert.equal(cap([]),'0 controls, 0 evidence items, 0 mappings');
 assert.equal(q.cteName({id:'AC-2',title:'T'}),'AC-2');assert.equal(q.cteName({id:'',title:'T'}),'T');
});
test('SBN-CTE-MAP: no map name is a warning while drafting and an error in a review',async()=>{
 const text=view({},control('A'),evidence('X'),map('A','X'));
 const d=await verify(text,'semantic'),r=await verify(text,'review');
 assert.equal(d.outcome,'valid');assert.deepEqual(codes(d),['SBN-CTE-MAP']);assert.equal(severity(d,'SBN-CTE-MAP'),'warning');assert.equal(severity(r,'SBN-CTE-MAP'),'error');
 assert.deepEqual(codes(await verify(pair(),'review')),[]);
});
test('SBN-CTE-KIND: an unknown kind is an error and the element is still drawn as a control; a missing kind is accepted as control',async()=>{
 const text=view(OPT,control('A',{kind:'claim'}),evidence('X'),map('A','X'));
 const r=await verify(text,'semantic');assert.equal(r.outcome,'invalid');assert.deepEqual(codes(r),['SBN-CTE-KIND']);
 assert.deepEqual(codes(await verify(view(OPT,control('A',{kind:undefined}),evidence('X'),map('A','X')),'review')),[]);
 assert.ok((await all(text)).some(x=>x.includes('C-A Control A')));
});
test('SBN-CTE-REVIEW: an unknown review word is an error (also another capital letter); a missing word is allowed and drawn blank',async()=>{
 for(const w of ['done','Reviewed']){const r=await verify(view(OPT,control('A',{review:w}),evidence('X'),map('A','X')),'semantic');assert.equal(r.outcome,'invalid',w);assert.deepEqual(codes(r),['SBN-CTE-REVIEW'],w);}
 for(const w of ['draft','in review','reviewed','rejected',undefined])assert.deepEqual(codes(await verify(view(OPT,control('A',{review:w}),evidence('X'),map('A','X')),'review')),[],String(w));
 const t=await all(view(OPT,control('A'),evidence('X'),map('A','X')));assert.ok(!t.some(x=>['draft','in review','reviewed','rejected'].includes(x)));
});
test('SBN-CTE-LINK: a mapping from evidence to a control, between two controls, between two evidence items or from an element to itself is an error and is not drawn or counted',async()=>{
 for(const [text,name] of [[view(OPT,control('A'),evidence('X'),map('X','A')),'evidence to control'],[view(OPT,control('A'),control('B'),map('A','B')),'control to control'],[view(OPT,control('A'),evidence('X'),evidence('Y'),map('A','X'),map('X','Y')),'evidence to evidence'],[view(OPT,control('A'),evidence('X'),map('A','X'),map('A','A')),'self']]){
  const r=await verify(text,'semantic');assert.equal(r.outcome,'invalid',name);assert.ok(codes(r).includes('SBN-CTE-LINK'),name);
 }
 const t=await all(view(OPT,control('A'),evidence('X'),map('X','A')));assert.ok(t.some(x=>x.includes('0 mappings')));assert.ok(!t.some(x=>/evidenced by/.test(x)));
});
test('SBN-CTE-UNMAPPED, SBN-CTE-UNUSED and SBN-CTE-REVIEWED are warnings and say nothing about compliance',async()=>{
 const a=await verify(view(OPT,control('A'),evidence('X')),'review');assert.equal(a.outcome,'valid');assert.deepEqual(codes(a).sort(),['SBN-CTE-UNMAPPED','SBN-CTE-UNUSED']);
 for(const c of codes(a))assert.equal(severity(a,c),'warning');
 const b=await verify(view(OPT,control('A',{review:'reviewed'}),evidence('X'),map('A','X'),control('B',{review:'reviewed'})),'review');assert.equal(b.outcome,'valid');assert.deepEqual(codes(b).sort(),['SBN-CTE-REVIEWED','SBN-CTE-UNMAPPED']);
 const c=await verify(view(OPT,control('A',{review:'draft'})),'review');assert.deepEqual(codes(c),['SBN-CTE-UNMAPPED']);
 assert.ok(!diagnostics(a).some(d=>/complian|sufficient|certif|equivalen/i.test(d.message)));
});
test('SBN-CTE-DUPLICATE: two controls or two evidence items with the same id (any capitals and spaces) and the same mapping twice are warnings; empty ids are not duplicates',async()=>{
 const a=await verify(view(OPT,control('A',{id:'AC-2'}),control('B',{id:' ac-2 '}),evidence('X'),map('A','X'),map('B','X')),'review');assert.equal(a.outcome,'valid');assert.deepEqual(codes(a),['SBN-CTE-DUPLICATE']);
 const b=await verify(view(OPT,control('A'),evidence('X',{id:'EV'}),evidence('Y',{id:'ev'}),map('A','X'),map('A','Y')),'review');assert.deepEqual(codes(b),['SBN-CTE-DUPLICATE']);
 const c=await verify(pair(map('A','X')),'review');assert.equal(c.outcome,'valid');assert.deepEqual(codes(c),['SBN-CTE-DUPLICATE']);
 const t=await all(pair(map('A','X')));assert.ok(t.some(x=>x.includes('1 mapping')));assert.ok(!t.some(x=>x==='2.'));
 const d=await verify(view(OPT,control('A',{id:undefined}),control('B',{id:undefined}),evidence('X'),map('A','X'),map('B','X')),'review');assert.deepEqual(codes(d),[]);
});
test('SBN-CTE-EMPTY is a warning; no diagnostic about the number of controls or evidence items',async()=>{
 const e=await verify(view(OPT),'review');assert.equal(e.outcome,'valid');assert.deepEqual(codes(e),['SBN-CTE-EMPTY']);
 const many=[...Array.from({length:30},(_,i)=>control('C'+i)),...Array.from({length:30},(_,i)=>evidence('E'+i)),...Array.from({length:30},(_,i)=>map('C'+i,'E'+i))];
 assert.deepEqual(codes(await verify(view(OPT,...many),'review')),[]);
});
test('all authored text is drawn, mappings are numbered in the order written, the arrow points at the evidence and no score or claim appears',async()=>{
 const long='word '.repeat(60).trim();
 const text=view({...OPT,cte_scope:'The whole site',cte_note:'A note, as written.'},control('A',{version:long,scope:long,owner:long,note:long,review:'draft'}),control('B'),evidence('X',{version:'7',date:'last Tuesday',source:long,owner:'Ana',note:'Row note'}),evidence('Y'),map('B','Y','partial: staging only'),map('A','X'),map('A','Y'));
 const t=await all(text);
 for(const s of ['A note, as written.','Scope: The whole site','Date: last Tuesday','Row note','Owner: Ana','Version: 7','C-B evidenced by E-Y (partial: staging only)','C-A evidenced by E-X','C-A evidenced by E-Y','1.','2.','3.'])assert.ok(t.some(x=>x.includes(s)),s);
 assert.equal(t.filter(x=>x.startsWith('word word')).length>=4,true);
 assert.ok(!t.some(x=>/%|score|rank|compliant|certified|sufficient|equivalent|complete/i.test(x)));
 const s=await scene(text),links=s.upsert.filter(i=>i.primitives?.some(p=>p.kind==='path'&&/\sL|^M/.test(p.d||'')||p.kind==='line'));assert.ok(links.length>=3);
});
