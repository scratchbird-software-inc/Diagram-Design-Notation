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
const review=await import(pathToFileURL(resolve(output,'sbn/packages/profiles/src/review.js')));
const example=readFileSync('website/examples/basics/166-review.sbnd','utf8');
const source=text=>({entry:'main.sbnd',files:[{id:'main.sbnd',text,revision:'1',encoding:'utf-8',writable:true}]});
const context={checkpoint:async()=>{}};
async function verify(text,level='review'){const r=createRuntime(createCompleteRuntimeOptions());try{return await r.verifier.verifySources(source(text),{scope:{kind:'workarea'},purpose:'design',level});}finally{r.destroy();}}
async function scene(text,id='review'){
 const runtime=createRuntime(createCompleteRuntimeOptions());
 try{
  await runtime.open(source(text));
  const snapshot=runtime.snapshot(),definition=createCompletePresentationPack().registrations.projections.find(p=>p.id===getProfile('review.sheet@1').projection);
  const input={snapshot,scope:{kind:'view',target:{file:'main.sbnd',id}},resolvedProperties:{},fontGeneration:'f',styleGeneration:'s'};
  const requests=await definition.measure(input,context);
  return await definition.project(input,{revision:snapshot.revision,versions:snapshot.versions,fingerprint:snapshot.semanticFingerprint,fontGeneration:'f',coverage:snapshot.coverage,measurements:Object.fromEntries(requests.map(r=>[r.id,{width:r.text.length*9}]))},context);
 }finally{runtime.destroy();}
}
const texts=item=>(item.primitives??[]).filter(p=>p.kind==='text').flatMap(p=>p.runs.map(r=>r.text));
const diagnostics=report=>report.diagnostics.filter(d=>d.severity!=='info');
const codes=report=>diagnostics(report).map(d=>d.code);
const severity=(report,code)=>diagnostics(report).find(d=>d.code===code)?.severity;
const item=(id,title,x={})=>`    element ${id} as object : ${title}\n${Object.keys(x).length?`        with\n${Object.entries(x).map(([k,v])=>`            metadata.x_review.${k} ${/^[a-z0-9]+$/.test(String(v))?v:JSON.stringify(String(v))}\n`).join('')}`:''}`;
const link=(a,b)=>`    connect ${a} to ${b} as assoc\n`;
const view=(options,...parts)=>`version sbnd_v1.00\n\nview review as review.sheet@1\n    with\n        id "review"\n${options===null?'':`        projection\n            options\n${Object.entries(options).map(([k,v])=>`                ${k} ${JSON.stringify(v)}\n`).join('')}`}${parts.join('')}`;
const GOAL={sprint_goal:'Customers can pay with a saved card'};
const find=(items,word)=>items.find(i=>texts(i).includes(word));

test('the example verifies with no diagnostics at review level and draws the goal, the sprint label, four columns, the statuses and the caption',async()=>{
 const report=await verify(example);
 assert.equal(report.outcome,'valid',JSON.stringify(report.diagnostics));
 assert.deepEqual(codes(report),[]);
 const t=(await scene(example)).upsert.flatMap(texts);
 for(const s of ['Sprint goal','Sprint 7','Evidence','Outcomes','Feedback','Proposed backlog changes','2 entries','Source: Live demo','Source: Shop owner','Status: accepted','Status: proposed','2 evidence, 2 outcomes, 2 feedback, 2 proposed changes'])assert.ok(t.includes(s),s);
});
test('the four columns stand left to right and each lists its entries in the order written',async()=>{
 const text=view(GOAL,item('A','Evidence one',{kind:'evidence'}),item('B','Change one',{kind:'change'}),item('C','Feedback one',{kind:'feedback'}),item('D','Outcome one',{kind:'outcome'}),item('E','Evidence two',{kind:'evidence'}),item('F','Change two',{kind:'change'}));
 const items=(await scene(text)).upsert,at=w=>find(items,w);
 assert.ok(at('Evidence one').bounds.x<at('Outcome one').bounds.x&&at('Outcome one').bounds.x<at('Feedback one').bounds.x&&at('Feedback one').bounds.x<at('Change one').bounds.x);
 assert.equal(at('Evidence one').bounds.x,at('Evidence two').bounds.x);assert.ok(at('Evidence one').bounds.y<at('Evidence two').bounds.y);
 assert.ok(at('Change one').bounds.y<at('Change two').bounds.y);
 assert.equal(at('Evidence one').bounds.width,208);
});
test('a change card shows its status as written; only a change reads a status',async()=>{
 const items=(await scene(view(GOAL,item('A','Do it',{kind:'change',status:'declined'}),item('B','Maybe',{kind:'change'}),item('C','Odd',{kind:'change',status:'later'})))).upsert;
 assert.ok(texts(find(items,'Do it')).includes('Status: declined'));
 assert.ok(!texts(find(items,'Maybe')).some(s=>s.startsWith('Status')));
 assert.ok(!texts(find(items,'Odd')).some(s=>s.startsWith('Status')),'a wrong word is not drawn');
});
test('a link from evidence to an outcome, and from feedback to a change, is a plain line between the two cards',async()=>{
 const text=view(GOAL,item('A','Demo',{kind:'evidence'}),item('B','Pays',{kind:'outcome'}),item('C','Said so',{kind:'feedback'}),item('D','Fix it',{kind:'change'}),link('A','B'),link('C','D'));
 const r=await verify(text);assert.equal(r.outcome,'valid');assert.deepEqual(codes(r),[]);
 const items=(await scene(text)).upsert,lines=items.filter(x=>x.primitives?.length&&x.primitives.every(p=>p.kind==='path'&&!p.paint['stroke-dasharray'])&&x.bounds.width>0&&x.bounds.width<60);
 assert.equal(lines.length,2);
 const a=find(items,'Demo'),b=find(items,'Pays'),l=lines.find(x=>x.bounds.x===a.bounds.x+a.bounds.width);
 assert.ok(l,'a link line');assert.equal(l.bounds.x+l.bounds.width,b.bounds.x);
});
test('an empty column is drawn and is not a diagnostic: there is no check for missing feedback or for a review that did not happen',async()=>{
 const text=view(GOAL,item('A','Demo',{kind:'evidence'}),item('B','Pays',{kind:'outcome'}),link('A','B'));
 const r=await verify(text);assert.equal(r.outcome,'valid');assert.deepEqual(codes(r),[]);
 const t=(await scene(text)).upsert.flatMap(texts);
 assert.ok(t.includes('0 entries')&&t.includes('No entries written')&&t.includes('1 evidence, 1 outcome, 0 feedback, 0 proposed changes'));
});
test('no sprint goal is a warning in a draft and an error in a review',async()=>{
 const text=view(null,item('A','Demo',{kind:'evidence'}));
 const draft=await verify(text,'semantic'),rev=await verify(text,'review');
 assert.equal(draft.outcome,'valid');assert.equal(severity(draft,'SBN-REVIEW-GOAL'),'warning');
 assert.equal(rev.outcome,'invalid');assert.equal(severity(rev,'SBN-REVIEW-GOAL'),'error');
 assert.ok((await scene(text)).upsert.flatMap(texts).includes('No sprint goal written'));
});
test('a missing kind is a warning in a draft and an error in a review; an unknown kind is always an error; both are drawn in the column Unsorted',async()=>{
 const missing=view(GOAL,item('A','No kind'));
 const draft=await verify(missing,'semantic'),rev=await verify(missing,'review');
 assert.equal(draft.outcome,'valid');assert.equal(severity(draft,'SBN-REVIEW-KIND'),'warning');assert.equal(rev.outcome,'invalid');assert.equal(severity(rev,'SBN-REVIEW-KIND'),'error');
 const unknown=view(GOAL,item('A','Odd kind',{kind:'demo'}));
 for(const level of ['semantic','review']){const r=await verify(unknown,level);assert.equal(r.outcome,'invalid');assert.equal(severity(r,'SBN-REVIEW-KIND'),'error');}
 const items=(await scene(unknown)).upsert;
 assert.ok(items.flatMap(texts).includes('Unsorted'));
 assert.ok(find(items,'Odd kind').bounds.x>find(items,'Proposed backlog changes').bounds.x,'the fifth column stands after the four');
});
test('a status on something that is not a change, or a status that is not proposed, accepted or declined, is the warning SBN-REVIEW-STATUS',async()=>{
 for(const parts of [[item('A','Demo',{kind:'evidence',status:'accepted'})],[item('A','Fix',{kind:'change',status:'maybe'})]]){
  const r=await verify(view(GOAL,...parts));assert.equal(r.outcome,'valid');assert.deepEqual(codes(r),['SBN-REVIEW-STATUS']);assert.equal(severity(r,'SBN-REVIEW-STATUS'),'warning');
 }
});
test('a link between any other pair of kinds is the error SBN-REVIEW-LINK and is drawn dashed and red',async()=>{
 for(const [a,b] of [['B','A'],['A','C'],['B','D'],['D','C'],['A','D'],['B','C']]){
  const text=view(GOAL,item('A','Demo',{kind:'evidence'}),item('B','Pays',{kind:'outcome'}),item('C','Said so',{kind:'feedback'}),item('D','Fix it',{kind:'change'}),link('A','B'),link(a,b));
  const r=await verify(text);assert.equal(r.outcome,'invalid',a+b);assert.ok(codes(r).includes('SBN-REVIEW-LINK'));assert.equal(severity(r,'SBN-REVIEW-LINK'),'error');
  assert.ok((await scene(text)).upsert.some(x=>x.primitives?.some(p=>p.kind==='path'&&p.paint['stroke-dasharray']==='4 3'&&p.paint.stroke==='#b91c1c'&&x.bounds.height<600)));
 }
});
test('an outcome with no evidence linked to it is the warning SBN-REVIEW-EVIDENCE; evidence linked to it clears it; feedback does not',async()=>{
 const bare=await verify(view(GOAL,item('A','Pays',{kind:'outcome'})));
 assert.equal(bare.outcome,'valid');assert.deepEqual(codes(bare),['SBN-REVIEW-EVIDENCE']);assert.equal(severity(bare,'SBN-REVIEW-EVIDENCE'),'warning');
 assert.match(bare.diagnostics.find(d=>d.code==='SBN-REVIEW-EVIDENCE').message,/without linked evidence/);
 assert.deepEqual(codes(await verify(view(GOAL,item('A','Pays',{kind:'outcome'}),item('B','Demo',{kind:'evidence'}),link('B','A')))),[]);
 assert.deepEqual(codes(await verify(view(GOAL,item('A','Pays',{kind:'outcome'}),item('B','Said',{kind:'feedback'}),link('B','A')))).sort(),['SBN-REVIEW-EVIDENCE','SBN-REVIEW-LINK']);
});
test('source and note are drawn as written; long titles wrap and the card grows; many entries stack',async()=>{
 const text=view(GOAL,item('A','A title that is long enough that it has to wrap onto several lines of the card',{kind:'feedback',source:'Shop owner',note:'Said it twice'}),item('B','Short',{kind:'feedback'}),item('C','Third',{kind:'feedback'}));
 const items=(await scene(text)).upsert,l=items.find(i=>texts(i).some(s=>/^A title/.test(s))),s=find(items,'Short'),third=find(items,'Third');
 for(const w of ['Source: Shop owner','Said it twice'])assert.ok(texts(l).includes(w),w);
 assert.ok(l.bounds.height>s.bounds.height&&s.bounds.height===44);
 assert.equal(third.bounds.y,s.bounds.y+s.bounds.height+8,'cards stack with a gap of 8');
});
test('a source is read on evidence and feedback only',async()=>{
 const items=(await scene(view(GOAL,item('A','Demo',{kind:'evidence',source:'Team'}),item('B','Pays',{kind:'outcome',source:'Team'}),item('C','Fix',{kind:'change',source:'Team'})))).upsert;
 assert.ok(texts(find(items,'Demo')).includes('Source: Team'));
 assert.ok(!texts(find(items,'Pays')).includes('Source: Team')&&!texts(find(items,'Fix')).includes('Source: Team'));
});
test('nothing says the review took place, the increment is accepted or the goal was met, and no score or attendance appears',async()=>{
 const t=(await scene(example)).upsert.flatMap(texts).join(' ')+' '+review.computeReview([{key:'a',title:'A',kind:'outcome',status:'accepted'}],[],'g','Sprint 9').issues.map(i=>i.message).join(' ');
 assert.ok(!(/velocity|burndown|score|attend|health|completed|goal met|goal was met|increment accepted|approved/i.test(t)),t);
});
test('the calculation: columns, counts, trimming and the checks',()=>{
 const {computeReview,reviewCount,reviewCaption}=review;
 assert.equal(reviewCount(1),'1 entry');assert.equal(reviewCount(0),'0 entries');
 assert.equal(reviewCaption(1,1,1,1),'1 evidence, 1 outcome, 1 feedback, 1 proposed change');
 const r=computeReview([{key:'a',title:'A',kind:' evidence ',source:' Team ',note:' n '},{key:'b',title:'B',kind:'outcome',source:'x'},{key:'c',title:'C',kind:'feedback',source:'Owner'},{key:'d',title:'D',kind:'change',status:' accepted '},{key:'e',title:'E',kind:'what'},{key:'f',title:'F'},{key:'g',title:'G',kind:'outcome'}],[{from:'a',to:'b'},{from:'a',to:'b'},{from:'c',to:'d'},{from:'d',to:'c'},{from:'a',to:'d'}],' Goal ',' Sprint 4 ');
 assert.equal(r.sprintGoal,'Goal');assert.equal(r.sprint,'Sprint 4');
 assert.deepEqual(r.entries.map(e=>[e.kind,e.source,e.status,e.note]),[['evidence','Team','','n'],['outcome','','',''],['feedback','Owner','',''],['change','','accepted',''],['','','',''],['','','',''],['outcome','','','']]);
 assert.deepEqual(r.columns.map(c=>[c.heading,c.entries.map(e=>e.key)]),[['Evidence',['a']],['Outcomes',['b','g']],['Feedback',['c']],['Proposed backlog changes',['d']],['Unsorted',['e','f']]]);
 assert.deepEqual([r.evidence,r.outcomes,r.feedback,r.changes],[1,2,1,1]);
 assert.deepEqual(r.issues.map(i=>[i.code,i.key,!!i.incomplete,!!i.error]),[['SBN-REVIEW-KIND','e',false,true],['SBN-REVIEW-KIND','f',true,false],['SBN-REVIEW-LINK','d',false,true],['SBN-REVIEW-LINK','a',false,true],['SBN-REVIEW-EVIDENCE','g',false,false]]);
 assert.deepEqual(computeReview([],[],'',undefined).issues.map(i=>[i.code,!!i.incomplete]),[['SBN-REVIEW-GOAL',true]]);
 assert.equal(computeReview([],[],'g',undefined).columns.length,4,'the four columns stand even when empty');
});
