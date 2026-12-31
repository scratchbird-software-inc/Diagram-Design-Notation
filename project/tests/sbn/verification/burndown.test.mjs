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
const bd=await import(pathToFileURL(resolve(output,'sbn/packages/profiles/src/burndown.js')));
const example=readFileSync('website/examples/basics/169-burndown.sbnd','utf8');
const source=text=>({entry:'main.sbnd',files:[{id:'main.sbnd',text,revision:'1',encoding:'utf-8',writable:true}]});
const context={checkpoint:async()=>{}};
async function verify(text,level='review'){const r=createRuntime(createCompleteRuntimeOptions());try{return await r.verifier.verifySources(source(text),{scope:{kind:'workarea'},purpose:'design',level});}finally{r.destroy();}}
async function scene(text,id='burndown'){
 const runtime=createRuntime(createCompleteRuntimeOptions());
 try{
  await runtime.open(source(text));
  const snapshot=runtime.snapshot(),definition=createCompletePresentationPack().registrations.projections.find(p=>p.id===getProfile('burndown.chart@1').projection);
  const input={snapshot,scope:{kind:'view',target:{file:'main.sbnd',id}},resolvedProperties:{},fontGeneration:'f',styleGeneration:'s'};
  const requests=await definition.measure(input,context);
  return await definition.project(input,{revision:snapshot.revision,versions:snapshot.versions,fingerprint:snapshot.semanticFingerprint,fontGeneration:'f',coverage:snapshot.coverage,measurements:Object.fromEntries(requests.map(r=>[r.id,{width:r.text.length*9}]))},context);
 }finally{runtime.destroy();}
}
const texts=item=>(item.primitives??[]).filter(p=>p.kind==='text').flatMap(p=>p.runs.map(r=>r.text));
const diagnostics=report=>report.diagnostics.filter(d=>d.severity!=='info');
const codes=report=>diagnostics(report).map(d=>d.code);
const severity=(report,code)=>diagnostics(report).find(d=>d.code===code)?.severity;
const q=v=>typeof v==='number'?String(v):JSON.stringify(String(v));
const day=(id,x={})=>`    element ${id} as object : Day ${id}\n${Object.keys(x).length?`        with\n${Object.entries(x).map(([k,v])=>`            metadata.x_burndown.${k} ${q(v)}\n`).join('')}`:''}`;
const view=(options,...parts)=>`version sbnd_v1.00\n\nview burndown as burndown.chart@1\n    with\n        id "burndown"\n${options===null?'':`        projection\n            options\n${Object.entries(options).map(([k,v])=>`                ${k} ${JSON.stringify(v)}\n`).join('')}`}${parts.join('')}`;
const OPT={unit:'story points',sprint:'Sprint 7'};
const three=(...extra)=>view(OPT,day('a',{day:'1',remaining:10,ideal:10}),day('b',{day:'2',remaining:7,ideal:5}),day('c',{day:'3',remaining:4,ideal:0}),...extra);
const scenes=async text=>(await scene(text)).upsert;
const find=(items,word)=>items.find(i=>i.bounds.height===264&&texts(i).at(-1)===word);

test('the example verifies with no diagnostics at review level and draws the axis, the points, the legend and the caption',async()=>{
 const report=await verify(example);
 assert.equal(report.outcome,'valid',JSON.stringify(report.diagnostics));
 assert.deepEqual(codes(report),[]);
 const t=(await scene(example)).upsert.flatMap(texts);
 for(const s of ['0','10','20','30','40','story points','Sprint 7','Remaining','Ideal','10 days','40','38','0'])assert.ok(t.includes(s),s);
});
test('a day written as a bare number and as text both work, and neither is read as a date or a number',async()=>{
 const bare=`version sbnd_v1.00\n\nview burndown as burndown.chart@1\n    with\n        id "burndown"\n    element a as object : A\n        with\n            metadata.x_burndown.day 1\n            metadata.x_burndown.remaining 3\n    element b as object : B\n        with\n            metadata.x_burndown.day "Mon"\n            metadata.x_burndown.remaining 2\n    element c as object : C\n        with\n            metadata.x_burndown.day "01"\n            metadata.x_burndown.remaining 1\n`;
 const r=await verify(bare);assert.equal(r.outcome,'valid',JSON.stringify(r.diagnostics));assert.deepEqual(codes(r),[]);
 const t=(await scene(bare)).upsert.flatMap(texts);for(const s of ['1','Mon','01'])assert.ok(t.includes(s),s);
});
test('the days stand left to right in the order written, evenly spaced; the points lie where the numbers say',async()=>{
 const items=await scenes(three());
 const a=find(items,'1'),b=find(items,'2'),c=find(items,'3');
 assert.ok(a.bounds.x<b.bounds.x&&b.bounds.x<c.bounds.x);
 assert.ok(Math.abs(a.bounds.width-b.bounds.width)<1e-9);assert.ok(Math.abs(b.bounds.x-a.bounds.x-a.bounds.width)<1e-9);
 const y=(it)=>it.primitives.find(p=>p.kind==='ellipse').bounds.y+4;
 // 10 is the largest number: step 2, axis 0 to 10; plotTop = 64 + 58 = 122, height 240
 assert.equal(y(a),122);assert.equal(y(c),122+240*(1-4/10));assert.ok(y(b)>y(a)&&y(b)<y(c));
});
test('the axis: the step is the smallest of 1, 2 or 5 times a power of ten with at most 5 steps; all zero gives 1',()=>{
 const {burndownAxis}=bd;
 const at=v=>{const a=burndownAxis(v);return [a.step,a.max,a.ticks];};
 assert.deepEqual(at(0),[1,1,[0,1]]);
 assert.deepEqual(at(1),[0.2,1,[0,0.2,0.4,0.6,0.8,1]]);
 assert.deepEqual(at(3),[1,3,[0,1,2,3]]);
 assert.deepEqual(at(5),[1,5,[0,1,2,3,4,5]]);
 assert.deepEqual(at(7),[2,8,[0,2,4,6,8]]);
 assert.deepEqual(at(10),[2,10,[0,2,4,6,8,10]]);
 assert.deepEqual(at(12),[5,15,[0,5,10,15]]);
 assert.deepEqual(at(40),[10,40,[0,10,20,30,40]]);
 assert.deepEqual(at(41),[10,50,[0,10,20,30,40,50]]);
 assert.deepEqual(at(101),[50,150,[0,50,100,150]]);
 assert.deepEqual(at(1234),[500,1500,[0,500,1000,1500]]);
 assert.deepEqual(at(0.3),[0.1,0.3,[0,0.1,0.2,0.3]]);
});
test('the remaining line may go up on some day: it is drawn as written and nothing is reported',async()=>{
 const text=view(OPT,day('a',{day:'1',remaining:10}),day('b',{day:'2',remaining:12}),day('c',{day:'3',remaining:8}));
 const r=await verify(text);assert.equal(r.outcome,'valid');assert.deepEqual(codes(r),[]);
 const items=await scenes(text);const y=w=>find(items,w).primitives.find(p=>p.kind==='ellipse').bounds.y;
 assert.ok(y('2')<y('1')&&y('3')>y('2'));
});
test('a remaining that is not a number, or is negative, is the error SBN-BURNDOWN-NUMBER and the day is not plotted; so is an ideal',async()=>{
 for(const x of [{remaining:'ten'},{remaining:-3},{remaining:8,ideal:'high'},{remaining:8,ideal:-1},{remaining:''}]){
  const r=await verify(view(OPT,day('a',{day:'1',remaining:5}),day('b',{day:'2',...x})));
  assert.equal(r.outcome,'invalid',JSON.stringify(x));assert.ok(codes(r).includes('SBN-BURNDOWN-NUMBER'),JSON.stringify(x));assert.equal(severity(r,'SBN-BURNDOWN-NUMBER'),'error');
 }
 const items=await scenes(view(OPT,day('a',{day:'1',remaining:5}),day('b',{day:'2',remaining:'ten'}),day('c',{day:'3',remaining:3})));
 assert.equal(find(items,'2').primitives.filter(p=>p.kind==='ellipse').length,0);
 assert.equal(find(items,'1').primitives.filter(p=>p.kind==='ellipse').length,1);
 const lines=items.filter(i=>i.bounds.height===240&&i.primitives?.some(p=>p.kind==='path'&&p.paint.stroke==='#337DB7'));
 assert.equal(lines.length,0,'two single points are two runs: there is no line across the gap');
});
test('a day with no remaining (a day to come) is not plotted and is not a diagnostic; its ideal value is still drawn',async()=>{
 const text=view(OPT,day('a',{day:'1',remaining:6,ideal:6}),day('b',{day:'2',ideal:3}),day('c',{day:'3',ideal:0}));
 const r=await verify(text);assert.equal(r.outcome,'valid');assert.deepEqual(codes(r),[]);
 const items=await scenes(text);
 assert.equal(find(items,'3').primitives.filter(p=>p.kind==='ellipse').length,0);
 assert.ok(items.some(i=>i.primitives?.some(p=>p.kind==='path'&&p.paint['stroke-dasharray']==='6 4')));
});
test('a day with no label is a warning in a draft and an error in a review; the day is still plotted',async()=>{
 const text=view(OPT,day('a',{day:'1',remaining:5}),day('b',{remaining:3}));
 const draft=await verify(text,'semantic'),rev=await verify(text,'review');
 assert.equal(draft.outcome,'valid');assert.deepEqual(codes(draft),['SBN-BURNDOWN-DAY']);assert.equal(severity(draft,'SBN-BURNDOWN-DAY'),'warning');
 assert.equal(rev.outcome,'invalid');assert.equal(severity(rev,'SBN-BURNDOWN-DAY'),'error');
 const items=await scenes(text);assert.equal(items.flatMap(i=>i.primitives??[]).filter(p=>p.kind==='ellipse').length,2);
});
test('no days is the warning SBN-BURNDOWN-EMPTY; two days with one label is the warning SBN-BURNDOWN-DUPLICATE',async()=>{
 const empty=await verify(view(OPT));assert.equal(empty.outcome,'valid');assert.deepEqual(codes(empty),['SBN-BURNDOWN-EMPTY']);assert.equal(severity(empty,'SBN-BURNDOWN-EMPTY'),'warning');
 const dup=await verify(view(OPT,day('a',{day:'1',remaining:5}),day('b',{day:'1',remaining:4})));assert.equal(dup.outcome,'valid');assert.deepEqual(codes(dup),['SBN-BURNDOWN-DUPLICATE']);assert.equal(severity(dup,'SBN-BURNDOWN-DUPLICATE'),'warning');
});
test('some days with an ideal and others without is the warning SBN-BURNDOWN-IDEAL; all or none is fine',async()=>{
 const part=await verify(view(OPT,day('a',{day:'1',remaining:5,ideal:5}),day('b',{day:'2',remaining:4}),day('c',{day:'3',remaining:3,ideal:2})));
 assert.equal(part.outcome,'valid');assert.deepEqual(codes(part),['SBN-BURNDOWN-IDEAL']);assert.equal(severity(part,'SBN-BURNDOWN-IDEAL'),'warning');
 assert.deepEqual(codes(await verify(three())),[]);
 assert.deepEqual(codes(await verify(view(OPT,day('a',{day:'1',remaining:5}),day('b',{day:'2',remaining:4})))),[]);
 const t=(await scene(view(OPT,day('a',{day:'1',remaining:5}),day('b',{day:'2',remaining:4})))).upsert.flatMap(texts);
 assert.ok(t.includes('Remaining')&&!t.includes('Ideal'),'the legend names only what is drawn');
});
test('a falling chart is not praised or blamed: nothing says ahead, behind, late, on track, forecast, velocity or a finish date',async()=>{
 const t=(await scene(example)).upsert.flatMap(texts).join(' ')+' '+bd.computeBurndown([{key:'a',title:'A',day:'1',remaining:'x',ideal:-1},{key:'b',title:'B'}],'u','s').issues.map(i=>i.message).join(' ');
 assert.ok(!(/ahead|behind|late|on track|forecast|velocity|finish|trend|projected|%/i.test(t)),t);
});
test('long day labels are cut to fit their slot with an ellipsis and the number is shown as written, never rounded',async()=>{
 const text=view(OPT,day('a',{day:'A very long day label indeed',remaining:123456}),day('b',{day:'2',remaining:7.25}));
 const t=(await scene(text)).upsert.flatMap(texts);
 assert.ok(t.includes('123456')&&t.includes('7.25'));assert.ok(t.some(s=>s.endsWith('…')&&s.startsWith('A ')));
});
test('the calculation: labels, numbers, issues and the axis',()=>{
 const {computeBurndown,burndownCaption,dayLabel}=bd;
 assert.equal(burndownCaption(1),'1 day');assert.equal(burndownCaption(0),'0 days');assert.equal(burndownCaption(10),'10 days');
 assert.equal(dayLabel(1),'1');assert.equal(dayLabel(' Mon '),'Mon');assert.equal(dayLabel(true),'');assert.equal(dayLabel(undefined),'');
 const r=computeBurndown([{key:'a',title:'A',day:1,remaining:5,ideal:6},{key:'b',title:'B',day:' 1 ',remaining:'x'},{key:'c',title:'C',remaining:-2,ideal:3},{key:'d',title:'D',day:'4',remaining:0}],' pts ',' S ');
 assert.equal(r.unit,'pts');assert.equal(r.sprint,'S');assert.equal(r.count,4);
 assert.deepEqual(r.days.map(d=>[d.label,d.remaining,d.ideal]),[['1',5,6],['1',undefined,undefined],['',undefined,3],['4',0,undefined]]);
 assert.deepEqual(r.issues.map(i=>[i.code,i.key,!!i.incomplete,!!i.error]),[['SBN-BURNDOWN-DUPLICATE','b',false,false],['SBN-BURNDOWN-NUMBER','b',false,true],['SBN-BURNDOWN-DAY','c',true,false],['SBN-BURNDOWN-NUMBER','c',false,true],['SBN-BURNDOWN-IDEAL',undefined,false,false]]);
 assert.deepEqual([r.step,r.max],[2,6]);
 assert.deepEqual(computeBurndown([],undefined,undefined).issues.map(i=>i.code),['SBN-BURNDOWN-EMPTY']);
});
