import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const output=process.env.SBN_BUILD_ROOT??resolve('.work/builds/sbn');
const load=name=>import(pathToFileURL(resolve(output,`sbn/packages/${name}/src/index.js`)));
const {createRuntime,createCompleteRuntimeOptions}=await load('runtime');
const q=await import(pathToFileURL(resolve(output,'sbn/packages/profiles/src/refdoc.js')));
const example=readFileSync('website/examples/basics/231-doc-reference.sbnd','utf8');
const source=text=>({entry:'main.sbnd',files:[{id:'main.sbnd',text,revision:'1',encoding:'utf-8',writable:true}]});
async function verify(text,level='review'){const r=createRuntime(createCompleteRuntimeOptions());try{return await r.verifier.verifySources(source(text),{scope:{kind:'workarea'},purpose:'design',level});}finally{r.destroy();}}
const codes=r=>r.diagnostics.filter(d=>d.severity!=='info').map(d=>d.code);
const sev=(r,c)=>r.diagnostics.find(d=>d.code===c)?.severity;
const val=v=>typeof v==='string'?JSON.stringify(v):v;
const meta=(x,pad)=>Object.entries(x).filter(([,v])=>v!==undefined).map(([k,v])=>`${' '.repeat(pad)}metadata.x_refdoc.${k} ${val(v)}`).join('\n');
const obj=(id,title,x,pad=8)=>`${' '.repeat(pad)}element ${id} as object${title?' : '+title:''}\n${' '.repeat(pad+4)}with\n${meta(x,pad+8)}\n`;
const section=(id,title,children=[],x={})=>`    element ${id} as container${title?' : '+title:''}\n        with\n${meta({kind:'section',...x},12)}\n`+children.map(([t,y],k)=>obj(`${id}e${k}`,t,y,8)).join('');
const entry=(name,type,definition,x={})=>[name,{kind:'entry',type,definition,...x}];
const opts=o=>Object.keys(o).length?`        projection\n            options\n${Object.entries(o).map(([k,v])=>`                ${k} ${val(v)}`).join('\n')}\n`:'';
const view=(o,...parts)=>`version sbnd_v1.00\n\nview V as doc.reference@1\n    with\n        id "v"\n${opts(o)}${parts.join('')}`;
const ok=section('S1','Settings',[entry('theme','text','The colour scheme.',{default:'light',since:'1.0'}),entry('units','text','The units.')])+section('S2','Commands',[entry('export','command','Writes a file.',{constraint:'at most 200'})]);
const run=(...parts)=>verify(view({},...parts),'review'),draft=(...parts)=>verify(view({},...parts),'semantic'),runO=(o,...parts)=>verify(view(o,...parts),'review');
// The input of the module for the worked sheet (the same five entries as the conformance case docref-worked and the chapter).
const W={Options:[['Zoom','number','The size.'],['Colour','text','The colour.'],['Border','switch','A line.']],Actions:[['Print','command','Sends it.'],['Save','command','Writes it.']]};
function worked(extra={},options={}){
 const secs=Object.keys(W).map(n=>({key:n,title:n,kind:'section',members:W[n].map(r=>r[0])})),
  objs=Object.values(W).flat().map(([name,type,definition])=>({key:name,title:name,kind:'entry',type,definition,members:[]}));
 return q.computeRefdoc(secs,objs.map(o=>({...o,...(extra[o.key]??{})})),options);
}
test('the example verifies with no diagnostic',async()=>{const r=await verify(example);assert.equal(r.outcome,'valid',JSON.stringify(r.diagnostics));assert.deepEqual(codes(r),[]);});
test('the worked sheet: counts, caption, an independent count',()=>{
 const r=worked();
 assert.deepEqual(r.sections.map(s=>[s.title,s.entries.length,s.total,s.noDefinition,s.duplicates]),[['Options',3,3,0,0],['Actions',2,2,0,0]]);
 assert.equal(r.read,5);assert.equal(r.shown,5);assert.equal(r.selected,false);assert.equal(r.order,'authored');
 assert.equal(q.refdocCaption(2,5,5,false,'authored'),'2 sections, 5 entries, order authored');assert.equal(q.refdocCaption(1,1,1,false,'authored'),'1 section, 1 entry, order authored');assert.equal(q.refdocCaption(2,3,5,true,'alphabetical'),'2 sections, 3 of 5 entries selected, order alphabetical');
 assert.deepEqual(r.issues,[]);
 // the independent count: a loop over the authored data
 let n=0;for(const k of Object.keys(W))n+=W[k].length;assert.equal(r.read,n);
});
test('include selects by name ignoring capital letters and extra spaces; order sorts by the folded name and keeps ties in the order written',()=>{
 const s=worked({},{include:' zoom ;  BORDER; Print'});assert.deepEqual(s.sections.map(x=>x.entries.map(e=>e.name)),[['Zoom','Border'],['Print']]);assert.equal(s.selected,true);assert.equal(s.shown,3);assert.equal(s.read,5);assert.deepEqual(s.sections.map(x=>x.total),[3,2]);assert.deepEqual(s.issues,[]);
 const a=worked({},{order:'Alphabetical'});assert.deepEqual(a.sections[0].entries.map(e=>e.name),['Border','Colour','Zoom']);assert.equal(a.order,'alphabetical');
 const t=worked({Zoom:{title:'b'},Colour:{title:' B '},Border:{title:'a'}},{order:'alphabetical'});assert.deepEqual(t.sections[0].entries.map(e=>e.key),['Border','Zoom','Colour'],'the tie stays in the order written');
 const blank=worked({},{include:' ; ; '});assert.equal(blank.selected,false);assert.equal(blank.shown,5);assert.deepEqual(blank.issues,[]);
 const none=worked({},{include:'Zoom'});assert.deepEqual(none.sections.map(x=>x.entries.length),[1,0]);
});
test('a wrong option is an error and is not used; a name in include that is no entry is an error and the other names still select',()=>{
 const o=worked({},{order:'newest'});assert.equal(o.order,'authored');assert.ok(o.issues.some(i=>i.code==='SBN-REFDOC-OPTION'&&i.error&&/newest/.test(i.message)));
 const n=worked({},{order:['x']});assert.ok(n.issues.some(i=>i.error&&/not text/.test(i.message)));
 const u=worked({},{include:'Zoom; Zoomm; Print'});assert.equal(u.shown,2);assert.ok(u.issues.some(i=>i.error&&/include names no entry: Zoomm/.test(i.message)));assert.ok(u.notDrawn.some(l=>/include names no entry: Zoomm/.test(l)));
 const t=worked({},{include:5});assert.equal(t.selected,false);assert.ok(t.issues.some(i=>i.error&&/include option must be text/.test(i.message)));
});
test('a repeated name is looked for in one section only, ignoring capital letters and extra spaces; an entry with no name is never a repeat',()=>{
 const r=worked({Colour:{title:' zoom'}});assert.deepEqual(r.sections[0].entries.map(e=>e.duplicate),[false,true,false]);assert.equal(r.duplicates,1);assert.ok(r.issues.some(i=>i.code==='SBN-REFDOC-DUPLICATE'&&i.error));
 const x=worked({Zoom:{title:'Print'}});assert.equal(x.duplicates,0,'the same name in two sections is not a repeat');
 const e=worked({Zoom:{title:''},Colour:{title:''}});assert.equal(e.duplicates,0);assert.equal(e.issues.filter(i=>i.code==='SBN-REFDOC-ENTRY'&&i.incomplete&&/name/.test(i.message)).length,2);
 const sel=worked({Colour:{title:'zoom'}},{include:'zoom'});assert.equal(sel.shown,2);assert.equal(sel.duplicates,1);
});
test('a missing definition is counted and drawn; a missing kind inside a section is read as an entry; a wrong kind is not read',()=>{
 const r=worked({Zoom:{definition:''}});assert.equal(r.noDefinition,1);assert.equal(r.sections[0].noDefinition,1);assert.ok(r.issues.some(i=>i.code==='SBN-REFDOC-DEFINITION'&&i.incomplete&&/no definition/.test(i.message)));
 const k=worked({Zoom:{kind:undefined}});assert.equal(k.read,5);assert.ok(k.issues.some(i=>i.code==='SBN-REFDOC-KIND'&&i.incomplete));
 const w=worked({Zoom:{kind:'setting'}});assert.equal(w.read,4);assert.ok(w.issues.some(i=>i.code==='SBN-REFDOC-KIND'&&i.error));assert.ok(w.notDrawn.some(l=>/Zoom \(kind written: setting\)/.test(l)));
});
test('the limit: 120 entries are read, the rest are listed and an error',()=>{
 const objs=Array.from({length:121},(_,i)=>({key:'e'+i,title:'n'+i,kind:'entry',type:'t',definition:'d',members:[]}));
 const r=q.computeRefdoc([{key:'s',title:'S',kind:'section',members:objs.map(o=>o.key)}],objs);
 assert.equal(r.read,120);assert.equal(r.sections[0].entries.length,120);assert.ok(r.issues.some(i=>i.code==='SBN-REFDOC-LIMIT'&&i.error&&/121 entries/.test(i.message)));assert.ok(r.notDrawn.some(l=>/Over the limit of 120 entries, not drawn: S, n120/.test(l)));
 const f=q.computeRefdoc([{key:'s',title:'S',kind:'section',members:objs.slice(0,120).map(o=>o.key)}],objs.slice(0,120));assert.deepEqual(f.issues,[]);
});
test('numbers and text are drawn as written',()=>{
 const r=worked({Zoom:{default:0,since:1.2,constraint:14.5}});const e=r.sections[0].entries[0];assert.deepEqual([e.default,e.since,e.constraint],['0','1.2','14.5']);
});
test('a missing value is a warning while drafting and an error in a review; a wrong value is an error in both',async()=>{
 const cases=[
  ['SBN-REFDOC-KIND',ok+section('S9','Extra',[['Unfinished',{type:'t',definition:'d'}]])],
  ['SBN-REFDOC-ENTRY',ok+section('S9','Extra',[entry(undefined,'t','d')])],
  ['SBN-REFDOC-ENTRY',ok+section('S9','Extra',[entry('a',undefined,'d')])],
  ['SBN-REFDOC-DEFINITION',ok+section('S9','Extra',[entry('a','t',undefined)])],
 ];
 for(const [code,...parts] of cases){const d=await draft(...parts),r=await run(...parts);assert.ok(codes(d).includes(code),code+' '+JSON.stringify(d.diagnostics));assert.equal(sev(d,code),'warning',code+' while drafting');assert.equal(sev(r,code),'error',code+' in a review');}
});
test('a section with no title (a model built another way: in source the name of an element is its id) is a draft warning and a review error and is drawn as no title',()=>{
 const r=q.computeRefdoc([{key:'s',title:'',kind:'section',members:['a']}],[{key:'a',title:'A',kind:'entry',type:'t',definition:'d',members:[]}]);
 assert.equal(r.sections.length,1);assert.equal(r.sections[0].entries.length,1);assert.deepEqual(r.issues.filter(i=>i.code==='SBN-REFDOC-SECTION').map(i=>[!!i.error,!!i.incomplete]),[[false,true]]);
});
test('each wrong value is an error and each other rule gives its code and severity',async()=>{
 assert.deepEqual(codes(await run(ok)),[]);
 const cases=[
  ['SBN-REFDOC-SECTION','error',{},ok+section('S9','Extra',[],{kind:'chapter'})],
  ['SBN-REFDOC-KIND','error',{},ok+section('S9','Extra',[['Odd',{kind:'setting',type:'t',definition:'d'}]])],
  ['SBN-REFDOC-KIND','error',{},ok+obj('X1','Odd',{kind:'setting'},4)],
  ['SBN-REFDOC-DUPLICATE','error',{},ok+section('S9','Extra',[entry('a','t','d'),entry('A','t','d')])],
  ['SBN-REFDOC-OPTION','error',{order:'newest'},ok],
  ['SBN-REFDOC-OPTION','error',{include:'nothing here'},ok],
  ['SBN-REFDOC-OUTSIDE','error',{},ok+obj('X1','Stray',{kind:'entry',type:'t',definition:'d'},4)],
  ['SBN-REFDOC-EMPTY','warning',{},ok+section('S9','Empty')],
 ];
 for(const [code,severity,o,...parts] of cases){const r=await runO(o,...parts),d=await verify(view(o,...parts),'semantic');assert.ok(codes(r).includes(code),code+' '+JSON.stringify(r.diagnostics)+parts.join('').slice(-200));assert.equal(sev(r,code),severity,code);assert.equal(sev(d,code),severity,code+' while drafting');}
 const none=await verify(view({}),'review');assert.ok(codes(none).includes('SBN-REFDOC-EMPTY'));
 const big=section('S1','Big',Array.from({length:121},(_,i)=>entry('n'+i,'t','d')));assert.equal(sev(await run(big),'SBN-REFDOC-LIMIT'),'error');
});
test('a section inside a section and an entry inside an entry are reported',async()=>{
 const nested=`    element D as container : Outer\n        with\n${meta({kind:'section'},12)}\n        element E as container : Inner\n            with\n${meta({kind:'section'},16)}\n`;
 assert.ok(codes(await run(nested)).includes('SBN-REFDOC-OUTSIDE'));
 const r=q.computeRefdoc([{key:'d',title:'D',kind:'section',members:['a']}],[{key:'a',title:'A',kind:'entry',members:['b']},{key:'b',title:'B',kind:'entry',members:[]}]);
 assert.deepEqual(r.issues.filter(i=>i.code==='SBN-REFDOC-OUTSIDE').map(i=>[i.key,i.error]),[['b',true]]);
});
test('there is no diagnostic about the truth, the length or the age of a definition, and nothing is read from a schema',async()=>{
 const odd=section('S1','Settings',[entry('a','whatever type word','x',{since:'long ago',default:'no',constraint:'none whatsoever'}),entry('b','t','A very very very long definition '.repeat(40))]);
 assert.deepEqual(codes(await run(odd)),[]);
 assert.ok(!q.computeRefdoc.toString().match(/schema|fetch|import\(|readFile|recommend|stale|outdated|correct/i));
});
