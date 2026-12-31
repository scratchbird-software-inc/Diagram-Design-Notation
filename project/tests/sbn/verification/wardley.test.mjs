import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const output=process.env.SBN_BUILD_ROOT??resolve('.work/builds/sbn');
const load=name=>import(pathToFileURL(resolve(output,`sbn/packages/${name}/src/index.js`)));
const {createRuntime,createCompleteRuntimeOptions}=await load('runtime');
const q=await import(pathToFileURL(resolve(output,'sbn/packages/profiles/src/wardley.js')));
const example=readFileSync('website/examples/basics/221-wardley-map.sbnd','utf8');
const source=text=>({entry:'main.sbnd',files:[{id:'main.sbnd',text,revision:'1',encoding:'utf-8',writable:true}]});
async function verify(text,level='review'){const r=createRuntime(createCompleteRuntimeOptions());try{return await r.verifier.verifySources(source(text),{scope:{kind:'workarea'},purpose:'design',level});}finally{r.destroy();}}
const codes=r=>r.diagnostics.filter(d=>d.severity!=='info').map(d=>d.code);
const sev=(r,c)=>r.diagnostics.find(d=>d.code===c)?.severity;
const val=v=>typeof v==='string'?JSON.stringify(v):v;
const meta=x=>Object.entries(x).filter(([,v])=>v!==undefined).map(([k,v])=>`            metadata.x_wardley.${k} ${val(v)}`).join('\n');
const obj=(id,title,x)=>`    element ${id} as object${title?' : '+title:''}\n        with\n${meta(x)}\n`;
const need=(id,title,evolution,x={})=>obj(id,title,{kind:'need',evolution,...x}),comp=(id,title,evolution,visibility,x={})=>obj(id,title,{kind:'component',evolution,visibility,...x});
const conn=(from,to,x)=>`    connect ${from} to ${to} as assoc\n        with\n${meta(x)}\n`;
const dep=(from,to,x={})=>conn(from,to,{kind:'dependency',...x}),move=(c,target,x={})=>conn(c,c,{kind:'movement',target,...x});
const view=(...parts)=>`version sbnd_v1.00\n\nview V as wardley.map@1\n    with\n        id "v"\n${parts.join('')}`;
const run=(...parts)=>verify(view(...parts),'review'),draft=(...parts)=>verify(view(...parts),'semantic');
const OK=need('N1','Need',0.5)+comp('C1','Served',0.3)+dep('N1','C1');
test('the example verifies with no diagnostic',async()=>{const r=await verify(example);assert.equal(r.outcome,'valid',JSON.stringify(r.diagnostics));assert.deepEqual(codes(r),[]);});
test('numbers read as whole thousandths and are drawn without trailing zeros',()=>{
 assert.deepEqual(['0','1','0.5','0.25','0.125','1.000','0.50',0,1,0.5,' 0.3 ','1.001','.5','0.1234','-0.1','2','1e-1','half','',' ',undefined,null,true].map(v=>q.wardleyThousandths(v)),[0,1000,500,250,125,1000,500,0,1000,500,300,undefined,undefined,undefined,undefined,undefined,undefined,undefined,undefined,undefined,undefined,undefined,undefined]);
 assert.deepEqual([0,1000,500,250,125,5,1].map(q.wardleyNumber),['0','1','0.5','0.25','0.125','0.005','0.001']);
});
test('the height of a level is 1 - k / (L + 1) in thousandths, a half rounded up (independent check with exact fractions)',()=>{
 let n=0;
 for(let L=1;L<=70;L++)for(let k=1;k<=L;k++){
  // The exact value is 1000 (L + 1 - k) / (L + 1): its integer part and the remainder decide the rounding (a remainder of half or more rounds up).
  const num=1000*(L+1-k),den=L+1,whole=Math.floor(num/den),rest=num-whole*den,expected=2*rest>=den?whole+1:whole;
  assert.equal(q.wardleyDepthHeight(k,L),expected,`L=${L} k=${k}`);n++;
 }
 assert.ok(n>2000);
 assert.deepEqual([1,2,3].map(k=>q.wardleyDepthHeight(k,3)),[750,500,250]);assert.deepEqual([1,2].map(k=>q.wardleyDepthHeight(k,2)),[667,333]);
 assert.deepEqual([1,2,3,4,5,6].map(k=>q.wardleyDepthHeight(k,6)),[857,714,571,429,286,143]);
});
test('the caption is written as specified',()=>{assert.equal(q.wardleyCaption(1,1,1,1),'1 need, 1 component, 1 dependency, 1 movement');assert.equal(q.wardleyCaption(0,0,0,0),'0 needs, 0 components, 0 dependencies, 0 movements');assert.equal(q.wardleyCaption(2,3,4,5),'2 needs, 3 components, 4 dependencies, 5 movements');});
// An independent model of the levels: edges taken in the written order, an edge that closes a loop (found by a reachability matrix kept up to date) is left out, and the level of a component is found by repeated relaxation until nothing changes.
function levelsModel(nNeeds,nComps,edges){
 const n=nNeeds+nComps,reach=Array.from({length:n},(_,i)=>Array.from({length:n},(_,j)=>i===j)),used=[],cycle=[];
 for(const [a,b] of edges){
  if(reach[b][a]){cycle.push(true);continue;}cycle.push(false);used.push([a,b]);
  for(let i=0;i<n;i++)if(reach[i][a])for(let j=0;j<n;j++)if(reach[b][j])reach[i][j]=true;
 }
 const level=Array.from({length:n},(_,i)=>i<nNeeds?0:1);
 for(let again=true;again;){again=false;for(const [a,b] of used)if(level[a]+1>level[b]){level[b]=level[a]+1;again=true;}}
 return {level,cycle};
}
test('the levels are the longest chain from a need and a dependency that closes a loop is left out (random graphs against the independent model)',()=>{
 let seed=12345;const rnd=m=>{seed=(seed*1103515245+12345)&0x7fffffff;return seed%m;};
 let loops=0;
 for(let round=0;round<400;round++){
  const nn=1+rnd(3),nc=2+rnd(9),total=nn+nc,edges=[];
  for(let e=rnd(2*nc)+1;e>0;e--){const a=rnd(total),b=nn+rnd(nc);if(a!==b&&!edges.some(([x,y])=>x===a&&y===b))edges.push([a,b]);}
  const objects=Array.from({length:total},(_,i)=>({key:'o'+i,title:'T'+i,kind:i<nn?'need':'component',evolution:(i%11)/10})),links=edges.map(([a,b],i)=>({key:'l'+i,from:'o'+a,to:'o'+b,kind:'dependency'}));
  const r=q.computeWardley(objects,links),m=levelsModel(nn,nc,edges);
  assert.deepEqual(r.items.map(i=>i.level),m.level,'round '+round);
  assert.deepEqual(r.dependencies.map(d=>d.cycle),m.cycle,'round '+round);
  loops+=m.cycle.filter(Boolean).length;
  const L=Math.max(0,...m.level.slice(nn));
  r.components.forEach(c=>{assert.equal(c.height,c.level?q.wardleyDepthHeight(c.level,L):0);});
 }
 assert.ok(loops>20,'the random graphs held loops: '+loops);
});
test('computeWardley gives the lists, the heights, the movements and the order',()=>{
 const o=[{key:'n',title:'Need',kind:'need',evolution:0.5},{key:'a',title:'Cup',kind:'component',evolution:'0.8'},{key:'b',title:'Tea',kind:'component',evolution:0.2,visibility:0.55},{key:'c',title:'Kettle',kind:'component',evolution:0.9}];
 const l=[{key:'d1',from:'n',to:'a',kind:'dependency'},{key:'d2',from:'n',to:'b',kind:'dependency'},{key:'d3',from:'b',to:'c',kind:'dependency'},{key:'m1',from:'b',to:'b',kind:'movement',target:'0.45'}];
 const r=q.computeWardley(o,l);
 assert.deepEqual(r.components.map(c=>[c.title,c.evolution,c.height,c.heightFrom]),[['Cup',800,667,'depth'],['Tea',200,550,'written'],['Kettle',900,333,'depth']]);
 assert.equal(r.levels,2);assert.deepEqual(r.movements.map(m=>[m.item,m.target,m.targetText]),[[2,450,'0.45']]);assert.deepEqual(r.issues,[]);
 // a component nothing needs is level 1; a missing evolution leaves it out of the drawing but not out of the levels
 const r2=q.computeWardley([...o,{key:'z',title:'Orphan',kind:'component'}],l);
 assert.equal(r2.items.find(i=>i.key==='z').level,1);assert.equal(r2.items.find(i=>i.key==='z').evolution,undefined);
 assert.ok(r2.issues.some(i=>i.code==='SBN-WARDLEY-VALUE'&&i.incomplete&&i.key==='z'));assert.ok(r2.issues.some(i=>i.code==='SBN-WARDLEY-ALONE'&&i.key==='z'));
});
test('each rule gives its code and severity',async()=>{
 assert.deepEqual(codes(await run(OK)),[]);
 const cases=[
  ['SBN-WARDLEY-KIND','error',OK+obj('X1','Odd',{kind:'service',evolution:0.5})],
  ['SBN-WARDLEY-KIND','error',OK+conn('N1','C1',{kind:'supplies'})],
  ['SBN-WARDLEY-TITLE','warning',OK+comp('C9','served',0.6)+dep('N1','C9')],
  ['SBN-WARDLEY-VALUE','error',OK+comp('C9','Bad',1.5)+dep('N1','C9')],
  ['SBN-WARDLEY-VALUE','error',OK+comp('C9','Bad','0.1234')+dep('N1','C9')],
  ['SBN-WARDLEY-VALUE','error',OK+comp('C9','Bad',0.5,'high')+dep('N1','C9')],
  ['SBN-WARDLEY-VALUE','error',OK+move('C1','soon')],
  ['SBN-WARDLEY-VALUE','error',OK+move('C1',1.5)],
  ['SBN-WARDLEY-VALUE','warning',need('N1','Need',0.5,{visibility:0.4})+comp('C1','Served',0.3)+dep('N1','C1')],
  ['SBN-WARDLEY-VALUE','warning',OK.replace('kind "dependency"','kind "dependency"\n            metadata.x_wardley.target 0.5')],
  ['SBN-WARDLEY-LINK','error',OK+dep('C1','N1')],
  ['SBN-WARDLEY-LINK','error',OK+dep('C1','C1')],
  ['SBN-WARDLEY-LINK','error',OK+comp('C9','Second',0.6)+conn('C1','C9',{kind:'movement',target:0.7})],
  ['SBN-WARDLEY-LINK','warning',OK+dep('N1','C1')],
  ['SBN-WARDLEY-CYCLE','error',OK+comp('C2','Second',0.6)+dep('C1','C2')+dep('C2','C1')],
  ['SBN-WARDLEY-MOVEMENT','warning',OK+move('C1',0.6)+move('C1',0.9)],
  ['SBN-WARDLEY-MOVEMENT','warning',OK+move('C1',0.3)],
  ['SBN-WARDLEY-ALONE','warning',OK+comp('C9','Lonely',0.6)],
  ['SBN-WARDLEY-SAME-PLACE','warning',OK+comp('C9','Twin',0.3)+dep('N1','C9')],
  ['SBN-WARDLEY-LIMIT','warning',OK+Array.from({length:12},(_,i)=>need('X'+i,'Extra '+i,0.5)).join('')],
  ['SBN-WARDLEY-LIMIT','warning',need('N1','Need',0.5)+Array.from({length:61},(_,i)=>comp('C'+i,'C'+i,(i%10)/10,undefined)+dep('N1','C'+i)).join('')],
  ['SBN-WARDLEY-EMPTY','warning',''],
 ];
 for(const [code,severity,text] of cases){const r=await run(text);assert.ok(codes(r).includes(code),code+' '+JSON.stringify(r.diagnostics));assert.equal(sev(r,code),severity,code+' '+text.slice(-200));}
});
test('an object written inside an object is an error',async()=>{
 const el=(id,title,x,members)=>`element "${id}" as "object"\n    with\n        id "${id}"\n        title "${title}"\n        metadata\n            x_wardley\n${Object.entries(x).map(([k,v])=>`                ${k} ${val(v)}`).join('\n')}\n${members?`        members\n            item\n                id "${members}"\n`:''}\n`;
 const text=`version sbnd_v1.00\n\n${el('N1','Need',{kind:'need',evolution:0.5})}${el('C1','Outer',{kind:'component',evolution:0.3},'C2')}${el('C2','Inner',{kind:'component',evolution:0.6})}view "view" as "wardley.map@1"\n    with\n        id "view"\n        title "T"\n        selection\n            include\n                item\n                    id "N1"\n                item\n                    id "C1"\n                item\n                    id "C2"\n`;
 const r=await verify(text,'review');assert.ok(codes(r).includes('SBN-WARDLEY-OUTSIDE'),JSON.stringify(r.diagnostics));assert.equal(sev(r,'SBN-WARDLEY-OUTSIDE'),'error');
});
test('a missing value is a warning while drafting and an error in a review; a wrong value is an error in both',async()=>{
 const missing=[
  ['SBN-WARDLEY-KIND',OK+obj('X1','Unfinished',{evolution:0.5})],
  ['SBN-WARDLEY-KIND',OK+conn('N1','C1',{})],
  ['SBN-WARDLEY-TITLE',OK+need('N9',undefined,0.7)],
  ['SBN-WARDLEY-VALUE',OK+comp('C9','No place',undefined)+dep('N1','C9')],
  ['SBN-WARDLEY-VALUE',OK+need('N9','No place',undefined)],
  ['SBN-WARDLEY-VALUE',OK+move('C1',undefined)],
 ];
 for(const [code,text] of missing){const d=await draft(text),r=await run(text);assert.ok(codes(d).includes(code),code+' '+JSON.stringify(d.diagnostics));assert.equal(sev(d,code),'warning',code+' while drafting');assert.equal(sev(r,code),'error',code+' in a review');}
 const wrong=[['SBN-WARDLEY-VALUE',comp('C9','Bad','half')],['SBN-WARDLEY-VALUE',move('C1',-1)],['SBN-WARDLEY-KIND',obj('X9','Odd',{kind:'thing'})],['SBN-WARDLEY-LINK',dep('C1','N1')]];
 for(const [code,text] of wrong){const d=await draft(OK+text),r=await run(OK+text);assert.equal(sev(d,code),'error',code+' while drafting');assert.equal(sev(r,code),'error',code+' in a review');}
});
test('no diagnostic judges a position, a stage, a gap or a movement backwards',async()=>{
 const r=await run(need('N1','Need',0)+comp('C1','Far right',1,0)+comp('C2','Far left',0,1)+dep('N1','C1')+dep('N1','C2')+move('C1',0)+move('C2',1));
 assert.deepEqual(codes(r),[]);
});
test('every diagnostic code of the module is listed by the profile contract',async()=>{
 const contracts=JSON.parse(readFileSync('standard/codex/profile-contracts.json','utf8')),listed=new Set(contracts['wardley.map@1'].baseline_observed.diagnostics);
 const text=readFileSync('project/sbn/packages/profiles/src/wardley.ts','utf8'),used=new Set(text.match(/SBN-WARDLEY-[A-Z-]+[A-Z]/g));
 for(const c of used)assert.ok(listed.has(c),c);for(const c of listed)assert.ok(used.has(c),c);
});
