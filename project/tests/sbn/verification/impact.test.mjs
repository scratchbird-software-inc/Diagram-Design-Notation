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
const impact=await import(pathToFileURL(resolve(output,'sbn/packages/profiles/src/impact.js')));
const example=readFileSync('website/examples/basics/175-impact-map.sbnd','utf8');
const source=text=>({entry:'main.sbnd',files:[{id:'main.sbnd',text,revision:'1',encoding:'utf-8',writable:true}]});
const context={checkpoint:async()=>{}};
async function verify(text,level='review'){const r=createRuntime(createCompleteRuntimeOptions());try{return await r.verifier.verifySources(source(text),{scope:{kind:'workarea'},purpose:'design',level});}finally{r.destroy();}}
async function scene(text,id='map'){
 const runtime=createRuntime(createCompleteRuntimeOptions());
 try{
  await runtime.open(source(text));
  const snapshot=runtime.snapshot(),definition=createCompletePresentationPack().registrations.projections.find(p=>p.id===getProfile('impact.map@1').projection);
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
const node=(id,title,x={})=>`    element ${id} as object : ${title}\n${Object.keys(x).length?`        with\n${Object.entries(x).map(([k,v])=>`            metadata.x_impact.${k} ${val(v)}\n`).join('')}`:''}`;
const link=(a,b)=>`    connect ${a} to ${b} as assoc\n`;
const view=(...parts)=>`version sbnd_v1.00\n\nview map as impact.map@1\n    with\n        id "map"\n${parts.join('')}`;
const G=node('G','Fewer missed visits',{kind:'goal',measure:'Missed visits each month'}),A=node('A','Patients',{kind:'actor'}),I=node('I','Remember the visit',{kind:'impact'}),D=node('D','Reminder text',{kind:'deliverable',status:'shipped',evidence:'Pilot: 40 fell to 31'});
const clean=(...more)=>view(G,A,I,D,link('G','A'),link('A','I'),link('I','D'),...more);
const find=(items,word)=>items.find(i=>texts(i).includes(word));

test('the example verifies with no diagnostics at review level and draws its statuses, evidence, margin words and caption',async()=>{
 const report=await verify(example);
 assert.equal(report.outcome,'valid',JSON.stringify(report.diagnostics));
 assert.deepEqual(codes(report),[]);
 const t=(await scene(example)).upsert.flatMap(texts);
 for(const s of ['Goal','Who','How','What','Status: shipped','Status: building','Status: planned','Status: idea','3 actors, 4 impacts, 4 deliverables (1 shipped)'])assert.ok(t.includes(s),s);
 assert.ok(t.some(s=>s.startsWith('Evidence: Pilot in March')),'the evidence is drawn');
 assert.ok(!t.some(s=>/realis/i.test(s)),'no realised mark');
});
test('a clean map has no diagnostic and draws its caption',async()=>{
 const r=await verify(clean());assert.equal(r.outcome,'valid');assert.deepEqual(codes(r),[]);
 assert.ok((await scene(clean())).upsert.flatMap(texts).includes('1 actor, 1 impact, 1 deliverable (1 shipped)'));
});
test('one row for each step down, top aligned, the parent centred over its children, the margin words level with their rows',async()=>{
 const text=view(G,A,node('A2','Doctors',{kind:'actor'}),I,link('G','A'),link('G','A2'),link('A','I'));
 const items=(await scene(text)).upsert,at=w=>find(items,w).bounds;
 const g=at('Fewer missed visits'),a=at('Patients'),a2=at('Doctors'),i=at('Remember the visit');
 assert.equal(a.y,a2.y);assert.ok(a.y>g.y+g.height&&i.y>a.y+a.height);assert.equal(a2.x-a.x,232+24);
 assert.equal(g.x+g.width/2,(a.x+a2.x+a2.width)/2);
 const margin=items.find(x=>texts(x).includes('Who')),runs=margin.primitives.flatMap(p=>p.runs??[]);
 assert.deepEqual(runs.map(r=>r.text),['Goal','Who','How']);assert.ok(runs.every(r=>r.x+30<g.x));
 assert.equal(runs[1].y-runs[0].y,a.y-g.y);
});
test('a deliverable shows its status and evidence as written; evidence is never judged',async()=>{
 const text=view(G,A,I,node('D1','One',{kind:'deliverable',status:'shipped',evidence:'it did not work at all'}),link('G','A'),link('A','I'),link('I','D1'));
 const r=await verify(text);assert.equal(r.outcome,'valid');assert.deepEqual(codes(r),[]);
 const t=texts(find((await scene(text)).upsert,'One'));assert.ok(t.includes('Status: shipped')&&t.includes('Evidence: it did not work at all'));
});
test('a shipped deliverable with no evidence is a warning that does not claim the impact was or was not realised',async()=>{
 const r=await verify(view(G,A,I,node('D1','One',{kind:'deliverable',status:'shipped'}),link('G','A'),link('A','I'),link('I','D1')));
 assert.deepEqual(codes(r),['SBN-IMPACT-EVIDENCE']);assert.equal(severity(r,'SBN-IMPACT-EVIDENCE'),'warning');
 const message=diagnostics(r)[0].message;assert.match(message,/does not claim/);assert.match(message,/no recorded evidence/);
});
test('status words: an unknown word and a status on a non-deliverable are warnings; both are drawn',async()=>{
 const text=view(G,node('A','Patients',{kind:'actor',status:'idea'}),I,node('D1','One',{kind:'deliverable',status:'finished'}),link('G','A'),link('A','I'),link('I','D1'));
 const r=await verify(text);assert.equal(r.outcome,'valid');assert.deepEqual(codes(r),['SBN-IMPACT-STATUS','SBN-IMPACT-STATUS']);
 const t=(await scene(text)).upsert.flatMap(texts);assert.ok(t.includes('Status: idea')&&t.includes('Status: finished'));
 assert.ok(t.includes('1 actor, 1 impact, 1 deliverable (0 shipped)'));
});
test('a goal with no measure is a warning; an actor with no impact and an impact with no deliverable are warnings; an orphan is a warning',async()=>{
 const a=await verify(view(node('G','Goal',{kind:'goal'})));assert.deepEqual(codes(a),['SBN-IMPACT-MEASURE']);assert.equal(severity(a,'SBN-IMPACT-MEASURE'),'warning');
 const b=await verify(view(G,A,link('G','A')));assert.deepEqual(codes(b),['SBN-IMPACT-EMPTY']);
 const c=await verify(view(G,A,I,link('G','A'),link('A','I')));assert.deepEqual(codes(c),['SBN-IMPACT-EMPTY']);
 const d=await verify(clean(node('L','Lost',{kind:'impact'}),node('M','Lost too',{kind:'deliverable'}),link('L','M')));assert.deepEqual(codes(d),['SBN-IMPACT-ORPHAN']);assert.equal(severity(d,'SBN-IMPACT-ORPHAN'),'warning');
});
test('no goal or two goals: a warning in a draft and an error in a review',async()=>{
 for(const text of [view(A),view(G,node('G2','Other',{kind:'goal',measure:'x'}))]){
  const d=await verify(text,'semantic'),r=await verify(text,'review');
  assert.equal(d.outcome,'valid');assert.equal(severity(d,'SBN-IMPACT-GOAL'),'warning');assert.equal(r.outcome,'invalid');assert.equal(severity(r,'SBN-IMPACT-GOAL'),'error');
 }
});
test('a wrong parent kind, two parents and a cycle are errors and the node is still drawn',async()=>{
 const wrong=await verify(clean(link('G','I')),'semantic');assert.equal(wrong.outcome,'invalid');assert.ok(codes(wrong).includes('SBN-IMPACT-PARENT'));
 const two=await verify(clean(node('A2','Other',{kind:'actor'}),link('G','A2'),link('A2','I')),'semantic');assert.equal(two.outcome,'invalid');assert.ok(codes(two).includes('SBN-IMPACT-PARENT'));
 const up=await verify(clean(link('A','G')),'semantic');assert.ok(codes(up).includes('SBN-IMPACT-PARENT'));
 const cyc=clean(node('I2','Second',{kind:'impact'}),link('A','I2'),link('I2','A'));
 const c=await verify(cyc,'semantic');assert.equal(c.outcome,'invalid');assert.ok(codes(c).includes('SBN-IMPACT-CYCLE'));
 assert.ok(find((await scene(cyc)).upsert,'Second'));
});
test('an unknown kind is always an error; a missing kind is a warning in a draft and an error in a review; both are drawn plain',async()=>{
 const unknown=view(G,node('R','Odd',{kind:'idea'}),link('G','R'));
 for(const level of ['semantic','review']){const r=await verify(unknown,level);assert.equal(r.outcome,'invalid');assert.equal(severity(r,'SBN-IMPACT-KIND'),'error');}
 const missing=view(G,node('R','Plain',{note:'x'}),link('G','R'));
 const d=await verify(missing,'semantic'),r=await verify(missing,'review');
 assert.equal(d.outcome,'valid');assert.equal(severity(d,'SBN-IMPACT-KIND'),'warning');assert.equal(r.outcome,'invalid');
 assert.ok(!texts(find((await scene(missing)).upsert,'Plain')).includes('Actor'));
});
test('every authored text is drawn, and a card widens for a long word',async()=>{
 const word='Interoperability-requirements-between-the-pharmacy-management-systems';
 const text=view(G,node('R',word,{kind:'actor',owner:'Ann',note:'n',measure:'m',evidence:'e'}),link('G','R'));
 const t=(await scene(text)).upsert,r=t.find(i=>texts(i).includes(word));
 for(const s of ['Owner: Ann','Measure: m','Evidence: e','n'])assert.ok(texts(r).includes(s),s);assert.ok(r.bounds.width>232);
});
test('nothing is scored or counted as realised: no such word in a message or a drawn text',async()=>{
 const items=(await scene(clean())).upsert;
 const found=impact.computeImpact([{key:'a',title:'A',kind:'goal'},{key:'c',title:'C',kind:'sideways'},{key:'d',title:'D',kind:'deliverable',status:'shipped'}],[{from:'a',to:'c'}]).issues;
 const messages=found.map(i=>i.message).join(' ')+items.flatMap(texts).filter(s=>!s.startsWith('Evidence')).join(' ');
 assert.ok(!(/score|rank|priorit|proved|achieved|success|best/i.test(messages)),messages);
 assert.ok(!/(?<!not |no longer )\brealised\b(?! or)/i.test(found.map(i=>i.message).join(' ').replace(/was or was not realised/g,'')),'a message claims realisation');
});
test('the calculation: kinds, counts, tree parent, cycle-closing link',()=>{
 const {computeImpact,impactCaption,IMPACT_KINDS}=impact;
 assert.deepEqual([...IMPACT_KINDS],['goal','actor','impact','deliverable']);
 assert.equal(impactCaption(3,4,5,2),'3 actors, 4 impacts, 5 deliverables (2 shipped)');
 const r=computeImpact([{key:'g',title:'G',kind:' goal ',measure:'m'},{key:'a',title:'A',kind:'actor'},{key:'i',title:'I',kind:'impact'},{key:'d',title:'D',kind:'deliverable',status:' shipped '}],[{from:'g',to:'a'},{from:'a',to:'i'},{from:'i',to:'a'},{from:'g',to:'i'},{from:'g',to:'missing'}]);
 assert.deepEqual(r.nodes.map(n=>[n.parent,n.depth]),[[undefined,0],['g',1],['a',2],[undefined,0]]);
 assert.deepEqual([r.actors,r.impacts,r.deliverables,r.shipped],[1,1,1,1]);
 assert.ok(r.issues.some(i=>i.code==='SBN-IMPACT-CYCLE'));assert.ok(r.issues.some(i=>i.code==='SBN-IMPACT-PARENT'));assert.ok(r.issues.some(i=>i.code==='SBN-IMPACT-EVIDENCE'));
});
