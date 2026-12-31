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
const q=await import(pathToFileURL(resolve(output,'sbn/packages/profiles/src/mon.js')));
const example=readFileSync('website/examples/basics/196-monitoring-snapshot.sbnd','utf8');
const source=text=>({entry:'main.sbnd',files:[{id:'main.sbnd',text,revision:'1',encoding:'utf-8',writable:true}]});
const context={checkpoint:async()=>{}};
async function verify(text,level='review'){const r=createRuntime(createCompleteRuntimeOptions());try{return await r.verifier.verifySources(source(text),{scope:{kind:'workarea'},purpose:'design',level});}finally{r.destroy();}}
async function scene(text,id='view'){
 const runtime=createRuntime(createCompleteRuntimeOptions());
 try{
  await runtime.open(source(text));
  const snapshot=runtime.snapshot(),definition=createCompletePresentationPack().registrations.projections.find(p=>p.id===getProfile('mon.board@1').projection);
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
const meta=x=>Object.entries(x).filter(([,v])=>v!==undefined).map(([k,v])=>`metadata.x_mon.${k} ${val(v)}`);
const el=(id,title,m={})=>`    element ${id} as object : ${title}\n        with\n${meta(m).map(l=>'            '+l).join('\n')}\n`;
const OPT={mon_board:'Production',mon_asof:'2026-12-20 21:30 UTC'};
const view=(options,...parts)=>`version sbnd_v1.00\n\nview view as mon.board@1\n    with\n        id "view"\n${Object.keys(options).length?`        projection\n            options\n${Object.entries(options).map(([k,v])=>`                ${k} ${JSON.stringify(v)}`).join('\n')}\n`:''}${parts.join('')}`;
const all=async(text,id)=>(await scene(text,id)).upsert.flatMap(texts);
const src=(title,m={})=>el('S'+title.replace(/\W/g,''),title,{kind:'source',value:10,age:1,...m});
const ev=(title,m={})=>el('E'+title.replace(/\W/g,''),title,{kind:'event',time:'10:00',severity:'info',...m});

test('the example verifies with no diagnostic at review level and draws the band, the tables, the states, the freshness words and the caption',async()=>{
 const report=await verify(example);
 assert.equal(report.outcome,'valid',JSON.stringify(report.diagnostics));
 assert.deepEqual(codes(report),[]);
 const t=await all(example,'production-check');
 for(const s of ['Production, evening check','As of 2026-12-20 21:30 UTC','Stale after 15 min','Sources','Events','Source','Value','Gauge','Age','Note','Time','Severity','Event','db-primary / cpu','94 %','1240','ok','warning','critical','fresh','stale','warn 75','crit 90','6 sources: 2 ok, 2 warning, 1 critical, 1 stale; 5 events'])assert.ok(t.some(x=>x.includes(s)),s);
});
test('the state: >= for bad above and <= for bad below, so a value exactly on a threshold is the worse state; no threshold or no value means no state; rounding to 12 digits stops float noise',()=>{
 const one=m=>q.computeMon([{key:'a',title:'A',kind:'source',value:5,...m}],'B','T',undefined).sources[0];
 assert.equal(one({warn:5}).state,'warning');assert.equal(one({warn:5.0001}).state,'ok');assert.equal(one({crit:5}).state,'critical');assert.equal(one({warn:3,crit:5}).state,'critical');assert.equal(one({warn:3,crit:6}).state,'warning');
 assert.equal(one({warn:7,crit:3,bad:'below'}).state,'warning');assert.equal(one({warn:5,bad:'below'}).state,'warning');assert.equal(one({warn:4,bad:'below'}).state,'ok');assert.equal(one({warn:6,crit:5,bad:'below'}).state,'critical');
 assert.equal(one({}).state,'');assert.equal(one({value:undefined,warn:1}).state,'');assert.equal(one({warn:1,bad:'sideways'}).state,'');
 assert.equal(one({value:0.1+0.2,warn:0.3}).state,'warning');assert.equal(one({value:0.30000000000000004,crit:0.3,bad:'below'}).state,'critical');
});
test('freshness: stale when age is greater than mon_stale, fresh when not greater, none when either is missing or unusable; the gauge range and the nice maximum',()=>{
 const run=(m,stale)=>q.computeMon([{key:'a',title:'A',kind:'source',value:5,...m}],'B','T',stale).sources[0];
 assert.equal(run({age:15},15).fresh,'fresh');assert.equal(run({age:15.5},15).fresh,'stale');assert.equal(run({age:0},15).fresh,'fresh');assert.equal(run({},15).fresh,'');assert.equal(run({age:3},undefined).fresh,'');assert.equal(run({age:-1},15).fresh,'');assert.equal(run({age:3},0).fresh,'');
 assert.deepEqual(run({}).range,{min:0,max:5});assert.deepEqual(run({value:7}).range,{min:0,max:8});assert.deepEqual(run({value:0}).range,{min:0,max:1});assert.deepEqual(run({warn:70,crit:90,value:42}).range,{min:0,max:100});assert.deepEqual(run({value:85}).range,{min:0,max:100});assert.deepEqual(run({value:3,min:-10,max:20}).range,{min:-10,max:20});
 assert.equal(run({value:150,min:0,max:100}).off,'high');assert.equal(run({value:-1,min:0,max:100}).off,'low');assert.equal(run({value:100,min:0,max:100}).off,'');assert.equal(run({min:5,max:5}).range,undefined);assert.equal(q.monFraction(25,{min:0,max:100}),0.25);assert.equal(q.monFraction(250,{min:0,max:100}),1);
});
test('the caption: counts of the states and stale in the fixed order, zeros left out, singular form, parts that do not apply left out',()=>{
 const cap=(sources,events=0)=>q.monCaption(q.computeMon([...sources.map((m,i)=>({key:'s'+i,title:'S'+i,kind:'source',value:5,age:1,...m})),...Array.from({length:events},(_,i)=>({key:'e'+i,title:'E'+i,kind:'event'}))],'B','T',10));
 assert.equal(cap([{warn:9},{warn:1},{crit:1},{age:30}],2),'4 sources: 1 ok, 1 warning, 1 critical, 1 stale; 2 events');
 assert.equal(cap([{}]),'1 source');assert.equal(cap([{warn:9}],1),'1 source: 1 ok; 1 event');assert.equal(cap([],3),'3 events');assert.equal(cap([]),'0 sources');
});
test('SBN-MON-BOARD is a warning while drafting and an error in a review, for the name and for the as-of moment',async()=>{
 for(const missing of ['mon_board','mon_asof']){
  const text=view(Object.fromEntries(Object.entries(OPT).filter(([k])=>k!==missing)),src('A'));const d=await verify(text,'semantic'),r=await verify(text,'review');
  assert.equal(d.outcome,'valid');assert.deepEqual(codes(d),['SBN-MON-BOARD']);assert.equal(severity(d,'SBN-MON-BOARD'),'warning');assert.equal(r.outcome,'invalid');assert.equal(severity(r,'SBN-MON-BOARD'),'error');
 }
 assert.deepEqual(codes(await verify(view(OPT,src('A')),'review')),[]);
});
test('SBN-MON-KIND: an unknown word is an error and the element is listed; a missing kind is accepted as a source; an event needs the word event',async()=>{
 const k=await verify(view(OPT,src('A',{kind:'gauge'})),'semantic');assert.equal(k.outcome,'invalid');assert.deepEqual(codes(k),['SBN-MON-KIND']);
 assert.ok((await all(view(OPT,src('Odd one',{kind:'gauge'})))).includes('Odd one (kind written: gauge)'));
 assert.deepEqual(codes(await verify(view(OPT,src('A',{kind:undefined})),'review')),[]);
});
test('SBN-MON-VALUE: a number that is not finite, a negative age and a mon_stale that is not above 0 are errors; a source with no value is a warning; the wrong text is drawn as written',async()=>{
 for(const m of [{value:'high'},{age:'old'},{age:-2},{warn:'x'},{crit:'x'},{min:'x'},{max:'x'}]){const r=await verify(view(OPT,src('A',m)),'semantic');assert.equal(r.outcome,'invalid',JSON.stringify(m));assert.ok(codes(r).includes('SBN-MON-VALUE'),JSON.stringify(m));}
 for(const s of [0,-5,'soon']){const r=await verify(view({...OPT,mon_stale:s},src('A')),'semantic');assert.equal(r.outcome,'invalid',String(s));assert.deepEqual(codes(r),['SBN-MON-VALUE']);}
 const w=await verify(view(OPT,src('A',{value:undefined})),'review');assert.equal(w.outcome,'valid');assert.deepEqual(codes(w),['SBN-MON-VALUE']);assert.equal(severity(w,'SBN-MON-VALUE'),'warning');
 const t=await all(view(OPT,src('A',{value:'high',unit:'%',age:'old'})));assert.ok(t.includes('high %'));assert.ok(t.includes('old'));
});
test('SBN-MON-THRESHOLD, RANGE and SEVERITY are errors; SOURCE, DUPLICATE and EMPTY are warnings',async()=>{
 const bad=async(m,code)=>{const r=await verify(view(OPT,src('A',m)),'semantic');assert.equal(r.outcome,'invalid',JSON.stringify(m));assert.deepEqual(codes(r),[code],JSON.stringify(m));};
 await bad({warn:90,crit:70},'SBN-MON-THRESHOLD');await bad({warn:70,crit:90,bad:'below'},'SBN-MON-THRESHOLD');await bad({warn:70,bad:'sideways'},'SBN-MON-THRESHOLD');
 await bad({min:5,max:5},'SBN-MON-RANGE');await bad({min:50,max:10},'SBN-MON-RANGE');await bad({min:20},'SBN-MON-RANGE');
 assert.deepEqual(codes(await verify(view(OPT,src('A',{warn:70,crit:90}),src('B',{warn:70,crit:70}),src('C',{warn:90,crit:70,bad:'below'})),'review')),[]);
 const s=await verify(view(OPT,src('A'),ev('x',{severity:'urgent'})),'semantic');assert.equal(s.outcome,'invalid');assert.deepEqual(codes(s),['SBN-MON-SEVERITY']);assert.ok((await all(view(OPT,src('A'),ev('x',{severity:'urgent'})))).includes('urgent'));
 assert.deepEqual(codes(await verify(view(OPT,src('A'),ev('x',{severity:undefined})),'review')),[]);
 const o=await verify(view(OPT,src('A'),ev('x',{source:'  a '}),ev('y',{source:'zzz'})),'review');assert.equal(o.outcome,'valid');assert.deepEqual(codes(o),['SBN-MON-SOURCE']);
 const d=await verify(view(OPT,src('Db one'),src('db ONE ')),'review');assert.equal(d.outcome,'valid');assert.deepEqual(codes(d),['SBN-MON-DUPLICATE']);
 const e=await verify(view(OPT),'review');assert.equal(e.outcome,'valid');assert.deepEqual(codes(e),['SBN-MON-EMPTY']);
 assert.deepEqual(codes(await verify(view(OPT,...Array.from({length:40},(_,i)=>src('S'+i))),'review')),[]);
});
test('all authored text is drawn; empty sections say none written; nothing says healthy, broken or a score',async()=>{
 const long='word '.repeat(60).trim();
 const t=await all(view({...OPT,mon_note:'A note, as written.'},src('A',{unit:long,observed:long,note:long,warn:5,crit:20}),ev('Event text',{time:long,source:long,note:'Event note'})));
 for(const s of ['A note, as written.','Event note','Event text'])assert.ok(t.some(x=>x.includes(s)),s);
 assert.ok(t.filter(x=>x.startsWith('word word')).length>=4);
 const none=await all(view(OPT,ev('Only event')));assert.equal(none.filter(x=>x==='none written').length,1);assert.equal((await all(view(OPT,src('Only source')))).filter(x=>x==='none written').length,1);
 assert.ok(!t.some(x=>/healthy|broken|score|average|trend|forecast|alert sent/i.test(x)));
});
