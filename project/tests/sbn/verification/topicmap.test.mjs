import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const output=process.env.SBN_BUILD_ROOT??resolve('.work/builds/sbn');
const load=name=>import(pathToFileURL(resolve(output,`sbn/packages/${name}/src/index.js`)));
const {createRuntime,createCompleteRuntimeOptions}=await load('runtime');
const q=await import(pathToFileURL(resolve(output,'sbn/packages/profiles/src/topicmap.js')));
const example=readFileSync('website/examples/basics/233-doc-topicmap.sbnd','utf8');
const source=text=>({entry:'main.sbnd',files:[{id:'main.sbnd',text,revision:'1',encoding:'utf-8',writable:true}]});
async function verify(text,level='review'){const r=createRuntime(createCompleteRuntimeOptions());try{return await r.verifier.verifySources(source(text),{scope:{kind:'workarea'},purpose:'design',level});}finally{r.destroy();}}
const codes=r=>r.diagnostics.filter(d=>d.severity!=='info').map(d=>d.code);
const sev=(r,c)=>r.diagnostics.find(d=>d.code===c)?.severity;
const val=v=>typeof v==='string'?JSON.stringify(v):v;
const meta=(x,pad)=>Object.entries(x).filter(([,v])=>v!==undefined).map(([k,v])=>`${' '.repeat(pad)}metadata.x_topicmap.${k} ${val(v)}`).join('\n');
const map=(id,title,x={},pad=4)=>`${' '.repeat(pad)}element ${id} as container${title?' : '+title:''}\n${' '.repeat(pad+4)}with\n${meta({kind:'map',id:id.toLowerCase(),...x},pad+8)}\n`;
const topic=(id,title,x={},pad=4)=>`${' '.repeat(pad)}element ${id} as object${title?' : '+title:''}\n${' '.repeat(pad+4)}with\n${meta({kind:'topic',id:id.toLowerCase(),body:'Text of '+id,...x},pad+8)}\n`;
const inc=(a,b,order,extra={})=>`    connect ${a} to ${b} as assoc\n        with\n${meta({kind:'include',order,...extra},12)}\n`;
const xref=(a,b,link,extra={})=>`    connect ${a} to ${b} as assoc\n        with\n${meta({kind:'xref',link,...extra},12)}\n`;
const view=(options,...parts)=>`version sbnd_v1.00\n\nview V as doc.topicmap@1\n    with\n        id "v"\n${options?`        projection\n            options\n${Object.entries(options).map(([k,v])=>`                ${k} ${val(v)}`).join('\n')}\n`:''}${parts.join('')}`;
const base=()=>map('M1','Guide')+topic('T1','Alpha')+topic('T2','Beta')+inc('M1','T1',1)+inc('M1','T2',2);
const run=(options,...parts)=>verify(view(options,...parts),'review'),draft=(options,...parts)=>verify(view(options,...parts),'semantic');
const mm=(key,title,extra={})=>({key,title,kind:'map',id:key,...extra}), tt=(key,title,extra={})=>({key,title,kind:'topic',id:key,body:'Text',...extra});
const ii=(key,from,to,order,extra={})=>({key,from,to,kind:'include',order,...extra}), xx=(key,from,to,link,extra={})=>({key,from,to,kind:'xref',link,...extra});
test('the example verifies with no diagnostic',async()=>{const r=await verify(example);assert.equal(r.outcome,'valid',JSON.stringify(r.diagnostics));assert.deepEqual(codes(r),[]);});
test('the worked outline: numbers, reuse lines, also in n maps, chips and the tables',()=>{
 const r=q.computeTopicmap([mm('m0','Book'),mm('m1','Part one'),mm('m2','Part two')],[tt('t1','Alpha'),tt('t2','Beta'),tt('t3','Gamma')],
  [ii('i1','m0','m1',1),ii('i2','m0','m2',2),ii('i3','m1','t1',1),ii('i4','m1','t2',2),ii('i5','m2','t1',1),ii('i6','m2','t3',2),xx('x1','t2','t3','see also')],{});
 assert.equal(q.topicmapCaption(r.topics,r.maps,r.includes,r.xrefs),'3 topics, 3 maps, 6 includes, 1 cross-reference');
 assert.deepEqual(r.outline.map(l=>[l.kind,l.number,l.title,l.alsoIn,l.first]),[['root','','Book',0,''],['map','1','Part one',0,''],['topic','1.1','Alpha',1,''],['topic','1.2','Beta',0,''],['map','2','Part two',0,''],['reuse','2.1','Alpha',0,'1.1'],['topic','2.2','Gamma',0,'']]);
 assert.deepEqual(r.outline[3].chips,[{link:'see also',target:'Gamma',where:'2.2'}]);
 assert.deepEqual([r.shown,r.reused,r.rootTitle],[3,1,'Book']);
 assert.deepEqual(r.reuseRows,[['Alpha','t1','2','Part one, Part two'],['Beta','t2','1','Part one'],['Gamma','t3','1','Part two']]);
 assert.deepEqual(r.orderRows,[['Book','1','Part one','map'],['','2','Part two','map'],['Part one','1','Alpha','topic'],['','2','Beta','topic'],['Part two','1','Alpha','topic'],['','2','Gamma','topic']]);
 assert.deepEqual(r.issues,[]);
});
test('the order of the includes: by order number, equal numbers and unreadable numbers last in the order written',()=>{
 const r=q.computeTopicmap([mm('m','Guide')],[tt('a','A'),tt('b','B'),tt('c','C'),tt('d','D'),tt('e','E')],[ii('1','m','a',3),ii('2','m','b',1),ii('3','m','c','x'),ii('4','m','d',1),ii('5','m','e',2)],{});
 assert.deepEqual(r.outline.slice(1).map(l=>l.title),['B','D','E','A','C']);
 assert.equal(q.topicmapOrder('0012'),12);assert.equal(q.topicmapOrder(2.0),2);for(const bad of [0,'0','1.5',12345,'x','',-1,undefined,NaN])assert.equal(q.topicmapOrder(bad),undefined,String(bad));
 assert.ok(r.issues.some(i=>i.code==='SBN-TOPICMAP-ORDER'&&i.key==='4'&&!i.error),'equal orders are a warning');assert.ok(r.issues.some(i=>i.code==='SBN-TOPICMAP-ORDER'&&i.key==='3'&&i.error),'x is not an order');
});
test('a cycle is an error that names the cycle; the closing include is not followed',()=>{
 const r=q.computeTopicmap([mm('a','A'),mm('b','B'),mm('c','C')],[tt('t','Topic')],[ii('1','a','b',1),ii('2','b','c',1),ii('3','c','a',1),ii('4','c','t',2)],{root:'a'});
 assert.deepEqual(r.cycles,['A includes B includes C includes A']);
 assert.deepEqual(r.issues.filter(i=>i.code==='SBN-TOPICMAP-CYCLE').map(i=>[i.key,i.error]),[['3',true]]);
 assert.deepEqual(r.outline.map(l=>[l.kind,l.number]),[['root',''],['map','1'],['map','1.1'],['cycle','1.1.1'],['topic','1.1.2']]);
 const self=q.computeTopicmap([mm('a','A')],[],[ii('1','a','a',1)],{});assert.deepEqual(self.cycles,['A includes A']);
 const two=q.computeTopicmap([mm('a','A'),mm('b','B'),mm('c','C'),mm('d','D')],[],[ii('1','a','b',1),ii('2','b','a',1),ii('3','c','d',1),ii('4','d','c',1)],{});assert.equal(two.cycles.length,2);
});
test('the root: by id word ignoring capitals, else the first map that no other map includes, else the first map',()=>{
 const maps=[mm('a','A',{id:'Alpha'}),mm('b','B',{id:'beta'})],inc2=[ii('1','a','b',1)];
 assert.equal(q.computeTopicmap(maps,[],inc2,{}).rootTitle,'A');assert.equal(q.computeTopicmap(maps,[],inc2,{root:'BETA'}).rootTitle,'B');
 const bad=q.computeTopicmap(maps,[],inc2,{root:'zzz'});assert.equal(bad.rootTitle,'A');assert.ok(bad.issues.some(i=>i.code==='SBN-TOPICMAP-ROOT'&&i.error));
 assert.equal(q.computeTopicmap([mm('a','A'),mm('b','B')],[],[ii('1','a','b',1),ii('2','b','a',1)],{}).rootTitle,'A','every map is included');
 assert.equal(q.computeTopicmap([mm('a','A'),mm('b','B')],[],[ii('1','a','b',1)],{root:'b'}).rootTitle,'B');
});
test('a cross-reference to a topic that is not in the outline is a warning; one from a topic that is not shown is listed',()=>{
 const r=q.computeTopicmap([mm('m1','One'),mm('m2','Two')],[tt('a','A'),tt('b','B'),tt('c','C')],[ii('1','m1','a',1),ii('2','m2','b',1),ii('3','m2','c',2),xx('x1','a','b','go to'),xx('x2','c','a','back')],{root:'m1'});
 assert.deepEqual(r.issues.filter(i=>i.code==='SBN-TOPICMAP-TARGET').map(i=>[i.key,i.error]),[['x1',undefined]]);
 assert.deepEqual(r.outline[1].chips,[{link:'go to',target:'B',where:''}]);
 assert.ok(r.unreached.some(l=>l.startsWith('Topic C ')&&l.includes('Cross-references: back to A')),JSON.stringify(r.unreached));
 assert.ok(r.unreached.includes('Map Two (m2): not reached from the root.'));
});
test('a topic no map includes is a warning and says so in the list',()=>{
 const r=q.computeTopicmap([mm('m','Guide')],[tt('a','A'),tt('lone','Lone',{body:'Alone here.'})],[ii('1','m','a',1)],{});
 assert.deepEqual(r.issues.filter(i=>i.code==='SBN-TOPICMAP-UNUSED').map(i=>i.key),['lone']);assert.deepEqual(r.unreached,['Topic Lone (lone): Alone here. Not included by any map.']);
});
test('the depth limit: a map at the sixth level is not expanded and its includes are listed',()=>{
 const maps=Array.from({length:8},(_,i)=>mm('m'+i,'Level '+i)),incs=Array.from({length:7},(_,i)=>ii('i'+i,'m'+i,'m'+(i+1),1));
 const r=q.computeTopicmap(maps,[],incs,{});
 assert.deepEqual(r.outline.map(l=>l.kind),['root','map','map','map','map','map','map','limit']);assert.equal(r.outline.at(-2).number,'1.1.1.1.1.1');
 assert.ok(r.issues.some(i=>i.code==='SBN-TOPICMAP-LIMIT'&&!i.error));assert.ok(r.unreached.some(l=>l.startsWith('Map Level 7')));
});
test('more than 30 maps or 120 topics: the others are listed, not read',()=>{
 const r=q.computeTopicmap(Array.from({length:31},(_,i)=>mm('m'+i,'Map '+i)),Array.from({length:121},(_,i)=>tt('t'+i,'Topic '+i)),[ii('i','m0','t120',1),ii('j','m0','t0',1)],{});
 assert.deepEqual([r.maps,r.topics,r.includes],[30,120,1]);assert.equal(r.issues.filter(i=>i.code==='SBN-TOPICMAP-LIMIT').length,2);assert.equal(r.notDrawn.length,3);
});
test('a missing value is a warning while drafting and an error in a review; a wrong value is an error in both',async()=>{
 const cases=[
  ['SBN-TOPICMAP-TITLE',map('M1',undefined)+topic('T1','Alpha')+inc('M1','T1',1)],
  ['SBN-TOPICMAP-TITLE',map('M1','Guide')+topic('T1',undefined)+inc('M1','T1',1)],
  ['SBN-TOPICMAP-ID',map('M1','Guide',{id:undefined})+topic('T1','Alpha')+inc('M1','T1',1)],
  ['SBN-TOPICMAP-ID',map('M1','Guide')+topic('T1','Alpha',{id:undefined})+inc('M1','T1',1)],
  ['SBN-TOPICMAP-BODY',map('M1','Guide')+topic('T1','Alpha',{body:undefined})+inc('M1','T1',1)],
  ['SBN-TOPICMAP-ORDER',map('M1','Guide')+topic('T1','Alpha')+inc('M1','T1',undefined)],
  ['SBN-TOPICMAP-XREF',base()+xref('T1','T2',undefined)],
  ['SBN-TOPICMAP-KIND',base()+`    connect T1 to T2 as assoc\n        with\n${meta({link:'x'},12)}\n`],
 ];
 for(const [code,...parts] of cases){const d=await draft(undefined,...parts),r=await run(undefined,...parts);assert.ok(codes(d).includes(code),code+' '+JSON.stringify(d.diagnostics));assert.equal(sev(d,code),'warning',code+' while drafting');assert.equal(sev(r,code),'error',code+' in a review');}
});
test('each wrong value is an error and each other rule gives its code and severity',async()=>{
 assert.deepEqual(codes(await run(undefined,base()+xref('T1','T2','see'))),[]);
 const cases=[
  ['SBN-TOPICMAP-KIND','error',undefined,map('M1','Guide',{kind:'book'})+topic('T1','Alpha')+inc('M1','T1',1)],
  ['SBN-TOPICMAP-KIND','error',undefined,base()+topic('T3','Gamma',{kind:'chapter'})],
  ['SBN-TOPICMAP-KIND','error',undefined,base()+xref('T1','T2','see',{kind:'link'})],
  ['SBN-TOPICMAP-ID','error',undefined,map('M1','Guide',{id:'two words'})+topic('T1','Alpha')+inc('M1','T1',1)],
  ['SBN-TOPICMAP-ID','error',undefined,map('M1','Guide',{id:'same'})+topic('T1','Alpha',{id:'SAME'})+inc('M1','T1',1)],
  ['SBN-TOPICMAP-INCLUDE','error',undefined,base()+inc('T1','T2',3)],
  ['SBN-TOPICMAP-INCLUDE','error',undefined,base()+inc('T1','M1',3)],
  ['SBN-TOPICMAP-INCLUDE','warning',undefined,base()+topic('T3','Gamma')+inc('M1','T3',3,{link:'a link'})],
  ['SBN-TOPICMAP-ORDER','error',undefined,map('M1','Guide')+topic('T1','Alpha')+inc('M1','T1',0)],
  ['SBN-TOPICMAP-ORDER','error',undefined,map('M1','Guide')+topic('T1','Alpha')+inc('M1','T1','first')],
  ['SBN-TOPICMAP-ORDER','warning',undefined,map('M1','Guide')+topic('T1','Alpha')+topic('T2','Beta')+inc('M1','T1',1)+inc('M1','T2',1)],
  ['SBN-TOPICMAP-XREF','error',undefined,base()+xref('M1','T2','see')],
  ['SBN-TOPICMAP-XREF','error',undefined,base()+xref('T1','T1','see')],
  ['SBN-TOPICMAP-XREF','warning',undefined,base()+xref('T1','T2','see',{order:4})],
  ['SBN-TOPICMAP-DUPLICATE','warning',undefined,map('M1','Guide')+topic('T1','Alpha')+topic('T2','ALPHA')+inc('M1','T1',1)+inc('M1','T2',2)],
  ['SBN-TOPICMAP-DUPLICATE','warning',undefined,base()+inc('M1','T1',5)],
  ['SBN-TOPICMAP-DUPLICATE','warning',undefined,base()+xref('T1','T2','See')+xref('T1','T2','see')],
  ['SBN-TOPICMAP-CYCLE','error',undefined,map('M1','Guide')+map('M2','Part')+topic('T1','Alpha')+inc('M1','M2',1)+inc('M2','M1',1)+inc('M2','T1',2)],
  ['SBN-TOPICMAP-ROOT','error',{root:'nothing'},base()],
  ['SBN-TOPICMAP-UNUSED','warning',undefined,base()+topic('T3','Gamma')],
  ['SBN-TOPICMAP-TARGET','warning',{root:'m1'},map('M1','Guide')+map('M2','Other')+topic('T1','Alpha')+topic('T2','Beta')+inc('M1','T1',1)+inc('M2','T2',1)+xref('T1','T2','see')],
  ['SBN-TOPICMAP-EMPTY','warning',undefined,map('M1','Guide')+topic('T1','Alpha')],
  ['SBN-TOPICMAP-EMPTY','warning',undefined,''],
 ];
 for(const [code,severity,options,...parts] of cases){const r=await run(options,...parts),d=await draft(options,...parts);assert.ok(codes(r).includes(code),code+' '+JSON.stringify(r.diagnostics)+parts.join('').slice(-200));assert.equal(sev(r,code),severity,code);assert.equal(sev(d,code),severity,code+' while drafting');}
});
test('an element written inside a map or a topic is an error and the inner one is still counted',()=>{
 const r=q.computeTopicmap([mm('m','Guide',{members:['t']})],[tt('t','Alpha',{members:['u']}),tt('u','Beta')],[ii('1','m','t',1),ii('2','m','u',2)],{});
 assert.deepEqual(r.issues.filter(i=>i.code==='SBN-TOPICMAP-OUTSIDE').map(i=>[i.key,i.error]),[['t',true],['u',true]]);assert.deepEqual([r.maps,r.topics],[1,2]);
});
test('the limits of the compute module match the rules text',()=>{assert.deepEqual([q.TOPICMAP_MAX_TOPICS,q.TOPICMAP_MAX_MAPS,q.TOPICMAP_MAX_DEPTH],[120,30,6]);});
test('nothing is published, converted or run: the module says nothing about DITA or a publication',()=>{
 assert.ok(!q.computeTopicmap.toString().match(/\b(dita|publish\w*|xsl|score|rank|best|worst)\b/i));
});
