import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const output=process.env.SBN_BUILD_ROOT??resolve('.work/builds/sbn');
const load=name=>import(pathToFileURL(resolve(output,`sbn/packages/${name}/src/index.js`)));
const {createRuntime,createCompleteRuntimeOptions}=await load('runtime');
const q=await import(pathToFileURL(resolve(output,'sbn/packages/profiles/src/tutorial.js')));
const example=readFileSync('website/examples/basics/229-doc-tutorial.sbnd','utf8');
const source=text=>({entry:'main.sbnd',files:[{id:'main.sbnd',text,revision:'1',encoding:'utf-8',writable:true}]});
async function verify(text,level='review'){const r=createRuntime(createCompleteRuntimeOptions());try{return await r.verifier.verifySources(source(text),{scope:{kind:'workarea'},purpose:'design',level});}finally{r.destroy();}}
const codes=r=>r.diagnostics.filter(d=>d.severity!=='info').map(d=>d.code);
const sev=(r,c)=>r.diagnostics.find(d=>d.code===c)?.severity;
const val=v=>typeof v==='string'?JSON.stringify(v):v;
const meta=(x,pad)=>Object.entries(x).filter(([,v])=>v!==undefined).map(([k,v])=>`${' '.repeat(pad)}metadata.x_tutorial.${k} ${val(v)}`).join('\n');
const step=(id,title,x,pad=8)=>`${' '.repeat(pad)}element ${id} as object${title?' : '+title:''}\n${' '.repeat(pad+4)}with\n${meta({kind:'step',...x},pad+8)}\n`;
const tutorial=(id,title,steps,x={})=>`    element ${id} as container${title?' : '+title:''}\n        with\n${meta({kind:'tutorial',audience:'Beginners',...x},12)}\n`+steps.map(([t,p],k)=>step(`${id}S${k}`,t,p)).join('');
const view=(...parts)=>`version sbnd_v1.00\n\nview V as doc.tutorial@1\n    with\n        id "v"\n${parts.join('')}`;
const S=(order,action,outcome,x={})=>({order,action,outcome,...x});
const ok=tutorial('T1','Boards',[['Open',S(1,'Open a board.','It is open.')]]);
const run=(...parts)=>verify(view(...parts),'review'),draft=(...parts)=>verify(view(...parts),'semantic');
const mk=(key,title,kind,x={},members=[])=>({key,title,kind,members,...x});
function worked(){
 const t=[mk('t','Boards','tutorial',{audience:'Beginners'},['a','b','c','d','e'])];
 const s=[mk('a','Open','step',{order:1,action:'x',outcome:'y',diagram:'board-empty'}),mk('b','Add','step',{order:2,action:'x',outcome:'y'}),mk('c','More','step',{order:3,action:'x',outcome:'y',diagram:'board-three-cards.sbnd'}),
  mk('d','Move','step',{order:4,action:'x',diagram:'board-in-progress'}),mk('e','Finish','step',{order:5,action:'x',outcome:'y'})];
 return q.computeTutorial(t,s);
}
test('the example verifies with no diagnostic',async()=>{const r=await verify(example);assert.equal(r.outcome,'valid',JSON.stringify(r.diagnostics));assert.deepEqual(codes(r),[]);});
test('the worked record: the caption, the counts and the order check',()=>{
 const r=worked();
 assert.equal(q.tutorialCaption(r.stepCount,r.withDiagram,r.noOutcome),'5 steps, 3 with a diagram, 1 with no outcome');
 assert.deepEqual(r.cards.map(c=>c.badge),['1','2','3','4','5']);
 assert.deepEqual(r.orderLines,['Orders written: 1, 2, 3, 4, 5','No order repeated, no gap']);
 assert.deepEqual(r.issues.map(i=>i.code),['SBN-TUTORIAL-OUTCOME']);
});
test('the order is a whole number from 1 to 999; the cards follow the numbers; a repeat is an error and a gap a warning',()=>{
 for(const bad of ['abc',0,1.5,1000,'03','-1','',undefined,'1 2',NaN])assert.equal(q.tutorialOrder(bad),undefined,String(bad));
 for(const good of [1,'2',' 3 ',999,'999'])assert.ok(q.tutorialOrder(good)!==undefined,String(good));
 const one=(...orders)=>q.computeTutorial([mk('t','T','tutorial',{audience:'a'},orders.map((_,i)=>'s'+i))],orders.map((o,i)=>mk('s'+i,'S'+i,'step',{order:o,action:'a',outcome:'o'})));
 assert.deepEqual(one(3,1,2).cards.map(c=>c.title),['S1','S2','S0']);
 assert.deepEqual(one(1,2,2,3).orderLines,['Orders written: 1, 2, 2, 3','order 2 twice']);
 assert.deepEqual(one(1,1,1).orderLines,['Orders written: 1, 1, 1','order 1 3 times']);
 assert.deepEqual(one(1,2,5,6,9).orderLines,['Orders written: 1, 2, 5, 6, 9','gap after 2','gap after 6']);
 assert.deepEqual(one(2,3).orderLines,['Orders written: 2, 3','No order repeated, no gap'],'a first number above 1 is not a gap');
 assert.deepEqual(one(undefined,'x',1).cards.map(c=>c.badge),['1','?','?']);
 assert.equal(one(2,2).issues.filter(i=>i.code==='SBN-TUTORIAL-ORDER'&&i.error).length,2,'every step with a repeated number is an error');
 assert.equal(one(1,3).issues.find(i=>i.message==='gap after 1').error,undefined,'a gap is a warning');
});
test('a diagram reference is read when it is one line of 1 to 120 characters; it is never opened or resolved',()=>{
 assert.ok(q.tutorialDiagramRead('board-empty')&&q.tutorialDiagramRead('x'.repeat(120))&&q.tutorialDiagramRead('diagrams/a b.sbnd'));
 assert.ok(!q.tutorialDiagramRead('x'.repeat(121))&&!q.tutorialDiagramRead('a\nb')&&!q.tutorialDiagramRead('a\u2028b')&&!q.tutorialDiagramRead(''));
});
test('a missing value is a warning while drafting and an error in a review; a wrong value is an error in both',async()=>{
 const cases=[
  ['SBN-TUTORIAL-TUTORIAL',tutorial('T1',undefined,[['Open',S(1,'Open a board.','It is open.')]])],
  ['SBN-TUTORIAL-TUTORIAL',tutorial('T1','Boards',[['Open',S(1,'Open a board.','It is open.')]],{audience:undefined})],
  ['SBN-TUTORIAL-STEP',tutorial('T1','Boards',[[undefined,S(1,'Open a board.','It is open.')]])],
  ['SBN-TUTORIAL-STEP',tutorial('T1','Boards',[['Open',S(1,undefined,'It is open.')]])],
  ['SBN-TUTORIAL-ORDER',tutorial('T1','Boards',[['Open',S(undefined,'Open a board.','It is open.')]])],
  ['SBN-TUTORIAL-OUTCOME',tutorial('T1','Boards',[['Open',S(1,'Open a board.',undefined)]])],
 ];
 for(const [code,...parts] of cases){const d=await draft(...parts),r=await run(...parts);assert.ok(codes(d).includes(code),code+' '+JSON.stringify(d.diagnostics));assert.equal(sev(d,code),'warning',code+' while drafting');assert.equal(sev(r,code),'error',code+' in a review');}
});
test('each wrong value is an error and each other rule gives its code and severity',async()=>{
 assert.deepEqual(codes(await run(ok)),[]);
 const two=(p,x)=>tutorial('T1','Boards',[['Open',S(1,'Open a board.','It is open.')],['Next',p]],x);
 const cases=[
  ['SBN-TUTORIAL-KIND','error',tutorial('T1','Boards',[['Open',S(1,'Open a board.','It is open.')]],{kind:'course'})],
  ['SBN-TUTORIAL-KIND','error',two(S(2,'Do it.','Done.',{kind:'task'}))],
  ['SBN-TUTORIAL-ORDER','error',two(S('abc','Do it.','Done.'))],
  ['SBN-TUTORIAL-ORDER','error',two(S(1000,'Do it.','Done.'))],
  ['SBN-TUTORIAL-ORDER','error',two(S(1,'Do it.','Done.'))],
  ['SBN-TUTORIAL-ORDER','warning',two(S(4,'Do it.','Done.'))],
  ['SBN-TUTORIAL-DIAGRAM','error',two(S(2,'Do it.','Done.',{diagram:'x'.repeat(121)}))],
  ['SBN-TUTORIAL-DUPLICATE','warning',tutorial('T1','Boards',[['Open',S(1,'Open a board.','It is open.')],['open',S(2,'Do it.','Done.')]])],
  ['SBN-TUTORIAL-LIMIT','error',two(S(2,'x '.repeat(301),'Done.'))],
  ['SBN-TUTORIAL-LIMIT','error',tutorial('T1','Boards',Array.from({length:41},(_,i)=>['S'+i,S(i+1,'Do it.','Done.')]))],
  ['SBN-TUTORIAL-OUTSIDE','error',ok+step('X1','Stray',S(3,'Do it.','Done.'),4)],
  ['SBN-TUTORIAL-OUTSIDE','error',ok+tutorial('T2','Second',[['Other',S(1,'Do it.','Done.')]])],
  ['SBN-TUTORIAL-EMPTY','warning',tutorial('T1','Boards',[])],
 ];
 for(const [code,severity,...parts] of cases){const r=await run(...parts),d=await draft(...parts);assert.ok(codes(r).includes(code),code+' '+JSON.stringify(r.diagnostics)+parts.join('').slice(-200));assert.equal(sev(r,code),severity,code);assert.equal(sev(d,code),severity,code+' while drafting');}
 const none=await verify(view(''),'review');assert.ok(codes(none).includes('SBN-TUTORIAL-EMPTY'));
});
test('a tutorial inside a tutorial and an object inside a step are reported',async()=>{
 const nested=`    element D as container : Outer\n        with\n${meta({kind:'tutorial',audience:'a'},12)}\n        element E as container : Inner\n            with\n${meta({kind:'tutorial',audience:'a'},16)}\n`;
 assert.ok(codes(await run(nested)).includes('SBN-TUTORIAL-OUTSIDE'));
 const r=q.computeTutorial([mk('t','T','tutorial',{audience:'a'},['a'])],[mk('a','A','step',{order:1,action:'a',outcome:'o'},['b']),mk('b','B','step',{order:2,action:'a',outcome:'o'})]);
 assert.deepEqual(r.issues.filter(i=>i.code==='SBN-TUTORIAL-OUTSIDE').map(i=>[i.key,i.error]),[['b',true]]);assert.equal(r.stepCount,1);
});
test('there is no diagnostic about the quality of a tutorial, and nothing is run, graded, tracked or certified',async()=>{
 const r=await run(tutorial('T1','Boards',[['Open',S(1,'Do.','Ok.',{diagram:'no-such-view-anywhere',state:'After step 1 nothing changes.'})]]));assert.deepEqual(codes(r),[],'a reference to a diagram that does not exist is not an error: it is only text');
 assert.ok(!q.computeTutorial.toString().match(/grade|score|certif|progress|learner/i));
});
