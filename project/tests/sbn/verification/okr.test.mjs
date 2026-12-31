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
const okr=await import(pathToFileURL(resolve(output,'sbn/packages/profiles/src/okr.js')));
const example=readFileSync('website/examples/basics/170-okr.sbnd','utf8');
const source=text=>({entry:'main.sbnd',files:[{id:'main.sbnd',text,revision:'1',encoding:'utf-8',writable:true}]});
const context={checkpoint:async()=>{}};
async function verify(text,level='review'){const r=createRuntime(createCompleteRuntimeOptions());try{return await r.verifier.verifySources(source(text),{scope:{kind:'workarea'},purpose:'design',level});}finally{r.destroy();}}
async function scene(text,id='tree'){
 const runtime=createRuntime(createCompleteRuntimeOptions());
 try{
  await runtime.open(source(text));
  const snapshot=runtime.snapshot(),definition=createCompletePresentationPack().registrations.projections.find(p=>p.id===getProfile('okr.tree@1').projection);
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
const node=(id,title,x={})=>`    element ${id} as object : ${title}\n${Object.keys(x).length?`        with\n${Object.entries(x).map(([k,v])=>`            metadata.x_okr.${k} ${val(v)}\n`).join('')}`:''}`;
const link=(a,b)=>`    connect ${a} to ${b} as assoc\n`;
const view=(options,...parts)=>`version sbnd_v1.00\n\nview tree as okr.tree@1\n    with\n        id "tree"\n${options===null?'':`        projection\n            options\n                period ${JSON.stringify(options)}\n`}${parts.join('')}`;
const O=node('O','Keep customers',{kind:'objective',owner:'Maria'}),R=node('R','Raise renewals',{kind:'result',start:40,current:50,target:60,unit:'percent'}),I=node('I','Call lapsed customers',{kind:'initiative',status:'Started'});
const clean=(...more)=>view('2026 Q1',O,R,I,link('O','R'),link('R','I'),...more);
const find=(items,word)=>items.find(i=>texts(i).includes(word));

test('the example verifies with no diagnostics at review level and draws its band, progress and caption',async()=>{
 const report=await verify(example);
 assert.equal(report.outcome,'valid',JSON.stringify(report.diagnostics));
 assert.deepEqual(codes(report),[]);
 const t=(await scene(example,'okr')).upsert.flatMap(texts);
 for(const s of ['Review period: 2026 Q1','2 objectives, 4 key results, 3 initiatives','Progress: 60%','Progress: 33%','Progress: 29%','Owner: Maria','Status: Done'])assert.ok(t.includes(s),s);
});
test('a clean tree has no diagnostic',async()=>{
 const r=await verify(clean());assert.equal(r.outcome,'valid');assert.deepEqual(codes(r),[]);
 assert.ok((await scene(clean())).upsert.flatMap(texts).includes('1 objective, 1 key result, 1 initiative'));
});
test('the progress formula is linear and not clamped: a positive, a zero, an over-100 and a negative value, and a decreasing target',async()=>{
 const {okrProgress}=okr;
 assert.equal(okrProgress(0,30,60),50);assert.equal(okrProgress(20,20,80),0);assert.equal(okrProgress(0,150,100),150);assert.equal(okrProgress(50,40,100),-20);assert.equal(okrProgress(40,25,10),50);
 assert.equal(okrProgress(0,1,8),13,'12.5 rounds up');assert.equal(okrProgress(0,-1,8),-12,'-12.5 rounds up, towards the larger number');assert.equal(okrProgress(0,1,3),33);assert.equal(okrProgress(0,2,3),67);
 assert.equal(okrProgress(0,0.145,1),15,'14.5 rounds up, whatever the floating point arithmetic gave');
 assert.equal(Object.is(okrProgress(0,-0.001,1),0),true,'minus zero is shown as 0');
 assert.equal(okrProgress(5,6,5),undefined);assert.equal(okrProgress(0,undefined,5),undefined);assert.equal(okrProgress(0,'3',5),undefined);assert.equal(okrProgress(0,NaN,5),undefined);assert.equal(okrProgress(0,Infinity,5),undefined);
 assert.equal(okr.okrProgressText(-20),'Progress: -20%');
});
test('a key result with no numbers draws no progress line; a result with no target is the warning SBN-OKR-MEASURE',async()=>{
 const text=view('2026 Q1',O,node('R','No numbers',{kind:'result'}),node('S','Half written',{kind:'result',start:1,current:2}),link('O','R'),link('O','S'));
 const r=await verify(text);assert.equal(r.outcome,'valid');assert.deepEqual(codes(r),['SBN-OKR-MEASURE','SBN-OKR-MEASURE']);assert.equal(severity(r,'SBN-OKR-MEASURE'),'warning');
 const t=(await scene(text)).upsert.flatMap(texts);
 assert.ok(!t.some(s=>/^Progress/.test(s)));assert.ok(t.includes('start 1, now 2'));
});
test('a target equal to the start is the error SBN-OKR-TARGET and draws no progress line',async()=>{
 const text=view('2026 Q1',O,node('R','Hold',{kind:'result',start:5,current:6,target:5}),link('O','R'));
 const r=await verify(text,'semantic');assert.equal(r.outcome,'invalid');assert.deepEqual(codes(r),['SBN-OKR-TARGET']);
 assert.ok(!(await scene(text)).upsert.flatMap(texts).some(s=>/^Progress/.test(s)));
});
test('a start, current or target that is not a finite number is the error SBN-OKR-NUMBER',async()=>{
 const text=view('2026 Q1',O,node('R','Raise',{kind:'result',start:1,current:'half',target:9}),link('O','R'));
 const r=await verify(text,'semantic');assert.equal(r.outcome,'invalid');assert.deepEqual(codes(r),['SBN-OKR-NUMBER']);
 const t=(await scene(text)).upsert.flatMap(texts);assert.ok(!t.some(s=>/^Progress/.test(s)));assert.ok(t.includes('start 1, target 9'));
});
test('objectives stand in a row in the order written, with the key results stacked under each, indented 24, and initiatives 48',async()=>{
 const text=view('2026 Q1',O,R,I,node('O2','Grow',{kind:'objective',owner:'Priya'}),node('R2','Reach more',{kind:'result',start:0,current:1,target:4}),link('O','R'),link('R','I'),link('O2','R2'));
 const items=(await scene(text)).upsert,at=w=>find(items,w).bounds;
 const o=at('Keep customers'),o2=at('Grow'),r=at('Raise renewals'),i=at('Call lapsed customers'),r2=at('Reach more');
 assert.equal(o.y,o2.y);assert.equal(o2.x-o.x,304);assert.equal(r.x-o.x,24);assert.equal(i.x-o.x,48);assert.equal(o.x+o.width,r.x+r.width);assert.equal(r.x+r.width,i.x+i.width);
 assert.ok(r.y>o.y+o.height&&i.y>r.y+r.height);assert.equal(r2.x-o2.x,24);assert.equal(r2.y,r.y);
 const band=find(items,'Review period: 2026 Q1').bounds;assert.ok(band.y+band.height<o.y);assert.equal(band.x,o.x);
});
test('an initiative may hang directly under an objective, in the stack in the order written',async()=>{
 const text=view('2026 Q1',O,R,I,node('J','Send a card',{kind:'initiative'}),link('O','R'),link('O','I'),link('R','J'));
 const r=await verify(text);assert.equal(r.outcome,'valid');assert.deepEqual(codes(r),[]);
 const items=(await scene(text)).upsert,at=w=>find(items,w).bounds;
 assert.ok(at('Raise renewals').y<at('Send a card').y&&at('Send a card').y<at('Call lapsed customers').y,'the key result and its initiative come first, in the order written');
 assert.equal(at('Call lapsed customers').x-at('Keep customers').x,48);
});
test('a key result under a key result, an objective under anything, or a node with two parents is the error SBN-OKR-PARENT; the node is still drawn',async()=>{
 const under=view('2026 Q1',O,R,node('S','Second',{kind:'result',target:3,start:0,current:1}),link('O','R'),link('R','S'));
 const a=await verify(under,'semantic');assert.equal(a.outcome,'invalid');assert.ok(codes(a).includes('SBN-OKR-PARENT'));assert.ok(find((await scene(under)).upsert,'Second'));
 const up=await verify(view('2026 Q1',O,R,link('O','R'),link('R','O')),'semantic');assert.equal(up.outcome,'invalid');assert.ok(codes(up).includes('SBN-OKR-PARENT'));
 const two=await verify(view('2026 Q1',O,node('P','Other',{kind:'objective',owner:'X'}),R,link('O','R'),link('P','R')),'semantic');assert.equal(two.outcome,'invalid');assert.ok(codes(two).includes('SBN-OKR-PARENT'));
 const ini=await verify(view('2026 Q1',O,R,I,node('K','Sub',{kind:'initiative'}),link('O','R'),link('R','I'),link('I','K')),'semantic');assert.equal(ini.outcome,'invalid');assert.ok(codes(ini).includes('SBN-OKR-PARENT'));
});
test('a cycle among the links is the error SBN-OKR-CYCLE and the drawing still finishes',async()=>{
 const text=view('2026 Q1',O,R,I,node('K','Sub',{kind:'initiative'}),link('O','R'),link('R','I'),link('I','K'),link('K','I'));
 const r=await verify(text,'semantic');assert.equal(r.outcome,'invalid');assert.ok(codes(r).includes('SBN-OKR-CYCLE'));
 assert.ok((await scene(text)).upsert.flatMap(texts).includes('1 objective, 1 key result, 2 initiatives'));
});
test('an objective with no owner is a warning; a key result or initiative with no parent is a warning drawn in the extra column',async()=>{
 const noOwner=view('2026 Q1',node('O','Keep customers',{kind:'objective'}),R,link('O','R'));
 const a=await verify(noOwner);assert.equal(a.outcome,'valid');assert.deepEqual(codes(a),['SBN-OKR-OWNER']);assert.equal(severity(a,'SBN-OKR-OWNER'),'warning');
 const orphan=clean(node('L','Lost',{kind:'result',start:0,current:1,target:2}),node('M','Lost work',{kind:'initiative'}),link('L','M'));
 const b=await verify(orphan);assert.equal(b.outcome,'valid');assert.deepEqual(codes(b),['SBN-OKR-ORPHAN']);assert.equal(severity(b,'SBN-OKR-ORPHAN'),'warning');
 const items=(await scene(orphan)).upsert,lost=find(items,'Lost').bounds,o=find(items,'Keep customers').bounds;
 assert.equal(lost.x-24,o.x+o.width+48);assert.equal(lost.y,o.y);assert.ok(find(items,'Lost work').bounds.y>lost.y);
});
test('a missing period is a warning in a draft and an error in a review, and draws no band; an empty view says nothing',async()=>{
 const text=view(null,O,R,link('O','R'));
 const draft=await verify(text,'semantic'),review=await verify(text,'review');
 assert.equal(draft.outcome,'valid');assert.equal(severity(draft,'SBN-OKR-PERIOD'),'warning');assert.equal(review.outcome,'invalid');assert.equal(severity(review,'SBN-OKR-PERIOD'),'error');
 assert.ok(!(await scene(text)).upsert.flatMap(texts).some(s=>/^Review period/.test(s)));
 assert.deepEqual(codes(await verify(view(null),'review')),[]);
});
test('an unknown kind is always an error; a missing kind is a warning in a draft and an error in a review; both are drawn as a key result',async()=>{
 const unknown=view('2026 Q1',O,node('R','Odd',{kind:'milestone'}),link('O','R'));
 for(const level of ['semantic','review']){const r=await verify(unknown,level);assert.equal(r.outcome,'invalid');assert.equal(severity(r,'SBN-OKR-KIND'),'error');}
 const missing=view('2026 Q1',O,node('R','Plain',{note:'x'}),link('O','R'));
 const d=await verify(missing,'semantic'),r=await verify(missing,'review');
 assert.equal(d.outcome,'valid');assert.equal(severity(d,'SBN-OKR-KIND'),'warning');assert.equal(r.outcome,'invalid');assert.equal(severity(r,'SBN-OKR-KIND'),'error');
 const items=(await scene(missing)).upsert;assert.equal(find(items,'Plain').bounds.x-find(items,'Keep customers').bounds.x,24);
});
test('long titles, owners and notes wrap at spaces inside boxes of fixed width, and a box grows',async()=>{
 const text=view('2026 Q1',O,node('R','A key result with a very long description that has to wrap onto several lines',{kind:'result',owner:'Somebody with a long name and a long team name too',note:'A note that is quite long and wraps'}),node('S','Short',{kind:'result',start:0,current:1,target:2}),link('O','R'),link('O','S'));
 const items=(await scene(text)).upsert,l=items.find(i=>texts(i).some(s=>/^A key result/.test(s))).bounds,s=find(items,'Short').bounds;
 assert.equal(l.width,232);assert.equal(s.width,232);assert.ok(l.height>s.height);
});
test('nothing is scored, ranked, rolled up or called on track: no word of the kind in a message or a drawn text',async()=>{
 const items=(await scene(clean())).upsert;
 const found=okr.computeOkr([{key:'a',title:'A',kind:'objective'},{key:'r',title:'R',kind:'result',start:1,target:1,current:'x'},{key:'i',title:'I',kind:'sideways'}],[{from:'a',to:'i'}],'').issues;
 const messages=found.map(i=>i.message).join(' ')+items.flatMap(texts).join(' ');
 assert.ok(!(/on track|score|rank|ambitious|good|bad|average|roll|achieved|merit|traffic|pass|fail/i.test(messages)),messages);
});
test('the calculation: kinds, counts, numbers line, parents, repeated and unknown links',()=>{
 const {computeOkr,okrCaption,OKR_KINDS}=okr;
 assert.deepEqual([...OKR_KINDS],['objective','result','initiative']);
 assert.equal(okrCaption(2,5,6),'2 objectives, 5 key results, 6 initiatives');assert.equal(okrCaption(1,1,1),'1 objective, 1 key result, 1 initiative');
 const r=computeOkr([{key:'o',title:'O',kind:' objective ',owner:' Ann '},{key:'r',title:'R',kind:'result',start:90,current:63,target:45,unit:' seconds '},{key:'i',title:'I',kind:'initiative',status:' go ',unit:'ignored',start:1},{key:'x',title:'X',kind:'sideways',note:' n '}],
  [{from:'o',to:'r'},{from:'o',to:'r'},{from:'r',to:'i'},{from:'o',to:'missing'}],' 2026 Q1 ');
 assert.deepEqual(r.nodes.map(n=>[n.kind,n.progress,n.numbers]),[['objective',undefined,''],['result',60,'start 90, now 63, target 45 seconds'],['initiative',undefined,''],['result',undefined,'']]);
 assert.equal(r.period,'2026 Q1');assert.equal(r.nodes[0].owner,'Ann');assert.equal(r.nodes[2].status,'go');assert.equal(r.nodes[3].note,'n');assert.deepEqual(r.nodes[1].parents,['o']);
 assert.deepEqual([r.objectives,r.results,r.initiatives],[1,2,1]);
 assert.deepEqual(r.issues.map(i=>i.code).sort(),['SBN-OKR-KIND','SBN-OKR-ORPHAN']);
});
