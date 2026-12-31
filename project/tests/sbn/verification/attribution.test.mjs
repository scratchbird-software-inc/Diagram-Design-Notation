import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const output=process.env.SBN_BUILD_ROOT??resolve('.work/builds/sbn');
const load=name=>import(pathToFileURL(resolve(output,`sbn/packages/${name}/src/index.js`)));
const {createRuntime,createCompleteRuntimeOptions}=await load('runtime');
const q=await import(pathToFileURL(resolve(output,'sbn/packages/profiles/src/attribution.js')));
const example=readFileSync('website/examples/basics/208-attribution-record.sbnd','utf8');
const source=text=>({entry:'main.sbnd',files:[{id:'main.sbnd',text,revision:'1',encoding:'utf-8',writable:true}]});
async function verify(text,level='review'){const r=createRuntime(createCompleteRuntimeOptions());try{return await r.verifier.verifySources(source(text),{scope:{kind:'workarea'},purpose:'design',level});}finally{r.destroy();}}
const codes=r=>r.diagnostics.filter(d=>d.severity!=='info').map(d=>d.code);
const sev=(r,c)=>r.diagnostics.find(d=>d.code===c)?.severity;
const val=v=>typeof v==='string'?JSON.stringify(v):v;
const meta=(x,pad=12)=>Object.entries(x).filter(([,v])=>v!==undefined).map(([k,v])=>`${' '.repeat(pad)}metadata.x_attribution.${k} ${val(v)}`).join('\n');
const tc=(id,m)=>`        element ${id} as object\n            with\n${meta({kind:'touch',...m},16)}\n`;
const jr=(id,title,m,...ts)=>`    element ${id} as container : ${title}\n        with\n${meta({kind:'journey',...m})}\n${ts.join('')}`;
const view=(o,...parts)=>`version sbnd_v1.00\n\nview V as attribution.record@1\n    with\n        id "v"\n${Object.keys(o).length?`        projection\n            options\n${Object.entries(o).map(([k,v])=>`                ${k} ${val(v)}`).join('\n')}\n`:''}${parts.join('')}`;
const ok=jr('J','Order',{value:100},tc('A',{channel:'Email',day:1}),tc('B',{channel:'Search',day:0}));
const run=(o,...parts)=>verify(view(o,...parts),'review'),draft=(o,...parts)=>verify(view(o,...parts),'semantic');
const near=(a,b)=>Math.abs(a-b)<1e-9;
const touches=days=>days.map(day=>({day}));
test('the example verifies with no diagnostic',async()=>{const r=await verify(example);assert.equal(r.outcome,'valid',JSON.stringify(r.diagnostics));assert.deepEqual(codes(r),[]);});
test('the five models share a journey as the rules say',()=>{
 const t=touches([10,6,1]),s=(m,x=t,f,l,h)=>q.attributionShares(m,x,f,l,h);
 assert.deepEqual(s('first'),[1,0,0]);assert.deepEqual(s('last'),[0,0,1]);assert.deepEqual(s('linear').map(v=>+v.toFixed(6)),[.333333,.333333,.333333]);
 assert.deepEqual(s('position',t,40,30).map(v=>+v.toFixed(6)),[.4,.3,.3]);
 assert.deepEqual(s('position',touches([0,0,0,0]),40,20).map(v=>+v.toFixed(6)),[.4,.2,.2,.2]);
 assert.deepEqual(s('position',touches([3]),40,30),[1],'one touch gets all');
 assert.deepEqual(s('position',touches([3,0]),40,30).map(v=>+v.toFixed(6)),[.571429,.428571],'two touches: the weights are scaled to sum to 100');
 assert.deepEqual(s('position',touches([3,0]),0,0),[.5,.5]);
 const d=s('decay',touches([7,0]),0,0,7);assert.ok(near(d[0],1/3)&&near(d[1],2/3),'a touch 7 days earlier has half the weight at a half-life of 7');
 const e=s('decay',touches([14,7,0]),0,0,7);assert.ok(near(e[0],1/7)&&near(e[1],2/7)&&near(e[2],4/7));
 assert.equal(s('decay',[{day:undefined},{day:1}],0,0,7),undefined);
});
test('the credit table of the example: exact numbers',()=>{
 const J=[['Order 1001',120,[['Display ad',10],['Email',6],['Paid search',1]]],['Order 1002',80,[['Social',12],['Social',5],['Email',2],['Direct',0]]],['Order 1003',200,[['Paid search',3]]],['Order 1004',150,[['Referral',20],['Display ad',14],['Paid search',8],['Email',4],['Direct',0]]],['Order 1005',60,[['Email',2],['Direct',0]]]];
 const js=J.map(([title,value,ts],i)=>({key:'j'+i,title,kind:'journey',value,members:ts.map((_,k)=>`t${i}_${k}`)})),os=J.flatMap(([,,ts],i)=>ts.map(([channel,day],k)=>({key:`t${i}_${k}`,title:'',kind:'touch',channel,day,members:[]})));
 const r=q.computeAttribution(js,os,{models:'first, last, linear, position, decay',first:40,last:30,halfLife:7});
 assert.deepEqual(r.channels,['Display ad','Email','Paid search','Social','Direct','Referral']);
 const col=m=>r.columns.find(c=>c.model===m),text=m=>col(m).credit.map(v=>q.attributionNumber(v));
 assert.deepEqual(text('first'),['120','60','200','80','0','150']);
 assert.deepEqual(text('last'),['0','0','320','0','290','0']);
 assert.deepEqual(text('linear'),['70','120','270','40','80','30']);
 assert.deepEqual(text('position'),['63','97.29','251','44','94.71','60']);
 // The decay column from the formula, written independently: weight 2^(-day/7), share = weight / sum, credit = share x value.
 const want=new Map();for(const [,value,ts] of J){const w=ts.map(([,d])=>Math.pow(2,-d/7)),sum=w.reduce((a,b)=>a+b,0);ts.forEach(([c],k)=>want.set(c,(want.get(c)??0)+w[k]/sum*value));}
 r.channels.forEach((c,i)=>assert.ok(near(col('decay').credit[i],want.get(c)),c));
 assert.deepEqual(text('decay'),['39.29','127.41','286.44','26.75','121.89','8.24']);
 for(const c of r.columns){assert.equal(q.attributionNumber(c.total),'610');assert.equal(c.counted,5);assert.ok(near(c.credit.reduce((a,b)=>a+b,0),610));}
 assert.deepEqual(col('linear').credit.map(v=>q.attributionPercent(v,610)),[11,20,44,7,13,5]);
 assert.equal(q.attributionCaption(r.journeys.length,r.touches,r.models.length),'5 journeys, 15 touches, 5 models');
 assert.deepEqual(r.issues,[]);
});
test('a channel touched twice in one journey adds both credits, channel names are exact text',()=>{
 const r=q.computeAttribution([{key:'j',title:'J',kind:'journey',value:90,members:['a','b','c']}],[{key:'a',title:'',channel:'Email',members:[]},{key:'b',title:'',channel:'email',members:[]},{key:'c',title:'',channel:'Email',members:[]}],{models:'linear'});
 assert.deepEqual(r.channels,['Email','email']);assert.deepEqual(r.columns[0].credit.map(v=>q.attributionNumber(v)),['60','30']);
 assert.deepEqual(r.issues.map(i=>i.code),['SBN-ATTRIBUTION-CHANNEL']);
});
test('percent and number rounding: a half rounds up, two decimals, no trailing zeros',()=>{
 assert.deepEqual([[1,8],[1,3],[2,3],[0,5],[5,0]].map(([n,s])=>q.attributionPercent(n,s)),[13,33,67,0,undefined]);
 assert.deepEqual([33.333333,66.666666,40,0.005,1.004,12.5].map(q.attributionNumber),['33.33','66.67','40','0.01','1','12.5']);
 assert.deepEqual([[1,1,1],[0,0,0],[2,5,3]].map(([a,b,c])=>q.attributionCaption(a,b,c)),['1 journey, 1 touch, 1 model','0 journeys, 0 touches, 0 models','2 journeys, 5 touches, 3 models']);
});
test('a journey with value, default 1 when not written, and a journey with no touch gives no credit',()=>{
 const r=q.computeAttribution([{key:'j',title:'J',kind:'journey',members:['a']},{key:'k',title:'K',kind:'journey',value:50,members:[]}],[{key:'a',title:'',channel:'Email',members:[]}],{models:'first'});
 assert.equal(r.journeys[0].value,1);assert.equal(r.journeys[0].isDefault,true);assert.equal(r.columns[0].total,1);assert.equal(r.columns[0].counted,1);
});
test('a missing value is a warning while drafting and an error in a review; a wrong value is an error in both',async()=>{
 const cases=[
  ['SBN-ATTRIBUTION-MODELS',{},ok],
  ['SBN-ATTRIBUTION-WEIGHTS',{attribution_models:'position'},ok],
  ['SBN-ATTRIBUTION-WEIGHTS',{attribution_models:'position',position_first:40},ok],
  ['SBN-ATTRIBUTION-HALFLIFE',{attribution_models:'decay'},ok],
  ['SBN-ATTRIBUTION-DAY',{attribution_models:'decay',decay_half_life:7},jr('J','Order',{value:100},tc('A',{channel:'Email'}))],
  ['SBN-ATTRIBUTION-CHANNEL',{attribution_models:'first'},jr('J','Order',{value:100},tc('A',{day:1}))],
 ];
 for(const [code,o,text] of cases){const d=await draft(o,text),r=await run(o,text);assert.ok(codes(d).includes(code),code+' '+JSON.stringify(d.diagnostics));assert.equal(sev(d,code),'warning',code+' while drafting');assert.equal(sev(r,code),'error',code+' in a review');}
});
test('each wrong value is an error and each other rule gives its code and severity',async()=>{
 const m={attribution_models:'first'};
 assert.deepEqual(codes(await run(m,ok)),[]);
 const cases=[
  ['SBN-ATTRIBUTION-MODELS','error',{attribution_models:'first, middle'},ok],
  ['SBN-ATTRIBUTION-MODELS','error',{attribution_models:'first, first'},ok],
  ['SBN-ATTRIBUTION-MODELS','error',{attribution_models:'First'},ok],
  ['SBN-ATTRIBUTION-WEIGHTS','error',{attribution_models:'position',position_first:120,position_last:10},ok],
  ['SBN-ATTRIBUTION-WEIGHTS','error',{attribution_models:'position',position_first:70,position_last:40},ok],
  ['SBN-ATTRIBUTION-WEIGHTS','error',{attribution_models:'position',position_first:'many',position_last:10},ok],
  ['SBN-ATTRIBUTION-HALFLIFE','error',{attribution_models:'decay',decay_half_life:0},ok],
  ['SBN-ATTRIBUTION-HALFLIFE','error',{attribution_models:'decay',decay_half_life:'weekly'},ok],
  ['SBN-ATTRIBUTION-DAY','error',m,jr('J','Order',{value:100},tc('A',{channel:'Email',day:-1}))],
  ['SBN-ATTRIBUTION-DAY','error',m,jr('J','Order',{value:100},tc('A',{channel:'Email',day:'soon'}))],
  ['SBN-ATTRIBUTION-VALUE','error',m,jr('J','Order',{value:-5},tc('A',{channel:'Email'}))],
  ['SBN-ATTRIBUTION-VALUE','error',m,jr('J','Order',{value:'big'},tc('A',{channel:'Email'}))],
  ['SBN-ATTRIBUTION-CHANNEL','warning',m,jr('J','Order',{value:100},tc('A',{channel:'Email'}),tc('B',{channel:'email'}))],
  ['SBN-ATTRIBUTION-KIND','error',m,jr('J','Order',{value:100,kind:'trip'},tc('A',{channel:'Email'}))],
  ['SBN-ATTRIBUTION-KIND','error',m,jr('J','Order',{value:100},tc('A',{channel:'Email',kind:'visit'}))],
  ['SBN-ATTRIBUTION-DUPLICATE','warning',m,jr('J','Order',{value:1},tc('A',{channel:'Email'}))+jr('K',' order',{value:1},tc('B',{channel:'Email'}))],
  ['SBN-ATTRIBUTION-EMPTY','warning',m,jr('J','Order',{value:100})],
 ];
 for(const [code,severity,o,...parts] of cases){const r=await run(o,...parts),d=await draft(o,...parts);assert.ok(codes(r).includes(code),code+' '+JSON.stringify(r.diagnostics));assert.equal(sev(r,code),severity,code);assert.equal(sev(d,code),severity,code+' while drafting');}
 const none=await verify(view(m),'review');assert.ok(codes(none).includes('SBN-ATTRIBUTION-EMPTY'));
});
test('a touch outside every journey, a journey in a journey and an object in an object are reported',async()=>{
 const m={attribution_models:'first'};
 const lost=`    element Lost as object\n        with\n${meta({kind:'touch',channel:'Email'})}\n`;
 assert.ok(codes(await run(m,ok,lost)).includes('SBN-ATTRIBUTION-OUTSIDE'));
 const nested=`    element J as container : Outer\n        with\n${meta({kind:'journey',value:1})}\n        element K as container : Inner\n            with\n${meta({kind:'journey',value:1},16)}\n`;
 assert.ok(codes(await run(m,nested)).includes('SBN-ATTRIBUTION-OUTSIDE'));
 // The source syntax cannot nest an object in an object; a member list can (the conformance case attribution-in-touch), so the check is made on the module.
 const r=q.computeAttribution([{key:'j',title:'J',kind:'journey',value:1,members:['a']}],[{key:'a',title:'',channel:'Email',members:['b']},{key:'b',title:'',channel:'Search',members:[]}],{models:'first'});
 assert.deepEqual(r.issues.filter(i=>i.code==='SBN-ATTRIBUTION-OUTSIDE').map(i=>[i.key,i.error]),[['b',true]]);
});
test('there is no diagnostic about sample size, model choice or a dominant channel',async()=>{
 const r=await run({attribution_models:'first, last, linear'},ok);
 assert.deepEqual(codes(r),[]);
 assert.ok(!q.computeAttribution.toString().match(/dominant|recommend|best/i));
});
