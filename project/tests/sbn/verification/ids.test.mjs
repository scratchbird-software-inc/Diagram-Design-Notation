import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const output=process.env.SBN_BUILD_ROOT??resolve('.work/builds/sbn');
const load=name=>import(pathToFileURL(resolve(output,`sbn/packages/${name}/src/index.js`)));
const {createRuntime,createCompleteRuntimeOptions}=await load('runtime');
const q=await import(pathToFileURL(resolve(output,'sbn/packages/profiles/src/ids.js')));
const example=readFileSync('website/examples/basics/226-bim-requirements.sbnd','utf8');
const source=text=>({entry:'main.sbnd',files:[{id:'main.sbnd',text,revision:'1',encoding:'utf-8',writable:true}]});
async function verify(text,level='review'){const r=createRuntime(createCompleteRuntimeOptions());try{return await r.verifier.verifySources(source(text),{scope:{kind:'workarea'},purpose:'design',level});}finally{r.destroy();}}
const codes=r=>r.diagnostics.filter(d=>d.severity!=='info').map(d=>d.code);
const sev=(r,c)=>r.diagnostics.find(d=>d.code===c)?.severity;
const val=v=>typeof v==='string'?JSON.stringify(v):v;
const meta=(x,pad)=>Object.entries(x).filter(([,v])=>v!==undefined).map(([k,v])=>`${' '.repeat(pad)}metadata.x_ids.${k} ${val(v)}`).join('\n');
const obj=(id,title,x,pad=4)=>`${' '.repeat(pad)}element ${id} as object${title?' : '+title:''}\n${' '.repeat(pad+4)}with\n${meta(x,pad+8)}\n`;
const spec=(id,title,x={},children=[])=>`    element ${id} as container${title?' : '+title:''}\n        with\n${meta({kind:'spec',ifc_version:'IFC4',...x},12)}\n`+children.map(([t,y],k)=>obj(`${id}c${k}`,t,y,8)).join('');
const app=(type,params,x={})=>[undefined,{kind:'facet',side:'applicability',facet_type:type,...params,...x}];
const req=(type,cardinality,params,x={})=>[undefined,{kind:'facet',side:'requirement',facet_type:type,cardinality,...params,...x}];
const result=(id,specTitle,checker,checked,failed,x={})=>obj(id,x.title,{kind:'result',spec:specTitle,checker,checked,failed,...x.more});
const view=(...parts)=>`version sbnd_v1.00\n\nview V as bim.requirements@1\n    with\n        id "v"\n${parts.join('')}`;
const S1=(extra=[],x={})=>spec('S1','Walls',x,[app('entity',{name:'IFCWALL'}),req('attribute','required',{name:'Name'}),...extra]);
const ok=S1()+result('R1','Walls','Solibri',10,2);
const run=(...parts)=>verify(view(...parts),'review'),draft=(...parts)=>verify(view(...parts),'semantic');
const mk=(key,title,x={},members=[])=>({key,title,x,members});
// The input of the module for the worked record (the same specifications, facets and results as the conformance case ids-worked and the chapter).
function worked(change={}){
 const specs=[mk('s1','Walls are classified',{kind:'spec',ifc_version:'IFC4',identifier:'W-1',...change.s1},['f1','f2','f3']),mk('s2','Doors have a name',{kind:'spec',ifc_version:'IFC4X3',...change.s2},['f4','f5'])];
 const f=(key,x)=>mk(key,'',{kind:'facet',...x,...(change[key]??{})});
 const objs=[f('f1',{side:'applicability',facet_type:'entity',name:'IFCWALL'}),f('f2',{side:'requirement',facet_type:'classification',cardinality:'required',value:'EF_25',system:'Uniclass 2015'}),f('f3',{side:'requirement',facet_type:'property',cardinality:'required',property_set:'Pset_WallCommon',name:'FireRating'}),
  f('f4',{side:'applicability',facet_type:'entity',name:'IFCDOOR'}),f('f5',{side:'requirement',facet_type:'attribute',cardinality:'required',name:'Name'}),
  mk('r1','Model v3',{kind:'result',spec:'Walls are classified',checker:'Solibri',checked:148,failed:12,...change.r1}),mk('r2','Model v2',{kind:'result',spec:'Walls are classified',checker:'Own script',checked:140,failed:31,...change.r2})];
 return q.computeIds(specs,objs);
}
test('the example verifies with no diagnostic',async()=>{const r=await verify(example);assert.equal(r.outcome,'valid',JSON.stringify(r.diagnostics));assert.deepEqual(codes(r),[]);});
test('the worked record: the caption, the facets of each side, the passed counts and the specification with no result',()=>{
 const r=worked();
 assert.equal(q.idsCaption(r.specs.length,r.facetCount,r.resultCount),'2 specifications, 5 facets, 2 results');
 assert.deepEqual(r.specs.map(s=>[s.title,s.applicability.length,s.requirements.length,s.results]),[['Walls are classified',1,2,2],['Doors have a name',1,1,0]]);
 assert.deepEqual(r.rows.map(x=>[x.spec,x.label,x.checker,x.checked,x.failed,x.passed]),[['Walls are classified','Model v3','Solibri',148,12,136],['Walls are classified','Model v2','Own script',140,31,109]]);
 // The independent count: a subtraction over the authored numbers, never a sum over results.
 for(const [a,b] of [[148,12],[140,31]])assert.ok(r.rows.some(x=>x.passed===a-b));
 assert.deepEqual(r.specs[0].requirements.map(f=>f.head),['Classification (required)','Property (required)']);
 assert.deepEqual(r.specs[0].requirements[0].pairs,[['value','EF_25'],['system','Uniclass 2015']]);assert.deepEqual(r.issues,[]);
});
test('the parameters of each facet type are drawn in the order of the rules, with a required one that is missing written as not written',()=>{
 const f=(type,x)=>q.computeIds([mk('s','S',{ifc_version:'IFC4'},['a','b'])],[mk('a','',{kind:'facet',side:'applicability',facet_type:'entity',name:'E'}),mk('b','',{kind:'facet',side:'requirement',facet_type:type,cardinality:'optional',...x})]).specs[0].requirements[0].pairs;
 assert.deepEqual(f('entity',{predefined_type:'DOOR',name:'IFCDOOR'}),[['name','IFCDOOR'],['predefined type','DOOR']]);
 assert.deepEqual(f('property',{data_type:'IFCLABEL',value:'60',name:'FireRating',property_set:'Pset'}),[['property set','Pset'],['name','FireRating'],['value','60'],['data type','IFCLABEL']]);
 assert.deepEqual(f('partof',{relation:'IFCRELAGGREGATES'}),[['entity','not written'],['relation','IFCRELAGGREGATES']]);
 assert.deepEqual(f('material',{}),[]);assert.deepEqual(f('classification',{system:'Uniclass'}),[['value','not written'],['system','Uniclass']]);assert.deepEqual(f('attribute',{name:'Name',value:7}),[['name','Name'],['value','7']]);
});
test('results are supplied, never computed: several for one specification stay separate rows and nothing is added',()=>{
 const r=worked({r2:{spec:' walls  ARE classified'}});
 assert.equal(r.rows.length,2);assert.deepEqual(r.rows.map(x=>x.spec),['Walls are classified','Walls are classified']);assert.equal(r.specs[0].results,2);
 const z=worked({r1:{checked:0,failed:0},r2:{checked:12,failed:12}});assert.deepEqual(z.rows.map(x=>x.passed),[0,0]);
 assert.ok(!('passedTotal' in r)&&!('total' in r));assert.ok(!q.computeIds.toString().match(/compliant|conform|score|rank|percent|certif/i));
});
test('a result that cannot be drawn is left out and written under the picture',()=>{
 const r=worked({r1:{spec:'Slabs'},r2:{failed:200}});assert.equal(r.rows.length,0);assert.equal(r.notDrawn.length,2);
 assert.ok(r.issues.some(i=>i.error&&/spec is not a specification: Slabs/.test(i.message)));assert.ok(r.issues.some(i=>i.error&&/failed \(200\) is more than checked \(140\)/.test(i.message)));
 const w=worked({r1:{checked:'4.5'},r2:{failed:'-1'}});assert.equal(w.rows.length,0);assert.equal(w.issues.filter(i=>i.error).length,2);
 const m=worked({r1:{checked:undefined,checker:undefined}});assert.equal(m.rows.length,1);assert.ok(m.issues.some(i=>i.incomplete&&/needs a checked count/.test(i.message)));assert.ok(m.issues.some(i=>i.incomplete&&/needs a checker/.test(i.message)));
});
test('a missing value is a warning while drafting and an error in a review; a wrong value is an error in both',async()=>{
 const cases=[
  ['SBN-IDS-KIND',ok+spec('S9','Extra',{},[[undefined,{side:'applicability',facet_type:'entity',name:'IFCSLAB'}]])],
  ['SBN-IDS-KIND',ok+obj('X1','Stray',{spec:'Walls',checker:'x',checked:1,failed:0})],
  ['SBN-IDS-SPEC',S1([],{ifc_version:undefined})+result('R1','Walls','Solibri',10,2)],
  ['SBN-IDS-SPEC',ok+spec('S9','Extra',{},[req('attribute','required',{name:'Name'})])],
  ['SBN-IDS-SPEC',ok+spec('S9',undefined,{},[app('entity',{name:'IFCSLAB'}),req('attribute','required',{name:'Name'})])],
  ['SBN-IDS-FACET',ok+spec('S9','Extra',{},[app('entity',{name:'IFCSLAB'}),[undefined,{kind:'facet',facet_type:'entity',name:'X'}]])],
  ['SBN-IDS-FACET',ok+spec('S9','Extra',{},[app('entity',{name:'IFCSLAB'}),[undefined,{kind:'facet',side:'requirement',cardinality:'required',name:'X'}]])],
  ['SBN-IDS-FACET',ok+spec('S9','Extra',{},[app('entity',{}),req('attribute','required',{name:'Name'})])],
  ['SBN-IDS-FACET',ok+spec('S9','Extra',{},[app('entity',{name:'IFCSLAB'}),req('property','required',{name:'FireRating'})])],
  ['SBN-IDS-CARDINALITY',ok+spec('S9','Extra',{},[app('entity',{name:'IFCSLAB'}),req('attribute',undefined,{name:'Name'})])],
  ['SBN-IDS-RESULT',ok+result('R2',undefined,'Solibri',10,2)],
  ['SBN-IDS-RESULT',ok+result('R2','Walls',undefined,10,2)],
  ['SBN-IDS-RESULT',ok+result('R2','Walls','Solibri',undefined,2)],
  ['SBN-IDS-RESULT',ok+result('R2','Walls','Solibri',10,undefined)],
 ];
 for(const [code,...parts] of cases){const d=await draft(...parts),r=await run(...parts);assert.ok(codes(d).includes(code),code+' '+JSON.stringify(d.diagnostics));assert.equal(sev(d,code),'warning',code+' while drafting');assert.equal(sev(r,code),'error',code+' in a review');}
});
test('each wrong value is an error and each other rule gives its code and severity',async()=>{
 assert.deepEqual(codes(await run(ok)),[]);
 const withFacet=(...fs)=>ok+spec('S9','Extra',{},[app('entity',{name:'IFCSLAB'}),...fs]);
 const cases=[
  ['SBN-IDS-KIND','error',spec('S1','Walls',{kind:'set'},[app('entity',{name:'IFCWALL'}),req('attribute','required',{name:'Name'})])],
  ['SBN-IDS-KIND','error',withFacet([undefined,{kind:'rule',side:'requirement',facet_type:'attribute',name:'Name'}])],
  ['SBN-IDS-KIND','error',ok+obj('X1','Stray',{kind:'report'})],
  ['SBN-IDS-SPEC','error',S1([],{ifc_version:'IFC5'})],
  ['SBN-IDS-SPEC','error',S1([],{ifc_version:'ifc4'})],
  ['SBN-IDS-SPEC','error',S1([],{identifier:'A-1'})+spec('S2','Doors',{identifier:'a-1'},[app('entity',{name:'IFCDOOR'}),req('attribute','required',{name:'Name'})])],
  ['SBN-IDS-SPEC','warning',ok+spec('S9','walls',{},[app('entity',{name:'IFCSLAB'}),req('attribute','required',{name:'Name'})])],
  ['SBN-IDS-SPEC','warning',ok+spec('S9','Extra',{},[app('entity',{name:'IFCSLAB'})])],
  ['SBN-IDS-FACET','error',withFacet([undefined,{kind:'facet',side:'precondition',facet_type:'entity',name:'X'}])],
  ['SBN-IDS-FACET','error',withFacet([undefined,{kind:'facet',side:'applicability',facet_type:'geometry',name:'X'}])],
  ['SBN-IDS-FACET','error',withFacet(app('entity',{name:'IFCWALL',system:'Uniclass'}))],
  ['SBN-IDS-CARDINALITY','error',withFacet(req('attribute','mandatory',{name:'Name'}))],
  ['SBN-IDS-CARDINALITY','error',withFacet([undefined,{kind:'facet',side:'applicability',facet_type:'entity',cardinality:'required',name:'X'}])],
  ['SBN-IDS-RESULT','error',ok+result('R2','Slabs','Solibri',10,2)],
  ['SBN-IDS-RESULT','error',ok+result('R2','Walls','Solibri',-3,0)],
  ['SBN-IDS-RESULT','error',ok+result('R2','Walls','Solibri',10,4.5)],
  ['SBN-IDS-RESULT','error',ok+result('R2','Walls','Solibri','many',1)],
  ['SBN-IDS-RESULT','error',ok+result('R2','Walls','Solibri',10,11)],
  ['SBN-IDS-OUTSIDE','error',ok+obj('X1','Stray',{kind:'facet',side:'applicability',facet_type:'entity',name:'IFCSLAB'})],
  ['SBN-IDS-OUTSIDE','error',ok+spec('S9','Extra',{},[app('entity',{name:'IFCSLAB'}),[undefined,{kind:'result',spec:'Walls',checker:'x',checked:1,failed:0}]])],
  ['SBN-IDS-EMPTY','warning',result('R1','Walls','Solibri',10,2)],
 ];
 for(const [code,severity,...parts] of cases){const r=await run(...parts),d=await draft(...parts);assert.ok(codes(r).includes(code),code+' '+JSON.stringify(r.diagnostics)+parts.join('').slice(-200));assert.equal(sev(r,code),severity,code);assert.equal(sev(d,code),severity,code+' while drafting');}
 const none=await verify(view(),'review');assert.ok(codes(none).includes('SBN-IDS-EMPTY'));
});
test('a specification with no title is a warning while drafting and an error in a review, and is left out with what it held',()=>{
 const r=q.computeIds([mk('s','',{kind:'spec',ifc_version:'IFC4',description:'Unnamed',note:'Later'},['a'])],[mk('a','',{kind:'facet',side:'applicability',facet_type:'entity',name:'IFCWALL'})]);
 assert.equal(r.specs.length,0);assert.deepEqual(r.issues.filter(i=>i.code==='SBN-IDS-SPEC').map(i=>[!!i.error,!!i.incomplete]),[[false,true]]);
 assert.deepEqual(r.notDrawn,['A specification with no title: Later. Description: Unnamed','In the specification left out: kind facet, side applicability, facet type entity, name IFCWALL']);
});
test('a specification inside a specification and an object inside an object are reported',async()=>{
 const nested=`    element D as container : Outer\n        with\n${meta({kind:'spec',ifc_version:'IFC4'},12)}\n        element E as container : Inner\n            with\n${meta({kind:'spec',ifc_version:'IFC4'},16)}\n`;
 assert.ok(codes(await run(nested)).includes('SBN-IDS-OUTSIDE'));
 const r=q.computeIds([mk('d','D',{kind:'spec'},['a'])],[mk('a','',{kind:'facet',side:'applicability',facet_type:'entity',name:'A'},['b']),mk('b','',{kind:'facet',side:'applicability',facet_type:'entity',name:'B'})]);
 assert.deepEqual(r.issues.filter(i=>i.code==='SBN-IDS-OUTSIDE').map(i=>[i.key,i.error]),[['b',true]]);
});
test('the limits: twenty specifications, twelve facets on a side and sixty results are drawn, the rest is listed and is an error',async()=>{
 const specs=Array.from({length:21},(_,i)=>mk('s'+i,'Spec '+(i+1),{ifc_version:'IFC4'},[])),a=q.computeIds(specs,[]);
 assert.equal(a.specs.length,20);assert.equal(a.issues.filter(i=>i.code==='SBN-IDS-LIMIT').length,1);assert.equal(a.notDrawn.length,1);
 const fs=Array.from({length:13},(_,i)=>mk('f'+i,'',{kind:'facet',side:'applicability',facet_type:'entity',name:'E'+i})),b=q.computeIds([mk('s','S',{ifc_version:'IFC4'},fs.map(f=>f.key))],fs);
 assert.equal(b.specs[0].applicability.length,12);assert.equal(b.facetCount,12);assert.equal(b.notDrawn.length,1);
 const rs=Array.from({length:61},(_,i)=>mk('r'+i,'Run '+i,{kind:'result',spec:'S',checker:'c',checked:5,failed:1})),c=q.computeIds([mk('s','S',{ifc_version:'IFC4'},[])],rs);
 assert.equal(c.rows.length,60);assert.equal(c.notDrawn.length,1);
 const many=Array.from({length:13},(_,i)=>`    element E${i} as object\n        with\n${meta({kind:'facet',side:'applicability',facet_type:'entity',name:'E'+i},12)}\n`);
 const text=`    element S1 as container : Big\n        with\n${meta({kind:'spec',ifc_version:'IFC4'},12)}\n`+many.map(m=>m.replace(/^(?=.)/gm,'    ')).join('');
 for(const level of ['semantic','review'])assert.equal(sev(await verify(view(text),level),'SBN-IDS-LIMIT'),'error',level);
});
test('nothing is checked, scored or judged: a specification that nobody has a result for and a result with every check failed are both quiet',async()=>{
 const text=S1()+result('R1','Walls','Solibri',10,10)+spec('S2','Doors',{},[app('entity',{name:'IFCDOOR'}),req('attribute','prohibited',{name:'Name'})]);
 assert.deepEqual(codes(await run(text)),[]);
});
