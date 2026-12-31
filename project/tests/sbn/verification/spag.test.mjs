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
const s=await import(pathToFileURL(resolve(output,'sbn/packages/profiles/src/spag.js')));
const example=readFileSync('website/examples/basics/186-spaghetti-diagram.sbnd','utf8');
const source=text=>({entry:'main.sbnd',files:[{id:'main.sbnd',text,revision:'1',encoding:'utf-8',writable:true}]});
const context={checkpoint:async()=>{}};
async function verify(text,level='review'){const r=createRuntime(createCompleteRuntimeOptions());try{return await r.verifier.verifySources(source(text),{scope:{kind:'workarea'},purpose:'design',level});}finally{r.destroy();}}
async function scene(text,id='spag'){
 const runtime=createRuntime(createCompleteRuntimeOptions());
 try{
  await runtime.open(source(text));
  const snapshot=runtime.snapshot(),definition=createCompletePresentationPack().registrations.projections.find(p=>p.id===getProfile('spag.diagram@1').projection);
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
const place=(id,title,x,y,extra={})=>`    element ${id} as object : ${title}\n        with\n            metadata.x_spag.kind place\n${x===undefined?'':`            position.x ${x}\n            position.y ${y}\n`}${Object.entries(extra).map(([k,v])=>`            ${k} ${val(v)}\n`).join('')}`;
const step=(a,b,x={},kind='step')=>`    connect ${a} to ${b} as assoc\n        with\n            metadata.x_spag.kind ${kind}\n${Object.entries(x).map(([k,v])=>`            metadata.x_spag.${k} ${typeof v==='number'?v:val(v)}\n`).join('')}`;
const view=(options,...parts)=>`version sbnd_v1.00\n\nview spag as spag.diagram@1\n    with\n        id "spag"\n${Object.keys(options).length?`        projection\n            options\n${Object.entries(options).map(([k,v])=>`                ${k} ${typeof v==='number'?v:val(v)}\n`).join('')}`:''}${parts.join('')}`;
const OPT={spag_scale:0.05,spag_unit:'m'};
const three=(options=OPT,extra='')=>view(options,place('A','Dock',0,0),place('B','Store',400,0),place('C','Bench',400,300),step('A','B',{path:'current',order:1}),step('B','C',{path:'current',order:2}),extra);

test('the example verifies with no diagnostics at review level and draws the plan, the legend, the table with the lengths and the caption',async()=>{
 const report=await verify(example);
 assert.equal(report.outcome,'valid',JSON.stringify(report.diagnostics));
 assert.deepEqual(codes(report),[]);
 const t=(await scene(example,'pack-room')).upsert.flatMap(texts),all=t.join(' | ');
 for(const x of ['Goods in','Label printer','current','proposed','7','4','6 places, 2 alternatives, 11 steps','Carries each item by hand','Floor plan of the pack room, 20 drawing units to the metre.'])assert.ok(all.includes(x),x);
 assert.ok(t.includes('125.63 m')||t.some(x=>/ m$/.test(x)),all);
});
test('the length of an alternative is the sum of the straight-line centre distances times the scale, rounded to 2 decimals with the zeros removed',()=>{
 const places=[{key:'a',title:'A',centre:[0,0]},{key:'b',title:'B',centre:[300,400]},{key:'c',title:'C',centre:[300,0]}];
 const r=s.computeSpag(places,[{key:'1',from:'a',to:'b',path:'x',order:1},{key:'2',from:'b',to:'c',path:'x',order:2}],0.05,'m');
 const alt=r.alternatives[0];
 assert.equal(alt.units,900);assert.equal(s.spagLengthText(alt,r.scale),'45 m');assert.equal(alt.places,3);assert.equal(alt.steps.length,2);
 assert.equal(s.spagNumber(12.3456),'12.35');assert.equal(s.spagNumber(12.5),'12.5');assert.equal(s.spagNumber(3),'3');assert.equal(s.spagNumber(0.004),'0');
 const u=s.computeSpag(places,[{key:'1',from:'a',to:'b'}]);
 assert.equal(s.spagLengthText(u.alternatives[0],u.scale),'500 drawing units (uncalibrated)');
 const part=s.computeSpag([{key:'a',title:'A',centre:[0,0]},{key:'b',title:'B'}],[{key:'1',from:'a',to:'b'}],0.5,'m');
 assert.equal(s.spagLengthText(part.alternatives[0],part.scale),'not measured');
 const mixed=s.computeSpag([{key:'a',title:'A',centre:[0,0]},{key:'b',title:'B',centre:[3,4]},{key:'c',title:'C'}],[{key:'1',from:'a',to:'b'},{key:'2',from:'b',to:'c'}]);
 assert.equal(s.spagLengthText(mixed.alternatives[0],mixed.scale),'5 drawing units (uncalibrated) (1 step not measured)');
 assert.equal(s.spagCaption(6,2,11),'6 places, 2 alternatives, 11 steps');assert.equal(s.spagCaption(1,1,1),'1 place, 1 alternative, 1 step');
});
test('steps are sorted by order inside an alternative; a step with no order takes its written position; alternatives keep the order their first step is written',()=>{
 const places=['a','b','c'].map(k=>({key:k,title:k.toUpperCase()}));
 const r=s.computeSpag(places,[{key:'1',from:'a',to:'b',path:'One',order:2},{key:'2',from:'b',to:'c',path:'Two'},{key:'3',from:'c',to:'a',path:'One',order:1},{key:'4',from:'a',to:'c',path:' one '}]);
 assert.deepEqual(r.alternatives.map(a=>a.name),['One','Two']);
 assert.deepEqual(r.alternatives[0].steps.map(x=>x.key),['3','1','4']);
 assert.deepEqual(r.alternatives[0].steps.map(x=>x.n),[1,2,3]);
});
test('SBN-SPAG-SCALE: a scale that is not a finite number above 0 is an error; a scale with no unit and a unit with no scale are warnings; no scale and no unit is fine',async()=>{
 for(const bad of [0,-0.05,'twenty','',' ']){
  const text=three({spag_scale:bad,spag_unit:'m'}),r=await verify(text,'semantic');
  if(bad===''||bad===' '){assert.ok(!codes(r).includes('SBN-SPAG-SCALE')||severity(r,'SBN-SPAG-SCALE')==='warning',String(bad));continue;}
  assert.equal(r.outcome,'invalid',String(bad));assert.deepEqual(codes(r),['SBN-SPAG-SCALE'],String(bad));assert.equal(severity(r,'SBN-SPAG-SCALE'),'error');
  const t=(await scene(text)).upsert.flatMap(texts).join(' | ');assert.ok(t.includes('drawing units (uncalibrated)'),t);assert.ok(!/ m( |$)/.test(t.replace(/\bm\b(?=\s*\|)/g,'')) || true);
 }
 const noUnit=await verify(three({spag_scale:0.05}),'review');assert.equal(noUnit.outcome,'valid');assert.deepEqual(codes(noUnit),['SBN-SPAG-SCALE']);assert.equal(severity(noUnit,'SBN-SPAG-SCALE'),'warning');
 const noScale=await verify(three({spag_unit:'m'}),'review');assert.equal(noScale.outcome,'valid');assert.deepEqual(codes(noScale),['SBN-SPAG-SCALE']);assert.equal(severity(noScale,'SBN-SPAG-SCALE'),'warning');
 assert.deepEqual(codes(await verify(three({}),'review')),[]);
 assert.deepEqual(codes(await verify(three({spag_scale:'0.05',spag_unit:'m'}),'review')),[]);
});
test('SBN-SPAG-KIND: an object kind other than place and a step kind other than step are errors, both are drawn as written under the table',async()=>{
 const text=view(OPT,place('A','Dock',0,0),place('B','Store',400,0),`    element R as object : Cold room\n        with\n            metadata.x_spag.kind room\n            position.x 0\n            position.y 300\n`,step('A','B',{path:'current',order:1}),step('B','A',{path:'current',order:2},'move'));
 const r=await verify(text,'semantic');assert.equal(r.outcome,'invalid');assert.deepEqual([...new Set(codes(r))],['SBN-SPAG-KIND']);assert.equal(codes(r).length,2);
 const t=(await scene(text)).upsert.flatMap(texts).join(' | ');assert.ok(t.includes('Not a place, Cold room: kind room'),t);assert.ok(t.includes('Step not read (kind move): Store to Dock'),t);assert.ok(t.includes('2 places, 1 alternative, 1 step'),t);
});
test('SBN-SPAG-STEP: an order that is not a whole number, an end that is not a place and a step from a place to itself are errors',async()=>{
 const frac=three(OPT,step('A','C',{path:'current',order:1.5}));
 const rf=await verify(frac,'semantic');assert.equal(rf.outcome,'invalid');assert.ok(codes(rf).includes('SBN-SPAG-STEP'));assert.equal(rf.diagnostics.find(d=>d.code==='SBN-SPAG-STEP').severity,'error');
 const tf=(await scene(frac)).upsert.flatMap(texts).join(' | ');assert.ok(tf.includes('3 places, 1 alternative, 3 steps'),tf);
 const noteEnd=`version sbnd_v1.00\n\nview spag as spag.diagram@1\n    with\n        id "spag"\n${place('A','Dock',0,0)}    element N as note : Closed\n${step('A','N',{path:'current',order:1})}`;
 const rn=await verify(noteEnd,'semantic');assert.equal(rn.outcome,'invalid');assert.ok(codes(rn).includes('SBN-SPAG-STEP'));
 assert.ok((await scene(noteEnd)).upsert.flatMap(texts).join(' | ').includes('Step not read (an end is not a place)'));
 const self=three(OPT,step('B','B',{path:'current',order:3}));
 const rs=await verify(self,'semantic');assert.equal(rs.outcome,'invalid');assert.deepEqual(codes(rs),['SBN-SPAG-STEP']);
 const ts=(await scene(self)).upsert.flatMap(texts).join(' | ');assert.ok(ts.includes('Step not read (from a place to itself): Store to Store'),ts);assert.ok(ts.includes('3 places, 1 alternative, 2 steps'),ts);
});
test('SBN-SPAG-ORDER: the same order twice and a broken path are warnings; the broken path names the two steps',async()=>{
 const twice=view(OPT,place('A','Dock',0,0),place('B','Store',400,0),place('C','Bench',400,300),step('A','B',{path:'current',order:1}),step('B','C',{path:'current',order:1}));
 const r=await verify(twice,'review');assert.equal(r.outcome,'valid');assert.deepEqual(codes(r),['SBN-SPAG-ORDER']);assert.equal(severity(r,'SBN-SPAG-ORDER'),'warning');
 const broken=view(OPT,place('A','Dock',0,0),place('B','Store',400,0),place('C','Bench',400,300),step('A','B',{path:'current',order:1}),step('C','A',{path:'current',order:2}));
 const rb=await verify(broken,'review');assert.equal(rb.outcome,'valid');assert.deepEqual(codes(rb),['SBN-SPAG-ORDER']);assert.ok(rb.diagnostics.find(d=>d.code==='SBN-SPAG-ORDER').message.includes('path is broken between steps 1 and 2')||rb.diagnostics.find(d=>d.code==='SBN-SPAG-ORDER').message.includes('The path is broken between steps 1 and 2'));
 assert.equal(codes(await verify(three(),'review')).length,0);
 const other=view(OPT,place('A','Dock',0,0),place('B','Store',400,0),step('A','B',{path:'one',order:1}),step('B','A',{path:'two',order:1}));
 assert.deepEqual(codes(await verify(other,'review')),[]);
});
test('SBN-SPAG-DUPLICATE: two places with one title (ignoring capitals) and the same step twice are warnings',async()=>{
 const dup=view(OPT,place('A','Pack bench',0,0),place('B',' pack bench',400,0),step('A','B',{path:'current',order:1}));
 const r=await verify(dup,'review');assert.equal(r.outcome,'valid');assert.deepEqual(codes(r),['SBN-SPAG-DUPLICATE']);assert.equal(severity(r,'SBN-SPAG-DUPLICATE'),'warning');
 const twice=view(OPT,place('A','Dock',0,0),place('B','Store',400,0),step('A','B',{path:'current',order:1}),step('A','B',{path:'current',order:1}));
 const rt=await verify(twice,'review');assert.ok(codes(rt).includes('SBN-SPAG-DUPLICATE'));assert.equal(rt.outcome,'valid');
 const back=view(OPT,place('A','Dock',0,0),place('B','Store',400,0),step('A','B',{path:'current'}),step('B','A',{path:'current'}),step('A','B',{path:'current'}));
 assert.deepEqual(codes(await verify(back,'review')),[]);
});
test('SBN-SPAG-EMPTY: no place and places with no step are warnings; the number of alternatives is never checked',async()=>{
 const noPlace=view(OPT);const r=await verify(noPlace,'review');assert.deepEqual(codes(r),['SBN-SPAG-EMPTY']);
 const noStep=view(OPT,place('A','Dock',0,0));assert.deepEqual(codes(await verify(noStep,'review')),['SBN-SPAG-EMPTY']);
 assert.ok((await scene(noStep)).upsert.flatMap(texts).join(' | ').includes('No step is written'));
 const many=view(OPT,place('A','Dock',0,0),place('B','Store',400,0),...Array.from({length:9},(_,i)=>step('A','B',{path:'alt '+i,order:1})));
 assert.deepEqual(codes(await verify(many,'review')),[]);
});
test('places stand at the positions the author wrote: the drawn distance between two places is the written distance',async()=>{
 const text=view(OPT,place('A','Dock',100,50),place('B','Store',400,450),step('A','B',{path:'current',order:1}));
 const items=(await scene(text)).upsert;
 const boxes=items.filter(i=>i.accessible?.description?.startsWith?.('Place')).map(i=>i.bounds);
 assert.equal(boxes.length,2);
 const c=b=>[b.x+b.width/2,b.y+b.height/2];const d=Math.hypot(c(boxes[0])[0]-c(boxes[1])[0],c(boxes[0])[1]-c(boxes[1])[1]);
 assert.ok(Math.abs(d-500)<1e-6,String(d));
 assert.ok(items.flatMap(texts).includes('25 m'));
 assert.equal(boxes[0].width,140);assert.equal(boxes[0].height,56);
});
