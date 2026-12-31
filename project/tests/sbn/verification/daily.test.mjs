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
const daily=await import(pathToFileURL(resolve(output,'sbn/packages/profiles/src/daily.js')));
const example=readFileSync('website/examples/basics/165-daily.sbnd','utf8');
const source=text=>({entry:'main.sbnd',files:[{id:'main.sbnd',text,revision:'1',encoding:'utf-8',writable:true}]});
const context={checkpoint:async()=>{}};
async function verify(text,level='review'){const r=createRuntime(createCompleteRuntimeOptions());try{return await r.verifier.verifySources(source(text),{scope:{kind:'workarea'},purpose:'design',level});}finally{r.destroy();}}
async function scene(text,id='daily'){
 const runtime=createRuntime(createCompleteRuntimeOptions());
 try{
  await runtime.open(source(text));
  const snapshot=runtime.snapshot(),definition=createCompletePresentationPack().registrations.projections.find(p=>p.id===getProfile('daily.board@1').projection);
  const input={snapshot,scope:{kind:'view',target:{file:'main.sbnd',id}},resolvedProperties:{},fontGeneration:'f',styleGeneration:'s'};
  const requests=await definition.measure(input,context);
  return await definition.project(input,{revision:snapshot.revision,versions:snapshot.versions,fingerprint:snapshot.semanticFingerprint,fontGeneration:'f',coverage:snapshot.coverage,measurements:Object.fromEntries(requests.map(r=>[r.id,{width:r.text.length*9}]))},context);
 }finally{runtime.destroy();}
}
const texts=item=>(item.primitives??[]).filter(p=>p.kind==='text').flatMap(p=>p.runs.map(r=>r.text));
const diagnostics=report=>report.diagnostics.filter(d=>d.severity!=='info');
const codes=report=>diagnostics(report).map(d=>d.code);
const severity=(report,code)=>diagnostics(report).find(d=>d.code===code)?.severity;
const item=(id,title,x={})=>`    element ${id} as object : ${title}\n${Object.keys(x).length?`        with\n${Object.entries(x).map(([k,v])=>`            metadata.x_daily.${k} ${/^[a-z0-9]+$/.test(String(v))?v:JSON.stringify(String(v))}\n`).join('')}`:''}`;
const link=(a,b)=>`    connect ${a} to ${b} as assoc\n`;
const view=(options,...parts)=>`version sbnd_v1.00\n\nview daily as daily.board@1\n    with\n        id "daily"\n${options===null?'':`        projection\n            options\n${Object.entries(options).map(([k,v])=>`                ${k} ${JSON.stringify(v)}\n`).join('')}`}${parts.join('')}`;
const GOAL={sprint_goal:'Customers can pay with a saved card'};
const find=(items,word)=>items.find(i=>texts(i).includes(word));

test('the example verifies with no diagnostics at review level and draws the goal, the day, three columns, the marks and the caption',async()=>{
 const report=await verify(example);
 assert.equal(report.outcome,'valid',JSON.stringify(report.diagnostics));
 assert.deepEqual(codes(report),[]);
 const t=(await scene(example)).upsert.flatMap(texts);
 for(const s of ['Sprint goal','Day 4 of 10','Work in progress','Impediments','Updates','3 entries','2 entries','State: in progress','Owner: Dana','Open, raised Day 3','Resolved, raised Day 2','3 work items, 2 impediments (1 open), 2 updates'])assert.ok(t.includes(s),s);
});
test('the three columns stand left to right and each lists its entries in the order written',async()=>{
 const text=view(GOAL,item('A','Work one',{kind:'work'}),item('B','Update one',{kind:'update'}),item('C','Block one',{kind:'impediment'}),item('D','Work two',{kind:'work'}),item('E','Update two',{kind:'update'}));
 const items=(await scene(text)).upsert,at=w=>find(items,w);
 assert.ok(at('Work one').bounds.x<at('Block one').bounds.x&&at('Block one').bounds.x<at('Update one').bounds.x);
 assert.equal(at('Work one').bounds.x,at('Work two').bounds.x);assert.ok(at('Work one').bounds.y<at('Work two').bounds.y);
 assert.ok(at('Update one').bounds.y<at('Update two').bounds.y);
 assert.equal(at('Work one').bounds.width,224);
});
test('an impediment card shows an open mark (a filled circle) or a resolved mark (a tick); no status draws no mark',async()=>{
 const text=view(GOAL,item('A','Still open',{kind:'impediment',status:'open',raised:'Day 1'}),item('B','Now fixed',{kind:'impediment',status:'resolved'}),item('C','Not said',{kind:'impediment'}));
 const items=(await scene(text)).upsert,marks=w=>find(items,w).primitives.filter(p=>p.kind==='ellipse'||(p.kind==='path'&&p.paint.stroke==='#15803d'&&p.paint['stroke-width']===2)).map(p=>p.kind);
 assert.deepEqual(marks('Still open'),['ellipse']);assert.deepEqual(marks('Now fixed'),['path']);assert.deepEqual(marks('Not said'),[]);
});
test('a link from an impediment to a work item is a plain line between the two cards',async()=>{
 const text=view(GOAL,item('A','Fix the sandbox',{kind:'work'}),item('B','Sandbox is down',{kind:'impediment',status:'open',raised:'Day 2'}),link('B','A'));
 const r=await verify(text);assert.equal(r.outcome,'valid');assert.deepEqual(codes(r),[]);
 const items=(await scene(text)).upsert,w=find(items,'Fix the sandbox'),i=find(items,'Sandbox is down'),l=items.find(x=>x.primitives?.length&&x.primitives.every(p=>p.kind==='path'&&!p.paint['stroke-dasharray'])&&x.bounds.width>0&&x.bounds.width<60);
 assert.ok(l,'a link line');assert.equal(l.bounds.x,w.bounds.x+w.bounds.width);assert.equal(l.bounds.x+l.bounds.width,i.bounds.x);
});
test('an empty column is drawn and is not a diagnostic: there is no check for no impediments, no updates or no owners',async()=>{
 const text=view(GOAL,item('A','Only work',{kind:'work',state:'started'}));
 const r=await verify(text);assert.equal(r.outcome,'valid');assert.deepEqual(codes(r),[]);
 const t=(await scene(text)).upsert.flatMap(texts);
 assert.ok(t.includes('0 entries')&&t.includes('No entries written')&&t.includes('1 work item, 0 impediments (0 open), 0 updates'));
});
test('no sprint goal is a warning in a draft and an error in a review',async()=>{
 const text=view(null,item('A','Do it',{kind:'work'}));
 const draft=await verify(text,'semantic'),review=await verify(text,'review');
 assert.equal(draft.outcome,'valid');assert.equal(severity(draft,'SBN-DAILY-GOAL'),'warning');
 assert.equal(review.outcome,'invalid');assert.equal(severity(review,'SBN-DAILY-GOAL'),'error');
 assert.ok((await scene(text)).upsert.flatMap(texts).includes('No sprint goal written'));
});
test('a missing kind is a warning in a draft and an error in a review; an unknown kind is always an error; both are drawn in the column Unsorted',async()=>{
 const missing=view(GOAL,item('A','No kind'));
 const draft=await verify(missing,'semantic'),review=await verify(missing,'review');
 assert.equal(draft.outcome,'valid');assert.equal(severity(draft,'SBN-DAILY-KIND'),'warning');assert.equal(review.outcome,'invalid');assert.equal(severity(review,'SBN-DAILY-KIND'),'error');
 const unknown=view(GOAL,item('A','Odd kind',{kind:'standup'}));
 for(const level of ['semantic','review']){const r=await verify(unknown,level);assert.equal(r.outcome,'invalid');assert.equal(severity(r,'SBN-DAILY-KIND'),'error');}
 const items=(await scene(unknown)).upsert;
 assert.ok(items.flatMap(texts).includes('Unsorted'));
 assert.ok(find(items,'Odd kind').bounds.x>find(items,'Updates').bounds.x,'the fourth column stands after the three');
});
test('a status on something that is not an impediment, or a status that is not open or resolved, is the warning SBN-DAILY-STATUS',async()=>{
 for(const parts of [[item('A','Work',{kind:'work',status:'open'})],[item('A','Block',{kind:'impediment',status:'stuck',raised:'Day 1'})]]){
  const r=await verify(view(GOAL,...parts));assert.equal(r.outcome,'valid');assert.deepEqual(codes(r),['SBN-DAILY-STATUS']);assert.equal(severity(r,'SBN-DAILY-STATUS'),'warning');
 }
 const bad=await scene(view(GOAL,item('A','Block',{kind:'impediment',status:'stuck'})));
 assert.ok(!find(bad.upsert,'Block').primitives.some(p=>p.kind==='ellipse'),'no mark for a wrong word');
});
test('a link that does not start at an impediment and end at a work item is the error SBN-DAILY-LINK and is drawn dashed and red',async()=>{
 for(const [a,b] of [['A','B'],['A','C'],['C','B']]){
  const text=view(GOAL,item('A','Work',{kind:'work'}),item('B','Update',{kind:'update'}),item('C','Block',{kind:'impediment',status:'resolved'}),link(a,b));
  const r=await verify(text);assert.equal(r.outcome,'invalid',a+b);assert.ok(codes(r).includes('SBN-DAILY-LINK'));assert.equal(severity(r,'SBN-DAILY-LINK'),'error');
  assert.ok((await scene(text)).upsert.some(x=>x.primitives?.some(p=>p.kind==='path'&&p.paint['stroke-dasharray']==='4 3'&&p.paint.stroke==='#b91c1c'&&x.bounds.height<400&&!['rect','ellipse'].includes(p.kind))));
 }
});
test('an open impediment with no raised text is the warning SBN-DAILY-STALE; resolved ones and written dates are fine',async()=>{
 const r=await verify(view(GOAL,item('A','Block',{kind:'impediment',status:'open'})));
 assert.equal(r.outcome,'valid');assert.deepEqual(codes(r),['SBN-DAILY-STALE']);assert.equal(severity(r,'SBN-DAILY-STALE'),'warning');
 assert.deepEqual(codes(await verify(view(GOAL,item('A','Block',{kind:'impediment',status:'resolved'}),item('B','Block two',{kind:'impediment',status:'open',raised:'Monday'})))),[]);
});
test('owner and note are drawn as written, never assigned; long titles wrap and the card grows; many entries stack',async()=>{
 const text=view(GOAL,item('A','A title that is long enough that it has to wrap onto several lines of the card',{kind:'work',owner:'Dana',note:'Ask the shop floor'}),item('B','Short',{kind:'work'}),item('C','Third',{kind:'work'}));
 const items=(await scene(text)).upsert,l=items.find(i=>texts(i).some(s=>/^A title/.test(s))),s=find(items,'Short'),third=find(items,'Third');
 for(const w of ['Owner: Dana','Ask the shop floor'])assert.ok(texts(l).includes(w),w);
 assert.ok(l.bounds.height>s.bounds.height&&s.bounds.height===44);
 assert.equal(third.bounds.y,s.bounds.y+s.bounds.height+8,'cards stack with a gap of 8');
});
test('no velocity, burndown, score or attendance appears, and nothing is computed from day or raised',async()=>{
 const t=(await scene(example)).upsert.flatMap(texts).join(' ')+' '+daily.computeDaily([{key:'a',title:'A',kind:'impediment',status:'open',raised:'Day 3'}],[],'g','Day 9 of 10').issues.map(i=>i.message).join(' ');
 assert.ok(!(/velocity|burndown|score|attend|health|yesterday|blocker|remaining|late|overdue/i.test(t)),t);
});
test('the calculation: columns, counts, trimming and the checks',()=>{
 const {computeDaily,dailyCount,dailyCaption}=daily;
 assert.equal(dailyCount(1),'1 entry');assert.equal(dailyCount(0),'0 entries');
 assert.equal(dailyCaption(1,1,1,1),'1 work item, 1 impediment (1 open), 1 update');
 const r=computeDaily([{key:'a',title:'A',kind:' work ',state:' going ',owner:' Dana '},{key:'b',title:'B',kind:'impediment',status:' open ',raised:' D1 '},{key:'c',title:'C',kind:'impediment',status:'resolved'},{key:'d',title:'D',kind:'update'},{key:'e',title:'E',kind:'what'},{key:'f',title:'F'}],[{from:'b',to:'a'},{from:'b',to:'a'},{from:'a',to:'b'},{from:'c',to:'d'}],' Goal ',' Day 4 ');
 assert.equal(r.sprintGoal,'Goal');assert.equal(r.day,'Day 4');
 assert.deepEqual(r.entries.map(e=>[e.kind,e.status,e.state,e.owner,e.raised]),[['work','','going','Dana',''],['impediment','open','','','D1'],['impediment','resolved','','',''],['update','','','',''],['','','','',''],['','','','','']]);
 assert.deepEqual(r.columns.map(c=>[c.heading,c.entries.map(e=>e.key)]),[['Work in progress',['a']],['Impediments',['b','c']],['Updates',['d']],['Unsorted',['e','f']]]);
 assert.deepEqual([r.work,r.impediments,r.open,r.updates],[1,2,1,1]);
 assert.deepEqual(r.issues.map(i=>[i.code,i.key,!!i.incomplete,!!i.error]),[['SBN-DAILY-KIND','e',false,true],['SBN-DAILY-KIND','f',true,false],['SBN-DAILY-LINK','a',false,true],['SBN-DAILY-LINK','d',false,true]]);
 assert.deepEqual(computeDaily([],[],'',undefined).issues.map(i=>[i.code,!!i.incomplete]),[['SBN-DAILY-GOAL',true]]);
 assert.equal(computeDaily([],[],'g',undefined).columns.length,3,'the three columns stand even when empty');
});
