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
const q=await import(pathToFileURL(resolve(output,'sbn/packages/profiles/src/qfd.js')));
const example=readFileSync('website/examples/basics/184-qfd-house.sbnd','utf8');
const source=text=>({entry:'main.sbnd',files:[{id:'main.sbnd',text,revision:'1',encoding:'utf-8',writable:true}]});
const context={checkpoint:async()=>{}};
async function verify(text,level='review'){const r=createRuntime(createCompleteRuntimeOptions());try{return await r.verifier.verifySources(source(text),{scope:{kind:'workarea'},purpose:'design',level});}finally{r.destroy();}}
async function scene(text,id='house'){
 const runtime=createRuntime(createCompleteRuntimeOptions());
 try{
  await runtime.open(source(text));
  const snapshot=runtime.snapshot(),definition=createCompletePresentationPack().registrations.projections.find(p=>p.id===getProfile('qfd.house@1').projection);
  const input={snapshot,scope:{kind:'view',target:{file:'main.sbnd',id}},resolvedProperties:{},fontGeneration:'f',styleGeneration:'s'};
  const requests=await definition.measure(input,context);
  return await definition.project(input,{revision:snapshot.revision,versions:snapshot.versions,fingerprint:snapshot.semanticFingerprint,fontGeneration:'f',coverage:snapshot.coverage,measurements:Object.fromEntries(requests.map(r=>[r.id,{width:r.text.length*9}]))},context);
 }finally{runtime.destroy();}
}
const texts=item=>(item.primitives??[]).filter(p=>p.kind==='text').flatMap(p=>p.runs.map(r=>r.text));
const diagnostics=report=>report.diagnostics.filter(d=>d.severity!=='info');
const codes=report=>diagnostics(report).map(d=>d.code);
const severity=(report,code)=>diagnostics(report).find(d=>d.code===code)?.severity;
const val=v=>JSON.stringify(v);
const el=(id,title,x={})=>`    element ${id} as object : ${title}\n${Object.keys(x).length?`        with\n${Object.entries(x).map(([k,v])=>`            metadata.x_qfd.${k} ${typeof v==='number'?v:val(v)}\n`).join('')}`:''}`;
const need=(id,title,weight,links,x={})=>el(id,title,{kind:'need',...(weight===undefined?{}:{weight}),...(links===undefined?{}:{links}),...x});
const char=(id,title,x={})=>el(id,title,{kind:'characteristic',...x});
const roof=(a,b,word)=>`    connect ${a} to ${b} as assoc\n${word===undefined?'':`        with\n            metadata.x_qfd.correlation ${word}\n`}`;
const view=(options,...parts)=>`version sbnd_v1.00\n\nview house as qfd.house@1\n    with\n        id "house"\n${Object.keys(options).length?`        projection\n            options\n${Object.entries(options).map(([k,v])=>`                ${k} ${JSON.stringify(v)}\n`).join('')}`:''}${parts.join('')}`;
const OPT={qfd_strengths:'blank 0, weak 1, medium 3, strong 9'};
const base=(extra=[])=>view(OPT,need('N1','Quiet',5,'Motor:9, Cover:3'),need('N2','Cheap',2,'Cover:1'),char('Motor','Motor',{direction:'down',unit:'dB'}),char('Cover','Cover'),...extra);

test('the example verifies with no diagnostics at review level and draws the legend, the headings, the glyph cells, the importance and the caption',async()=>{
 const report=await verify(example);
 assert.equal(report.outcome,'valid',JSON.stringify(report.diagnostics));
 assert.deepEqual(codes(report),[]);
 const u=(await scene(example,'mug')).upsert,t=u.flatMap(texts);
 for(const s of ['Need','Weight','Importance','Keeps drinks hot','In a car','Wall','thickness','mm','N','g','51','63','36','32','22','42','5 needs, 6 characteristics'])assert.ok(t.includes(s),s);
 assert.ok(t.join(' ').includes('Strengths: blank 0, weak 1, medium 3, strong 9'));
});
test('the importance of a characteristic is the sum of weight x number over the needs; a need with no number adds nothing; a characteristic nobody links is 0',async()=>{
 const text=base([char('Spare','Spare')]);
 const r=await verify(text,'review');assert.equal(r.outcome,'valid',JSON.stringify(r.diagnostics));assert.deepEqual(codes(r),[]);
 const f=q.computeQfd([{key:'a',title:'Quiet',kind:'need',weight:5,links:'Motor:9, Cover:3'},{key:'b',title:'Cheap',kind:'need',weight:2,links:'Cover:1'},{key:'c',title:'Motor',kind:'characteristic'},{key:'d',title:'Cover',kind:'characteristic'},{key:'e',title:'Spare',kind:'characteristic'}],[],'x');
 assert.deepEqual(f.chars.map(c=>c.importance),[45,17,0]);
 const t=(await scene(text)).upsert.flatMap(texts);for(const s of ['45','17','0','2 needs, 3 characteristics'])assert.ok(t.includes(s),s);
});
test('decimals: weights and strengths may be decimals; the sum is rounded to 12 digits and shown with at most 4 decimals, zeros trimmed',()=>{
 const f=q.computeQfd([{key:'a',title:'N',kind:'need',weight:0.1,links:'C:3'},{key:'b',title:'M',kind:'need',weight:0.2,links:'C:3'},{key:'c',title:'C',kind:'characteristic'}],[],'x');
 assert.equal(f.chars[0].importance,0.9);assert.equal(q.qfdNumber(0.9),'0.9');assert.equal(q.qfdNumber(1.23456),'1.2346');assert.equal(q.qfdNumber(2),'2');assert.equal(q.qfdNumber(-0.00001),'0');assert.equal(q.qfdNumber(0.00004),'0');
});
test('SBN-QFD-WEIGHT: a wrong weight is an error and adds nothing; a missing weight is a warning while drafting and an error in a review',async()=>{
 for(const w of ['"five"',-1]){
  const text=view(OPT,el('N1','Quiet',{kind:'need',weight:w==='"five"'?'five':w,links:'Motor:9'}),char('Motor','Motor'));
  const r=await verify(text,'semantic');assert.equal(r.outcome,'invalid');assert.ok(codes(r).includes('SBN-QFD-WEIGHT'));assert.equal(severity(r,'SBN-QFD-WEIGHT'),'error');
  const t=(await scene(text)).upsert.flatMap(texts);assert.ok(t.includes(String(w==='"five"'?'five':w)),'written weight is drawn');assert.ok(t.includes('0'),'importance 0');
 }
 const text=view(OPT,need('N1','Quiet',undefined,'Motor:9'),char('Motor','Motor'));
 const d=await verify(text,'semantic'),r=await verify(text,'review');
 assert.equal(d.outcome,'valid');assert.deepEqual(codes(d),['SBN-QFD-WEIGHT']);assert.equal(severity(d,'SBN-QFD-WEIGHT'),'warning');
 assert.equal(r.outcome,'invalid');assert.equal(severity(r,'SBN-QFD-WEIGHT'),'error');
});
test('SBN-QFD-LINKS: an unread part, a negative number and a title that matches no characteristic are errors, all drawn under the house as written; the other parts count',async()=>{
 for(const [links,shown] of [['Motor:9, nonsense','nonsense'],['Motor:-1','Motor:-1'],['Motor:abc','Motor:abc'],['Wheel:3','Wheel:3']]){
  const text=view(OPT,need('N1','Quiet',5,links),char('Motor','Motor'));
  const r=await verify(text,'semantic');assert.equal(r.outcome,'invalid',links);assert.deepEqual([...new Set(codes(r))],['SBN-QFD-LINKS'],links);assert.equal(severity(r,'SBN-QFD-LINKS'),'error');
  assert.ok((await scene(text)).upsert.flatMap(texts).join(' ').includes(shown),links);
 }
 assert.deepEqual(q.computeQfd([{key:'a',title:'N',kind:'need',weight:1,links:'Motor:9, , '},{key:'c',title:'Motor',kind:'characteristic'}],[],'x').issues,[],'an empty part is not an error');
 const f=q.computeQfd([{key:'a',title:'N',kind:'need',weight:1,links:' motor : 2 , Wheel:3, Motor:4, x'},{key:'c',title:'Motor',kind:'characteristic'}],[],'x');
 assert.deepEqual(f.needs[0].cells,[2]);assert.deepEqual(f.needs[0].offHouse,['Wheel:3']);assert.deepEqual(f.needs[0].repeated,['Motor:4']);assert.deepEqual(f.needs[0].notRead,['x']);
 assert.deepEqual(f.issues.map(i=>i.code),['SBN-QFD-LINKS','SBN-QFD-LINKS','SBN-QFD-DUPLICATE','SBN-QFD-STRENGTHS'].filter(c=>c!=='SBN-QFD-STRENGTHS'));
});
test('the part after the LAST colon is the number: a title may contain a colon; a number other than 1, 3 or 9 is drawn as the number only',async()=>{
 const f=q.computeQfd([{key:'a',title:'N',kind:'need',weight:1,links:'Ratio 1:2:5, B:0'},{key:'c',title:'Ratio 1:2',kind:'characteristic'},{key:'d',title:'B',kind:'characteristic'}],[],'x');
 assert.deepEqual(f.needs[0].cells,[5,0]);assert.deepEqual([q.qfdBand(1),q.qfdBand(3),q.qfdBand(9),q.qfdBand(5),q.qfdBand(0),q.qfdBand(0.5)],[1,3,9,0,0,0]);
 const text=view(OPT,need('N1','Quiet',1,'A:1, B:3, C:9, D:5, E:0.5'),char('A','A'),char('B','B'),char('C','C'),char('D','D'),char('E','E'));
 const row=(await scene(text)).upsert.find(i=>texts(i)[0]==='Quiet');
 const circles=row.primitives.filter(p=>p.kind==='ellipse');
 assert.equal(circles.length,4,'1 open, 3 double (two), 9 filled; none for 5 and 0.5');
 assert.equal(circles.filter(p=>p.paint['stroke-width']>2).length,1,'the filled circle is a ring drawn 8 wide');assert.equal(circles.filter(p=>p.paint.fill!=='none').length,0);
 const t=texts(row);for(const s of ['1','3','9','5','0.5'])assert.ok(t.includes(s),s);
});
test('SBN-QFD-KIND: an unknown kind is an error; a missing kind is a warning while drafting and an error in a review; the object is drawn under the house as written',async()=>{
 const text=view(OPT,el('X','Odd',{kind:'wish'}),need('N1','Quiet',1,'Motor:1'),char('Motor','Motor'));
 const r=await verify(text,'semantic');assert.equal(r.outcome,'invalid');assert.deepEqual(codes(r),['SBN-QFD-KIND']);assert.equal(severity(r,'SBN-QFD-KIND'),'error');
 assert.ok((await scene(text)).upsert.flatMap(texts).join(' ').includes('Not in the house, Odd: kind wish'));
 const none=view(OPT,el('X','Odd',{note:'n'}),need('N1','Quiet',1,'Motor:1'),char('Motor','Motor'));
 const d=await verify(none,'semantic'),rv=await verify(none,'review');
 assert.equal(d.outcome,'valid');assert.equal(severity(d,'SBN-QFD-KIND'),'warning');assert.equal(severity(rv,'SBN-QFD-KIND'),'error');
});
test('SBN-QFD-DIRECTION: only up, down and target; another word is an error drawn under the house; the glyphs are an arrow up, an arrow down and a ring',async()=>{
 const text=view(OPT,need('N1','Quiet',1,'Motor:1'),char('Motor','Motor',{direction:'sideways'}));
 const r=await verify(text,'semantic');assert.equal(r.outcome,'invalid');assert.deepEqual(codes(r),['SBN-QFD-DIRECTION']);
 assert.ok((await scene(text)).upsert.flatMap(texts).join(' ').includes('Direction not read, Motor: sideways'));
 const good=view(OPT,need('N1','Quiet',1),char('A','A',{direction:'up'}),char('B','B',{direction:'down'}),char('C','C',{direction:'target'}),char('D','D'));
 assert.deepEqual(codes(await verify(good,'review')),[]);
 const heads=(await scene(good)).upsert.filter(i=>['A','B','C','D'].includes(texts(i)[0]));
 assert.deepEqual(heads.map(h=>h.primitives.filter(p=>p.kind==='ellipse').length+'/'+h.primitives.filter(p=>p.kind==='path'&&p.paint.fill==='none'&&!/^M[\d.]+,[\d.]+H/.test(p.d)).length),['0/1','0/1','1/0','0/0']);
});
test('the roof: a plus or a minus in the diamond where two columns meet; written order; no roof is drawn without a correlation',async()=>{
 const text=base([char('Z','Zip'),roof('Motor','Cover','positive'),roof('Z','Motor','negative')]);
 const r=await verify(text,'review');assert.equal(r.outcome,'valid',JSON.stringify(r.diagnostics));assert.deepEqual(codes(r),[]);
 const u=(await scene(text)).upsert,roofItem=u.find(i=>/:qfd-roof$/.test(i.occurrence));assert.ok(roofItem);
 assert.equal(roofItem.bounds.height*2,roofItem.bounds.width,'a roof as high as half its width');
 assert.equal(u.filter(i=>/Positive correlation|Negative correlation/.test(i.description??'')||i.primitives.some(p=>p.kind==='path'&&/^M[\d.]+,[\d.]+L[\d.]+,[\d.]+(M|$)/.test(p.d)&&p.paint.stroke!=='#cbd5e1')).length>=2,true);
 const none=(await scene(base())).upsert;assert.equal(none.some(i=>/:qfd-roof$/.test(i.occurrence)),false);
});
test('SBN-QFD-CORRELATION: an unknown word, a need at an end and a characteristic correlated with itself are errors and are not drawn; a missing word is a warning while drafting and an error in a review',async()=>{
 for(const extra of [roof('Motor','Cover','maybe'),roof('N1','Motor','positive'),roof('Motor','Motor','positive')]){
  const text=base([extra]);const r=await verify(text,'semantic');assert.equal(r.outcome,'invalid');assert.deepEqual(codes(r),['SBN-QFD-CORRELATION']);assert.equal(severity(r,'SBN-QFD-CORRELATION'),'error');
  assert.equal((await scene(text)).upsert.some(i=>/:qfd-roof$/.test(i.occurrence)),false);
  assert.ok((await scene(text)).upsert.flatMap(texts).join(' ').includes('Correlation not drawn'));
 }
 const none=base([roof('Motor','Cover')]);const d=await verify(none,'semantic'),rv=await verify(none,'review');
 assert.equal(d.outcome,'valid');assert.equal(severity(d,'SBN-QFD-CORRELATION'),'warning');assert.equal(severity(rv,'SBN-QFD-CORRELATION'),'error');
});
test('SBN-QFD-DUPLICATE: two needs or two characteristics with one title (ignoring case), the same pair correlated twice (either way round), and a characteristic named twice in one links text are warnings',async()=>{
 for(const text of [view(OPT,need('A','Quiet',1),need('B',' quiet',1),char('M','Motor')),view(OPT,need('A','Quiet',1),char('M','Motor'),char('N','MOTOR')),base([roof('Motor','Cover','positive'),roof('Cover','Motor','negative')]),view(OPT,need('A','Quiet',1,'Motor:1, Motor:3'),char('M','Motor'))]){
  const r=await verify(text,'review');assert.equal(r.outcome,'valid',JSON.stringify(r.diagnostics));assert.deepEqual(codes(r),['SBN-QFD-DUPLICATE']);assert.equal(severity(r,'SBN-QFD-DUPLICATE'),'warning');
 }
 const f=q.computeQfd([{key:'c',title:'C',kind:'characteristic'},{key:'d',title:'D',kind:'characteristic'}],[{key:'1',from:'c',to:'d',correlation:'positive'},{key:'2',from:'d',to:'c',correlation:'negative'}],'x');
 assert.deepEqual(f.roof.map(x=>[x.i,x.j,x.sign]),[[0,1,'+']],'the first one written is kept');
});
test('SBN-QFD-EMPTY and SBN-QFD-STRENGTHS: no needs or no characteristics is a warning; no legend text is a warning while drafting and an error in a review',async()=>{
 const noNeed=view(OPT,char('M','Motor'));const r=await verify(noNeed,'review');assert.equal(r.outcome,'valid');assert.deepEqual(codes(r),['SBN-QFD-EMPTY']);
 const noChar=view(OPT,need('A','Quiet',1));assert.deepEqual(codes(await verify(noChar,'review')),['SBN-QFD-EMPTY']);
 const none=view({},need('A','Quiet',1,'Motor:1'),char('M','Motor'));
 const d=await verify(none,'semantic'),rv=await verify(none,'review');
 assert.equal(d.outcome,'valid');assert.deepEqual(codes(d),['SBN-QFD-STRENGTHS']);assert.equal(severity(d,'SBN-QFD-STRENGTHS'),'warning');assert.equal(rv.outcome,'invalid');assert.equal(severity(rv,'SBN-QFD-STRENGTHS'),'error');
});
test('nothing is ranked, normalised or marked: no diagnostic about the size of a number or the number of needs and characteristics, and the order written is kept',()=>{
 const needs=Array.from({length:30},(_,i)=>({key:'n'+i,title:'Need '+i,kind:'need',weight:i%7,links:'Z:9, A:1'})),chars=[{key:'z',title:'Z',kind:'characteristic'},{key:'a',title:'A',kind:'characteristic'}];
 const f=q.computeQfd([...needs,...chars],[],'legend');
 assert.deepEqual(f.issues,[]);assert.deepEqual(f.chars.map(c=>c.title),['Z','A']);assert.deepEqual(f.needs.map(n=>n.title),needs.map(n=>n.title));
 assert.ok(!(/rank|percent|best|priority|target value/i.test(JSON.stringify(f.issues))));
});
test('the calculation: caption and the number format',()=>{
 assert.equal(q.qfdCaption(1,1),'1 need, 1 characteristic');assert.equal(q.qfdCaption(0,0),'0 needs, 0 characteristics');assert.equal(q.qfdCaption(5,6),'5 needs, 6 characteristics');
});
