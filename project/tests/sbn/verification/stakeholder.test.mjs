import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const output=process.env.SBN_BUILD_ROOT??resolve('.work/builds/sbn');
const load=name=>import(pathToFileURL(resolve(output,`sbn/packages/${name}/src/index.js`)));
const {createRuntime,createCompleteRuntimeOptions}=await load('runtime');
const q=await import(pathToFileURL(resolve(output,'sbn/packages/profiles/src/stakeholder.js')));
const example=readFileSync('website/examples/basics/220-stakeholder-map.sbnd','utf8');
const source=text=>({entry:'main.sbnd',files:[{id:'main.sbnd',text,revision:'1',encoding:'utf-8',writable:true}]});
async function verify(text,level='review'){const r=createRuntime(createCompleteRuntimeOptions());try{return await r.verifier.verifySources(source(text),{scope:{kind:'workarea'},purpose:'design',level});}finally{r.destroy();}}
const codes=r=>r.diagnostics.filter(d=>d.severity!=='info').map(d=>d.code);
const sev=(r,c)=>r.diagnostics.find(d=>d.code===c)?.severity;
const val=v=>typeof v==='string'?JSON.stringify(v):v;
const meta=(x,pad)=>Object.entries(x).filter(([,v])=>v!==undefined).map(([k,v])=>`${' '.repeat(pad)}metadata.x_stakeholder.${k} ${val(v)}`).join('\n');
const person=(id,title,x,y,extra={},pad=4)=>`${' '.repeat(pad)}element ${id} as object${title?' : '+title:''}\n${' '.repeat(pad+4)}with\n${meta({kind:'stakeholder',x,y,...extra},pad+8)}\n`;
const link=(a,b,type,extra={})=>`    connect ${a} to ${b} as assoc\n        with\n${meta({type,...extra},12)}\n`;
const view=(options,...parts)=>`version sbnd_v1.00\n\nview V as stakeholder.map@1\n    with\n        id "v"\n${options?`        projection\n            options\n${Object.entries(options).map(([k,v])=>`                ${k} ${val(v)}`).join('\n')}\n`:''}${parts.join('')}`;
const two=()=>person('A','Alpha',2,4)+person('B','Beta',4,2);
const run=(options,...parts)=>verify(view(options,...parts),'review'),draft=(options,...parts)=>verify(view(options,...parts),'semantic');
const mk=(key,title,x,y,extra={})=>({key,title,kind:'stakeholder',x,y,...extra});
test('the example verifies with no diagnostic',async()=>{const r=await verify(example);assert.equal(r.outcome,'valid',JSON.stringify(r.diagnostics));assert.deepEqual(codes(r),[]);});
test('the worked record: values as hundredths, places, links and numbering',()=>{
 const r=q.computeStakeholders([mk('a','Council',5,4),mk('b','Residents',4,2),mk('c','Developer',3,5)],[{key:'1',from:'c',to:'a',type:'applies to',direction:'directed'},{key:'2',from:'a',to:'c',type:'decides on',direction:'directed'},{key:'3',from:'b',to:'a',type:'writes to'}],{});
 assert.equal(q.stakeholderCaption(r.stakeholders.length,r.relations.length),'3 stakeholders, 3 relationships');
 assert.deepEqual(r.stakeholders.map(s=>[s.number,s.x,s.y,s.links,s.xText,s.yText]),[[1,500,400,3,'5','4'],[2,400,200,1,'4','2'],[3,300,500,2,'3','5']]);
 assert.deepEqual(r.relations.map(x=>[x.number,x.from,x.to,x.directed,x.slot,x.lines]),[[1,2,0,true,0,2],[2,0,2,true,1,2],[3,1,0,false,0,1]]);
 assert.deepEqual([r.xName,r.yName,r.min,r.max],['interest','influence',1,5]);assert.deepEqual(r.issues,[]);
});
test('values are exact hundredths and a scale is whole numbers',()=>{
 assert.equal(q.stakeholderValue('3.50'),350);assert.equal(q.stakeholderValue(2.25),225);assert.equal(q.stakeholderValue(' -3 '),-300);
 for(const bad of ['high','2,5','1.234','',undefined,NaN,1234567,'1e2'])assert.equal(q.stakeholderValue(bad),undefined,String(bad));
 assert.equal(q.stakeholderFormat(350),'3.5');assert.equal(q.stakeholderFormat(-50),'-0.5');assert.equal(q.stakeholderFormat(400),'4');
 assert.equal(q.stakeholderWhole(' 7 '),7);assert.equal(q.stakeholderWhole('2.5'),undefined);assert.equal(q.stakeholderWhole(12345),undefined);
 const r=q.computeStakeholders([mk('a','A',3,3),mk('b','B',3,3),mk('c','C',3,3),mk('d','D',4,4)],[],{});
 assert.deepEqual(r.stakeholders.map(s=>[s.slot,s.sharing]),[[0,3],[1,3],[2,3],[0,1]]);
 const o=q.computeStakeholders([mk('a','A',0,3)],[],{scale_min:0,scale_max:10});assert.deepEqual([o.min,o.max,o.issues.length],[0,10,0]);
 for(const opt of [{scale_min:'low'},{scale_min:6,scale_max:3},{scale_min:0,scale_max:20},{scale_max:'x'}]){const s=q.computeStakeholders([],[],opt);assert.deepEqual([s.min,s.max],[1,5]);assert.ok(s.issues.some(i=>i.code==='SBN-STAKEHOLDER-SCALE'&&i.error),JSON.stringify(opt));}
});
test('a missing value is a warning while drafting and an error in a review; a wrong value is an error in both',async()=>{
 const cases=[
  ['SBN-STAKEHOLDER-NAME',person('A',undefined,2,4)],
  ['SBN-STAKEHOLDER-VALUE',person('A','Alpha',undefined,4)],
  ['SBN-STAKEHOLDER-VALUE',person('A','Alpha',2,undefined)],
  ['SBN-STAKEHOLDER-TYPE',two()+link('A','B',undefined)],
 ];
 for(const [code,...parts] of cases){const d=await draft(undefined,...parts),r=await run(undefined,...parts);assert.ok(codes(d).includes(code),code+' '+JSON.stringify(d.diagnostics));assert.equal(sev(d,code),'warning',code+' while drafting');assert.equal(sev(r,code),'error',code+' in a review');}
});
test('each wrong value is an error and each other rule gives its code and severity',async()=>{
 assert.deepEqual(codes(await run(undefined,two()+link('A','B','works with',{direction:'directed'}))),[]);
 const cases=[
  ['SBN-STAKEHOLDER-KIND','error',undefined,person('A','Alpha',2,4,{kind:'group'})],
  ['SBN-STAKEHOLDER-KIND','error',undefined,two()+link('A','B','knows',{kind:'link'})],
  ['SBN-STAKEHOLDER-VALUE','error',undefined,person('A','Alpha','high',4)],
  ['SBN-STAKEHOLDER-VALUE','error',undefined,person('A','Alpha',1.234,4)],
  ['SBN-STAKEHOLDER-VALUE','error',undefined,person('A','Alpha',7,4)],
  ['SBN-STAKEHOLDER-VALUE','error',{scale_min:0,scale_max:3},person('A','Alpha',4,2)],
  ['SBN-STAKEHOLDER-SCALE','error',{scale_min:'low'},two()],
  ['SBN-STAKEHOLDER-SCALE','error',{scale_min:6,scale_max:3},two()],
  ['SBN-STAKEHOLDER-SCALE','error',{scale_min:0,scale_max:20},two()],
  ['SBN-STAKEHOLDER-AXIS','warning',{x_axis:'Interest',y_axis:'interest'},two()],
  ['SBN-STAKEHOLDER-DUPLICATE','warning',undefined,person('A','Alpha',2,4)+person('B','ALPHA',4,2)],
  ['SBN-STAKEHOLDER-DUPLICATE','warning',undefined,two()+link('A','B','reports to',{direction:'directed'})+link('A','B','Reports To',{direction:'directed'})],
  ['SBN-STAKEHOLDER-RELATION','error',undefined,two()+link('A','A','reports to itself')],
  ['SBN-STAKEHOLDER-DIRECTION','error',undefined,two()+link('A','B','informs',{direction:'one-way'})],
  ['SBN-STAKEHOLDER-LIMIT','warning',undefined,two()+link('A','B','a')+link('A','B','b')+link('A','B','c')+link('A','B','d')],
  ['SBN-STAKEHOLDER-EMPTY','warning',undefined,''],
 ];
 for(const [code,severity,options,...parts] of cases){const r=await run(options,...parts),d=await draft(options,...parts);assert.ok(codes(r).includes(code),code+' '+JSON.stringify(r.diagnostics)+parts.join('').slice(-200));assert.equal(sev(r,code),severity,code);assert.equal(sev(d,code),severity,code+' while drafting');}
});
test('a relationship with an end that is not a stakeholder is an error and is not counted',()=>{
 const r=q.computeStakeholders([mk('a','A',2,4),mk('b','B',4,2)],[{key:'1',from:'a',to:'zzz',type:'x'},{key:'2',from:'a',to:'b',type:'y'}],{});
 assert.deepEqual(r.relations.map(x=>x.key),['2']);assert.deepEqual(r.issues.filter(i=>i.code==='SBN-STAKEHOLDER-RELATION').map(i=>[i.key,i.error]),[['1',true]]);assert.equal(r.notDrawn.length,1);
});
test('a stakeholder written inside a stakeholder is an error and the inner one is still counted',()=>{
 const r=q.computeStakeholders([{...mk('a','A',2,4),members:['b']},mk('b','B',4,2)],[],{});
 assert.deepEqual(r.issues.filter(i=>i.code==='SBN-STAKEHOLDER-OUTSIDE').map(i=>[i.key,i.error]),[['b',true]]);assert.equal(r.stakeholders.length,2);
});
test('a fourth relationship between one pair is in the table and has no line',()=>{
 const r=q.computeStakeholders([mk('a','A',2,4),mk('b','B',4,2)],['a','b','c','d'].map((t,i)=>({key:'r'+i,from:i%2?'b':'a',to:i%2?'a':'b',type:t})),{});
 assert.deepEqual(r.relations.map(x=>[x.slot,x.lines]),[[0,3],[1,3],[2,3],[-1,-1]]);
});
test('no diagnostic about where a stakeholder stands, and nothing is inferred or scored',async()=>{
 const r=await run(undefined,person('A','Alpha',5,5,{concerns:'Wants it stopped'})+person('B','Beta',5,5)+person('C','Gamma',1,1));assert.deepEqual(codes(r),[]);
 assert.ok(!q.computeStakeholders.toString().match(/attitude|support|resist|score|priority|manage closely/i));
});
