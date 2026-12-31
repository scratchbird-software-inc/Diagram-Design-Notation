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
const whys=await import(pathToFileURL(resolve(output,'sbn/packages/profiles/src/whys.js')));
const example=readFileSync('website/examples/basics/159-whys-tree.sbnd','utf8');
const source=text=>({entry:'main.sbnd',files:[{id:'main.sbnd',text,revision:'1',encoding:'utf-8',writable:true}]});
const context={checkpoint:async()=>{}};
async function verify(text,level='review'){const r=createRuntime(createCompleteRuntimeOptions());try{return await r.verifier.verifySources(source(text),{scope:{kind:'workarea'},purpose:'design',level});}finally{r.destroy();}}
async function scene(text,id='tree'){
 const runtime=createRuntime(createCompleteRuntimeOptions());
 try{
  await runtime.open(source(text));
  const snapshot=runtime.snapshot(),definition=createCompletePresentationPack().registrations.projections.find(p=>p.id===getProfile('whys.tree@1').projection);
  const input={snapshot,scope:{kind:'view',target:{file:'main.sbnd',id}},resolvedProperties:{},fontGeneration:'f',styleGeneration:'s'};
  const requests=await definition.measure(input,context);
  return await definition.project(input,{revision:snapshot.revision,versions:snapshot.versions,fingerprint:snapshot.semanticFingerprint,fontGeneration:'f',coverage:snapshot.coverage,measurements:Object.fromEntries(requests.map(r=>[r.id,{width:r.text.length*9}]))},context);
 }finally{runtime.destroy();}
}
const texts=item=>(item.primitives??[]).filter(p=>p.kind==='text').flatMap(p=>p.runs.map(r=>r.text));
const diagnostics=report=>report.diagnostics.filter(d=>d.severity!=='info');
const codes=report=>diagnostics(report).map(d=>d.code);
const node=(id,title,o={})=>`    element ${id} as object : ${title}\n${Object.keys(o).length?`        with\n${Object.entries(o).map(([k,v])=>`            metadata.x_whys.${k} ${['owner','note'].includes(k)?JSON.stringify(v):v}\n`).join('')}`:''}`;
const link=(a,b)=>`    connect ${a} to ${b} as assoc\n`;
const view=(...parts)=>`version sbnd_v1.00\n\nview tree as whys.tree@1\n    with\n        id "tree"\n${parts.join('')}`;
// A clean tree: a problem, two competing whys (one supported with evidence), and an action under the supported one.
const clean=(more=[])=>view(node('P','Late',{kind:'problem'}),node('A','Loading',{kind:'why',status:'supported'}),node('B','Drivers',{kind:'why'}),node('E','Log',{kind:'evidence'}),node('X','Sort',{kind:'action',owner:'Omar'}),link('P','A'),link('P','B'),link('A','E'),link('A','X'),...more);
const find=(items,word)=>items.find(i=>texts(i).includes(word));

test('the example verifies with no diagnostics at review level and draws the caption',async()=>{
 const report=await verify(example);
 assert.equal(report.outcome,'valid',JSON.stringify(report.diagnostics));
 assert.deepEqual(codes(report),[]);
 const t=(await scene(example)).upsert.flatMap(texts);
 for(const s of ['Deepest level: 4 · 2 supported · 1 rejected','Owner: Omar','1','2','3','4','?'])assert.ok(t.includes(s),s);
});
test('a clean tree has no diagnostic and no warning',async()=>{
 const r=await verify(clean());assert.equal(r.outcome,'valid');assert.deepEqual(codes(r),[]);
});
test('the levels count the whys from the problem; evidence and actions have none; the caption gives the deepest level and the two counts',async()=>{
 const items=(await scene(clean())).upsert,all=items.flatMap(texts);
 assert.ok(all.includes('Deepest level: 1 · 1 supported · 0 rejected'));
 assert.equal(all.filter(s=>s==='1').length,2,'two whys at level 1 and no badge on evidence or action');
 const deep=view(node('P','Problem',{kind:'problem'}),node('A','One',{kind:'why'}),node('B','Two',{kind:'why'}),node('C','Three',{kind:'why'}),link('P','A'),link('A','B'),link('B','C'));
 assert.ok((await scene(deep)).upsert.flatMap(texts).includes('Deepest level: 3 · 0 supported · 0 rejected'));
});
test('a chain of seven levels is allowed: no diagnostic, the caption says 7',async()=>{
 const names=['One','Two','Three','Four','Five','Six','Seven'];
 const text=view(node('P','Problem',{kind:'problem'}),...names.map((n,i)=>node('W'+i,n,{kind:'why'})),link('P','W0'),...names.slice(1).map((_,i)=>link('W'+i,'W'+(i+1))));
 const r=await verify(text);assert.equal(r.outcome,'valid');assert.deepEqual(codes(r),[]);
 assert.ok((await scene(text)).upsert.flatMap(texts).includes('Deepest level: 7 · 0 supported · 0 rejected'));
});
test('the tree runs from left to right: a child is right of its parent; parents are centred on their children; evidence is narrower than a why',async()=>{
 const items=(await scene(clean())).upsert,at=w=>find(items,w).bounds;
 const p=at('Late'),a=at('Loading'),b=at('Drivers'),e=at('Log'),x=at('Sort');
 assert.ok(a.x>p.x+p.width&&b.x===a.x&&e.x>a.x+a.width&&x.x===e.x);
 assert.equal(p.y+p.height/2,(a.y+a.height/2+b.y+b.height/2)/2,'the problem is centred on its two children');
 assert.ok(e.width<a.width&&a.width===p.width&&e.x===x.x);
});
test('a rejected why has a cross, a struck title and a grey, red outline; supported has a tick; proposed has neither',async()=>{
 const text=view(node('P','Problem',{kind:'problem'}),node('A','Accepted',{kind:'why',status:'supported'}),node('B','Dropped',{kind:'why',status:'rejected'}),node('C','Open',{kind:'why',status:'proposed'}),node('D','Default',{kind:'why'}),node('E','Proof',{kind:'evidence'}),link('P','A'),link('P','B'),link('P','C'),link('P','D'),link('A','E'));
 const items=(await scene(text)).upsert;
 const strokes=w=>find(items,w).primitives.filter(q=>q.kind!=='text'),lines=w=>strokes(w).filter(q=>q.kind==='path'||q.kind==='line'||q.kind==='polyline');
 const struck=w=>find(items,w).primitives.some(q=>q.kind==='text'&&JSON.stringify(q).includes('line-through'));
 assert.ok(struck('Dropped'));assert.ok(!struck('Accepted')&&!struck('Open')&&!struck('Default'));
 const green=w=>JSON.stringify(find(items,w).primitives).includes('#15803d'),red=w=>JSON.stringify(find(items,w).primitives).includes('#b91c1c');
 assert.ok(green('Accepted')&&!red('Accepted'));assert.ok(red('Dropped')&&!green('Dropped'));assert.ok(!green('Open')&&!red('Open')&&!green('Default'));
 assert.ok(lines('Accepted').length>0&&lines('Dropped').length>0);
});
test('an owner is drawn on an action only; a note is drawn on any node',async()=>{
 const text=view(node('P','Problem',{kind:'problem',note:'Seen last week'}),node('A','Cause',{kind:'why',status:'supported',owner:'Ana',note:'Checked twice'}),node('E','Proof',{kind:'evidence'}),node('X','Fix it',{kind:'action',owner:'Omar'}),link('P','A'),link('A','E'),link('A','X'));
 const t=(await scene(text)).upsert.flatMap(texts);
 assert.ok(t.includes('Owner: Omar'));assert.ok(!t.includes('Owner: Ana'));assert.ok(t.includes('Seen last week')&&t.includes('Checked twice'));
});
test('two or more problems are the error SBN-WHYS-PROBLEM; none is a warning in a draft and an error in a review',async()=>{
 const two=view(node('P','One',{kind:'problem'}),node('Q','Two',{kind:'problem'}));
 const r=await verify(two,'semantic');assert.equal(r.outcome,'invalid');assert.deepEqual(codes(r),['SBN-WHYS-PROBLEM']);
 const none=view(node('A','Why',{kind:'why'}),node('B','Why too',{kind:'why'}),link('A','B'));
 const draft=await verify(none,'semantic'),review=await verify(none,'review');
 assert.equal(draft.outcome,'valid');assert.ok(codes(draft).includes('SBN-WHYS-PROBLEM'));assert.equal(diagnostics(draft).find(d=>d.code==='SBN-WHYS-PROBLEM').severity,'warning');
 assert.equal(review.outcome,'invalid');assert.equal(diagnostics(review).find(d=>d.code==='SBN-WHYS-PROBLEM').severity,'error');
 assert.deepEqual(codes(await verify(view(),'review')),[],'an empty tree says nothing');
});
test('a cycle among the links is the error SBN-WHYS-CYCLE; the nodes in it have no level and the drawing still finishes',async()=>{
 const text=view(node('P','Problem',{kind:'problem'}),node('A','Round',{kind:'why'}),node('B','And round',{kind:'why'}),link('P','A'),link('A','B'),link('B','A'));
 const r=await verify(text,'semantic');assert.equal(r.outcome,'invalid');assert.ok(codes(r).includes('SBN-WHYS-CYCLE'));
 const text2=view(node('P','Problem',{kind:'problem'}),node('A','Out',{kind:'why'}),node('B','Round',{kind:'why'}),node('C','And round',{kind:'why'}),link('P','A'),link('B','C'),link('C','B'));
 const items=(await scene(text2)).upsert,all=items.flatMap(texts);
 assert.ok(all.includes('–'),'a dash for a why with no level');assert.ok(all.includes('Deepest level: 1 · 0 supported · 0 rejected'));
});
test('a node with two parents, or a problem with a parent, is the error SBN-WHYS-PARENT; a node with no parent is a draft warning and a review error',async()=>{
 const two=clean([link('B','E')]);
 const r=await verify(two,'semantic');assert.equal(r.outcome,'invalid');assert.ok(codes(r).includes('SBN-WHYS-PARENT'));
 const down=view(node('P','Problem',{kind:'problem'}),node('A','Why',{kind:'why'}),link('P','A'),link('A','P'));
 const d=await verify(down,'semantic');assert.equal(d.outcome,'invalid');assert.ok(codes(d).includes('SBN-WHYS-PARENT'));
 const orphan=clean([node('O','Loose why',{kind:'why'})]);
 const draft=await verify(orphan,'semantic'),review=await verify(orphan,'review');
 assert.equal(draft.outcome,'valid');assert.equal(diagnostics(draft).find(d=>d.code==='SBN-WHYS-PARENT').severity,'warning');
 assert.equal(review.outcome,'invalid');assert.equal(diagnostics(review).find(d=>d.code==='SBN-WHYS-PARENT').severity,'error');
 const twice=clean([link('P','A')]);assert.deepEqual(codes(await verify(twice)),[],'a repeated link is one parent');
});
test('a supported why with no evidence is the warning SBN-WHYS-EVIDENCE; evidence under another why does not count',async()=>{
 const text=view(node('P','Problem',{kind:'problem'}),node('A','Supported',{kind:'why',status:'supported'}),link('P','A'));
 const r=await verify(text);assert.equal(r.outcome,'valid');assert.deepEqual(codes(r),['SBN-WHYS-EVIDENCE']);assert.equal(diagnostics(r).find(d=>d.code==='SBN-WHYS-EVIDENCE').severity,'warning');
 const other=view(node('P','Problem',{kind:'problem'}),node('A','Supported',{kind:'why',status:'supported'}),node('B','Open',{kind:'why'}),node('E','Proof',{kind:'evidence'}),link('P','A'),link('P','B'),link('B','E'));
 assert.deepEqual(codes(await verify(other)),['SBN-WHYS-EVIDENCE']);
 const proposed=view(node('P','Problem',{kind:'problem'}),node('A','Open',{kind:'why'}),link('P','A'));assert.deepEqual(codes(await verify(proposed)),[]);
});
test('an action whose parent is not a supported why is the warning SBN-WHYS-ACTION',async()=>{
 for(const parent of [node('A','Open',{kind:'why'}),node('A','Dropped',{kind:'why',status:'rejected'}),node('A','Proof',{kind:'evidence'})]){
  const text=view(node('P','Problem',{kind:'problem'}),parent,node('X','Do it',{kind:'action'}),link('P','A'),link('A','X'));
  const r=await verify(text);assert.equal(r.outcome,'valid');assert.ok(codes(r).includes('SBN-WHYS-ACTION'),parent);assert.equal(diagnostics(r).find(d=>d.code==='SBN-WHYS-ACTION').severity,'warning');
 }
 assert.ok(!codes(await verify(clean())).includes('SBN-WHYS-ACTION'));
});
test('a status on a node that is not a why is the warning SBN-WHYS-STATUS; it is not drawn',async()=>{
 const text=view(node('P','Problem',{kind:'problem',status:'rejected'}),node('A','Why',{kind:'why'}),node('E','Proof',{kind:'evidence',status:'supported'}),link('P','A'),link('A','E'));
 const r=await verify(text);assert.equal(r.outcome,'valid');assert.equal(codes(r).filter(c=>c==='SBN-WHYS-STATUS').length,2);assert.equal(diagnostics(r).find(d=>d.code==='SBN-WHYS-STATUS').severity,'warning');
 const items=(await scene(text)).upsert;assert.ok(!JSON.stringify(find(items,'Proof').primitives).includes('#15803d'));
 assert.ok((await scene(text)).upsert.flatMap(texts).includes('Deepest level: 1 · 0 supported · 0 rejected'));
});
test('there is no diagnostic about depth, and no text says that five levels are required or that the last answer is the root cause',async()=>{
 const names=Array.from({length:12},(_,i)=>'Level '+(i+1));
 const text=view(node('P','Problem',{kind:'problem'}),...names.map((n,i)=>node('W'+i,n,{kind:'why'})),link('P','W0'),...names.slice(1).map((_,i)=>link('W'+i,'W'+(i+1))));
 assert.deepEqual(codes(await verify(text)),[]);
 assert.ok(!(/root cause|five/i.test((await scene(text)).upsert.flatMap(texts).join(' '))));
 const messages=whys.computeWhys([{key:'a',title:'A',kind:'problem'},{key:'b',title:'B',kind:'why',status:'supported'},{key:'c',title:'C',kind:'action'},{key:'d',title:'D',kind:'evidence',status:'rejected'}],[{from:'a',to:'b'},{from:'b',to:'c'},{from:'a',to:'d'},{from:'a',to:'b'}]).issues.map(i=>i.message).join(' ');
 assert.ok(!(/root cause|five|\blevels?\b/i.test(messages)),messages);
});
test('a kind or status outside the lists is an error of the schema; a node with no kind is a why',async()=>{
 for(const bad of [view(node('P','Problem',{kind:'cause'})),view(node('P','Problem',{kind:'problem'}),node('A','Why',{kind:'why',status:'maybe'}),link('P','A'))]){const r=await verify(bad,'semantic');assert.equal(r.outcome,'invalid',JSON.stringify(r.diagnostics));}
 const text=view(node('P','Problem',{kind:'problem'}),node('A','Bare'),link('P','A'));
 assert.deepEqual(codes(await verify(text)),[]);assert.ok((await scene(text)).upsert.flatMap(texts).includes('Deepest level: 1 · 0 supported · 0 rejected'));
});
test('the calculation: levels count whys only, the first way found is kept, repeated links count once',()=>{
 const {computeWhys,whysCaption,WHYS_KINDS,WHYS_STATUSES}=whys;
 assert.deepEqual([...WHYS_KINDS],['problem','why','evidence','action']);assert.deepEqual([...WHYS_STATUSES],['proposed','supported','rejected']);
 assert.equal(whysCaption(3,2,1),'Deepest level: 3 · 2 supported · 1 rejected');
 const r=computeWhys([{key:'p',title:'P',kind:' problem '},{key:'a',title:'A',kind:'why',status:' supported '},{key:'e',title:'E',kind:'evidence'},{key:'b',title:'B',kind:'why'},{key:'c',title:'C'},{key:'z',title:'Z',kind:'sideways'}],
  [{from:'p',to:'a'},{from:'a',to:'e'},{from:'e',to:'b'},{from:'b',to:'c'},{from:'p',to:'a'},{from:'a',to:'a'},{from:'p',to:'missing'}]);
 assert.deepEqual(r.nodes.map(n=>[n.kind,n.level,n.status]),[['problem',0,''],['why',1,'supported'],['evidence',0,''],['why',2,'proposed'],['why',3,'proposed'],['why',0,'proposed']]);
 assert.equal(r.deepest,3);assert.equal(r.supported,1);assert.equal(r.rejected,0);assert.deepEqual(r.nodes[1].parents,['p']);
 assert.deepEqual(r.issues.map(i=>i.code),['SBN-WHYS-PARENT']);assert.equal(r.issues[0].key,'z');assert.equal(r.issues[0].incomplete,true);
});
