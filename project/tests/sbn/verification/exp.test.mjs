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
const exp=await import(pathToFileURL(resolve(output,'sbn/packages/profiles/src/exp.js')));
const example=readFileSync('website/examples/basics/176-experiment-record.sbnd','utf8');
const source=text=>({entry:'main.sbnd',files:[{id:'main.sbnd',text,revision:'1',encoding:'utf-8',writable:true}]});
const context={checkpoint:async()=>{}};
async function verify(text,level='review'){const r=createRuntime(createCompleteRuntimeOptions());try{return await r.verifier.verifySources(source(text),{scope:{kind:'workarea'},purpose:'design',level});}finally{r.destroy();}}
async function scene(text,id='record'){
 const runtime=createRuntime(createCompleteRuntimeOptions());
 try{
  await runtime.open(source(text));
  const snapshot=runtime.snapshot(),definition=createCompletePresentationPack().registrations.projections.find(p=>p.id===getProfile('exp.record@1').projection);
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
const node=(id,title,x={})=>`    element ${id} as object : ${title}\n${Object.keys(x).length?`        with\n${Object.entries(x).map(([k,v])=>`            metadata.x_exp.${k} ${val(v)}\n`).join('')}`:''}`;
const link=(a,b)=>`    connect ${a} to ${b} as assoc\n`;
const view=(...parts)=>`version sbnd_v1.00\n\nview record as exp.record@1\n    with\n        id "record"\n${parts.join('')}`;
const H=node('H','Texts cut missed visits',{kind:'hypothesis'}),E=node('E','Text one clinic',{kind:'experiment'}),C=node('C','Fewer missed visits',{kind:'criterion'}),O=node('O','Clinic A missed 31',{kind:'observation'});
const clean=(...more)=>view(H,E,C,O,link('H','E'),link('E','C'),link('E','O'),...more);
const find=(items,word)=>items.find(i=>texts(i).includes(word));

test('the example verifies with no diagnostics at review level and draws its decision, reasons, statuses and caption',async()=>{
 const report=await verify(example);
 assert.equal(report.outcome,'valid',JSON.stringify(report.diagnostics));
 assert.deepEqual(codes(report),[]);
 const t=(await scene(example)).upsert.flatMap(texts);
 for(const s of ['Decision: accept','Status: done','Status: running','Status: planned','Date: March','Source: Booking system','2 hypotheses, 3 experiments, 3 criteria, 2 observations'])assert.ok(t.includes(s),s);
 assert.ok(t.some(s=>s.startsWith('Reason: Both clinics')),'the reason is drawn');
});
test('a clean record has no diagnostic and draws its caption',async()=>{
 const r=await verify(clean());assert.equal(r.outcome,'valid');assert.deepEqual(codes(r),[]);
 assert.ok((await scene(clean())).upsert.flatMap(texts).includes('1 hypothesis, 1 experiment, 1 criterion, 1 observation'));
});
test('one row for each step down, top aligned, the parent centred over its children, several hypotheses side by side',async()=>{
 const text=view(H,node('H2','Other',{kind:'hypothesis'}),E,node('E2','Second test',{kind:'experiment'}),C,link('H','E'),link('H','E2'),link('E','C'));
 const items=(await scene(text)).upsert,at=w=>find(items,w).bounds;
 const h=at('Texts cut missed visits'),h2=at('Other'),e=at('Text one clinic'),e2=at('Second test'),c=at('Fewer missed visits');
 assert.equal(e.y,e2.y);assert.ok(e.y>h.y+h.height&&c.y>e.y+e.height);assert.equal(e2.x-e.x,232+24);
 assert.equal(h.x+h.width/2,(e.x+e2.x+e2.width)/2);assert.equal(h.y,h2.y);assert.ok(h2.x>e2.x+e2.width||h2.x<h.x);
});
test('a decision is a badge with the word as written and the reason beneath; nothing is judged',async()=>{
 const text=view(node('H','Texts help',{kind:'hypothesis',decision:'reject',reason:'it did not work at all'}),E,C,O,link('H','E'),link('E','C'),link('E','O'));
 const r=await verify(text);assert.equal(r.outcome,'valid');assert.deepEqual(codes(r),[]);
 const t=texts(find((await scene(text)).upsert,'Texts help'));assert.ok(t.includes('Decision: reject')&&t.includes('Reason: it did not work at all'));
});
test('a decision with no observation is a warning that does not judge it; a decision with no reason is a warning',async()=>{
 const base=(h,...more)=>view(node('H','One',h),E,C,link('H','E'),link('E','C'),...more);
 const a=await verify(base({kind:'hypothesis',decision:'accept',reason:'because'}));assert.deepEqual(codes(a),['SBN-EXP-OBSERVATION']);assert.equal(severity(a,'SBN-EXP-OBSERVATION'),'warning');
 const m=diagnostics(a)[0].message;assert.match(m,/without any observation/);assert.match(m,/does not judge/);
 const b=await verify(base({kind:'hypothesis',decision:'inconclusive'},O,link('E','O')));assert.deepEqual(codes(b),['SBN-EXP-REASON']);assert.equal(severity(b,'SBN-EXP-REASON'),'warning');
 const ok=await verify(base({kind:'hypothesis'}));assert.deepEqual(codes(ok),[]);
});
test('a decision word other than accept, reject or inconclusive is an error and is drawn; a decision on another kind is a warning',async()=>{
 const text=view(node('H','One',{kind:'hypothesis',decision:'maybe',reason:'r'}),node('E','Two',{kind:'experiment',decision:'accept'}),C,O,link('H','E'),link('E','C'),link('E','O'));
 const r=await verify(text,'semantic');assert.equal(r.outcome,'invalid');
 assert.deepEqual(diagnostics(r).filter(d=>d.code==='SBN-EXP-DECISION').map(d=>d.severity).sort(),['error','warning']);
 assert.ok((await scene(text)).upsert.flatMap(texts).includes('Decision: maybe'));
});
test('status words: an unknown word and a status on a non-experiment are warnings; both are drawn',async()=>{
 const text=view(node('H','One',{kind:'hypothesis',status:'done'}),node('E','Two',{kind:'experiment',status:'finished'}),C,O,link('H','E'),link('E','C'),link('E','O'));
 const r=await verify(text);assert.equal(r.outcome,'valid');assert.deepEqual(codes(r),['SBN-EXP-STATUS','SBN-EXP-STATUS']);
 const t=(await scene(text)).upsert.flatMap(texts);assert.ok(t.includes('Status: done')&&t.includes('Status: finished'));
});
test('an experiment with no criterion and a hypothesis with no experiment are warnings; an orphan is a warning',async()=>{
 const a=await verify(view(H,E,link('H','E')));assert.deepEqual(codes(a),['SBN-EXP-CRITERION']);assert.match(diagnostics(a)[0].message,/No success criterion written/);
 const b=await verify(view(H));assert.deepEqual(codes(b),['SBN-EXP-EMPTY']);assert.equal(severity(b,'SBN-EXP-EMPTY'),'warning');
 const c=await verify(clean(node('L','Lost',{kind:'observation'})));assert.deepEqual(codes(c),['SBN-EXP-ORPHAN']);assert.equal(severity(c,'SBN-EXP-ORPHAN'),'warning');
});
test('a wrong parent kind, two parents and a cycle are errors and the node is still drawn',async()=>{
 const wrong=await verify(clean(link('H','O')),'semantic');assert.equal(wrong.outcome,'invalid');assert.ok(codes(wrong).includes('SBN-EXP-PARENT'));
 const two=await verify(clean(node('E2','Other',{kind:'experiment'}),node('H2','Other hypothesis',{kind:'hypothesis'}),link('H2','E2'),link('E2','O')),'semantic');assert.equal(two.outcome,'invalid');assert.ok(codes(two).includes('SBN-EXP-PARENT'));
 const up=await verify(clean(link('E','H')),'semantic');assert.ok(codes(up).includes('SBN-EXP-PARENT'));
 const cyc=clean(node('E2','Second',{kind:'experiment'}),link('H','E2'),link('E2','E'),link('E','E2'));
 const c=await verify(cyc,'semantic');assert.equal(c.outcome,'invalid');assert.ok(codes(c).includes('SBN-EXP-CYCLE'));
 assert.ok(find((await scene(cyc)).upsert,'Second'));
});
test('an unknown kind is always an error; a missing kind is a warning in a draft and an error in a review; both are drawn plain',async()=>{
 const unknown=view(H,node('R','Odd',{kind:'idea'}),link('H','R'));
 for(const level of ['semantic','review']){const r=await verify(unknown,level);assert.equal(r.outcome,'invalid');assert.equal(severity(r,'SBN-EXP-KIND'),'error');}
 const missing=view(H,node('R','Plain',{note:'x'}),link('H','R'));
 const d=await verify(missing,'semantic'),r=await verify(missing,'review');
 assert.equal(d.outcome,'valid');assert.equal(severity(d,'SBN-EXP-KIND'),'warning');assert.equal(r.outcome,'invalid');
 assert.ok(!texts(find((await scene(missing)).upsert,'Plain')).includes('Experiment'));
});
test('every authored text is drawn, and a card widens for a long word',async()=>{
 const word='Interoperability-requirements-between-the-pharmacy-management-systems';
 const text=view(H,node('R',word,{kind:'experiment',owner:'Ann',note:'n',method:'m',date:'d',source:'s',reason:'r',status:'done'}),link('H','R'));
 const t=(await scene(text)).upsert,r=t.find(i=>texts(i).includes(word));
 for(const s of ['Owner: Ann','Method: m','Date: d','Source: s','Reason: r','Status: done','n'])assert.ok(texts(r).includes(s),s);assert.ok(r.bounds.width>232);
});
test('nothing is decided or proved: no such word in a message or a drawn text',async()=>{
 const items=(await scene(clean())).upsert;
 const found=exp.computeExp([{key:'a',title:'A',kind:'hypothesis',decision:'accept'},{key:'c',title:'C',kind:'sideways'},{key:'d',title:'D',kind:'experiment'}],[{from:'a',to:'d'}]).issues;
 const messages=found.map(i=>i.message).join(' ')+items.flatMap(texts).join(' ');
 assert.ok(!(/score|rank|priorit|proved|proof|significan|supported|confirmed|causal/i.test(messages)),messages);
 assert.ok(!/(?<!not )\bjudge\b/i.test(found.map(i=>i.message).join(' ').replace(/does not judge( the decision)?/g,'')),'a message judges');
});
test('the calculation: kinds, counts, tree parent, cycle-closing link',()=>{
 const {computeExp,expCaption,EXP_KINDS}=exp;
 assert.deepEqual([...EXP_KINDS],['hypothesis','experiment','criterion','observation']);
 assert.equal(expCaption(2,3,4,5),'2 hypotheses, 3 experiments, 4 criteria, 5 observations');
 const r=computeExp([{key:'h',title:'H',kind:' hypothesis '},{key:'e',title:'E',kind:'experiment'},{key:'c',title:'C',kind:'criterion'},{key:'o',title:'O',kind:'observation'}],[{from:'h',to:'e'},{from:'e',to:'c'},{from:'c',to:'e'},{from:'e',to:'o'},{from:'h',to:'c'},{from:'h',to:'missing'}]);
 assert.deepEqual(r.nodes.map(n=>[n.parent,n.depth]),[[undefined,0],['h',1],['e',2],['e',2]]);
 assert.deepEqual([r.hypotheses,r.experiments,r.criteria,r.observations],[1,1,1,1]);
 assert.ok(r.issues.some(i=>i.code==='SBN-EXP-CYCLE'));assert.ok(r.issues.some(i=>i.code==='SBN-EXP-PARENT'));
});
