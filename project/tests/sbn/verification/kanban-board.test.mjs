import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const output=process.env.SBN_BUILD_ROOT??resolve('.work/builds/sbn');
const load=name=>import(pathToFileURL(resolve(output,`sbn/packages/${name}/src/index.js`)));
const {createRuntime,createCompleteRuntimeOptions}=await load('runtime');
const {listRecords}=await load('model');
const {createCompletePresentationPack}=await load('presentation');
const {getProfile}=await load('profiles');
const example=readFileSync('website/examples/basics/150-kanban-board.sbnd','utf8');
const source=text=>({entry:'main.sbnd',files:[{id:'main.sbnd',text,revision:'1',encoding:'utf-8',writable:true}]});
const context={checkpoint:async()=>{}};
async function verify(text){const r=createRuntime(createCompleteRuntimeOptions());try{return await r.verifier.verifySources(source(text),{scope:{kind:'workarea'},purpose:'design',level:'review'});}finally{r.destroy();}}
async function scene(text){
 const runtime=createRuntime(createCompleteRuntimeOptions());
 try{
  await runtime.open(source(text));
  const snapshot=runtime.snapshot(),definition=createCompletePresentationPack().registrations.projections.find(p=>p.id===getProfile('kanban.board@1').projection);
  const input={snapshot,scope:{kind:'view',target:{file:'main.sbnd',id:'board'}},resolvedProperties:{},fontGeneration:'f',styleGeneration:'s'};
  const requests=await definition.measure(input,context);
  return await definition.project(input,{revision:snapshot.revision,versions:snapshot.versions,fingerprint:snapshot.semanticFingerprint,fontGeneration:'f',coverage:snapshot.coverage,measurements:Object.fromEntries(requests.map(r=>[r.id,{width:r.text.length*9}]))},context);
 }finally{runtime.destroy();}
}
const texts=item=>(item.primitives??[]).filter(p=>p.kind==='text').flatMap(p=>p.runs.map(r=>r.text));
const find=(all,t)=>all.find(i=>texts(i).includes(t));
const codes=report=>report.diagnostics.filter(d=>d.severity!=='info').map(d=>d.code);
const inside=(a,b)=>a.x>=b.x&&a.y>=b.y&&a.x+a.width<=b.x+b.width&&a.y+a.height<=b.y+b.height;
const view=body=>`version sbnd_v1.00\n\nview "board" as "kanban.board@1"\n    with\n        id "board"\n${body}`;
const decoded=async text=>{const r=createRuntime(createCompleteRuntimeOptions());try{const o=await r.open(source(text));assert.ok(o.snapshot,JSON.stringify(o.diagnostics));return listRecords(r.snapshot().normalized);}finally{r.destroy();}};

test('the example verifies, with one warning: the column over its limit',async()=>{
 const report=await verify(example);
 assert.equal(report.outcome,'valid',JSON.stringify(report.diagnostics));
 assert.deepEqual(codes(report),['SBN-KANBAN-WIP']);
});
test('columns run left to right at one height; cards stack inside their column in the order written',async()=>{
 const all=(await scene(example)).upsert,b=t=>find(all,t).bounds;
 const names=['To do','In progress','In review','Done'];
 for(let i=1;i<names.length;i++)assert.ok(b(names[i]).x>b(names[i-1]).x+b(names[i-1]).width,'a gap between columns');
 assert.equal(new Set(names.map(n=>b(n).height)).size,1,'one height');
 const cards=['Fix the order status','Refund backlog','Rewrite the help','Chat widget on the'].map(t=>find(all,t).bounds);
 for(const c of cards)assert.ok(inside(c,b('In progress')));
 for(let i=1;i<cards.length;i++)assert.equal(cards[i].y,cards[i-1].y+cards[i-1].height+8,'cards 8 apart');
 assert.ok(!inside(find(all,'New customer welcome').bounds,b('In progress')),'a card of another column is not inside');
});
test('the count of a column: the number, or "cards / limit" in the warning pill when over the limit',async()=>{
 const all=(await scene(example)).upsert,column=t=>find(all,t);
 assert.ok(texts(column('To do')).includes('3'));
 assert.ok(texts(column('In progress')).includes('4 / 3'),'over its limit');
 assert.ok(texts(column('In review')).includes('1 / 2'),'under its limit still shows the limit');
 const warning=item=>item.primitives.some(p=>p.kind==='path'&&p.paint.fill==='#b91c1c'&&p.paint['fill-opacity']===.15);
 assert.ok(warning(column('In progress')));assert.ok(!warning(column('In review'))&&!warning(column('To do')));
});
test('a blocked card has a red stripe and the word blocked; a done column has a check mark',async()=>{
 const all=(await scene(example)).upsert,blocked=find(all,'Refund backlog');
 assert.ok(texts(blocked).includes('blocked'));
 const stripe=blocked.primitives.find(p=>p.kind==='rect'&&p.paint.fill==='#dc2626');
 assert.ok(stripe);assert.equal(stripe.bounds.width,4);assert.equal(stripe.bounds.height,blocked.bounds.height);assert.equal(stripe.bounds.x,blocked.bounds.x);
 assert.ok(!texts(find(all,'Fix the order status')).includes('blocked'));
 const check=item=>item.primitives.some(p=>p.kind==='path'&&p.paint.stroke==='#16a34a');
 assert.ok(check(find(all,'Done'))&&!check(find(all,'To do')));
});
test('a card in no column is listed under the board and gives a warning',async()=>{
 const text=view('    element "Doing" as container\n        element "In a column"\n    element "Loose" as object\n');
 const report=await verify(text);
 assert.equal(report.outcome,'valid');assert.deepEqual(codes(report),['SBN-KANBAN-NOCOLUMN']);
 const all=(await scene(text)).upsert,column=find(all,'Doing').bounds,loose=find(all,'Loose (no column)');
 assert.ok(loose.bounds.y>column.y+column.height,'under the board');
});
test('indented elements under a column become its cards; a card without as is a card',async()=>{
 const records=await decoded(example),named=n=>records.find(r=>r.record.name===n);
 assert.deepEqual(named('Done').record.members.map(m=>m.id),['Fix the login link','Update the holiday hours'].map(n=>named(n).ref.id));
 assert.equal(named('Fix the login link').record.role,'object');
 assert.equal((await verify(view('    element "Lonely"\n'))).outcome,'invalid','as stays required at the top level');
});
test('a card in two columns is an error; a limit below 1 and an unknown kind are errors',async()=>{
 const manual=`version sbnd_v1.00\n\nelement "Shared" as object\n    with\n        id "Shared"\nelement "A" as container\n    with\n        id "A"\n        members\n            item\n                id "Shared"\nelement "B" as container\n    with\n        id "B"\n        members\n            item\n                id "Shared"\nview "board" as "kanban.board@1"\n    with\n        id "board"\n        selection\n            include\n                item\n                    id "A"\n                item\n                    id "B"\n                item\n                    id "Shared"\n`;
 assert.ok(codes(await verify(manual)).includes('SBN-KANBAN-COLUMN'),'two columns');
 const bad=kind=>verify(view(`    element "A" as container\n        with\n            metadata\n                x_kanban\n                    ${kind}\n`));
 assert.equal((await bad('wip 0')).outcome,'invalid');
 assert.equal((await bad('kind finished')).outcome,'invalid');
 assert.equal((await bad('wip 2')).outcome,'valid');
});
