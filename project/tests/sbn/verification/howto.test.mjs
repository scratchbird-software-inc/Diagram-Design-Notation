import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const output=process.env.SBN_BUILD_ROOT??resolve('.work/builds/sbn');
const load=name=>import(pathToFileURL(resolve(output,`sbn/packages/${name}/src/index.js`)));
const {createRuntime,createCompleteRuntimeOptions}=await load('runtime');
const q=await import(pathToFileURL(resolve(output,'sbn/packages/profiles/src/howto.js')));
const example=readFileSync('website/examples/basics/230-doc-howto.sbnd','utf8');
const source=text=>({entry:'main.sbnd',files:[{id:'main.sbnd',text,revision:'1',encoding:'utf-8',writable:true}]});
async function verify(text,level='review'){const r=createRuntime(createCompleteRuntimeOptions());try{return await r.verifier.verifySources(source(text),{scope:{kind:'workarea'},purpose:'design',level});}finally{r.destroy();}}
const codes=r=>r.diagnostics.filter(d=>d.severity!=='info').map(d=>d.code);
const sev=(r,c)=>r.diagnostics.find(d=>d.code===c)?.severity;
const val=v=>typeof v==='string'?JSON.stringify(v):v;
const meta=(x,pad)=>Object.entries(x).filter(([,v])=>v!==undefined).map(([k,v])=>`${' '.repeat(pad)}metadata.x_howto.${k} ${val(v)}`).join('\n');
const obj=(id,title,x,pad=4)=>`${' '.repeat(pad)}element ${id} as object${title?' : '+title:''}\n${' '.repeat(pad+4)}with\n${meta(x,pad+8)}\n`;
const goal=(id,title,x={})=>obj(id,title,{kind:'goal',...x}),pre=(id,title,x={})=>obj(id,title,{kind:'prerequisite',...x}),step=(id,action,order,x={})=>obj(id,action,{kind:'step',order,...x});
// An alternative with children written inside it: each child is [action, order, extras].
const alt=(id,name,stepNo,when,children=[],x={})=>`    element ${id} as container${name?' : '+name:''}\n        with\n${meta({kind:'alternative',step:stepNo,use_when:when,...x},12)}\n`+children.map(([a,o,e],k)=>obj(`${id}s${k}`,a,{kind:'step',order:o,...e},8)).join('');
const view=(...parts)=>`version sbnd_v1.00\n\nview V as doc.howto@1\n    with\n        id "v"\n${parts.join('')}`;
const ok=goal('G','Make tea')+pre('P1','A kettle')+step('S1','Boil the water',1)+step('S2','Pour the water',2,{check:'It is steaming'})+alt('A1','No kettle',1,'You have no kettle',[['Heat a pan',1]]);
const run=(...parts)=>verify(view(...parts),'review'),draft=(...parts)=>verify(view(...parts),'semantic');
// The input of the module for the worked how-to (the same goal, prerequisites, steps and alternative as the conformance case howto-worked and the chapter).
const G=[{key:'g',title:'Reset a password',kind:'goal'}],P=['The name of the account','A phone that can receive a code'];
const S=[[1,'Open the sign-in page','',''],[2,'Choose Forgot password','A code is sent',''],[3,'Type the code and a new password','','password-rules']];
const AS=[['No phone',2,'You cannot receive a code',[[1,'Call the help desk',''],[2,'Give the account name','The desk confirms it']]]];
function worked(extra={}){
 const objs=[...G.map(g=>({...g,members:[]})),...P.map((t,i)=>({key:'p'+i,title:t,kind:'prerequisite',members:[]})),...S.map(([order,title,check,runbook])=>({key:'s'+order,title,kind:'step',order,check,runbook,members:[]})),...AS.flatMap(([,,,kids],a)=>kids.map(([order,title,check],k)=>({key:`a${a}s${k}`,title,kind:'step',order,check,members:[]})))];
 const alts=AS.map(([name,stepNo,when,kids],a)=>({key:'a'+a,title:name,kind:'alternative',step:stepNo,useWhen:when,members:kids.map((_,k)=>`a${a}s${k}`)}));
 return q.computeHowto(alts.map(a=>({...a,...(extra[a.key]??{})})),objs.map(o=>({...o,...(extra[o.key]??{})})));
}
test('the example verifies with no diagnostic',async()=>{const r=await verify(example);assert.equal(r.outcome,'valid',JSON.stringify(r.diagnostics));assert.deepEqual(codes(r),[]);});
test('the worked how-to: the counts, with an independent count',()=>{
 const r=worked();
 // The independent count: a loop over the authored data, not the module.
 assert.equal(r.goal.text,'Reset a password');assert.equal(r.prerequisites.length,P.length);assert.deepEqual(r.steps.map(s=>s.order),[1,2,3]);
 assert.equal(r.withCheck,S.filter(s=>s[2]).length);assert.equal(r.withRunbook,S.filter(s=>s[3]).length);
 assert.equal(r.withAlternative,new Set(AS.map(a=>a[1])).size);assert.equal(r.alternatives,AS.length);assert.equal(r.alternativeSteps,AS.reduce((a,x)=>a+x[3].length,0));
 assert.deepEqual([r.withCheck,r.withRunbook,r.withAlternative,r.alternatives,r.alternativeSteps],[1,1,1,1,2]);
 assert.deepEqual(r.steps.map(s=>s.alternatives.length),[0,1,0]);assert.equal(r.steps[1].alternatives[0].name,'No phone');assert.deepEqual(r.steps[1].alternatives[0].steps.map(t=>t.order),[1,2]);
 assert.equal(q.howtoCaption(r.prerequisites.length,r.steps.length,r.alternatives),'2 prerequisites, 3 steps, 1 alternative');assert.equal(q.howtoCaption(1,1,0),'1 prerequisite, 1 step, 0 alternatives');assert.deepEqual(r.issues,[]);
});
test('steps are sorted by order and keep the number written; the written order of a list does not matter',()=>{
 const r=worked({s1:{order:9},s3:{order:1}});assert.deepEqual(r.steps.map(s=>[s.order,s.key]),[[1,'s3'],[2,'s2'],[9,'s1']]);assert.deepEqual(r.steps.map(s=>s.alternatives.length),[0,1,0],'an alternative follows the number of its step, not its place in the list');
});
test('what reads as an order or a step number',()=>{
 for(const [v,n] of [['1',1],['9',9],['10',10],['99',99]])assert.equal(q.howtoNumber(v),n,v);
 for(const v of ['0','100','01','2.5','two','-1','1e1',' ','']) assert.equal(q.howtoNumber(v),undefined,JSON.stringify(v));
 const r=worked({s1:{order:'01'},s2:{order:0},s3:{order:2.5}});assert.deepEqual(r.steps.length,0);assert.equal(r.issues.filter(i=>i.error&&i.code==='SBN-HOWTO-STEP').length,3);assert.equal(r.notDrawn.filter(l=>/^Step left out \(order not read/.test(l)).length,3);
});
test('an order used twice in one list is left out; an alternative may reuse the orders of the procedure',()=>{
 const r=worked({s3:{order:1}});assert.deepEqual(r.steps.map(s=>s.key),['s1','s2']);assert.ok(r.issues.some(i=>i.error&&/Two steps have the order 1/.test(i.message)));assert.ok(r.notDrawn.some(l=>/same order as an earlier step: 1/.test(l)));
 const a=worked({a0s1:{order:1}});assert.deepEqual(a.steps[1].alternatives[0].steps.map(t=>t.order),[1]);assert.ok(a.issues.some(i=>i.error&&/Two steps of the alternative No phone have the order 1/.test(i.message)));
 assert.deepEqual(worked().steps[1].alternatives[0].steps.map(t=>t.order),[1,2],'the alternative steps use the orders 1 and 2 as the procedure does');
});
test('an alternative that points at no step, with no step written or with a step that is not read is left out and listed with its steps',()=>{
 for(const [step,reason] of [[7,/points at no step: 7/],['',/no step written/],['first',/step not read: first/]]){
  const r=worked({a0:{step}});assert.equal(r.alternatives,0,String(step));assert.deepEqual(r.steps.map(s=>s.alternatives.length),[0,0,0]);
  assert.ok(r.notDrawn.some(l=>reason.test(l)&&/No phone/.test(l)&&/use instead when: You cannot receive a code/.test(l)),String(step));assert.ok(r.notDrawn.some(l=>/In the alternative left out: Call the help desk/.test(l)),String(step));assert.ok(r.notDrawn.some(l=>/In the alternative left out: Give the account name; check: The desk confirms it/.test(l)),String(step));
  const bad=r.issues.find(i=>i.code==='SBN-HOWTO-ALT'&&i.key==='a0');assert.ok(bad);assert.equal(!!bad.error,step!=='');assert.equal(!!bad.incomplete,step==='');
 }
});
test('more than 5 steps in an alternative: the first 5 in ascending order are read, the others are listed',()=>{
 const kids=Array.from({length:7},(_,k)=>({key:'x'+k,title:'Do '+(7-k),kind:'step',order:7-k,members:[]}));
 const r=q.computeHowto([{key:'a',title:'Long',kind:'alternative',step:1,useWhen:'Always',members:kids.map(k=>k.key)}],[{key:'s',title:'Go',kind:'step',order:1,members:[]},...kids]);
 assert.deepEqual(r.steps[0].alternatives[0].steps.map(t=>t.order),[1,2,3,4,5]);assert.equal(r.notDrawn.filter(l=>/more than 5 in the alternative Long/.test(l)).length,2);assert.ok(r.issues.some(i=>i.error&&/has 7 steps; at most 5/.test(i.message)));
 assert.equal(q.HOWTO_ALT_STEPS_MAX,5);assert.equal(q.HOWTO_ORDER_MAX,99);
});
test('several alternatives on one step stand in the order written; a goal twice leaves the second out',()=>{
 const r=q.computeHowto([{key:'a',title:'First',kind:'alternative',step:1,useWhen:'x',members:[]},{key:'b',title:'Second',kind:'alternative',step:1,useWhen:'y',members:[]}],[{key:'g1',title:'One',kind:'goal',members:[]},{key:'g2',title:'Two',kind:'goal',members:[]},{key:'s',title:'Go',kind:'step',order:1,members:[]}]);
 assert.deepEqual(r.steps[0].alternatives.map(a=>a.name),['First','Second']);assert.equal(r.withAlternative,1);assert.equal(r.alternatives,2);assert.equal(r.goal.text,'One');assert.ok(r.notDrawn.some(l=>/Goal left out \(a goal is already written\): Two/.test(l)));assert.ok(r.issues.some(i=>i.error&&i.code==='SBN-HOWTO-GOAL'));
});
test('a missing value is a warning while drafting and an error in a review; a wrong value is an error in both',async()=>{
 const cases=[
  ['SBN-HOWTO-KIND',ok+obj('X1','No kind',{note:'x'})],
  ['SBN-HOWTO-KIND',ok+'    element X2 as container : Unfinished\n        with\n            metadata.x_howto.note "x"\n'],
  ['SBN-HOWTO-GOAL',goal('G',undefined)+step('S1','Boil the water',1)],
  ['SBN-HOWTO-GOAL',pre('P1','A kettle')+step('S1','Boil the water',1)],
  ['SBN-HOWTO-PREREQ',ok+pre('P9',undefined)],
  ['SBN-HOWTO-STEP',ok+step('S9','Another',undefined)],
  ['SBN-HOWTO-STEP',ok+step('S9',undefined,3)],
  ['SBN-HOWTO-ALT',ok+alt('A9',undefined,1,'Because',[['Do it',1]])],
  ['SBN-HOWTO-ALT',ok+alt('A9','Name',1,undefined,[['Do it',1]])],
  ['SBN-HOWTO-ALT',ok+alt('A9','Name',undefined,'Because',[['Do it',1]])],
  ['SBN-HOWTO-STEP',ok+alt('A9','Name',1,'Because',[['Do it',undefined]])],
 ];
 for(const [code,...parts] of cases){const d=await draft(...parts),r=await run(...parts);assert.ok(codes(d).includes(code),code+' '+JSON.stringify(d.diagnostics));assert.equal(sev(d,code),'warning',code+' while drafting');assert.equal(sev(r,code),'error',code+' in a review');}
});
test('each wrong value is an error and each other rule gives its code and severity',async()=>{
 assert.deepEqual(codes(await run(ok)),[]);
 const cases=[
  ['SBN-HOWTO-KIND','error',ok+obj('X1','Odd',{kind:'task'})],
  ['SBN-HOWTO-KIND','error',ok+'    element X2 as container : Odd\n        with\n            metadata.x_howto.kind branch\n'],
  ['SBN-HOWTO-KIND','error',ok+alt('A9','Name',1,'Because',[['Odd',1,{kind:'task'}]])],
  ['SBN-HOWTO-GOAL','error',ok+goal('G2','Make coffee')],
  ['SBN-HOWTO-STEP','error',ok+step('S9','Zero',0)],
  ['SBN-HOWTO-STEP','error',ok+step('S9','Hundred',100)],
  ['SBN-HOWTO-STEP','error',ok+step('S9','Words','two')],
  ['SBN-HOWTO-STEP','error',ok+step('S9','Half',2.5)],
  ['SBN-HOWTO-STEP','error',ok+step('S9','Again',2)],
  ['SBN-HOWTO-STEP','error',ok+alt('A9','Name',1,'Because',[['One',1],['Same',1]])],
  ['SBN-HOWTO-ALT','error',ok+alt('A9','Name',7,'Because',[['Do it',1]])],
  ['SBN-HOWTO-ALT','error',ok+alt('A9','Name','first','Because',[['Do it',1]])],
  ['SBN-HOWTO-ALT','error',ok+alt('A9','Name',1,'Because',Array.from({length:6},(_,k)=>['Do '+k,k+1]))],
  ['SBN-HOWTO-ALT','warning',ok+alt('A9','Name',1,'Because',[])],
  ['SBN-HOWTO-OUTSIDE','error',ok+'    element A8 as container : Outer\n        with\n            metadata.x_howto.kind alternative\n            metadata.x_howto.step 1\n            metadata.x_howto.use_when "x"\n'+'        element A7 as container : Inner\n            with\n                metadata.x_howto.kind alternative\n'],
  ['SBN-HOWTO-OUTSIDE','error',ok+'    element A8 as container : Outer\n        with\n            metadata.x_howto.kind alternative\n            metadata.x_howto.step 1\n            metadata.x_howto.use_when "x"\n'+obj('G9','Inside',{kind:'goal'},8)],
  ['SBN-HOWTO-EMPTY','warning',goal('G','Make tea')],
 ];
 for(const [code,severity,...parts] of cases){const r=await run(...parts),d=await draft(...parts);assert.ok(codes(r).includes(code),code+' '+JSON.stringify(r.diagnostics)+parts.join('').slice(-200));assert.equal(sev(r,code),severity,code+' '+parts.join('').slice(-120));assert.equal(sev(d,code),severity,code+' while drafting');}
 const none=await verify(view(),'review');assert.ok(codes(none).includes('SBN-HOWTO-EMPTY'));assert.ok(!codes(none).includes('SBN-HOWTO-GOAL'),'an empty view needs no goal');
});
test('an alternative that points at no step is an error in both levels (a wrong value), and nothing else is said about a procedure',async()=>{
 const parts=[ok,alt('A9','Name',7,'Because',[['Do it',1]])];
 const r=await run(...parts),d=await draft(...parts);for(const x of [r,d]){const f=x.diagnostics.find(i=>i.code==='SBN-HOWTO-ALT');assert.equal(f.severity,'error');assert.match(f.message,/points at step 7, which is not a step/);}
 const lopsided=goal('G','Anything')+step('S1','One',1,{check:'a',runbook:'b'})+step('S2','Two',99)+alt('A1','Named',99,'Sometimes',[['Do it',1]]);
 assert.ok(!codes(await run(lopsided)).includes('SBN-HOWTO-STEP'));
 assert.ok(!q.computeHowto.toString().match(/\bdone\b|ticked|grade|publish|resolve|fetch|execut|score|recommend/i));
});
test('a draft how-to can have one goal and nothing else, and the rules never mention a state of a step',()=>{
 const r=q.computeHowto([],[{key:'g',title:'Make tea',kind:'goal',members:[]}]);assert.equal(r.steps.length,0);assert.deepEqual(r.issues.map(i=>i.code),['SBN-HOWTO-EMPTY']);
 const e=q.computeHowto([],[]);assert.deepEqual(e.issues.map(i=>i.code),['SBN-HOWTO-EMPTY']);
});
test('an object inside an object (a model built another way: the source does not allow nested objects) is reported once',()=>{
 const r=q.computeHowto([],[{key:'a',title:'A',kind:'prerequisite',members:['b']},{key:'b',title:'B',kind:'prerequisite',members:[]}]);
 assert.deepEqual(r.issues.filter(i=>i.code==='SBN-HOWTO-OUTSIDE').map(i=>[i.key,i.error]),[['b',true]]);
});
test('every code of the module is in the rules file, and the worked case is named in the chapter',()=>{
 const code=readFileSync('project/sbn/packages/profiles/src/howto.ts','utf8'),rules=readFileSync('standard/codex/DOC-HOWTO-RULES.md','utf8'),chapter=readFileSync('standard/presentation/rendering-doc-howto.md','utf8');
 const codes=[...new Set(code.match(/SBN-HOWTO-[A-Z]+/g))];assert.deepEqual(codes.sort(),['SBN-HOWTO-ALT','SBN-HOWTO-EMPTY','SBN-HOWTO-GOAL','SBN-HOWTO-KIND','SBN-HOWTO-OUTSIDE','SBN-HOWTO-PREREQ','SBN-HOWTO-STEP']);
 for(const c of codes){assert.ok(rules.includes('`'+c+'`'),c+' in the rules');}
 for(const slug of ['howto-worked']) assert.ok(chapter.includes(slug),slug+' in the chapter');
});
