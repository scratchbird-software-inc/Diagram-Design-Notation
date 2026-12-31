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
const k=await import(pathToFileURL(resolve(output,'sbn/packages/profiles/src/kano.js')));
const example=readFileSync('website/examples/basics/185-kano-model.sbnd','utf8');
const source=text=>({entry:'main.sbnd',files:[{id:'main.sbnd',text,revision:'1',encoding:'utf-8',writable:true}]});
const context={checkpoint:async()=>{}};
async function verify(text,level='review'){const r=createRuntime(createCompleteRuntimeOptions());try{return await r.verifier.verifySources(source(text),{scope:{kind:'workarea'},purpose:'design',level});}finally{r.destroy();}}
async function scene(text,id='kano'){
 const runtime=createRuntime(createCompleteRuntimeOptions());
 try{
  await runtime.open(source(text));
  const snapshot=runtime.snapshot(),definition=createCompletePresentationPack().registrations.projections.find(p=>p.id===getProfile('kano.model@1').projection);
  const input={snapshot,scope:{kind:'view',target:{file:'main.sbnd',id}},resolvedProperties:{},fontGeneration:'f',styleGeneration:'s'};
  const requests=await definition.measure(input,context);
  return await definition.project(input,{revision:snapshot.revision,versions:snapshot.versions,fingerprint:snapshot.semanticFingerprint,fontGeneration:'f',coverage:snapshot.coverage,measurements:Object.fromEntries(requests.map(r=>[r.id,{width:r.text.length*9}]))},context);
 }finally{runtime.destroy();}
}
const texts=item=>(item.primitives??[]).filter(p=>p.kind==='text').flatMap(p=>p.runs.map(r=>r.text));
const diagnostics=report=>report.diagnostics.filter(d=>d.severity!=='info');
const codes=report=>diagnostics(report).map(d=>d.code);
const severity=(report,code)=>diagnostics(report).find(d=>d.code===code)?.severity;
const val=v=>JSON.stringify(v);
const TABLE='like/like=questionable, like/expect=attractive, like/neutral=attractive, like/tolerate=attractive, like/dislike=one-dimensional, expect/like=reverse, expect/expect=indifferent, expect/neutral=indifferent, expect/tolerate=indifferent, expect/dislike=must-be, neutral/like=reverse, neutral/expect=indifferent, neutral/neutral=indifferent, neutral/tolerate=indifferent, neutral/dislike=must-be, tolerate/like=reverse, tolerate/expect=indifferent, tolerate/neutral=indifferent, tolerate/tolerate=indifferent, tolerate/dislike=must-be, dislike/like=reverse, dislike/expect=reverse, dislike/neutral=reverse, dislike/tolerate=reverse, dislike/dislike=questionable';
const meta=(x,ind)=>Object.keys(x).length?`${ind}    with\n${Object.entries(x).map(([k2,v])=>`${ind}        metadata.x_kano.${k2} ${typeof v==='number'?v:val(v)}\n`).join('')}`:'';
const response=(id,f,d,x={},indent='    ')=>`${indent}element ${id} as object\n${meta({kind:'response',...(f===undefined?{}:{functional:f}),...(d===undefined?{}:{dysfunctional:d}),...x},indent)}`;
const feature=(id,title,responses,x={})=>`    element ${id} as container : ${title}\n${meta({kind:'feature',...x},'    ')}${responses.map(r=>response(r[0],r[1],r[2],r[3]??{},'        ')).join('')}`;
const view=(table,...parts)=>`version sbnd_v1.00\n\nview kano as kano.model@1\n    with\n        id "kano"\n${table===undefined?'':`        projection\n            options\n                kano_table ${val(table)}\n`}${parts.join('')}`;
const one=(f,d)=>view(TABLE,feature('F1','Offline',[['R1',f,d]]));

test('the example verifies with no diagnostics at review level and draws the table, the bars, the counts and the caption',async()=>{
 const report=await verify(example);
 assert.equal(report.outcome,'valid',JSON.stringify(report.diagnostics));
 assert.deepEqual(codes(report),[]);
 const u=(await scene(example,'survey')).upsert,t=u.flatMap(texts),all=t.join(' | ');
 for(const s of ['Classification table','Dark theme','11 responses','most common: attractive','most common: must-be','most common: indifferent','most common: tie','9 responses','4 features, 42 responses','questionable','one-dimensional'])assert.ok(all.includes(s),s);
 assert.ok(t.join(' ').includes('attractive 6, one-dimensional 3, must-be 1, indifferent 1, reverse 0, questionable 0'));
 assert.ok(all.includes('Chen: On the train every day'));
});
test('a response is classified only by the author\'s table: the pair is looked up as functional/dysfunctional',()=>{
 const table=k.kanoParseTable('like/dislike=one-dimensional, dislike/like=reverse');
 assert.equal(table.cells.get('like/dislike'),'one-dimensional');assert.equal(table.cells.get('dislike/like'),'reverse');assert.equal(table.cells.get('like/like'),undefined);
 const f=k.computeKano([{key:'f',title:'F',members:['a','b','c']}],[{key:'a',title:'',functional:'like',dysfunctional:'dislike'},{key:'b',title:'',functional:'dislike',dysfunctional:'like'},{key:'c',title:'',functional:'like',dysfunctional:'like'}],'like/dislike=one-dimensional, dislike/like=reverse');
 assert.deepEqual(f.features[0].responses.map(r=>r.category),['one-dimensional','reverse',undefined]);
 assert.deepEqual(f.features[0].counts,[0,1,0,0,1,0]);
 assert.deepEqual(f.issues.map(i=>i.code),['SBN-KANO-CELL']);
 assert.equal(k.KANO_CATEGORIES.join(),'attractive,one-dimensional,must-be,indifferent,reverse,questionable');assert.equal(k.KANO_ANSWERS.join(),'like,expect,neutral,tolerate,dislike');
});
test('the most common category is named only when exactly one category has the highest count',()=>{
 const rs=(...cs)=>cs.map((c,i)=>({key:'r'+i,title:'',functional:c==='a'?'like':'like',dysfunctional:c==='a'?'neutral':'dislike'}));
 const run=(...cs)=>k.computeKano([{key:'f',title:'F',members:cs.map((_,i)=>'r'+i)}],rs(...cs),'like/neutral=attractive, like/dislike=one-dimensional').features[0].mostCommon;
 assert.equal(run('a','a','o'),'most common: attractive');assert.equal(run('a','o'),'most common: tie');assert.equal(run('o','o','o','a','a'),'most common: one-dimensional');
 assert.equal(k.computeKano([{key:'f',title:'F',members:[]}],[],TABLE).features[0].mostCommon,'no responses');
 const none=k.computeKano([{key:'f',title:'F',members:['r0']}],[{key:'r0',title:'',functional:'like',dysfunctional:'like'}],'like/dislike=one-dimensional').features[0];
 assert.equal(none.mostCommon,'most common: none');assert.equal(none.responses.length,1);assert.equal(none.counts.reduce((a,b)=>a+b,0),0);
});
test('SBN-KANO-TABLE: no table is a warning while drafting, an error in a review; a part that does not read, an unknown word and a cell written twice with different categories are errors drawn as written',async()=>{
 const none=view(undefined,feature('F1','Offline',[['R1','like','dislike']]));
 const d=await verify(none,'semantic'),rv=await verify(none,'review');
 assert.equal(d.outcome,'valid');assert.deepEqual(codes(d),['SBN-KANO-TABLE']);assert.equal(severity(d,'SBN-KANO-TABLE'),'warning');assert.equal(rv.outcome,'invalid');assert.equal(severity(rv,'SBN-KANO-TABLE'),'error');
 assert.ok((await scene(none)).upsert.flatMap(texts).join(' ').includes('No kano_table is written'));
 for(const [bad,shown] of [['like/like questionable','Table part not read: like/like questionable'],['like/like=maybe','Table part not read: like/like=maybe'],['Like/like=questionable','Table part not read: Like/like=questionable'],['like/hate=attractive','Table part not read: like/hate=attractive'],['like=attractive','Table part not read: like=attractive']]){
  const text=view(bad+', like/dislike=one-dimensional',feature('F1','Offline',[['R1','like','dislike']]));
  const r=await verify(text,'semantic');assert.equal(r.outcome,'invalid',bad);assert.deepEqual(codes(r),['SBN-KANO-TABLE'],bad);assert.equal(severity(r,'SBN-KANO-TABLE'),'error');
  assert.ok((await scene(text)).upsert.flatMap(texts).join(' ').includes(shown),bad);
 }
 const twice=view('like/like=questionable, like/like=attractive, like/dislike=one-dimensional',feature('F1','Offline',[['R1','like','dislike']]));
 const r=await verify(twice,'semantic');assert.deepEqual(codes(r),['SBN-KANO-TABLE']);assert.ok((await scene(twice)).upsert.flatMap(texts).join(' ').includes('Table cell written twice, not used: like/like=attractive'));
 const same=view('like/like=questionable, like/like=questionable, like/dislike=one-dimensional',feature('F1','Offline',[['R1','like','dislike']]));
 assert.deepEqual(codes(await verify(same,'review')),[]);
});
test('SBN-KANO-ANSWER: a missing or unknown functional or dysfunctional word is an error; the response is counted and drawn as not classified',async()=>{
 for(const [f,d] of [[undefined,'dislike'],['like',undefined],['Like','dislike'],['love','dislike'],['like','   ']]){
  const text=one(f,d),r=await verify(text,'semantic');
  assert.equal(r.outcome,'invalid',String([f,d]));assert.deepEqual([...new Set(codes(r))],['SBN-KANO-ANSWER'],String([f,d]));assert.equal(severity(r,'SBN-KANO-ANSWER'),'error');
  const t=(await scene(text)).upsert.flatMap(texts).join(' ');assert.ok(t.includes('1 response'));assert.ok(t.includes('not classified: 1'));assert.ok(t.includes(`Not classified, a response: ${(f||'').trim()||'-'}/${(d||'').trim()||'-'}`),t);
 }
});
test('SBN-KANO-CELL: a valid pair that the author\'s table does not hold is an error, but only when a table is written',async()=>{
 const text=view('like/dislike=one-dimensional',feature('F1','Offline',[['R1','like','neutral'],['R2','like','dislike']]));
 const r=await verify(text,'semantic');assert.equal(r.outcome,'invalid');assert.deepEqual(codes(r),['SBN-KANO-CELL']);assert.equal(severity(r,'SBN-KANO-CELL'),'error');
 const t=(await scene(text)).upsert.flatMap(texts).join(' | ');assert.ok(t.includes('2 responses'));assert.ok(t.includes('not classified: 1'));assert.ok(t.includes('most common: one-dimensional'));
 const none=view(undefined,feature('F1','Offline',[['R1','like','neutral']]));
 assert.deepEqual(codes(await verify(none,'semantic')),['SBN-KANO-TABLE']);
});
test('SBN-KANO-KIND: an unknown kind is an error; an object of another kind is not counted and a feature of another kind is still drawn; both words are drawn as written',async()=>{
 const odd=view(TABLE,feature('F1','Offline',[['R1','like','dislike'],['R2','like','dislike',{kind:'wish'}]]));
 const r=await verify(odd,'semantic');assert.equal(r.outcome,'invalid');assert.deepEqual(codes(r),['SBN-KANO-KIND']);
 const t=(await scene(odd)).upsert.flatMap(texts).join(' | ');assert.ok(t.includes('1 response'));assert.ok(t.includes('Not a response'));assert.ok(t.includes('kind wish'));
 const feat=view(TABLE,feature('F1','Offline',[['R1','like','dislike']],{kind:'group'}));
 const r2=await verify(feat,'semantic');assert.deepEqual(codes(r2),['SBN-KANO-KIND']);assert.ok((await scene(feat)).upsert.flatMap(texts).join(' | ').includes('Kind not read: group'));
});
test('SBN-KANO-OUTSIDE: a response outside every feature, a feature in a feature and an object in an object are errors, drawn as written and not counted',async()=>{
 const outside=view(TABLE,feature('F1','Offline',[['R1','like','dislike']]),response('R9','like','dislike',{who:'Zed'}));
 const r=await verify(outside,'semantic');assert.equal(r.outcome,'invalid');assert.deepEqual(codes(r),['SBN-KANO-OUTSIDE']);assert.equal(severity(r,'SBN-KANO-OUTSIDE'),'error');
 const t=(await scene(outside)).upsert.flatMap(texts).join(' | ');assert.ok(t.includes('Outside every feature, Zed: like/dislike'));assert.ok(t.includes('1 feature, 1 response'));
 const nested=`version sbnd_v1.00\n\nview kano as kano.model@1\n    with\n        id "kano"\n        projection\n            options\n                kano_table ${val(TABLE)}\n    element F1 as container : Outer\n        with\n            metadata.x_kano.kind feature\n        element F2 as container : Inner\n            with\n                metadata.x_kano.kind feature\n`;
 const rn=await verify(nested,'semantic');assert.ok(codes(rn).includes('SBN-KANO-OUTSIDE'));assert.equal(rn.outcome,'invalid');
 const inner=k.computeKano([{key:'f',title:'F',members:['a']}],[{key:'a',title:'',functional:'like',dysfunctional:'dislike',members:['b']},{key:'b',title:'',functional:'like',dysfunctional:'dislike'}],TABLE);
 assert.ok(inner.issues.some(x=>x.code==='SBN-KANO-OUTSIDE'&&x.key==='b'));assert.equal(inner.features[0].responses.length,1);assert.equal(inner.outside.length,1);
});
test('SBN-KANO-DUPLICATE and SBN-KANO-EMPTY: two features with one title (ignoring case), no features and a feature with no response are warnings; there is no check on the number of responses',async()=>{
 const dup=view(TABLE,feature('F1','Offline',[['R1','like','dislike']]),feature('F2',' offline',[['R2','like','dislike']]));
 const r=await verify(dup,'review');assert.equal(r.outcome,'valid',JSON.stringify(r.diagnostics));assert.deepEqual(codes(r),['SBN-KANO-DUPLICATE']);assert.equal(severity(r,'SBN-KANO-DUPLICATE'),'warning');
 const noFeature=view(TABLE);const e=await verify(noFeature,'review');assert.equal(e.outcome,'valid');assert.deepEqual(codes(e),['SBN-KANO-EMPTY']);
 const empty=view(TABLE,feature('F1','Offline',[]));assert.deepEqual(codes(await verify(empty,'review')),['SBN-KANO-EMPTY']);
 const big=k.computeKano([{key:'f',title:'F',members:Array.from({length:500},(_,i)=>'r'+i)}],Array.from({length:500},(_,i)=>({key:'r'+i,title:'',functional:'like',dysfunctional:'dislike'})),'like/dislike=one-dimensional');
 assert.deepEqual(big.issues,[]);assert.equal(big.features[0].counts[1],500);
});
test('who, note and the title of a response are drawn as one line; the feature note is drawn; the caption counts features and responses written inside features',async()=>{
 const text=view(TABLE,feature('F1','Offline',[['R1','like','dislike',{who:'Ana',note:'Daily commute'}],['R2','like','neutral',{note:'Only a note'}],['R3','like','neutral',{who:'Only who'}]],{note:'Works on a train'}));
 const r=await verify(text,'review');assert.deepEqual(codes(r),[]);
 const t=(await scene(text)).upsert.flatMap(texts);for(const s of ['Ana: Daily commute','Only a note','Only who','Works on a train','1 feature, 3 responses'])assert.ok(t.join(' | ').includes(s),s);
 assert.equal(k.kanoCaption(1,1),'1 feature, 1 response');assert.equal(k.kanoCaption(0,0),'0 features, 0 responses');assert.equal(k.kanoCaption(4,62),'4 features, 62 responses');
});
