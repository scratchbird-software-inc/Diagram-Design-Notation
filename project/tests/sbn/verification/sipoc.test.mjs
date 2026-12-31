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
const sipoc=await import(pathToFileURL(resolve(output,'sbn/packages/profiles/src/sipoc.js')));
const example=readFileSync('website/examples/basics/155-sipoc-table.sbnd','utf8');
const source=text=>({entry:'main.sbnd',files:[{id:'main.sbnd',text,revision:'1',encoding:'utf-8',writable:true}]});
const context={checkpoint:async()=>{}};
async function verify(text,level='review'){const r=createRuntime(createCompleteRuntimeOptions());try{return await r.verifier.verifySources(source(text),{scope:{kind:'workarea'},purpose:'design',level});}finally{r.destroy();}}
async function scene(text){
 const runtime=createRuntime(createCompleteRuntimeOptions());
 try{
  await runtime.open(source(text));
  const snapshot=runtime.snapshot(),definition=createCompletePresentationPack().registrations.projections.find(p=>p.id===getProfile('sipoc.table@1').projection);
  const input={snapshot,scope:{kind:'view',target:{file:'main.sbnd',id:'sipoc'}},resolvedProperties:{},fontGeneration:'f',styleGeneration:'s'};
  const requests=await definition.measure(input,context);
  return await definition.project(input,{revision:snapshot.revision,versions:snapshot.versions,fingerprint:snapshot.semanticFingerprint,fontGeneration:'f',coverage:snapshot.coverage,measurements:Object.fromEntries(requests.map(r=>[r.id,{width:r.text.length*9}]))},context);
 }finally{runtime.destroy();}
}
const texts=item=>(item.primitives??[]).filter(p=>p.kind==='text').flatMap(p=>p.runs.map(r=>r.text));
const diagnostics=report=>report.diagnostics.filter(d=>d.severity!=='info');
const codes=report=>diagnostics(report).map(d=>d.code);
const entry=(id,title,note)=>`        element ${id} as object : ${title}\n${note?`            with\n                metadata.x_sipoc.note ${JSON.stringify(note)}\n`:''}`;
const col=(id,column,...entries)=>`    element ${id} as container : ${id}\n${column?`        with\n            metadata.x_sipoc.column ${column}\n`:''}${entries.join('')}`;
const link=(a,b)=>`    connect ${a} to ${b} as assoc\n`;
const view=(...parts)=>`version sbnd_v1.00\n\nview sipoc as sipoc.table@1\n    with\n        id "sipoc"\n${parts.join('')}`;
const steps=n=>Array.from({length:n},(_,i)=>entry('P'+(i+1),'Step '+(i+1)));
const full=(n=3,...more)=>view(col('S','supplier',entry('S1','Supplier one')),col('I','input',entry('I1','Input one')),col('P','process',...steps(n)),col('O','output',entry('O1','Output one')),col('C','customer',entry('C1','Customer one')),...more);

test('the example verifies with no diagnostics at review level',async()=>{
 const report=await verify(example);
 assert.equal(report.outcome,'valid',JSON.stringify(report.diagnostics));
 assert.deepEqual(codes(report),[]);
});
test('the example shows the five headings with their lines, the numbered steps, the captions and the notes',async()=>{
 const t=(await scene(example)).upsert.flatMap(texts);
 for(const s of ['Suppliers','Inputs','Process','Outputs','Customers','Who gives us what we need','What we need to start','The main steps, in order','What the process produces','Who receives the outputs','1','2','3','4','Warehouse team','Stock and packing','Packed parcel'])assert.ok(t.includes(s),s);
 assert.ok(t.includes('Starts when: A customer')||t.some(s=>s.startsWith('Starts when: A customer')),'starts caption');
 assert.ok(t.some(s=>s.startsWith('Ends when: ')),'ends caption');
});
test('the five columns are drawn left to right in the fixed order, whatever order they are written in',async()=>{
 const text=view(col('C','customer',entry('C1','Customer one')),col('P','process',...steps(3)),col('S','supplier',entry('S1','Supplier one')),col('O','output',entry('O1','Output one')),col('I','input',entry('I1','Input one')));
 const items=(await scene(text)).upsert;
 const x=word=>items.find(i=>texts(i).includes(word)).bounds.x;
 const xs=['Suppliers','Inputs','Process','Outputs','Customers'].map(x);
 assert.deepEqual([...xs].sort((a,b)=>a-b),xs);assert.equal(new Set(xs).size,5);
 assert.deepEqual(codes(await verify(text)),[]);
});
test('a column with no name is a warning while drafting and an error in a review; an unknown name is always an error',async()=>{
 const text=view(col('S','',entry('S1','Supplier one')),col('I','input',entry('I1','Input one')),col('P','process',...steps(3)),col('O','output',entry('O1','Output one')),col('C','customer',entry('C1','Customer one')));
 const draft=await verify(text,'semantic'),review=await verify(text,'review');
 assert.equal(draft.outcome,'valid');assert.deepEqual(codes(draft).filter(c=>c==='SBN-SIPOC-COLUMN'),['SBN-SIPOC-COLUMN']);assert.equal(diagnostics(draft).find(d=>d.code==='SBN-SIPOC-COLUMN').severity,'warning');
 assert.equal(review.outcome,'invalid');assert.equal(diagnostics(review).find(d=>d.code==='SBN-SIPOC-COLUMN').severity,'error');
 const unknown=await verify(text.replace('element S as container : S\n','element S as container : S\n        with\n            metadata.x_sipoc.column vendors\n'),'semantic');
 assert.equal(unknown.outcome,'invalid',JSON.stringify(unknown.diagnostics));assert.ok(codes(unknown).includes('SBN-SIPOC-COLUMN'));
});
test('two containers for the same column is the error SBN-SIPOC-COLUMN; both are drawn in the one column',async()=>{
 const text=full(3,col('S2','supplier',entry('S2a','Second supplier')));
 const report=await verify(text,'semantic');
 assert.equal(report.outcome,'invalid');assert.deepEqual(codes(report),['SBN-SIPOC-COLUMN']);
 const items=(await scene(text)).upsert,at=word=>items.find(i=>texts(i).includes(word)).bounds;
 assert.equal(at('Supplier one').x,at('Second supplier').x);assert.ok(at('Second supplier').y>at('Supplier one').y);
});
test('an entry written outside any column is listed under the table with the same code (a draft warning, a review error)',async()=>{
 const text=full(3,'    element X as object : Loose entry\n');
 const draft=await verify(text,'semantic'),review=await verify(text,'review');
 assert.equal(draft.outcome,'valid');assert.deepEqual(codes(draft),['SBN-SIPOC-COLUMN']);assert.equal(review.outcome,'invalid');
 const items=(await scene(text)).upsert;
 assert.ok(items.some(i=>texts(i).includes('Loose entry (no column)')));
});
test('a column with no entries, or no container at all, is the warning SBN-SIPOC-EMPTY and shows "None written"',async()=>{
 const text=view(col('S','supplier',entry('S1','Supplier one')),col('P','process',...steps(3)),col('O','output',entry('O1','Output one')),col('C','customer',entry('C1','Customer one')));
 const report=await verify(text);
 assert.equal(report.outcome,'valid');assert.deepEqual(codes(report),['SBN-SIPOC-EMPTY']);assert.equal(diagnostics(report)[0].severity,'warning');
 const items=(await scene(text)).upsert;
 assert.ok(items.some(i=>texts(i).includes('None written')));
 const withEmpty=await verify(full(3).replace(entry('I1','Input one'),''));
 assert.deepEqual(codes(withEmpty),['SBN-SIPOC-EMPTY']);
});
test('a process of fewer than 3 or more than 8 steps is the warning SBN-SIPOC-STEPS; 3 to 8 give none',async()=>{
 for(const n of [1,2,9,12]){const report=await verify(full(n));assert.equal(report.outcome,'valid');assert.deepEqual(codes(report),['SBN-SIPOC-STEPS'],String(n));assert.equal(diagnostics(report)[0].severity,'warning');}
 for(const n of [3,5,8])assert.deepEqual(codes(await verify(full(n))),[],String(n));
});
test('a link between adjacent columns is drawn as a line across the gap; any other link is the warning SBN-SIPOC-LINK and is not drawn',async()=>{
 const base=await scene(full(3));const lines=s=>s.upsert.filter(i=>i.primitives.some(p=>p.kind==='path'&&/^M[\d.]+,[\d.]+L[\d.]+,[\d.]+$/.test(p.d))&&i.bounds.width<60&&texts(i).length===0);
 const adjacent=full(3,link('I1','S1'),link('O1','C1'),link('P1','O1'));
 const report=await verify(adjacent);
 assert.equal(report.outcome,'valid');assert.deepEqual(codes(report),[]);
 assert.equal(lines(await scene(adjacent)).length,lines(base).length+3);
 const far=full(3,link('S1','P1'));
 const warn=await verify(far);
 assert.equal(warn.outcome,'valid');assert.deepEqual(codes(warn),['SBN-SIPOC-LINK']);assert.equal(diagnostics(warn)[0].severity,'warning');
 assert.equal(lines(await scene(far)).length,lines(base).length,'a non-adjacent link is not drawn');
 const same=full(3,link('P1','P2'));assert.deepEqual(codes(await verify(same)),['SBN-SIPOC-LINK']);
});
test('the placing is by the order written; a link needs both ends in columns',()=>{
 const {computeSipoc,SIPOC_COLUMNS}=sipoc;
 assert.deepEqual([...SIPOC_COLUMNS],['supplier','input','process','output','customer']);
 const r=computeSipoc([{key:'c1',title:'x',column:'process',members:['b','a']},{key:'c2',title:'y',column:' input ',members:['c']}],[{key:'a',title:'A'},{key:'b',title:'B',note:' n '},{key:'c',title:'C'},{key:'d',title:'D'}],[{key:'l1',from:'c',to:'a'},{key:'l2',from:'d',to:'a'},{key:'l3',from:'c',to:'b'}]);
 assert.deepEqual(r.columns.map(c=>c.entries.map(e=>e.key)),[[],['c'],['b','a'],[],[]]);
 assert.equal(r.columns[2].entries[0].note,'n');
 assert.deepEqual(r.unplaced.map(e=>e.key),['d']);
 assert.deepEqual(r.links.map(l=>l.key),['l1','l3']);
 assert.deepEqual(r.issues.map(i=>i.code).sort(),['SBN-SIPOC-COLUMN','SBN-SIPOC-EMPTY','SBN-SIPOC-EMPTY','SBN-SIPOC-EMPTY','SBN-SIPOC-LINK','SBN-SIPOC-STEPS']);
});
test('the starts_when and ends_when options are text shown as written, above and below the chain',async()=>{
 const text=view('        projection\n            options\n                starts_when "Order received"\n                ends_when "Parcel delivered"\n',col('S','supplier',entry('S1','Supplier one')),col('I','input',entry('I1','Input one')),col('P','process',...steps(3)),col('O','output',entry('O1','Output one')),col('C','customer',entry('C1','Customer one')));
 const items=(await scene(text)).upsert,start=items.find(i=>texts(i).join(' ').startsWith('Starts when: Order')),end=items.find(i=>texts(i).join(' ').startsWith('Ends when: Parcel')),first=items.find(i=>texts(i).includes('Step 1')),last=items.find(i=>texts(i).includes('Step 3'));
 assert.ok(start&&end,'captions');assert.equal(texts(start).join(' '),'Starts when: Order received');assert.equal(texts(end).join(' '),'Ends when: Parcel delivered');
 assert.ok(start.bounds.y+start.bounds.height<=first.bounds.y+1);assert.ok(end.bounds.y>=last.bounds.y+last.bounds.height-1);
});
