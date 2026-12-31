import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const output=process.env.SBN_BUILD_ROOT??resolve('.work/builds/sbn');
const load=name=>import(pathToFileURL(resolve(output,`sbn/packages/${name}/src/index.js`)));
const {createRuntime,createCompleteRuntimeOptions}=await load('runtime');
const q=await import(pathToFileURL(resolve(output,'sbn/packages/profiles/src/bcf.js')));
const example=readFileSync('website/examples/basics/225-bim-issues.sbnd','utf8');
const recipe=readFileSync('tooling/website/content/ai-recipes/bim.issues-1.txt','utf8');
const source=text=>({entry:'main.sbnd',files:[{id:'main.sbnd',text,revision:'1',encoding:'utf-8',writable:true}]});
async function verify(text,level='review'){const r=createRuntime(createCompleteRuntimeOptions());try{return await r.verifier.verifySources(source(text),{scope:{kind:'workarea'},purpose:'design',level});}finally{r.destroy();}}
const codes=r=>r.diagnostics.filter(d=>d.severity!=='info').map(d=>d.code);
const sev=(r,c)=>r.diagnostics.find(d=>d.code===c)?.severity;
const val=v=>typeof v==='string'?JSON.stringify(v):v;
const meta=(x,pad)=>Object.entries(x).filter(([,v])=>v!==undefined).map(([k,v])=>`${' '.repeat(pad)}metadata.x_bcf.${k} ${val(v)}`).join('\n');
const obj=(id,title,x,pad=8)=>`${' '.repeat(pad)}element ${id} as object${title?' : '+title:''}\n${' '.repeat(pad+4)}with\n${meta(x,pad+8)}\n`;
const GOOD='2O2Fr$t4X7Zf8NOew3FLOH',GOOD2='0Rx1BqAnL5DvGJm_c8hU$e';
const top=(id,title,x={},children=[])=>`    element ${id} as container${title?' : '+title:''}\n        with\n${meta({kind:'topic',status:'Open',creator:'Ana',created:'2026-03-02',...x},12)}\n`+children.map(([t,y],k)=>obj(`${id}c${k}`,t,y,8)).join('');
const com=(text,author,at,x={})=>[text,{kind:'comment',author,at,...x}],cmp=(name,guid,x={})=>[name,{kind:'component',ifc_guid:guid,...x}],vp=(title,snapshot,x={})=>[title,{kind:'viewpoint',snapshot,...x}],att=(title,file,supported,reason,x={})=>[title,{kind:'attachment',file,supported,reason,...x}];
const view=(...parts)=>`version sbnd_v1.00\n\nview V as bim.issues@1\n    with\n        id "v"\n${parts.join('')}`;
const ok=top('T1','Duct meets beam',{due:'2026-03-20'},[com('Which one moves?','Tom','2026-03-03T09:00'),cmp('Duct',GOOD),vp('Corridor','corridor.png'),att('Results','run.nwd','no','A closed format')]);
const run=(...parts)=>verify(view(...parts),'review'),draft=(...parts)=>verify(view(...parts),'semantic');
// The module's input for a topic and its items, built from the same authored data as the cases (independent of the verifier).
const T=(key,x={},members=[])=>({key,title:key,kind:'topic',status:'Open',creator:'Ana',created:'2026-03-02',...x,members});
const O=(key,x={})=>({key,title:key,members:[],...x});
const C=(key,at,x={})=>O(key,{title:'Text '+key,kind:'comment',author:'Ana',at,...x});
test('the example verifies with no diagnostic',async()=>{const r=await verify(example);assert.equal(r.outcome,'valid',JSON.stringify(r.diagnostics));assert.deepEqual(codes(r),[]);});
test('the recipe example verifies with no diagnostic',async()=>{const text=recipe.split('EXAMPLE:\n')[1].split('NOTES:')[0];const r=await verify(text);assert.equal(r.outcome,'valid',JSON.stringify(r.diagnostics));assert.deepEqual(codes(r),[]);assert.ok(recipe.length<2200);});
test('the worked record: counts, bands, days, the order of the comments and the topics that name a component, with an independent count',()=>{
 const g1=GOOD,g2=GOOD2;
 const topics=[T('A',{status:'Open',created:'2026-03-09T10:15',due:'2026-03-20'},['a1','a2','ak1','ak2','av']),T('B',{status:'open',created:'2026-03-11',due:'2026-03-08'},['b1','bk','bt']),T('C',{status:'Closed',created:'2026-03-05'},['c1','ct'])];
 const objs=[C('a1','2026-03-10T08:45'),C('a2','2026-03-09T10:20'),O('ak1',{kind:'component',ifcGuid:g1,title:'Duct'}),O('ak2',{kind:'component',ifcGuid:g2,title:'Beam'}),O('av',{kind:'viewpoint',snapshot:'corridor.png'}),
  C('b1','2026-03-11T16:30'),O('bk',{kind:'component',ifcGuid:g1,title:'Door'}),O('bt',{kind:'attachment',file:'run.nwd',supported:'no',reason:'Closed'}),C('c1','2026-03-13T15:40'),O('ct',{kind:'attachment',file:'s.pdf',supported:'yes'})];
 const r=q.computeBcf(topics,objs);
 // The independent count: loops over the authored data above.
 const days=(a,b)=>Math.round((Date.parse(b.slice(0,10))-Date.parse(a.slice(0,10)))/864e5);
 assert.deepEqual(r.topics.map(t=>t.days),[days('2026-03-09','2026-03-20'),days('2026-03-11','2026-03-08'),undefined]);assert.deepEqual(r.topics.map(t=>t.days),[11,-3,undefined]);
 assert.deepEqual([r.commentCount,r.componentCount,r.viewpointCount,r.attachmentCount],[objs.filter(o=>o.kind==='comment').length,3,1,2]);
 assert.deepEqual(r.groups.map(g=>[g.label,[...g.topics]]),[['Open',[0,1]],['Closed',[2]]]);
 assert.deepEqual(r.thread.map(t=>[t.no,t.comment.at]),[[1,'2026-03-09T10:20'],[1,'2026-03-10T08:45'],[2,'2026-03-11T16:30'],[3,'2026-03-13T15:40']]);
 assert.deepEqual(r.componentRows.map(c=>[c.no,c.component.topics]),[[1,2],[1,1],[2,2]]);
 assert.deepEqual(r.unsupported.map(u=>[u.no,u.attachment.file]),[[2,'run.nwd']]);assert.deepEqual(r.issues,[]);
 assert.equal(q.bcfCaption(3,4,3,1,2),'3 topics, 4 comments, 3 components, 1 viewpoint, 2 attachments');assert.equal(q.bcfCaption(1,1,1,1,1),'1 topic, 1 comment, 1 component, 1 viewpoint, 1 attachment');
 assert.equal(q.bcfHoldText(0,2,1,0),'0 comments, 2 components, 1 viewpoint, 0 attachments');
 assert.deepEqual([q.bcfDaysText(14),q.bcfDaysText(1),q.bcfDaysText(0),q.bcfDaysText(-3),q.bcfDaysText(-1),q.bcfDaysText(undefined)],['14 days','1 day','0 days','-3 days','-1 day','not computed']);
});
test('a time: three forms, a real calendar date, no zone; the days use the dates only and cross a leap day',()=>{
 for(const t of ['2026-03-02','2026-03-02T09:30','2026-03-02T09:30:45','2028-02-29','1000-01-01','9999-12-31T23:59:59'])assert.ok(q.parseBcfTime(t),t);
 for(const t of ['2026-02-30','2026-3-1','2026-03-01T24:00','2026-03-01T09:00Z','2026-03-01T09:00+01:00','2027-02-29','2026-13-01','2026-00-10','2026-03-00','2026-03-01T09:60','2026-03-01T09:00:60','2026-03-01 09:00','0999-12-31','03/01/2026','','2026-03-01T9:00'])assert.equal(q.parseBcfTime(t),undefined,t);
 assert.equal(q.parseBcfTime('2026-03-02').sort,'2026-03-02T00:00:00');assert.equal(q.parseBcfTime('2026-03-02T09:30').sort,'2026-03-02T09:30:00');
 const d=(created,due)=>q.computeBcf([T('A',{created,due})],[]).topics[0].days;
 assert.equal(d('2028-02-28','2028-03-01'),2);assert.equal(d('2026-02-28','2026-03-01'),1);assert.equal(d('2026-03-02T23:59','2026-03-16'),14);assert.equal(d('2026-03-02T08:00','2026-03-02T17:30:15'),0);assert.equal(d('2026-03-11','2026-03-08'),-3);
 assert.equal(d('2026-03-02',undefined),undefined);assert.equal(d(undefined,'2026-03-02'),undefined);assert.equal(d('2026-02-30','2026-03-02'),undefined);
});
test('the comments of a topic are in the order of their time; ties and times that do not read keep the order written and stand last',()=>{
 const t=[T('A',{},['1','2','3','4','5','6'])];
 const r=q.computeBcf(t,[C('1','2026-03-04T09:00'),C('2','2026-03-03T12:00'),C('3','2026-03-03T12:00:00'),C('4','2026-03-03'),C('5','next Tuesday'),C('6','2026-03-01T23:59:59')]);
 assert.deepEqual(r.thread.map(x=>x.comment.key),['6','4','2','3','1','5']);
 const none=q.computeBcf(t,[C('1',undefined),C('2','2026-03-03'),C('3',undefined),C('4','2026-03-02'),C('5','x'),C('6','y')]);assert.deepEqual(none.thread.map(x=>x.comment.key),['4','2','1','3','5','6']);
 const two=q.computeBcf([T('A',{},['1']),T('B',{},['2'])],[C('1','2026-03-09'),C('2','2026-03-01')]);assert.deepEqual(two.thread.map(x=>x.no),[1,2],'topics keep the order written; only the comments of one topic are ordered');
});
test('the bands: the status words are compared ignoring capital letters and extra spaces, the first spelling names the band, no status stands last',()=>{
 const r=q.computeBcf([T('A',{status:'Open'}),T('B',{status:'Review'}),T('C',{status:'open'}),T('D',{status:undefined}),T('E',{status:' OPEN  '}),T('F',{status:'  in   progress'}),T('G',{status:'In Progress'})],[]);
 assert.deepEqual(r.groups.map(g=>[g.label,[...g.topics]]),[['Open',[0,2,4]],['Review',[1]],['in   progress',[5,6]],['',[3]]]);
});
test('a component is counted once for each drawn topic that names its GUID, compared exactly',()=>{
 const k=(key,guid)=>O(key,{kind:'component',ifcGuid:guid,title:key});
 const r=q.computeBcf([T('A',{},['1','2']),T('B',{},['3']),T('C',{},['4','5'])],[k('1',GOOD),k('2',GOOD2),k('3',GOOD),k('4',GOOD.toLowerCase().padEnd(22,'x')),k('5',GOOD)]);
 assert.deepEqual(r.componentRows.map(x=>x.component.topics),[3,1,3,1,3]);
 const twice=q.computeBcf([T('A',{},['1','2'])],[k('1',GOOD),k('2',GOOD)]);assert.deepEqual(twice.componentRows.map(x=>x.component.topics),[1,1]);assert.deepEqual(twice.issues.map(i=>[i.code,!i.error&&!i.incomplete]),[['SBN-BCF-DUPLICATE',true]]);
 const none=q.computeBcf([T('A',{},['1'])],[O('1',{kind:'component',title:'No guid'})]);assert.equal(none.componentRows[0].component.topics,0);
});
test('a GUID: exactly 22 characters from 0-9, A-Z, a-z, _ and $; nothing else is checked',()=>{
 for(const g of [GOOD,GOOD2,'0'.repeat(22),'_$_$_$_$_$_$_$_$_$_$_$','abcdefghijklmnopqrstuv'])assert.ok(q.isBcfGuid(g),g);
 for(const g of ['',GOOD.slice(1),GOOD+'A','2O2Fr$t4X7Zf8NOew3FL-H','2O2Fr$t4X7Zf8NOew3FL H','2O2Fr$t4X7Zf8NOew3FLOé'])assert.ok(!q.isBcfGuid(g),g);
});
test('an attachment with the word no is in the report with its reason; one with another word is not',()=>{
 const r=q.computeBcf([T('A',{},['1','2','3','4'])],[O('1',{kind:'attachment',file:'a',supported:'no',reason:'R'}),O('2',{kind:'attachment',file:'b',supported:'yes'}),O('3',{kind:'attachment',file:'c',supported:'No'}),O('4',{kind:'attachment',file:'d',supported:'no'})]);
 assert.deepEqual(r.unsupported.map(u=>[u.attachment.file,u.attachment.reason]),[['a','R'],['d','']]);
 assert.deepEqual(r.attachmentRows.map(x=>x.attachment.supported),['no','yes','','no']);assert.deepEqual(r.issues.filter(i=>i.error).map(i=>i.message.includes('supported must be yes or no')),[true]);
});
test('a missing value is a warning while drafting and an error in a review; a wrong value is an error in both',async()=>{
 const cases=[
  ['SBN-BCF-TOPIC',ok+top('T9','No status',{status:undefined})],
  ['SBN-BCF-TOPIC',ok+top('T9','No creator',{creator:undefined})],
  ['SBN-BCF-TOPIC',ok+top('T9','No created',{created:undefined})],
  ['SBN-BCF-KIND',ok+top('T9','Kind',{},[['Unfinished',{author:'Ana'}]])],
  ['SBN-BCF-COMMENT',ok+top('T9','Missing',{},[com(undefined,'Ana','2026-03-03')])],
  ['SBN-BCF-COMMENT',ok+top('T9','Missing',{},[com('A',undefined,'2026-03-03')])],
  ['SBN-BCF-COMMENT',ok+top('T9','Missing',{},[com('A','Ana',undefined)])],
  ['SBN-BCF-COMPONENT',ok+top('T9','Missing',{},[cmp(undefined,GOOD)])],
  ['SBN-BCF-COMPONENT',ok+top('T9','Missing',{},[cmp('A',undefined)])],
  ['SBN-BCF-VIEWPOINT',ok+top('T9','Missing',{},[vp('A',undefined)])],
  ['SBN-BCF-ATTACHMENT',ok+top('T9','Missing',{},[att('A',undefined,'yes')])],
  ['SBN-BCF-ATTACHMENT',ok+top('T9','Missing',{},[att('A','a.pdf',undefined)])],
  ['SBN-BCF-ATTACHMENT',ok+top('T9','Missing',{},[att('A','a.nwd','no')])],
 ];
 for(const [code,...parts] of cases){const d=await draft(...parts),r=await run(...parts);assert.ok(codes(d).includes(code),code+' '+JSON.stringify(d.diagnostics));assert.equal(sev(d,code),'warning',code+' while drafting');assert.equal(sev(r,code),'error',code+' in a review');}
});
test('each wrong value is an error and each other rule gives its code and severity',async()=>{
 assert.deepEqual(codes(await run(ok)),[]);
 const inside=(...c)=>ok+top('T9','Extra',{},c);
 const cases=[
  ['SBN-BCF-KIND','error',ok+top('T9','Extra',{kind:'issue'})],
  ['SBN-BCF-KIND','error',inside(['Odd',{kind:'note'}])],
  ['SBN-BCF-TIME','error',ok+top('T9','Extra',{created:'2026-02-30'})],
  ['SBN-BCF-TIME','error',ok+top('T9','Extra',{due:'2026-3-1'})],
  ['SBN-BCF-TIME','error',inside(com('A','Ana','2026-03-01T09:00Z'))],
  ['SBN-BCF-TIME','error',inside(com('A','Ana','next Tuesday'))],
  ['SBN-BCF-COMPONENT','error',inside(cmp('Short','2O2Fr$t4X7Zf8NOew3FLO'))],
  ['SBN-BCF-COMPONENT','error',inside(cmp('Long',GOOD+'H'))],
  ['SBN-BCF-COMPONENT','error',inside(cmp('Alphabet','2O2Fr$t4X7Zf8NOew3FL-H'))],
  ['SBN-BCF-VIEWPOINT','warning',inside(vp('Gif','view.gif'))],
  ['SBN-BCF-ATTACHMENT','error',inside(att('A','a.pdf','maybe'))],
  ['SBN-BCF-ATTACHMENT','error',inside(att('A','a.pdf','Yes'))],
  ['SBN-BCF-DUPLICATE','warning',ok+top('T9','duct meets beam')],
  ['SBN-BCF-DUPLICATE','warning',inside(cmp('A',GOOD),cmp('B',GOOD))],
  ['SBN-BCF-OUTSIDE','error',ok+obj('X1','Stray',{kind:'comment',author:'Ana',at:'2026-03-03'},4)],
  ['SBN-BCF-OUTSIDE','error',ok+obj('X2','Stray',{kind:'component',ifc_guid:GOOD},4)],
  ['SBN-BCF-EMPTY','warning',obj('X1','Stray',{kind:'comment',author:'Ana',at:'2026-03-03'},4)],
 ];
 for(const [code,severity,...parts] of cases){const r=await run(...parts),d=await draft(...parts);assert.ok(codes(r).includes(code),code+' '+JSON.stringify(r.diagnostics)+parts.join('').slice(-200));assert.equal(sev(r,code),severity,code);assert.equal(sev(d,code),severity,code+' while drafting');}
 const none=await verify(view(),'review');assert.ok(codes(none).includes('SBN-BCF-EMPTY'));
});
test('a topic with no title (a model built another way: in source the name of an element is its id) is a warning while drafting and an error in a review',()=>{
 const r=q.computeBcf([{key:'c',title:'',kind:'topic',status:'Open',creator:'Ana',created:'2026-03-02',members:['a']}],[C('a','2026-03-03')]);
 assert.deepEqual(r.issues.filter(i=>i.code==='SBN-BCF-TOPIC').map(i=>[!!i.error,!!i.incomplete]),[[false,true]]);assert.equal(r.topics.length,1);
});
test('a topic inside a topic and an object inside an object are reported once',async()=>{
 const nested=`    element D as container : Outer\n        with\n${meta({kind:'topic',status:'Open',creator:'Ana',created:'2026-03-02'},12)}\n        element E as container : Inner\n            with\n${meta({kind:'topic',status:'Open',creator:'Ana',created:'2026-03-02'},16)}\n`;
 assert.ok(codes(await run(nested)).includes('SBN-BCF-OUTSIDE'));
 const r=q.computeBcf([T('d',{},['a'])],[O('a',{kind:'comment',author:'Ana',at:'2026-03-03',members:['b']}),O('b',{kind:'comment',author:'Ana',at:'2026-03-03'})]);
 assert.deepEqual(r.issues.filter(i=>i.code==='SBN-BCF-OUTSIDE').map(i=>[i.key,i.error]),[['b',true]]);
});
test('the limits: 40 topics as cards and 200 rows in a table; what is over is listed, and the items of every topic stand in the tables',()=>{
 const many=Array.from({length:41},(_,i)=>T('t'+i,{},i===40?['x','y']:[]));
 const r=q.computeBcf(many,[C('x','2026-03-03'),O('y',{kind:'attachment',file:'late.nwd',supported:'no',reason:'Closed'})]);
 assert.equal(r.topics.length,41);assert.equal(r.topics.filter(t=>t.drawn).length,40);assert.equal(r.groups.reduce((a,g)=>a+g.topics.length,0),40);
 assert.deepEqual(r.issues.filter(i=>i.code==='SBN-BCF-LIMIT').length,1);assert.deepEqual(r.notDrawn,['Not drawn as a card (more than 40 topics): T41 t40']);
 assert.equal(r.thread.length,1);assert.equal(r.thread[0].no,41);assert.deepEqual(r.unsupported.map(u=>[u.no,u.attachment.file]),[[41,'late.nwd']]);assert.deepEqual([r.commentCount,r.attachmentCount],[1,1]);
 const rows=Array.from({length:201},(_,i)=>C('c'+i,'2026-03-03T'+String(Math.floor(i/60)).padStart(2,'0')+':'+String(i%60).padStart(2,'0')));
 const w=q.computeBcf([T('A',{},rows.map(o=>o.key))],rows);
 assert.equal(w.thread.length,200);assert.equal(w.commentCount,201);assert.equal(w.issues.filter(i=>i.code==='SBN-BCF-LIMIT').length,1);assert.equal(w.notDrawn.filter(l=>l.startsWith('Not drawn (more than 200 comments)')).length,1);
 assert.equal(q.computeBcf([T('A',{},rows.slice(0,200).map(o=>o.key))],rows.slice(0,200)).issues.length,0);
});
test('a field written on a kind that does not read it is an error and is listed with its value; nothing written is lost',async()=>{
 const r=q.computeBcf([T('A',{},['1','2','3'])],[C('1','2026-03-03',{note:'A note',ifcGuid:GOOD}),O('2',{kind:'component',ifcGuid:GOOD,author:'Ben',reason:'R'}),O('3',{kind:'attachment',file:'a',supported:'yes',snapshot:'a.png'})]);
 assert.deepEqual(r.issues.map(i=>[i.code,i.key,!!i.error]),[['SBN-BCF-KIND','1',true],['SBN-BCF-KIND','1',true],['SBN-BCF-KIND','2',true],['SBN-BCF-KIND','2',true],['SBN-BCF-KIND','3',true]]);
 assert.deepEqual(r.notDrawn,['T1, comment "Text 1": ifc_guid is not a field of a comment (not read): '+GOOD,'T1, comment "Text 1": note is not a field of a comment (not read): A note','T1, component "2": author is not a field of a component (not read): Ben','T1, component "2": reason is not a field of a component (not read): R','T1, attachment "3": snapshot is not a field of an attachment (not read): a.png']);
 const text=ok+top('T9','Extra',{},[['A comment',{kind:'comment',author:'Ana',at:'2026-03-03',note:'A note'}]]);
 const v=await run(text),d=await draft(text);assert.equal(sev(v,'SBN-BCF-KIND'),'error');assert.equal(sev(d,'SBN-BCF-KIND'),'error');
 for(const [kind,field] of [['comment','author'],['comment','at'],['component','ifc_guid'],['viewpoint','snapshot'],['viewpoint','note'],['attachment','file'],['attachment','supported'],['attachment','reason']])assert.ok(q.BCF_FIELDS[kind].includes(field),kind+' '+field);
});
test('there is no diagnostic about a due before the created time, a comment before its topic, a status word or how many items there are, and no built-in word',async()=>{
 const odd=top('T1','Backwards',{created:'2026-03-11',due:'2026-03-01',status:'Resolved',priority:'Whenever'},[com('Before the topic existed','Ana','2020-01-01')]);
 assert.deepEqual(codes(await run(odd)),[]);
 const text=readFileSync('project/sbn/packages/profiles/src/bcf.ts','utf8').replace(/\/\*\*[\s\S]*?\*\//g,'').replace(/^\s*\/\/.*$/gm,'');
 assert.ok(!/overdue|late\b|resolved|score|rank|severity|critical/i.test(text));
});
