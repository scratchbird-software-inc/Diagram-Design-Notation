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
const a3=await import(pathToFileURL(resolve(output,'sbn/packages/profiles/src/a3.js')));
const example=readFileSync('website/examples/basics/160-a3-sheet.sbnd','utf8');
const source=text=>({entry:'main.sbnd',files:[{id:'main.sbnd',text,revision:'1',encoding:'utf-8',writable:true}]});
const context={checkpoint:async()=>{}};
async function verify(text,level='review'){const r=createRuntime(createCompleteRuntimeOptions());try{return await r.verifier.verifySources(source(text),{scope:{kind:'workarea'},purpose:'design',level});}finally{r.destroy();}}
async function scene(text,id='sheet'){
 const runtime=createRuntime(createCompleteRuntimeOptions());
 try{
  await runtime.open(source(text));
  const snapshot=runtime.snapshot(),definition=createCompletePresentationPack().registrations.projections.find(p=>p.id===getProfile('a3.sheet@1').projection);
  const input={snapshot,scope:{kind:'view',target:{file:'main.sbnd',id}},resolvedProperties:{},fontGeneration:'f',styleGeneration:'s'};
  const requests=await definition.measure(input,context);
  return await definition.project(input,{revision:snapshot.revision,versions:snapshot.versions,fingerprint:snapshot.semanticFingerprint,fontGeneration:'f',coverage:snapshot.coverage,measurements:Object.fromEntries(requests.map(r=>[r.id,{width:r.text.length*9}]))},context);
 }finally{runtime.destroy();}
}
const texts=item=>(item.primitives??[]).filter(p=>p.kind==='text').flatMap(p=>p.runs.map(r=>r.text));
const diagnostics=report=>report.diagnostics.filter(d=>d.severity!=='info');
const codes=report=>diagnostics(report).map(d=>d.code);
const severity=(report,code)=>diagnostics(report).find(d=>d.code===code)?.severity;
const WORD_KEYS=['kind'];
const entry=(id,title,o={})=>`        element ${id} as object : ${title}\n${Object.keys(o).length?`            with\n${Object.entries(o).map(([k,v])=>`                metadata.x_a3.${k} ${typeof v==='string'&&!WORD_KEYS.includes(k)?JSON.stringify(v):v}\n`).join('')}`:''}`;
const sect=(id,s,...entries)=>`    element ${id} as container : ${id}\n${s?`        with\n            metadata.x_a3.section ${s}\n`:''}${entries.join('')}`;
const view=(options,...parts)=>`version sbnd_v1.00\n\nview sheet as a3.sheet@1\n    with\n        id "sheet"\n${options?`        projection\n            options\n${Object.entries(options).map(([k,v])=>`                ${k} ${JSON.stringify(v)}\n`).join('')}`:''}${parts.join('')}`;
const S=['background','current','target','analysis','countermeasures','plan','followup'];
const NAMES=['Background','Current condition','Target','Analysis','Countermeasures','Plan','Follow-up'];
// A sheet whose seven sections each hold one entry; `o` changes a section: {target: {entries:[...]}}.
const measure=(id,title,o)=>entry(id,title,{kind:'measure',...o});
const full=(o={},more=[],options)=>view(options,...S.map((s,i)=>{const c=o[s]??{};return sect(s[0].toUpperCase()+s.slice(1),c.section??s,...(c.entries??[s==='target'?measure('T'+i,'Late orders',{baseline:18,target:5}):entry('E'+i,'Entry '+(i+1),{kind:'fact'})]))}),...more);

test('the example verifies with no diagnostics at review level',async()=>{
 const report=await verify(example);
 assert.equal(report.outcome,'valid',JSON.stringify(report.diagnostics));
 assert.deepEqual(codes(report),[]);
});
test('the example draws the seven numbers, names and descriptions, the header, the figures, the owner counts and the kinds',async()=>{
 const t=(await scene(example)).upsert.flatMap(texts);
 for(const s of [...NAMES,'1','7','Owner: Priya Nair, operations','Date: 2026-12-01','2 of 2 actions have an owner','1 of 1 action has an owner','18 -> 5 percent','Baseline 18 percent','Target 5 percent','Due: 2026-12-15','Owner: Omar','fact','measure','action','evidence','Why this matters','How we will check it worked'])assert.ok(t.includes(s),s);
});
test('the seven sections are drawn in two columns, whatever order they are written in',async()=>{
 const text=view(null,...[...S].reverse().map(s=>sect(s,s,entry('E'+s,'Entry '+s,{kind:'fact'}))));
 const items=(await scene(text)).upsert,at=word=>items.find(i=>texts(i).includes(word)).bounds;
 const b=S.map(s=>at('Entry '+s));
 assert.equal(new Set(b.slice(0,4).map(x=>x.x)).size,1);assert.equal(new Set(b.slice(4).map(x=>x.x)).size,1);assert.ok(b[4].x>b[0].x);
 for(const [i,j] of [[0,1],[1,2],[2,3],[4,5],[5,6]])assert.ok(b[j].y>b[i].y);
 assert.equal(b[0].width,b[4].width);
});
test('the header strip is drawn only when an owner or a date is given',async()=>{
 const none=(await scene(full())).upsert.flatMap(texts);assert.ok(!none.some(s=>s.startsWith('Owner:')||s.startsWith('Date:')));
 const one=(await scene(full({},[],{date:'1 Dec'}))).upsert.flatMap(texts);assert.ok(one.includes('Date: 1 Dec'));assert.ok(!one.some(s=>s.startsWith('Owner:')));
});
test('a section with no name is a warning while drafting and an error in a review; an unknown name is always an error',async()=>{
 const text=full({plan:{section:''}});
 const draft=await verify(text,'semantic'),review=await verify(text,'review');
 assert.equal(draft.outcome,'valid');assert.equal(severity(draft,'SBN-A3-SECTION'),'warning');
 assert.equal(review.outcome,'invalid');assert.equal(severity(review,'SBN-A3-SECTION'),'error');
 const unknown=await verify(full({plan:{section:'results'}}),'semantic');
 assert.equal(unknown.outcome,'invalid',JSON.stringify(unknown.diagnostics));assert.ok(codes(unknown).includes('SBN-A3-SECTION'));
});
test('two containers for the same section is the error SBN-A3-SECTION; both are drawn in the one section',async()=>{
 const text=full({},[sect('Again','current',entry('X','Second current entry',{kind:'fact'}))]);
 const report=await verify(text,'semantic');
 assert.equal(report.outcome,'invalid');assert.ok(codes(report).includes('SBN-A3-SECTION'));
 const items=(await scene(text)).upsert,at=word=>items.find(i=>texts(i).includes(word)).bounds;
 assert.equal(at('Entry 2').x,at('Second current entry').x);assert.ok(at('Second current entry').y>at('Entry 2').y);
});
test('an entry written outside any section is listed under the sheet with the same code (a draft warning, a review error)',async()=>{
 const text=full({},['    element X as object : Loose entry\n']);
 const draft=await verify(text,'semantic'),review=await verify(text,'review');
 assert.equal(draft.outcome,'valid');assert.deepEqual(codes(draft),['SBN-A3-SECTION']);assert.equal(review.outcome,'invalid');
 assert.ok((await scene(text)).upsert.some(i=>texts(i).includes('Loose entry (no section)')));
});
test('a section with no entries, or no container, is the warning SBN-A3-EMPTY',async()=>{
 const r=await verify(full({background:{entries:[]}}));
 assert.equal(r.outcome,'valid');assert.deepEqual(codes(r),['SBN-A3-EMPTY']);assert.equal(severity(r,'SBN-A3-EMPTY'),'warning');
 const noContainer=view(null,...S.filter(s=>s!=='followup').map((s,i)=>sect(s,s,s==='target'?measure('T','Late orders',{target:5}):entry('E'+i,'Entry '+i,{kind:'fact'}))));
 assert.deepEqual(codes(await verify(noContainer)),['SBN-A3-EMPTY']);
 assert.ok((await scene(noContainer)).upsert.some(i=>texts(i).includes('None written')));
});
test('a Target section with no measure that has a numeric target is the warning SBN-A3-TARGET',async()=>{
 for(const entries of [[entry('T','Fewer late orders',{kind:'fact'})],[measure('T','Late orders',{baseline:18})],[measure('T','Late orders',{kind:'fact',target:5})].map(e=>e.replace('kind measure','kind fact'))]){
  const r=await verify(full({target:{entries}}));assert.equal(r.outcome,'valid');assert.deepEqual(codes(r),['SBN-A3-TARGET']);assert.equal(severity(r,'SBN-A3-TARGET'),'warning');
 }
 assert.deepEqual(codes(await verify(full({target:{entries:[]}}))).sort(),['SBN-A3-EMPTY','SBN-A3-TARGET']);
 assert.deepEqual(codes(await verify(full())),[]);
});
test('countermeasures with an empty Analysis is the warning SBN-A3-ANALYSIS',async()=>{
 const r=await verify(full({analysis:{entries:[]}}));
 assert.ok(codes(r).includes('SBN-A3-ANALYSIS'));assert.equal(severity(r,'SBN-A3-ANALYSIS'),'warning');
 const ok=await verify(full({countermeasures:{entries:[]},analysis:{entries:[]}}));assert.ok(!codes(ok).includes('SBN-A3-ANALYSIS'));
});
test('an action with no owner is the warning SBN-A3-OWNER, in any section; a fact with no owner is not',async()=>{
 const r=await verify(full({plan:{entries:[entry('A','An action',{kind:'action'})]}}));
 assert.deepEqual(codes(r),['SBN-A3-OWNER']);assert.equal(severity(r,'SBN-A3-OWNER'),'warning');
 const other=await verify(full({analysis:{entries:[entry('A','An action',{kind:'action'})]}}));assert.deepEqual(codes(other),['SBN-A3-OWNER']);
 assert.deepEqual(codes(await verify(full({plan:{entries:[entry('A','An action',{kind:'action',owner:'Dana'})]}}))),[]);
});
test('the owner counts are drawn in Countermeasures and Plan only, and only when the section has an action',async()=>{
 const acts=[entry('A','One',{kind:'action',owner:'Dana'}),entry('B','Two',{kind:'action'}),entry('C','Three',{kind:'action',owner:' '}),entry('D','A fact',{kind:'fact',owner:'Omar'})];
 const t=(await scene(full({countermeasures:{entries:acts},plan:{entries:[entry('E','Only one',{kind:'action',owner:'Dana'})]},analysis:{entries:[entry('G','An analysis action',{kind:'action',owner:'Dana'})]}}))).upsert.flatMap(texts);
 assert.equal(t.filter(s=>s==='1 of 3 actions have an owner').length,1);assert.equal(t.filter(s=>s==='1 of 1 action has an owner').length,1);
 assert.equal(t.filter(s=>/ actions? ha(s|ve) an owner/.test(s)).length,2);
 assert.ok(!(await scene(full())).upsert.flatMap(texts).some(s=>/ha(s|ve) an owner/.test(s)));
});
test('a due date that is not a real date is the error SBN-A3-DATE; due is read on actions only',async()=>{
 for(const due of ['next week','2026-02-30','2026-13-01','12/01/2026']){const r=await verify(full({plan:{entries:[entry('A','An action',{kind:'action',owner:'Dana',due})]}}),'semantic');assert.equal(r.outcome,'invalid',due);assert.deepEqual(codes(r),['SBN-A3-DATE']);assert.equal(severity(r,'SBN-A3-DATE'),'error');}
 assert.deepEqual(codes(await verify(full({plan:{entries:[entry('A','An action',{kind:'action',owner:'Dana',due:'2028-02-29'})]}}))),[]);
 const fact=await verify(full({plan:{entries:[entry('A','A fact',{kind:'fact',due:'soon'})]}}));assert.ok(!codes(fact).includes('SBN-A3-DATE'));
 assert.ok(!(await scene(full({plan:{entries:[entry('A','A fact',{kind:'fact',due:'soon'})]}}))).upsert.flatMap(texts).some(s=>s.startsWith('Due:')));
});
test('a baseline or target that is not a number is the error SBN-A3-NUMBER; it is read on measures only',async()=>{
 for(const bad of [{baseline:'high'},{target:'low'}]){const r=await verify(full({target:{entries:[measure('T','Late orders',{baseline:18,target:5,...bad})]}}),'semantic');assert.equal(r.outcome,'invalid');assert.ok(codes(r).includes('SBN-A3-NUMBER'));assert.equal(severity(r,'SBN-A3-NUMBER'),'error');}
 const fact=await verify(full({background:{entries:[entry('F','A fact',{kind:'fact',target:'low'})]}}));assert.ok(!codes(fact).includes('SBN-A3-NUMBER'));
});
test('a kind outside the four words is an error of the schema',async()=>{
 const r=await verify(full({background:{entries:[entry('F','A thing',{kind:'idea'})]}}),'semantic');assert.equal(r.outcome,'invalid',JSON.stringify(r.diagnostics));
});
test('a measure is drawn as written, with no arithmetic',async()=>{
 const t=(await scene(full({target:{entries:[measure('T','Late orders',{baseline:12.5,target:8,unit:'min'}),measure('U','Only a baseline',{baseline:3}),measure('V','Only a target',{target:9,unit:'kg'})]}}))).upsert.flatMap(texts);
 for(const s of ['12.5 -> 8 min','Baseline 3','Target 9 kg'])assert.ok(t.includes(s),s);
});
test('the placing is by the order written; the owner counts and the figures come from the module',()=>{
 const {computeA3,A3_SECTIONS,a3Name,a3Description,a3OwnerText,a3MeasureText}=a3;
 assert.deepEqual([...A3_SECTIONS],S);assert.deepEqual(S.map(s=>a3Name(s)),NAMES);assert.equal(a3Description('analysis'),'Why it is happening');
 assert.equal(a3OwnerText(2,3),'2 of 3 actions have an owner');assert.equal(a3OwnerText(1,1),'1 of 1 action has an owner');
 assert.equal(a3MeasureText({baseline:1,target:2,unit:'m'}),'1 -> 2 m');assert.equal(a3MeasureText({unit:'m'}),'');
 const r=computeA3([{key:'c1',title:'x',section:'plan',members:['b','a']},{key:'c2',title:'y',section:' current ',members:['c']},{key:'c3',title:'z',section:'plan',members:[]}],[{key:'a',title:'A',kind:'action',owner:'Dana'},{key:'b',title:'B',kind:'action'},{key:'c',title:'C',note:' n '},{key:'d',title:'D'}]);
 assert.deepEqual(r.sections.map(p=>p.entries.map(e=>e.key)),[[],['c'],[],[],[],['b','a'],[]]);
 assert.equal(r.sections[5].actions,2);assert.equal(r.sections[5].owned,1);assert.equal(r.sections[1].entries[0].note,'n');
 assert.deepEqual(r.unplaced.map(e=>e.key),['d']);
 assert.deepEqual(r.issues.map(i=>i.code).sort(),['SBN-A3-EMPTY','SBN-A3-EMPTY','SBN-A3-EMPTY','SBN-A3-EMPTY','SBN-A3-EMPTY','SBN-A3-OWNER','SBN-A3-SECTION','SBN-A3-SECTION']);
});
