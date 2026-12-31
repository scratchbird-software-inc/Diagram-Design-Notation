import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const output=process.env.SBN_BUILD_ROOT??resolve('.work/builds/sbn');
const load=name=>import(pathToFileURL(resolve(output,`sbn/packages/${name}/src/index.js`)));
const {createRuntime,createCompleteRuntimeOptions}=await load('runtime');
const q=await import(pathToFileURL(resolve(output,'sbn/packages/profiles/src/causal.js')));
const example=readFileSync('website/examples/basics/210-causal-loop.sbnd','utf8');
const source=text=>({entry:'main.sbnd',files:[{id:'main.sbnd',text,revision:'1',encoding:'utf-8',writable:true}]});
async function verify(text,level='review'){const r=createRuntime(createCompleteRuntimeOptions());try{return await r.verifier.verifySources(source(text),{scope:{kind:'workarea'},purpose:'design',level});}finally{r.destroy();}}
const codes=r=>r.diagnostics.filter(d=>d.severity!=='info').map(d=>d.code);
const sev=(r,c)=>r.diagnostics.find(d=>d.code===c)?.severity;
const val=v=>typeof v==='string'?JSON.stringify(v):v;
const meta=(x,pad)=>Object.entries(x).filter(([,v])=>v!==undefined).map(([k,v])=>`${' '.repeat(pad)}metadata.x_causal.${k} ${val(v)}`).join('\n');
const variable=(id,title,x={})=>`    element ${id} as object${title?' : '+title:''}\n`+(Object.keys(x).length?`        with\n${meta(x,12)}\n`:'');
const link=(a,b,x={})=>`    connect ${a} to ${b} as assoc\n`+(Object.keys(x).length?`        with\n${meta(x,12)}\n`:'');
const view=(...parts)=>`version sbnd_v1.00\n\nview V as causal.loop@1\n    with\n        id "v"\n${parts.join('')}`;
const run=(...parts)=>verify(view(...parts),'review'),draft=(...parts)=>verify(view(...parts),'semantic');
const ring=variable('A','Savings')+variable('B','Interest')+link('A','B',{polarity:'positive'})+link('B','A',{polarity:'positive'});
// The independent enumerator, written from the chapter: every ordering of every subset of variables that starts at its lowest variable is a candidate; it is a loop when each step and the closing step are links;
// the loops are sorted by the first index and then by the sequence of indexes, a sequence that begins another coming first. It shares nothing with the search of the module.
function brute(n,edges){
 const has=new Set(edges.map(([a,b])=>a+'/'+b)),found=[];
 const extend=(path,rest)=>{
  if(has.has(path[path.length-1]+'/'+path[0]))found.push([...path]);
  for(const w of rest){ if(has.has(path[path.length-1]+'/'+w))extend([...path,w],rest.filter(x=>x!==w)); }
 };
 for(let s=0;s<n;s++)extend([s],Array.from({length:n},(_,i)=>i).filter(i=>i>s));
 // The search above already extends only along links; a loop through an index below the start is never made because the rest holds only larger indexes.
 return found.sort((a,b)=>{ if(a[0]!==b[0])return a[0]-b[0]; for(let i=0;i<Math.min(a.length,b.length);i++)if(a[i]!==b[i])return a[i]-b[i]; return a.length-b.length; });
}
// The same, written as a permutation check for small graphs: all permutations of all subsets (no pruning at all).
function perms(items){ if(items.length<=1)return [items]; return items.flatMap((x,i)=>perms([...items.slice(0,i),...items.slice(i+1)]).map(p=>[x,...p])); }
function exhaustive(n,edges){
 const has=new Set(edges.map(([a,b])=>a+'/'+b)),found=[];
 for(let mask=1;mask<1<<n;mask++){
  const set=[...Array(n).keys()].filter(i=>mask>>i&1),lowest=set[0];
  for(const p of perms(set.slice(1)))if(set.length===1?has.has(lowest+'/'+lowest):[lowest,...p].every((v,i,a)=>has.has(v+'/'+a[(i+1)%a.length])))found.push([lowest,...p]);
 }
 return found.sort((a,b)=>{ if(a[0]!==b[0])return a[0]-b[0]; for(let i=0;i<Math.min(a.length,b.length);i++)if(a[i]!==b[i])return a[i]-b[i]; return a.length-b.length; });
}
const complete=n=>Array.from({length:n},(_,i)=>Array.from({length:n},(__,j)=>[i,j])).flat().filter(([i,j])=>i!==j);
const compute=(n,links)=>q.computeCausal(Array.from({length:n},(_,i)=>({key:'v'+i,title:'V'+i})),links.map(([a,b,p],k)=>({key:'l'+k,from:'v'+a,to:'v'+b,polarity:p??'+'})));
test('the example verifies with no diagnostic',async()=>{const r=await verify(example);assert.equal(r.outcome,'valid',JSON.stringify(r.diagnostics));assert.deepEqual(codes(r),[]);});
test('the loops of the example: R1 Customers and Word of mouth, B1 Customers, Crowding, Satisfaction, B2 Crowding and Hiring',()=>{
 const r=compute(5,[[0,1,'+'],[1,0,'+'],[0,2,'+'],[2,3,'-'],[3,0,'+'],[2,4,'+'],[4,2,'-']]);
 assert.deepEqual(r.loops.map(l=>[l.name,l.path,l.negatives,l.kind]),[['R1',[0,1],0,'reinforcing'],['B1',[0,2,3],1,'balancing'],['B2',[2,4],1,'balancing']]);
 assert.equal(q.causalCaption(5,7,r.loops,r.more),'5 variables, 7 links, 3 loops (1 reinforcing, 2 balancing)');
});
test('the search agrees with two independent enumerators on 300 small graphs (loops, order, names)',()=>{
 let seed=12345;const rnd=()=>(seed=(seed*1103515245+12345)%2147483648)/2147483648;
 for(let t=0;t<300;t++){
  const n=1+Math.floor(rnd()*5),edges=[];
  for(let i=0;i<n;i++)for(let j=0;j<n;j++)if(rnd()<(t%3===0?.7:.35))edges.push([i,j]);
  const signs=edges.map(()=>rnd()<.5?'+':'-'),r=compute(n,edges.map(([a,b],k)=>[a,b,signs[k]])),want=exhaustive(n,edges);
  assert.deepEqual(brute(n,edges),want,'the two enumerators agree');
  assert.deepEqual(r.loops.map(l=>l.path),want.slice(0,64),`graph ${t}`);
  let R=0,B=0;want.forEach((p,i)=>{const neg=p.filter((v,k)=>signs[edges.findIndex(([a,b])=>a===v&&b===p[(k+1)%p.length])]==='-').length,name=neg%2?'B'+ ++B:'R'+ ++R;assert.equal(r.loops[i].name,name);assert.equal(r.loops[i].negatives,neg);});
 }
});
test('a complete graph of four variables has 20 loops, of five exactly 84: the list stops at 64 with the same first 64 loops',()=>{
 const four=compute(4,complete(4));assert.equal(four.loops.length,20);assert.equal(four.more,false);
 assert.deepEqual([2,3,4].map(k=>four.loops.filter(l=>l.path.length===k).length),[6,8,6]);
 const five=compute(5,complete(5)),all=brute(5,complete(5));
 assert.equal(all.length,84);assert.deepEqual([1,2,3,4,5].map(k=>all.filter(l=>l.length===k).length),[0,10,20,30,24]);
 assert.equal(five.loops.length,64);assert.equal(five.more,true);assert.deepEqual(five.loops.map(l=>l.path),all.slice(0,64));
 assert.ok(five.issues.some(i=>i.code==='SBN-CAUSAL-LIMIT'));
 assert.equal(q.causalCaption(5,20,five.loops,five.more).includes('loops listed'),true);
});
test('the search stops on a graph with very many loops and on a long ring (bounded work, no recursion)',()=>{
 const big=compute(40,complete(40));assert.equal(big.loops.length,64);assert.equal(big.more,true);
 const ringEdges=Array.from({length:40},(_,i)=>[i,(i+1)%40]);assert.equal(compute(40,ringEdges).loops.length,1);
 const started=Date.now();compute(40,[...ringEdges,...Array.from({length:39},(_,i)=>[i+1,i])]);assert.ok(Date.now()-started<2000);
});
test('only the first 40 variables are searched; the ring through the 41st is not found, and a warning says so',()=>{
 const edges=[...Array.from({length:41},(_,i)=>[i,(i+1)%41]),[1,0]],r=compute(41,edges);
 assert.deepEqual(r.loops.map(l=>l.path),[[0,1]]);assert.ok(r.issues.some(i=>i.code==='SBN-CAUSAL-LIMIT'&&i.key==='v40'));
});
test('polarity words and signs; a missing or wrong polarity is in no loop',()=>{
 assert.deepEqual([' Positive ','NEGATIVE','+','-','',  'maybe',undefined].map(q.causalSign),[1,-1,1,-1,0,0,0]);
 const r=compute(2,[[0,1,'+'],[1,0,'maybe']]);assert.equal(r.loops.length,0);assert.equal(r.links[1].sign,0);
 assert.equal(compute(2,[[0,1,'-'],[1,0,'-']]).loops[0].kind,'reinforcing','two negative links are even');
});
test('a repeated link is kept once (the first written); a link to a non-variable is not drawn',()=>{
 const r=q.computeCausal([{key:'a',title:'A'},{key:'b',title:'B'}],[{key:'1',from:'a',to:'b',polarity:'+'},{key:'2',from:'a',to:'b',polarity:'-',note:'second'},{key:'3',from:'b',to:'x',polarity:'+'}]);
 assert.equal(r.links.length,1);assert.equal(r.links[0].sign,1);assert.equal(r.notDrawn.length,2);assert.ok(r.notDrawn[0].includes('second'));
 assert.deepEqual(r.issues.map(i=>[i.code,!!i.error]),[['SBN-CAUSAL-LINK',false],['SBN-CAUSAL-LINK',true]]);
});
test('the caption',()=>{
 assert.equal(q.causalCaption(1,1,[],false),'1 variable, 1 link, 0 loops (0 reinforcing, 0 balancing)');
 assert.equal(q.causalCaption(2,2,[{kind:'reinforcing'}],false),'2 variables, 2 links, 1 loop (1 reinforcing, 0 balancing)');
});
test('a clean diagram has no diagnostic at either level',async()=>{
 for(const level of['semantic','review']){const r=await verify(view(ring),level);assert.deepEqual(codes(r),[],level);}
});
test('a missing polarity is a warning while drafting and an error in a review; a wrong one is an error in both',async()=>{
 const text=variable('A','Savings')+variable('B','Interest')+link('A','B',{polarity:'positive'})+link('B','A');
 assert.equal(sev(await draft(text),'SBN-CAUSAL-POLARITY'),'warning');assert.equal(sev(await run(text),'SBN-CAUSAL-POLARITY'),'error');
 const wrong=variable('A','Savings')+variable('B','Interest')+link('A','B',{polarity:'maybe'});
 assert.equal(sev(await draft(wrong),'SBN-CAUSAL-POLARITY'),'error');assert.equal(sev(await run(wrong),'SBN-CAUSAL-POLARITY'),'error');
});
test('the draft view can be edited progressively: a variable and then a link with no polarity do not error while drafting',async()=>{
 const one=await draft(variable('A','Savings'));assert.ok(!one.diagnostics.some(d=>d.severity==='error'),JSON.stringify(one.diagnostics));
 const two=await draft(variable('A','Savings')+variable('B','Interest')+link('A','B'));assert.ok(!two.diagnostics.some(d=>d.severity==='error'),JSON.stringify(two.diagnostics));
});
test('titles, links and kinds',async()=>{
 const dup=await run(variable('A','Stock')+variable('B','STOCK')+link('A','B',{polarity:'+'})+link('B','A',{polarity:'+'}));assert.equal(sev(dup,'SBN-CAUSAL-VARIABLE'),'warning');
 const alone=await run(ring+variable('C','Weather'));assert.equal(sev(alone,'SBN-CAUSAL-VARIABLE'),'warning');
 const un=q.computeCausal([{key:'a',title:'A'},{key:'b',title:''}],[{key:'l',from:'a',to:'b',polarity:'+'}]);assert.deepEqual(un.issues.map(i=>[i.code,!!i.incomplete]),[['SBN-CAUSAL-VARIABLE',true]]);
 const twice=await run(ring+link('A','B',{polarity:'negative'}));assert.equal(sev(twice,'SBN-CAUSAL-LINK'),'warning');
 const kind=await run(variable('A','Savings',{kind:'stock'})+variable('B','Interest')+link('A','B',{kind:'flow',polarity:'+'}));assert.deepEqual(codes(kind).filter(c=>c==='SBN-CAUSAL-KIND').length,2);assert.equal(sev(kind,'SBN-CAUSAL-KIND'),'error');
 const wrongPlace=await run(variable('A','Savings',{kind:'link'})+variable('B','Interest')+link('A','B',{kind:'variable',polarity:'+'}));assert.equal(codes(wrongPlace).filter(c=>c==='SBN-CAUSAL-OUTSIDE').length,2);assert.equal(sev(wrongPlace,'SBN-CAUSAL-OUTSIDE'),'error');
 const empty=await run('');assert.equal(sev(empty,'SBN-CAUSAL-EMPTY'),'warning');
});
test('no loop and no judgement: a diagram with no loop has no diagnostic about it',async()=>{
 const r=await run(variable('A','Rain')+variable('B','Yield')+link('A','B',{polarity:'+'}));assert.deepEqual(codes(r),[]);
});
