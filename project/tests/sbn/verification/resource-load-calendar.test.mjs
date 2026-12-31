import test from 'node:test';
import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';

// resource.load@1, the options count and calendar and the resource fields days_off and weekdays (RESOURCE-LOAD-RULES.md, "Counting by share" and
// "Calendars"; rendering-resource-load.md, sections 11 and 12). The model below is written from those texts, not from the code: it derives the
// buckets, the capacity of each bucket and every load by its own arithmetic, and the drawn numbers must be the ones it computes.
const output=process.env.SBN_BUILD_ROOT??resolve('.work/builds/sbn');
const load=name=>import(pathToFileURL(resolve(output,`sbn/packages/${name}/src/index.js`)));
const {createRuntime,createCompleteRuntimeOptions}=await load('runtime');
const {createCompletePresentationPack}=await load('presentation');
const {getProfile}=await load('profiles');
const source=text=>({entry:'main.sbnd',files:[{id:'main.sbnd',text,revision:'1',encoding:'utf-8',writable:true}]});
const context={checkpoint:async()=>{}};
async function verify(text,level='review'){const r=createRuntime(createCompleteRuntimeOptions());try{return await r.verifier.verifySources(source(text),{scope:{kind:'workarea'},purpose:'design',level});}finally{r.destroy();}}
async function scene(text){
 const runtime=createRuntime(createCompleteRuntimeOptions());
 try{
  await runtime.open(source(text));
  const snapshot=runtime.snapshot(),definition=createCompletePresentationPack().registrations.projections.find(p=>p.id===getProfile('resource.load@1').projection);
  const input={snapshot,scope:{kind:'view',target:{file:'main.sbnd',id:'load'}},resolvedProperties:{},fontGeneration:'f',styleGeneration:'s'};
  const requests=await definition.measure(input,context);
  return await definition.project(input,{revision:snapshot.revision,versions:snapshot.versions,fingerprint:snapshot.semanticFingerprint,fontGeneration:'f',coverage:snapshot.coverage,measurements:Object.fromEntries(requests.map(r=>[r.id,{width:r.text.length*9}]))},context);
 }finally{runtime.destroy();}
}
const runs=s=>s.upsert.flatMap(i=>(i.primitives??[]).filter(p=>p.kind==='text').flatMap(p=>p.runs));
const diagnostics=report=>report.diagnostics.filter(d=>d.severity!=='info');
const codes=report=>diagnostics(report).map(d=>d.code);

// ---- the text of a file: a resource is an element with its assignments written indented under it
const list=(name,items,pad)=>items===undefined?'':`${pad}${name}\n${items.map(v=>`${pad}    item ${typeof v==='string'?JSON.stringify(v):v}\n`).join('')}`;
const assignmentText=a=>`        element "${a.title}"\n            with\n                metadata\n                    x_load\n                        from "${a.from}"\n                        to "${a.to}"\n                        amount ${a.amount}\n`;
const resourceText=(r,i)=>`    element "Resource ${i}" as container\n        with\n            metadata\n                x_load\n                    capacity ${r.capacity}\n`+list('days_off',r.daysOff,'                    ')+list('weekdays',r.weekdays,'                    ')+r.assignments.map(assignmentText).join('');
const file=(resources,options={})=>`version sbnd_v1.00\n\nview "load" as "resource.load@1"\n    with\n        id "load"\n        projection\n            options\n${Object.entries(options).map(([k,v])=>`                ${k} ${JSON.stringify(v)}\n`).join('')}${resources.map((r,i)=>resourceText({...r,assignments:r.assignments.map((a,j)=>({title:'Job '+j,...a}))},i)).join('')}`;

// ---- the model, from the rules
const DAY=86400000, day=t=>{const m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(t);return Math.round(Date.UTC(+m[1],+m[2]-1,+m[3])/DAY);};
const weekday=d=>(((d+3)%7)+7)%7+1;                                   // 1 Monday .. 7 Sunday; 1970-01-01 was a Thursday
const monday=d=>d-(weekday(d)-1);
const monthOf=d=>{const t=new Date(d*DAY);return [t.getUTCFullYear(),t.getUTCMonth()];};
const firstOfMonth=d=>{const [y,m]=monthOf(d);return Math.round(Date.UTC(y,m,1)/DAY);};
const firstOfNext=d=>{const [y,m]=monthOf(d);return Math.round(Date.UTC(y,m+1,1)/DAY);};
const units=h=>{const r=h%100;return r===0?String(Math.floor(h/100)):`${Math.floor(h/100)}.${String(r).padStart(2,'0').replace(/0$/,'')}`;};
const half=(num,den)=>{ // num / den to the nearest whole number, half up, with whole-number arithmetic only
 let q=0;while((q+1)*den*2<=num*2+den)q++;return q;};
function model(resource,{bucket='week',count='full',calendar='none'}={}){
 const spans=resource.assignments.map(a=>({from:day(a.from),to:day(a.to),amount:Math.round(a.amount*100)}));
 const first=Math.min(...spans.map(a=>a.from)),last=Math.max(...spans.map(a=>a.to));
 const start=d=>bucket==='day'?d:bucket==='week'?monday(d):firstOfMonth(d),next=s=>bucket==='day'?s+1:bucket==='week'?s+7:firstOfNext(s);
 const buckets=[];for(let s=start(first);s<=last;s=next(s))buckets.push([s,next(s)-1]);
 const weekdays=resource.weekdays??[1,2,3,4,5],off=(resource.daysOff??[]).flatMap(e=>{const [a,b]=e.split('/');const from=day(a),to=b?day(b):from+1;const out=[];for(let d=from;d<to;d++)out.push(d);return out;});
 const business=calendar==='business';
 const counts=d=>!business||(weekdays.includes(weekday(d))&&!off.includes(d));
 const inWeek=d=>weekdays.includes(weekday(d));
 const capacity=Math.round(resource.capacity*100);
 const caps=buckets.map(([s,e])=>{if(!business)return capacity;let D=0,W=0;for(let d=s;d<=e;d++){if(inWeek(d)){D++;if(counts(d))W++;}}return D?half(capacity*W,D):0;});
 const loads=buckets.map(()=>0);
 for(const a of spans){
  let n=0;for(let d=a.from;d<=a.to;d++)if(counts(d))n++;
  if(!n)continue;
  buckets.forEach(([s,e],i)=>{let k=0;for(let d=Math.max(s,a.from);d<=Math.min(e,a.to);d++)if(counts(d))k++;if(k)loads[i]+=count==='prorate'?half(a.amount*k,n):a.amount;});
 }
 return {buckets,caps,loads,empty:buckets.map(([s,e])=>{if(!business)return false;for(let d=s;d<=e;d++)if(counts(d))return false;return true;})};
}
// What the picture draws for the model: for each bucket, the load text (size 11, at the middle of the column), the capacity text `/N` (size 9) on a calendar when it is reduced.
function drawn(s,count){
 const PX=20+200+8,BW=count.bucket==='month'?60:44,r=runs(s);
 return count.buckets.map((_,i)=>{const cx=PX+i*BW+BW/2;return {load:r.filter(t=>t.x===cx&&t.style['font-size']===11).map(t=>t.text),cap:r.filter(t=>t.x===cx&&t.style['font-size']===9).map(t=>t.text)};});
}
function check(s,resource,options){
 const m=model(resource,options),d=drawn(s,{bucket:options.bucket??'week',buckets:m.buckets});
 m.buckets.forEach((_,i)=>{
  assert.deepEqual(d[i].load,[units(m.loads[i])],`load of bucket ${i}`);
  const reduced=options.calendar==='business'&&m.caps[i]!==Math.round(resource.capacity*100);
  assert.deepEqual(d[i].cap,reduced?['/'+units(m.caps[i])]:[],`capacity of bucket ${i}`);
 });
 return m;
}
const AUDIT=[{title:'Audit',from:'2026-03-05',to:'2026-03-10',amount:20}];
const one=(extra={},assignments=AUDIT)=>({capacity:40,assignments,...extra});

test('prorate shares the amount over the days of the span: 20 over six days is 13.33 and 6.67',async()=>{
 const o={count:'prorate'},m=check(await scene(file([one()],o)),one(),o);
 assert.deepEqual(m.loads,[1333,667]);
});
test('without count, and with count full, the loads are whole and the pictures are the same',async()=>{
 const plain=await scene(file([one()])),full=await scene(file([one()],{count:'full',calendar:'none'}));
 assert.deepEqual(check(plain,one(),{}).loads,[2000,2000]);
 assert.deepEqual(JSON.stringify(full.upsert),JSON.stringify(plain.upsert));
});
test('each share is rounded on its own: ten over three equal weeks is 3.33 three times',async()=>{
 const r=one({},[{from:'2026-03-02',to:'2026-03-22',amount:10}]),m=check(await scene(file([r],{count:'prorate'})),r,{count:'prorate'});
 assert.deepEqual(m.loads,[333,333,333]);
});
test('the share is of the whole dated span: the days a range cuts off count nowhere',async()=>{
 const r=one({},[{from:'2026-03-02',to:'2026-03-27',amount:40}]),o={count:'prorate',range_start:'2026-03-09',range_end:'2026-03-20'};
 const t=runs(await scene(file([r],o))).map(x=>x.text);
 assert.ok(t.includes('10.77')&&t.includes('7.69'));          // 7 days of 26, then 5 days of 26; the other 14 days are cut off
});
test('a calendar cuts the capacity of a bucket by its working days, and a load over it is over capacity',async()=>{
 const r=one({daysOff:['2026-03-04','2026-03-23/2026-03-25']},[{from:'2026-03-02',to:'2026-03-13',amount:40},{from:'2026-03-23',to:'2026-03-27',amount:40}]),o={calendar:'business'};
 const m=check(await scene(file([r],o)),r,o);
 assert.deepEqual(m.caps,[3200,4000,4000,2400]);                  // 4 of 5 days, 5 of 5, 5 of 5, 3 of 5 (the range ends before the 25th)
 const report=await verify(file([r],o));
 assert.equal(report.outcome,'valid');
 assert.deepEqual(codes(report),['SBN-LOAD-OVER','SBN-LOAD-OVER']);
 assert.match(diagnostics(report)[0].message,/booked 40 against a capacity of 32 hours? in the week bucket starting 2026-03-02|booked 40 against a capacity of 32 in the week bucket starting 2026-03-02/);
 assert.match(diagnostics(report)[1].message,/capacity of 24 /);
});
test('a day off range does not include its last date',async()=>{
 const o={calendar:'business',bucket:'day'},r=one({daysOff:['2026-03-03/2026-03-05']},[{from:'2026-03-02',to:'2026-03-06',amount:8}]);
 const m=check(await scene(file([{...r,capacity:8}],o)),{...r,capacity:8},o);
 assert.deepEqual(m.loads,[800,0,0,800,800]);                     // the 3rd and 4th are off, the 5th is a working day
});
test('on a calendar prorate counts working days only: 20 over Thursday, Friday, Monday, Tuesday is 10 and 10',async()=>{
 const o={calendar:'business',count:'prorate'},m=check(await scene(file([one()],o)),one(),o);
 assert.deepEqual(m.loads,[1000,1000]);
});
test('day buckets: a weekend and a day off have capacity 0, are tinted and carry no load',async()=>{
 const o={calendar:'business',bucket:'day'},r={capacity:8,daysOff:['2026-03-04'],assignments:[{from:'2026-03-02',to:'2026-03-08',amount:8}]};
 const s=await scene(file([r],o)),m=check(s,r,o);
 assert.deepEqual(m.loads,[800,800,0,800,800,0,0]);
 assert.deepEqual(m.empty,[false,false,true,false,false,true,true]);
 assert.equal(JSON.stringify(s.upsert).split('#64748b').length-1,3+1);   // three tinted cells and the swatch of the key
 assert.ok(runs(s).some(t=>t.text==='no working day'));
 assert.equal(runs(s).filter(t=>t.text==='/0').length,3);
});
test('months: one day off in a month of 22 working days is 21/22 of the capacity, 152.73 of 160',async()=>{
 const o={calendar:'business',bucket:'month'},r={capacity:160,daysOff:['2026-03-04'],assignments:[{from:'2026-02-02',to:'2026-03-31',amount:160}]};
 const m=check(await scene(file([r],o)),r,o);
 assert.deepEqual(m.caps,[16000,15273]);
});
test('weekdays choose the working days of one resource: Tuesday to Saturday',async()=>{
 const o={calendar:'business',bucket:'day'},r={capacity:8,weekdays:[2,3,4,5,6],assignments:[{from:'2026-03-02',to:'2026-03-08',amount:8}]};
 const m=check(await scene(file([r],o)),r,o);
 assert.deepEqual(m.loads,[0,800,800,800,800,800,0]);
});
test('an assignment with no working day counts nowhere, with a warning',async()=>{
 const r=one({},[{from:'2026-03-02',to:'2026-03-13',amount:20},{title:'Weekend work',from:'2026-03-07',to:'2026-03-08',amount:10}]),o={calendar:'business'};
 const text=file([r],o),m=check(await scene(text),r,o);
 assert.deepEqual(m.loads,[2000,2000]);
 const report=await verify(text);
 assert.equal(report.outcome,'valid');assert.deepEqual(codes(report),['SBN-LOAD-RANGE']);
 assert.match(diagnostics(report)[0].message,/Weekend work: no working day/);
});
test('without calendar business, days_off and weekdays are ignored with a note and no error',async()=>{
 const r=one({daysOff:['2026-03-04'],weekdays:[1]});
 const report=await verify(file([r]));
 assert.equal(report.outcome,'valid');assert.deepEqual(codes(report),['SBN-LOAD-RANGE']);
 assert.match(diagnostics(report)[0].message,/ignored/);
 // even a wrong entry is not checked while they are ignored
 assert.equal((await verify(file([one({daysOff:['Wednesday'],weekdays:[9]})]))).outcome,'valid');
 assert.deepEqual(check(await scene(file([r])),r,{}).loads,[2000,2000]);
});
test('a wrong count, calendar, days_off or weekdays is an error and the default is used',async()=>{
 for(const [options,extra] of [[{count:'half'},{}],[{calendar:'weekly'},{}],[{calendar:'business'},{daysOff:['2026-03-04','Wednesday']}],[{calendar:'business'},{daysOff:['2026-03-05/2026-03-05']}],[{calendar:'business'},{daysOff:['2026-02-30']}],[{calendar:'business'},{weekdays:[1,1]}],[{calendar:'business'},{weekdays:[0,2]}]]){
  const report=await verify(file([one(extra)],options));
  assert.equal(report.outcome,'invalid',JSON.stringify([options,extra]));assert.ok(codes(report).includes('SBN-LOAD-DATES'),JSON.stringify([options,extra]));
 }
 // the default is used: a wrong days_off is ignored, so the capacity is whole
 const r=one({daysOff:['Wednesday']});
 const t=runs(await scene(file([r],{calendar:'business'}))).filter(x=>x.style['font-size']===9);
 assert.deepEqual(t,[]);
});
test('a load within the capacity is not marked, and a load equal to the reduced capacity is within it',async()=>{
 const r=one({daysOff:['2026-03-04']},[{from:'2026-03-02',to:'2026-03-06',amount:32}]);
 const report=await verify(file([r],{calendar:'business'}));
 assert.deepEqual(codes(report),[]);
});
test('many small cases agree with the model',async()=>{
 let seed=20261229;const rand=n=>{seed=(seed*1103515245+12345)%2147483648;return seed%n;};
 const date=d=>new Date((day('2026-02-23')+d)*DAY).toISOString().slice(0,10);
 for(let c=0;c<14;c++){
  const assignments=Array.from({length:1+rand(3)},()=>{const a=rand(40);return {from:date(a),to:date(a+rand(30)),amount:1+rand(40)+rand(4)/4};});
  const bucket=['day','week','month'][c%3],count=rand(2)?'prorate':'full',calendar=rand(3)?'business':'none';
  const r={capacity:40,assignments,...(rand(2)?{daysOff:[date(rand(40)),`${date(rand(20))}/${date(21+rand(20))}`]}:{}),...(rand(3)===0?{weekdays:[1,2,3,4,5,6].slice(rand(2),6-rand(2))}:{})};
  const o={bucket,count,calendar};
  if(bucket==='day'&&Math.max(...assignments.map(a=>day(a.to)))-Math.min(...assignments.map(a=>day(a.from)))>=59)continue;
  check(await scene(file([r],o)),r,o);
 }
});
