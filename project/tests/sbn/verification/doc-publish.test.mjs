import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const output=process.env.SBN_BUILD_ROOT??resolve('.work/builds/sbn');
const load=name=>import(pathToFileURL(resolve(output,`sbn/packages/${name}/src/index.js`)));
const {createRuntime,createCompleteRuntimeOptions}=await load('runtime');
const q=await import(pathToFileURL(resolve(output,'sbn/packages/profiles/src/doc-publish.js')));
const example=readFileSync('website/examples/basics/234-doc-publish.sbnd','utf8');
const source=text=>({entry:'main.sbnd',files:[{id:'main.sbnd',text,revision:'1',encoding:'utf-8',writable:true}]});
async function verify(text,level='review'){const r=createRuntime(createCompleteRuntimeOptions());try{return await r.verifier.verifySources(source(text),{scope:{kind:'workarea'},purpose:'design',level});}finally{r.destroy();}}
const codes=r=>r.diagnostics.filter(d=>d.severity!=='info').map(d=>d.code);
const sev=(r,c)=>r.diagnostics.find(d=>d.code===c)?.severity;
const val=v=>typeof v==='string'?JSON.stringify(v):v;
const meta=(x,pad)=>Object.entries(x).filter(([,v])=>v!==undefined).map(([k,v])=>`${' '.repeat(pad)}metadata.x_publish.${k} ${val(v)}`).join('\n');
const profile=(id,title,x={})=>`    element ${id} as container${title?' : '+title:''}\n        with\n${meta({kind:'profile',...x},12)}\n`;
const topic=(id,title,x={})=>`    element ${id} as object${title?' : '+title:''}\n        with\n${meta({kind:'topic',...x},12)}\n`;
const ref=(from,to,x={})=>`    connect ${from} to ${to} as assoc\n        with\n${meta({kind:'ref',...x},12)}\n`;
const view=(...parts)=>`version sbnd_v1.00\n\nview V as doc.publish@1\n    with\n        id "v"\n${parts.join('')}`;
const ok=profile('P1','Web',{audiences:'customers',policy:'fail'})+topic('T1','First',{for:'customers'});
const run=(...parts)=>verify(view(...parts),'review'),draft=(...parts)=>verify(view(...parts),'semantic');
const mk=(key,title,x={},members=[])=>({key,title,members,...x});
const L=(key,from,to,x={})=>({key,from,to,...x});
// The worked plan of the chapter and of the conformance case publish-worked.
function worked(){
 return q.computePublish([mk('p1','Web',{audiences:'customers',variants:'web',policy:'omit'}),mk('p2','Print',{audiences:'customers; installers',variants:'print',policy:'fail'})],
  [mk('t1','Safety notes',{required:'yes'}),mk('t2','Getting started',{for:'customers'}),mk('t3','Video walkthrough',{for:'customers',variant:'web'}),mk('t4','Torque table',{for:'installers',variant:'print'})],
  [L('a','t2','t1'),L('b','t3','t2')]);
}
test('the example verifies with no diagnostic',async()=>{const r=await verify(example);assert.equal(r.outcome,'valid',JSON.stringify(r.diagnostics));assert.deepEqual(codes(r),[]);});
test('the worked plan: the cell of each topic and profile, the table of the profiles and the blocks',()=>{
 const r=worked();
 assert.equal(q.publishCaption(r.topicCount,r.profileCount,r.refCount),'4 topics, 2 profiles, 2 references');
 assert.deepEqual(r.matrix,[['Safety notes','required','all','all','in: all audiences; all variants','in: all audiences; all variants'],
  ['Getting started','optional','customers','all','in: audience customers; all variants','in: audience customers; all variants'],
  ['Video walkthrough','optional','customers','web','in: audience customers; variant web','out: no variant match'],
  ['Torque table','optional','installers','print','out: no audience match; no variant match','in: audience installers; variant print']]);
 assert.deepEqual(r.profileRows,[['Web','customers','web','omit','3 of 4','0','0'],['Print','customers; installers','print','fail','3 of 4','0','0']]);
 assert.deepEqual(r.resolved.map(s=>s.lines),[['Topics (3 of 4): Safety notes; Getting started; Video walkthrough','Required topics lost: none','Reference problems: none'],['Topics (3 of 4): Safety notes; Getting started; Torque table','Required topics lost: none','Reference problems: none']]);
 assert.deepEqual(r.issues,[]);
});
test('a topic is in a profile when its audience list is empty or shares a word and its variant list is empty or shares a word',()=>{
 const cell=(t,p)=>q.computePublish([mk('p',p.title??'P',p)],[mk('t','T',t)],[]).matrix[0].at(-1);
 assert.equal(cell({},{audiences:'a'}),'in: all audiences; all variants');
 assert.equal(cell({for:'Staff ; guests'},{audiences:' guests ;staff'}),'in: audience Staff, guests; all variants');
 assert.equal(cell({for:'staff'},{audiences:'press'}),'out: no audience match');
 assert.equal(cell({variant:'web'},{audiences:'press'}),'out: no variant match');
 assert.equal(cell({variant:'web'},{audiences:'press',variants:'WEB'}),'in: all audiences; variant web');
 assert.equal(cell({for:'x',variant:'web'},{audiences:'press',variants:'print'}),'out: no audience match; no variant match');
 assert.equal(cell({for:'staff',required:'yes'},{audiences:'press'}),'out: no audience match; required topic lost');
 assert.equal(cell({for:'x'},{variants:'web'}),'out: no audience match');
});
test('a required topic that a profile would drop is an error that names both; an unresolved reference is an error under fail and a warning under omit',()=>{
 const lost=q.computePublish([mk('p1','Web',{audiences:'customers',policy:'omit'}),mk('p2','Pack',{audiences:'installers',policy:'omit'})],[mk('t1','Warranty',{required:'yes',for:'customers'})],[]);
 assert.deepEqual(lost.issues.filter(i=>i.code==='SBN-PUBLISH-LOSS').map(i=>[i.message,i.key,i.error]),[['Warranty is required but Pack would drop it','t1',true]]);
 assert.deepEqual(lost.profileRows.map(r=>r.slice(4)),[['1 of 1','0','0'],['0 of 1','1','0']]);
 const make=policy=>q.computePublish([mk('p1','Web',{audiences:'customers',policy}),mk('p2','Print',{audiences:'customers; installers',policy:'fail'})],[mk('t1','Start',{for:'customers; installers'}),mk('t2','Torque',{for:'installers'})],[L('a','t1','t2')]);
 const fail=make('fail').issues.filter(i=>i.code==='SBN-PUBLISH-UNRESOLVED'),omit=make('omit').issues.filter(i=>i.code==='SBN-PUBLISH-UNRESOLVED'),none=make(undefined).issues.filter(i=>i.code==='SBN-PUBLISH-UNRESOLVED');
 assert.deepEqual(fail.map(i=>[i.message,i.key,i.error]),[['Start refers to Torque, which is out of Web','a',true]]);
 assert.deepEqual(omit.map(i=>[i.message,i.error]),[['Start refers to Torque, which is out of Web: the reference is dropped',false]]);
 assert.deepEqual(none.map(i=>i.error),[false]);
 assert.equal(make('omit').resolved[0].lines.at(-1),'Reference problem: Start refers to Torque, which is out. Policy omit: the reference is dropped, a warning.');
 assert.equal(make('fail').resolved[0].lines.at(-1),'Reference problem: Start refers to Torque, which is out. Policy fail: error.');
});
test('a reference whose source is out of a profile is not examined there',()=>{
 const r=q.computePublish([mk('p1','Web',{audiences:'customers',policy:'fail'})],[mk('t1','Start',{for:'customers'}),mk('t2','Torque',{for:'installers'})],[L('a','t2','t1')]);
 assert.deepEqual(r.issues.map(i=>i.code),['SBN-PUBLISH-UNUSED']);
});
test('a missing value is a warning while drafting and an error in a review; a wrong value is an error in both',async()=>{
 const cases=[
  ['SBN-PUBLISH-PROFILE',profile('P1',undefined,{audiences:'customers',policy:'fail'})+topic('T1','First',{for:'customers'})],
  ['SBN-PUBLISH-PROFILE',profile('P1','Web',{policy:'fail'})+topic('T1','First')],
  ['SBN-PUBLISH-TOPIC',profile('P1','Web',{audiences:'customers',policy:'fail'})+topic('T1',undefined,{for:'customers'})],
  ['SBN-PUBLISH-POLICY',profile('P1','Web',{audiences:'customers'})+topic('T1','First',{for:'customers'})],
 ];
 for(const [code,...parts] of cases){const d=await draft(...parts),r=await run(...parts);assert.ok(codes(d).includes(code),code+' '+JSON.stringify(d.diagnostics));assert.equal(sev(d,code),'warning',code+' while drafting');assert.equal(sev(r,code),'error',code+' in a review');}
});
test('each wrong value is an error and each other rule gives its code and severity',async()=>{
 assert.deepEqual(codes(await run(ok)),[]);
 const two=profile('P2','Print',{audiences:'installers',policy:'fail'})+topic('T2','Second',{for:'installers'});
 const cases=[
  ['SBN-PUBLISH-KIND','error',profile('P1','Web',{kind:'output',audiences:'customers',policy:'fail'})+topic('T1','First',{for:'customers'})],
  ['SBN-PUBLISH-KIND','error',ok+topic('T2','Appendix',{kind:'chapter',for:'customers'})],
  ['SBN-PUBLISH-KIND','error',ok+topic('T2','Second',{for:'customers'})+ref('T1','T2',{kind:'includes'})],
  ['SBN-PUBLISH-POLICY','error',profile('P1','Web',{audiences:'customers',policy:'skip'})+topic('T1','First',{for:'customers'})],
  ['SBN-PUBLISH-REQUIRED','error',profile('P1','Web',{audiences:'customers',policy:'fail'})+topic('T1','First',{for:'customers',required:'maybe'})],
  ['SBN-PUBLISH-WORDS','warning',profile('P1','Web',{audiences:'customers;; installers',policy:'fail'})+topic('T1','First',{for:'customers'})],
  ['SBN-PUBLISH-WORDS','warning',ok+topic('T2','Second',{for:'customers; Customers'})],
  ['SBN-PUBLISH-LINK','error',ok+ref('T1','T1')],
  ['SBN-PUBLISH-LINK','error',ok+ref('T1','P1')],
  ['SBN-PUBLISH-LOSS','error',profile('P1','Web',{audiences:'customers',policy:'omit'})+topic('T1','First',{required:'yes',for:'installers'})+topic('T2','Second',{for:'customers'})],
  ['SBN-PUBLISH-UNRESOLVED','error',profile('P1','Web',{audiences:'customers',policy:'fail'})+topic('T1','First',{for:'customers; installers'})+topic('T2','Second',{for:'installers'})+profile('P2','Pack',{audiences:'installers',policy:'fail'})+ref('T1','T2')],
  ['SBN-PUBLISH-DUPLICATE','warning',ok+topic('T2','first',{for:'customers'})],
  ['SBN-PUBLISH-DUPLICATE','warning',ok+profile('P2','web',{audiences:'customers',policy:'fail'})],
  ['SBN-PUBLISH-DUPLICATE','warning',ok+topic('T2','Second',{for:'customers'})+ref('T1','T2')+ref('T1','T2')],
  ['SBN-PUBLISH-UNUSED','warning',ok+topic('T2','Canteen',{for:'staff'})],
  ['SBN-PUBLISH-EMPTY','warning',ok+profile('P2','Press',{audiences:'press',policy:'fail'})],
 ];
 for(const [code,severity,...parts] of cases){const r=await run(...parts),d=await draft(...parts);assert.ok(codes(r).includes(code),code+' '+JSON.stringify(r.diagnostics)+parts.join('').slice(-200));assert.equal(sev(r,code),severity,code);assert.equal(sev(d,code),severity,code+' while drafting');}
 const omit=await run(profile('P1','Web',{audiences:'customers',policy:'omit'})+topic('T1','First',{for:'customers'})+topic('T2','Second',{for:'customers; installers'})+profile('P2','Pack',{audiences:'installers',policy:'omit'})+ref('T1','T2'));
 assert.equal(sev(omit,'SBN-PUBLISH-UNRESOLVED'),undefined,'T2 is in both profiles here');
 const dropped=await run(profile('P1','Web',{audiences:'customers',policy:'omit'})+topic('T1','First',{for:'customers'})+topic('T2','Second',{for:'installers'})+ref('T1','T2'));
 assert.equal(sev(dropped,'SBN-PUBLISH-UNRESOLVED'),'warning');
 const none=await verify(view(''),'review');assert.ok(codes(none).includes('SBN-PUBLISH-EMPTY'));
});
test('a topic inside a profile, a profile inside a profile and an element inside a topic are reported',async()=>{
 // The nesting of the text form is not part of this profile (nothing is written inside a profile), so the lists of members stand in a text with the elements on their own.
 const one=(id,as,x,members)=>`element "${id}" as "${as}"\n    with\n        id "${id}"\n        title "${id}"\n        metadata\n            x_publish\n                kind "${x}"\n${members?`        members\n${members.map(m=>`            item\n                id "${m}"\n`).join('')}`:''}\n`;
 const text=(...parts)=>`version sbnd_v1.00\n\n${parts.join('')}view "v" as "doc.publish@1"\n    with\n        id "v"\n        title "t"\n        selection\n            include\n${parts.map(x=>`                item\n                    id "${/^element "([^"]+)"/.exec(x)[1]}"\n`).join('')}`;
 const found=async(...parts)=>codes(await verify(text(...parts),'review')).filter(c=>c==='SBN-PUBLISH-OUTSIDE').length;
 assert.equal(await found(one('p1','container','profile',['t1']),one('t1','object','topic')),1);
 assert.equal(await found(one('p1','container','profile',['p2']),one('p2','container','profile')),1);
 assert.equal(await found(one('p1','container','profile'),one('t1','object','topic',['t2']),one('t2','object','topic')),1);
 const r=q.computePublish([mk('p','Web',{audiences:'a',policy:'fail'},['t'])],[mk('t','First',{for:'a'},[]),mk('u','Second',{for:'a'})],[]);
 assert.deepEqual(r.issues.filter(i=>i.code==='SBN-PUBLISH-OUTSIDE').map(i=>[i.key,i.error]),[['t',true]]);assert.equal(r.topicCount,2);
});
test('the limits: six profiles and forty topics are drawn, the rest is listed and is an error',()=>{
 const profiles=Array.from({length:7},(_,i)=>mk('p'+i,'Output '+(i+1),{audiences:'a',policy:'omit'})),topics=Array.from({length:41},(_,i)=>mk('t'+i,'Topic '+(i+1),{for:'a'}));
 const r=q.computePublish(profiles,topics,[L('a','t0','t40'),L('b','t1','t2')]);
 assert.equal(r.profileCount,6);assert.equal(r.topicCount,40);assert.equal(r.issues.filter(i=>i.code==='SBN-PUBLISH-LIMIT').length,2);
 assert.equal(r.notDrawn.length,3);assert.equal(r.refCount,1);assert.ok(r.notDrawn[0].startsWith('Output 7, profile number 7'));
});
test('more than six profiles or forty topics is an error, in a draft and in a review',async()=>{
 const profiles=Array.from({length:7},(_,i)=>profile('P'+i,'Output '+(i+1),{audiences:'a',policy:'omit'})).join(''),topics=Array.from({length:41},(_,i)=>topic('T'+i,'Topic '+(i+1),{for:'a'})).join('');
 for(const parts of [[profiles+topic('T1','First')],[profile('P1','Web',{audiences:'a',policy:'omit'})+topics]]){const d=await draft(...parts),r=await run(...parts);assert.equal(sev(d,'SBN-PUBLISH-LIMIT'),'error','in a draft');assert.equal(sev(r,'SBN-PUBLISH-LIMIT'),'error','in a review');}
});
test('nothing is run, ranked or inferred: no audience is read from a person and nothing is dropped silently',async()=>{
 assert.ok(!q.computePublish.toString().match(/\b(email|person|gender|score|rank|rating|sensitive)\b/i));
 const r=worked();assert.deepEqual(r.notDrawn,[]);
 const lost=q.computePublish([mk('p1','Web',{audiences:'customers',policy:'omit'})],[mk('t1','Legal',{required:'yes',for:'press'})],[]);
 assert.deepEqual(lost.resolved[0].lines,['Topics (0 of 1): none','Required topics lost: Legal','Reference problems: none']);
});
