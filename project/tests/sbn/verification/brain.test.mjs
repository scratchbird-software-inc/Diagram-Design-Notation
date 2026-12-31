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
const brain=await import(pathToFileURL(resolve(output,'sbn/packages/profiles/src/brain.js')));
const example=readFileSync('website/examples/basics/177-brainstorm-record.sbnd','utf8');
const source=text=>({entry:'main.sbnd',files:[{id:'main.sbnd',text,revision:'1',encoding:'utf-8',writable:true}]});
const context={checkpoint:async()=>{}};
async function verify(text,level='review'){const r=createRuntime(createCompleteRuntimeOptions());try{return await r.verifier.verifySources(source(text),{scope:{kind:'workarea'},purpose:'design',level});}finally{r.destroy();}}
async function scene(text,id='record'){
 const runtime=createRuntime(createCompleteRuntimeOptions());
 try{
  await runtime.open(source(text));
  const snapshot=runtime.snapshot(),definition=createCompletePresentationPack().registrations.projections.find(p=>p.id===getProfile('brain.record@1').projection);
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
const meta=(x,d)=>Object.keys(x).length?`${ind(d+1)}with\n${Object.entries(x).map(([k,v])=>`${ind(d+2)}metadata.x_brain.${k} ${val(v)}\n`).join('')}`:'';
const push=k=>k.split('\n').map(l=>l?'    '+l:l).join('\n');
const idea=(id,title,x={},d=1,...kids)=>`${ind(d)}element ${id} as object : ${title}\n${meta(x,d)}${kids.map(push).join('')}`;
const round=(id,title,x={kind:'round'},d=1,...kids)=>`${ind(d)}element ${id} as container : ${title}\n${meta(x,d)}${kids.map(push).join('')}`;
const view=(prompt,...parts)=>`version sbnd_v1.00\n\nview record as brain.record@1\n    with\n        id "record"\n${prompt===undefined?'':`        projection\n            options\n                prompt ${JSON.stringify(prompt)}\n`}${parts.join('')}`;
const A=idea('A','Text them',{contributor:'Ana'}),B=idea('B','Card them',{contributor:'Sam'});
const find=(items,word)=>items.find(i=>texts(i).includes(word));

test('the example verifies with no diagnostics at review level and draws its prompt, statuses, contributors and caption',async()=>{
 const report=await verify(example);
 assert.equal(report.outcome,'valid',JSON.stringify(report.diagnostics));
 assert.deepEqual(codes(report),[]);
 const t=(await scene(example)).upsert.flatMap(texts);
 for(const s of ['Prompt','How might we help patients remember their appointments?','Round 1: first ideas','Round 2: building on round 1','kept','parked','From: Ana','From: anonymous','7 ideas in 2 rounds (2 parked)'])assert.ok(t.includes(s),s);
 assert.ok(t.includes('Takes a lot of staff time'),'the note is drawn');
});
test('a clean record has no diagnostic; a missing kind is accepted; the caption counts',async()=>{
 const text=view('What should we try?',A,B);
 const r=await verify(text);assert.equal(r.outcome,'valid');assert.deepEqual(codes(r),[]);
 assert.ok((await scene(text)).upsert.flatMap(texts).includes('2 ideas in 0 rounds (0 parked)'));
 assert.ok((await scene(view('Q',idea('A','One'))) ).upsert.flatMap(texts).includes('1 idea in 0 rounds (0 parked)'));
});
test('a missing prompt is a warning in a draft and an error in a review; the header is not drawn',async()=>{
 const text=view(undefined,A);
 const d=await verify(text,'semantic'),r=await verify(text,'review');
 assert.equal(d.outcome,'valid');assert.equal(severity(d,'SBN-BRAIN-PROMPT'),'warning');assert.equal(r.outcome,'invalid');assert.equal(severity(r,'SBN-BRAIN-PROMPT'),'error');
 assert.ok(!(await scene(text)).upsert.flatMap(texts).includes('Prompt'));
});
test('the kind words: an object kind other than idea and a container kind other than round are errors; both are drawn',async()=>{
 const text=view('Q',idea('A','One',{kind:'theme'}),round('R','Round',{kind:'phase'},1,idea('B','Two',{kind:'idea'})));
 const r=await verify(text,'semantic');assert.equal(r.outcome,'invalid');assert.deepEqual(codes(r),['SBN-BRAIN-KIND','SBN-BRAIN-KIND']);
 const t=(await scene(text)).upsert.flatMap(texts);for(const s of ['One','Two','Round'])assert.ok(t.includes(s),s);
});
test('a status other than kept or parked is a warning and is drawn as written',async()=>{
 const text=view('Q',idea('A','One',{status:'maybe'}),idea('B','Two',{status:'kept'}));
 const r=await verify(text);assert.equal(r.outcome,'valid');assert.deepEqual(codes(r),['SBN-BRAIN-STATUS']);assert.equal(severity(r,'SBN-BRAIN-STATUS'),'warning');
 const t=(await scene(text)).upsert.flatMap(texts);assert.ok(t.includes('maybe')&&t.includes('kept'));
});
test('no idea and a round with no idea are warnings; a record with an empty round still draws its heading and prompt',async()=>{
 const none=await verify(view('Q',round('R','Round one')));assert.deepEqual(codes(none).sort(),['SBN-BRAIN-EMPTY','SBN-BRAIN-EMPTY']);
 assert.ok(diagnostics(none).every(d=>d.severity==='warning'));
 const some=await verify(view('Q',round('R','Round one',{kind:'round'},1,A),round('S','Round two')));assert.deepEqual(codes(some),['SBN-BRAIN-EMPTY']);
 const t=(await scene(view('Q',round('R','Round one'))) ).upsert.flatMap(texts);assert.ok(t.includes('Round one')&&t.includes('Q')&&t.includes('0 ideas in 1 round (0 parked)'));
});
test('two ideas with the same text, ignoring capitals and spaces at the ends, are a warning on the later one',async()=>{
 const r=await verify(view('Q',idea('A','Send a text'),idea('B','  send a TEXT '),idea('C','Send a text now')));
 assert.deepEqual(codes(r),['SBN-BRAIN-DUPLICATE']);assert.equal(severity(r,'SBN-BRAIN-DUPLICATE'),'warning');assert.equal(diagnostics(r)[0].target?.id??diagnostics(r)[0].target,diagnostics(r)[0].target?.id??diagnostics(r)[0].target);
});
test('a round inside a round and an idea inside an idea are errors; the inner one is still drawn',async()=>{
 const rr=view('Q',round('R','Outer',{kind:'round'},1,round('S','Inner',{kind:'round'},1,A)),B);
 const a=await verify(rr,'semantic');assert.equal(a.outcome,'invalid');assert.deepEqual(codes(a).sort(),['SBN-BRAIN-EMPTY','SBN-BRAIN-NEST']);
 const t=(await scene(rr)).upsert.flatMap(texts);for(const s of ['Outer','Inner','Text them','Card them'])assert.ok(t.includes(s),s);
 // The compact syntax cannot write an element inside an object, so the nesting is written in the long form: a members list on the outer object.
 const ii='version sbnd_v1.00\n\nelement "A" as "object"\n    with\n        id "A"\n        title "Outer idea"\n        members\n            item\n                id "B"\n\nelement "B" as "object"\n    with\n        id "B"\n        title "Inner idea"\n\nview "record" as "brain.record@1"\n    with\n        id "record"\n        selection\n            include\n                item\n                    id "A"\n                item\n                    id "B"\n        projection\n            options\n                prompt "Q"\n';
 const b=await verify(ii,'semantic');assert.equal(b.outcome,'invalid');assert.deepEqual(codes(b),['SBN-BRAIN-NEST']);
 const items=(await scene(ii)).upsert,o=find(items,'Outer idea'),i=find(items,'Inner idea');assert.ok(o&&i);assert.ok(i.bounds.x>o.bounds.x&&i.bounds.y===o.bounds.y,'the inner idea follows its holder in the same row');
});
test('the grid: four cards in a row, then the next row; a card is 200 wide; a row is as tall as its tallest card',async()=>{
 const ideas=Array.from({length:6},(_,i)=>idea('I'+i,['One','Two','Three','Four','Five a longer idea that needs more than one line to be said in full','Six'][i]));
 const items=(await scene(view('Q',...ideas))).upsert,at=w=>find(items,w).bounds;
 const x=[at('One'),at('Two'),at('Three'),at('Four')];
 assert.deepEqual(x.map(b=>b.width),[200,200,200,200]);assert.deepEqual(x.map((b,i)=>b.x-x[0].x),[0,212,424,636]);assert.ok(x.every(b=>b.y===x[0].y));
 const f=items.find(i=>texts(i).some(s=>s.startsWith('Five'))).bounds,s=at('Six');
 assert.equal(f.x,x[0].x);assert.equal(s.x,x[1].x);assert.equal(f.y,s.y);assert.equal(f.height,s.height);assert.equal(f.y,x[0].y+x[0].height+12);
});
test('ideas are grouped by container, by round text outside any container, or left unlabelled, in that order of blocks',async()=>{
 const text=view('Q',round('R','Container round',{kind:'round'},1,idea('A','In the container',{round:'Ignored text'})),idea('B','Outside, no round'),idea('C','Late one',{round:'Later round'}),idea('D','Late two',{round:'Later round'}));
 const items=(await scene(text)).upsert,at=w=>find(items,w).bounds;
 assert.ok(at('Outside, no round').y<at('Late one').y&&at('Late one').y<at('In the container').y);
 const t=items.flatMap(texts);assert.ok(t.includes('Later round')&&t.includes('Container round'));assert.ok(!t.includes('Ignored text'));
 assert.equal(at('Late one').y,at('Late two').y);
 assert.ok(t.includes('4 ideas in 2 rounds (0 parked)'));
});
test('a parked idea has a dashed outline; every authored text is drawn and a card widens for a long word',async()=>{
 const word='Interoperability-requirements-between-the-pharmacy-management-systems';
 const text=view('Q',idea('A',word,{contributor:'Ann',note:'a note',status:'parked'}),idea('B','Plain'));
 const items=(await scene(text)).upsert,card=items.find(i=>texts(i).includes(word));
 for(const s of ['From: Ann','a note','parked'])assert.ok(texts(card).includes(s),s);
 assert.ok(card.bounds.width>200);assert.ok(card.primitives.some(p=>p.kind!=='text'&&JSON.stringify(p).includes('4 3')),'dashed');
 assert.ok(!find(items,'Plain').primitives.some(p=>JSON.stringify(p).includes('"4 3"')));
});
test('nothing is ranked, grouped or judged: no such word in a message or a drawn text',async()=>{
 const items=(await scene(example)).upsert;
 const found=brain.computeBrain([{key:'r',title:'R',kind:'phase',members:['a','r2']},{key:'r2',title:'R2',members:[]}],[{key:'a',title:'A',kind:'x',status:'maybe',members:['a2']},{key:'a2',title:'a',members:[]}],'').issues;
 const messages=found.map(i=>i.message).join(' ')+items.flatMap(texts).join(' ');
 assert.ok(!(/score|rank|best|vote|priorit|winner|theme|cluster/i.test(messages)),messages);
});
test('the calculation: blocks, counts, order and nesting',()=>{
 const {computeBrain,brainCaption,BRAIN_PER_ROW}=brain;
 assert.equal(BRAIN_PER_ROW,4);assert.equal(brainCaption(5,2,1),'5 ideas in 2 rounds (1 parked)');assert.equal(brainCaption(1,1,0),'1 idea in 1 round (0 parked)');
 const r=computeBrain([{key:'r1',title:'First',members:['a','b']},{key:'r2',title:'Second',members:['b','c']}],[{key:'a',title:'A',status:'parked'},{key:'b',title:'B'},{key:'c',title:'C',members:['d']},{key:'d',title:'D'},{key:'e',title:'E',round:' X '},{key:'f',title:'F',round:'X'},{key:'g',title:'G'}],' ask ');
 assert.equal(r.prompt,'ask');assert.deepEqual(r.blocks.map(b=>[b.source,b.heading,b.ideas.map(i=>i.key).join('')]),[['unlabelled','','g'],['text','X','ef'],['container','First','ab'],['container','Second','cd']]);
 assert.deepEqual([r.ideas,r.rounds,r.parked],[7,3,1]);assert.deepEqual(r.issues.map(i=>i.code),['SBN-BRAIN-NEST']);
});
