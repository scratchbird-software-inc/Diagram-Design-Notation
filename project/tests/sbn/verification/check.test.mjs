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
const ck=await import(pathToFileURL(resolve(output,'sbn/packages/profiles/src/check.js')));
const example=readFileSync('website/examples/basics/182-check-sheet.sbnd','utf8');
const source=text=>({entry:'main.sbnd',files:[{id:'main.sbnd',text,revision:'1',encoding:'utf-8',writable:true}]});
const context={checkpoint:async()=>{}};
async function verify(text,level='review'){const r=createRuntime(createCompleteRuntimeOptions());try{return await r.verifier.verifySources(source(text),{scope:{kind:'workarea'},purpose:'design',level});}finally{r.destroy();}}
async function scene(text,id='sheet'){
 const runtime=createRuntime(createCompleteRuntimeOptions());
 try{
  await runtime.open(source(text));
  const snapshot=runtime.snapshot(),definition=createCompletePresentationPack().registrations.projections.find(p=>p.id===getProfile('check.sheet@1').projection);
  const input={snapshot,scope:{kind:'view',target:{file:'main.sbnd',id}},resolvedProperties:{},fontGeneration:'f',styleGeneration:'s'};
  const requests=await definition.measure(input,context);
  return await definition.project(input,{revision:snapshot.revision,versions:snapshot.versions,fingerprint:snapshot.semanticFingerprint,fontGeneration:'f',coverage:snapshot.coverage,measurements:Object.fromEntries(requests.map(r=>[r.id,{width:r.text.length*9}]))},context);
 }finally{runtime.destroy();}
}
const texts=item=>(item.primitives??[]).filter(p=>p.kind==='text').flatMap(p=>p.runs.map(r=>r.text));
const diagnostics=report=>report.diagnostics.filter(d=>d.severity!=='info');
const codes=report=>diagnostics(report).map(d=>d.code);
const severity=(report,code)=>diagnostics(report).find(d=>d.code===code)?.severity;
const ind=n=>'    '.repeat(n);
const val=v=>JSON.stringify(v);
const row=(id,title,x={})=>`    element ${id} as object : ${title}\n${Object.keys(x).length?`        with\n${Object.entries(x).map(([k,v])=>`            metadata.x_check.${k} ${val(v)}\n`).join('')}`:''}`;
const view=(options,...parts)=>`version sbnd_v1.00\n\nview sheet as check.sheet@1\n    with\n        id "sheet"\n${Object.keys(options).length?`        projection\n            options\n${Object.entries(options).map(([k,v])=>`                ${k} ${JSON.stringify(v)}\n`).join('')}`:''}${parts.join('')}`;
const OPT={check_columns:'Mon, Tue, Wed'};
const base=(options=OPT)=>view(options,row('A','Jam',{counts:'Mon:3, Tue:5'}),row('B','Film',{counts:'Wed:1, Mon:2'}));
const rects=item=>(item.primitives??[]).filter(p=>p.kind==='path');

test('the example verifies with no diagnostics at review level and draws the band, the columns, the tallies, the totals and the caption',async()=>{
 const report=await verify(example);
 assert.equal(report.outcome,'valid',JSON.stringify(report.diagnostics));
 assert.deepEqual(codes(report),[]);
 const t=(await scene(example,'stops')).upsert.flatMap(texts);
 assert.ok(t.join(' ').includes('Counted when the roll was changed')&&t.join(' ').includes('Write what happened on the back'));
 for(const s of ['Packing line stops','Period: week 12','Group','Category','Mon','Fri','Total','Machine','People','Label jam','21','20','12','6 categories, 5 columns, 86 observations'])assert.ok(t.includes(s),s);
});
test('a clean sheet has no diagnostic; the totals are plain sums and the caption counts the observations',async()=>{
 const text=base();
 const r=await verify(text,'review');assert.equal(r.outcome,'valid');assert.deepEqual(codes(r),[]);
 const t=(await scene(text)).upsert.flatMap(texts);
 for(const s of ['8','3','5','1','2','2 categories, 3 columns, 11 observations'])assert.ok(t.includes(s),s);
});
test('a tally is drawn as groups of four strokes crossed by a fifth, then single strokes, with the number beside it; above 20 the number only; zero is empty',async()=>{
 const text=view({check_columns:'a, b, c, d'},row('A','One',{counts:'a:1, b:5, c:21, d:0'}));
 const u=(await scene(text)).upsert,rowItem=u.find(i=>texts(i)[0]==='One');
 const strokes=rowItem.primitives.filter(p=>p.kind==='path'&&p.paint.fill==='none');
 assert.equal(strokes.length,2,'a tally for 1 and for 5; none for 21 and for 0');
 assert.equal((strokes[0].d.match(/M/g)||[]).length,1);assert.equal((strokes[1].d.match(/M/g)||[]).length,5);
 const t=texts(rowItem);assert.ok(t.includes('21')&&t.includes('1')&&t.includes('5'));assert.ok(!t.includes('0')||t.filter(x=>x==='0').length===0);
});
test('columns are the labels of the counts in order of first appearance when check_columns is not written; case and spaces are ignored in the match',async()=>{
 const text=view({},row('A','Jam',{counts:'Mon:1, tue:2'}),row('B','Film',{counts:' MON : 3 , Wed:1'}));
 const r=await verify(text,'review');assert.deepEqual(codes(r),[]);
 const t=(await scene(text)).upsert.flatMap(texts);
 assert.deepEqual(t.filter(x=>['Mon','tue','Wed'].includes(x)),['Mon','tue','Wed']);assert.ok(t.includes('2 categories, 3 columns, 7 observations'));
});
test('a blank template is not a diagnostic: columns and categories with no counts draw empty cells and empty totals',async()=>{
 const text=view(OPT,row('A','Jam'),row('B','Film'));
 const r=await verify(text,'review');assert.equal(r.outcome,'valid');assert.deepEqual(codes(r),[]);
 const t=(await scene(text)).upsert.flatMap(texts);assert.ok(t.includes('2 categories, 3 columns, 0 observations'));assert.ok(!t.includes('0')&&!t.includes('-'));
});
test('SBN-CHECK-COLUMNS is a warning while drafting and an error in a review',async()=>{
 const text=view({},row('A','Jam'));
 const d=await verify(text,'semantic'),r=await verify(text,'review');
 assert.equal(d.outcome,'valid');assert.deepEqual(codes(d),['SBN-CHECK-COLUMNS']);assert.equal(severity(d,'SBN-CHECK-COLUMNS'),'warning');
 assert.equal(r.outcome,'invalid');assert.equal(severity(r,'SBN-CHECK-COLUMNS'),'error');
});
test('SBN-CHECK-COUNTS: a part that does not parse, a fractional or negative number and a count for a column that is not on the sheet are errors; all are drawn under the table as written',async()=>{
 for(const [counts,shown] of [['Mon:3, nonsense','nonsense'],['Mon:2.5','Mon:2.5'],['Mon:-1','Mon:-1'],['Mon:1, Fri:4','Fri:4'],['Mon:abc','Mon:abc']]){
  const text=view(OPT,row('A','Jam',{counts}));
  const r=await verify(text,'semantic');assert.equal(r.outcome,'invalid',counts);assert.deepEqual(codes(r),['SBN-CHECK-COUNTS'],counts);assert.equal(severity(r,'SBN-CHECK-COUNTS'),'error');
  assert.ok((await scene(text)).upsert.flatMap(texts).join(' ').includes(shown),counts);
 }
 const off=view(OPT,row('A','Jam',{counts:'Mon:1, Fri:4'}));assert.ok((await scene(off)).upsert.flatMap(texts).includes('1 category, 3 columns, 1 observation'),'a count for a column that is not on the sheet is not added');
});
test('SBN-CHECK-DUPLICATE: two categories with the same title and group, a column label twice, or one column twice in a row are warnings',async()=>{
 for(const text of [view(OPT,row('A','Jam',{group:'X'}),row('B','jam',{group:' x '})),view({check_columns:'Mon, mon, Tue'},row('A','Jam')),view(OPT,row('A','Jam',{counts:'Mon:1, MON:2'}))]){
  const r=await verify(text,'review');assert.equal(r.outcome,'valid');assert.deepEqual(codes(r),['SBN-CHECK-DUPLICATE']);assert.equal(severity(r,'SBN-CHECK-DUPLICATE'),'warning');
 }
 assert.deepEqual(codes(await verify(view(OPT,row('A','Jam',{group:'X'}),row('B','Jam',{group:'Y'})),'review')),[]);
 assert.ok((await scene(view(OPT,row('A','Jam',{counts:'Mon:1, MON:2'})))).upsert.flatMap(texts).includes('1 category, 3 columns, 3 observations'));
});
test('SBN-CHECK-KIND: a kind other than category is an error; a missing kind is accepted; the row is still drawn',async()=>{
 const text=view(OPT,row('A','Jam',{kind:'tally',counts:'Mon:1'}));
 const r=await verify(text,'semantic');assert.equal(r.outcome,'invalid');assert.deepEqual(codes(r),['SBN-CHECK-KIND']);
 assert.ok((await scene(text)).upsert.flatMap(texts).includes('Jam'));
 assert.deepEqual(codes(await verify(view(OPT,row('A','Jam',{kind:'category'}),row('B','Film')),'review')),[]);
});
test('SBN-CHECK-EMPTY: a sheet with columns and no category is a warning',async()=>{
 const text=view(OPT,'    element N as note : Nothing yet\n');
 const r=await verify(text,'semantic');assert.equal(r.outcome,'valid');assert.deepEqual(codes(r),['SBN-CHECK-EMPTY']);
});
test('groups: consecutive rows with the same group text share one group cell; a group written again later gets a new cell',async()=>{
 const text=view(OPT,row('A','Jam',{group:'Machine'}),row('B','Film',{group:'machine'}),row('C','Late',{group:'People'}),row('D','Belt',{group:'Machine'}));
 const u=(await scene(text)).upsert,cells=u.filter(i=>/:check-group-/.test(i.occurrence));
 assert.equal(cells.length,3);assert.deepEqual(cells.map(c=>texts(c)[0]),['Machine','People','Machine']);
 assert.ok(cells[0].bounds.height>cells[1].bounds.height);
});
test('nothing is sorted, scored or called reliable: no diagnostic about the size of a number or the number of categories',()=>{
 const found=ck.computeCheck(Array.from({length:60},(_,i)=>({key:'k'+i,title:'Cat '+i,counts:'Mon:'+(1000000+i)})),'Mon');
 assert.deepEqual(found.issues,[]);
 assert.deepEqual(found.rows.map(r=>r.title),Array.from({length:60},(_,i)=>'Cat '+i));
 assert.ok(!(/reliab|accura|valid|percent|average|pareto/i.test(JSON.stringify(found.issues))));
});
test('the calculation: parsing, sums, totals and the caption',()=>{
 const {computeCheck,checkParseCounts,checkParseColumns,checkCaption,tallyStrokes,tallyWidth}=ck;
 assert.deepEqual(checkParseCounts('Mon: 3, Tue:x, a:b:4, :2, 1e2:5').counts,[{label:'Mon',value:3,part:'Mon: 3'},{label:'a:b',value:4,part:'a:b:4'},{label:'1e2',value:5,part:'1e2:5'}]);
 assert.deepEqual(checkParseCounts('Mon:3, Tue:x, a:1.5, b:-1, :2').bad,['Tue:x','a:1.5','b:-1',':2']);
 assert.deepEqual(checkParseColumns(' Mon , ,Tue,'),['Mon','Tue']);
 const r=computeCheck([{key:'a',title:'A',counts:'x:1, y:2'},{key:'b',title:'B',counts:'y:3'},{key:'c',title:'C'}],undefined);
 assert.deepEqual(r.columns,['x','y']);assert.deepEqual(r.rows.map(x=>x.total),[3,3,undefined]);assert.deepEqual(r.columnTotals,[1,5]);assert.equal(r.grand,6);
 assert.equal(checkCaption(1,1,1),'1 category, 1 column, 1 observation');assert.equal(checkCaption(0,0,0),'0 categories, 0 columns, 0 observations');
 assert.equal(tallyStrokes(20,0,0).length,20);assert.equal(tallyStrokes(1,0,0).length,1);assert.equal(tallyStrokes(4,0,0).length,4);assert.equal(tallyStrokes(5,0,0).length,5);assert.equal(tallyStrokes(6,0,0).length,6);
 assert.equal(tallyWidth(1),0);assert.equal(tallyWidth(4),18);assert.equal(tallyWidth(5),21);assert.equal(tallyWidth(6),30);assert.equal(tallyWidth(20),111);
});
