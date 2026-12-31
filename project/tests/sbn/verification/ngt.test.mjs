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
const ngt=await import(pathToFileURL(resolve(output,'sbn/packages/profiles/src/ngt.js')));
const example=readFileSync('website/examples/basics/179-ngt-record.sbnd','utf8');
const source=text=>({entry:'main.sbnd',files:[{id:'main.sbnd',text,revision:'1',encoding:'utf-8',writable:true}]});
const context={checkpoint:async()=>{}};
async function verify(text,level='review'){const r=createRuntime(createCompleteRuntimeOptions());try{return await r.verifier.verifySources(source(text),{scope:{kind:'workarea'},purpose:'design',level});}finally{r.destroy();}}
async function scene(text,id='session'){
 const runtime=createRuntime(createCompleteRuntimeOptions());
 try{
  await runtime.open(source(text));
  const snapshot=runtime.snapshot(),definition=createCompletePresentationPack().registrations.projections.find(p=>p.id===getProfile('ngt.record@1').projection);
  const input={snapshot,scope:{kind:'view',target:{file:'main.sbnd',id}},resolvedProperties:{},fontGeneration:'f',styleGeneration:'s'};
  const requests=await definition.measure(input,context);
  return await definition.project(input,{revision:snapshot.revision,versions:snapshot.versions,fingerprint:snapshot.semanticFingerprint,fontGeneration:'f',coverage:snapshot.coverage,measurements:Object.fromEntries(requests.map(r=>[r.id,{width:r.text.length*9}]))},context);
 }finally{runtime.destroy();}
}
const texts=item=>(item.primitives??[]).filter(p=>p.kind==='text').flatMap(p=>p.runs.map(r=>r.text));
const diagnostics=report=>report.diagnostics.filter(d=>d.severity!=='info');
const codes=report=>diagnostics(report).map(d=>d.code);
const severity=(report,code)=>diagnostics(report).find(d=>d.code===code)?.severity;
const val=v=>typeof v==='string'&&!/^[a-z]+$/.test(v)?JSON.stringify(v):v;
const ind=n=>'    '.repeat(n);
const meta=(x,d)=>Object.keys(x).length?`${ind(d+1)}with\n${Object.entries(x).map(([k,v])=>`${ind(d+2)}metadata.x_ngt.${k} ${val(v)}\n`).join('')}`:'';
const push=k=>k.split('\n').map(l=>l?'    '+l:l).join('\n');
const idea=(id,title,x={},d=1,...kids)=>`${ind(d)}element ${id} as object : ${title}\n${meta(x,d)}${kids.map(push).join('')}`;
const list=(id,title,x={kind:'private'},d=1,...kids)=>`${ind(d)}element ${id} as container : ${title}\n${meta(x,d)}${kids.map(push).join('')}`;
const OPT={question:'What would help?',ranking_scale:'5 points, 5 is best'};
const view=(options,...parts)=>`version sbnd_v1.00\n\nview session as ngt.record@1\n    with\n        id "session"\n${Object.keys(options).length?`        projection\n            options\n${Object.entries(options).map(([k,v])=>`                ${k} ${JSON.stringify(v)}\n`).join('')}`:''}${parts.join('')}`;
const P=(id,title,...kids)=>list(id,title,{kind:'private'},1,...kids);
const find=(items,word)=>items.find(i=>texts(i).includes(word));
const base=(...ideas)=>view(OPT,P('PA','Ana',idea('A1','Text them'),idea('A2','Card on the desk')),P('PB','Ben',idea('B1','Text them'),idea('B2','Card on the desk')),...ideas);

test('the example verifies with no diagnostics at review level and draws the band, the four phases, the sums and the caption',async()=>{
 const report=await verify(example);
 assert.equal(report.outcome,'valid',JSON.stringify(report.diagnostics));
 assert.deepEqual(codes(report),[]);
 const t=(await scene(example)).upsert.flatMap(texts);
 for(const s of ['Question','What would help patients remember their appointments?','Scale: 5 points, 5 is best','Participants: Ana, Ben, Sam','1. Private idea capture','2. Round-robin recording','3. Clarification','4. Individual ranking','#1','#4','By: Ana','Total','12','9','4','6.5','3 participants, 4 ideas, 4 ranked'])assert.ok(t.includes(s),s);
 assert.ok(t.join(' ').includes('Only to patients'));
});
test('a clean record has no diagnostic and the caption counts',async()=>{
 const text=base(idea('I1','Text them',{ranks:'Ana:4, Ben:3'}),idea('I2','Card on the desk',{ranks:'Ana:2, Ben:5'}));
 const r=await verify(text);assert.equal(r.outcome,'valid');assert.deepEqual(codes(r),[]);
 assert.ok((await scene(text)).upsert.flatMap(texts).includes('2 participants, 2 ideas, 2 ranked'));
});
test('each idea row is as tall as the tallest of its card, its clarification note and its table row, and they share one top',async()=>{
 const long='Means every patient with a mobile number on file, not those who asked us for letters only, and it does not include the visits booked less than two days ahead';
 const text=base(idea('I1','Text them',{clarification:long,ranks:'Ana:4, Ben:3'}),idea('I2','Card on the desk',{ranks:'Ana:2, Ben:5'}));
 const items=(await scene(text)).upsert,card=find(items,'#1'),note=items.find(i=>texts(i).includes(long)||texts(i).some(s=>long.startsWith(s)&&s.length>10)),row=items.find(i=>texts(i).includes('7')),second=find(items,'#2'),row2=items.find(i=>texts(i).includes('7')&&i!==row);
 assert.ok(card&&note&&row);void row2;
 assert.equal(card.bounds.y,note.bounds.y);assert.equal(card.bounds.y,row.bounds.y);assert.equal(card.bounds.height,note.bounds.height);assert.equal(card.bounds.height,row.bounds.height);
 assert.ok(card.bounds.height>40,'grown by the clarification');assert.equal(second.bounds.y,card.bounds.y+card.bounds.height+8);
});
test('a rank not written is a dash, an idea nobody ranked has a dash as its total, the sum is plain and the numbers are trimmed',async()=>{
 const text=base(idea('I1','Text them',{ranks:'Ana:2.50, Ben:0.1'}),idea('I2','Card on the desk',{ranks:'Ben:3.14159'}),idea('I3','Text them'));
 const t=(await scene(text)).upsert.flatMap(texts);
 for(const s of ['2.5','0.1','2.6','3.1416','-'])assert.ok(t.includes(s),s);
 const r=await verify(text,'semantic');assert.deepEqual(codes(r),['SBN-NGT-PARTICIPANT','SBN-NGT-PARTICIPANT']);
});
test('the question, the scale and the participants are drawn as written and the question is wrapped; a scale is drawn as text and never interpreted',async()=>{
 const text=view({question:'One two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty twenty-one twenty-two',ranking_scale:'rank 1 is best',participants:'Ana (front desk), Ben'},idea('I1','Text them',{ranks:'Ana:1, Ben:2'}));
 const t=(await scene(text)).upsert.flatMap(texts);
 assert.ok(t.includes('Scale: rank 1 is best')&&t.includes('Participants: Ana (front desk), Ben'));
 assert.ok(t.filter(s=>/^One two/.test(s)||/twenty-two$/.test(s)).length>=1);assert.ok(t.join(' ').includes('twenty-two'));
 assert.ok(!t.some(s=>/winner|best idea|consensus|agreed/i.test(s)));
});
test('SBN-NGT-QUESTION and SBN-NGT-SCALE are warnings while drafting and errors in a review',async()=>{
 const text=base(idea('I1','Text them',{ranks:'Ana:4, Ben:3'}));
 const noQuestion=text.replace(/ {16}question .*\n/,''),noScale=text.replace(/ {16}ranking_scale .*\n/,'');
 for(const [t,code] of [[noQuestion,'SBN-NGT-QUESTION'],[noScale,'SBN-NGT-SCALE']]){
  const d=await verify(t,'semantic'),r=await verify(t,'review');
  assert.equal(d.outcome,'valid');assert.deepEqual(codes(d),[code]);assert.equal(severity(d,code),'warning');
  assert.equal(r.outcome,'invalid');assert.equal(severity(r,code),'error');
 }
 const none=await verify(view({},idea('I1','Text them')),'semantic');assert.deepEqual(codes(none),['SBN-NGT-QUESTION']);
});
test('SBN-NGT-KIND: a container kind other than private and an object kind other than idea are errors; both are drawn',async()=>{
 const text=view(OPT,list('P','Ana',{kind:'group'},1,idea('A','Text them',{kind:'note'})),idea('I','Text them',{kind:'thing',ranks:'Ana:3'}));
 const r=await verify(text,'semantic');assert.equal(r.outcome,'invalid');assert.deepEqual(codes(r),['SBN-NGT-KIND','SBN-NGT-KIND','SBN-NGT-KIND']);
 const t=(await scene(text)).upsert.flatMap(texts);for(const s of ['Ana','Text them'])assert.ok(t.includes(s),s);
});
test('SBN-NGT-RANKS: a part that does not read, or whose number is not finite, is an error and is left out; the same participant twice is a warning and both numbers are added',async()=>{
 for(const ranks of ['Ana:4, Ben 3','Ana:4, :2','Ana:4, Ben:high','Ana:4, Ben:1e999','Ana:4, Ben:','Ana:4,, Ben:3']){
  const text=base(idea('I1','Text them',{ranks}),idea('I2','Card on the desk',{ranks:'Ana:2, Ben:5'}));
  const r=await verify(text,'semantic');assert.equal(r.outcome,'invalid',ranks);assert.ok(codes(r).includes('SBN-NGT-RANKS'),ranks);assert.equal(severity(r,'SBN-NGT-RANKS'),'error');
 }
 const twice=base(idea('I1','Text them',{ranks:'Ana:3, Ben:2, ana:4'}),idea('I2','Card on the desk',{ranks:'Ana:2, Ben:5'}));
 const w=await verify(twice,'semantic');assert.equal(w.outcome,'valid');assert.deepEqual(codes(w),['SBN-NGT-RANKS']);assert.equal(severity(w,'SBN-NGT-RANKS'),'warning');
 const t=(await scene(twice)).upsert.flatMap(texts);assert.ok(t.includes('3 + 4')&&t.includes('9'));
 const left=base(idea('I1','Text them',{ranks:'Ana:4, Ben 3'}));assert.ok((await scene(left)).upsert.flatMap(texts).includes('4'));
});
test('SBN-NGT-PARTICIPANT: a participant who ranks only some of the combined ideas is a warning with the numbers in the message',async()=>{
 const text=base(idea('I1','Text them',{ranks:'Ana:4, Ben:3'}),idea('I2','Card on the desk',{ranks:'Ana:2'}));
 const r=await verify(text,'semantic');assert.equal(r.outcome,'valid');assert.deepEqual(codes(r),['SBN-NGT-PARTICIPANT']);
 assert.ok(diagnostics(r)[0].message.includes('Ana')===false&&diagnostics(r)[0].message.includes('Ben ranked only 1 of 2 ideas'));
});
test('SBN-NGT-PRIVATE: a combined idea in no private list is a warning when private lists exist, matched ignoring case; with no private list there is no warning',async()=>{
 const r=await verify(base(idea('I1',' TEXT THEM ',{ranks:'Ana:4, Ben:3'}),idea('I2','Fridge magnet',{ranks:'Ana:2, Ben:1'})),'semantic');
 assert.deepEqual(codes(r),['SBN-NGT-PRIVATE']);assert.equal(severity(r,'SBN-NGT-PRIVATE'),'warning');
 const none=await verify(view(OPT,idea('I1','Text them',{ranks:'Ana:4'})),'semantic');assert.deepEqual(codes(none),[]);
});
test('SBN-NGT-NEST: a list in a list and an idea in an idea are errors; the inner one is still drawn',async()=>{
 const ll=view(OPT,list('R','Outer',{kind:'private'},1,list('S','Inner',{kind:'private'},1,idea('A','Text them'))),idea('I','Text them',{ranks:'Ana:1'}));
 const a=await verify(ll,'semantic');assert.equal(a.outcome,'invalid');assert.deepEqual(codes(a),['SBN-NGT-NEST']);
 const t=(await scene(ll)).upsert.flatMap(texts);for(const s of ['Outer','Inner'])assert.ok(t.includes(s),s);
 const nn='version sbnd_v1.00\n\nelement "A" as "object"\n    with\n        id "A"\n        title "Outer idea"\n        members\n            item\n                id "B"\n\nelement "B" as "object"\n    with\n        id "B"\n        title "Inner idea"\n\nview "session" as "ngt.record@1"\n    with\n        id "session"\n        projection\n            options\n                question "Q"\n        selection\n            include\n                item\n                    id "A"\n                item\n                    id "B"\n';
 const b=await verify(nn,'semantic');assert.equal(b.outcome,'invalid');assert.deepEqual(codes(b),['SBN-NGT-NEST']);
 const items=(await scene(nn)).upsert,o=find(items,'#1'),i=find(items,'#2');assert.ok(o&&i);assert.ok(i.bounds.y>o.bounds.y&&i.bounds.x===o.bounds.x,'the inner idea follows its holder');
});
test('SBN-NGT-EMPTY: no combined idea is a warning; the band, the lists and the caption are still drawn',async()=>{
 const text=view(OPT,P('PA','Ana',idea('A1','Text them')));
 const r=await verify(text,'semantic');assert.equal(r.outcome,'valid');assert.deepEqual(codes(r),['SBN-NGT-EMPTY']);
 const t=(await scene(text)).upsert.flatMap(texts);for(const s of ['Ana','1 idea','1 participant, 0 ideas, 0 ranked'])assert.ok(t.includes(s),s);
});
test('a private idea draws by, clarification and ranks as written and adds them to nothing',async()=>{
 const text=view(OPT,P('PA','Ana',idea('A1','Text them',{by:'Ana',clarification:'Day before',ranks:'Ana:3'})),idea('I1','Text them',{ranks:'Ben:3'}));
 const items=(await scene(text)).upsert,card=items.find(i=>texts(i).includes('Text them')&&texts(i).includes('By: Ana')),t=items.flatMap(texts);
 assert.ok(card&&texts(card).join(' ').includes('Clarified: Day')&&texts(card).join(' ').includes('Ranks: Ana:3'));assert.ok(t.includes('3 participants, 1 idea, 1 ranked')===false);assert.ok(t.includes('2 participants, 1 idea, 1 ranked'));
});
test('nothing is ordered, averaged, called a winner or consensus: ideas stay in the order written whatever the totals',async()=>{
 const text=base(idea('I1','Low idea',{ranks:'Ana:1, Ben:1'}),idea('I2','High idea',{ranks:'Ana:5, Ben:5'}));
 const items=(await scene(text)).upsert,a=find(items,'#1'),b=find(items,'#2');assert.ok(texts(a).includes('Low idea')&&texts(b).includes('High idea')&&a.bounds.y<b.bounds.y);
 const found=ngt.computeNgt([{key:'p',title:'P',kind:'x',members:['a']}],[{key:'a',title:'A',ranks:'X 1',members:['b']},{key:'b',title:'B',kind:'y'}],'',' ').issues;
 const messages=found.map(i=>i.message).join(' ')+items.flatMap(texts).join(' ');
 assert.ok(!(/winner|best idea|consensus|agreed|average|mean\b/i.test(messages)),messages);
});
test('the calculation: numbers, parsing, sums, participants and counts',()=>{
 const {computeNgt,ngtParseRanks,ngtNumber,ngtCaption,ngtCount,ngtPeople}=ngt;
 assert.deepEqual(['2.50',3.14159,100,0.1+0.2,-0,-1.5,12,0.00004,1e-7].map(v=>ngtNumber(Number(v))),['2.5','3.1416','100','0.3','0','-1.5','12','0','0']);
 assert.equal(ngtCaption(3,5,4),'3 participants, 5 ideas, 4 ranked');assert.equal(ngtCaption(1,1,0),'1 participant, 1 idea, 0 ranked');assert.equal(ngtCount(1),'1 idea');assert.equal(ngtCount(0),'0 ideas');
 const p=ngtParseRanks(' Ana : 4 , Dr. A: B :2.5, X:1e999, Y, :3, Z:abc ');
 assert.deepEqual(p.ranks.map(r=>[r.name,r.value]),[['Ana',4],['Dr. A: B',2.5]]);assert.equal(p.bad,4);
 const r=computeNgt([{key:'p1',title:'Ana',members:['a']},{key:'p2',title:'ben',members:[]}],[{key:'a',title:'One'},{key:'x',title:'one',ranks:'Ben:2, Ana:3'},{key:'y',title:'Two',ranks:'ana:1'},{key:'z',title:'Three'}],'Q','S');
 assert.deepEqual(r.ideas.map(i=>[i.number,i.total]),[[1,5],[2,1],[3,undefined]]);assert.deepEqual(r.participants,['Ben','Ana']);assert.equal(ngtPeople(r),2);assert.equal(r.ideas.filter(i=>i.ranks.length).length,2);
 assert.deepEqual(r.issues.map(i=>i.code),['SBN-NGT-PARTICIPANT','SBN-NGT-PARTICIPANT','SBN-NGT-PRIVATE','SBN-NGT-PRIVATE']);
 assert.ok(r.issues[0].message.includes('Ben ranked only 1 of 3 ideas')&&r.issues[1].message.includes('Ana ranked only 2 of 3 ideas'));
});
