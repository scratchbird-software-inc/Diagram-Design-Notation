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
const q=await import(pathToFileURL(resolve(output,'sbn/packages/profiles/src/air.js')));
const example=readFileSync('website/examples/basics/191-ai-risk-assessment.sbnd','utf8');
const source=text=>({entry:'main.sbnd',files:[{id:'main.sbnd',text,revision:'1',encoding:'utf-8',writable:true}]});
const context={checkpoint:async()=>{}};
async function verify(text,level='review'){const r=createRuntime(createCompleteRuntimeOptions());try{return await r.verifier.verifySources(source(text),{scope:{kind:'workarea'},purpose:'design',level});}finally{r.destroy();}}
async function scene(text,id='view'){
 const runtime=createRuntime(createCompleteRuntimeOptions());
 try{
  await runtime.open(source(text));
  const snapshot=runtime.snapshot(),definition=createCompletePresentationPack().registrations.projections.find(p=>p.id===getProfile('air.risk@1').projection);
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
const meta=x=>Object.entries(x).filter(([,v])=>v!==undefined).map(([k,v])=>`metadata.x_air.${k} ${val(v)}`);
const item=(id,title,m={})=>`    element ${id} as object : ${title}\n        with\n${meta(m).map(l=>'            '+l).join('\n')}\n`;
const stakeholder=(id,title,m={})=>item(id,title,{kind:'stakeholder',...m});
const risk=(id,m={})=>item(id,'Risk '+id,{kind:'risk',stakeholders:'Ana',stage:'build',response:'mitigate',action:'Do it',status:'open',...m});
const OPT={air_system:'Model',air_purpose:'Sorts mail',air_stages:'design; build; run'};
const S=stakeholder('S1','Ana',{interest:'Reads the mail'});
const view=(options,...parts)=>`version sbnd_v1.00\n\nview view as air.risk@1\n    with\n        id "view"\n${Object.keys(options).length?`        projection\n            options\n${Object.entries(options).map(([k,v])=>`                ${k} ${JSON.stringify(v)}`).join('\n')}\n`:''}${parts.join('')}`;
const all=async(text,id)=>(await scene(text,id)).upsert.flatMap(texts);

test('the example verifies with no diagnostic at review level and draws the band, the strip, the chips, the table, the response words and the caption',async()=>{
 const report=await verify(example);
 assert.equal(report.outcome,'valid',JSON.stringify(report.diagnostics));
 assert.deepEqual(codes(report),[]);
 const t=await all(example,'loan-model');
 for(const s of ['Loan approval model','Lifecycle stages','design','operation','Stakeholders','Loan applicants','Credit officers','No.','Risk','Stage','Framework','Evaluation','Response','Action','Status','mitigate','accept','monitor','transfer','in progress','MAP 1.1;','MEASURE 2.11','6 risks: 3 mitigate, 1 accept, 1 transfer, 1 monitor; 4 stakeholders'])assert.ok(t.some(x=>x.includes(s)),s);
});
test('lists are split at every semicolon, trimmed, empty items dropped; the caption has fixed order, zeros left out and singular forms',()=>{
 assert.deepEqual(q.airList(' a; B ;;c; '),['a','B','c']);assert.deepEqual(q.airList(''),[]);assert.deepEqual(q.airList(5),[]);
 const run=(...rs)=>q.airCaption(q.computeAir([{key:'s',title:'Ana',kind:'stakeholder'},...rs.map((r,i)=>({key:'k'+i,title:'T'+i,stakeholders:'ana',response:r,evaluation:'e',action:'a'}))],'S','P',''));
 assert.equal(run('monitor','mitigate','accept','mitigate','avoid','transfer','zzz',undefined),'8 risks: 2 mitigate, 1 accept, 1 transfer, 1 avoid, 1 monitor; 1 stakeholder');
 assert.equal(run('accept'),'1 risk: 1 accept; 1 stakeholder');assert.equal(run(),'0 risks; 1 stakeholder');
 assert.deepEqual(q.computeAir([{key:'a',title:'A'},{key:'b',title:'B'},{key:'c',title:'C',kind:'stakeholder'}],'S','P','').risks.map(r=>r.number),[1,2]);
});
test('SBN-AIR-SYSTEM: no system name or no purpose is a warning while drafting and an error in a review',async()=>{
 for(const o of [{air_purpose:'P'},{air_system:'S'},{}]){
  const text=view(o,S,risk('A',{stage:undefined}));
  const d=await verify(text,'semantic'),r=await verify(text,'review');
  assert.equal(d.outcome,'valid');assert.ok(codes(d).includes('SBN-AIR-SYSTEM'));assert.equal(severity(d,'SBN-AIR-SYSTEM'),'warning');assert.equal(severity(r,'SBN-AIR-SYSTEM'),'error');
 }
 assert.deepEqual(codes(await verify(view(OPT,S,risk('A')),'review')),[]);
});
test('SBN-AIR-KIND: an unknown kind is an error and the element is still drawn as a risk; a missing kind is accepted as risk',async()=>{
 const r=await verify(view(OPT,S,risk('A',{kind:'threat'})),'semantic');assert.equal(r.outcome,'invalid');assert.deepEqual(codes(r),['SBN-AIR-KIND']);
 assert.deepEqual(codes(await verify(view(OPT,S,risk('A',{kind:undefined})),'review')),[]);
 assert.ok((await all(view(OPT,S,risk('A',{kind:'threat'})))).includes('Risk A'));
});
test('SBN-AIR-RESPONSE: an unknown word is an error (also another capital letter); a missing response is a warning while drafting and an error in a review',async()=>{
 for(const w of ['ignore','Mitigate']){const r=await verify(view(OPT,S,risk('A',{response:w})),'semantic');assert.equal(r.outcome,'invalid',w);assert.deepEqual(codes(r),['SBN-AIR-RESPONSE'],w);}
 const text=view(OPT,S,risk('A',{response:undefined}));
 const d=await verify(text,'semantic'),r=await verify(text,'review');
 assert.equal(d.outcome,'valid');assert.deepEqual(codes(d),['SBN-AIR-RESPONSE']);assert.equal(severity(d,'SBN-AIR-RESPONSE'),'warning');assert.equal(severity(r,'SBN-AIR-RESPONSE'),'error');
});
test('SBN-AIR-STAKEHOLDER: names are matched ignoring capitals and spaces at both ends; an unknown name is an error; no stakeholders is a warning',async()=>{
 assert.deepEqual(codes(await verify(view(OPT,S,risk('A',{stakeholders:'  ANA '})),'review')),[]);
 const e=await verify(view(OPT,S,risk('A',{stakeholders:'Ana; Bob'})),'semantic');assert.equal(e.outcome,'invalid');assert.deepEqual(codes(e),['SBN-AIR-STAKEHOLDER']);
 const w=await verify(view(OPT,S,risk('A',{stakeholders:undefined})),'review');assert.equal(w.outcome,'valid');assert.deepEqual(codes(w),['SBN-AIR-STAKEHOLDER']);assert.equal(severity(w,'SBN-AIR-STAKEHOLDER'),'warning');
 const none=await verify(view(OPT,risk('A',{stakeholders:'Ana'})),'semantic');assert.equal(none.outcome,'invalid');
});
test('SBN-AIR-STAGE and SBN-AIR-STAGES: a stage must be one of air_stages when it is written (any capitals); a missing stage is a warning (also without air_stages); a repeated stage name is an error; without air_stages a written stage is not checked',async()=>{
 assert.deepEqual(codes(await verify(view(OPT,S,risk('A',{stage:' BUILD '})),'review')),[]);
 const e=await verify(view(OPT,S,risk('A',{stage:'launch'})),'semantic');assert.equal(e.outcome,'invalid');assert.deepEqual(codes(e),['SBN-AIR-STAGE']);
 const w=await verify(view(OPT,S,risk('A',{stage:undefined})),'review');assert.equal(w.outcome,'valid');assert.deepEqual(codes(w),['SBN-AIR-STAGE']);assert.equal(severity(w,'SBN-AIR-STAGE'),'warning');
 const rep=await verify(view({...OPT,air_stages:'design; build; Design'},S,risk('A')),'semantic');assert.equal(rep.outcome,'invalid');assert.deepEqual(codes(rep),['SBN-AIR-STAGES']);
 const free={air_system:'M',air_purpose:'P'};
 const nw=await verify(view(free,S,risk('A',{stage:'anything at all'}),risk('B',{stage:undefined})),'review');assert.equal(nw.outcome,'valid');assert.deepEqual(codes(nw),['SBN-AIR-STAGE']);assert.equal(severity(nw,'SBN-AIR-STAGE'),'warning');
 assert.deepEqual(codes(await verify(view(free,S,risk('A',{stage:'anything at all'})),'review')),[]);
 const t=await all(view(free,S,risk('A',{stage:'anything at all'})));assert.ok(t.some(x=>x.includes('anything')));assert.ok(!t.includes('Lifecycle stages'));
});
test('SBN-AIR-EVALUATION and SBN-AIR-ACTION are warnings for the responses that need them',async()=>{
 for(const w of ['accept','monitor']){const r=await verify(view(OPT,S,risk('A',{response:w,action:undefined,evaluation:undefined})),'review');assert.equal(r.outcome,'valid');assert.deepEqual(codes(r),['SBN-AIR-EVALUATION'],w);}
 for(const w of ['mitigate','transfer','avoid']){const r=await verify(view(OPT,S,risk('A',{response:w,action:undefined})),'review');assert.equal(r.outcome,'valid');assert.deepEqual(codes(r),['SBN-AIR-ACTION'],w);}
 assert.deepEqual(codes(await verify(view(OPT,S,risk('A',{response:'accept',action:undefined,evaluation:'Tested'})),'review')),[]);
});
test('SBN-AIR-STATUS: an unknown status is an error; a missing status is allowed and drawn blank',async()=>{
 const r=await verify(view(OPT,S,risk('A',{status:'finished'})),'semantic');assert.equal(r.outcome,'invalid');assert.deepEqual(codes(r),['SBN-AIR-STATUS']);
 for(const s of ['open','in progress','done',undefined])assert.deepEqual(codes(await verify(view(OPT,S,risk('A',{status:s})),'review')),[],String(s));
});
test('SBN-AIR-DUPLICATE and SBN-AIR-EMPTY are warnings; no diagnostic about the number of risks or stakeholders',async()=>{
 const r=await verify(view(OPT,S,stakeholder('S2',' ana '),risk('A'),item('B','risk a',{kind:'risk',stakeholders:'Ana',stage:'run',response:'avoid',action:'x'})),'review');assert.equal(r.outcome,'valid');assert.deepEqual(codes(r),['SBN-AIR-DUPLICATE','SBN-AIR-DUPLICATE']);
 const e=await verify(view(OPT,S),'review');assert.equal(e.outcome,'valid');assert.deepEqual(codes(e),['SBN-AIR-EMPTY']);
 const many=[...Array.from({length:12},(_,i)=>stakeholder('S'+i+'x','Person '+i)),...Array.from({length:30},(_,i)=>risk('R'+i,{stakeholders:'Person '+(i%12)}))];
 assert.deepEqual(codes(await verify(view(OPT,...many),'review')),[]);
});
test('all authored text is drawn, including long text, risks are numbered in the order written and no score or percentage appears',async()=>{
 const long='word '.repeat(60).trim();
 const t=await all(view({...OPT,air_note:'A note, as written.'},S,risk('A',{evaluation:long,action:long,framework:'MAP 1.1; MEASURE 2.5',note:'Row note'}),risk('B')));
 for(const s of ['A note, as written.','Sorts mail','Reads the mail','Row note','Risk A','MAP 1.1;','MEASURE 2.5','1','2'])assert.ok(t.some(x=>x.includes(s)),s);
 assert.equal(t.filter(x=>x.startsWith('word word')).length>=2,true);
 assert.ok(!t.some(x=>/%|score|rank|coverage|complete|compliant|certified|high|medium|low/i.test(x)));
});
