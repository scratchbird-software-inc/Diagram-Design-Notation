import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const output=process.env.SBN_BUILD_ROOT??resolve('.work/builds/sbn');
const load=name=>import(pathToFileURL(resolve(output,`sbn/packages/${name}/src/index.js`)));
const {createRuntime,createCompleteRuntimeOptions}=await load('runtime');
const q=await import(pathToFileURL(resolve(output,'sbn/packages/profiles/src/explain.js')));
const example=readFileSync('website/examples/basics/232-doc-explain.sbnd','utf8');
const source=text=>({entry:'main.sbnd',files:[{id:'main.sbnd',text,revision:'1',encoding:'utf-8',writable:true}]});
async function verify(text,level='review'){const r=createRuntime(createCompleteRuntimeOptions());try{return await r.verifier.verifySources(source(text),{scope:{kind:'workarea'},purpose:'design',level});}finally{r.destroy();}}
const codes=r=>r.diagnostics.filter(d=>d.severity!=='info').map(d=>d.code);
const sev=(r,c)=>r.diagnostics.find(d=>d.code===c)?.severity;
const val=v=>typeof v==='string'?JSON.stringify(v):v;
const meta=(x,pad)=>Object.entries(x).filter(([,v])=>v!==undefined).map(([k,v])=>`${' '.repeat(pad)}metadata.x_explain.${k} ${val(v)}`).join('\n');
// An element: obj(id, kind, title, {text, id, source, diagram, note}); a link: link(from, to, {kind, note}); one element inside another: nest(parent, child).
const obj=(id,kind,title,x={})=>`    element ${id} as object${title?' : '+title:''}\n        with\n${meta({kind,...x},12)}\n`;
const link=(from,to,x={kind:'supports'})=>`    connect ${from} to ${to} as assoc\n        with\n${meta(x,12)}\n`;
const evid=(id,evId,statement,sourceText,x={})=>obj(id,'evidence',statement,{id:evId,source:sourceText,...x});
const view=(...parts)=>`version sbnd_v1.00\n\nview V as doc.explain@1\n    with\n        id "v"\n${parts.join('')}`;
const ok=obj('Q','question','Why a cache')+obj('C','concept','What it is',{text:'A stored copy.'})+obj('R','rationale','Speed',{text:'Pages arrive sooner.'})+obj('A','alternative','Build each page',{text:'Slower.'})+evid('E1','E1','Median time fell','Speed report')+link('E1','R');
const run=(...parts)=>verify(view(...parts),'review'),draft=(...parts)=>verify(view(...parts),'semantic');
// The input of the module for the worked explanation (the same data as the conformance case explain-worked and the chapter).
const SECTIONS=[['q','question','Why do we review code?'],['c','concept','What a review is','Someone else reads a change before it is merged.'],['r1','rationale','Mistakes are found early','A second reader sees what the author no longer sees.'],['r2','rationale','Knowledge spreads','Every change is read by at least one other person.'],['a1','alternative','Test everything instead','Tests catch some mistakes but not unclear names.']];
const EVIDENCE=[['e1','E1','Review found 14 defects in March','Defect log'],['e2','E2','Two new staff changed code in week one','Onboarding notes'],['e3','E3','Tests missed 5 of 14 defects','Defect log','defect-flow.sbnd']];
const LINKS=[['e1','r1'],['e1','r2'],['e2','r2'],['e3','a1']];
function worked(extra={},links=LINKS.map(([from,to],i)=>({key:'l'+i,from,to,kind:'supports'}))){
 const objs=[...SECTIONS.map(([key,kind,title,text])=>({key,kind,title,text,members:[]})),...EVIDENCE.map(([key,id,title,sourceText,diagram])=>({key,kind:'evidence',id,title,source:sourceText,diagram,members:[]}))];
 return q.computeExplain(objs.map(o=>({...o,...(extra[o.key]??{})})),links);
}
test('the example verifies with no diagnostic',async()=>{const r=await verify(example);assert.equal(r.outcome,'valid',JSON.stringify(r.diagnostics));assert.deepEqual(codes(r),[]);});
test('the worked explanation: counts of links by claim and by evidence item, with an independent count',()=>{
 const r=worked(),claims=r.sections.filter(s=>s.claim);
 // The independent count: a loop over the authored data, not the module.
 const ids=EVIDENCE.map(e=>e[0]),perClaim=Object.fromEntries(['r1','r2','a1'].map(c=>[c,LINKS.filter(l=>l[1]===c).length])),perEvidence=Object.fromEntries(ids.map(e=>[e,LINKS.filter(l=>l[0]===e).length]));
 assert.deepEqual(claims.map(s=>s.links.length),['r1','r2','a1'].map(c=>perClaim[c]));assert.deepEqual(r.evidence.map(e=>e.claims),ids.map(e=>perEvidence[e]));
 assert.deepEqual(claims.map(s=>s.links.length),[1,2,1]);assert.deepEqual(r.evidence.map(e=>e.claims),[2,1,1]);assert.equal(r.links,4);
 assert.equal(r.sections.length,4);assert.equal(r.evidence.length,3);assert.equal(q.explainCaption(r.sections.length,r.evidence.length,r.links),'4 sections, 3 evidence items, 4 links');
 assert.deepEqual(r.unsupported,[]);assert.deepEqual(r.unlinked,[]);assert.equal(r.question.title,'Why do we review code?');assert.deepEqual(r.issues,[]);
 assert.equal(q.explainCaption(1,1,1),'1 section, 1 evidence item, 1 link');assert.equal(q.explainKindLabel('rationale'),'Rationale');
});
test('a claim with no evidence linked and an evidence item linked to no claim are listed, never judged',()=>{
 const r=worked({},[{key:'l0',from:'e1',to:'r1',kind:'supports'}]);
 assert.deepEqual(r.unsupported,['Knowledge spreads','Test everything instead']);assert.deepEqual(r.unlinked,[1,2]);assert.equal(r.links,1);assert.deepEqual(r.issues,[]);
 const none=worked({},[]);assert.deepEqual(none.unsupported,['Mistakes are found early','Knowledge spreads','Test everything instead']);assert.deepEqual(none.unlinked,[0,1,2]);
});
test('which links are read: from the evidence to a rationale or an alternative, once for each pair',()=>{
 const L=(from,to,kind='supports')=>({key:from+to,from,to,kind}),codesOf=r=>r.issues.filter(i=>i.code==='SBN-EXPLAIN-LINK').map(i=>[i.key,!!i.error]);
 const reversed=worked({},[L('r1','e1'),L('e1','r1')]);assert.equal(reversed.links,1);assert.deepEqual(codesOf(reversed),[['r1e1',true]]);assert.ok(reversed.notDrawn.some(l=>/written from the claim to the evidence/.test(l)));
 const concept=worked({},[L('e1','c')]);assert.equal(concept.links,0);assert.deepEqual(codesOf(concept),[['e1c',true]]);assert.ok(concept.issues.some(i=>/A concept has no evidence linked to it/.test(i.message)));
 const question=worked({},[L('e1','q')]);assert.equal(question.links,0);assert.deepEqual(codesOf(question),[['e1q',true]]);
 const same=worked({},[L('e1','e2'),L('r1','a1')]);assert.equal(same.links,0);assert.equal(codesOf(same).length,2);
 const kind=worked({},[L('e1','r1','refutes'),L('e2','r1','')]);assert.equal(kind.links,1,'a link with no kind is read, a link of another kind is not');assert.deepEqual(codesOf(kind),[['e1r1',true]]);
 const twice=worked({},[L('e1','r1'),{...L('e1','r1'),key:'again'}]);assert.equal(twice.links,1);assert.deepEqual(codesOf(twice),[['again',false]],'the repeat is a warning');assert.ok(twice.notDrawn.some(l=>/written twice/.test(l)));
 const gone=worked({},[L('e1','nothing'),L('r1','r2')]);assert.equal(gone.links,0);assert.equal(codesOf(gone).length,2);
});
test('the question: one is read; a second and a question with no title are not',()=>{
 const two=worked({a1:{kind:'question',title:'Second?'}});assert.equal(two.question.title,'Why do we review code?');assert.ok(two.issues.some(i=>i.code==='SBN-EXPLAIN-QUESTION'&&i.error));assert.ok(two.notDrawn.some(l=>/Second question, not read: Second\?/.test(l)));
 const untitled=worked({q:{title:''}});assert.equal(untitled.question,undefined);assert.deepEqual(untitled.issues.filter(i=>i.code==='SBN-EXPLAIN-QUESTION').map(i=>[!!i.error,!!i.incomplete]),[[false,true]]);
 const absent=worked({q:{kind:'concept'}});assert.equal(absent.question,undefined);assert.deepEqual(absent.issues.filter(i=>i.code==='SBN-EXPLAIN-QUESTION').map(i=>[!!i.error,!!i.incomplete,i.key]),[[false,true,undefined]]);
});
test('the limits: 30 sections and 20 evidence items are read, the rest are listed with their text, and a link to one of them is an error',()=>{
 const sections=Array.from({length:32},(_,i)=>({key:'s'+i,title:'Section '+(i+1),kind:'rationale',text:'Text '+(i+1),members:[]})),evidence=Array.from({length:22},(_,i)=>({key:'v'+i,title:'Item '+(i+1),kind:'evidence',id:'E'+(i+1),source:'S',members:[]}));
 const r=q.computeExplain([...sections,...evidence],[{key:'x',from:'v0',to:'s0',kind:'supports'},{key:'y',from:'v21',to:'s0',kind:'supports'}]);
 assert.equal(r.sections.length,q.EXPLAIN_MAX_SECTIONS);assert.equal(r.evidence.length,q.EXPLAIN_MAX_EVIDENCE);assert.equal(r.links,1);
 assert.deepEqual(r.issues.filter(i=>i.code==='SBN-EXPLAIN-LIMIT').map(i=>i.error),[true,true]);assert.ok(r.notDrawn.some(l=>/Past the limit of 30 sections, not read: Section 31: Text 31/.test(l)));assert.ok(r.notDrawn.some(l=>/Past the limit of 20 evidence items, not read: E21 Item 21/.test(l)));
 assert.ok(r.issues.some(i=>i.code==='SBN-EXPLAIN-LINK'&&/past the limit/.test(i.message)));
});
test('a field that a kind does not use is written under the picture, never lost',()=>{
 const r=q.computeExplain([{key:'q',kind:'question',title:'Why?',id:'Q-1',source:'S',members:[]},{key:'c',kind:'concept',title:'C',text:'T',diagram:'d.sbnd',members:[]},{key:'e',kind:'evidence',title:'Item',id:'E1',source:'S',text:'Stray text',members:[]},{key:'x',kind:'summary',title:'Odd',text:'T',id:'X-1',source:'S',members:[]}],[{key:'l',from:'e',to:'c',title:'A title',kind:'supports',note:'N'}]);
 assert.deepEqual(r.notDrawn,['Odd (kind written: summary): T [id: X-1; source: S]','Not used by a question, Why?: id: Q-1; source: S','Not used by a concept, C: diagram: d.sbnd','Not used by an evidence item, E1: text: Stray text','Link left out (a concept): E1 to C: A title: N']);
});
test('an element inside another element is an error and is not read',()=>{
 const r=q.computeExplain([{key:'o',title:'Outer',kind:'concept',text:'T',members:['i']},{key:'i',title:'Inner',kind:'rationale',text:'T',members:[]}],[]);
 assert.deepEqual(r.issues.filter(i=>i.code==='SBN-EXPLAIN-OUTSIDE').map(i=>[i.key,i.error]),[['i',true]]);assert.equal(r.sections.length,1);assert.ok(r.notDrawn.some(l=>/Inside another element, not read: Inner/.test(l)));
});
test('a missing value is a warning while drafting and an error in a review; a wrong value is an error in both',async()=>{
 const cases=[
  ['SBN-EXPLAIN-KIND',ok+obj('X','',undefined,{text:'No kind'})],
  ['SBN-EXPLAIN-QUESTION',ok.replace(obj('Q','question','Why a cache'),'')],
  ['SBN-EXPLAIN-SECTION',ok+obj('X','rationale','No text here')],
  ['SBN-EXPLAIN-EVIDENCE',ok+evid('X',undefined,'No id','A report')],
  ['SBN-EXPLAIN-EVIDENCE',ok+obj('X','evidence',undefined,{id:'E9',source:'A report'})],
  ['SBN-EXPLAIN-EVIDENCE',ok+evid('X','E9','No source',undefined)],
 ];
 for(const [code,...parts] of cases){const d=await draft(...parts),r=await run(...parts);assert.ok(codes(d).includes(code),code+' '+JSON.stringify(d.diagnostics));assert.equal(sev(d,code),'warning',code+' while drafting');assert.equal(sev(r,code),'error',code+' in a review');}
});
test('each wrong value is an error and each other rule gives its code and severity',async()=>{
 assert.deepEqual(codes(await run(ok)),[]);
 const cases=[
  ['SBN-EXPLAIN-KIND','error',ok+obj('X','summary','A summary',{text:'Not a kind'})],
  ['SBN-EXPLAIN-QUESTION','error',ok+obj('Q2','question','A second question')],
  ['SBN-EXPLAIN-EVIDENCE','error',ok+evid('X','e1','The same id','A report')],
  ['SBN-EXPLAIN-LINK','error',ok+link('R','E1')],
  ['SBN-EXPLAIN-LINK','error',ok+link('E1','C')],
  ['SBN-EXPLAIN-LINK','error',ok+link('E1','Q')],
  ['SBN-EXPLAIN-LINK','error',ok+link('R','A')],
  ['SBN-EXPLAIN-LINK','error',ok+evid('X','E9','Another item','A report')+link('E1','X')],
  ['SBN-EXPLAIN-LINK','error',ok+link('E1','A',{kind:'refutes'})],
  ['SBN-EXPLAIN-LINK','warning',ok+link('E1','R')],
  ['SBN-EXPLAIN-OUTSIDE','error',ok+`    element Z as object : Outer\n        with\n${meta({kind:'concept',text:'T'},12)}\n            members\n                item R\n`],
  ['SBN-EXPLAIN-EMPTY','warning',obj('Q','question','Only a question')],
 ];
 for(const [code,severity,...parts] of cases){const r=await run(...parts),d=await draft(...parts);assert.ok(codes(r).includes(code),code+' '+JSON.stringify(r.diagnostics)+parts.join('').slice(-200));assert.equal(sev(r,code),severity,code);assert.equal(sev(d,code),severity,code+' while drafting');}
});
test('the limits are errors in a view',async()=>{
 const many=Array.from({length:31},(_,i)=>obj('S'+i,'rationale','Section '+i,{text:'T'})).join(''),r=await run(obj('Q','question','Too many'),many);assert.equal(sev(r,'SBN-EXPLAIN-LIMIT'),'error');
});
test('there is no diagnostic about truth, completeness or a claim with no evidence, and nothing is graded',async()=>{
 const bare=obj('Q','question','Why')+obj('R','rationale','A claim with no evidence',{text:'Says so.'})+evid('E1','E1','Stray item','A report');
 assert.deepEqual(codes(await run(bare)),[]);
 assert.ok(!q.computeExplain.toString().match(/truth|prove|grade|score|rank|weigh|persuas|confiden|reliab|verdict/i));
});
