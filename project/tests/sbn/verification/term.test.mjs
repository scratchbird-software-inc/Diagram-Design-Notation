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
const q=await import(pathToFileURL(resolve(output,'sbn/packages/profiles/src/term.js')));
const example=readFileSync('website/examples/basics/206-linked-glossary.sbnd','utf8');
const source=text=>({entry:'main.sbnd',files:[{id:'main.sbnd',text,revision:'1',encoding:'utf-8',writable:true}]});
const context={checkpoint:async()=>{}};
async function verify(text,level='review'){const r=createRuntime(createCompleteRuntimeOptions());try{return await r.verifier.verifySources(source(text),{scope:{kind:'workarea'},purpose:'design',level});}finally{r.destroy();}}
async function scene(text,id='view'){
 const runtime=createRuntime(createCompleteRuntimeOptions());
 try{
  await runtime.open(source(text));
  const snapshot=runtime.snapshot(),definition=createCompletePresentationPack().registrations.projections.find(p=>p.id===getProfile('term.glossary@1').projection);
  const input={snapshot,scope:{kind:'view',target:{file:'main.sbnd',id}},resolvedProperties:{},fontGeneration:'f',styleGeneration:'s'};
  const requests=await definition.measure(input,context);
  return await definition.project(input,{revision:snapshot.revision,versions:snapshot.versions,fingerprint:snapshot.semanticFingerprint,fontGeneration:'f',coverage:snapshot.coverage,measurements:Object.fromEntries(requests.map(r=>[r.id,{width:r.text.length*7}]))},context);
 }finally{runtime.destroy();}
}
const texts=item=>(item.primitives??[]).filter(p=>p.kind==='text').flatMap(p=>p.runs.map(r=>r.text));
const diagnostics=report=>report.diagnostics.filter(d=>d.severity!=='info');
const codes=report=>diagnostics(report).map(d=>d.code);
const severity=(report,code)=>diagnostics(report).find(d=>d.code===code)?.severity;
const val=v=>typeof v==='string'?JSON.stringify(v):v;
const meta=x=>Object.entries(x).filter(([,v])=>v!==undefined).map(([k,v])=>`metadata.x_term.${k} ${val(v)}`);
const entry=(id,title,m={})=>`    element ${id} as object : ${title}\n        with\n${meta(m).map(l=>'            '+l).join('\n')}\n`;
const OPT={term_record:'Words'};
const tm=(id,m={})=>entry(id,id,{kind:'term',definition:'A definition.',...m});
const view=(options,...parts)=>`version sbnd_v1.00\n\nview view as term.glossary@1\n    with\n        id "view"\n${Object.keys(options).length?`        projection\n            options\n${Object.entries(options).map(([k,v])=>`                ${k} ${JSON.stringify(v)}`).join('\n')}\n`:''}${parts.join('')}`;
const all=async(text,id)=>(await scene(text,id)).upsert.flatMap(texts);
const base=(...extra)=>view(OPT,tm('Water',{narrower:'Rain',status:'approved'}),tm('Rain',{broader:'Water',status:'draft'}),...extra);
const cv=(...s)=>q.computeTerm(s.map((x,i)=>({key:'k'+i,title:'T'+i,kind:'term',definition:'d',...x})),{record:'P'});
const one=async(text)=>{const r=await verify(text,'review');assert.equal(r.outcome,'valid',JSON.stringify(r.diagnostics));return r;};

test('the example verifies with no diagnostic at review level and draws the band, the table, the links, the outline and the caption',async()=>{
 const report=await verify(example);
 assert.equal(report.outcome,'valid',JSON.stringify(report.diagnostics));
 assert.deepEqual(codes(report),[]);
 const t=await all(example,'kitchen-handbook');
 for(const s of ['Terms of the kitchen handbook','Scope: Food safety','Terms','Broader and narrower','T1','T10','Aliases','Definition','Links','approved','deprecated','narrower: T2 Cross','replaced by: T7 Use-by date'])assert.ok(t.some(x=>x===s||x.startsWith(s)),s);
 assert.ok(t.includes('10 terms: draft 2, approved 7, deprecated 1; 21 links, 0 unmatched'));
});
test('links match a label or an id ignoring capital letters and spaces at both ends; the first wins; unmatched links are kept as written',()=>{
 const r=cv({title:'Draft',id:'d1'},{title:'draft'},{title:'Ana',id:'a-1',broader:' DRAFT ; A-1 ; Nothing',replaced_by:'d1'});
 assert.deepEqual(r.terms[2].links.map(l=>[l.group,l.at]),[['broader',0],['broader',2],['broader',-1],['replaced by',0]]);
 assert.deepEqual(r.problems.map(p=>p.code).sort(),['SBN-TERM-DEPRECATED','SBN-TERM-DUPLICATE','SBN-TERM-LINK','SBN-TERM-SELF']);
});
test('the caption is written as specified',()=>{
 const cap=(...s)=>q.termCaption(cv(...s));
 assert.equal(cap(),'0 terms; 0 links, 0 unmatched');
 assert.equal(cap({status:'approved',related:'Zed'}),'1 term: approved 1; 1 link, 1 unmatched');
 assert.equal(cap({status:'deprecated',replaced_by:'T1'},{status:'draft'},{status:'weird'},{}),'4 terms: draft 1, deprecated 1; 1 link, 0 unmatched');
});
test('an element with an unknown or missing kind is not counted and is listed under the last heading',()=>{
 const r=q.computeTerm([{key:'a',title:'A',kind:'scheme'},{key:'b',title:'B'},{key:'c',title:'C',kind:'term',definition:'d'}],{record:'P'});
 assert.equal(r.others.length,2);assert.equal(q.termCaption(r),'1 term; 0 links, 0 unmatched');
});
test('the outline: roots first, children in the order written, a term with two parents under each, a cycle broken at the first repeat',()=>{
 const o=r=>r.outline.map(x=>[x.at,x.depth,x.repeat]);
 assert.deepEqual(o(cv({title:'A',narrower:'B'},{title:'B'},{title:'C',broader:'B'})),[[0,0,false],[1,1,false],[2,2,false]]);
 assert.deepEqual(o(cv({title:'A'},{title:'B'},{title:'C',broader:'A;B'})),[[0,0,false],[2,1,false],[1,0,false],[2,1,false]]);
 assert.deepEqual(o(cv({title:'A',broader:'B'},{title:'B',broader:'A'})),[[0,0,false],[1,1,false],[0,2,true]]);
});
test('SBN-TERM-RECORD is a warning while drafting and an error in a review',async()=>{
 const text=view({},tm('Water'));
 const d=await verify(text,'semantic'),r=await verify(text,'review');
 assert.equal(d.outcome,'valid');assert.equal(severity(d,'SBN-TERM-RECORD'),'warning');assert.equal(r.outcome,'invalid');assert.equal(severity(r,'SBN-TERM-RECORD'),'error');
 assert.deepEqual(codes(await verify(base(),'review')),[]);
});
test('SBN-TERM-KIND: an unknown kind is an error; a missing kind is a warning while drafting and an error in a review',async()=>{
 const miss=base(entry('X','Something',{id:'x'}));
 const d=await verify(miss,'semantic'),r=await verify(miss,'review');
 assert.equal(d.outcome,'valid');assert.equal(severity(d,'SBN-TERM-KIND'),'warning');assert.equal(r.outcome,'invalid');assert.equal(severity(r,'SBN-TERM-KIND'),'error');
 const bad=base(entry('X','Something',{kind:'scheme'}));
 const u=await verify(bad,'semantic');assert.equal(u.outcome,'invalid');assert.equal(severity(u,'SBN-TERM-KIND'),'error');
 for(const text of [miss,bad]){const t=await all(text);assert.ok(t.includes('Kind missing or unknown'));assert.ok(t.some(x=>x.includes('Something')));}
});
test('SBN-TERM-STATUS: only draft, approved and deprecated are accepted (also not with a capital)',async()=>{
 for(const w of ['Approved','final'])assert.equal(severity(await verify(base(tm('Zed',{status:w})),'semantic'),'SBN-TERM-STATUS'),'error',w);
 for(const w of ['draft','approved'])assert.deepEqual(codes(await verify(base(tm('Zed',{status:w})),'review')),[],w);
 assert.deepEqual(codes(await verify(base(tm('Zed',{status:'deprecated',replaced_by:'Water'})),'review')),[]);
});
test('SBN-TERM-LINK, -SELF, -BROADER, -DEPRECATED, -DEFINITION, -DUPLICATE, -ALIAS and -EMPTY are warnings (never an error in a review)',async()=>{
 let r=await one(base(tm('Zed',{related:'Ghost'})));assert.deepEqual(codes(r),['SBN-TERM-LINK']);
 r=await one(base(tm('Zed',{related:'zed'})));assert.deepEqual(codes(r),['SBN-TERM-SELF']);
 r=await one(base(tm('Zed',{broader:'Rain'}),tm('Yak',{narrower:'Zed'}),tm('Xu',{broader:'Yak'})));assert.deepEqual(codes(r),[]);
 r=await one(view(OPT,tm('A',{broader:'B'}),tm('B',{broader:'C'}),tm('C',{broader:'A'})));assert.deepEqual(codes(r),['SBN-TERM-BROADER']);
 r=await one(view(OPT,tm('A',{broader:'B',narrower:'B'}),tm('B')));assert.deepEqual(codes(r),['SBN-TERM-BROADER','SBN-TERM-BROADER']);
 r=await one(base(tm('Old',{status:'deprecated'})));assert.deepEqual(codes(r),['SBN-TERM-DEPRECATED']);
 r=await one(base(tm('New',{replaced_by:'Water'})));assert.deepEqual(codes(r),['SBN-TERM-DEPRECATED']);
 r=await one(base(entry('Nodef','Nodef',{kind:'term'})));assert.deepEqual(codes(r),['SBN-TERM-DEFINITION']);
 r=await one(base(tm(' water')));assert.deepEqual(codes(r),['SBN-TERM-DUPLICATE']);
 r=await one(base(tm('Zed',{aliases:'Rain'})));assert.deepEqual(codes(r),['SBN-TERM-DUPLICATE']);
 r=await one(base(tm('Zed',{aliases:'Yak; yak ; Xu'})));assert.deepEqual(codes(r),['SBN-TERM-ALIAS']);
 r=await one(view(OPT));assert.deepEqual(codes(r),['SBN-TERM-EMPTY']);
});
test('no diagnostic is made about the wording or the length of a definition',async()=>{
 const rep=await verify(view(OPT,tm('A',{definition:'x'}),tm('B',{definition:'word '.repeat(400)})),'review');
 assert.deepEqual(codes(rep),[]);
});
test('all authored text is drawn; nothing is decided, merged or translated',async()=>{
 const long='word '.repeat(60).trim();
 const t=await all(view({...OPT,term_scope:'The scope, as written.',term_note:'A note, as written.'},tm('Water',{id:'w-1',aliases:'H2O; Aqua',definition:long,scope:'Drinks',source:'Handbook',note:'Term note',narrower:'Rain; Ghost',status:'approved'}),tm('Rain',{broader:'water'})));
 for(const s of ['Scope: The scope, as written.','A note, as written.','w-1','H2O','Aqua','Drinks','Source: Handbook','Note: Term note','not in this glossary','narrower: Ghost','narrower: T2 Rain','broader: T1 Water'])assert.ok(t.some(x=>x.includes(s)),s);
 assert.ok(t.filter(x=>x.startsWith('word word')).length>=4);
 assert.ok(!t.some(x=>/verified|proven|certified|equivalent/i.test(x)));
});
test('the chips are white shapes with a coloured dot and the unmatched links are dashed boxes',async()=>{
 const s=await scene(base(tm('Zed',{related:'Ghost'})));
 const prims=s.upsert.flatMap(i=>i.primitives??[]);
 assert.equal(prims.filter(p=>p.kind==='ellipse').length,2);
 assert.equal(prims.filter(p=>p.paint?.['stroke-dasharray']==='4 3').length,1);
});
