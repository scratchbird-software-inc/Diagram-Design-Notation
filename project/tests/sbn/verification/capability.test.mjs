import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const output=process.env.SBN_BUILD_ROOT??resolve('.work/builds/sbn');
const load=name=>import(pathToFileURL(resolve(output,`sbn/packages/${name}/src/index.js`)));
const {createRuntime,createCompleteRuntimeOptions}=await load('runtime');
const q=await import(pathToFileURL(resolve(output,'sbn/packages/profiles/src/capability.js')));
const example=readFileSync('website/examples/basics/218-capability-plan.sbnd','utf8');
const recipe=readFileSync('tooling/website/content/ai-recipes/capability.plan-1.txt','utf8');
const source=text=>({entry:'main.sbnd',files:[{id:'main.sbnd',text,revision:'1',encoding:'utf-8',writable:true}]});
async function verify(text,level='review'){const r=createRuntime(createCompleteRuntimeOptions());try{return await r.verifier.verifySources(source(text),{scope:{kind:'workarea'},purpose:'design',level});}finally{r.destroy();}}
const codes=r=>r.diagnostics.filter(d=>d.severity!=='info').map(d=>d.code);
const sev=(r,c)=>r.diagnostics.find(d=>d.code===c)?.severity;
const val=v=>typeof v==='string'?JSON.stringify(v):v;
const meta=(x,pad)=>Object.entries(x).filter(([,v])=>v!==undefined).map(([k,v])=>`${' '.repeat(pad)}metadata.x_capability.${k} ${val(v)}`).join('\n');
const obj=(id,title,x,pad=8)=>`${' '.repeat(pad)}element ${id} as object${title?' : '+title:''}\n${' '.repeat(pad+4)}with\n${meta(x,pad+8)}\n`;
const cap=(id,title,x={},children=[])=>`    element ${id} as container${title?' : '+title:''}\n        with\n${meta({kind:'capability',...x},12)}\n`+children.map(([t,y],k)=>obj(`${id}c${k}`,t,y,8)).join('');
const ev=(text,source,x={})=>[text,{kind:'evidence',source,...x}],act=(text,owner,due,status,x={})=>[text,{kind:'action',owner,due,status,...x}];
const LEVELS='Basic; Working; Strong; Expert';
const view=(levels,...parts)=>`version sbnd_v1.00\n\nview V as capability.plan@1\n    with\n        id "v"\n${levels===undefined?'':`        projection\n            options\n                levels ${val(levels)}\n`}${parts.join('')}`;
const ok=cap('C1','Data analysis',{current:'Working',target:'Expert'},[ev('Sales model','Review'),act('Course','Dana','June','planned')]);
const run=(levels,...parts)=>verify(view(levels,...parts),'review'),draft=(levels,...parts)=>verify(view(levels,...parts),'semantic');
// The input of the module for the worked plan (the same three capabilities as the conformance case capability-worked and the chapter).
const SCALE='Basic; Working; Strong; Expert',names=SCALE.split('; ');
const W={Data:{cur:'Working',tar:'Expert',ev:2,act:['in-progress','planned']},Present:{cur:'Basic',tar:'Working',ev:1,act:['done','dropped']},Coach:{cur:'Strong',tar:'Strong',ev:0,act:['done']}};
function worked(extra={},levels=SCALE){
 const caps=Object.entries(W).map(([n,w])=>({key:n,title:n,kind:'capability',current:w.cur,target:w.tar,members:[...Array.from({length:w.ev},(_,i)=>n+'e'+i),...w.act.map((_,i)=>n+'a'+i)],...(extra[n]??{})})),
  objs=Object.entries(W).flatMap(([n,w])=>[...Array.from({length:w.ev},(_,i)=>({key:n+'e'+i,title:'Evidence '+i,kind:'evidence',source:'A source',members:[]})),...w.act.map((s,i)=>({key:n+'a'+i,title:'Action '+i,kind:'action',owner:'Dana',due:'June',status:s,members:[]}))]);
 return q.computeCapability(caps,objs.map(o=>({...o,...(extra[o.key]??{})})),levels);
}
test('the example verifies with no diagnostic',async()=>{const r=await verify(example);assert.equal(r.outcome,'valid',JSON.stringify(r.diagnostics));assert.deepEqual(codes(r),[]);});
test('the recipe example verifies with no diagnostic',async()=>{const text=recipe.split('EXAMPLE:\n')[1].split('NOTES:')[0];const r=await verify(text);assert.equal(r.outcome,'valid',JSON.stringify(r.diagnostics));assert.deepEqual(codes(r),[]);assert.ok(recipe.length<2200);});
test('the worked plan: gaps, counts by status, totals, with an independent count',()=>{
 const r=worked(),by=n=>r.capabilities.find(c=>c.title===n);
 // The independent count: positions in the scale and loops over the authored data, not the module.
 const status=['planned','in-progress','done','dropped'];
 for(const [n,w] of Object.entries(W)){assert.equal(by(n).gap,names.indexOf(w.tar)-names.indexOf(w.cur),n);assert.deepEqual([...by(n).counts],status.map(s=>w.act.filter(x=>x===s).length),n);assert.equal(by(n).total,w.act.length);assert.equal(by(n).evidence.length,w.ev);}
 assert.deepEqual([by('Data').gap,by('Present').gap,by('Coach').gap],[2,1,0]);
 assert.deepEqual([by('Data').currentIndex,by('Data').targetIndex],[1,3]);
 assert.deepEqual([...r.counts],[1,1,2,1]);assert.equal(r.total,5);assert.equal(r.evidenceCount,3);assert.equal(r.actionCount,5);
 assert.equal(q.capabilityCaption(3,3,5),'3 capabilities, 3 evidence items, 5 actions');assert.equal(q.capabilityCaption(1,1,1),'1 capability, 1 evidence item, 1 action');
 assert.equal(q.capabilityGapText(2,1,3),'Gap: 2 levels (position 4 minus position 2)');assert.equal(q.capabilityGapText(-1,2,1),'Gap: -1 level (position 2 minus position 3)');assert.equal(q.capabilityGapText(0,2,2),'Gap: 0 levels (position 3 minus position 3)');
 assert.match(q.capabilityGapText(undefined,-1,-1),/not computed/);assert.deepEqual(r.issues,[]);
});
test('a zero gap and a negative gap are plain numbers; nothing is judged',()=>{
 const r=worked({Data:{current:'Expert',target:'Basic'}}),d=r.capabilities[0];assert.equal(d.gap,-3);assert.deepEqual(r.issues,[]);
 assert.ok(!q.computeCapability.toString().match(/score|rank|certif|competen|readiness|average|recommend|best|worst|overdue|late/i));
});
test('levels match the scale ignoring capital letters and extra spaces; one that is not in the scale is wrong and gives no gap',()=>{
 const r=worked({Data:{current:' working ',target:'EXPERT'}});assert.equal(r.capabilities[0].gap,2);assert.equal(r.capabilities[0].current,'working');assert.deepEqual(r.issues,[]);
 const u=worked({Data:{current:'Master'},Present:{target:'Intermediate'}});assert.equal(u.capabilities[0].gap,undefined);assert.equal(u.capabilities[1].gap,undefined);assert.equal(u.issues.filter(i=>i.error&&/not a level of the scale/.test(i.message)).length,2);
 const m=worked({Data:{current:undefined}});assert.equal(m.capabilities[0].gap,undefined);assert.deepEqual(m.issues.map(i=>[i.code,!!i.error,!!i.incomplete]),[['SBN-CAPABILITY-CAPABILITY',false,true]]);
});
test('the scale: 2 to 9 names, none empty, none twice; one that is not read gives no strip, no gap and one error only',()=>{
 for(const [levels,message] of [['Basic',/at least 2/],['A; B; C; D; E; F; G; H; I; J',/at most 9/],['Basic; ; Strong',/empty name/],['Basic; Strong;',/empty name/],['Basic; Strong; basic',/written twice/]]){
  const r=worked({},levels);assert.deepEqual([...r.levels],[],levels);assert.equal(r.issues.filter(i=>i.code==='SBN-CAPABILITY-LEVELS'&&i.error&&message.test(i.message)).length,1,levels);assert.ok(r.capabilities.every(c=>c.gap===undefined&&c.currentIndex===-1),levels);
  assert.equal(r.issues.filter(i=>/not a level of the scale/.test(i.message)).length,0,'no error for each level when the scale is not read');assert.ok(r.notDrawn.some(l=>l.startsWith('Levels not read: ')),levels);
 }
 assert.deepEqual([...worked({},'Learning; Confident').levels].length,2);assert.equal(worked({},'A;B;C;D;E;F;G;H;I').levels.length,9);
 const none=worked({},null);assert.deepEqual(none.issues.filter(i=>i.code==='SBN-CAPABILITY-LEVELS').map(i=>[!!i.error,!!i.incomplete]),[[false,true]]);
});
test('an action with no readable status is drawn and not counted; the due is text and is never read as a date',()=>{
 const r=worked({Data:{},Dataa0:{status:'finished'},Dataa1:{status:'Planned',due:'2026-02-30'}}),by=n=>r.capabilities.find(c=>c.title===n);
 assert.deepEqual([...by('Data').counts],[0,0,0,0]);assert.equal(by('Data').actions.length,2);assert.equal(r.total,3);
 assert.ok(r.notDrawn.some(l=>/Not counted \(status not read: finished\)/.test(l)));assert.ok(r.notDrawn.some(l=>/Not counted \(status not read: Planned\)/.test(l)));
 assert.equal(r.issues.filter(i=>i.error&&/unknown status word/.test(i.message)).length,2);assert.ok(!r.issues.some(i=>/date/.test(i.message)),'a due that is not a real date is not an error');assert.equal(by('Data').actions[1].due,'2026-02-30');
});
test('a missing value is a warning while drafting and an error in a review; a wrong value is an error in both',async()=>{
 const cases=[
  ['SBN-CAPABILITY-LEVELS',undefined,ok],
  ['SBN-CAPABILITY-CAPABILITY',LEVELS,ok+cap('C9','Extra',{target:'Strong'},[ev('A','S')])],
  ['SBN-CAPABILITY-CAPABILITY',LEVELS,ok+cap('C9','Extra',{current:'Basic'},[ev('A','S')])],
  ['SBN-CAPABILITY-KIND',LEVELS,ok+cap('C9','Extra',{current:'Basic',target:'Strong'},[['Unfinished',{note:'no kind'}]])],
  ['SBN-CAPABILITY-EVIDENCE',LEVELS,ok+cap('C9','Extra',{current:'Basic',target:'Strong'},[ev(undefined,'S')])],
  ['SBN-CAPABILITY-EVIDENCE',LEVELS,ok+cap('C9','Extra',{current:'Basic',target:'Strong'},[ev('A',undefined)])],
  ['SBN-CAPABILITY-ACTION',LEVELS,ok+cap('C9','Extra',{current:'Basic',target:'Strong'},[act(undefined,'Ana','May','planned')])],
  ['SBN-CAPABILITY-ACTION',LEVELS,ok+cap('C9','Extra',{current:'Basic',target:'Strong'},[act('A',undefined,'May','planned')])],
  ['SBN-CAPABILITY-ACTION',LEVELS,ok+cap('C9','Extra',{current:'Basic',target:'Strong'},[act('A','Ana',undefined,'planned')])],
  ['SBN-CAPABILITY-ACTION',LEVELS,ok+cap('C9','Extra',{current:'Basic',target:'Strong'},[act('A','Ana','May',undefined)])],
 ];
 for(const [code,levels,...parts] of cases){const d=await draft(levels,...parts),r=await run(levels,...parts);assert.ok(codes(d).includes(code),code+' '+JSON.stringify(d.diagnostics));assert.equal(sev(d,code),'warning',code+' while drafting');assert.equal(sev(r,code),'error',code+' in a review');}
});
test('each wrong value is an error and each other rule gives its code and severity',async()=>{
 assert.deepEqual(codes(await run(LEVELS,ok)),[]);
 const inside=(...c)=>ok+cap('C9','Extra',{current:'Basic',target:'Strong'},c);
 const cases=[
  ['SBN-CAPABILITY-LEVELS','error','Basic',ok],
  ['SBN-CAPABILITY-LEVELS','error','A; B; C; D; E; F; G; H; I; J',ok],
  ['SBN-CAPABILITY-LEVELS','error','Basic; ; Strong',ok],
  ['SBN-CAPABILITY-LEVELS','error','Basic; Strong; BASIC',ok],
  ['SBN-CAPABILITY-CAPABILITY','error',LEVELS,ok+cap('C9','Extra',{kind:'skill',current:'Basic',target:'Strong'},[ev('A','S')])],
  ['SBN-CAPABILITY-CAPABILITY','error',LEVELS,ok+cap('C9','Extra',{current:'Master',target:'Strong'},[ev('A','S')])],
  ['SBN-CAPABILITY-CAPABILITY','error',LEVELS,ok+cap('C9','Extra',{current:'Basic',target:'Intermediate'},[ev('A','S')])],
  ['SBN-CAPABILITY-CAPABILITY','warning',LEVELS,ok+cap('C9','data analysis',{current:'Basic',target:'Strong'},[ev('A','S')])],
  ['SBN-CAPABILITY-KIND','error',LEVELS,inside(['Odd',{kind:'task'}])],
  ['SBN-CAPABILITY-ACTION','error',LEVELS,inside(act('A','Ana','May','finished'))],
  ['SBN-CAPABILITY-ACTION','error',LEVELS,inside(act('A','Ana','May','Planned'))],
  ['SBN-CAPABILITY-OUTSIDE','error',LEVELS,ok+obj('X1','Stray',{kind:'evidence',source:'S'},4)],
  ['SBN-CAPABILITY-OUTSIDE','error',LEVELS,ok+obj('X2','Stray',{kind:'action',owner:'A',due:'B',status:'done'},4)],
  ['SBN-CAPABILITY-EMPTY','warning',LEVELS,ok+cap('C9','Extra',{current:'Basic',target:'Strong'})],
  ['SBN-CAPABILITY-EMPTY','warning',LEVELS,obj('X1','Stray',{kind:'evidence',source:'S'},4)],
 ];
 for(const [code,severity,levels,...parts] of cases){const r=await run(levels,...parts),d=await draft(levels,...parts);assert.ok(codes(r).includes(code),code+' '+JSON.stringify(r.diagnostics)+parts.join('').slice(-200));assert.equal(sev(r,code),severity,code);assert.equal(sev(d,code),severity,code+' while drafting');}
 const none=await verify(view(LEVELS),'review');assert.ok(codes(none).includes('SBN-CAPABILITY-EMPTY'));
});
test('a due that is not a date, a zero gap and a negative gap are no diagnostic at all',async()=>{
 const text=cap('C1','Reading',{current:'Strong',target:'Strong'},[act('A','Ana','2026-02-30','planned')])+cap('C2','Listening',{current:'Expert',target:'Basic'},[act('B','Ana','When the new hire starts','done')]);
 assert.deepEqual(codes(await run(LEVELS,text)),[]);
});
test('a capability with no title (a model built another way: in source the name of an element is its id) is a warning while drafting and an error in a review',()=>{
 const r=q.computeCapability([{key:'c',title:'',kind:'capability',current:'Basic',target:'Strong',members:['a']}],[{key:'a',title:'A',kind:'evidence',source:'S',members:[]}],LEVELS);
 assert.deepEqual(r.issues.filter(i=>i.code==='SBN-CAPABILITY-CAPABILITY').map(i=>[!!i.error,!!i.incomplete]),[[false,true]]);assert.equal(r.capabilities.length,1);
});
test('a capability inside a capability and an object inside an object are reported',async()=>{
 const nested=`    element D as container : Outer\n        with\n${meta({kind:'capability'},12)}\n        element E as container : Inner\n            with\n${meta({kind:'capability'},16)}\n`;
 assert.ok(codes(await run(LEVELS,nested)).includes('SBN-CAPABILITY-OUTSIDE'));
 const r=q.computeCapability([{key:'d',title:'D',kind:'capability',current:'Basic',target:'Strong',members:['a']}],[{key:'a',title:'A',kind:'evidence',source:'S',members:['b']},{key:'b',title:'B',kind:'evidence',source:'S',members:[]}],LEVELS);
 assert.deepEqual(r.issues.filter(i=>i.code==='SBN-CAPABILITY-OUTSIDE').map(i=>[i.key,i.error]),[['b',true]]);
});
test('there is no diagnostic about how good, far or late a plan is, and no built-in capability name',async()=>{
 const lopsided=cap('C1','Reading',{current:'Basic',target:'Expert'},[act('A','Ana','1999','dropped'),act('B','Ana','1999','dropped')])+cap('C2','Listening',{current:'Expert',target:'Basic'},[ev('E','S')]);
 assert.deepEqual(codes(await run(LEVELS,lopsided)),[]);
 const text=readFileSync('project/sbn/packages/profiles/src/capability.ts','utf8');assert.ok(!/score|certif|competen|ranking/i.test(text.replace(/\/\*\*[\s\S]*?\*\//g,'').replace(/^\s*\/\/.*$/gm,'')));
});
