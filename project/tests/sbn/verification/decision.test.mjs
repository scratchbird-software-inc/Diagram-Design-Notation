import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const output=process.env.SBN_BUILD_ROOT??resolve('.work/builds/sbn');
const load=name=>import(pathToFileURL(resolve(output,`sbn/packages/${name}/src/index.js`)));
const {createRuntime,createCompleteRuntimeOptions}=await load('runtime');
const q=await import(pathToFileURL(resolve(output,'sbn/packages/profiles/src/decision.js')));
const example=readFileSync('website/examples/basics/235-decision-history.sbnd','utf8');
const source=text=>({entry:'main.sbnd',files:[{id:'main.sbnd',text,revision:'1',encoding:'utf-8',writable:true}]});
async function verify(text,level='review'){const r=createRuntime(createCompleteRuntimeOptions());try{return await r.verifier.verifySources(source(text),{scope:{kind:'workarea'},purpose:'design',level});}finally{r.destroy();}}
const codes=r=>r.diagnostics.filter(d=>d.severity!=='info').map(d=>d.code);
const sev=(r,c)=>r.diagnostics.find(d=>d.code===c)?.severity;
const val=v=>typeof v==='string'?JSON.stringify(v):v;
const meta=(x,pad)=>Object.entries(x).filter(([,v])=>v!==undefined).map(([k,v])=>`${' '.repeat(pad)}metadata.x_decision.${k} ${val(v)}`).join('\n');
const obj=(id,title,x,pad=8)=>`${' '.repeat(pad)}element ${id} as object${title?' : '+title:''}\n${' '.repeat(pad+4)}with\n${meta(x,pad+8)}\n`;
const dec=(id,title,x={},kids=[])=>`    element ${id} as container${title?' : '+title:''}\n        with\n${meta({kind:'decision',...x},12)}\n`+kids.map(([t,y],k)=>obj(`${id}k${k}`,t,y)).join('');
const alt=(title,reason,chosen,x={})=>[title,{kind:'alternative',reason,chosen,...x}],app=(name,role,date,x={})=>[name,{kind:'approval',role,date,...x}],ev=(t,x={})=>[t,{kind:'evidence',...x}],ch=(t,x={})=>[t,{kind:'change',...x}];
const link=(from,to,x={})=>`    connect ${from} to ${to} as assoc\n        with\n${meta({kind:'supersedes',...x},12)}\n`;
const view=(...parts)=>`version sbnd_v1.00\n\nview V as decision.history@1\n    with\n        id "v"\n${parts.join('')}`;
const D=(id,title,status,x={},kids=[])=>dec(id,title,{date:'2026-01-01',status,question:'Q?',...x},kids);
const okChoice=[alt('Yes','Because.','yes'),app('Ana','Chair','2026-01-02')];
const ok=D('A','Old','superseded',{},[alt('Yes','Because.','yes')])+D('B','New','accepted',{},okChoice)+link('B','A');
const run=(...parts)=>verify(view(...parts),'review'),draft=(...parts)=>verify(view(...parts),'semantic');
// The input of the module for the worked history (the same three decisions and one supersession as the conformance case decision-worked and the chapter).
const W=[
 {key:'a',title:'Use a spreadsheet',status:'superseded',alts:[['Spreadsheet','Easy.','yes']],apps:[['Ana','Chair','2025-03-11']],ev:[],ch:[]},
 {key:'b',title:'Use a database',status:'accepted',alts:[['Database','No overwriting.','yes'],['Keep the sheet','No change.',undefined]],apps:[['Ana','Chair','2026-01-15'],['Ben','Treasurer','2026-01-15']],ev:['Trial import'],ch:['Imported 212 members']},
 {key:'c',title:'Add an export',status:'proposed',alts:[['Add an export','Members ask for it.',undefined],['Skip it','Nobody uses it.',undefined]],apps:[],ev:[],ch:[]},
];
function worked(extra={},links=[{key:'l1',from:'b',to:'a'}]){
 const ds=W.map(d=>({key:d.key,title:d.title,kind:'decision',date:'2026-01-01',status:d.status,question:'Q?',members:[...d.alts.map((_,i)=>d.key+'a'+i),...d.apps.map((_,i)=>d.key+'p'+i),...d.ev.map((_,i)=>d.key+'e'+i),...d.ch.map((_,i)=>d.key+'c'+i)],...(extra[d.key]??{})}));
 const os=W.flatMap(d=>[...d.alts.map((a,i)=>({key:d.key+'a'+i,title:a[0],kind:'alternative',reason:a[1],chosen:a[2],members:[]})),...d.apps.map((a,i)=>({key:d.key+'p'+i,title:a[0],kind:'approval',role:a[1],date:a[2],members:[]})),...d.ev.map((t,i)=>({key:d.key+'e'+i,title:t,kind:'evidence',members:[]})),...d.ch.map((t,i)=>({key:d.key+'c'+i,title:t,kind:'change',members:[]}))]).map(o=>({...o,...(extra[o.key]??{})}));
 return q.computeDecision(ds,os,links);
}
test('the example verifies with no diagnostic',async()=>{const r=await verify(example);assert.equal(r.outcome,'valid',JSON.stringify(r.diagnostics));assert.deepEqual(codes(r),[]);});
test('the worked history: counts, status counts, supersessions and no check, with an independent count',()=>{
 const r=worked();
 // The independent count: a loop over the authored data, not the module.
 const status=['proposed','accepted','rejected','superseded'];
 assert.deepEqual([...r.counts],status.map(w=>W.filter(d=>d.status===w).length));assert.deepEqual([...r.counts],[1,1,0,1]);
 assert.deepEqual(r.totals,{alternatives:W.reduce((a,d)=>a+d.alts.length,0),approvals:W.reduce((a,d)=>a+d.apps.length,0),evidence:1,changes:1});assert.deepEqual(r.totals,{alternatives:5,approvals:3,evidence:1,changes:1});
 assert.deepEqual(r.decisions.map(d=>[d.alternatives.length,d.approvals.length,d.evidence.length,d.changes.length]),[[1,1,0,0],[2,2,1,1],[2,0,0,0]]);
 assert.deepEqual(r.decisions.map(d=>d.alternatives.filter(a=>a.chosen).map(a=>a.title)),[['Spreadsheet'],['Database'],[]]);
 assert.deepEqual(r.decisions.map(d=>[d.supersedes,d.supersededBy]),[[[],[2]],[[1],[]],[[],[]]]);
 assert.deepEqual(r.links.map(l=>[l.from,l.to,l.cycle]),[[1,0,false]]);
 assert.equal(q.decisionCaption(r.decisions.length,r.totals.alternatives,r.totals.approvals,r.links.length),'3 decisions, 5 alternatives, 3 approvals, 1 supersession');
 assert.deepEqual(r.checks,[]);assert.deepEqual(r.issues,[]);assert.deepEqual(r.notDrawn,[]);
});
test('the plain checks are written in their exact words, in the order of the decisions',()=>{
 const r=worked({b:{status:'accepted'},bp0:{title:'x'}},[]);
 // D1 is superseded with no successor, D2 is accepted with a choice and approvals.
 assert.deepEqual(r.checks.map(c=>c.text),['D1 Use a spreadsheet: no successor']);
 const t=worked({b:{members:['ba0','ba1']},ba0:{chosen:'no'}},[]);
 assert.ok(t.checks.some(c=>c.text==='D2 Use a database: no choice'),JSON.stringify(t.checks));assert.ok(t.checks.some(c=>c.text==='D2 Use a database: no approval'));
 assert.ok(t.issues.filter(i=>i.code==='SBN-DECISION-GAP').every(i=>!i.error&&!i.incomplete));
 const u=worked({a:{status:'accepted'}});
 assert.deepEqual(u.checks.map(c=>[c.text,c.error]),[['D1 Use a spreadsheet: status words disagree (accepted, but superseded by D2)',true]]);
 assert.ok(u.issues.some(i=>i.code==='SBN-DECISION-STATUS'&&i.error));
});
test('a rejected or proposed decision that is superseded raises no check, and a decision may be the older end of several supersessions',()=>{
 const r=worked({a:{status:'rejected'}},[{key:'l1',from:'b',to:'a'},{key:'l2',from:'c',to:'a'}]);
 assert.deepEqual(r.checks,[]);assert.deepEqual(r.decisions[0].supersededBy,[2,3]);assert.deepEqual(r.decisions[2].supersedes,[1]);
});
test('supersession cycles: a direct one, a long one, and a chain that is not a cycle',()=>{
 const direct=worked({},[{key:'l1',from:'b',to:'a'},{key:'l2',from:'a',to:'b'}]);
 assert.deepEqual(direct.links.map(l=>l.cycle),[true,true]);assert.ok(direct.checks.some(c=>c.text==='Supersession cycle: D1, D2'&&c.error));assert.equal(direct.issues.filter(i=>i.error&&/cycle/.test(i.message)).length,2);
 const long=worked({},[{key:'l1',from:'a',to:'b'},{key:'l2',from:'b',to:'c'},{key:'l3',from:'c',to:'a'},]);assert.deepEqual(long.links.map(l=>l.cycle),[true,true,true]);assert.ok(long.checks.some(c=>c.text==='Supersession cycle: D1, D2, D3'));
 const chain=worked({},[{key:'l1',from:'c',to:'b'},{key:'l2',from:'b',to:'a'},{key:'l3',from:'c',to:'a'}]);assert.deepEqual(chain.links.map(l=>l.cycle),[false,false,false],'a diamond or shortcut is not a cycle');
 const mixed=worked({},[{key:'l1',from:'a',to:'b'},{key:'l2',from:'b',to:'a'},{key:'l3',from:'c',to:'a'}]);assert.deepEqual(mixed.links.map(l=>l.cycle),[true,true,false]);assert.ok(mixed.checks.some(c=>c.text==='Supersession cycle: D1, D2'));
});
test('links: one for each ordered pair, two different decisions, only drawn decisions, kind supersedes',()=>{
 const r=worked({},[{key:'l1',from:'b',to:'a'},{key:'l2',from:'b',to:'a'},{key:'l3',from:'b',to:'b'},{key:'l4',from:'b',to:'ba0'},{key:'l5',from:'c',to:'a',kind:'replaces'},{key:'l6',from:'c',to:'b',kind:'supersedes'}]);
 assert.deepEqual(r.links.map(l=>[l.from,l.to]),[[1,0],[2,1]]);
 assert.equal(r.issues.filter(i=>i.code==='SBN-DECISION-SUPERSEDES'&&i.error).length,4);assert.equal(r.notDrawn.filter(l=>/Supersession left out/.test(l)).length,4);
});
test('the limits: what is over a limit is not drawn, is listed and is an error once',()=>{
 const many=Array.from({length:7},(_,i)=>({key:'o'+i,title:'Option '+i,kind:'alternative',reason:'r',members:[]}));
 const r=q.computeDecision([{key:'d',title:'D',kind:'decision',date:'x',status:'proposed',question:'Q?',members:many.map(o=>o.key)}],many,[]);
 assert.equal(r.decisions[0].alternatives.length,6);assert.equal(r.issues.filter(i=>i.code==='SBN-DECISION-LIMIT').length,1);assert.ok(r.notDrawn.some(l=>/Beyond the limit of 6 \(alternative of D\): Option 6/.test(l)));
 const full=Array.from({length:7},(_,i)=>({key:'p'+i,title:'Person '+i,kind:'approval',role:'Role '+i,date:'Date '+i,note:'Note '+i,members:[]}));
 const f=q.computeDecision([{key:'d',title:'D',kind:'decision',date:'x',status:'proposed',question:'Q?',members:full.map(o=>o.key)}],full,[]);
 assert.ok(f.notDrawn.some(l=>l.includes('Person 6')&&l.includes('Role: Role 6')&&l.includes('Date: Date 6')&&l.includes('Note: Note 6')));
 const ro=many.map(o=>({...o,reason:'Reason '+o.title}));
 assert.ok(q.computeDecision([{key:'d',title:'D',kind:'decision',date:'x',status:'proposed',question:'Q?',members:ro.map(o=>o.key)}],ro,[]).notDrawn.some(l=>l.includes('Option 6')&&l.includes('Reason: Reason Option 6')));
 const ds2=Array.from({length:21},(_,i)=>({key:'d'+i,title:'D'+i,kind:'decision',date:'when '+i,status:'proposed',question:'Q'+i+'?',rationale:'Why '+i,note:'N'+i,members:i===20?['k']:[]}));
 const kid={key:'k',title:'Kid',kind:'alternative',reason:'Kid reason',members:[]};
 const g=q.computeDecision(ds2,[kid],[]).notDrawn.join('\n');
 for(const w of ['when 20','Q20?','Why 20','N20','Kid','Kid reason']) assert.ok(g.includes(w),w);
 const ds=Array.from({length:21},(_,i)=>({key:'d'+i,title:'D'+i,kind:'decision',date:'x',status:'proposed',question:'Q?',members:[]}));
 const s=q.computeDecision(ds,[],[]);assert.equal(s.decisions.length,20);assert.ok(s.notDrawn.some(l=>/Decision beyond the limit of 20: D20/.test(l)));assert.equal(s.issues.filter(i=>i.code==='SBN-DECISION-LIMIT').length,1);
 const t=q.computeDecision(ds,[],[{key:'l',from:'d0',to:'d20'}]);assert.equal(t.links.length,0,'a link to a decision beyond the limit is left out');
});
test('a missing value is a warning while drafting and an error in a review; a wrong value is an error in both',async()=>{
 const cases=[
  ['SBN-DECISION-DECISION',ok+dec('X','Extra',{status:'proposed',question:'Q?'})],
  ['SBN-DECISION-DECISION',ok+dec('X','Extra',{date:'2026',question:'Q?'})],
  ['SBN-DECISION-DECISION',ok+dec('X','Extra',{date:'2026',status:'proposed'})],
  ['SBN-DECISION-KIND',ok+dec('X','Extra',{date:'d',status:'proposed',question:'Q?'},[['Unfinished',{note:'no kind'}]])],
  ['SBN-DECISION-ALTERNATIVE',ok+dec('X','Extra',{date:'d',status:'proposed',question:'Q?'},[alt(undefined,'r')])],
  ['SBN-DECISION-ALTERNATIVE',ok+dec('X','Extra',{date:'d',status:'proposed',question:'Q?'},[alt('Yes',undefined)])],
  ['SBN-DECISION-APPROVAL',ok+dec('X','Extra',{date:'d',status:'proposed',question:'Q?'},[app(undefined,'Chair','d')])],
  ['SBN-DECISION-APPROVAL',ok+dec('X','Extra',{date:'d',status:'proposed',question:'Q?'},[app('Ana',undefined,'d')])],
  ['SBN-DECISION-APPROVAL',ok+dec('X','Extra',{date:'d',status:'proposed',question:'Q?'},[app('Ana','Chair',undefined)])],
  ['SBN-DECISION-TEXT',ok+dec('X','Extra',{date:'d',status:'proposed',question:'Q?'},[ev(undefined)])],
  ['SBN-DECISION-TEXT',ok+dec('X','Extra',{date:'d',status:'proposed',question:'Q?'},[ch(undefined)])],
 ];
 for(const [code,...parts] of cases){const d=await draft(...parts),r=await run(...parts);assert.ok(codes(d).includes(code),code+' '+JSON.stringify(d.diagnostics));assert.equal(sev(d,code),'warning',code+' while drafting');assert.equal(sev(r,code),'error',code+' in a review');}
});
test('each wrong value is an error and each other rule gives its code and severity',async()=>{
 assert.deepEqual(codes(await run(ok)),[]);
 const x=(kids=[],o={})=>ok+D('X','Extra','proposed',o,kids);
 const cases=[
  ['SBN-DECISION-DECISION','error',x([],{kind:'ruling'})],
  ['SBN-DECISION-DECISION','error',x([],{status:'approved'})],
  ['SBN-DECISION-DECISION','warning',x([],{})+D('Y','extra','proposed')],
  ['SBN-DECISION-KIND','error',x([['Odd',{kind:'task'}]])],
  ['SBN-DECISION-ALTERNATIVE','error',x([alt('Yes','r','maybe')])],
  ['SBN-DECISION-ALTERNATIVE','error',x([alt('Yes','r','yes'),alt('No','r','yes')])],
  ['SBN-DECISION-SUPERSEDES','error',ok+link('A','B')],
  ['SBN-DECISION-SUPERSEDES','error',ok+link('B','B')],
  ['SBN-DECISION-SUPERSEDES','error',ok+link('B','A',{note:'again'})],
  ['SBN-DECISION-SUPERSEDES','error',x([alt('Yes','r')])+link('X','Xk0')],
  ['SBN-DECISION-SUPERSEDES','error',x()+link('X','B',{kind:'replaces'})],
  ['SBN-DECISION-STATUS','error',D('A','Old','accepted',{},okChoice)+D('B','New','accepted',{},okChoice)+link('B','A')],
  ['SBN-DECISION-GAP','warning',D('A','Old','accepted',{},[alt('Yes','r')])],
  ['SBN-DECISION-GAP','warning',D('A','Old','accepted',{},[alt('Yes','r','yes')])],
  ['SBN-DECISION-GAP','warning',D('A','Old','superseded',{},[])],
  ['SBN-DECISION-OUTSIDE','error',ok+obj('Z','Stray',{kind:'alternative',reason:'r'},4)],
  ['SBN-DECISION-OUTSIDE','error',ok+`    element Q as container : Outer\n        with\n${meta({kind:'decision',date:'d',status:'proposed',question:'Q?'},12)}\n        element R as container : Inner\n            with\n${meta({kind:'decision',date:'d',status:'proposed',question:'Q?'},16)}\n`],
  ['SBN-DECISION-LIMIT','error',x(Array.from({length:7},(_,i)=>alt('Option '+i,'r')))],
  ['SBN-DECISION-LIMIT','error',x(Array.from({length:9},(_,i)=>ev('E'+i)))],
  ['SBN-DECISION-LIMIT','error',x(Array.from({length:9},(_,i)=>ch('C'+i)))],
  ['SBN-DECISION-LIMIT','error',x(Array.from({length:7},(_,i)=>app('P'+i,'r','d')))],
  ['SBN-DECISION-EMPTY','warning',obj('H1','Stray',{kind:'alternative',reason:'r'},4)],
 ];
 for(const [code,severity,...parts] of cases){const r=await run(...parts),d=await draft(...parts);assert.ok(codes(r).includes(code),code+' '+JSON.stringify(r.diagnostics)+parts.join('').slice(-200));assert.ok(r.diagnostics.some(g=>g.code===code&&g.severity===severity),code+' '+severity+' '+JSON.stringify(r.diagnostics.filter(g=>g.code===code)));assert.ok(d.diagnostics.some(g=>g.code===code&&g.severity===severity),code+' while drafting');}
 const none=await verify(view(),'review');assert.ok(codes(none).includes('SBN-DECISION-EMPTY'));
 const cyc=await run(D('A','One','proposed')+D('B','Two','proposed')+link('A','B')+link('B','A'));assert.ok(cyc.diagnostics.filter(d=>d.code==='SBN-DECISION-SUPERSEDES'&&d.severity==='error').length>=2,JSON.stringify(cyc.diagnostics));
});
test('a decision with no title (a model built another way: in source the name of an element is its id) is a warning while drafting and an error in a review, and is drawn as no title',()=>{
 const r=q.computeDecision([{key:'s',title:'',kind:'decision',date:'d',status:'proposed',question:'Q?',members:[]}],[],[]);
 assert.equal(r.decisions.length,1);assert.deepEqual(r.issues.filter(i=>i.code==='SBN-DECISION-DECISION').map(i=>[!!i.error,!!i.incomplete]),[[false,true]]);assert.deepEqual(r.checks,[]);
});
test('an object inside an object and an object outside every decision are reported',()=>{
 const r=q.computeDecision([{key:'d',title:'D',kind:'decision',date:'x',status:'proposed',question:'Q?',members:['a']}],[{key:'a',title:'A',kind:'alternative',reason:'r',members:['b']},{key:'b',title:'B',kind:'alternative',reason:'r',members:[]}],[]);
 assert.deepEqual(r.issues.filter(i=>i.code==='SBN-DECISION-OUTSIDE').map(i=>[i.key,i.error]),[['b',true]]);assert.ok(r.notDrawn.some(l=>/Outside every decision/.test(l)));
});
test('there is no diagnostic about how good or recent a decision is, nothing is ordered by date, and nothing is signed',async()=>{
 const odd=D('A','Old','proposed',{date:'2099-12-31'})+D('B','New','proposed',{date:'1999-01-01'});
 assert.deepEqual(codes(await run(odd)),[]);
 const r=q.computeDecision([{key:'a',title:'A',kind:'decision',date:'2099',status:'proposed',question:'Q?',members:[]},{key:'b',title:'B',kind:'decision',date:'1999',status:'proposed',question:'Q?',members:[]}],[],[]);assert.deepEqual(r.decisions.map(d=>d.title),['A','B'],'the order written, not the order of the dates');
 assert.ok(!q.computeDecision.toString().match(/new Date|Date\.|Date\(|hash|signature|crypto|bottleneck|recommend|\bwise|score|sort\(.*date/i),'no date is parsed, compared or ordered and nothing is signed');
});
