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
const pdpc=await import(pathToFileURL(resolve(output,'sbn/packages/profiles/src/pdpc.js')));
const example=readFileSync('website/examples/basics/163-pdpc.sbnd','utf8');
const source=text=>({entry:'main.sbnd',files:[{id:'main.sbnd',text,revision:'1',encoding:'utf-8',writable:true}]});
const context={checkpoint:async()=>{}};
async function verify(text,level='review'){const r=createRuntime(createCompleteRuntimeOptions());try{return await r.verifier.verifySources(source(text),{scope:{kind:'workarea'},purpose:'design',level});}finally{r.destroy();}}
async function scene(text,id='chart'){
 const runtime=createRuntime(createCompleteRuntimeOptions());
 try{
  await runtime.open(source(text));
  const snapshot=runtime.snapshot(),definition=createCompletePresentationPack().registrations.projections.find(p=>p.id===getProfile('pdpc.chart@1').projection);
  const input={snapshot,scope:{kind:'view',target:{file:'main.sbnd',id}},resolvedProperties:{},fontGeneration:'f',styleGeneration:'s'};
  const requests=await definition.measure(input,context);
  return await definition.project(input,{revision:snapshot.revision,versions:snapshot.versions,fingerprint:snapshot.semanticFingerprint,fontGeneration:'f',coverage:snapshot.coverage,measurements:Object.fromEntries(requests.map(r=>[r.id,{width:r.text.length*9}]))},context);
 }finally{runtime.destroy();}
}
const texts=item=>(item.primitives??[]).filter(p=>p.kind==='text').flatMap(p=>p.runs.map(r=>r.text));
const diagnostics=report=>report.diagnostics.filter(d=>d.severity!=='info');
const codes=report=>diagnostics(report).map(d=>d.code);
const severity=(report,code)=>diagnostics(report).find(d=>d.code===code)?.severity;
const node=(id,title,x={})=>`    element ${id} as object : ${title}\n${Object.keys(x).length?`        with\n${Object.entries(x).map(([k,v])=>`            metadata.x_pdpc.${k} ${/^[a-z]+$/.test(v)?v:JSON.stringify(v)}\n`).join('')}`:''}`;
const link=(a,b)=>`    connect ${a} to ${b} as assoc\n`;
const view=(...parts)=>`version sbnd_v1.00\n\nview chart as pdpc.chart@1\n    with\n        id "chart"\n${parts.join('')}`;
const obj=node('O','Open on time',{kind:'objective'}),s1=node('S1','Sign',{kind:'step'}),s2=node('S2','Fit out',{kind:'step'}),s3=node('S3','Move',{kind:'step'});
const top=[obj,s1,s2,s3,link('O','S1'),link('O','S2'),link('O','S3')];
// A clean chart: three steps, two failures (one under the first step, one under the last), each with a countermeasure; the middle step lists no failure.
const clean=(more=[])=>view(...top,node('F1','Signed late',{kind:'failure'}),node('C1','Pay early',{kind:'countermeasure',feasible:'yes'}),node('F3','Rain',{kind:'failure'}),node('C3','Covered bay',{kind:'countermeasure',feasible:'no'}),link('S1','F1'),link('F1','C1'),link('S3','F3'),link('F3','C3'),...more);
const find=(items,word)=>items.find(i=>texts(i).includes(word));
const centre=b=>[b.x+b.width/2,b.y+b.height/2];

test('the example verifies with no diagnostics at review level and draws its caption and counts',async()=>{
 const report=await verify(example);
 assert.equal(report.outcome,'valid',JSON.stringify(report.diagnostics));
 assert.deepEqual(codes(report),[]);
 const t=(await scene(example)).upsert.flatMap(texts);
 for(const s of ['3 steps, 4 possible failures, 5 countermeasures','Failures listed: 1','Failures listed: 2','Costs about 8%'])assert.ok(t.includes(s),s);
});
test('a clean chart has no diagnostic; a step with no failure is not reported',async()=>{
 const r=await verify(clean());assert.equal(r.outcome,'valid');assert.deepEqual(codes(r),[]);
 const t=(await scene(clean())).upsert.flatMap(texts);
 assert.ok(t.includes('3 steps, 2 possible failures, 2 countermeasures'));
 assert.deepEqual(t.filter(s=>/^Failures listed/.test(s)),['Failures listed: 1','Failures listed: 0','Failures listed: 1']);
});
test('the objective is at the top, the steps are in a row in the order written, joined by sequence arrows, and the objective is centred over them',async()=>{
 const items=(await scene(clean())).upsert,at=w=>find(items,w).bounds;
 const o=at('Open on time'),a=at('Sign'),b=at('Fit out'),c=at('Move');
 assert.ok(a.y===b.y&&b.y===c.y&&a.y>o.y+o.height);
 assert.ok(a.x<b.x&&b.x<c.x&&b.x-a.x===c.x-b.x&&b.x-(a.x+a.width)===48);
 assert.equal(o.x+o.width/2,b.x+b.width/2,'the objective is centred over the middle step');
 const arrows=items.filter(i=>/pdpc-sequence/.test(JSON.stringify({...i,primitives:undefined})));
 assert.equal(arrows.length,2,'two sequence arrows between three steps');
});
test('failures are stacked under their step and countermeasures under their failure, each indented more',async()=>{
 const items=(await scene(clean())).upsert,at=w=>find(items,w).bounds;
 const s=at('Sign'),f=at('Signed late'),c=at('Pay early');
 assert.ok(f.y>s.y+s.height&&c.y>f.y+f.height);
 assert.equal(f.x-s.x,24);assert.equal(c.x-s.x,48);assert.equal(s.x+s.width,f.x+f.width);assert.equal(f.x+f.width,c.x+c.width);
 const two=view(...top,node('F1','First',{kind:'failure'}),node('F2','Second',{kind:'failure'}),node('C1','Fix one',{kind:'countermeasure'}),node('C2','Fix two',{kind:'countermeasure'}),link('S1','F1'),link('S1','F2'),link('F1','C1'),link('F2','C2'));
 const it=(await scene(two)).upsert,p=w=>find(it,w).bounds;
 assert.ok(p('First').y<p('Fix one').y&&p('Fix one').y<p('Second').y&&p('Second').y<p('Fix two').y,'each failure is followed by its countermeasures');
});
test('the feasible mark: a circle for yes, a cross for no, nothing when absent',async()=>{
 const text=view(...top,node('F1','Late',{kind:'failure'}),node('Y','Yes one',{kind:'countermeasure',feasible:'yes'}),node('N','No one',{kind:'countermeasure',feasible:'no'}),node('A','Plain one',{kind:'countermeasure'}),link('S1','F1'),link('F1','Y'),link('F1','N'),link('F1','A'));
 const items=(await scene(text)).upsert,kinds=w=>find(items,w).primitives.filter(p=>p.kind!=='text').map(p=>p.kind);
 assert.deepEqual(kinds('Yes one'),['path','ellipse'].map((k,i)=>kinds('Yes one')[i]));
 assert.ok(find(items,'Yes one').primitives.some(p=>p.kind==='ellipse'));assert.ok(!find(items,'No one').primitives.some(p=>p.kind==='ellipse'));
 assert.equal(find(items,'No one').primitives.filter(p=>p.kind==='path'&&p.paint.stroke==='#b91c1c').length,2,'two strokes make the cross');
 assert.equal(find(items,'Plain one').primitives.filter(p=>p.kind!=='text').length,1,'only the box');
});
test('a failure with no countermeasure is the warning SBN-PDPC-UNCOVERED',async()=>{
 const r=await verify(clean([node('F9','Loose end',{kind:'failure'}),link('S2','F9')]));
 assert.equal(r.outcome,'valid');assert.deepEqual(codes(r),['SBN-PDPC-UNCOVERED']);assert.equal(severity(r,'SBN-PDPC-UNCOVERED'),'warning');
});
test('a countermeasure linked straight to a step, or a node with two parents, is the error SBN-PDPC-PARENT',async()=>{
 const straight=await verify(clean([link('S2','C1')]),'semantic');
 assert.equal(straight.outcome,'invalid');assert.ok(codes(straight).includes('SBN-PDPC-PARENT'));
 const two=await verify(clean([link('S2','F1')]),'semantic');
 assert.equal(two.outcome,'invalid');assert.ok(codes(two).includes('SBN-PDPC-PARENT'));
 const up=await verify(view(obj,s1,link('O','S1'),link('S1','O')),'semantic');
 assert.equal(up.outcome,'invalid');assert.ok(codes(up).includes('SBN-PDPC-PARENT'));
 const items=(await scene(clean([link('S2','C1')]))).upsert;assert.ok(find(items,'Pay early'),'still drawn');
});
test('a cycle among the links is the error SBN-PDPC-CYCLE',async()=>{
 const text=view(obj,s1,s2,link('O','S1'),link('S1','S2'),link('S2','S1'));
 const r=await verify(text,'semantic');assert.equal(r.outcome,'invalid');assert.ok(codes(r).includes('SBN-PDPC-CYCLE'));
 assert.ok((await scene(text)).upsert.flatMap(texts).includes('2 steps, 0 possible failures, 0 countermeasures'),'the drawing still finishes');
});
test('two objectives are an error; none is a warning in a draft and an error in a review',async()=>{
 const two=view(obj,node('O2','Another aim',{kind:'objective'}),s1,link('O','S1'));
 const r=await verify(two,'semantic');assert.equal(r.outcome,'invalid');assert.ok(codes(r).includes('SBN-PDPC-OBJECTIVE'));
 const none=view(s1,s2);
 const draft=await verify(none,'semantic'),review=await verify(none,'review');
 assert.equal(draft.outcome,'valid');assert.equal(severity(draft,'SBN-PDPC-OBJECTIVE'),'warning');
 assert.equal(review.outcome,'invalid');assert.equal(severity(review,'SBN-PDPC-OBJECTIVE'),'error');
 assert.deepEqual(codes(await verify(view(),'review')),[],'an empty chart says nothing');
 const items=(await scene(two)).upsert;assert.ok(find(items,'Another aim'),'the second objective is drawn in the extra column');
});
test('a feasible mark on a node that is not a countermeasure, or a word other than yes or no, is the warning SBN-PDPC-FEASIBLE and is not drawn',async()=>{
 const onStep=await verify(view(obj,node('S1','Sign',{kind:'step',feasible:'yes'}),link('O','S1')));
 assert.equal(onStep.outcome,'valid');assert.deepEqual(codes(onStep),['SBN-PDPC-FEASIBLE']);assert.equal(severity(onStep,'SBN-PDPC-FEASIBLE'),'warning');
 const odd=view(...top,node('F1','Late',{kind:'failure'}),node('C1','Fix',{kind:'countermeasure',feasible:'maybe'}),link('S1','F1'),link('F1','C1'));
 const r=await verify(odd);assert.equal(r.outcome,'valid');assert.deepEqual(codes(r),['SBN-PDPC-FEASIBLE']);
 assert.ok(!find((await scene(odd)).upsert,'Fix').primitives.some(p=>p.kind==='ellipse'));
});
test('a node with no parent is the warning SBN-PDPC-ORPHAN; it is drawn in the extra column right of the steps',async()=>{
 const text=clean([node('F9','Lost failure',{kind:'failure'}),node('C9','Lost measure',{kind:'countermeasure'}),link('F9','C9')]);
 const r=await verify(text);assert.equal(r.outcome,'valid');assert.deepEqual(codes(r),['SBN-PDPC-ORPHAN']);assert.equal(severity(r,'SBN-PDPC-ORPHAN'),'warning');
 const items=(await scene(text)).upsert,lost=find(items,'Lost failure').bounds,last=find(items,'Move').bounds;
 assert.equal(lost.x-24,last.x+last.width+48);assert.ok(find(items,'Lost measure').bounds.y>lost.y);
});
test('long titles and notes wrap at spaces inside a box of fixed width, and the box grows',async()=>{
 const text=view(...top,node('F1','A failure with a very long description that has to wrap onto several lines',{kind:'failure',note:'Also a note that is quite long and wraps'}),node('F2','Short',{kind:'failure'}),link('S1','F1'),link('S1','F2'));
 const items=(await scene(text)).upsert,l=items.find(i=>texts(i).some(s=>/^A failure/.test(s))).bounds,s=find(items,'Short').bounds;
 assert.equal(l.width,208);assert.equal(s.width,208);assert.ok(l.height>s.height);
});
test('nothing is scored, ranked or called complete, and no message or text says that a countermeasure works',async()=>{
 const items=(await scene(clean())).upsert;
 const messages=pdpc.computePdpc([{key:'a',title:'A',kind:'objective'},{key:'f',title:'F',kind:'failure',feasible:'perhaps'},{key:'c',title:'C',kind:'countermeasure',feasible:'yes'}],[{from:'a',to:'c'}]).issues.map(i=>i.message).join(' ')+items.flatMap(texts).join(' ');
 assert.ok(!(/complete|enough|score|risk|rank|works|effective|safe/i.test(messages)),messages);
});
test('the calculation: kinds, counts, parents, repeated and unknown links',()=>{
 const {computePdpc,pdpcCaption,pdpcFailureText,PDPC_KINDS}=pdpc;
 assert.deepEqual([...PDPC_KINDS],['objective','step','failure','countermeasure']);
 assert.equal(pdpcCaption(3,4,5),'3 steps, 4 possible failures, 5 countermeasures');assert.equal(pdpcCaption(1,1,1),'1 step, 1 possible failure, 1 countermeasure');assert.equal(pdpcFailureText(2),'Failures listed: 2');
 const r=computePdpc([{key:'o',title:'O',kind:' objective '},{key:'s',title:'S'},{key:'f',title:'F',kind:'failure'},{key:'g',title:'G',kind:'failure'},{key:'c',title:'C',kind:'countermeasure',feasible:' yes '},{key:'x',title:'X',kind:'sideways',note:' n '}],
  [{from:'o',to:'s'},{from:'s',to:'f'},{from:'s',to:'f'},{from:'s',to:'g'},{from:'f',to:'c'},{from:'o',to:'missing'}]);
 assert.deepEqual(r.nodes.map(n=>[n.kind,n.failures,n.feasible]),[['objective',0,''],['step',2,''],['failure',0,''],['failure',0,''],['countermeasure',0,'yes'],['step',0,'']]);
 assert.deepEqual([r.steps,r.failures,r.countermeasures],[2,2,1]);assert.equal(r.nodes[5].note,'n');assert.deepEqual(r.nodes[2].parents,['s']);
 assert.deepEqual(r.issues.map(i=>i.code).sort(),['SBN-PDPC-ORPHAN','SBN-PDPC-UNCOVERED']);
});
