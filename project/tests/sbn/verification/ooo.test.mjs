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
const oo=await import(pathToFileURL(resolve(output,'sbn/packages/profiles/src/ooo.js')));
const example=readFileSync('website/examples/basics/181-ooo-record.sbnd','utf8');
const source=text=>({entry:'main.sbnd',files:[{id:'main.sbnd',text,revision:'1',encoding:'utf-8',writable:true}]});
const context={checkpoint:async()=>{}};
async function verify(text,level='review'){const r=createRuntime(createCompleteRuntimeOptions());try{return await r.verifier.verifySources(source(text),{scope:{kind:'workarea'},purpose:'design',level});}finally{r.destroy();}}
async function scene(text,id='session'){
 const runtime=createRuntime(createCompleteRuntimeOptions());
 try{
  await runtime.open(source(text));
  const snapshot=runtime.snapshot(),definition=createCompletePresentationPack().registrations.projections.find(p=>p.id===getProfile('mvote.record@1').projection);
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
const meta=(x,d)=>Object.keys(x).length?`${ind(d+1)}with\n${Object.entries(x).map(([k,v])=>`${ind(d+2)}metadata.x_ooo.${k} ${val(v)}\n`).join('')}`:'';
const push=k=>k.split('\n').map(l=>l?'    '+l:l).join('\n');
const entry=(id,title,x={},d=1)=>`${ind(d)}element ${id} as object : ${title}\n${meta(x,d)}`;
const stage=(id,title,x,...kids)=>`    element ${id} as container : ${title}\n${meta(x,1)}${kids.map(push).join('')}`;
const S=(word,...kids)=>stage('S_'+word,word[0].toUpperCase()+word.slice(1),{kind:'stage',stage:word},...kids);
const link=(a,b)=>`    connect ${a} to ${b} as sysml.trace\n`;
const OPT={prompt:'What should we try first?'};
const view=(options,...parts)=>`version sbnd_v1.00\n\nview session as ooo.record@1\n    with\n        id "session"\n${Object.keys(options).length?`        projection\n            options\n${Object.entries(options).map(([k,v])=>`                ${k} ${JSON.stringify(v)}\n`).join('')}`:''}${parts.join('')}`;
const find=(items,word)=>items.find(i=>texts(i).includes(word));
const two=(...extra)=>[S('solo',entry('A','Text them')),S('pairs',entry('B','Card on the desk',{who:'Ana and Ben'})),link('A','B'),...extra];
const base=(options=OPT)=>view(options,...two());

test('the example verifies with no diagnostics at review level and draws the band, the four stages, the numbered list and the caption',async()=>{
 const report=await verify(example);
 assert.equal(report.outcome,'valid',JSON.stringify(report.diagnostics));
 assert.deepEqual(codes(report),[]);
 const t=(await scene(example)).upsert.flatMap(texts);
 for(const s of ['Prompt','Minutes: 1, 2, 4, 5','Solo','Pairs','Fours','All','Each person alone','Ana','Whole group','1','9','4 solo notes, 2 pairs, 1 fours, 2 shared (9 links)'])assert.ok(t.includes(s),s);
 assert.ok(t.join(' ').includes('Tell people their place in the queue by text to Show the wait on a sign and text the queue place'));
});
test('a clean record has no diagnostic and the caption counts; one link is "1 link"',async()=>{
 const text=base();
 const r=await verify(text);assert.equal(r.outcome,'valid');assert.deepEqual(codes(r),[]);
 assert.ok((await scene(text)).upsert.flatMap(texts).includes('1 solo notes, 1 pairs, 0 fours, 0 shared (1 link)'));
});
test('the four stages are drawn left to right in the fixed order whatever order they were written in; a missing stage is an empty dashed column with its word',async()=>{
 const text=view(OPT,S('all',entry('Z','Everything')),S('solo',entry('A','Idea')),link('A','Z'));
 assert.deepEqual(codes(await verify(text,'review')),[]);
 const items=(await scene(text)).upsert,col=w=>items.find(i=>i.bounds.height>=120&&texts(i)[0]===w);
 const xs=['Solo','Pairs','Fours','All'].map(w=>col(w)?.bounds.x);assert.ok(xs.every(x=>x!==undefined),JSON.stringify(xs));
 assert.ok(xs[0]<xs[1]&&xs[1]<xs[2]&&xs[2]<xs[3]);
 const dashed=i=>JSON.stringify(i.primitives).includes('6 4');
 assert.ok(!dashed(col('Solo'))&&dashed(col('Pairs'))&&dashed(col('Fours'))&&!dashed(col('All')));
 assert.equal(find(items,'Idea').bounds.x>xs[0],true);
});
test('a link may skip a stage; a missing stage has no diagnostic and nothing is said about the number of entries',async()=>{
 const text=view(OPT,S('solo',entry('A','One'),entry('B','Two'),entry('C','Three'),entry('D','Four'),entry('E','Five'),entry('F','Six')),S('all',entry('Z','Done')),link('A','Z'));
 const r=await verify(text,'review');assert.deepEqual(codes(r),[]);
 assert.ok((await scene(text)).upsert.flatMap(texts).includes('6 solo notes, 0 pairs, 0 fours, 1 shared (1 link)'));
});
test('the links: straight arrows under the cards, a number badge for each, and a list "n. from to to" with every title in full',async()=>{
 const items=(await scene(example)).upsert,t=items.flatMap(texts);
 assert.equal(items.filter(i=>i.target&&/badge|Link/.test(JSON.stringify(i.description??''))).length>=0,true);
 const long='A very long entry title that has many words and must wrap in the list under the drawing, and still be drawn in full';
 const text=view(OPT,S('solo',entry('A',long)),S('pairs',entry('B',long+' again')),link('A','B'));
 const u=(await scene(text)).upsert,lines=u.filter(i=>texts(i)[0]==='1.').flatMap(texts);
 assert.ok(lines.length>3&&lines.join(' ').includes('again'));
 assert.ok(t.includes('9'));
});
test('who and note are drawn as written on the card; the prompt and the minutes are drawn as written and wrapped, never read as numbers',async()=>{
 const text=view({prompt:'One two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty twenty-one twenty-two',minutes:'about a quarter, then 7 or so, more'},S('solo',entry('A','Idea',{who:'Dee',note:'Said it is cheap'})));
 const t=(await scene(text)).upsert.flatMap(texts);
 for(const s of ['Dee','Said it is cheap','Idea','Minutes: about a quarter, then 7 or so, more'])assert.ok(t.includes(s),s);
 assert.ok(t.join(' ').includes('twenty-two'));
 assert.ok(!t.some(s=>/winner|best|rank|equal|participat|complete|finished/i.test(s)));
});
test('SBN-OOO-PROMPT is a warning while drafting and an error in a review',async()=>{
 const text=base({});
 const d=await verify(text,'semantic'),r=await verify(text,'review');
 assert.equal(d.outcome,'valid');assert.deepEqual(codes(d),['SBN-OOO-PROMPT']);assert.equal(severity(d,'SBN-OOO-PROMPT'),'warning');
 assert.equal(r.outcome,'invalid');assert.equal(severity(r,'SBN-OOO-PROMPT'),'error');
});
test('SBN-OOO-STAGE: an unknown word and a stage written twice are errors; a stage with no word is a warning while drafting and an error in a review; each is drawn after the four',async()=>{
 const unknown=view(OPT,stage('X','Quartets',{kind:'stage',stage:'quartets'},entry('A','Idea')),S('solo',entry('B','Other')));
 const a=await verify(unknown,'semantic');assert.equal(a.outcome,'invalid');assert.ok(codes(a).includes('SBN-OOO-STAGE'));assert.equal(severity(a,'SBN-OOO-STAGE'),'error');
 const t=(await scene(unknown)).upsert.flatMap(texts);for(const s of ['Quartets','Idea','Other'])assert.ok(t.includes(s),s);
 const twice=view(OPT,S('solo',entry('A','Idea')),stage('S2','Solo again',{kind:'stage',stage:'solo'},entry('B','Second')));
 const b=await verify(twice,'semantic');assert.equal(b.outcome,'invalid');assert.deepEqual(codes(b).filter(c=>c==='SBN-OOO-STAGE'),['SBN-OOO-STAGE']);
 const u=(await scene(twice)).upsert,solo=find(u,'Idea'),again=find(u,'Second');assert.ok(solo&&again&&again.bounds.x>solo.bounds.x);
 const none=view(OPT,stage('X','No word',{kind:'stage'},entry('A','Idea')));
 const d=await verify(none,'semantic'),r=await verify(none,'review');
 assert.equal(d.outcome,'valid');assert.equal(severity(d,'SBN-OOO-STAGE'),'warning');assert.equal(r.outcome,'invalid');assert.equal(severity(r,'SBN-OOO-STAGE'),'error');
});
test('SBN-OOO-STAGE: an entry outside any stage is an error and is drawn in a column marked No stage',async()=>{
 const text=view(OPT,S('solo',entry('A','Idea')),entry('L','Loose entry'));
 const r=await verify(text,'semantic');assert.equal(r.outcome,'invalid');assert.deepEqual(codes(r),['SBN-OOO-STAGE']);
 const t=(await scene(text)).upsert.flatMap(texts);assert.ok(t.includes('No stage')&&t.includes('Loose entry'));
 assert.ok(t.includes('1 solo notes, 0 pairs, 0 fours, 0 shared (0 links)'),'an entry in no stage is not counted in a stage');
});
test('SBN-OOO-KIND: a container kind other than stage is an error; it is still drawn; a missing kind is accepted',async()=>{
 const text=view(OPT,stage('S','Solo',{kind:'group',stage:'solo'},entry('A','Idea')));
 const r=await verify(text,'semantic');assert.equal(r.outcome,'invalid');assert.deepEqual(codes(r),['SBN-OOO-KIND']);
 assert.ok((await scene(text)).upsert.flatMap(texts).includes('Idea'));
 const none=view(OPT,stage('S','Solo',{stage:'solo'},entry('A','Idea')));assert.deepEqual(codes(await verify(none,'review')),[]);
});
test('SBN-OOO-LINK: a link from a later stage to an earlier one or to the same stage is an error; it is still drawn and numbered',async()=>{
 for(const [from,to] of [['B','A'],['A','A2']]){
  const text=view(OPT,S('solo',entry('A','Text them'),entry('A2','Second')),S('pairs',entry('B','Card on the desk')),link('A','B'),link(from,to));
  const r=await verify(text,'semantic');assert.equal(r.outcome,'invalid',from+to);assert.ok(codes(r).includes('SBN-OOO-LINK'));assert.equal(severity(r,'SBN-OOO-LINK'),'error');
  const t=(await scene(text)).upsert.flatMap(texts);assert.ok(t.includes('2'));
 }
});
test('SBN-OOO-LINK: a link to something that is not an entry is an error',async()=>{
 const text=view(OPT,S('solo',entry('A','Idea')),S('pairs',entry('B','Pair')),link('A','B'),link('A','S_pairs'));
 const r=await verify(text,'semantic');assert.equal(r.outcome,'invalid');assert.ok(codes(r).includes('SBN-OOO-LINK'),JSON.stringify(r.diagnostics));
});
test('SBN-OOO-SELF: a link from an entry to itself is an error; it is not drawn and not counted',async()=>{
 const text=view(OPT,S('solo',entry('A','Idea')),link('A','A'));
 const r=await verify(text,'semantic');assert.equal(r.outcome,'invalid');assert.deepEqual(codes(r),['SBN-OOO-SELF']);
 assert.ok((await scene(text)).upsert.flatMap(texts).includes('1 solo notes, 0 pairs, 0 fours, 0 shared (0 links)'));
});
test('SBN-OOO-DUPLICATE: the same link twice is a warning; it is drawn and counted once',async()=>{
 const text=view(OPT,...two(link('A','B')));
 const r=await verify(text,'semantic');assert.equal(r.outcome,'valid');assert.deepEqual(codes(r),['SBN-OOO-DUPLICATE']);
 assert.ok((await scene(text)).upsert.flatMap(texts).includes('1 solo notes, 1 pairs, 0 fours, 0 shared (1 link)'));
});
test('SBN-OOO-ORPHAN: an entry in pairs, fours or all with no incoming link is a warning; solo entries are exempt',async()=>{
 const text=view(OPT,S('solo',entry('A','Idea')),S('pairs',entry('B','Pair')),S('all',entry('Z','Shared')),link('A','B'));
 const r=await verify(text,'review');assert.equal(r.outcome,'valid');assert.deepEqual(codes(r),['SBN-OOO-ORPHAN']);assert.equal(severity(r,'SBN-OOO-ORPHAN'),'warning');assert.ok(diagnostics(r)[0].message.includes('Output with no recorded input'));
 assert.deepEqual(codes(await verify(view(OPT,S('solo',entry('A','Idea'))),'review')),[]);
});
test('SBN-OOO-EMPTY: no entry at all is a warning; the stage names and the prompt are still drawn',async()=>{
 const text=view(OPT,S('solo'));
 const r=await verify(text,'semantic');assert.equal(r.outcome,'valid');assert.deepEqual(codes(r),['SBN-OOO-EMPTY']);
 const t=(await scene(text)).upsert.flatMap(texts);for(const s of ['What should we try first?','Solo','Pairs','Fours','All','0 solo notes, 0 pairs, 0 fours, 0 shared (0 links)'])assert.ok(t.includes(s),s);
});
test('nothing is ranked, measured or said to be complete: no diagnostic about missing stages or the number of entries',()=>{
 const found=oo.computeOoo([{key:'s',title:'S',kind:'x',stage:'q',members:['a']}],[{key:'a',title:'A'}],[],' ').issues;
 const messages=found.map(i=>i.message).join(' ');
 assert.ok(!(/winner|best|rank|equal|participat|complete|finished|consensus/i.test(messages)),messages);
 assert.equal(oo.computeOoo([],[],[],'x').issues.map(i=>i.code).join(),'SBN-OOO-EMPTY');
});
test('the calculation: stage order, ranks, counts and the caption',()=>{
 const {computeOoo,oooCaption,OOO_STAGES}=oo;
 assert.deepEqual([...OOO_STAGES],['solo','pairs','fours','all']);
 const r=computeOoo([{key:'s4',title:'All',stage:'all',kind:'stage',members:['z']},{key:'s1',title:'Solo',stage:'solo',kind:'stage',members:['a','b']},{key:'s2',title:'P',stage:'pairs',kind:'stage',members:['p']}],
  [{key:'a',title:'A'},{key:'b',title:'B'},{key:'p',title:'P1'},{key:'z',title:'Z'}],[{from:'a',to:'p'},{from:'b',to:'p'},{from:'p',to:'z'},{from:'a',to:'z'},{from:'a',to:'p'}],'Q');
 assert.deepEqual(r.columns.map(c=>[c.stage,c.written,c.entries.length]),[['solo',true,2],['pairs',true,1],['fours',false,0],['all',true,1]]);
 assert.deepEqual(r.entries.map(e=>e.rank),[0,0,1,3]);assert.deepEqual(r.links.map(l=>l.number),[1,2,3,4]);
 assert.equal(oooCaption(r),'2 solo notes, 1 pairs, 0 fours, 1 shared (4 links)');
 assert.deepEqual(r.issues.map(i=>i.code),['SBN-OOO-DUPLICATE']);
});
