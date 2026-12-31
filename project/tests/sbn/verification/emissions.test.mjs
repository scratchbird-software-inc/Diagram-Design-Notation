import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const output=process.env.SBN_BUILD_ROOT??resolve('.work/builds/sbn');
const load=name=>import(pathToFileURL(resolve(output,`sbn/packages/${name}/src/index.js`)));
const {createRuntime,createCompleteRuntimeOptions}=await load('runtime');
const q=await import(pathToFileURL(resolve(output,'sbn/packages/profiles/src/emissions.js')));
const example=readFileSync('website/examples/basics/227-emissions-inventory.sbnd','utf8');
const source=text=>({entry:'main.sbnd',files:[{id:'main.sbnd',text,revision:'1',encoding:'utf-8',writable:true}]});
async function verify(text,level='review'){const r=createRuntime(createCompleteRuntimeOptions());try{return await r.verifier.verifySources(source(text),{scope:{kind:'workarea'},purpose:'design',level});}finally{r.destroy();}}
const codes=r=>r.diagnostics.filter(d=>d.severity!=='info').map(d=>d.code);
const sev=(r,c)=>r.diagnostics.find(d=>d.code===c)?.severity;
const val=v=>typeof v==='string'?JSON.stringify(v):v;
const meta=(x,pad)=>Object.entries(x).filter(([,v])=>v!==undefined).map(([k,v])=>`${' '.repeat(pad)}metadata.x_emissions.${k} ${val(v)}`).join('\n');
const item=(id,title,x,pad=4)=>`${' '.repeat(pad)}element ${id} as object${title?' : '+title:''}\n${' '.repeat(pad+4)}with\n${meta(x,pad+8)}\n`;
const fac=(id,title,value,per,extra={})=>item(id,title,{kind:'factor',value,per,source:'Supplier statement',year:2025,...extra});
const act=(id,title,scope,amount,unit,extra={})=>item(id,title,{kind:'activity',scope,amount,unit,evidence:'Invoices',...extra});
const use=(a,f,extra={})=>`    connect ${a} to ${f} as assoc\n        with\n${meta({kind:'uses',...extra},12)}\n`;
const GOOD={organisation:'Bakery',period_start:'2025-01-01',period_end:'2025-12-31',approach:'Operational control'};
const view=(options,...parts)=>`version sbnd_v1.00\n\nview V as emissions.inventory@1\n    with\n        id "v"\n${options===null?'':`        projection\n            options\n${Object.entries({...GOOD,...(options??{})}).filter(([,v])=>v!==undefined).map(([k,v])=>`                ${k} ${val(v)}`).join('\n')}\n`}${parts.join('')}`;
const base=()=>fac('F','Electricity',0.233,'kWh')+act('A','Shop',2,1000,'kWh')+use('A','F');
const run=(options,...parts)=>verify(view(options,...parts),'review'),draft=(options,...parts)=>verify(view(options,...parts),'semantic');
const fo=(key,title,value,per,extra={})=>({key,title,kind:'factor',value,per,source:'S',year:2025,...extra});
const ao=(key,title,scope,amount,unit,extra={})=>({key,title,kind:'activity',scope,amount,unit,evidence:'E',...extra});
const O={organisation:'B',period_start:'2025-01-01',period_end:'2025-12-31',approach:'A'};
test('the example verifies with no diagnostic',async()=>{const r=await verify(example);assert.equal(r.outcome,'valid',JSON.stringify(r.diagnostics));assert.deepEqual(codes(r),[]);});
test('the worked inventory: products, tonnes rounded half away from zero, totals from unrounded kg, counts',()=>{
 const r=q.computeEmissions([fo('f1','Gas',0.184,'kWh'),fo('f2','Diesel',2.68,'litre'),ao('a1','Oven',1,48200,'kWh'),ao('a2','Van',1,'3150.5','litre'),ao('a3','Boiler',1,'0.5','kWh')],[{key:'u1',from:'a1',to:'f1',kind:'uses'},{key:'u2',from:'a2',to:'f2'},{key:'u3',from:'a3',to:'f1'}],O);
 assert.equal(q.emissionsCaption(r.activities.length,r.factors.length),'3 activities, 2 factors');
 assert.deepEqual(r.activities.map(a=>[a.kgText,a.tText]),[['8868.8','8.869'],['8443.34','8.443'],['0.092','0.000']]);
 assert.deepEqual(r.totals.map(t=>[t.label,t.activities,t.computed,t.kgText,t.tText]),[['Scope 1',3,3,'17312.232','17.312'],['Scope 2',0,0,'0','0.000'],['Scope 3',0,0,'0','0.000'],['Total',3,3,'17312.232','17.312']]);
 assert.deepEqual(r.factors.map(f=>[f.valueText,f.usedBy]),[['0.184',2],['2.68',1]]);assert.deepEqual(r.issues,[]);
});
test('the sum uses unrounded values and rounds once: two activities of 0.4 kg each are 0.0008 t, not the sum of two rounded values',()=>{
 const r=q.computeEmissions([fo('f','F',0.0004,'kg'),ao('a','A',1,1000,'kg'),ao('b','B',1,'1000.000','kg')],[{key:'1',from:'a',to:'f'},{key:'2',from:'b',to:'f'}],O);
 assert.deepEqual(r.activities.map(a=>a.tText),['0.000','0.000']);assert.equal(r.totals[0].tText,'0.001');assert.equal(r.totals[0].kgText,'0.8');
});
test('rounding is half away from zero at three decimals of tonnes',()=>{
 assert.equal(q.emissionsTonnes(1_500_000_000n),'0.002');assert.equal(q.emissionsTonnes(1_499_999_999n),'0.001');assert.equal(q.emissionsTonnes(500_000_000n),'0.001');assert.equal(q.emissionsTonnes(499_999_999n),'0.000');
 assert.equal(q.emissionsTonnes(0n),'0.000');assert.equal(q.emissionsTonnes(123_456_789_000_000n),'123.457');
});
test('numbers are exact decimals with digit limits, written back without trailing zeros',()=>{
 assert.equal(q.emissionsDecimal('3.50',12,3),3500n);assert.equal(q.emissionsDecimal(0.233,6,6),233000n);assert.equal(q.emissionsDecimal(' 12 ',12,3),12000n);
 for(const bad of ['-1','1e3','2,5','1.2345','',undefined,NaN,'1234567890123','abc',' '])assert.equal(q.emissionsDecimal(bad,12,3),undefined,String(bad));
 assert.equal(q.emissionsFormat(1234500n,3),'1234.5');assert.equal(q.emissionsFormat(4000n,3),'4');assert.equal(q.emissionsFormat(5n,3),'0.005');assert.equal(q.emissionsFormat(0n,3),'0');
 assert.equal(q.emissionsDate('2025-02-29'),undefined);assert.equal(q.emissionsDate('2024-02-29'),'2024-02-29');assert.equal(q.emissionsDate('2025-1-1'),undefined);assert.equal(q.emissionsDate(' 2025-12-31 '),'2025-12-31');
});
test('a missing value is a warning while drafting and an error in a review; a wrong value is an error in both',async()=>{
 const g=(over)=>fac('F','Electricity',0.233,'kWh',over?.f)+act('A','Shop',2,1000,'kWh',over?.a)+use('A','F');
 const cases=[
  ['SBN-EMISSIONS-NAME',null,item('F',undefined,{kind:'factor',value:1,per:'kWh',source:'S',year:2025})],
  ['SBN-EMISSIONS-NAME',null,item('A',undefined,{kind:'activity',scope:1,amount:1,unit:'kWh',evidence:'E'})],
  ['SBN-EMISSIONS-KIND',null,item('A','No kind',{scope:1,amount:1,unit:'kWh',evidence:'E'})],
  ['SBN-EMISSIONS-SCOPE',null,g({a:{scope:undefined}})],['SBN-EMISSIONS-AMOUNT',null,g({a:{amount:undefined}})],['SBN-EMISSIONS-UNIT',null,g({a:{unit:undefined}})],['SBN-EMISSIONS-EVIDENCE',null,g({a:{evidence:undefined}})],
  ['SBN-EMISSIONS-FACTOR',null,g({f:{value:undefined}})],['SBN-EMISSIONS-FACTOR',null,g({f:{per:undefined}})],['SBN-EMISSIONS-FACTOR',null,g({f:{source:undefined}})],['SBN-EMISSIONS-FACTOR',null,g({f:{year:undefined}})],
  ['SBN-EMISSIONS-BOUNDARY',{organisation:undefined},base()],['SBN-EMISSIONS-BOUNDARY',{approach:undefined},base()],['SBN-EMISSIONS-PERIOD',{period_start:undefined},base()],['SBN-EMISSIONS-PERIOD',{period_end:undefined},base()],
 ];
 for(const [code,options,...parts] of cases){const d=await draft(options,...parts),r=await run(options,...parts);assert.ok(codes(d).includes(code),code+' '+JSON.stringify(d.diagnostics));assert.equal(sev(d,code),'warning',code+' while drafting');assert.equal(sev(r,code),'error',code+' in a review');}
});
test('each wrong value is an error and each other rule gives its code and severity',async()=>{
 const g=(over)=>fac('F','Electricity',0.233,'kWh',over?.f)+act('A','Shop',2,1000,'kWh',over?.a)+use('A','F');
 assert.deepEqual(codes(await run(undefined,base())),[]);
 const cases=[
  ['SBN-EMISSIONS-KIND','error',undefined,item('X','Other',{kind:'asset'})],
  ['SBN-EMISSIONS-LINK','error',undefined,base()+use('A','F',{kind:'causes'})],
  ['SBN-EMISSIONS-SCOPE','error',undefined,g({a:{scope:4}})],['SBN-EMISSIONS-SCOPE','error',undefined,g({a:{scope:'one'}})],
  ['SBN-EMISSIONS-AMOUNT','error',undefined,g({a:{amount:'lots'}})],['SBN-EMISSIONS-AMOUNT','error',undefined,g({a:{amount:-5}})],['SBN-EMISSIONS-AMOUNT','error',undefined,g({a:{amount:1.2345}})],
  ['SBN-EMISSIONS-FACTOR','error',undefined,g({f:{value:'high'}})],['SBN-EMISSIONS-FACTOR','error',undefined,g({f:{value:0.1234567}})],['SBN-EMISSIONS-FACTOR','error',undefined,g({f:{year:'recent'}})],['SBN-EMISSIONS-FACTOR','error',undefined,g({f:{year:25}})],
  ['SBN-EMISSIONS-NOFACTOR','warning',undefined,fac('F','Electricity',0.233,'kWh')+act('A','Shop',2,1000,'kWh')],
  ['SBN-EMISSIONS-MISMATCH','error',undefined,fac('F','Electricity',0.233,'kWh')+act('A','Shop',2,1000,'MWh')+use('A','F')],
  ['SBN-EMISSIONS-LINK','error',undefined,base()+use('F','A')],
  ['SBN-EMISSIONS-LINK','error',undefined,base()+fac('G','Gas',0.18,'kWh')+use('A','G')],
  ['SBN-EMISSIONS-PERIOD','error',{period_start:'2025-13-01'},base()],['SBN-EMISSIONS-PERIOD','error',{period_end:'tomorrow'},base()],['SBN-EMISSIONS-PERIOD','error',{period_start:'2025-12-31',period_end:'2025-01-01'},base()],
  ['SBN-EMISSIONS-DUPLICATE','warning',undefined,fac('F','Electricity',0.233,'kWh')+fac('G','ELECTRICITY',0.2,'kWh')],
  ['SBN-EMISSIONS-DUPLICATE','warning',undefined,base()+act('B','shop',1,5,'kWh')],
  ['SBN-EMISSIONS-LIMIT','error',undefined,Array.from({length:41},(_,i)=>act('A'+i,'Activity '+i,1,1,'kWh')).join('')],
  ['SBN-EMISSIONS-LIMIT','error',undefined,Array.from({length:21},(_,i)=>fac('F'+i,'Factor '+i,1,'kWh')).join('')],
  ['SBN-EMISSIONS-EMPTY','warning',undefined,''],
 ];
 for(const [code,severity,options,...parts] of cases){const r=await run(options,...parts),d=await draft(options,...parts);assert.ok(codes(r).includes(code),code+' '+JSON.stringify(r.diagnostics)+parts.join('').slice(-200));assert.equal(sev(r,code),severity,code);assert.equal(sev(d,code),severity,code+' while drafting');}
});
test('an activity with a unit that differs from its factor is not computed, not converted and not in the totals; case and spaces are ignored',()=>{
 const r=q.computeEmissions([fo('f','F',2,'kWh'),ao('a','A',1,5,'MWh'),ao('b','B',1,5,' KWH ')],[{key:'1',from:'a',to:'f'},{key:'2',from:'b',to:'f'}],O);
 assert.deepEqual(r.activities.map(a=>[a.computed,a.kgText]),[[false,'not computed'],[true,'10']]);assert.equal(r.totals[0].tText,'0.010');assert.equal(r.totals[0].computed,1);assert.equal(r.notComputed.length,1);
 assert.deepEqual(r.issues.map(i=>[i.code,i.key,i.error]),[['SBN-EMISSIONS-MISMATCH','a',true]]);
});
test('an activity with no factor is listed as no factor; one with an unreadable amount is listed as not computed',()=>{
 const r=q.computeEmissions([fo('f','F',2,'kWh'),ao('a','A',1,5,'kWh'),ao('b','B',2,'x','kWh')],[{key:'2',from:'b',to:'f'}],O);
 assert.deepEqual(r.activities.map(a=>a.factorText),['no factor','F1: 2 kg CO2e per kWh']);assert.deepEqual(r.notComputed,['A1 A: no factor','A2 B: the amount is not read']);
});
test('a second factor for one activity, a link from a factor and a link of another kind are errors and are not counted; the first factor is used',()=>{
 const r=q.computeEmissions([fo('f','F',2,'kWh'),fo('g','G',3,'kWh'),ao('a','A',1,5,'kWh')],[{key:'1',from:'a',to:'f'},{key:'2',from:'a',to:'g'},{key:'3',from:'f',to:'a'},{key:'4',from:'a',to:'g',kind:'causes'}],O);
 assert.deepEqual(r.activities[0].kgText,'10');assert.deepEqual(r.factors.map(f=>f.usedBy),[1,0]);assert.deepEqual(r.issues.filter(i=>i.code==='SBN-EMISSIONS-LINK').map(i=>[i.key,i.error]),[['2',true],['3',true],['4',true]]);assert.equal(r.notCounted.length,3);
});
test('an element inside another is an error, the over-limit elements are listed and not counted, and the scope of nothing valid has its own row only when it holds a computed value',()=>{
 const r=q.computeEmissions([{...ao('a','A',1,5,'kWh'),members:['b']},ao('b','B',1,1,'kWh')],[],O);assert.deepEqual(r.issues.filter(i=>i.code==='SBN-EMISSIONS-OUTSIDE').map(i=>[i.key,i.error]),[['b',true]]);assert.equal(r.activities.length,2);
 const many=q.computeEmissions(Array.from({length:42},(_,i)=>ao('a'+i,'A'+i,1,1,'kWh')),[],O);assert.equal(many.activities.length,40);assert.equal(many.notCounted.length,2);
 const s=q.computeEmissions([fo('f','F',2,'kWh'),ao('a','A',9,5,'kWh'),ao('b','B',1,5,'kWh')],[{key:'1',from:'a',to:'f'},{key:'2',from:'b',to:'f'}],O);
 assert.deepEqual(s.totals.map(t=>[t.label,t.activities,t.tText]),[['Scope 1',1,'0.010'],['Scope 2',0,'0.000'],['Scope 3',0,'0.000'],['No valid scope',1,'0.010'],['Total',2,'0.020']]);
});
test('no bundled factor, no conversion and no judgement in the module',()=>{
 const text=q.computeEmissions.toString();assert.ok(!text.match(/certif|benchmark|compliant|target|intensity/i));
 assert.equal(q.EMISSIONS_MAX_ACTIVITIES,40);assert.equal(q.EMISSIONS_MAX_FACTORS,20);
});
