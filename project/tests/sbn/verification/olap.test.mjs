import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const output=process.env.SBN_BUILD_ROOT??resolve('.work/builds/sbn');
const load=name=>import(pathToFileURL(resolve(output,`sbn/packages/${name}/src/index.js`)));
const {createRuntime,createCompleteRuntimeOptions}=await load('runtime');
const q=await import(pathToFileURL(resolve(output,'sbn/packages/profiles/src/olap.js')));
const example=readFileSync('website/examples/basics/209-olap-cube.sbnd','utf8');
const source=text=>({entry:'main.sbnd',files:[{id:'main.sbnd',text,revision:'1',encoding:'utf-8',writable:true}]});
async function verify(text,level='review'){const r=createRuntime(createCompleteRuntimeOptions());try{return await r.verifier.verifySources(source(text),{scope:{kind:'workarea'},purpose:'design',level});}finally{r.destroy();}}
const codes=r=>r.diagnostics.filter(d=>d.severity!=='info').map(d=>d.code);
const sev=(r,c)=>r.diagnostics.find(d=>d.code===c)?.severity;
const val=v=>typeof v==='string'?JSON.stringify(v):v;
const meta=(x,pad)=>Object.entries(x).filter(([,v])=>v!==undefined).map(([k,v])=>`${' '.repeat(pad)}metadata.x_olap.${k} ${val(v)}`).join('\n');
const dim=(id,title,members,x={})=>`    element ${id} as container : ${title}\n        with\n${meta({kind:'dimension',...x},12)}\n`+members.map(([name,parent,m={}],k)=>`        element ${id}M${k} as object : ${name}\n            with\n${meta({kind:'member',...(parent?{parent}:{}),...m},16)}\n`).join('');
const obj=(id,title,x)=>`    element ${id} as object${title?' : '+title:''}\n        with\n${meta(x,12)}\n`;
const measure=(id,title,aggregation,x={})=>obj(id,title,{kind:'measure',aggregation,...x});
const fact=(id,at,values,x={})=>obj(id,x.title,{kind:'fact',at,values,...(x.note?{note:x.note}:{})});
const view=(o,...parts)=>`version sbnd_v1.00\n\nview V as olap.cube@1\n    with\n        id "v"\n${Object.keys(o).length?`        projection\n            options\n${Object.entries(o).map(([k,v])=>`                ${k} ${val(v)}`).join('\n')}\n`:''}${parts.join('')}`;
const REGION=dim('D1','Region',[['Europe'],['France','Europe'],['Germany','Europe'],['Canada']]),YEAR=dim('D2','Year',[['2025'],['2026']]),PRODUCT=dim('D3','Product',[['Laptop'],['Phone']]);
const MEASURES=measure('M1','Revenue','sum',{unit:'USD'})+measure('M2','Orders','count')+measure('M3','Margin','none',{unit:'%'});
const ok=REGION+YEAR+measure('M1','Revenue','sum')+fact('F1','Region=France, Year=2025','Revenue=10'),OPT={rows:'Region',columns:'Year'};
const run=(o,...parts)=>verify(view(o,...parts),'review'),draft=(o,...parts)=>verify(view(o,...parts),'semantic');
// The input of the module for the worked cube (the same six facts as the conformance case olap-worked and the chapter).
const F=[['France','2025','Laptop',100,20],['France','2025','Phone',50,30],['France','2026','Laptop',120,25],['Germany','2025','Laptop',80,22],['Germany','2026','Phone',60,28],['Canada','2025','Laptop',40,18]];
const mem=(names)=>names.map(([name,parent])=>({key:name,title:name,kind:'member',parent,members:[]}));
function worked(extra={},facts=F){
 const dims=[{key:'R',title:'Region',kind:'dimension',members:['Europe','France','Germany','Canada']},{key:'Y',title:'Year',kind:'dimension',members:['2025','2026']},{key:'P',title:'Product',kind:'dimension',members:['Laptop','Phone']}];
 const objs=[...mem([['Europe'],['France','Europe'],['Germany','Europe'],['Canada'],['2025'],['2026'],['Laptop'],['Phone']]),{key:'Rev',title:'Revenue',kind:'measure',aggregation:'sum',members:[]},{key:'Ord',title:'Orders',kind:'measure',aggregation:'count',members:[]},{key:'Mar',title:'Margin',kind:'measure',aggregation:'none',members:[]},
  ...facts.map(([r,y,p,rev,m],i)=>({key:'f'+i,title:'',kind:'fact',at:`Region=${r}, Year=${y}, Product=${p}`,values:`Revenue=${rev}, Orders=1, Margin=${m}`,members:[]}))];
 return q.computeOlap(dims,objs,{rows:'Region',columns:'Year',...extra});
}
test('the example verifies with no diagnostic',async()=>{const r=await verify(example);assert.equal(r.outcome,'valid',JSON.stringify(r.diagnostics));assert.deepEqual(codes(r),[]);});
test('the worked cube: every cell is the aggregation of the facts in the row, the column and the slice',()=>{
 const r=worked(),cell=(row,col)=>r.cells[r.rows.findIndex(x=>x.name===row)][r.columns.findIndex(x=>x.name===col)];
 assert.deepEqual(r.rows.map(x=>x.name),['Europe','France','Germany','Canada','Total']);assert.deepEqual(r.columns.map(x=>x.name),['2025','2026','Total']);
 assert.deepEqual(r.rows.map(x=>[x.depth,x.subtotal,x.total]),[[0,true,false],[1,false,false],[1,false,false],[0,false,false],[0,false,true]]);
 assert.deepEqual(cell('France','2025'),['150','2','n/a'],'two facts: sum 150, count 2, none n/a');
 assert.deepEqual(cell('France','2026'),['120','1','25']);assert.deepEqual(cell('Germany','2025'),['80','1','22']);assert.deepEqual(cell('Germany','2026'),['60','1','28']);
 assert.deepEqual(cell('Europe','2025'),['230','3','n/a']);assert.deepEqual(cell('Europe','2026'),['180','2','n/a']);assert.deepEqual(cell('Europe','Total'),['410','5','n/a']);
 assert.deepEqual(cell('Canada','2025'),['40','1','18']);assert.deepEqual(cell('Canada','2026'),['','','']);assert.deepEqual(cell('Canada','Total'),['40','1','18']);
 assert.deepEqual(cell('Total','2025'),['270','4','n/a']);assert.deepEqual(cell('Total','2026'),['180','2','n/a']);assert.deepEqual(cell('Total','Total'),['450','6','n/a']);
 assert.equal(q.olapCaption(r.dimensions.length,r.measures.length,r.facts),'3 dimensions, 3 measures, 6 facts');assert.deepEqual(r.summed,['Product']);assert.deepEqual(r.slice,[]);assert.deepEqual(r.issues,[]);
});
test('a slice fixes a dimension to the member and its descendants; show_totals false leaves out the totals only',()=>{
 const r=worked({slice:'Product=Laptop'}),cell=(row,col)=>r.cells[r.rows.findIndex(x=>x.name===row)][r.columns.findIndex(x=>x.name===col)];
 assert.deepEqual(r.slice,['Product = Laptop']);assert.deepEqual(r.summed,[]);assert.deepEqual(cell('France','2025'),['100','1','20']);assert.deepEqual(cell('Europe','2025'),['180','2','n/a']);assert.deepEqual(cell('Total','Total'),['340','4','n/a']);
 const n=worked({totals:false});assert.deepEqual(n.rows.map(x=>x.name),['Europe','France','Germany','Canada']);assert.deepEqual(n.columns.map(x=>x.name),['2025','2026']);assert.equal(worked({totals:'false'}).rows.length,4);
 const m=worked({measures:'Margin, Revenue'});assert.deepEqual(m.shown.map(i=>m.measures[i].name),['Margin','Revenue']);
});
test('each aggregation word, and none with one fact and with several',()=>{
 assert.deepEqual(['sum','count','min','max','none'].map(a=>q.olapAggregate(a,[4,9,6])),['19','3','4','9','n/a']);
 assert.deepEqual(['sum','count','min','max','none'].map(a=>q.olapAggregate(a,[7])),['7','1','7','7','7']);
 assert.deepEqual(['sum','count','min','max','none'].map(a=>q.olapAggregate(a,[])),['','','','','']);
 assert.deepEqual(['sum','min','max'].map(a=>q.olapAggregate(a,[-5,20])),['15','-5','20']);
 assert.equal(q.olapAggregate('sum',[0]),'0','a zero that was written is a zero');assert.equal(q.olapAggregate('sum',[1.005,2.001]),'3.01');
});
test('a fact naming a parent counts in the parent and its ancestors, in none of its children; leaf names are expected',()=>{
 const r=worked({},[...F,['Europe','2025','Phone',1000,50]]),cell=(row,col)=>r.cells[r.rows.findIndex(x=>x.name===row)][r.columns.findIndex(x=>x.name===col)];
 assert.deepEqual(cell('Europe','2025'),['1230','4','n/a']);assert.deepEqual(cell('France','2025'),['150','2','n/a']);assert.deepEqual(cell('Germany','2025'),['80','1','22']);
 assert.ok(r.issues.some(i=>i.code==='SBN-OLAP-FACT'&&!i.error&&/has children/.test(i.message)));
});
test('a blank is not a zero and a subtotal over only blanks is blank',()=>{
 const r=worked({},[['France','2025','Laptop',0,0]]),cell=(row,col)=>r.cells[r.rows.findIndex(x=>x.name===row)][r.columns.findIndex(x=>x.name===col)];
 assert.deepEqual(cell('France','2025'),['0','1','0']);assert.deepEqual(cell('Germany','2025'),['','','']);assert.deepEqual(cell('Canada','Total'),['','','']);assert.deepEqual(cell('Europe','2026'),['','','']);
});
test('a fact with an error or lacking a pivot dimension is left out and written',()=>{
 const r=worked({},[...F,['France','2025','Laptop',9,9]]);assert.ok(r.issues.some(i=>i.error&&/same coordinates/.test(i.message)));assert.ok(r.notDrawn.some(l=>/Fact left out: Fact 7/.test(l)));assert.equal(r.cells[1][0][0],'150');
});
test('hierarchy: a parent cycle, an unknown parent and a duplicate member are errors and the tree is still drawn',()=>{
 const r=q.computeOlap([{key:'d',title:'D',kind:'dimension',members:['a','b','c','d','e']}],[{key:'a',title:'A',parent:'B',members:[]},{key:'b',title:'B',parent:'A',members:[]},{key:'c',title:'C',parent:'Nowhere',members:[]},{key:'d',title:'D1',parent:'A',members:[]},{key:'e',title:'a',members:[]}],{});
 assert.deepEqual(r.dimensions[0].members.map(m=>[m.name,m.depth]),[['A',0],['D1',1],['B',0],['C',0]]);
 assert.deepEqual(r.issues.filter(i=>i.code==='SBN-OLAP-MEMBER').map(i=>i.error),[true,true,true,true]);
});
test('a missing value is a warning while drafting and an error in a review; a wrong value is an error in both',async()=>{
 const cases=[
  ['SBN-OLAP-VIEW',{columns:'Year'},ok],
  ['SBN-OLAP-VIEW',{rows:'Region'},ok],
  ['SBN-OLAP-MEASURE',OPT,ok+measure('M2','Price',undefined)],
  ['SBN-OLAP-MEASURE',OPT,ok+obj('X1','Unfinished',{note:'no kind'})],
  ['SBN-OLAP-FACT',OPT,ok+fact('F2',undefined,'Revenue=1')],
  ['SBN-OLAP-FACT',OPT,ok+fact('F2','Region=France, Year=2025',undefined)],
  ['SBN-OLAP-MEMBER',OPT,ok+`    element D9 as container : Extra\n        with\n            metadata.x_olap.kind dimension\n        element D9M0 as object\n            with\n                metadata.x_olap.kind member\n`],
 ];
 for(const [code,o,...parts] of cases){const d=await draft(o,...parts),r=await run(o,...parts);assert.ok(codes(d).includes(code),code+' '+JSON.stringify(d.diagnostics));assert.equal(sev(d,code),'warning',code+' while drafting');assert.equal(sev(r,code),'error',code+' in a review');}
});
test('each wrong value is an error and each other rule gives its code and severity',async()=>{
 assert.deepEqual(codes(await run(OPT,ok)),[]);
 const f=(at,values)=>ok+fact('F2',at,values);
 const cases=[
  ['SBN-OLAP-DIMENSION','error',OPT,dim('D8','Zone',[['A']],{kind:'cube'})],
  ['SBN-OLAP-DIMENSION','warning',OPT,ok+dim('D8','region',[['Asia']])],
  ['SBN-OLAP-DIMENSION','warning',OPT,ok+dim('D8','Product',[])],
  ['SBN-OLAP-MEMBER','error',OPT,dim('D1','Region',[['Europe'],['France','Spain']])+YEAR+measure('M1','Revenue','sum')],
  ['SBN-OLAP-MEMBER','error',OPT,ok+dim('D8','Zone',[['A','B'],['B','A']])],
  ['SBN-OLAP-MEMBER','error',OPT,ok+dim('D8','Zone',[['A'],['a']])],
  ['SBN-OLAP-MEMBER','error',OPT,ok+obj('X1','Stray',{kind:'member'})],
  ['SBN-OLAP-MEMBER','error',OPT,ok+dim('D8','Zone',[['A',undefined,{kind:'cell'}]])],
  ['SBN-OLAP-MEASURE','error',OPT,ok+measure('M2','Price','average')],
  ['SBN-OLAP-MEASURE','error',OPT,ok+obj('X1','Odd',{kind:'cell'})],
  ['SBN-OLAP-MEASURE','warning',OPT,ok+measure('M2','revenue','max')],
  ['SBN-OLAP-MEASURE','warning',OPT,REGION+YEAR+fact('F1','Region=France, Year=2025','Revenue=1')],
  ['SBN-OLAP-FACT','error',OPT,f('Region France, Year=2025','Revenue=5')],
  ['SBN-OLAP-FACT','error',OPT,f('Region=France, Year=2025','Revenue 5')],
  ['SBN-OLAP-FACT','error',OPT,f('Country=France, Year=2025','Revenue=5')],
  ['SBN-OLAP-FACT','error',OPT,f('Region=Spain, Year=2025','Revenue=5')],
  ['SBN-OLAP-FACT','error',OPT,f('Region=Germany, Year=2025','Profit=5')],
  ['SBN-OLAP-FACT','error',OPT,f('Region=Germany, Year=2025','Revenue=lots')],
  ['SBN-OLAP-FACT','error',OPT,f('Region=Germany, Region=France, Year=2025','Revenue=5')],
  ['SBN-OLAP-FACT','error',OPT,f('Region=Germany, Year=2025','Revenue=5, Revenue=6')],
  ['SBN-OLAP-FACT','error',OPT,f('Year=2025, Region=France','Revenue=7')],
  ['SBN-OLAP-FACT','warning',OPT,f('Region=Europe, Year=2025','Revenue=7')],
  ['SBN-OLAP-FACT','warning',OPT,f('Region=Germany','Revenue=7')],
  ['SBN-OLAP-VIEW','error',{rows:'Country',columns:'Year'},ok],
  ['SBN-OLAP-VIEW','error',{rows:'Region',columns:'Region'},ok],
  ['SBN-OLAP-VIEW','error',{...OPT,slice:'Shop=North'},ok],
  ['SBN-OLAP-VIEW','error',{...OPT,slice:'Region=France'},ok],
  ['SBN-OLAP-VIEW','error',{...OPT,slice:'Product Laptop'},ok],
  ['SBN-OLAP-VIEW','error',{...OPT,measures:'Profit'},ok],
  ['SBN-OLAP-VIEW','error',{...OPT,measures:'Revenue, Revenue'},ok],
  ['SBN-OLAP-VIEW','error',{...OPT,show_totals:'sometimes'},ok],
  ['SBN-OLAP-OUTSIDE','error',OPT,ok+dim('D8','Zone',[['A',undefined,{kind:'fact'}]])],
  ['SBN-OLAP-OUTSIDE','error',OPT,ok+dim('D8','Zone',[['B',undefined,{kind:'measure'}]])],
  ['SBN-OLAP-EMPTY','warning',OPT,REGION+YEAR+measure('M1','Revenue','sum')],
 ];
 for(const [code,severity,o,...parts] of cases){const r=await run(o,...parts),d=await draft(o,...parts);assert.ok(codes(r).includes(code),code+' '+JSON.stringify(r.diagnostics)+parts.join('').slice(-200));assert.equal(sev(r,code),severity,code);assert.equal(sev(d,code),severity,code+' while drafting');}
 const none=await verify(view({}),'review');assert.ok(codes(none).includes('SBN-OLAP-EMPTY'));
});
test('a dimension in a dimension and an object in an object are reported',async()=>{
 const nested=`    element D as container : Outer\n        with\n${meta({kind:'dimension'},12)}\n        element E as container : Inner\n            with\n${meta({kind:'dimension'},16)}\n`;
 assert.ok(codes(await run({rows:'Outer'},nested)).includes('SBN-OLAP-OUTSIDE'));
 const r=q.computeOlap([{key:'d',title:'D',kind:'dimension',members:['a']}],[{key:'a',title:'A',kind:'member',members:['b']},{key:'b',title:'B',kind:'member',members:[]}],{});
 assert.deepEqual(r.issues.filter(i=>i.code==='SBN-OLAP-OUTSIDE').map(i=>[i.key,i.error]),[['b',true]]);
});
test('there is no diagnostic about the size, the sparsity or the design of a cube, and nothing is inferred',async()=>{
 const r=await run({...OPT,measures:'Revenue'},ok);assert.deepEqual(codes(r),[]);
 assert.ok(!q.computeOlap.toString().match(/sparse|too many|recommend|best|forecast/i));
 assert.ok(!/query|mdx|dax/i.test(q.computeOlap.toString().replace(/\/\*[\s\S]*?\*\//g,'')));
});
