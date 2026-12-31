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
const mv=await import(pathToFileURL(resolve(output,'sbn/packages/profiles/src/mvote.js')));
const example=readFileSync('website/examples/basics/180-mvote-record.sbnd','utf8');
const source=text=>({entry:'main.sbnd',files:[{id:'main.sbnd',text,revision:'1',encoding:'utf-8',writable:true}]});
const context={checkpoint:async()=>{}};
async function verify(text,level='review'){const r=createRuntime(createCompleteRuntimeOptions());try{return await r.verifier.verifySources(source(text),{scope:{kind:'workarea'},purpose:'design',level});}finally{r.destroy();}}
async function scene(text,id='session'){
 const runtime=createRuntime(createCompleteRuntimeOptions());
 try{
  await runtime.open(source(text));
  const snapshot=runtime.snapshot(),definition=createCompletePresentationPack().registrations.projections.find(p=>p.id===getProfile('mvote.record@1').projection);
  const input={snapshot,scope:{kind:'view',target:{file:'main.sbnd',id}},resolvedProperties:{},fontGeneration:'f',styleGeneration:'s'};
  const requests=await definition.measure(input,context);
  return await definition.project(input,{revision:snapshot.revision,versions:snapshot.versions,fingerprint:snapshot.semanticFingerprint,fontGeneration:'f',coverage:snapshot.coverage,measurements:Object.fromEntries(requests.map(r=>[r.id,{width:r.text.length*9}]))},context);
 }finally{runtime.destroy();}
}
const texts=item=>(item.primitives??[]).filter(p=>p.kind==='text').flatMap(p=>p.runs.map(r=>r.text));
const diagnostics=report=>report.diagnostics.filter(d=>d.severity!=='info');
const codes=report=>diagnostics(report).map(d=>d.code);
const severity=(report,code)=>diagnostics(report).find(d=>d.code===code)?.severity;
const val=v=>typeof v==='string'&&!/^[a-z]+$/.test(v)?JSON.stringify(v):v;
const ind=n=>'    '.repeat(n);
const meta=(x,d)=>Object.keys(x).length?`${ind(d+1)}with\n${Object.entries(x).map(([k,v])=>`${ind(d+2)}metadata.x_mvote.${k} ${val(v)}\n`).join('')}`:'';
const push=k=>k.split('\n').map(l=>l?'    '+l:l).join('\n');
const obj=(id,title,x={},d=1,...kids)=>`${ind(d)}element ${id} as object : ${title}\n${meta(x,d)}${kids.map(push).join('')}`;
const item=(id,title,x={kind:'item'},d=1,...kids)=>obj(id,title,x,d,...kids);
const ballot=(id,voter,votes,title=voter,extra={})=>obj(id,title,{kind:'ballot',...(voter?{voter}:{}),...(votes?{votes}:{}),...extra});
const round=(id,title,x={kind:'round'},d=1,...kids)=>`${ind(d)}element ${id} as container : ${title}\n${meta(x,d)}${kids.map(push).join('')}`;
const OPT={question:'Which first?',allowance:'5 votes each'};
const view=(options,...parts)=>`version sbnd_v1.00\n\nview session as mvote.record@1\n    with\n        id "session"\n${Object.keys(options).length?`        projection\n            options\n${Object.entries(options).map(([k,v])=>`                ${k} ${JSON.stringify(v)}\n`).join('')}`:''}${parts.join('')}`;
const R=(id,title,...kids)=>round(id,title,{kind:'round'},1,...kids);
const find=(items,word)=>items.find(i=>texts(i).includes(word));
const two=(...extra)=>R('R1','Round 1',item('I1','Text them'),item('I2','Card on the desk'),ballot('B1','Ana','Text them:3, Card on the desk:2'),ballot('B2','Ben','Text them:1, Card on the desk:4'),...extra);
const base=(options=OPT)=>view(options,two());

test('the example verifies with no diagnostics at review level and draws the band, both rounds, the sums and the caption',async()=>{
 const report=await verify(example);
 assert.equal(report.outcome,'valid',JSON.stringify(report.diagnostics));
 assert.deepEqual(codes(report),[]);
 const t=(await scene(example)).upsert.flatMap(texts);
 for(const s of ['Question','Allowance: 5 votes each','Round 1','Runoff','Item','Total','Votes used','Ana','Ben','Sam','Lee','9','10','5','2','1','2 rounds, 6 items, 4 voters'])assert.ok(t.includes(s),s);
 assert.ok(t.join(' ').includes('reminding patients'));
});
test('a clean record has no diagnostic and the caption counts',async()=>{
 const text=base();
 const r=await verify(text);assert.equal(r.outcome,'valid');assert.deepEqual(codes(r),[]);
 assert.ok((await scene(text)).upsert.flatMap(texts).includes('1 round, 2 items, 2 voters'));
});
test('the rows are stacked with no gap, the footer follows the last row, and the totals and votes used are the plain sums',async()=>{
 const items=(await scene(base())).upsert,a=find(items,'Text them'),b=find(items,'Card on the desk'),used=items.find(i=>texts(i).includes('Votes used'));
 assert.ok(a&&b&&used);assert.equal(b.bounds.y,a.bounds.y+a.bounds.height);assert.equal(used.bounds.y,b.bounds.y+b.bounds.height);
 assert.deepEqual(texts(a).filter(s=>/^\d+$/.test(s)),['3','1','4']);assert.deepEqual(texts(b).filter(s=>/^\d+$/.test(s)),['2','4','6']);
 assert.deepEqual(texts(used).filter(s=>/^\d+$/.test(s)),['5','5']);
});
test('a vote not written is a dash, an item nobody voted for has a dash as its total, the sum is plain and the numbers are trimmed',async()=>{
 const text=view(OPT,R('R1','Round 1',item('I1','One'),item('I2','Two'),item('I3','Three'),ballot('B1','Ana','One:2.50, Two:0.1'),ballot('B2','Ben','One:0.1, Two:3.14159')));
 const items=(await scene(text)).upsert,t=items.flatMap(texts);
 for(const s of ['2.5','0.1','2.6','3.1416','3.2416','-'])assert.ok(t.includes(s),s);
 const three=find(items,'Three');assert.deepEqual(texts(three).filter(s=>s==='-'),['-','-','-']);
});
test('the same item twice in one ballot draws both numbers joined with a plus and adds them',async()=>{
 const text=view(OPT,R('R1','Round 1',item('I1','One'),ballot('B1','Ana','One:2, one:3')));
 const t=(await scene(text)).upsert.flatMap(texts);assert.ok(t.includes('2 + 3')&&t.includes('5'));
});
test('the question and the allowance are drawn as written and wrapped; an allowance is text and the number in it is only read by the check',async()=>{
 const text=view({question:'One two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty twenty-one twenty-two',allowance:'Up to 3 dots each, in any colour'},R('R1','Round 1',item('I1','One'),ballot('B1','Ana','One:2')));
 const t=(await scene(text)).upsert.flatMap(texts);
 assert.ok(t.includes('Allowance: Up to 3 dots each, in any colour'));assert.ok(t.join(' ').includes('twenty-two'));
 assert.ok(!t.some(s=>/winner|best|consensus|agreed|decision/i.test(s)));
});
test('SBN-MVOTE-QUESTION and SBN-MVOTE-ALLOWANCE are warnings while drafting and errors in a review',async()=>{
 const text=base();
 const noQuestion=text.replace(/ {16}question .*\n/,''),noAllowance=text.replace(/ {16}allowance .*\n/,'');
 for(const [t,code] of [[noQuestion,'SBN-MVOTE-QUESTION'],[noAllowance,'SBN-MVOTE-ALLOWANCE']]){
  const d=await verify(t,'semantic'),r=await verify(t,'review');
  assert.equal(d.outcome,'valid');assert.deepEqual(codes(d),[code]);assert.equal(severity(d,code),'warning');
  assert.equal(r.outcome,'invalid');assert.equal(severity(r,code),'error');
 }
 const items=view({},R('R1','Round 1',item('I1','One')));const none=await verify(items,'semantic');assert.deepEqual(codes(none).sort(),['SBN-MVOTE-EMPTY','SBN-MVOTE-QUESTION']);
});
test('SBN-MVOTE-KIND: a container kind other than round and an object kind other than item or ballot are errors; all are drawn',async()=>{
 const text=view(OPT,round('R','Round 1',{kind:'group'},1,item('I','Text them',{kind:'thing'}),ballot('B','Ana','Text them:1',undefined,{kind:'vote'})));
 const r=await verify(text,'semantic');assert.equal(r.outcome,'invalid');assert.deepEqual(codes(r).sort(),['SBN-MVOTE-KIND','SBN-MVOTE-KIND','SBN-MVOTE-KIND']);
 const t=(await scene(text)).upsert.flatMap(texts);for(const s of ['Round 1','Text them','Ana'])assert.ok(t.includes(s),s);
});
test('SBN-MVOTE-VOTES: a part that does not read, a number that is not finite and a negative number are errors; the part is left out of the sums and drawn under the table',async()=>{
 for(const votes of ['Text them:3, Card on the desk 2','Text them:3, :2','Text them:3, Card on the desk:high','Text them:3, Card on the desk:1e999','Text them:3, Card on the desk:-1','Text them:3, Card on the desk:','Text them:3,, Card on the desk:2']){
  const text=view(OPT,R('R1','Round 1',item('I1','Text them'),item('I2','Card on the desk'),ballot('B1','Ana',votes)));
  const r=await verify(text,'semantic');assert.equal(r.outcome,'invalid',votes);assert.ok(codes(r).includes('SBN-MVOTE-VOTES'),votes);assert.equal(severity(r,'SBN-MVOTE-VOTES'),'error');
 }
 const text=view(OPT,R('R1','Round 1',item('I1','Text them'),item('I2','Card on the desk'),ballot('B1','Ana','Text them:3, Card on the desk:-1')));
 const t=(await scene(text)).upsert.flatMap(texts);assert.ok(t.some(s=>s.startsWith('Not read, Ana')&&s.includes('Card on the desk:-1')));assert.ok(!t.includes('-1'));
});
test('SBN-MVOTE-VOTES: a vote for an item that is not in the round is an error; it is drawn as an extra row marked not in this round, and counted',async()=>{
 const text=view(OPT,R('R1','Round 1',item('I1','Text them'),ballot('B1','Ana','Text them:3, Fridge magnet:2')));
 const r=await verify(text,'semantic');assert.equal(r.outcome,'invalid');assert.deepEqual(codes(r),['SBN-MVOTE-VOTES']);assert.ok(diagnostics(r)[0].message.includes('not in this round'));
 const items=(await scene(text)).upsert,extra=find(items,'Fridge magnet'),t=items.flatMap(texts);
 assert.ok(extra&&texts(extra).includes('not in this round'));assert.ok(t.includes('5'),'votes used counts the extra row');
});
test('SBN-MVOTE-OVER: votes used above the number read from the allowance is a warning; no number in the allowance turns the check off; items match ignoring case',async()=>{
 const over=view(OPT,R('R1','Round 1',item('I1','Text them'),ballot('B1','Ana',' TEXT THEM :6')));
 const r=await verify(over,'semantic');assert.equal(r.outcome,'valid');assert.deepEqual(codes(r),['SBN-MVOTE-OVER']);assert.equal(severity(r,'SBN-MVOTE-OVER'),'warning');assert.ok(diagnostics(r)[0].message.includes('Votes used exceeds the allowance written'));
 const equal=view(OPT,R('R1','Round 1',item('I1','Text them'),ballot('B1','Ana','Text them:5')));assert.deepEqual(codes(await verify(equal,'semantic')),[]);
 const none=view({...OPT,allowance:'as many as you like'},R('R1','Round 1',item('I1','Text them'),ballot('B1','Ana','Text them:600')));assert.deepEqual(codes(await verify(none,'review')),[]);
 assert.ok((await scene(over)).upsert.flatMap(texts).includes('6'));
});
test('SBN-MVOTE-DUPLICATE: the same voter on two ballots or two items with one title in a round are warnings; both are drawn',async()=>{
 const text=view(OPT,R('R1','Round 1',item('I1','Text them'),item('I2',' text them '),ballot('B1','Ana','Text them:1'),ballot('B2','ANA','Text them:2')));
 const r=await verify(text,'semantic');assert.equal(r.outcome,'valid');assert.deepEqual(codes(r),['SBN-MVOTE-DUPLICATE','SBN-MVOTE-DUPLICATE']);
 const items=(await scene(text)).upsert;assert.equal(items.filter(i=>texts(i).includes('Ana')||texts(i).includes('ANA')).length,2);
 const second=items.filter(i=>texts(i).includes('text them')||texts(i).includes('Text them')).length;assert.equal(second,2);
 const other=view(OPT,R('R1','Round 1',item('I1','Text them'),ballot('B1','Ana','Text them:1')),R('R2','Round 2',item('J1','Text them'),ballot('C1','Ana','Text them:1')));
 assert.deepEqual(codes(await verify(other,'semantic')),[]);
});
test('SBN-MVOTE-NEST: a round in a round and an object in an object are errors; the inner one is still drawn',async()=>{
 const rr=view(OPT,R('R','Outer',item('A','Text them'),round('S','Inner',{kind:'round'},1,item('B','Card on the desk'))));
 const a=await verify(rr,'semantic');assert.equal(a.outcome,'invalid');assert.ok(codes(a).includes('SBN-MVOTE-NEST'));
 const t=(await scene(rr)).upsert.flatMap(texts);for(const s of ['Outer','Inner','Text them','Card on the desk'])assert.ok(t.includes(s),s);
 const nn='version sbnd_v1.00\n\nelement "A" as "object"\n    with\n        id "A"\n        title "Outer item"\n        members\n            item\n                id "B"\n\nelement "B" as "object"\n    with\n        id "B"\n        title "Inner item"\n\nview "session" as "mvote.record@1"\n    with\n        id "session"\n        projection\n            options\n                question "Q"\n        selection\n            include\n                item\n                    id "A"\n                item\n                    id "B"\n';
 const b=await verify(nn,'semantic');assert.equal(b.outcome,'invalid');assert.ok(codes(b).includes('SBN-MVOTE-NEST'));
 const items=(await scene(nn)).upsert,o=find(items,'Outer item'),i=find(items,'Inner item');assert.ok(o&&i);assert.ok(i.bounds.y===o.bounds.y+o.bounds.height,'the inner item follows its holder in the same round');
});
test('SBN-MVOTE-EMPTY: a round with no item, a round with no ballot and a record with nothing are warnings; the rest is still drawn',async()=>{
 const noBallots=view(OPT,R('R1','Round 1',item('I1','Text them')));
 const a=await verify(noBallots,'semantic');assert.equal(a.outcome,'valid');assert.deepEqual(codes(a),['SBN-MVOTE-EMPTY']);
 const noItems=view(OPT,R('R1','Round 1',ballot('B1','Ana','')));const b=await verify(noItems,'semantic');assert.equal(b.outcome,'valid');assert.deepEqual(codes(b),['SBN-MVOTE-EMPTY']);
 const t=(await scene(noItems)).upsert.flatMap(texts);for(const s of ['Round 1','Ana','Votes used','1 round, 0 items, 1 voter'])assert.ok(t.includes(s),s);
 const nothing=view(OPT,R('R1','Round 1'));const c=await verify(nothing,'semantic');assert.deepEqual(codes(c),['SBN-MVOTE-EMPTY','SBN-MVOTE-EMPTY']);
});
test('objects written outside every container form one unnamed round with no heading, drawn before the named rounds',async()=>{
 const text=view(OPT,item('I1','Text them'),ballot('B1','Ana','Text them:2'),R('R1','Runoff',item('J1','Card'),ballot('C1','Ben','Card:1')));
 const r=await verify(text,'semantic');assert.deepEqual(codes(r),[]);
 const items=(await scene(text)).upsert,a=find(items,'Text them'),b=find(items,'Card');assert.ok(a&&b&&a.bounds.y<b.bounds.y);
 assert.ok(items.flatMap(texts).includes('2 rounds, 2 items, 2 voters'));
});
test('a ballot with no voter uses its title as the column header; a different title is drawn under the voter',async()=>{
 const text=view(OPT,R('R1','Round 1',item('I1','Text them'),ballot('B1','','Text them:1','Slip7'),ballot('B2','Ana','Text them:1','Table2')));
 const t=(await scene(text)).upsert.flatMap(texts);for(const s of ['Slip7','Ana','Table2'])assert.ok(t.includes(s),s);
 assert.ok(t.includes('1 round, 1 item, 1 voter'));
});
test('nothing is ordered, averaged, called a winner or a consensus: items stay in the order written whatever the totals',async()=>{
 const text=view(OPT,R('R1','Round 1',item('I1','Low item'),item('I2','High item'),ballot('B1','Ana','Low item:1, High item:4')));
 const items=(await scene(text)).upsert,a=find(items,'Low item'),b=find(items,'High item');assert.ok(a.bounds.y<b.bounds.y);
 const found=mv.computeMvote([{key:'r',title:'R',kind:'x',members:['a']}],[{key:'a',title:'A',kind:'y',votes:'X 1',members:['b']},{key:'b',title:'B'}],'',' ').issues;
 const messages=found.map(i=>i.message).join(' ')+items.flatMap(texts).join(' ');
 assert.ok(!(/winner|best|consensus|agreed|average|mean\b|decision|tie\b/i.test(messages)),messages);
});
test('the calculation: numbers, parsing, sums, counts and the allowance number',()=>{
 const {computeMvote,mvoteParseVotes,mvoteNumber,mvoteCaption,mvoteItemCount,mvoteVoterCount,mvoteAllowanceNumber}=mv;
 assert.deepEqual(['2.50',3.14159,100,0.1+0.2,-0,12,0.00004,1e-7].map(v=>mvoteNumber(Number(v))),['2.5','3.1416','100','0.3','0','12','0','0']);
 assert.equal(mvoteCaption(2,6,4),'2 rounds, 6 items, 4 voters');assert.equal(mvoteCaption(1,1,1),'1 round, 1 item, 1 voter');assert.equal(mvoteCaption(0,0,0),'0 rounds, 0 items, 0 voters');
 assert.equal(mvoteAllowanceNumber('5 votes each'),5);assert.equal(mvoteAllowanceNumber('up to 12 or 3'),12);assert.equal(mvoteAllowanceNumber('2.5 dots'),2);assert.equal(mvoteAllowanceNumber('many'),undefined);assert.equal(mvoteAllowanceNumber(undefined),undefined);
 const p=mvoteParseVotes(' Ana : 4 , Dr. A: B :2.5, X:1e999, Y, :3, Z:abc, W:-1, V:0 ');
 assert.deepEqual(p.votes.map(v=>[v.title,v.value]),[['Ana',4],['Dr. A: B',2.5],['V',0]]);assert.deepEqual(p.bad,['X:1e999','Y',':3','Z:abc','W:-1']);
 const r=computeMvote([{key:'r1',title:'Round 1',members:['a','b','p']},{key:'r2',title:'Runoff',members:['c','q']}],[{key:'a',title:'One'},{key:'b',title:'Two',kind:'item'},{key:'p',title:'Ana',voter:'Ana',votes:'one:2, Two:1.5, Three:1'},{key:'c',title:'one'},{key:'q',title:'Ben',voter:'ben',votes:'ONE:3'}],'Q','2 each');
 assert.deepEqual(r.rounds.map(x=>x.items.map(i=>[i.text,i.total])),[[['One',2],['Two',1.5]],[['one',3]]]);
 assert.deepEqual(r.rounds[0].extras.map(x=>[x.text,x.total]),[['Three',1]]);assert.equal(r.rounds[0].ballots[0].used,4.5);assert.equal(r.allowance,2);
 assert.equal(mvoteItemCount(r),2);assert.equal(mvoteVoterCount(r),2);
 assert.deepEqual(r.issues.map(i=>i.code),['SBN-MVOTE-VOTES','SBN-MVOTE-OVER','SBN-MVOTE-OVER']);
});
