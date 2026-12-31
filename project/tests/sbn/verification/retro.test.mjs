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
const retro=await import(pathToFileURL(resolve(output,'sbn/packages/profiles/src/retro.js')));
const example=readFileSync('website/examples/basics/167-retro.sbnd','utf8');
const source=text=>({entry:'main.sbnd',files:[{id:'main.sbnd',text,revision:'1',encoding:'utf-8',writable:true}]});
const context={checkpoint:async()=>{}};
async function verify(text,level='review'){const r=createRuntime(createCompleteRuntimeOptions());try{return await r.verifier.verifySources(source(text),{scope:{kind:'workarea'},purpose:'design',level});}finally{r.destroy();}}
async function scene(text,id='retro'){
 const runtime=createRuntime(createCompleteRuntimeOptions());
 try{
  await runtime.open(source(text));
  const snapshot=runtime.snapshot(),definition=createCompletePresentationPack().registrations.projections.find(p=>p.id===getProfile('retro.board@1').projection);
  const input={snapshot,scope:{kind:'view',target:{file:'main.sbnd',id}},resolvedProperties:{},fontGeneration:'f',styleGeneration:'s'};
  const requests=await definition.measure(input,context);
  return await definition.project(input,{revision:snapshot.revision,versions:snapshot.versions,fingerprint:snapshot.semanticFingerprint,fontGeneration:'f',coverage:snapshot.coverage,measurements:Object.fromEntries(requests.map(r=>[r.id,{width:r.text.length*9}]))},context);
 }finally{runtime.destroy();}
}
const texts=item=>(item.primitives??[]).filter(p=>p.kind==='text').flatMap(p=>p.runs.map(r=>r.text));
const diagnostics=report=>report.diagnostics.filter(d=>d.severity!=='info');
const codes=report=>diagnostics(report).map(d=>d.code);
const severity=(report,code)=>diagnostics(report).find(d=>d.code===code)?.severity;
const item=(id,title,x={})=>`    element ${id} as object : ${title}\n${Object.keys(x).length?`        with\n${Object.entries(x).map(([k,v])=>`            metadata.x_retro.${k} ${/^[a-z0-9]+$/.test(String(v))?v:JSON.stringify(String(v))}\n`).join('')}`:''}`;
const link=(a,b)=>`    connect ${a} to ${b} as assoc\n`;
const view=(options,...parts)=>`version sbnd_v1.00\n\nview retro as retro.board@1\n    with\n        id "retro"\n${options===null?'':`        projection\n            options\n${Object.entries(options).map(([k,v])=>`                ${k} ${JSON.stringify(v)}\n`).join('')}`}${parts.join('')}`;
const OPT={sprint:'Sprint 7'};
const find=(items,word)=>items.find(i=>texts(i).includes(word));
const full=(...extra)=>view(OPT,item('P','What went well?',{kind:'prompt'}),item('C','Pairing helped',{kind:'contribution',author:'Priya'}),item('T','Working together',{kind:'theme'}),item('A','Pair on payments',{kind:'action',owner:'Priya',due:'2027-01-15',status:'done',followup:'Used on three stories'}),link('C','P'),link('C','T'),link('T','A'),...extra);

test('the example verifies with no diagnostics at review level and draws the sprint label, four columns, the action text and the caption',async()=>{
 const report=await verify(example);
 assert.equal(report.outcome,'valid',JSON.stringify(report.diagnostics));
 assert.deepEqual(codes(report),[]);
 const t=(await scene(example)).upsert.flatMap(texts);
 assert.ok(t.some(s=>s.startsWith('Follow-up: Started in')));
 for(const s of ['Retrospective','Sprint 7','Prompts','Contributions','Themes','Actions','2 entries','Author: anonymous','Author: Priya','Status: done','Status: open','Owner: Tom','Due: 2027-01-15','2 prompts, 3 contributions, 2 themes, 2 actions (1 done)'])assert.ok(t.includes(s),s);
});
test('the four columns stand left to right and each lists its entries in the order written',async()=>{
 const text=view(OPT,item('A','Act one',{kind:'action'}),item('B','Prompt one',{kind:'prompt'}),item('C','Theme one',{kind:'theme'}),item('D','Contribution one',{kind:'contribution'}),item('E','Prompt two',{kind:'prompt'}),item('F','Act two',{kind:'action'}));
 const items=(await scene(text)).upsert,at=w=>find(items,w);
 assert.ok(at('Prompt one').bounds.x<at('Contribution one').bounds.x&&at('Contribution one').bounds.x<at('Theme one').bounds.x&&at('Theme one').bounds.x<at('Act one').bounds.x);
 assert.equal(at('Prompt one').bounds.x,at('Prompt two').bounds.x);assert.ok(at('Prompt one').bounds.y<at('Prompt two').bounds.y);
 assert.ok(at('Act one').bounds.y<at('Act two').bounds.y);
 assert.equal(at('Prompt one').bounds.width,208);
});
test('an anonymous author is drawn as written and nothing more: no diagnostic, no marker',async()=>{
 const text=view(OPT,item('P','Q',{kind:'prompt'}),item('A','Said it',{kind:'contribution',author:'anonymous'}),item('B','Said it too',{kind:'contribution',author:' Anonymous '}),link('A','P'),link('B','P'));
 const r=await verify(text);assert.equal(r.outcome,'valid');assert.deepEqual(codes(r),[]);
 const items=(await scene(text)).upsert;
 assert.ok(texts(find(items,'Said it')).includes('Author: anonymous'));assert.ok(texts(find(items,'Said it too')).includes('Author: Anonymous'));
});
test('an action shows its status, owner, due text and follow-up as written; only an action reads them',async()=>{
 const items=(await scene(view(OPT,item('A','Do it',{kind:'action',owner:'Tom',due:'next Friday',status:'dropped',followup:'Not needed now'}),item('B','Odd',{kind:'action',status:'later'}),item('C','Theme',{kind:'theme',owner:'Tom',due:'soon',status:'done',followup:'x'})))).upsert;
 const t=texts(find(items,'Do it'));
 assert.deepEqual(t.filter(s=>/^(Status|Owner|Due|Follow-up):/.test(s)),['Status: dropped','Owner: Tom','Due: next Friday','Follow-up: Not needed now']);
 assert.ok(!texts(find(items,'Odd')).some(s=>s.startsWith('Status')),'a wrong word is not drawn');
 assert.ok(!texts(find(items,'Theme')).some(s=>/^(Status|Owner|Due|Follow-up):/.test(s)),'a theme reads none of these');
});
test('a full board: every allowed link is a plain line between facing card edges and the whole board has no diagnostic',async()=>{
 const text=full();
 const r=await verify(text);assert.equal(r.outcome,'valid');assert.deepEqual(codes(r),[]);
 const items=(await scene(text)).upsert,lines=items.filter(x=>x.primitives?.length&&x.primitives.every(p=>p.kind==='path'&&!p.paint['stroke-dasharray'])&&x.bounds.width>0&&x.bounds.width<60);
 assert.equal(lines.length,3);
 const c=find(items,'Pairing helped'),p=find(items,'What went well?'),l=lines.find(x=>x.bounds.x===p.bounds.x+p.bounds.width);
 assert.ok(l,'a link line from the prompt to the contribution');assert.equal(l.bounds.x+l.bounds.width,c.bounds.x);
});
test('an empty column is drawn and is not a diagnostic',async()=>{
 const text=view(OPT,item('P','Q',{kind:'prompt'}),item('C','Said',{kind:'contribution'}),link('C','P'));
 const r=await verify(text);assert.equal(r.outcome,'valid');assert.deepEqual(codes(r),[]);
 const t=(await scene(text)).upsert.flatMap(texts);
 assert.ok(t.includes('0 entries')&&t.includes('No entries written')&&t.includes('1 prompt, 1 contribution, 0 themes, 0 actions (0 done)'));
});
test('no sprint label is fine: no diagnostic and nothing at the right of the band',async()=>{
 const text=view(null,item('P','Q',{kind:'prompt'}));
 const r=await verify(text);assert.equal(r.outcome,'valid');assert.deepEqual(codes(r),[]);
 assert.ok(!(await scene(text)).upsert.flatMap(texts).includes('Sprint 7'));
});
test('a missing kind is a warning in a draft and an error in a review; an unknown kind is always an error; both are drawn in the column Unsorted',async()=>{
 const missing=view(OPT,item('A','No kind'));
 const draft=await verify(missing,'semantic'),rev=await verify(missing,'review');
 assert.equal(draft.outcome,'valid');assert.equal(severity(draft,'SBN-RETRO-KIND'),'warning');assert.equal(rev.outcome,'invalid');assert.equal(severity(rev,'SBN-RETRO-KIND'),'error');
 const unknown=view(OPT,item('A','Odd kind',{kind:'vote'}));
 for(const level of ['semantic','review']){const r=await verify(unknown,level);assert.equal(r.outcome,'invalid');assert.equal(severity(r,'SBN-RETRO-KIND'),'error');}
 const items=(await scene(unknown)).upsert;
 assert.ok(items.flatMap(texts).includes('Unsorted'));
 assert.ok(find(items,'Odd kind').bounds.x>find(items,'Actions').bounds.x,'the fifth column stands after the four');
});
test('a status on something that is not an action, or a status that is not open, done or dropped, is the warning SBN-RETRO-STATUS',async()=>{
 for(const parts of [[item('A','Said',{kind:'contribution',status:'done'})],[item('A','Fix',{kind:'action',status:'maybe',owner:'Tom'})]]){
  const r=await verify(view(OPT,...parts));assert.equal(r.outcome,'valid');assert.deepEqual(codes(r),['SBN-RETRO-STATUS']);assert.equal(severity(r,'SBN-RETRO-STATUS'),'warning');
 }
});
test('a link between any other pair of kinds, or in the wrong direction, is the error SBN-RETRO-LINK and is drawn dashed and red',async()=>{
 for(const [a,b] of [['P','C'],['T','C'],['A','C'],['C','A'],['P','T'],['T','P'],['A','T'],['P','A']]){
  const text=view(OPT,item('P','Q',{kind:'prompt'}),item('C','Said',{kind:'contribution'}),item('T','Group',{kind:'theme'}),item('A','Fix',{kind:'action',status:'open',owner:'Tom'}),link('C','P'),link('C','T'),link('T','A'),link(a,b));
  const r=await verify(text);assert.equal(r.outcome,'invalid',a+b);assert.ok(codes(r).includes('SBN-RETRO-LINK'),a+b);assert.equal(severity(r,'SBN-RETRO-LINK'),'error');
  assert.ok((await scene(text)).upsert.some(x=>x.primitives?.some(p=>p.kind==='path'&&p.paint['stroke-dasharray']==='4 3'&&p.paint.stroke==='#b91c1c'&&x.bounds.height<900)),a+b);
 }
});
test('an open action with no owner is the warning SBN-RETRO-OWNER; an owner, or another status, clears it',async()=>{
 const bare=await verify(view(OPT,item('A','Fix',{kind:'action',status:'open'})));
 assert.equal(bare.outcome,'valid');assert.deepEqual(codes(bare),['SBN-RETRO-OWNER']);assert.equal(severity(bare,'SBN-RETRO-OWNER'),'warning');
 assert.deepEqual(codes(await verify(view(OPT,item('A','Fix',{kind:'action',status:'open',owner:'Tom'})))),[]);
 assert.deepEqual(codes(await verify(view(OPT,item('A','Fix',{kind:'action'})))),[],'an action with no status is not guessed to be open');
 assert.deepEqual(codes(await verify(view(OPT,item('A','Fix',{kind:'action',status:'dropped'})))),[]);
});
test('a done action with no follow-up is the warning SBN-RETRO-FOLLOWUP; with a follow-up it is clean',async()=>{
 const bare=await verify(view(OPT,item('A','Fix',{kind:'action',status:'done',owner:'Tom'})));
 assert.equal(bare.outcome,'valid');assert.deepEqual(codes(bare),['SBN-RETRO-FOLLOWUP']);assert.equal(severity(bare,'SBN-RETRO-FOLLOWUP'),'warning');
 assert.match(bare.diagnostics.find(d=>d.code==='SBN-RETRO-FOLLOWUP').message,/without a recorded follow-up/);
 assert.deepEqual(codes(await verify(view(OPT,item('A','Fix',{kind:'action',status:'done',followup:'Used twice'})))),[]);
});
test('a theme with no contributions is the warning SBN-RETRO-THEME; a contribution linked into it clears it; a prompt does not',async()=>{
 const bare=await verify(view(OPT,item('T','Group',{kind:'theme'})));
 assert.equal(bare.outcome,'valid');assert.deepEqual(codes(bare),['SBN-RETRO-THEME']);assert.equal(severity(bare,'SBN-RETRO-THEME'),'warning');
 assert.deepEqual(codes(await verify(view(OPT,item('T','Group',{kind:'theme'}),item('C','Said',{kind:'contribution'}),link('C','T')))),[]);
 assert.deepEqual(codes(await verify(view(OPT,item('T','Group',{kind:'theme'}),item('P','Q',{kind:'prompt'}),link('P','T')))).sort(),['SBN-RETRO-LINK','SBN-RETRO-THEME']);
});
test('author and note are drawn as written; long titles wrap and the card grows; many entries stack',async()=>{
 const text=view(OPT,item('A','A title that is long enough that it has to wrap onto several lines of the card',{kind:'contribution',author:'Priya',note:'Said it twice'}),item('B','Short',{kind:'contribution'}),item('C','Third',{kind:'contribution'}));
 const items=(await scene(text)).upsert,l=items.find(i=>texts(i).some(s=>/^A title/.test(s))),s=find(items,'Short'),third=find(items,'Third');
 for(const w of ['Author: Priya','Said it twice'])assert.ok(texts(l).includes(w),w);
 assert.ok(l.bounds.height>s.bounds.height&&s.bounds.height===44);
 assert.equal(third.bounds.y,s.bounds.y+s.bounds.height+8,'cards stack with a gap of 8');
});
test('nothing says anything about safety, mood, participation or a score, and anonymity is never promised',async()=>{
 const t=(await scene(example)).upsert.flatMap(texts).join(' ')+' '+retro.computeRetro([{key:'a',title:'A',kind:'contribution',author:'anonymous'},{key:'b',title:'B',kind:'action',status:'open'},{key:'c',title:'C',kind:'action',status:'done'},{key:'d',title:'D',kind:'theme'}],[],'Sprint 9').issues.map(i=>i.message).join(' ');
 assert.ok(!(/safe|mood|score|particip|velocity|confidential|private|secure|encrypt|cryptograph/i.test(t)),t);
});
test('the calculation: columns, counts, trimming and the checks',()=>{
 const {computeRetro,retroCount,retroCaption}=retro;
 assert.equal(retroCount(1),'1 entry');assert.equal(retroCount(0),'0 entries');
 assert.equal(retroCaption(1,1,1,1,1),'1 prompt, 1 contribution, 1 theme, 1 action (1 done)');
 assert.equal(retroCaption(0,2,0,3,0),'0 prompts, 2 contributions, 0 themes, 3 actions (0 done)');
 const r=computeRetro([{key:'p',title:'P',kind:' prompt ',note:' n ',author:'x'},{key:'c',title:'C',kind:'contribution',author:' Priya ',owner:'x'},{key:'t',title:'T',kind:'theme'},{key:'a',title:'A',kind:'action',owner:' Tom ',due:' soon ',status:' done ',followup:' yes '},{key:'o',title:'O',kind:'action',status:'open'},{key:'e',title:'E',kind:'what'},{key:'f',title:'F'},{key:'u',title:'U',kind:'theme'}],[{from:'c',to:'p'},{from:'c',to:'p'},{from:'c',to:'t'},{from:'t',to:'a'},{from:'a',to:'c'},{from:'p',to:'c'},{from:'c',to:'missing'}],' Sprint 4 ');
 assert.equal(r.sprint,'Sprint 4');
 assert.deepEqual(r.entries.map(e=>[e.kind,e.author,e.owner,e.due,e.status,e.followup,e.note]),[['prompt','','','','','','n'],['contribution','Priya','','','','',''],['theme','','','','','',''],['action','','Tom','soon','done','yes',''],['action','','','','open','',''],['','','','','','',''],['','','','','','',''],['theme','','','','','','']]);
 assert.deepEqual(r.columns.map(c=>[c.heading,c.entries.map(e=>e.key)]),[['Prompts',['p']],['Contributions',['c']],['Themes',['t','u']],['Actions',['a','o']],['Unsorted',['e','f']]]);
 assert.deepEqual([r.prompts,r.contributions,r.themes,r.actions,r.done],[1,1,2,2,1]);
 assert.deepEqual(r.issues.map(i=>[i.code,i.key,!!i.incomplete,!!i.error]),[['SBN-RETRO-KIND','e',false,true],['SBN-RETRO-KIND','f',true,false],['SBN-RETRO-LINK','a',false,true],['SBN-RETRO-LINK','p',false,true],['SBN-RETRO-OWNER','o',false,false],['SBN-RETRO-THEME','u',false,false]]);
 assert.deepEqual(computeRetro([],[],undefined).issues,[]);
 assert.equal(computeRetro([],[],undefined).columns.length,4,'the four columns stand even when empty');
});
