import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const output=process.env.SBN_BUILD_ROOT??resolve('.work/builds/sbn');
const load=name=>import(pathToFileURL(resolve(output,`sbn/packages/${name}/src/index.js`)));
const {createRuntime,createCompleteRuntimeOptions}=await load('runtime');
const q=await import(pathToFileURL(resolve(output,'sbn/packages/profiles/src/pdiscovery.js')));
const example=readFileSync('website/examples/basics/222-process-discovery.sbnd','utf8');
const source=text=>({entry:'main.sbnd',files:[{id:'main.sbnd',text,revision:'1',encoding:'utf-8',writable:true}]});
async function verify(text,level='review'){const r=createRuntime(createCompleteRuntimeOptions());try{return await r.verifier.verifySources(source(text),{scope:{kind:'workarea'},purpose:'design',level});}finally{r.destroy();}}
const codes=r=>r.diagnostics.filter(d=>d.severity!=='info').map(d=>d.code);
const sev=(r,c)=>r.diagnostics.find(d=>d.code===c)?.severity;
const val=v=>typeof v==='string'?JSON.stringify(v):v;
const meta=x=>Object.entries(x).filter(([,v])=>v!==undefined).map(([k,v])=>`            metadata.x_pdiscovery.${k} ${val(v)}`).join('\n');
let n=0;
const ev=(caseId,activity,at,x={})=>`    element E${++n} as object\n        with\n${meta({kind:'event',case:caseId,activity,at,...x})}\n`;
const view=(...parts)=>`version sbnd_v1.00\n\nview V as process.discovery@1\n    with\n        id "v"\n${parts.join('')}`;
const run=(...parts)=>verify(view(...parts),'review'),draft=(...parts)=>verify(view(...parts),'semantic');
const OK=ev('C1','Register','2026-03-02T09:00')+ev('C1','Check','2026-03-02T10:00');
test('the example verifies with no diagnostic',async()=>{const r=await verify(example);assert.equal(r.outcome,'valid',JSON.stringify(r.diagnostics));assert.deepEqual(codes(r),[]);});
test('the caption and the shares are written as specified (shares against exact fractions)',()=>{
 assert.equal(q.pdiscoveryCaption(1,1,1,1),'1 case, 1 event, 1 activity, 1 variant');assert.equal(q.pdiscoveryCaption(0,0,0,0),'0 cases, 0 events, 0 activities, 0 variants');assert.equal(q.pdiscoveryCaption(5,31,8,3),'5 cases, 31 events, 8 activities, 3 variants');
 let checked=0;
 for(let d=1;d<=64;d++)for(let c=0;c<=d;c++){
  // the exact value is 100 c / d: its integer part and the remainder decide the rounding (a remainder of half or more goes up)
  const num=100*c,whole=Math.floor(num/d),rest=num-whole*d,expected=(2*rest>=d?whole+1:whole)+'%';
  assert.equal(q.pdiscoveryPercent(c,d),expected,`${c} of ${d}`);checked++;
 }
 assert.ok(checked>2000);assert.equal(q.pdiscoveryPercent(3,8),'38%');assert.equal(q.pdiscoveryPercent(1,8),'13%');assert.equal(q.pdiscoveryPercent(0,0),'0%');
});
// An independent model of the layout: an iterative walk with an explicit stack of positions (not a recursion), then the longest path found by repeated relaxation until nothing changes.
function layoutModel(count,edges,starts){
 const out=Array.from({length:count},()=>[]);edges.forEach((e,i)=>out[e.from].push(i));
 for(const list of out)list.sort((a,b)=>edges[a].to-edges[b].to||a-b);
 const colour=Array(count).fill(0),back=edges.map(()=>false);
 for(const root of [...starts,...Array.from({length:count},(_,i)=>i)]){
  if(colour[root])continue;
  const stack=[[root,0]];colour[root]=1;
  while(stack.length){
   const top=stack[stack.length-1],u=top[0];
   if(top[1]<out[u].length){const i=out[u][top[1]++],v=edges[i].to;if(colour[v]===1)back[i]=true;else if(colour[v]===0){colour[v]=1;stack.push([v,0]);}}
   else{colour[u]=2;stack.pop();}
  }
 }
 const rank=Array(count).fill(0);
 for(let again=true;again;){again=false;edges.forEach((e,i)=>{if(!back[i]&&rank[e.from]+1>rank[e.to]){rank[e.to]=rank[e.from]+1;again=true;}});}
 return {rank,back};
}
test('the rows and the back edges are the depth-first walk and the longest path (random graphs against an independent model)',()=>{
 let seed=424242;const rnd=m=>{seed=(seed*1103515245+12345)&0x7fffffff;return seed%m;};
 let backs=0,selfs=0,skips=0;
 for(let round=0;round<500;round++){
  const count=1+rnd(9),edges=[];
  for(let e=rnd(3*count);e>=0;e--){const from=rnd(count),to=rnd(count);if(!edges.some(x=>x.from===from&&x.to===to))edges.push({from,to});}
  const starts=[...new Set(Array.from({length:1+rnd(3)},()=>rnd(count)))].sort((a,b)=>a-b);
  const got=q.pdiscoveryLayout(count,edges,starts),want=layoutModel(count,edges,starts);
  assert.deepEqual([...got.rank],want.rank,'ranks, round '+round);assert.deepEqual([...got.back],want.back,'back edges, round '+round);
  backs+=want.back.filter(Boolean).length;selfs+=edges.filter(e=>e.from===e.to).length;skips+=edges.filter((e,i)=>!want.back[i]&&want.rank[e.to]>want.rank[e.from]+1).length;
  got.rows.forEach((row,r)=>{assert.deepEqual([...row],Array.from({length:count},(_,i)=>i).filter(i=>want.rank[i]===r),'rows, round '+round);});
  edges.forEach((e,i)=>{if(!got.back[i])assert.ok(got.rank[e.to]>got.rank[e.from],'a forward edge goes down');else assert.ok(e.from===e.to||got.rank[e.to]<got.rank[e.from],'a back edge goes up or stays');});
 }
 assert.ok(backs>200&&selfs>100&&skips>100,`the random graphs held back edges, self loops and skips: ${backs} ${selfs} ${skips}`);
});
test('the worked example of the chapter: rows, counts, variants and shares',()=>{
 const e=(id,caseId,activity,at)=>({key:id,title:'',kind:'event',case:caseId,activity,at});
 const r=q.computeDiscovery([e('1','C1','Register','2026-03-02T09:00'),e('2','C1','Check','2026-03-02T10:00'),e('3','C1','Approve','2026-03-02T11:00'),e('4','C2','Register','2026-03-02T12:00'),e('5','C2','Check','2026-03-02T13:00'),e('6','C2','Approve','2026-03-02T14:00'),
  e('7','C3','Register','2026-03-02T15:00'),e('8','C3','Check','2026-03-02T16:00'),e('9','C3','Reject','2026-03-02T17:00')]);
 assert.deepEqual(r.activities.map(a=>[a.name,a.events,a.starts,a.ends]),[['Register',3,3,0],['Check',3,0,0],['Approve',2,0,2],['Reject',1,0,1]]);
 assert.deepEqual(r.edges.map(x=>[x.from,x.to,x.count]),[[0,1,3],[1,2,2],[1,3,1]]);
 assert.deepEqual(r.variants.map(v=>[v.id,v.trace.join('>'),v.count,v.share]),[['V1','Register>Check>Approve',2,'67%'],['V2','Register>Check>Reject',1,'33%']]);
 assert.deepEqual([...r.layout.rank],[0,1,2,2]);assert.deepEqual(r.layout.rows.map(x=>[...x]),[[0],[1],[2,3]]);assert.deepEqual(r.issues,[]);
});
test('events are ordered by finish time then by the order written; a case with a loop gives edges in both directions',()=>{
 const e=(id,activity,at)=>({key:id,title:'',kind:'event',case:'C1',activity,at});
 const r=q.computeDiscovery([e('1','C','2026-03-02T11:00'),e('2','A','2026-03-02T09:00'),e('3','B','2026-03-02T10:00'),e('4','A','2026-03-02T12:00'),e('5','B','2026-03-02T13:00')]);
 assert.deepEqual(r.variants[0].trace,['A','B','C','A','B']);assert.deepEqual(r.activities.map(a=>a.name),['C','A','B']);
 assert.deepEqual(r.edges.map(x=>[r.activities[x.from].name,r.activities[x.to].name,x.count]),[['A','B',2],['B','C',1],['C','A',1]]);
 assert.deepEqual(r.cases.map(c=>[c.id,c.events,c.variant,c.first,c.last]),[['C1',5,'V1','2026-03-02T09:00','2026-03-02T13:00']]);
});
test('variants are listed by the number of cases and then by the first case written',()=>{
 const rows=[];let k=0;for(const [c,t] of [['C1','AB'],['C2','AC'],['C3','AB'],['C4','AD'],['C5','AB']])[...t].forEach((a,i)=>rows.push({key:String(++k),title:'',kind:'event',case:c,activity:a,at:`2026-03-02T0${i+1}:00`}));
 const r=q.computeDiscovery(rows);assert.deepEqual(r.variants.map(v=>[v.id,v.trace.join(''),v.count,v.share]),[['V1','AB',3,'60%'],['V2','AC',1,'20%'],['V3','AD',1,'20%']]);
});
test('a number is a case or an activity, and the notes, the titles and the start times are listed',()=>{
 const r=q.computeDiscovery([{key:'1',title:'First',kind:'event',case:101,activity:1,at:'2026-03-02',note:'Why'},{key:'2',title:'',kind:'event',case:101,activity:2,at:'2026-03-03',start:'2026-03-02T12:00'}]);
 assert.deepEqual(r.activities.map(a=>a.name),['1','2']);assert.deepEqual([...r.notes],['Case 101, 1: Why']);
 assert.deepEqual([...r.notDrawn],['Event titles are not drawn (1 event read has one); an event is read from its case, activity and times','Start times are not used in this view (1 event read carries one)']);
});
test('each rule gives its code and severity',async()=>{
 assert.deepEqual(codes(await run(OK)),[]);
 const x=(o={})=>ev('C9','Odd','2026-03-02T11:00',o);
 const cases=[
  ['SBN-PDISCOVERY-KIND','error',OK+x({kind:'step'})],
  ['SBN-PDISCOVERY-EVENT','error',OK+x({at:'2026-02-30'})],
  ['SBN-PDISCOVERY-EVENT','error',OK+x({at:'2026-03-02T11:00+02:00'})],
  ['SBN-PDISCOVERY-EVENT','error',OK+x({start:'noon'})],
  ['SBN-PDISCOVERY-EVENT','error',OK+x({start:'2026-03-02T12:00'})],
  ['SBN-PDISCOVERY-SIMILAR','warning',OK+ev('c1','Register','2026-03-02T09:00')],
  ['SBN-PDISCOVERY-SIMILAR','warning',OK+ev('C2','register','2026-03-02T09:00')],
  ['SBN-PDISCOVERY-TIE','warning',OK+ev('C1','Approve','2026-03-02T10:00')],
  ['SBN-PDISCOVERY-DUPLICATE','warning',OK+ev('C1','Check','2026-03-02T10:00')],
  ['SBN-PDISCOVERY-LIMIT','error',Array.from({length:61},(_,i)=>ev('C'+i,'A','2026-03-02T09:00')).join('')],
  ['SBN-PDISCOVERY-LIMIT','error',Array.from({length:31},(_,i)=>ev('C1','A'+i,'2026-03-02T'+String(Math.floor(i/60)).padStart(2,'0')+':'+String(i%60).padStart(2,'0'))).join('')],
  ['SBN-PDISCOVERY-EMPTY','warning',''],
 ];
 for(const [code,severity,text] of cases){const r=await run(text);assert.ok(codes(r).includes(code),code+' '+JSON.stringify(r.diagnostics));assert.equal(sev(r,code),severity,code+' '+text.slice(-160));}
});
test('more than 500 events is an error and the events past it are not read',async()=>{
 const rows=Array.from({length:501},(_,i)=>({key:String(i),title:'',kind:'event',case:'C'+(i%50),activity:'A'+(i%10),at:`2026-03-${String(1+Math.floor(i/50)).padStart(2,'0')}T09:00`}));
 const r=q.computeDiscovery(rows);assert.equal(r.eventsRead,500);assert.ok(r.issues.some(i=>i.code==='SBN-PDISCOVERY-LIMIT'&&i.error&&i.key==='500'));assert.ok(r.notDrawn.some(l=>/over the limit of 500 events/.test(l)));
 const c=q.computeDiscovery(Array.from({length:61},(_,i)=>({key:String(i),title:'',kind:'event',case:'C'+i,activity:'A',at:'2026-03-02'})));assert.equal(c.cases.length,60);assert.ok(c.notDrawn.some(l=>/over the limit of 60 cases/.test(l)));
 const a=q.computeDiscovery(Array.from({length:31},(_,i)=>({key:String(i),title:'',kind:'event',case:'C',activity:'A'+i,at:'2026-03-02T00:'+String(i).padStart(2,'0')})));assert.equal(a.activities.length,30);assert.ok(a.notDrawn.some(l=>/over the limit of 30 activities/.test(l)));
});
test('a container or a relation is an error and is not read',()=>{
 const r=q.computeDiscovery([{key:'1',title:'',kind:'event',case:'C',activity:'A',at:'2026-03-02'}],[{key:'g',title:'Group',what:'container'},{key:'r',title:'',what:'relation'}]);
 assert.deepEqual(r.issues.map(i=>[i.code,i.key,i.error]),[['SBN-PDISCOVERY-OUTSIDE','g',true],['SBN-PDISCOVERY-OUTSIDE','r',true]]);assert.deepEqual([...r.notDrawn],['Not read (a container): Group','Not read (a relation): no title']);
});
test('a missing value is a warning while drafting and an error in a review; a wrong value is an error in both',async()=>{
 const missing=[
  ['SBN-PDISCOVERY-KIND',OK+`    element X1 as object\n        with\n${meta({case:'C1',activity:'A',at:'2026-03-02'})}\n`],
  ['SBN-PDISCOVERY-EVENT',OK+ev(undefined,'Approve','2026-03-02T11:00')],
  ['SBN-PDISCOVERY-EVENT',OK+ev('C1',undefined,'2026-03-02T11:00')],
  ['SBN-PDISCOVERY-EVENT',OK+ev('C1','Approve',undefined)],
 ];
 for(const [code,text] of missing){const d=await draft(text),r=await run(text);assert.ok(codes(d).includes(code),code+' '+JSON.stringify(d.diagnostics));assert.equal(sev(d,code),'warning',code+' while drafting');assert.equal(sev(r,code),'error',code+' in a review');}
 const wrong=[['SBN-PDISCOVERY-EVENT',ev('C1','Approve','later')],['SBN-PDISCOVERY-KIND',ev('C1','Approve','2026-03-02T11:00',{kind:'task'})]];
 for(const [code,text] of wrong){const d=await draft(OK+text),r=await run(OK+text);assert.equal(sev(d,code),'error',code+' while drafting');assert.equal(sev(r,code),'error',code+' in a review');}
});
test('no diagnostic judges a path, a delay, a rare variant or a loop',async()=>{
 const r=await run(ev('C1','A','2026-03-02T09:00')+ev('C1','B','2026-03-20T09:00')+ev('C1','A','2026-03-21T09:00')+ev('C1','B','2026-03-22T09:00')+ev('C2','B','2026-03-02T09:00'));
 assert.deepEqual(codes(r),[]);
});
test('every diagnostic code of the module is listed by the profile contract',async()=>{
 const contracts=JSON.parse(readFileSync('standard/codex/profile-contracts.json','utf8')),listed=new Set(contracts['process.discovery@1'].baseline_observed.diagnostics);
 const text=readFileSync('project/sbn/packages/profiles/src/pdiscovery.ts','utf8'),used=new Set(text.match(/SBN-PDISCOVERY-[A-Z-]+[A-Z]/g));
 for(const c of used)assert.ok(listed.has(c),c);for(const c of listed)assert.ok(used.has(c),c);
});
