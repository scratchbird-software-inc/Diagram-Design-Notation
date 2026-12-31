import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const output=process.env.SBN_BUILD_ROOT??resolve('.work/builds/sbn');
const load=name=>import(pathToFileURL(resolve(output,`sbn/packages/${name}/src/index.js`)));
const {createRuntime,createCompleteRuntimeOptions}=await load('runtime');
const {createCompletePresentationPack}=await load('presentation');
const {getProfile}=await load('profiles');
const q=await import(pathToFileURL(resolve(output,'sbn/packages/profiles/src/tm.js')));
const example=readFileSync('website/examples/basics/189-threat-model.sbnd','utf8');
const source=text=>({entry:'main.sbnd',files:[{id:'main.sbnd',text,revision:'1',encoding:'utf-8',writable:true}]});
const context={checkpoint:async()=>{}};
async function verify(text,level='review'){const r=createRuntime(createCompleteRuntimeOptions());try{return await r.verifier.verifySources(source(text),{scope:{kind:'workarea'},purpose:'design',level});}finally{r.destroy();}}
async function scene(text,id='model'){
 const runtime=createRuntime(createCompleteRuntimeOptions());
 try{
  await runtime.open(source(text));
  const snapshot=runtime.snapshot(),definition=createCompletePresentationPack().registrations.projections.find(p=>p.id===getProfile('tm.model@1').projection);
  const input={snapshot,scope:{kind:'view',target:{file:'main.sbnd',id}},resolvedProperties:{},fontGeneration:'f',styleGeneration:'s'};
  const requests=await definition.measure(input,context);
  return await definition.project(input,{revision:snapshot.revision,versions:snapshot.versions,fingerprint:snapshot.semanticFingerprint,fontGeneration:'f',coverage:snapshot.coverage,measurements:Object.fromEntries(requests.map(r=>[r.id,{width:r.text.length*7}]))},context);
 }finally{runtime.destroy();}
}
const texts=item=>(item.primitives??[]).filter(p=>p.kind==='text').flatMap(p=>p.runs.map(r=>r.text));
const diagnostics=report=>report.diagnostics.filter(d=>d.severity!=='info');
const codes=report=>diagnostics(report).map(d=>d.code);
const severity=(report,code)=>diagnostics(report).find(d=>d.code===code)?.severity;
const val=v=>typeof v==='string'?JSON.stringify(v):v;
const meta=x=>Object.entries(x).filter(([,v])=>v!==undefined).map(([k,v])=>`metadata.x_tm.${k} ${val(v)}`);
const withBlock=(ind,lines)=>lines.length?`${' '.repeat(ind)}with\n${lines.map(l=>' '.repeat(ind+4)+l).join('\n')}\n`:'';
const asset=(id,title,x=0,y=0,m={},ind=4)=>`${' '.repeat(ind)}element ${id} as object : ${title}\n${withBlock(ind+4,[...meta({kind:'asset',...m}),...(x===null?[]:[`position.x ${x}`,`position.y ${y}`])])}`;
const threat=(id,title,m={})=>`    element ${id} as object : ${title}\n${withBlock(8,meta({kind:'threat',...m}))}`;
const boundary=(id,title,children,ind=4)=>`${' '.repeat(ind)}element ${id} as container : ${title}\n${withBlock(ind+4,meta({kind:'boundary'}))}${children}`;
const flow=(a,b,m={})=>`    connect ${a} to ${b} as assoc\n${withBlock(8,meta({kind:'flow',...m}))}`;
const OPT={tm_checklist:'STRIDE'};
const view=(options,...parts)=>`version sbnd_v1.00\n\nview model as tm.model@1\n    with\n        id "model"\n${Object.keys(options).length?`        projection\n            options\n${Object.entries(options).map(([k,v])=>`                ${k} ${JSON.stringify(v)}\n`).join('')}`:''}${parts.join('')}`;
const BASE=[asset('A','Web shop',0,0,{type:'process'}),asset('B','Database',300,0,{type:'store'}),flow('A','B',{name:'save order'})];
const all=async(text,id)=>(await scene(text,id)).upsert.flatMap(texts);

test('the example verifies with no diagnostic at review level and draws the band, the assets, the flows, the table and the caption',async()=>{
 const report=await verify(example);
 assert.equal(report.outcome,'valid',JSON.stringify(report.diagnostics));
 assert.deepEqual(codes(report),[]);
 const t=await all(example,'shop-threats');
 for(const s of ['Checklist: STRIDE','Review: Reviewed by Priya Nair and Tom Eze on 2026-11-20','Customer','external','Public zone','Private network','checkout request','No.','Threat','Category','Target','Status','Mitigations','Evidence','HTTPS only','mitigated','transferred','6 assets, 7 flows, 2 boundaries, 9 threats: 4 open, 3 mitigated, 1 accepted, 1 transferred'])assert.ok(t.includes(s)||t.join(' | ').includes(s),s);
});
test('mitigations are split at every semicolon, trimmed, empty items dropped',()=>{
 assert.deepEqual(q.tmItems('a; b ;c'),['a','b','c']);assert.deepEqual(q.tmItems('a;;c;'),['a','c']);assert.deepEqual(q.tmItems(''),[]);assert.deepEqual(q.tmItems(5),[]);
});
test('the caption counts in a fixed order, leaves out zeros, uses singular forms and counts a threat with another status in the threat count only',()=>{
 const run=(n,items,flows=[])=>q.computeTm(items,[],flows,'x');
 const t=(i,status)=>({key:'t'+i,title:'T'+i,kind:'threat',target:'A',status});
 const a=[{key:'A',title:'A'}];
 assert.equal(q.tmCaption(run(0,[...a,t(1,'open'),t(2,'open'),t(3,'transferred'),t(4,'mitigated')])),'1 asset, 4 threats: 2 open, 1 mitigated, 1 transferred');
 assert.equal(q.tmCaption(run(0,[...a,t(1,'Open'),t(2,undefined)])),'1 asset, 2 threats');
 assert.equal(q.tmCaption(run(0,[])),'0 assets');
 const r=q.computeTm([{key:'A',title:'A'},{key:'B',title:'B'}],[{key:'Z',title:'Z',members:['A']}],[{key:'f',from:'A',to:'B',name:'n'}],'x');
 assert.equal(q.tmCaption(r),'2 assets, 1 flow, 1 boundary');
});
test('SBN-TM-CHECKLIST is a warning while drafting and an error in a review',async()=>{
 const text=view({},...BASE);
 const d=await verify(text,'semantic'),r=await verify(text,'review');
 assert.equal(d.outcome,'valid');assert.deepEqual(codes(d),['SBN-TM-CHECKLIST']);assert.equal(severity(d,'SBN-TM-CHECKLIST'),'warning');
 assert.equal(r.outcome,'invalid');assert.equal(severity(r,'SBN-TM-CHECKLIST'),'error');
 assert.deepEqual(codes(await verify(view({tm_scope:'x'},...BASE),'semantic')),['SBN-TM-CHECKLIST']);
 assert.deepEqual(codes(await verify(view(OPT,...BASE),'review')),[]);
});
test('SBN-TM-STATUS: an unknown word (also in other capitals) is an error, a missing status a warning while drafting and an error in a review; the threat is still numbered and listed',async()=>{
 for(const word of ['closed','Open']){
  const text=view(OPT,...BASE,threat('T1','Data is read',{target:'Database',category:'Information disclosure',status:word}));
  const r=await verify(text,'semantic');assert.equal(r.outcome,'invalid',word);assert.deepEqual(codes(r),['SBN-TM-STATUS']);
  const t=await all(text);assert.ok(t.includes(word));assert.ok(t.includes('Data is read'));assert.ok(t.includes('1'));
 }
 const text=view(OPT,...BASE,threat('T1','Data is read',{target:'Database'}));
 const d=await verify(text,'semantic'),r=await verify(text,'review');
 assert.equal(d.outcome,'valid');assert.deepEqual(codes(d),['SBN-TM-STATUS']);assert.equal(severity(d,'SBN-TM-STATUS'),'warning');assert.equal(severity(r,'SBN-TM-STATUS'),'error');
});
test('SBN-TM-TARGET: missing and unmatched are errors, two matches a warning; the match ignores capitals and spaces at both ends only; a flow name is a target',async()=>{
 const ok=(t)=>view(OPT,...BASE,threat('T1','Threat',{target:t,status:'open'}));
 assert.deepEqual(codes(await verify(ok('  dataBASE '),'review')),[]);
 assert.deepEqual(codes(await verify(ok('Save Order'),'review')),[]);
 for(const bad of [undefined,'Nothing','Web   shop']){const r=await verify(ok(bad),'semantic');assert.equal(r.outcome,'invalid',String(bad));assert.deepEqual(codes(r),['SBN-TM-TARGET']);}
 const two=view(OPT,...BASE,asset('C','database',600,0),threat('T1','Threat',{target:'DATABASE',status:'open'}));
 const r=await verify(two,'review');assert.equal(r.outcome,'valid');assert.deepEqual(codes(r).sort(),['SBN-TM-DUPLICATE','SBN-TM-TARGET']);assert.equal(severity(r,'SBN-TM-TARGET'),'warning');
 const s=await scene(two);const badges=s.upsert.filter(i=>i.bounds.width===18&&i.bounds.height===18);assert.equal(badges.length,2,'a badge on each match');
});
test('SBN-TM-FLOW: a flow to a boundary or a threat and a flow from an asset to itself are errors and are not drawn or counted',async()=>{
 const to=view(OPT,...BASE,boundary('Z','Zone',asset('C','Cache',0,200,{},8)),flow('A','Z',{name:'bad flow'}));
 const r=await verify(to,'semantic');assert.equal(r.outcome,'invalid');assert.ok(codes(r).includes('SBN-TM-FLOW'));
 const t=await all(to);assert.ok(!t.some(x=>x==='bad flow'));assert.ok(t.join(' | ').includes('3 assets, 1 flow, 1 boundary'));
 const self=view(OPT,...BASE,flow('A','A',{name:'loop'}));
 const s=await verify(self,'semantic');assert.equal(s.outcome,'invalid');assert.deepEqual(codes(s),['SBN-TM-FLOW']);
 assert.ok(!(await all(self)).includes('loop'));
});
test('SBN-TM-MITIGATION and SBN-TM-EVIDENCE are warnings only for the statuses that name them',async()=>{
 const run=async(m)=>verify(view(OPT,...BASE,threat('T1','Threat',{target:'Database',...m})),'review');
 assert.deepEqual(codes(await run({status:'mitigated',evidence:'scan'})),['SBN-TM-MITIGATION']);
 assert.deepEqual(codes(await run({status:'mitigated',mitigations:'TLS'})),['SBN-TM-EVIDENCE']);
 assert.deepEqual(codes(await run({status:'accepted'})),['SBN-TM-EVIDENCE']);
 for(const s of ['open','transferred'])assert.deepEqual(codes(await run({status:s})),[],s);
 assert.deepEqual(codes(await run({status:'mitigated',mitigations:' ; ',evidence:'scan'})),['SBN-TM-MITIGATION']);
});
test('SBN-TM-NEST: a boundary may hold a boundary (two deep), a third level, a threat or a flow member and anything inside an asset are errors',async()=>{
 const deep=(n)=>{let inner=asset('C','Cache',0,0,{},4+4*(n+1));for(let i=n;i>=1;i--)inner=boundary('Z'+i,'Zone '+i,inner,4+4*i-4+0);return inner;};
 const two=view(OPT,boundary('Z1','Outer',boundary('Z2','Inner',asset('C','Cache',0,0,{},12),8)),threat('T1','Threat',{target:'Cache',status:'open'}));
 assert.deepEqual(codes(await verify(two,'review')),[]);
 const three=view(OPT,boundary('Z1','Outer',boundary('Z2','Inner',boundary('Z3','Innermost',asset('C','Cache',0,0,{},16),12),8)));
 const r=await verify(three,'semantic');assert.equal(r.outcome,'invalid');assert.deepEqual(codes(r),['SBN-TM-NEST']);
 const inThreat=view(OPT,...BASE,boundary('Z','Zone',threat('T1','Threat',{target:'Web shop',status:'open'}).replace(/^    /gm,'        ')));
 const t=await verify(inThreat,'semantic');assert.ok(codes(t).includes('SBN-TM-NEST'));
 const flowIn=q.computeTm([{key:'A',title:'A'},{key:'B',title:'B'}],[{key:'Z',title:'Z',members:['f']}],[{key:'f',from:'A',to:'B',name:'n'}],'x');
 assert.ok(flowIn.issues.some(i=>i.code==='SBN-TM-NEST'&&i.key==='f'));
 const inAsset=q.computeTm([{key:'A',title:'A',members:['B']},{key:'B',title:'B'}],[],[],'x');
 assert.ok(inAsset.issues.some(i=>i.code==='SBN-TM-NEST'&&i.key==='A'));
});
test('a boundary two deep gives its asset a chain of two and a flow out of it crosses both; a flow between assets of one boundary crosses none',()=>{
 const r=q.computeTm([{key:'A',title:'A'},{key:'B',title:'B'},{key:'C',title:'C'},{key:'D',title:'D'}],[{key:'Z1',title:'Outer',members:['Z2','C']},{key:'Z2',title:'Inner',members:['A','B']}],
  [{key:'f1',from:'A',to:'B'},{key:'f2',from:'A',to:'C'},{key:'f3',from:'A',to:'D'},{key:'f4',from:'D',to:'A'}],'x');
 assert.deepEqual(r.assets.map(a=>a.chain),[['Z2','Z1'],['Z2','Z1'],['Z1'],[]]);
 assert.deepEqual(r.flows.map(f=>f.crossings),[[],['Z2'],['Z2','Z1'],['Z1','Z2']]);
 assert.deepEqual(r.boundaries.map(b=>b.depth),[1,2]);
});
test('SBN-TM-DUPLICATE: two assets, two flows or two threats with the same text (ignoring capitals and extra spaces) are warnings',async()=>{
 const text=view(OPT,...BASE,asset('C',' web  SHOP ',600,0),flow('A','B',{name:'SAVE order'}),threat('T1','Same threat',{target:'Database',status:'open'}),threat('T2','same  threat',{target:'Database',status:'open'}));
 const r=await verify(text,'review');assert.equal(r.outcome,'valid');assert.equal(codes(r).filter(c=>c==='SBN-TM-DUPLICATE').length,3);assert.ok(!codes(r).some(c=>c!=='SBN-TM-DUPLICATE'&&c!=='SBN-TM-TARGET'),codes(r).join());
});
test('SBN-TM-EMPTY: no asset is a warning; assets with no threats are not a diagnostic',async()=>{
 const r=await verify(view(OPT,'    element N as note : Nothing yet\n'),'review');assert.equal(r.outcome,'valid');assert.deepEqual(codes(r),['SBN-TM-EMPTY']);
 assert.ok((await all(view(OPT,'    element N as note : Nothing yet\n'))).includes('0 assets'));
 assert.deepEqual(codes(await verify(view(OPT,...BASE),'review')),[]);
});
test('SBN-TM-KIND: an unknown kind is an error and the element is not read but its title is drawn',async()=>{
 const text=view(OPT,...BASE,'    element X as object : Odd thing\n        with\n            metadata.x_tm.kind actor\n');
 const r=await verify(text,'semantic');assert.equal(r.outcome,'invalid');assert.deepEqual(codes(r),['SBN-TM-KIND']);
 assert.ok((await all(text)).join(' | ').includes('Odd thing'));
});
test('an asset with no position stands in a row under the diagram and the page says so; an asset in a boundary with no position says which one',async()=>{
 const text=view(OPT,boundary('Z','Zone',asset('C','Cache',null,0,{},8)),asset('A','Web shop',0,0),asset('B','Store',null,0));
 const r=await verify(text,'review');assert.deepEqual(codes(r),[]);
 const s=await scene(text),t=s.upsert.flatMap(texts).join(' | ');
 assert.ok(t.includes('No position is written'));assert.ok(t.includes('Cache (written inside Zone)'));assert.ok(t.includes('These boundaries have no asset with a position'));
});
test('every authored text is drawn, even when it is long, and the cells grow instead of cutting it',async()=>{
 const long='A very long text that has many words and must wrap in its place and still be drawn in full whatever the width of the column';
 const text=view({tm_checklist:long,tm_scope:long,tm_review:long},asset('A',long,0,0,{type:long,note:long}),asset('B','Other',400,0),flow('A','B',{name:long,data:long,protocol:long}),
  threat('T1',long,{target:long,category:long,status:'mitigated',mitigations:long+'; '+long,evidence:long,note:long}));
 const t=(await all(text)).join(' ');
 for(const word of ['very','long','text','full','whatever','column'])assert.ok(t.includes(word),word);
 assert.ok((t.match(/whatever the/g)||[]).length>=8,String((t.match(/whatever the/g)||[]).length));
});
