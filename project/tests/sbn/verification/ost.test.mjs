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
const ost=await import(pathToFileURL(resolve(output,'sbn/packages/profiles/src/ost.js')));
const example=readFileSync('website/examples/basics/174-opportunity-tree.sbnd','utf8');
const source=text=>({entry:'main.sbnd',files:[{id:'main.sbnd',text,revision:'1',encoding:'utf-8',writable:true}]});
const context={checkpoint:async()=>{}};
async function verify(text,level='review'){const r=createRuntime(createCompleteRuntimeOptions());try{return await r.verifier.verifySources(source(text),{scope:{kind:'workarea'},purpose:'design',level});}finally{r.destroy();}}
async function scene(text,id='tree'){
 const runtime=createRuntime(createCompleteRuntimeOptions());
 try{
  await runtime.open(source(text));
  const snapshot=runtime.snapshot(),definition=createCompletePresentationPack().registrations.projections.find(p=>p.id===getProfile('ost.tree@1').projection);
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
const node=(id,title,x={})=>`    element ${id} as object : ${title}\n${Object.keys(x).length?`        with\n${Object.entries(x).map(([k,v])=>`            metadata.x_ost.${k} ${val(v)}\n`).join('')}`:''}`;
const link=(a,b)=>`    connect ${a} to ${b} as assoc\n`;
const view=(...parts)=>`version sbnd_v1.00\n\nview tree as ost.tree@1\n    with\n        id "tree"\n${parts.join('')}`;
const O=node('O','Borrow more',{kind:'outcome'}),P=node('P','Forget dates',{kind:'opportunity',evidence:'customer',source:'Interview 4'}),S=node('S','Text a reminder',{kind:'solution'}),A=node('A','Texts get read',{kind:'assumption'}),T=node('T','Send 50',{kind:'test',status:'done',result:'31 opened'});
const clean=(...more)=>view(O,P,S,A,T,link('O','P'),link('P','S'),link('S','A'),link('A','T'),...more);
const find=(items,word)=>items.find(i=>texts(i).includes(word));

test('the example verifies with no diagnostics at review level and draws its tags, status, result and caption',async()=>{
 const report=await verify(example);
 assert.equal(report.outcome,'valid',JSON.stringify(report.diagnostics));
 assert.deepEqual(codes(report),[]);
 const t=(await scene(example)).upsert.flatMap(texts);
 for(const s of ['customer','inferred','Status: done','4 opportunities, 3 solutions, 3 assumptions, 3 tests (1 done)','Source: Interview 4'])assert.ok(t.includes(s),s);
 assert.ok(t.some(s=>s.startsWith('Result: 31')),'the result is drawn');
});
test('a clean tree has no diagnostic and draws its caption',async()=>{
 const r=await verify(clean());assert.equal(r.outcome,'valid');assert.deepEqual(codes(r),[]);
 assert.ok((await scene(clean())).upsert.flatMap(texts).includes('1 opportunity, 1 solution, 1 assumption, 1 test (1 done)'));
});
test('one row for each step down, top aligned, the parent centred over its children',async()=>{
 const text=view(O,P,node('P2','Slow login',{kind:'opportunity'}),S,link('O','P'),link('O','P2'),link('P','S'));
 const items=(await scene(text)).upsert,at=w=>find(items,w).bounds;
 const o=at('Borrow more'),p=at('Forget dates'),p2=at('Slow login'),s=at('Text a reminder');
 assert.equal(p.y,p2.y);assert.ok(p.y>o.y+o.height&&s.y>p.y+p.height);assert.equal(p2.x-p.x,232+24);
 assert.equal(o.x+o.width/2,(p.x+p2.x+p2.width)/2);
});
test('evidence: customer is solid with a tag, inferred is dashed with a tag, none has neither; an unknown word is a warning and is written out',async()=>{
 const text=view(O,node('A1','One',{kind:'opportunity',evidence:'customer',source:'x'}),node('A2','Two',{kind:'opportunity',evidence:'inferred'}),node('A3','Three',{kind:'opportunity'}),node('A4','Four',{kind:'opportunity',evidence:'validated'}),link('O','A1'),link('O','A2'),link('O','A3'),link('O','A4'));
 const items=(await scene(text)).upsert,dash=w=>find(items,w).primitives[0].paint['stroke-dasharray'];
 assert.equal(dash('Two'),'6 4');assert.equal(dash('One'),undefined);assert.equal(dash('Three'),undefined);assert.equal(dash('Four'),undefined);
 assert.ok(texts(find(items,'One')).includes('customer'));assert.ok(texts(find(items,'Two')).includes('inferred'));assert.ok(!texts(find(items,'Three')).some(s=>/customer|inferred/.test(s)));
 assert.ok(texts(find(items,'Four')).includes('Evidence: validated'));
 const r=await verify(text);assert.equal(r.outcome,'valid');assert.deepEqual(codes(r),['SBN-OST-EVIDENCE']);assert.equal(severity(r,'SBN-OST-EVIDENCE'),'warning');
});
test('customer evidence with no source is the warning SBN-OST-SOURCE; evidence on a solution is a warning',async()=>{
 const a=await verify(view(O,node('A1','One',{kind:'opportunity',evidence:'customer'}),link('O','A1')));assert.deepEqual(codes(a),['SBN-OST-SOURCE']);assert.equal(severity(a,'SBN-OST-SOURCE'),'warning');
 const b=await verify(view(O,P,node('S','Text',{kind:'solution',evidence:'customer'}),link('O','P'),link('P','S')));assert.deepEqual(codes(b),['SBN-OST-EVIDENCE']);
});
test('status is for tests: a status on a solution or an unknown status is a warning; both are drawn',async()=>{
 const text=view(O,P,node('S','Text',{kind:'solution',status:'running'}),node('A','Read',{kind:'assumption'}),node('T','Try',{kind:'test',status:'finished'}),link('O','P'),link('P','S'),link('S','A'),link('A','T'));
 const r=await verify(text);assert.equal(r.outcome,'valid');assert.deepEqual(codes(r),['SBN-OST-STATUS','SBN-OST-STATUS']);
 const t=(await scene(text)).upsert.flatMap(texts);assert.ok(t.includes('Status: running')&&t.includes('Status: finished'));
});
test('an assumption with no test is a warning; an orphan is a warning',async()=>{
 const a=await verify(view(O,P,S,A,link('O','P'),link('P','S'),link('S','A')));assert.deepEqual(codes(a),['SBN-OST-UNTESTED']);
 const b=await verify(clean(node('L','Lost',{kind:'solution'})));assert.deepEqual(codes(b),['SBN-OST-ORPHAN']);assert.equal(severity(b,'SBN-OST-ORPHAN'),'warning');
});
test('no outcome or two outcomes: a warning in a draft and an error in a review',async()=>{
 for(const text of [view(P),view(O,node('O2','Other',{kind:'outcome'}))]){
  const d=await verify(text,'semantic'),r=await verify(text,'review');
  assert.equal(d.outcome,'valid');assert.equal(severity(d,'SBN-OST-OUTCOME'),'warning');assert.equal(r.outcome,'invalid');assert.equal(severity(r,'SBN-OST-OUTCOME'),'error');
 }
});
test('a wrong parent kind, two parents and a cycle are errors and the node is still drawn',async()=>{
 const wrong=await verify(clean(link('O','S')),'semantic');assert.equal(wrong.outcome,'invalid');assert.ok(codes(wrong).includes('SBN-OST-PARENT'));
 const two=await verify(clean(node('P2','Other',{kind:'opportunity',source:'x'}),link('O','P2'),link('P2','S')),'semantic');assert.equal(two.outcome,'invalid');assert.ok(codes(two).includes('SBN-OST-PARENT'));
 const up=await verify(clean(link('P','O')),'semantic');assert.ok(codes(up).includes('SBN-OST-PARENT'));
 const cyc=clean(node('P2','Sub',{kind:'opportunity',source:'x'}),link('P','P2'),link('P2','P'));
 const c=await verify(cyc,'semantic');assert.equal(c.outcome,'invalid');assert.ok(codes(c).includes('SBN-OST-CYCLE'));
 assert.ok(find((await scene(cyc)).upsert,'Sub'));
});
test('a sub-opportunity under an opportunity is allowed',async()=>{
 const r=await verify(clean(node('P2','Sub',{kind:'opportunity',source:'x'}),link('P','P2')));assert.equal(r.outcome,'valid');assert.deepEqual(codes(r),[]);
});
test('an unknown kind is always an error; a missing kind is a warning in a draft and an error in a review; both are drawn plain',async()=>{
 const unknown=view(O,node('R','Odd',{kind:'idea'}),link('O','R'));
 for(const level of ['semantic','review']){const r=await verify(unknown,level);assert.equal(r.outcome,'invalid');assert.equal(severity(r,'SBN-OST-KIND'),'error');}
 const missing=view(O,node('R','Plain',{note:'x'}),link('O','R'));
 const d=await verify(missing,'semantic'),r=await verify(missing,'review');
 assert.equal(d.outcome,'valid');assert.equal(severity(d,'SBN-OST-KIND'),'warning');assert.equal(r.outcome,'invalid');
 assert.ok(!texts(find((await scene(missing)).upsert,'Plain')).includes('Opportunity'));
});
test('every authored text is drawn, and a card widens for a long word',async()=>{
 const word='Interoperability-requirements-between-the-pharmacy-management-systems';
 const text=view(O,node('R',word,{kind:'opportunity',owner:'Ann',source:'Calls',note:'n'}),link('O','R'));
 const t=(await scene(text)).upsert,r=t.find(i=>texts(i).includes(word));
 for(const s of ['Owner: Ann','Source: Calls','n'])assert.ok(texts(r).includes(s),s);assert.ok(r.bounds.width>232);
});
test('nothing is scored, ranked or judged: no such word in a message or a drawn text',async()=>{
 const items=(await scene(clean())).upsert;
 const found=ost.computeOst([{key:'a',title:'A',kind:'outcome'},{key:'b',title:'B',kind:'opportunity',evidence:'x'},{key:'c',title:'C',kind:'sideways'},{key:'d',title:'D',kind:'test',status:'zz',result:'it failed'}],[{from:'a',to:'c'}]).issues;
 const messages=found.map(i=>i.message).join(' ')+items.flatMap(texts).filter(s=>s!=='31 opened').join(' ');
 assert.ok(!(/score|rank|priorit|proved|validated fact|pass|fail|confiden|best/i.test(messages)),messages);
});
test('the calculation: kinds, counts, tree parent, cycle-closing link',()=>{
 const {computeOst,ostCaption,OST_KINDS}=ost;
 assert.deepEqual([...OST_KINDS],['outcome','opportunity','solution','assumption','test']);
 assert.equal(ostCaption(3,4,5,6,2),'3 opportunities, 4 solutions, 5 assumptions, 6 tests (2 done)');
 const r=computeOst([{key:'o',title:'O',kind:' outcome '},{key:'a',title:'A',kind:'opportunity',evidence:' customer '},{key:'b',title:'B',kind:'opportunity'},{key:'t',title:'T',kind:'test',status:'done'}],[{from:'o',to:'a'},{from:'a',to:'b'},{from:'b',to:'a'},{from:'o',to:'b'},{from:'o',to:'missing'}]);
 assert.deepEqual(r.nodes.map(n=>[n.parent,n.depth,n.mark]),[[undefined,0,''],['o',1,'customer'],['a',2,''],[undefined,0,'']]);
 assert.deepEqual([r.opportunities,r.solutions,r.assumptions,r.tests,r.done],[2,0,0,1,1]);
 assert.ok(r.issues.some(i=>i.code==='SBN-OST-CYCLE'));assert.ok(r.issues.some(i=>i.code==='SBN-OST-PARENT'));assert.ok(r.issues.some(i=>i.code==='SBN-OST-SOURCE'));
});
