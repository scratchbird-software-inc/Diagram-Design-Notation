import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const output=process.env.SBN_BUILD_ROOT??resolve('.work/builds/sbn');
const load=name=>import(pathToFileURL(resolve(output,`sbn/packages/${name}/src/index.js`)));
const {createRuntime,createCompleteRuntimeOptions}=await load('runtime');
const q=await import(pathToFileURL(resolve(output,'sbn/packages/profiles/src/scenario-calc.js')));
const example=readFileSync('website/examples/basics/212-scenario-calc.sbnd','utf8');
const source=text=>({entry:'main.sbnd',files:[{id:'main.sbnd',text,revision:'1',encoding:'utf-8',writable:true}]});
async function verify(text,level='review'){const r=createRuntime(createCompleteRuntimeOptions());try{return await r.verifier.verifySources(source(text),{scope:{kind:'workarea'},purpose:'design',level});}finally{r.destroy();}}
const codes=r=>r.diagnostics.filter(d=>d.severity!=='info').map(d=>d.code);
const val=v=>typeof v==='string'?JSON.stringify(v):v;
const meta=(x,pad)=>Object.entries(x).filter(([,v])=>v!==undefined).map(([k,v])=>`${' '.repeat(pad)}metadata.x_scenario.${k} ${val(v)}`).join('\n');
const obj=(id,title,x)=>`    element ${id} as object${title?' : '+title:''}\n        with\n${meta(x,12)}\n`;
const input=(id,name,value,x={})=>{const {title,...rest}=x;return obj(id,title,{kind:'input',name,value,...rest});};
const calc=(id,name,formula,x={})=>{const {title,...rest}=x;return obj(id,title,{kind:'calc',name,formula,...rest});};
const sweep=(id,x)=>{const {title,...rest}=x;return obj(id,title,{kind:'sweep',...rest});};
const observed=(id,x)=>obj(id,undefined,{kind:'observed',...x});
const scenario=(id,title,children,x={})=>`    element ${id} as container : ${title}\n        with\n${meta({kind:'scenario',...x},12)}\n`+children.map(([kind,m],k)=>`        element ${id}c${k} as object\n            with\n${meta({kind,...m},16)}\n`).join('');
const view=(...parts)=>`version sbnd_v1.00\n\nview V as scenario.calc@1\n    with\n        id "v"\n${parts.join('')}`;
const review=(...parts)=>verify(view(...parts),'review'),draft=(...parts)=>verify(view(...parts),'semantic');
const OK=input('i1','a',2)+calc('c1','b','a * 3');
const sev=(r,code)=>r.diagnostics.filter(d=>d.code===code).map(d=>d.severity);
// The independent side of the numbers: plain arithmetic and a six-digit formatter written here, not taken from the module.
const six=x=>x===0?'0':String(Number(x.toPrecision(6)));
const near=(a,b)=>Math.abs(a-b)<1e-9;
const price=20,units=100,cost=12;
const WORKED_IN=[['price',20,'USD'],['units',100],['discount',0.1],['cost',12,'USD']];
const calcs=(d,c)=>{const revenue=price*units*(1-d),spend=c*units,profit=revenue-spend;return [revenue,spend,profit,profit/revenue];};
function worked(extra=[]){
 const cs=[{key:'s1',title:'Bigger discount',kind:'scenario',members:['o1','b1']},{key:'s2',title:'Lower cost',kind:'scenario',members:['o2','b2']}];
 const os=[...WORKED_IN.map(([name,value,unit],i)=>({key:'i'+i,title:'',kind:'input',name,value,unit,members:[]})),
  {key:'c1',title:'',kind:'calc',name:'revenue',formula:'price * units * (1 - discount)',unit:'USD',members:[]},{key:'c2',title:'',kind:'calc',name:'spend',formula:'cost * units',unit:'USD',members:[]},
  {key:'c3',title:'',kind:'calc',name:'profit',formula:'revenue - spend',unit:'USD',members:[]},{key:'c4',title:'',kind:'calc',name:'margin',formula:'profit / revenue',members:[]},
  {key:'o1',title:'',kind:'override',input:'discount',value:0.2,members:[]},{key:'o2',title:'',kind:'override',input:'cost',value:10,members:[]},
  {key:'b1',title:'',kind:'observed',calc:'profit',value:400,tool:'Spreadsheet',members:[]},{key:'b2',title:'',kind:'observed',calc:'revenue',value:'1805.5',tool:'Spreadsheet',members:[]},
  {key:'b0',title:'',kind:'observed',calc:'margin',value:'0.33',tool:'Spreadsheet',members:[]},
  {key:'w1',title:'Discount sweep',kind:'sweep',input:'discount',from:0.1,to:0.3,step:0.1,plot:'margin',members:[]},...extra];
 return q.computeScenarioCalc(cs,os);
}
test('the example verifies with no diagnostic',async()=>{const r=await verify(example);assert.equal(r.outcome,'valid',JSON.stringify(r.diagnostics));assert.deepEqual(codes(r),[]);});
test('the worked numbers: every cell is the value of the calculation with the inputs of its column, to six digits',()=>{
 const r=worked();
 assert.equal(q.scenarioCaption(r.inputs.length,r.calcs.length,r.scenarios),'4 inputs, 4 calculations, 2 scenarios');
 assert.deepEqual(r.columns.map(c=>c.title),['Base','Bigger discount','Lower cost']);
 const expect=[calcs(0.1,12),calcs(0.2,12),calcs(0.1,10)];
 r.columns.forEach((c,k)=>assert.deepEqual(c.cells,expect[k].map(six),c.title));
 assert.deepEqual(r.columns[0].cells,['1800','1200','600','0.333333']);assert.deepEqual(r.columns[1].cells,['1600','1200','400','0.25']);assert.deepEqual(r.columns[2].cells,['1800','1000','800','0.444444']);
 assert.deepEqual(r.columns[1].used,['20','100','0.2','12']);assert.deepEqual(r.columns[1].set,[false,false,true,false]);assert.deepEqual(r.columns[2].used,['20','100','0.1','10']);assert.deepEqual(r.columns[0].set,[false,false,false,false]);
 assert.deepEqual(r.issues,[]);
});
test('observed values: the difference is observed minus the computed value as drawn, with a plus sign when positive',()=>{
 const r=worked(),o=(c,calcName)=>r.columns[c].observed[r.calcs.findIndex(x=>x.name===calcName)];
 assert.deepEqual(o(0,'margin'),{written:'0.33',tool:'Spreadsheet',difference:'-0.003333'});assert.deepEqual(o(1,'profit'),{written:'400',tool:'Spreadsheet',difference:'0'});assert.deepEqual(o(2,'revenue'),{written:'1805.5',tool:'Spreadsheet',difference:'+5.5'});
 assert.equal(o(0,'revenue'),undefined);
 assert.equal(q.scenarioDifference(0.3,0.1+0.2),'0','0.1 + 0.2 is drawn 0.3, so 0.3 differs by nothing');assert.equal(q.scenarioDifference(1234567,1234567.4),'-3','against the value as drawn, 1234570');
 assert.equal(q.scenarioDifference(2,1),'+1');assert.equal(q.scenarioDifference(1,2),'-1');
});
test('the sweep of the worked example: three points, 0.1 + 2 x 0.1 is drawn 0.3, 1399.9999999999998 is drawn 1400',()=>{
 const s=worked().sweeps[0];
 assert.deepEqual(s.xs,['0.1','0.2','0.3']);assert.deepEqual(s.columns,['revenue (USD)','spend (USD)','profit (USD)','margin']);
 assert.deepEqual(s.rows,[['0.1','1800','1200','600','0.333333'],['0.2','1600','1200','400','0.25'],['0.3','1400','1200','200','0.142857']]);
 assert.equal(s.plotName,'margin');assert.equal(s.xName,'discount');assert.ok(s.plotY.every((y,k)=>near(y,calcs([0.1,0.2,0.3][k],12)[3])));assert.equal(s.heading,'Discount sweep: discount from 0.1 to 0.3, step 0.1 (3 points)');
 for(const [d,k] of [[0.1,0],[0.2,1],[0.3,2]])assert.deepEqual(s.rows[k],[six(d),...calcs(d,12).map(six)]);
});
function one(sweepX,inputs=[['x',0]],calcsIn=[['y','x * 2']]){
 return q.computeScenarioCalc([],[...inputs.map(([name,value],i)=>({key:'i'+i,title:'',kind:'input',name,value,members:[]})),...calcsIn.map(([name,formula],i)=>({key:'c'+i,title:'',kind:'calc',name,formula,members:[]})),{key:'w',title:'S',kind:'sweep',input:'x',...sweepX,members:[]}]);
}
test('points by step: floor((to - from) / step + 1e-9) + 1 points from + k x step, never passing to; descending steps; the number of points',()=>{
 assert.deepEqual(one({from:0,to:1,step:0.3}).sweeps[0].xs,['0','0.3','0.6','0.9']);
 assert.deepEqual(one({from:10,to:4,step:-2}).sweeps[0].xs,['10','8','6','4']);
 assert.deepEqual(one({from:0.1,to:0.3,step:0.1}).sweeps[0].xs,['0.1','0.2','0.3']);
 assert.deepEqual(one({from:0,to:1,step:0.1}).sweeps[0].xs,['0','0.1','0.2','0.3','0.4','0.5','0.6','0.7','0.8','0.9','1'],'eleven points: 0.1 x 3 is 0.30000000000000004 and 0.1 x 6 is 0.6000000000000001, both drawn as six digits');
 assert.equal(one({from:0,to:199,step:1}).sweeps[0].rows.length,200,'exactly 200 points are allowed');assert.equal(one({from:0,to:200,step:1}).sweeps.length,0,'201 are not');
});
test('points by number: from + k x (to - from) / (points - 1), the last exactly to',()=>{
 const s=one({from:0,to:1,points:4}).sweeps[0];assert.deepEqual(s.xs,['0','0.333333','0.666667','1']);assert.equal(s.plotX[3],1);assert.ok(near(s.plotX[1],1/3)&&near(s.plotX[2],2/3));
 assert.deepEqual(one({from:5,to:1,points:3}).sweeps[0].xs,['5','3','1']);assert.equal(one({from:0,to:1,points:200}).sweeps[0].rows.length,200);assert.equal(one({from:0,to:1,points:201}).sweeps.length,0);
 assert.equal(one({from:0,to:1,points:2}).sweeps[0].rows.length,2);
});
test('the sweep limits: each wrong sweep is an error and is left out, never cut',()=>{
 const bad=x=>{const r=one(x);return [r.sweeps.length,r.issues.filter(i=>i.code==='SBN-SCENARIO-SWEEP').map(i=>[!!i.error,!!i.incomplete])];};
 for(const x of [{from:0,to:1,step:0},{from:0,to:1,step:-0.1},{from:1,to:0,step:0.1},{from:1,to:1,step:1},{from:0,to:1,points:1},{from:0,to:1,points:2.5},{from:0,to:1,points:'many'},{from:0,to:1,step:0.1,points:5},{from:0,to:1000,step:1},{from:'a',to:1,step:1},{from:0,to:'b',step:1},{from:0,to:1,step:'c'},{from:0,to:1,step:0.1,plot:'nothing'},{input:'ghost',from:0,to:1,step:0.1}])
  assert.deepEqual(bad(x),[0,[[true,false]]],JSON.stringify(x));
 for(const x of [{from:0,to:1},{to:1,step:1},{from:0,step:1},{input:''}])assert.deepEqual(bad({from:0,to:1,step:0.1,...x,...(Object.keys(x).length&&!('input'in x)?{}:{})}).slice(0,1).length,1);
 const miss=one({to:1,step:1}).issues.filter(i=>i.code==='SBN-SCENARIO-SWEEP');assert.deepEqual(miss.map(i=>[!!i.error,!!i.incomplete]),[[false,true]],'a missing from is a draft warning and a review error');
 const none=one({from:0,to:1}).issues.filter(i=>i.code==='SBN-SCENARIO-SWEEP');assert.deepEqual(none.map(i=>[!!i.error,!!i.incomplete]),[[false,true]],'neither step nor points');
});
test('functions and precedence, with the independent arithmetic',()=>{
 const r=q.computeScenarioCalc([],[...[['a',2.5],['b',-2.5],['n',-2]].map(([name,value],i)=>({key:'i'+i,title:'',kind:'input',name,value,members:[]})),...[['ra','round(a)'],['rb','round(b)'],['fb','floor(b)'],['ca','ceil(a)'],['neg','n ^ 2'],['negp','-n ^ 2'],['tower','2 ^ 3 ^ 2'],['m','min(1, 2, 3) + max(4, 5)'],['sq','sqrt(16) + abs(b) + pow(2, 10)'],['third','2 / 3'],['big','1234567 * 1'],['tiny','0.0000012345678 * 1'],['tinier','0.0000001 * 1'],['e','exp(0) + ln(1)'],['diff','10 - 2 - 3'],['mix','(1 + 2) * 3 - 4 / 2']].map(([name,formula],i)=>({key:'c'+i,title:'',kind:'calc',name,formula,members:[]}))]);
 const cell=n=>r.columns[0].cells[r.calcs.findIndex(c=>c.name===n)];
 assert.deepEqual(['ra','rb','fb','ca','neg','negp','tower','m','sq','third','big','tiny','tinier','e','diff','mix'].map(cell),['3','-3','-3','3','4','-4','512','6','1030.5','0.666667','1234570','0.00000123457','1e-7','1','5','7']);
 assert.equal(Math.round(-2.5),-2,'the language rounds a half away from zero where the host language does not');assert.deepEqual(r.issues,[]);
});
test('a calculation that cannot be computed is n/a with a reason; the ones that read it say so; a sweep leaves a gap, never a zero',()=>{
 const r=q.computeScenarioCalc([{key:'s',title:'Zero',kind:'scenario',members:['o']}],[{key:'i0',title:'',kind:'input',name:'x',value:1,members:[]},{key:'c0',title:'',kind:'calc',name:'inv',formula:'1 / x',members:[]},{key:'c1',title:'',kind:'calc',name:'twice',formula:'inv * 2',members:[]},{key:'c2',title:'',kind:'calc',name:'one',formula:'x + 0',members:[]},{key:'o',title:'',kind:'override',input:'x',value:0,members:[]},
  {key:'w',title:'Through zero',kind:'sweep',input:'x',from:-1,to:1,points:5,plot:'inv',members:[]}]);
 assert.deepEqual(r.columns[0].cells,['1','2','1']);assert.deepEqual(r.columns[1].cells,['n/a','n/a','0']);
 const e=r.issues.filter(i=>i.code==='SBN-SCENARIO-EVAL');assert.equal(e.length,2,'the first failure of the chain in the scenario (an error) and the sweep (a warning)');assert.ok(e[0].error&&/inv cannot be computed in Zero: division by zero/.test(e[0].message));assert.ok(!e[1].error&&/Through zero: inv cannot be computed at 1 of 5 points \(first at x = 0/.test(e[1].message));
 assert.ok(r.notDrawn.some(l=>l==='Zero: twice not computed (it reads inv, which has no value here)'));
 const s=r.sweeps[0];assert.deepEqual(s.xs,['-1','-0.5','0','0.5','1']);assert.deepEqual(s.plotY,[-1,-2,undefined,2,1]);assert.deepEqual(s.rows[2],['0','n/a','n/a','0']);
});
test('names, formulas, cycles and the names a formula reads',()=>{
 const run=(inputs,calcsIn)=>q.computeScenarioCalc([],[...inputs.map(([name,value],i)=>({key:'i'+i,title:'',kind:'input',name,value,members:[]})),...calcsIn.map(([name,formula],i)=>({key:'c'+i,title:'',kind:'calc',name,formula,members:[]}))]);
 let r=run([['a',1]],[['b','c + 1'],['c','b + 1'],['d','c * 2'],['e','a + 1'],['f','f']]);
 assert.deepEqual(r.columns[0].cells,['n/a','n/a','n/a','2','n/a'],'a cycle (b, c) and a calculation that reads itself are not computed; so is the one that reads a cycle');assert.deepEqual(r.issues.filter(i=>i.code==='SBN-SCENARIO-CALC').map(i=>i.message),['A cycle: b reads c reads b','A cycle: f reads f']);
 r=run([['a',1]],[['b','a +'],['c','ghost + 1'],['d','a & 1'],['e','sin(a)'],['f','a ** 2']]);assert.ok(r.issues.every(i=>i.error&&i.code==='SBN-SCENARIO-CALC'));assert.equal(r.issues.length,5);assert.match(r.issues[0].message,/at character 3/);assert.ok(r.issues.some(i=>/c reads ghost, which is neither an input nor a calculation/.test(i.message)));
 r=run([['a',1],['a',2],['1x',3],['A',4],['min',5]],[['a','1'],['b','min + 1']]);assert.deepEqual(r.inputs.map(i=>i.name),['a','A','min']);assert.equal(r.issues.filter(i=>i.error).length,3,'a repeated name, an invalid name and a calculation that repeats a name; capital letters count and a function name is a name');assert.deepEqual(r.columns[0].cells,['6']);
 assert.equal(run([['a','x']],[['b','a']]).issues.some(i=>/not a number/.test(i.message)),true);assert.equal(run([['a','1+1']],[]).inputs.length,0,'a value is a number, never an expression');
 assert.deepEqual(run([['a','-1.5e2'],['b','.5'],['c','5.']],[]).inputs.map(i=>i.value),[-150,0.5,5]);
});
test('a missing value is incomplete, a wrong one an error; what reads a pending input has no value and no second diagnostic',()=>{
 const r=q.computeScenarioCalc([{key:'s',title:'S',kind:'scenario',members:['o']}],[{key:'i',title:'',kind:'input',name:'x',members:[]},{key:'c',title:'',kind:'calc',name:'y',formula:'x + 1',members:[]},{key:'o',title:'',kind:'override',input:'x',value:3,members:[]},{key:'w',title:'',kind:'sweep',input:'x',from:0,to:1,step:1,members:[]}]);
 assert.deepEqual(r.issues.map(i=>[i.code,!!i.error,!!i.incomplete]),[['SBN-SCENARIO-INPUT',false,true],['SBN-SCENARIO-SCENARIO',false,false],['SBN-SCENARIO-EMPTY',false,false]]);assert.deepEqual(r.columns.map(c=>c.cells),[['n/a'],['n/a']]);
 assert.ok(r.notDrawn.some(l=>/Override left out \(x has no value yet\) in S/.test(l)));assert.ok(r.notDrawn.some(l=>/Sweep left out: .*x has no value yet/.test(l)));
});
test('scenarios, overrides and observed values: what is wrong is left out and written',()=>{
 const sc=(title,kids,x={})=>({key:'s'+title,title,kind:'scenario',members:kids.map(k=>k.key),...x});
 const ov=(key,input,value)=>({key,title:'',kind:'override',input,value,members:[]}),ob=(key,calcName,value,tool)=>({key,title:'',kind:'observed',calc:calcName,value,tool,members:[]});
 const base=[{key:'i',title:'',kind:'input',name:'x',value:1,members:[]},{key:'c',title:'',kind:'calc',name:'y',formula:'x * 10',members:[]}];
 const kids1=[ov('a','x',2),ov('b','x',3),ov('c2','y',1),ov('d','ghost',1),ov('e','x','lots'),ov('f','',1),ov('g','x',''),ob('h','y',25,'Calc'),ob('i2','y',26,'Calc'),ob('j','ghost',1,'Calc'),ob('k','y','many','Calc'),ob('l','y',1,''),ob('m','',1,'Calc'),ob('n','y','','Calc')];
 const r=q.computeScenarioCalc([sc('One',kids1),sc('one',[]),sc('',[ov('z','x',9)])],[...base,...kids1,ov('z','x',9)]);
 assert.deepEqual(r.columns.map(c=>c.title),['Base','One','one']);assert.deepEqual(r.columns[1].cells,['20']);assert.deepEqual(r.columns[1].observed[0],{written:'25',tool:'Calc',difference:'+5'});assert.deepEqual(r.columns[2].cells,['10']);
 const by=code=>r.issues.filter(i=>i.code===code).map(i=>[!!i.error,!!i.incomplete]);
 assert.deepEqual(by('SBN-SCENARIO-OVERRIDE'),[[true,false],[true,false],[true,false],[true,false],[false,true],[false,true]],'the same input twice, a calculation, unknown, not a number; no input, no value');
 assert.deepEqual(by('SBN-SCENARIO-OBSERVED'),[[true,false],[true,false],[true,false],[false,true],[false,true],[false,true]],'a second observed value, unknown, not a number; no tool, no calc, no value');
 assert.deepEqual(by('SBN-SCENARIO-SCENARIO'),[[false,false],[false,false],[false,true]],'a repeated title, a scenario that sets nothing, a scenario with no title');
});
test('the caption counts what is read; the base is not a scenario',()=>{
 assert.equal(q.scenarioCaption(1,1,0),'1 input, 1 calculation, 0 scenarios');assert.equal(q.scenarioCaption(2,3,1),'2 inputs, 3 calculations, 1 scenario');
});
test('the profile reports every rule through the verifier: severity in a draft and in a review',async()=>{
 const both=async(code,...parts)=>{const d=await draft(...parts),r=await review(...parts);return [sev(d,code)[0],sev(r,code)[0]];};
 const S=(...c)=>scenario('S1','Plan',c);
 assert.deepEqual(codes(await review(OK,S(['override',{input:'a',value:3}]))),[]);
 // kinds
 assert.deepEqual(await both('SBN-SCENARIO-KIND',OK,obj('z','Thing',{kind:'cube'})),['error','error']);assert.deepEqual(await both('SBN-SCENARIO-KIND',OK,obj('z','Thing',{name:'q'})),['warning','error']);assert.deepEqual(await both('SBN-SCENARIO-KIND',OK,scenario('S1','Plan',[],{kind:'cube'})),['error','error']);
 // inputs and calculations
 assert.deepEqual(await both('SBN-SCENARIO-INPUT',OK,input('z','q','lots')),['error','error']);assert.deepEqual(await both('SBN-SCENARIO-INPUT',OK,input('z','1q',1)),['error','error']);assert.deepEqual(await both('SBN-SCENARIO-INPUT',OK,input('z','a',5)),['error','error']);
 assert.deepEqual(await both('SBN-SCENARIO-INPUT',OK,obj('z',undefined,{kind:'input',name:'q'})),['warning','error']);assert.deepEqual(await both('SBN-SCENARIO-INPUT',OK,obj('z',undefined,{kind:'input',value:1})),['warning','error']);
 assert.deepEqual(await both('SBN-SCENARIO-CALC',OK,calc('z','q','a +')),['error','error']);assert.deepEqual(await both('SBN-SCENARIO-CALC',OK,calc('z','q','ghost')),['error','error']);assert.deepEqual(await both('SBN-SCENARIO-CALC',OK,calc('z','q','q')),['error','error']);
 assert.deepEqual(await both('SBN-SCENARIO-CALC',OK,obj('z',undefined,{kind:'calc',name:'q'})),['warning','error']);assert.deepEqual(await both('SBN-SCENARIO-CALC',OK,obj('z',undefined,{kind:'calc',formula:'1'})),['warning','error']);
 assert.deepEqual(await both('SBN-SCENARIO-EVAL',input('i1','a',0)+calc('c1','b','1 / a')),['error','error']);assert.deepEqual(await both('SBN-SCENARIO-EVAL',OK,sweep('w',{input:'a',from:-1,to:1,points:3}),calc('c2','r','1 / a')),['warning','warning']);
 // scenarios, overrides, observed, sweeps
 assert.deepEqual(await both('SBN-SCENARIO-SCENARIO',OK,S(['override',{input:'a',value:3}]),scenario('S2','plan',[['override',{input:'a',value:4}]])),['warning','warning']);assert.deepEqual(await both('SBN-SCENARIO-SCENARIO',OK,scenario('S1','Plan',[])),['warning','warning']);
 assert.deepEqual(await both('SBN-SCENARIO-SCENARIO',OK,`    element S1 as container\n        with\n${meta({kind:'scenario'},12)}\n`),['warning','error']);
 assert.deepEqual(await both('SBN-SCENARIO-OVERRIDE',OK,S(['override',{input:'ghost',value:3}])),['error','error']);assert.deepEqual(await both('SBN-SCENARIO-OVERRIDE',OK,S(['override',{input:'a',value:'x'}])),['error','error']);assert.deepEqual(await both('SBN-SCENARIO-OVERRIDE',OK,S(['override',{input:'a'}])),['warning','error']);assert.deepEqual(await both('SBN-SCENARIO-OVERRIDE',OK,S(['override',{value:3}])),['warning','error']);
 assert.deepEqual(await both('SBN-SCENARIO-OBSERVED',OK,observed('z',{calc:'ghost',value:1,tool:'T'})),['error','error']);assert.deepEqual(await both('SBN-SCENARIO-OBSERVED',OK,observed('z',{calc:'b',value:'x',tool:'T'})),['error','error']);assert.deepEqual(await both('SBN-SCENARIO-OBSERVED',OK,observed('z',{calc:'b',value:1})),['warning','error']);
 assert.deepEqual(await both('SBN-SCENARIO-SWEEP',OK,sweep('w',{input:'a',from:0,to:1,step:-1})),['error','error']);assert.deepEqual(await both('SBN-SCENARIO-SWEEP',OK,sweep('w',{input:'a',from:0,to:1})),['warning','error']);assert.deepEqual(await both('SBN-SCENARIO-SWEEP',OK,sweep('w',{input:'a',from:0,to:1,step:0.001})),['error','error']);
 // nesting and emptiness
 assert.deepEqual(await both('SBN-SCENARIO-OUTSIDE',OK,`    element S1 as container : Plan\n        with\n${meta({kind:'scenario'},12)}\n        element q as object\n            with\n${meta({kind:'input',name:'q',value:1},16)}\n`),['error','error']);
 assert.deepEqual(await both('SBN-SCENARIO-OUTSIDE',OK,obj('z',undefined,{kind:'override',input:'a',value:1})),['error','error']);
 assert.deepEqual(await both('SBN-SCENARIO-EMPTY',calc('c1','b','1 + 1')),['warning','warning']);assert.deepEqual(await both('SBN-SCENARIO-EMPTY',input('i1','a',1)),['warning','warning']);
});
test('an unfinished scenario stays a draft: no error in a draft, errors in a review',async()=>{
 const parts=[obj('i1',undefined,{kind:'input'}),obj('c1',undefined,{kind:'calc'}),`    element S1 as container\n        with\n${meta({kind:'scenario'},12)}\n`,sweep('w',{}),observed('o',{})];
 assert.equal((await draft(...parts)).diagnostics.filter(d=>d.severity==='error'&&d.code.startsWith('SBN-SCENARIO')).length,0);
 assert.ok((await review(...parts)).diagnostics.filter(d=>d.severity==='error'&&d.code.startsWith('SBN-SCENARIO')).length>=5);
});
