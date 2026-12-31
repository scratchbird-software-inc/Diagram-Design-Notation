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
const affinity=await import(pathToFileURL(resolve(output,'sbn/packages/profiles/src/affinity.js')));
const example=readFileSync('website/examples/basics/178-affinity-record.sbnd','utf8');
const source=text=>({entry:'main.sbnd',files:[{id:'main.sbnd',text,revision:'1',encoding:'utf-8',writable:true}]});
const context={checkpoint:async()=>{}};
async function verify(text,level='review'){const r=createRuntime(createCompleteRuntimeOptions());try{return await r.verifier.verifySources(source(text),{scope:{kind:'workarea'},purpose:'design',level});}finally{r.destroy();}}
async function scene(text,id='grouping'){
 const runtime=createRuntime(createCompleteRuntimeOptions());
 try{
  await runtime.open(source(text));
  const snapshot=runtime.snapshot(),definition=createCompletePresentationPack().registrations.projections.find(p=>p.id===getProfile('affinity.record@1').projection);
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
const meta=(x,d)=>Object.keys(x).length?`${ind(d+1)}with\n${Object.entries(x).map(([k,v])=>`${ind(d+2)}metadata.x_affinity.${k} ${val(v)}\n`).join('')}`:'';
const push=k=>k.split('\n').map(l=>l?'    '+l:l).join('\n');
const note=(id,title,x={},d=1,...kids)=>`${ind(d)}element ${id} as object : ${title}\n${meta(x,d)}${kids.map(push).join('')}`;
const group=(id,title,x={kind:'group'},d=1,...kids)=>`${ind(d)}element ${id} as container : ${title}\n${meta(x,d)}${kids.map(push).join('')}`;
const view=(...parts)=>`version sbnd_v1.00\n\nview grouping as affinity.record@1\n    with\n        id "grouping"\n${parts.join('')}`;
const A=note('A','Text them',{contributor:'Ana'}),B=note('B','Card them',{contributor:'Sam'});
const find=(items,word)=>items.find(i=>texts(i).includes(word));
const G=(id,title,...kids)=>group(id,title,{kind:'group'},1,...kids);

test('the example verifies with no diagnostics at review level and draws its groups, numbers, tags, pins and caption',async()=>{
 const report=await verify(example);
 assert.equal(report.outcome,'valid',JSON.stringify(report.diagnostics));
 assert.deepEqual(codes(report),[]);
 const t=(await scene(example)).upsert.flatMap(texts);
 for(const s of ['Reminders','Easier to change','Getting there','3 notes (+2 also)','2 notes','#1','#8','also: Easier to change','also: Reminders','Pin: Cheap, but does it','From: Ana','Ways to tell patients before','3 groups, 8 notes, 2 pins'])assert.ok(t.includes(s),s);
});
test('a clean record has no diagnostic; a missing kind is accepted; the caption counts',async()=>{
 const text=view(group('G','One',{},1,A,B));
 const r=await verify(text);assert.equal(r.outcome,'valid');assert.deepEqual(codes(r),[]);
 assert.ok((await scene(text)).upsert.flatMap(texts).includes('1 group, 2 notes, 0 pins'));
});
test('original numbers follow the written order of the whole view, whichever block a note is drawn in',async()=>{
 const text=view(note('L','Loose first'),G('G1','One',note('A','Alpha'),note('B','Beta')),note('M','Loose second'),G('G2','Two',note('C','Gamma')));
 const items=(await scene(text)).upsert,numberOf=w=>texts(find(items,w))[0];
 assert.deepEqual(['Loose first','Alpha','Beta','Loose second','Gamma'].map(numberOf),['#1','#2','#3','#4','#5']);
 const at=w=>find(items,w).bounds;assert.ok(at('Loose first').x>at('Gamma').x,'the Ungrouped block is last');
});
test('a note outside every group is drawn in a dashed Ungrouped block, which is not a group; a warning in a draft, an error in a review',async()=>{
 const text=view(G('G','One',A),B);
 const d=await verify(text,'semantic'),r=await verify(text,'review');
 assert.equal(d.outcome,'valid');assert.deepEqual(codes(d),['SBN-AFFINITY-UNGROUPED']);assert.equal(severity(d,'SBN-AFFINITY-UNGROUPED'),'warning');
 assert.equal(r.outcome,'invalid');assert.equal(severity(r,'SBN-AFFINITY-UNGROUPED'),'error');
 const items=(await scene(text)).upsert,t=items.flatMap(texts);
 assert.ok(t.includes('Ungrouped')&&t.includes('1 group, 2 notes, 0 pins'));
 const block=find(items,'Ungrouped');assert.ok(block.primitives.some(p=>p.kind!=='text'&&JSON.stringify(p).includes('4 3')),'dashed');
});
test('the kind words: a container kind other than group and an object kind other than note are errors; both are drawn',async()=>{
 const text=view(group('G','Theme',{kind:'theme'},1,note('A','One',{kind:'idea'}),note('B','Two',{kind:'note'})));
 const r=await verify(text,'semantic');assert.equal(r.outcome,'invalid');assert.deepEqual(codes(r),['SBN-AFFINITY-KIND','SBN-AFFINITY-KIND']);
 const t=(await scene(text)).upsert.flatMap(texts);for(const s of ['One','Two','Theme'])assert.ok(t.includes(s),s);
});
test('also: a note tagged into another group is counted there as +m also; a name matches ignoring case and spaces; a name twice counts once',async()=>{
 const text=view(G('G1','Reminders',note('A','One',{also:' easier TO change , Easier to change '})),G('G2','Easier to change',note('B','Two')));
 const r=await verify(text);assert.deepEqual(codes(r),[]);
 const items=(await scene(text)).upsert,t=items.flatMap(texts);
 assert.ok(t.includes('1 note')&&t.includes('1 note (+1 also)'));assert.equal(t.filter(s=>s.startsWith('also:')).length,1);assert.ok(t.includes('also: easier TO change'));
});
test('an also name that matches no group is a warning and is still drawn; an also naming the own group is an error and is not counted',async()=>{
 const none=view(G('G1','One',note('A','Alpha',{also:'Nowhere'})));
 const a=await verify(none);assert.equal(a.outcome,'valid');assert.deepEqual(codes(a),['SBN-AFFINITY-ALSO']);assert.equal(severity(a,'SBN-AFFINITY-ALSO'),'warning');
 assert.ok((await scene(none)).upsert.flatMap(texts).includes('also: Nowhere'));
 const own=view(G('G1','One',note('A','Alpha',{also:'one'})),G('G2','Two',note('B','Beta')));
 const b=await verify(own,'semantic');assert.equal(b.outcome,'invalid');assert.deepEqual(codes(b),['SBN-AFFINITY-ALSO']);assert.equal(severity(b,'SBN-AFFINITY-ALSO'),'error');
 assert.ok(!(await scene(own)).upsert.flatMap(texts).some(s=>s.includes('+')&&s.includes('also')&&s!=='also: one'));
});
test('a pin shows the reason and a pin mark and is counted only in the caption, never as a vote',async()=>{
 const text=view(G('G','One',note('A','Alpha',{pin:'Talk about this'}),note('B','Beta')));
 const r=await verify(text);assert.deepEqual(codes(r),[]);
 const items=(await scene(text)).upsert,card=find(items,'Alpha'),plain=find(items,'Beta');
 assert.ok(texts(card).includes('Pin: Talk about this'));assert.ok(card.primitives.filter(p=>p.kind!=='text').length>plain.primitives.filter(p=>p.kind!=='text').length,'the pin mark');
 assert.ok(items.flatMap(texts).includes('1 group, 2 notes, 1 pin'));
});
test('a group inside a group and a note inside a note are errors; the inner one is still drawn',async()=>{
 const gg=view(group('R','Outer',{kind:'group'},1,group('S','Inner',{kind:'group'},1,A)),B);
 const a=await verify(gg,'semantic');assert.equal(a.outcome,'invalid');assert.deepEqual(codes(a).sort(),['SBN-AFFINITY-EMPTY','SBN-AFFINITY-NEST','SBN-AFFINITY-UNGROUPED'].sort());
 const t=(await scene(gg)).upsert.flatMap(texts);for(const s of ['Outer','Inner','Text them','Card them'])assert.ok(t.includes(s),s);
 const nn='version sbnd_v1.00\n\nelement "A" as "object"\n    with\n        id "A"\n        title "Outer note"\n        members\n            item\n                id "B"\n\nelement "B" as "object"\n    with\n        id "B"\n        title "Inner note"\n\nelement "G" as "container"\n    with\n        id "G"\n        title "One"\n        members\n            item\n                id "A"\n\nview "grouping" as "affinity.record@1"\n    with\n        id "grouping"\n        selection\n            include\n                item\n                    id "G"\n                item\n                    id "A"\n                item\n                    id "B"\n';
 const b=await verify(nn,'semantic');assert.equal(b.outcome,'invalid');assert.deepEqual(codes(b),['SBN-AFFINITY-NEST']);
 const items=(await scene(nn)).upsert,o=find(items,'Outer note'),i=find(items,'Inner note');assert.ok(o&&i);assert.ok(i.bounds.y>o.bounds.y&&i.bounds.x===o.bounds.x,'the inner note follows its holder in the same block');
});
test('two groups with the same title and two notes with the same text in one group are warnings on the later one',async()=>{
 const r=await verify(view(G('G1','Same',note('A','Send a text'),note('B','  send a TEXT ')),G('G2',' same ',note('C','Send a text'))));
 assert.deepEqual(codes(r),['SBN-AFFINITY-DUPLICATE','SBN-AFFINITY-DUPLICATE']);assert.ok(diagnostics(r).every(d=>d.severity==='warning'));
});
test('a group with no note and a view with no note are warnings; the heading and the counts are still drawn',async()=>{
 const none=await verify(view(G('G','Empty')));assert.deepEqual(codes(none).sort(),['SBN-AFFINITY-EMPTY','SBN-AFFINITY-EMPTY']);assert.ok(diagnostics(none).every(d=>d.severity==='warning'));
 const t=(await scene(view(G('G','Empty')))).upsert.flatMap(texts);assert.ok(t.includes('Empty')&&t.includes('0 notes')&&t.includes('1 group, 0 notes, 0 pins'));
 const some=await verify(view(G('G','Full',A),G('H','Empty')));assert.deepEqual(codes(some),['SBN-AFFINITY-EMPTY']);
});
test('the grid: four blocks in a row, then the next row; blocks of a row are as tall as the tallest; cards are stacked',async()=>{
 const groups=Array.from({length:5},(_,i)=>G('G'+i,'Group '+['one','two','three','four','five'][i],note('N'+i,'Note '+i),...(i===1?[note('X','Extra tall note with more words so that it needs more than one line to be said in full')]:[])));
 const items=(await scene(view(...groups))).upsert,at=w=>find(items,w).bounds;
 const b=['Group one','Group two','Group three','Group four'].map(at);
 assert.deepEqual(b.map(x=>x.width),[224,224,224,224]);assert.deepEqual(b.map(x=>x.x-b[0].x),[0,240,480,720]);assert.ok(b.every(x=>x.y===b[0].y&&x.height===b[0].height));
 const f=at('Group five');assert.equal(f.x,b[0].x);assert.equal(f.y,b[0].y+b[0].height+16);
 const n=at('#1'),m=at('#2');assert.ok(n);void m;
});
test('every authored text is drawn and a block widens for a long word',async()=>{
 const word='Interoperability-requirements-between-the-pharmacy-management-systems';
 const text=view(G('G','Group with a remark',note('A',word,{contributor:'Ann',pin:'Check later',also:'Other group'})),group('H','Other group',{kind:'group',note:'A remark about this group'}));
 const items=(await scene(text)).upsert,card=items.find(i=>texts(i).includes(word));
 for(const s of ['From: Ann','Pin: Check later','also: Other group'])assert.ok(texts(card).includes(s),s);
 assert.ok(card.bounds.width>200);assert.ok(items.flatMap(texts).includes('A remark about this group'));
});
test('nothing is ranked, scored, voted or called consensus: no such word in a message or a drawn text',async()=>{
 const items=(await scene(example)).upsert;
 const found=affinity.computeAffinity([{key:'g',title:'G',kind:'theme',members:['a','g2']},{key:'g2',title:'g',members:[]}],[{key:'a',title:'A',kind:'x',also:'G, Nowhere',members:['a2']},{key:'a2',title:'a',members:[]},{key:'b',title:'B'}]).issues;
 const messages=found.map(i=>i.message).join(' ')+items.flatMap(texts).join(' ');
 assert.ok(!(/score|rank|best|vote|priorit|winner|consensus|agreed|cluster/i.test(messages)),messages);
});
test('the calculation: blocks, numbers, counts, order and nesting',()=>{
 const {computeAffinity,affinityCaption,affinityCount,affinityNames,AFFINITY_PER_ROW}=affinity;
 assert.equal(AFFINITY_PER_ROW,4);assert.equal(affinityCaption(3,7,2),'3 groups, 7 notes, 2 pins');assert.equal(affinityCaption(1,1,1),'1 group, 1 note, 1 pin');assert.equal(affinityCount(4,0),'4 notes');assert.equal(affinityCount(1,2),'1 note (+2 also)');
 assert.deepEqual(affinityNames(' A , b,, a ,C'),['A','b','C']);
 const r=computeAffinity([{key:'g1',title:'First',members:['a','b']},{key:'g2',title:' second ',members:['b','c']}],[{key:'x',title:'X'},{key:'a',title:'A',pin:'p',also:'second'},{key:'b',title:'B',also:'First, second'},{key:'c',title:'C',members:['d'],also:'first'},{key:'d',title:'D'}]);
 assert.deepEqual(r.blocks.map(b=>[b.source,b.heading,b.notes.map(n=>n.key+n.number).join(','),b.alsoCount]),[['group','First','a2,b3',1],['group','second','c4,d5',2],['ungrouped','Ungrouped','x1',0]]);
 assert.deepEqual([r.groups,r.notes,r.pins],[2,5,1]);assert.deepEqual(r.issues.map(i=>i.code),['SBN-AFFINITY-NEST','SBN-AFFINITY-ALSO','SBN-AFFINITY-UNGROUPED']);
 assert.equal(r.issues[1].key,'b');assert.equal(r.issues[1].error,true);
});
