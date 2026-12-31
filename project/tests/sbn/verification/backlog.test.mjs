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
const backlog=await import(pathToFileURL(resolve(output,'sbn/packages/profiles/src/backlog.js')));
const example=readFileSync('website/examples/basics/164-backlog.sbnd','utf8');
const source=text=>({entry:'main.sbnd',files:[{id:'main.sbnd',text,revision:'1',encoding:'utf-8',writable:true}]});
const context={checkpoint:async()=>{}};
async function verify(text,level='review'){const r=createRuntime(createCompleteRuntimeOptions());try{return await r.verifier.verifySources(source(text),{scope:{kind:'workarea'},purpose:'design',level});}finally{r.destroy();}}
async function scene(text,id='backlog'){
 const runtime=createRuntime(createCompleteRuntimeOptions());
 try{
  await runtime.open(source(text));
  const snapshot=runtime.snapshot(),definition=createCompletePresentationPack().registrations.projections.find(p=>p.id===getProfile('backlog.list@1').projection);
  const input={snapshot,scope:{kind:'view',target:{file:'main.sbnd',id}},resolvedProperties:{},fontGeneration:'f',styleGeneration:'s'};
  const requests=await definition.measure(input,context);
  return await definition.project(input,{revision:snapshot.revision,versions:snapshot.versions,fingerprint:snapshot.semanticFingerprint,fontGeneration:'f',coverage:snapshot.coverage,measurements:Object.fromEntries(requests.map(r=>[r.id,{width:r.text.length*9}]))},context);
 }finally{runtime.destroy();}
}
const texts=item=>(item.primitives??[]).filter(p=>p.kind==='text').flatMap(p=>p.runs.map(r=>r.text));
const diagnostics=report=>report.diagnostics.filter(d=>d.severity!=='info');
const codes=report=>diagnostics(report).map(d=>d.code);
const severity=(report,code)=>diagnostics(report).find(d=>d.code===code)?.severity;
const item=(id,title,x={})=>`    element ${id} as object : ${title}\n${Object.keys(x).length?`        with\n${Object.entries(x).map(([k,v])=>`            metadata.x_backlog.${k} ${/^[a-z0-9]+$/.test(String(v))?v:JSON.stringify(String(v))}\n`).join('')}`:''}`;
const view=(options,...parts)=>`version sbnd_v1.00\n\nview backlog as backlog.list@1\n    with\n        id "backlog"\n${options===null?'':`        projection\n            options\n${Object.entries(options).map(([k,v])=>`                ${k} ${JSON.stringify(v)}\n`).join('')}`}${parts.join('')}`;
const GOAL={product_goal:'Shoppers can order without help'};
const find=(items,word)=>items.find(i=>texts(i).includes(word));
const cases={plain:view(GOAL,item('A','First thing',{size:3,ready:'yes'}),item('B','Second thing',{size:'M',ready:'no'}),item('C','Third thing'))};

test('the example verifies with no diagnostics at review level and draws its goals, groups, ranks and marks',async()=>{
 const report=await verify(example);
 assert.equal(report.outcome,'valid',JSON.stringify(report.diagnostics));
 assert.deepEqual(codes(report),[]);
 const t=(await scene(example)).upsert.flatMap(texts);
 for(const s of ['Product goal','Sprint goal','Sprint 12','Backlog','2 items','3 items','Pay with a saved card','Owner: Dana','Evidence: Support tickets 410 to 436','13'])assert.ok(t.includes(s),s);
});
test('items are drawn in the order written, with the rank, the size as written and the ready mark',async()=>{
 const r=await verify(cases.plain);assert.equal(r.outcome,'valid');assert.deepEqual(codes(r),[]);
 const items=(await scene(cases.plain)).upsert,at=w=>find(items,w);
 assert.ok(at('First thing').bounds.y<at('Second thing').bounds.y&&at('Second thing').bounds.y<at('Third thing').bounds.y);
 assert.deepEqual([at('First thing'),at('Second thing'),at('Third thing')].map(i=>texts(i)[0]),['1','2','3']);
 assert.ok(texts(at('First thing')).includes('3')&&texts(at('Second thing')).includes('M'),'two scales side by side, as written');
 const marks=w=>at(w).primitives.filter(p=>p.kind==='ellipse'||(p.kind==='path'&&p.paint.stroke==='#15803d')).map(p=>p.kind);
 assert.deepEqual(marks('First thing'),['path'],'a tick');assert.deepEqual(marks('Second thing'),['ellipse'],'an open circle');assert.deepEqual(marks('Third thing'),[],'no mark when absent');
});
test('items selected into a sprint are drawn together under its name, the sprints in the order first written, then Backlog; the rank is the written position',async()=>{
 const text=view({...GOAL,sprint_goal:'Pay by card'},item('A','Plain first'),item('B','Beta one',{sprint:'Sprint 2',ready:'yes'}),item('C','Alpha one',{sprint:'Sprint 1',ready:'yes'}),item('D','Plain second'),item('E','Beta two',{sprint:'Sprint 2',ready:'yes'}));
 const r=await verify(text);assert.equal(r.outcome,'valid');assert.deepEqual(codes(r),[]);
 const items=(await scene(text)).upsert,at=w=>find(items,w),heading=w=>items.find(i=>texts(i).includes(w)&&texts(i).some(s=>/ items?$/.test(s)));
 const order=['Sprint 2','Sprint 1','Backlog'].map(w=>heading(w).bounds.y);assert.ok(order[0]<order[1]&&order[1]<order[2]);
 assert.deepEqual(texts(heading('Sprint 2')),['Sprint 2','2 items']);assert.deepEqual(texts(heading('Sprint 1')),['Sprint 1','1 item']);assert.deepEqual(texts(heading('Backlog')),['Backlog','2 items']);
 assert.ok(at('Beta one').bounds.y<at('Beta two').bounds.y&&at('Beta two').bounds.y<at('Alpha one').bounds.y&&at('Alpha one').bounds.y<at('Plain first').bounds.y&&at('Plain first').bounds.y<at('Plain second').bounds.y);
 assert.deepEqual(['Beta one','Beta two','Alpha one','Plain first','Plain second'].map(w=>texts(at(w))[0]),['2','5','3','1','4'],'ranks are written positions');
 assert.ok(texts(items.find(i=>texts(i).includes('Sprint goal'))).includes('Pay by card'));
});
test('an item selected into a sprint that is not ready is the warning SBN-BACKLOG-READY (no ready at all counts)',async()=>{
 for(const x of [{sprint:'S1',ready:'no'},{sprint:'S1'}]){
  const r=await verify(view(GOAL,item('A','Do it',x)));
  assert.equal(r.outcome,'valid');assert.deepEqual(codes(r),['SBN-BACKLOG-READY']);assert.equal(severity(r,'SBN-BACKLOG-READY'),'warning');
 }
 assert.deepEqual(codes(await verify(view(GOAL,item('A','Do it',{ready:'no'})))),[],'not ready and not selected is fine');
});
test('a ready that is neither yes nor no is the warning SBN-BACKLOG-VALUE and draws no mark',async()=>{
 const text=view(GOAL,item('A','Do it',{ready:'maybe'}));
 const r=await verify(text);assert.equal(r.outcome,'valid');assert.deepEqual(codes(r),['SBN-BACKLOG-VALUE']);assert.equal(severity(r,'SBN-BACKLOG-VALUE'),'warning');
 assert.ok(!find((await scene(text)).upsert,'Do it').primitives.some(p=>p.kind==='ellipse'||(p.kind==='path'&&p.paint.stroke==='#15803d')));
});
test('two items with the same title are the warning SBN-BACKLOG-DUPLICATE; both are drawn',async()=>{
 const text=view(GOAL,item('A','Same title'),item('B','Same title'),item('C','Other'));
 const r=await verify(text);assert.equal(r.outcome,'valid');assert.deepEqual(codes(r),['SBN-BACKLOG-DUPLICATE']);assert.equal(severity(r,'SBN-BACKLOG-DUPLICATE'),'warning');
 assert.equal((await scene(text)).upsert.filter(i=>texts(i).includes('Same title')).length,2);
});
test('no product goal is a warning in a draft and an error in a review; no items is a warning',async()=>{
 const text=view(null,item('A','Do it'));
 const draft=await verify(text,'semantic'),review=await verify(text,'review');
 assert.equal(draft.outcome,'valid');assert.equal(severity(draft,'SBN-BACKLOG-GOAL'),'warning');
 assert.equal(review.outcome,'invalid');assert.equal(severity(review,'SBN-BACKLOG-GOAL'),'error');
 assert.ok((await scene(text)).upsert.flatMap(texts).includes('No product goal written'));
 const empty=await verify(view(GOAL));assert.equal(empty.outcome,'valid');assert.deepEqual(codes(empty),['SBN-BACKLOG-EMPTY']);assert.equal(severity(empty,'SBN-BACKLOG-EMPTY'),'warning');
});
test('owner, note and evidence are drawn as written; long titles wrap and the row grows',async()=>{
 const text=view(GOAL,item('A','A title that is long enough that it has to wrap onto several lines of the row',{owner:'Dana',note:'Ask the shop floor',evidence:'Survey 12'}),item('B','Short'));
 const items=(await scene(text)).upsert,l=items.find(i=>texts(i).some(s=>/^A title/.test(s))),s=find(items,'Short');
 for(const w of ['Owner: Dana','Ask the shop floor','Evidence: Survey 12'])assert.ok(texts(l).includes(w),w);
 assert.equal(l.bounds.width,720);assert.equal(s.bounds.width,720);assert.ok(l.bounds.height>s.bounds.height&&s.bounds.height===40);
});
test('nothing is added up, forecast or assigned: no total, points, capacity or velocity appears',async()=>{
 const items=(await scene(example)).upsert,t=items.flatMap(texts).join(' ')+' '+backlog.computeBacklog([{key:'a',title:'A',size:5,ready:'maybe',sprint:'S'}],'',undefined).issues.map(i=>i.message).join(' ');
 assert.ok(!(/total|sum|points|capacity|velocity|forecast|fits|assigned/i.test(t)),t);
});
test('the calculation: ranks, groups, counts, trimming and the checks',()=>{
 const {computeBacklog,backlogCount,BACKLOG_HEADING}=backlog;
 assert.equal(backlogCount(1),'1 item');assert.equal(backlogCount(0),'0 items');assert.equal(BACKLOG_HEADING,'Backlog');
 const r=computeBacklog([{key:'a',title:'A',sprint:' S1 ',ready:' yes '},{key:'b',title:'B',size:' 5 '},{key:'c',title:'C',sprint:'S2',ready:'no',owner:' Dana '},{key:'d',title:' A '},{key:'e',title:'E',sprint:'S1',ready:'sure'}],' Goal ',' ');
 assert.equal(r.productGoal,'Goal');assert.equal(r.sprintGoal,'');
 assert.deepEqual(r.items.map(i=>[i.rank,i.size,i.ready,i.sprint,i.owner]),[[1,'','yes','S1',''],[2,'5','','',''],[3,'','no','S2','Dana'],[4,'','','',''],[5,'','','S1','']]);
 assert.deepEqual(r.groups.map(g=>[g.sprint,g.heading,g.items.map(i=>i.rank)]),[['S1','S1',[1,5]],['S2','S2',[3]],['','Backlog',[2,4]]]);
 assert.deepEqual(r.issues.map(i=>i.code).sort(),['SBN-BACKLOG-DUPLICATE','SBN-BACKLOG-READY','SBN-BACKLOG-READY','SBN-BACKLOG-VALUE']);
 assert.deepEqual(computeBacklog([],'',undefined).issues.map(i=>[i.code,!!i.incomplete]),[['SBN-BACKLOG-GOAL',true],['SBN-BACKLOG-EMPTY',false]]);
 assert.deepEqual(computeBacklog([{key:'a',title:'A',sprint:'S'}],'g',undefined).groups.map(g=>g.heading),['S'],'no Backlog heading when every item is selected');
});
