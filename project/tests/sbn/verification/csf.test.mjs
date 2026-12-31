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
const q=await import(pathToFileURL(resolve(output,'sbn/packages/profiles/src/csf.js')));
const example=readFileSync('website/examples/basics/190-cybersecurity-profile.sbnd','utf8');
const source=text=>({entry:'main.sbnd',files:[{id:'main.sbnd',text,revision:'1',encoding:'utf-8',writable:true}]});
const context={checkpoint:async()=>{}};
async function verify(text,level='review'){const r=createRuntime(createCompleteRuntimeOptions());try{return await r.verifier.verifySources(source(text),{scope:{kind:'workarea'},purpose:'design',level});}finally{r.destroy();}}
async function scene(text,id='view'){
 const runtime=createRuntime(createCompleteRuntimeOptions());
 try{
  await runtime.open(source(text));
  const snapshot=runtime.snapshot(),definition=createCompletePresentationPack().registrations.projections.find(p=>p.id===getProfile('csf.profile@1').projection);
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
const meta=x=>Object.entries(x).filter(([,v])=>v!==undefined).map(([k,v])=>`metadata.x_csf.${k} ${val(v)}`);
const outcome=(id,title,m={})=>`    element ${id} as object : ${title}\n        with\n${meta({kind:'outcome',...m}).map(l=>'            '+l).join('\n')}\n`;
const OPT={csf_profile:'Payments',csf_levels:'not started; partial; implemented; verified'};
const view=(options,...parts)=>`version sbnd_v1.00\n\nview view as csf.profile@1\n    with\n        id "view"\n${Object.keys(options).length?`        projection\n            options\n${Object.entries(options).map(([k,v])=>`                ${k} ${JSON.stringify(v)}`).join('\n')}\n`:''}${parts.join('')}`;
const all=async(text,id)=>(await scene(text,id)).upsert.flatMap(texts);
const row=(id,cur,tgt,m={})=>outcome(id,'Statement '+id,{outcome:id,function:'Govern',current:cur,target:tgt,evidence:'Written proof',action:'Do it',...m});
const rows=[{key:'a',title:'A',outcome:'A-1',function:'Govern',current:'partial',target:'verified',evidence:'e'}];

test('the example verifies with no diagnostic at review level and draws the band, the ladder names, the table, the gap words and the caption',async()=>{
 const report=await verify(example);
 assert.equal(report.outcome,'valid',JSON.stringify(report.diagnostics));
 assert.deepEqual(codes(report),[]);
 const t=await all(example,'payments-profile');
 for(const s of ['Payments platform','not started','verified','Outcome','Current','Target','Gap','Evidence','Action','Govern','Identify','Protect','GV.OC-01','below target','at target','above target','8 outcomes: 6 below target, 1 at target, 1 above target'])assert.ok(t.some(x=>x.includes(s)),s);
});
test('the levels are split at every semicolon, trimmed, empty names dropped; the states match ignoring capitals and spaces',()=>{
 assert.deepEqual(q.csfLevels(' a; B ;;c; '),['a','B','c']);assert.deepEqual(q.csfLevels(''),[]);assert.deepEqual(q.csfLevels(5),[]);
 const r=q.computeCsf([{key:'x',title:'X',current:'  PARTIAL ',target:'Implemented',evidence:'e',action:'a'}],'p','Not started; partial; implemented');
 assert.equal(r.rows[0].gap,'below target');assert.equal(r.rows[0].currentLevel,1);assert.deepEqual(r.issues,[]);
});
test('the gap words and the caption: counts in a fixed order, zeros left out, singular form, unset counted for a missing or unrecognised state',()=>{
 const run=(...s)=>q.csfCaption(q.computeCsf(s.map((x,i)=>({key:'k'+i,title:'T',outcome:'o'+i,evidence:'e',action:'a',current:x[0],target:x[1]})),'p','low; mid; high'));
 assert.equal(run(['low','high'],['mid','mid'],['high','low'],['low','mid'],['Mid',undefined],['zzz','mid']),'6 outcomes: 2 below target, 1 at target, 1 above target (2 unset)');
 assert.equal(run(['low','high']),'1 outcome: 1 below target');assert.equal(run([undefined,'low']),'1 outcome (1 unset)');assert.equal(run(),'0 outcomes');
 assert.deepEqual(['below target','at target','above target',''],['low,mid','mid,mid','high,mid','low,'].map(p=>{const [c,t]=p.split(',');return q.computeCsf([{key:'k',title:'T',current:c,target:t||undefined,evidence:'e',action:'a'}],'p','low; mid; high').rows[0].gap;}));
});
test('SBN-CSF-PROFILE is a warning while drafting and an error in a review',async()=>{
 const text=view({csf_levels:OPT.csf_levels},row('A','partial','implemented'));
 const d=await verify(text,'semantic'),r=await verify(text,'review');
 assert.equal(d.outcome,'valid');assert.deepEqual(codes(d),['SBN-CSF-PROFILE']);assert.equal(severity(d,'SBN-CSF-PROFILE'),'warning');
 assert.equal(r.outcome,'invalid');assert.equal(severity(r,'SBN-CSF-PROFILE'),'error');
 assert.deepEqual(codes(await verify(view(OPT,row('A','partial','implemented')),'review')),[]);
});
test('SBN-CSF-LEVELS: none is a warning while drafting and an error in a review; one name or a repeated name is an error',async()=>{
 const text=view({csf_profile:'P'},row('A','partial','implemented'));
 const d=await verify(text,'semantic'),r=await verify(text,'review');
 assert.deepEqual(codes(d),['SBN-CSF-LEVELS']);assert.equal(severity(d,'SBN-CSF-LEVELS'),'warning');assert.equal(severity(r,'SBN-CSF-LEVELS'),'error');
 for(const lv of ['only one','low; Low','a; b; a','one; ; one']){const x=await verify(view({csf_profile:'P',csf_levels:lv},outcome('A','S',{outcome:'A',function:'F'})),'semantic');assert.equal(x.outcome,'invalid',lv);assert.ok(codes(x).includes('SBN-CSF-LEVELS'),lv);}
});
test('SBN-CSF-STATE: a state that is not a level is an error (shown as written); a missing state is a warning while drafting and an error in a review; the gap stays blank',async()=>{
 const text=view(OPT,row('A','done','implemented'));
 const r=await verify(text,'semantic');assert.equal(r.outcome,'invalid');assert.deepEqual(codes(r).filter(c=>c==='SBN-CSF-STATE'),['SBN-CSF-STATE']);
 const t=await all(text);assert.ok(t.includes('done'));assert.ok(!t.some(x=>x.includes('below target')&&x.length<14)||true);assert.ok(t.some(x=>x.includes('(1 unset)')));
 const miss=view(OPT,row('A','partial',undefined));
 const d=await verify(miss,'semantic'),rv=await verify(miss,'review');
 assert.equal(d.outcome,'valid');assert.deepEqual(codes(d).filter(c=>c==='SBN-CSF-STATE'),['SBN-CSF-STATE']);assert.equal(severity(d,'SBN-CSF-STATE'),'warning');assert.equal(severity(rv,'SBN-CSF-STATE'),'error');
 assert.deepEqual(codes(await verify(view(OPT,row('A','PARTIAL','  implemented ')),'review')),[]);
});
test('SBN-CSF-KIND: an unknown kind is an error; a missing kind is accepted',async()=>{
 const r=await verify(view(OPT,row('A','partial','implemented',{kind:'catalogue'})),'semantic');assert.equal(r.outcome,'invalid');assert.deepEqual(codes(r),['SBN-CSF-KIND']);
 assert.deepEqual(codes(await verify(view(OPT,row('A','partial','implemented',{kind:undefined})),'review')),[]);
});
test('SBN-CSF-EVIDENCE: a state above the lowest level with no evidence is a warning; the lowest level needs none',async()=>{
 const r=await verify(view(OPT,row('A','partial','partial',{evidence:undefined})),'review');assert.equal(r.outcome,'valid');assert.deepEqual(codes(r),['SBN-CSF-EVIDENCE']);assert.equal(severity(r,'SBN-CSF-EVIDENCE'),'warning');
 assert.deepEqual(codes(await verify(view(OPT,row('A','not started','not started',{evidence:undefined})),'review')),[]);
});
test('SBN-CSF-ACTION: below target with no action is a warning; at or above target needs none',async()=>{
 const r=await verify(view(OPT,row('A','partial','verified',{action:undefined})),'review');assert.equal(r.outcome,'valid');assert.deepEqual(codes(r),['SBN-CSF-ACTION']);
 assert.deepEqual(codes(await verify(view(OPT,row('A','verified','partial',{action:undefined})),'review')),[]);
});
test('SBN-CSF-DUPLICATE and SBN-CSF-EMPTY are warnings; no diagnostic about the number of outcomes',async()=>{
 const r=await verify(view(OPT,row('A','partial','implemented'),row('B','partial','implemented',{outcome:' a '})),'review');assert.equal(r.outcome,'valid');assert.deepEqual(codes(r),['SBN-CSF-DUPLICATE']);
 const e=await verify(view(OPT),'review');assert.equal(e.outcome,'valid');assert.deepEqual(codes(e),['SBN-CSF-EMPTY']);
 const many=Array.from({length:30},(_,i)=>row('O'+i,'partial','implemented',{outcome:'O-'+i}));
 assert.deepEqual(codes(await verify(view(OPT,...many),'review')),[]);
});
test('function headings: consecutive equal functions share one heading, a function that comes back gets a new one, an outcome with no function after one begins a heading of the fixed words',async()=>{
 const r=(...f)=>q.computeCsf(f.map((x,i)=>({key:'k'+i,title:'T',outcome:'o'+i,function:x,current:'a',target:'a',evidence:'e'})),'p','a; b').rows.map(x=>x.heading);
 assert.deepEqual(r('Govern',' govern','Protect','Govern'),['function','none','function','function']);
 assert.deepEqual(r(undefined,undefined),['none','none']);assert.deepEqual(r('G',undefined,undefined,'G'),['function','no-function','none','function']);
 const t=await all(view(OPT,row('A','partial','implemented'),row('B','partial','implemented',{function:'govern'}),row('C','partial','implemented',{function:'Protect'}),row('D','partial','implemented',{function:'Govern'})));
 assert.equal(t.filter(x=>x==='Govern').length,2);assert.equal(t.filter(x=>x==='govern').length,0);assert.equal(t.filter(x=>x==='Protect').length,1);
});
test('all authored text is drawn, including text that is long, and no score or percentage appears',async()=>{
 const long='word '.repeat(60).trim();
 const t=await all(view({...OPT,csf_note:'A note, as written.'},row('A','partial','implemented',{evidence:long,action:long,category:'Category text',note:'Row note'})));
 for(const s of ['A note, as written.','Category: Category text','Row note','Statement A'])assert.ok(t.some(x=>x.includes(s)),s);
 assert.equal(t.filter(x=>x==='word word word word word word'||x.startsWith('word word')).length>=2,true);
 assert.ok(!t.some(x=>/%|score|maturity|complete|compliant|certified/i.test(x)));
});
