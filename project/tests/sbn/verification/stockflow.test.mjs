import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const output=process.env.SBN_BUILD_ROOT??resolve('.work/builds/sbn');
const load=name=>import(pathToFileURL(resolve(output,`sbn/packages/${name}/src/index.js`)));
const {createRuntime,createCompleteRuntimeOptions}=await load('runtime');
const q=await import(pathToFileURL(resolve(output,'sbn/packages/profiles/src/stockflow.js')));
const example=readFileSync('website/examples/basics/211-stock-flow.sbnd','utf8');
const source=text=>({entry:'main.sbnd',files:[{id:'main.sbnd',text,revision:'1',encoding:'utf-8',writable:true}]});
async function verify(text,level='review'){const r=createRuntime(createCompleteRuntimeOptions());try{return await r.verifier.verifySources(source(text),{scope:{kind:'workarea'},purpose:'design',level});}finally{r.destroy();}}
const codes=r=>r.diagnostics.filter(d=>d.severity!=='info').map(d=>d.code);
const sev=(r,c)=>r.diagnostics.find(d=>d.code===c)?.severity;
const val=v=>typeof v==='string'?JSON.stringify(v):v;
const meta=(x,pad)=>Object.entries(x).filter(([,v])=>v!==undefined).map(([k,v])=>`${' '.repeat(pad)}metadata.x_stock.${k} ${val(v)}`).join('\n');
const el=(id,title,x={})=>`    element ${id} as object${title?' : '+title:''}\n`+(Object.keys(x).length?`        with\n${meta(x,12)}\n`:'');
const flow=(a,b,x={})=>`    connect ${a} to ${b} as assoc\n`+(Object.keys(x).length?`        with\n${meta(x,12)}\n`:'');
const view=(opts,...parts)=>`version sbnd_v1.00\n\nview V as stock.flow@1\n    with\n        id "v"\n`+(opts?`        projection\n            options\n${Object.entries(opts).map(([k,v])=>`                ${k} ${val(v)}`).join('\n')}\n`:'')+parts.join('');
const run=(opts,...parts)=>verify(view(opts,...parts),'review'),draft=(opts,...parts)=>verify(view(opts,...parts),'semantic');
const OPT={step:1,horizon:4};
const base=(extra='')=>el('S','Pop',{kind:'stock',initial:10})+el('C','',{kind:'cloud'})+flow('C','S',{rate:'1'})+extra;
// The model of the chapter: build the inputs of computeStockFlow directly.
const node=(key,title,kind,x={})=>({key,title,kind,...x});
const link=(key,from,to,rate,x={})=>({key,from,to,rate,...x});
const sim=(nodes,flows,options)=>q.computeStockFlow(nodes,flows,options);
// An independent RK4, written from the chapter for one stock: f(t, y) is a plain function and nothing is shared with the module.
function rk4(f,y0,h,n){const ys=[y0];let y=y0;for(let k=0;k<n;k++){const t=k*h,k1=f(t,y),k2=f(t+h/2,y+h/2*k1),k3=f(t+h/2,y+h/2*k2),k4=f(t+h,y+h*k3);y=y+h/6*(k1+2*k2+2*k3+k4);ys.push(y);}return ys;}
const rel=(a,b)=>Math.abs(a-b)/Math.abs(b);
const series=(r,j=0)=>r.simulation.series[j].points;
const last=(r,j=0)=>series(r,j).at(-1);

test('the example verifies with no diagnostic',async()=>{const r=await verify(example);assert.equal(r.outcome,'valid',JSON.stringify(r.diagnostics));assert.deepEqual(codes(r),[]);});

test('the worked example of the rules: the first step by hand, the five rows, and the closed-form logistic within the stated tolerance',()=>{
 const b=0.4,d=0.1,K=500,f=(t,S)=>b*S*(1-S/K)-d*S;
 // By hand: k1 = 22, k2 = 22.7458, y(1) = 111.376857...
 assert.equal(f(0,100),22);assert.ok(Math.abs(f(0,100+.25*22)-22.7458)<1e-12);
 const ys=rk4(f,100,.5,20);assert.ok(Math.abs(ys[1]-111.37685737942357)<1e-12);
 const nodes=[node('src','','cloud'),node('p','Rabbits','stock',{initial:100,unit:'rabbits'}),node('snk','','cloud'),node('b','Birth rate','constant',{symbol:'birth_rate',value:.4}),node('dr','Death rate','constant',{symbol:'death_rate',value:.1}),node('c','Capacity','constant',{value:500}),node('cr','Crowding','auxiliary',{formula:'Rabbits / Capacity'})];
 const r=sim(nodes,[link('f1','src','p','birth_rate * Rabbits * (1 - Crowding)'),link('f2','p','snk','death_rate * Rabbits')],{step:.5,horizon:10,reportEvery:5});
 assert.deepEqual(r.issues,[]);
 assert.deepEqual(r.simulation.rows.map(x=>[x.step,x.time,x.values[0]]),[[0,'0','100'],[5,'2.5','163.114'],[10,'5','232.398'],[15,'7.5','290.732'],[20,'10','329.84']]);
 const pts=series(r);assert.equal(pts.length,21);
 pts.forEach(([t,y],k)=>assert.ok(rel(y,ys[k])<1e-12,`step ${k} equals the independent RK4`));
 const rr=b-d,Kp=K*rr/b,exact=t=>Kp/(1+(Kp/100-1)*Math.exp(-rr*t));assert.ok(Math.abs(Kp-375)<1e-9);
 pts.forEach(([t,y])=>assert.ok(rel(y,exact(t))<1e-6,`closed form at ${t}`));
});
test('exponential growth and decay: dS/dt = r S against exp(r t) within twice the RK4 bound |r T| (r h)^4 / 120, and against an independent RK4',()=>{
 // The relative global error of RK4 on y' = r y is the sum over n steps of the error of one step, exp(z) - R(z) = z^5 / 120 + ..., so it is about |r T| (r h)^4 / 120 for z = r h. The stated tolerance is twice that.
 for(const [r,s0,h,T] of [[.5,1,.1,10],[-.3,100,.25,10],[1,2,.05,5],[.02,1000,1,100],[-2,7,.01,3]]){
  const n=Math.round(T/h),res=sim([node('s','S','stock',{initial:s0}),node('k','r','constant',{value:r}),node('c','','cloud')],[link('f','c','s','r * S')],{step:h,horizon:T});
  assert.deepEqual(res.issues,[]);
  const ys=rk4((t,y)=>r*y,s0,h,n);res.simulation.series[0].points.forEach(([t,y])=>assert.ok(rel(y,ys[Math.round(t/h)])<1e-12,`independent RK4, time ${t}`));
  const end=last(res)[1],bound=Math.abs(r*T)*Math.pow(r*h,4)/120;assert.ok(rel(end,s0*Math.exp(r*T))<2*bound,`r=${r}: error ${rel(end,s0*Math.exp(r*T))} against the bound ${2*bound}`);
 }
});
test('a stock that drains: the flow out of a stock takes the rate, a flow into a cloud and from a cloud change only the stock at the other end',()=>{
 const res=sim([node('s','S','stock',{initial:10}),node('c','','cloud')],[link('f','s','c','2')],{step:1,horizon:3});
 assert.deepEqual(res.simulation.rows.map(x=>x.values[0]),['10','8','6','4']);
 const two=sim([node('a','A','stock',{initial:10}),node('b','B','stock',{initial:0})],[link('f','a','b','2')],{step:1,horizon:3});
 assert.deepEqual(two.simulation.rows.map(x=>x.values),[['10','0'],['8','2'],['6','4'],['4','6']]);
 assert.deepEqual(two.simulation.series.map(s=>[s.min,s.max]),[[4,10],[0,6]]);
});
test('time is the time of the stage: dS/dt = time is exact for RK4 (S0 + t squared over 2)',()=>{
 const res=sim([node('s','S','stock',{initial:3}),node('c','','cloud')],[link('f','c','s','time')],{step:.5,horizon:6});
 series(res).forEach(([t,y])=>assert.ok(Math.abs(y-(3+t*t/2))<1e-12,`t=${t}`));
 // a cubic is also exact, a quintic is not
 const cube=sim([node('s','S','stock',{initial:0}),node('c','','cloud')],[link('f','c','s','3 * time ^ 2')],{step:1,horizon:4});assert.ok(Math.abs(last(cube)[1]-64)<1e-12);
});
test('the auxiliaries are computed in the order of what they read, whatever the order written',()=>{
 const flows=[link('f','c','s','a3')],mk=order=>sim([node('s','S','stock',{initial:1}),node('c','','cloud'),...order],flows,{step:1,horizon:2});
 const a1=node('a1','a1','auxiliary',{formula:'S + 1'}),a2=node('a2','a2','auxiliary',{formula:'a1 * 2'}),a3=node('a3','a3','auxiliary',{formula:'a2 + a1'});
 const x=mk([a1,a2,a3]),y=mk([a3,a2,a1]);assert.deepEqual(x.issues,[]);assert.deepEqual(y.issues,[]);
 assert.deepEqual(x.simulation.rows,y.simulation.rows);
 // by hand: dS/dt = 3 (S + 1); an independent RK4 of that
 const ys=rk4((t,v)=>3*(v+1),1,1,2);assert.ok(x.simulation.series[0].points.every(([,v],k)=>rel(v,ys[k])<1e-12));
});
test('the step limit: 10,000 steps run, 10,001 are an error and nothing is cut short; the horizon must be a whole number of steps',()=>{
 const m=[node('s','S','stock',{initial:1}),node('c','','cloud')],f=[link('f','c','s','1')];
 const big=sim(m,f,{step:.001,horizon:10});assert.equal(big.simulation.n,10000);assert.equal(big.simulation.rows.length,11);assert.equal(series(big).length,198);
 const over=sim(m,f,{step:.001,horizon:10.001});assert.equal(over.simulation,undefined);assert.deepEqual(over.issues.map(i=>i.code),['SBN-STOCKFLOW-OPTION']);assert.match(over.issues[0].message,/10001 steps/);
 const frac=sim(m,f,{step:3,horizon:10});assert.equal(frac.simulation,undefined);assert.match(frac.issues[0].message,/whole number of steps/);
 const tiny=sim(m,f,{step:3,horizon:1});assert.equal(tiny.simulation,undefined);
 // a step that is not exact in binary still divides: 0.1 into 1
 assert.equal(sim(m,f,{step:.1,horizon:1}).simulation.n,10);
});
test('the plot steps: at most 200 points, the first and the last step, an even spacing and the smallest spacing that fits',()=>{
 for(const n of [1,2,10,198,199,200,201,250,397,398,399,400,1000,4999,9999,10000]){
  const s=q.stockFlowPlotSteps(n);
  assert.ok(s.length<=200,`n=${n}: ${s.length}`);assert.equal(s[0],0);assert.equal(s.at(-1),n);
  const k=s[1]-s[0];s.slice(0,-1).forEach((v,i)=>assert.equal(v,i*k));
  // smallest k: with k-1 the number of points would be above 200
  if(k>1){const c=j=>Math.floor(n/j)+1+(n%j?1:0);assert.ok(c(k-1)>200,`n=${n} k=${k}`);}
 }
 assert.equal(q.stockFlowPlotSteps(199).length,200);assert.deepEqual(q.stockFlowPlotSteps(3),[0,1,2,3]);
 assert.deepEqual(q.stockFlowReportSteps(20,5),[0,5,10,15,20]);assert.deepEqual(q.stockFlowReportSteps(20,6),[0,6,12,18,20]);assert.deepEqual(q.stockFlowReportSteps(1,1),[0,1]);
 assert.equal(q.stockFlowDefaultEvery(20),2);assert.equal(q.stockFlowDefaultEvery(7),1);assert.equal(q.stockFlowDefaultEvery(10000),1000);
});
test('the table: at most 200 rows (an explicit report_every that gives more is an error), the default is about ten intervals',()=>{
 const m=[node('s','S','stock',{initial:1}),node('c','','cloud')],f=[link('f','c','s','1')];
 assert.equal(sim(m,f,{step:1,horizon:199}).simulation.rows.length,11);
 assert.equal(sim(m,f,{step:1,horizon:199,reportEvery:1}).simulation.rows.length,200);
 const bad=sim(m,f,{step:1,horizon:200,reportEvery:1});assert.equal(bad.simulation,undefined);assert.match(bad.issues[0].message,/201 rows/);
 const ok=sim(m,f,{step:1,horizon:200,reportEvery:2});assert.equal(ok.simulation.rows.length,101);
 for(const v of ['0','1.5','abc','-2'])assert.ok(sim(m,f,{step:1,horizon:4,reportEvery:v}).issues.some(i=>i.code==='SBN-STOCKFLOW-OPTION'),v);
});
test('a failed computation is an error and no table and no plot is made, never a number',()=>{
 const m=(rate,s0=1)=>[sim([node('s','S','stock',{initial:s0}),node('c','','cloud')],[link('f','c','s',rate)],{step:1,horizon:5}),];
 const cases={'1 / (3 - time)':/divide|zero/i,'ln(2 - time)':/ln|logarithm|above zero|positive/i,'sqrt(2 - time)':/sqrt|square root|negative/i};
 for(const [rate,why] of Object.entries(cases)){
  const [r]=m(rate);assert.equal(r.simulation,undefined);const i=r.issues.find(x=>x.code==='SBN-STOCKFLOW-SIMULATION');assert.ok(i,rate);assert.ok(i.error);assert.match(i.message,why);assert.match(i.message,/step \d+ of 5 at time/);
  assert.ok(r.notSimulated.length>0);
 }
 const [boom]=m('S * S',1e100);assert.equal(boom.simulation,undefined);assert.ok(boom.issues.some(i=>i.code==='SBN-STOCKFLOW-SIMULATION'));
 // the time of the failure is the time of the stage: 1 / (3 - time) fails at the stage time 3, in step 3
 const [r3]=m('1 / (3 - time)');assert.match(r3.issues.find(x=>x.code==='SBN-STOCKFLOW-SIMULATION').message,/step 3 of 5 at time 3/);
});
test('numbers are shown to 6 significant digits',()=>{
 const r=sim([node('s','S','stock',{initial:1}),node('c','','cloud')],[link('f','c','s','1 / 3')],{step:1,horizon:1});
 assert.deepEqual(r.simulation.rows.map(x=>x.values[0]),['1','1.33333']);
});

test('static checks: each rule has its code, and a missing value is a warning while drafting and an error in a review',async()=>{
 // [name, options, parts, code, review severity, draft severity]
 const E=(c)=>[c,'error','error'],M=(c)=>[c,'error','warning'],W=(c)=>[c,'warning','warning'];
 const cases=[
  ['unknown kind',OPT,el('S','Pop',{kind:'tank',initial:1})+el('T','Pop2',{kind:'stock',initial:1}),E('SBN-STOCKFLOW-KIND')],
  ['kind missing',OPT,el('S','Pop',{initial:1})+el('T','Pop2',{kind:'stock',initial:1}),M('SBN-STOCKFLOW-KIND')],
  ['unused field',OPT,base(el('T','Other',{kind:'stock',initial:1,formula:'2'})),W('SBN-STOCKFLOW-KIND')],
  ['symbol not a name',OPT,base(el('T','Other',{kind:'constant',value:1,symbol:'1x'})),E('SBN-STOCKFLOW-SYMBOL')],
  ['symbol reserved',OPT,base(el('T','time',{kind:'constant',value:1})),E('SBN-STOCKFLOW-SYMBOL')],
  ['symbol function name',OPT,base(el('T','Other',{kind:'constant',value:1,symbol:'max'})),E('SBN-STOCKFLOW-SYMBOL')],
  ['symbol twice',OPT,base(el('T','Pop',{kind:'constant',value:1})),E('SBN-STOCKFLOW-SYMBOL')],
  ['no title',OPT,base(el('T','',{kind:'constant',value:1})),M('SBN-STOCKFLOW-SYMBOL')],
  ['initial missing',OPT,el('S','Pop',{kind:'stock'}),M('SBN-STOCKFLOW-VALUE')],
  ['initial not a number',OPT,el('S','Pop',{kind:'stock',initial:'lots'}),E('SBN-STOCKFLOW-VALUE')],
  ['value missing',OPT,base(el('T','Other',{kind:'constant'})),M('SBN-STOCKFLOW-VALUE')],
  ['value not a number',OPT,base(el('T','Other',{kind:'constant',value:'1,5'})),E('SBN-STOCKFLOW-VALUE')],
  ['formula missing',OPT,base(el('T','Other',{kind:'auxiliary'})),M('SBN-STOCKFLOW-EXPRESSION')],
  ['formula does not read',OPT,base(el('T','Other',{kind:'auxiliary',formula:'1 +'})),E('SBN-STOCKFLOW-EXPRESSION')],
  ['rate missing',OPT,el('S','Pop',{kind:'stock',initial:1})+el('C','',{kind:'cloud'})+flow('C','S'),M('SBN-STOCKFLOW-EXPRESSION')],
  ['rate unknown symbol',OPT,el('S','Pop',{kind:'stock',initial:1})+el('C','',{kind:'cloud'})+flow('C','S',{rate:'nothing * 2'}),E('SBN-STOCKFLOW-EXPRESSION')],
  ['auxiliaries loop',OPT,base(el('A1','a1',{kind:'auxiliary',formula:'a2'})+el('A2','a2',{kind:'auxiliary',formula:'a1'})),E('SBN-STOCKFLOW-CYCLE')],
  ['auxiliary reads itself',OPT,base(el('A1','a1',{kind:'auxiliary',formula:'a1 + 1'})),E('SBN-STOCKFLOW-CYCLE')],
  ['flow end is a constant',OPT,base(el('K','k',{kind:'constant',value:1})+flow('K','S',{rate:'1'})),E('SBN-STOCKFLOW-FLOW')],
  ['flow to itself',OPT,base(flow('S','S',{rate:'1'})),E('SBN-STOCKFLOW-FLOW')],
  ['flow between clouds',OPT,base(el('D','',{kind:'cloud'})+flow('C','D',{rate:'1'})),E('SBN-STOCKFLOW-FLOW')],
  ['units differ',OPT,el('A','A',{kind:'stock',initial:1,unit:'kg'})+el('B','B',{kind:'stock',initial:1,unit:'litres'})+flow('A','B',{rate:'1'}),W('SBN-STOCKFLOW-UNIT')],
  ['step missing',{horizon:4},base(),M('SBN-STOCKFLOW-OPTION')],
  ['horizon missing',{step:1},base(),M('SBN-STOCKFLOW-OPTION')],
  ['step zero',{step:0,horizon:4},base(),E('SBN-STOCKFLOW-OPTION')],
  ['step text',{step:'fine',horizon:4},base(),E('SBN-STOCKFLOW-OPTION')],
  ['horizon not whole',{step:3,horizon:10},base(),E('SBN-STOCKFLOW-OPTION')],
  ['too many steps',{step:1,horizon:10001},base(),E('SBN-STOCKFLOW-OPTION')],
  ['report_every wrong',{step:1,horizon:4,report_every:'often'},base(),E('SBN-STOCKFLOW-OPTION')],
  ['report_every too many rows',{step:1,horizon:300,report_every:1},base(),E('SBN-STOCKFLOW-OPTION')],
  ['simulation stops',{step:1,horizon:4},el('S','Pop',{kind:'stock',initial:1})+el('C','',{kind:'cloud'})+flow('C','S',{rate:'1 / (Pop - Pop)'}),E('SBN-STOCKFLOW-SIMULATION')],
  ['flow kind of an element',OPT,base(flow('C','S',{kind:'stock',rate:'1'})),E('SBN-STOCKFLOW-OUTSIDE')],
  ['flow as an element',OPT,base(el('F','Births',{kind:'flow'})),E('SBN-STOCKFLOW-OUTSIDE')],
  ['unknown flow kind',OPT,base(flow('C','S',{kind:'pipe',rate:'1'})),E('SBN-STOCKFLOW-KIND')],
  ['no stock',OPT,el('C','',{kind:'cloud'}),W('SBN-STOCKFLOW-EMPTY')],
 ];
 for(const [name,opts,parts,[code,review,drafting]] of cases){
  const r=await run(opts,parts),d=await draft(opts,parts);
  assert.ok(codes(r).includes(code),`${name}: ${code} in review, got ${codes(r)}`);assert.equal(sev(r,code),review,`${name}: review`);
  assert.equal(sev(d,code),drafting,`${name}: drafting`);
 }
});
test('a model with nothing wrong is valid, and a model that is only incomplete is not simulated and says why',async()=>{
 const r=await run(OPT,base());assert.deepEqual(codes(r),[]);
 const part=sim([node('s','S','stock',{})],[],{step:1,horizon:4});assert.equal(part.simulation,undefined);assert.ok(part.notSimulated.some(t=>/initial value/.test(t)));
 assert.ok(sim([node('s','S','stock',{initial:1})],[],{step:1}).notSimulated.some(t=>/horizon/.test(t)));
});
test('no diagnostic judges a model: a stock that goes negative, an element nothing reads and a flow that runs backwards are not diagnosed',async()=>{
 const r=await run(OPT,el('S','Pop',{kind:'stock',initial:1})+el('C','',{kind:'cloud'})+el('K','Spare',{kind:'constant',value:7})+flow('S','C',{rate:'5'}));
 assert.deepEqual(codes(r),[]);
});
test('every check of the module has a code in the list of the profile and every code is exercised',async()=>{
 const listed=['KIND','SYMBOL','VALUE','EXPRESSION','CYCLE','FLOW','UNIT','OPTION','SIMULATION','OUTSIDE','EMPTY'].map(c=>'SBN-STOCKFLOW-'+c);
 const src=readFileSync('project/sbn/packages/profiles/src/stockflow.ts','utf8');
 const used=new Set([...src.matchAll(/'(SBN-STOCKFLOW-[A-Z]+)'/g)].map(m=>m[1]));
 assert.deepEqual([...used].sort(),[...listed].sort());
 const rules=readFileSync('standard/codex/STOCK-FLOW-RULES.md','utf8');for(const c of listed)assert.ok(rules.includes('`'+c+'`'),c);
});
