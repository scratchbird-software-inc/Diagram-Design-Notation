import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const output=process.env.SBN_BUILD_ROOT??resolve('.work/builds/sbn');
const load=name=>import(pathToFileURL(resolve(output,`sbn/packages/${name}/src/index.js`)));
const {createRuntime,createCompleteRuntimeOptions}=await load('runtime');
const q=await import(pathToFileURL(resolve(output,'sbn/packages/profiles/src/orgchange.js')));
const example=readFileSync('website/examples/basics/219-org-change.sbnd','utf8');
const source=text=>({entry:'main.sbnd',files:[{id:'main.sbnd',text,revision:'1',encoding:'utf-8',writable:true}]});
async function verify(text,level='review'){const r=createRuntime(createCompleteRuntimeOptions());try{return await r.verifier.verifySources(source(text),{scope:{kind:'workarea'},purpose:'design',level});}finally{r.destroy();}}
const codes=r=>r.diagnostics.filter(d=>d.severity!=='info').map(d=>d.code);
const sev=(r,c)=>r.diagnostics.find(d=>d.code===c)?.severity;
const val=v=>typeof v==='string'?JSON.stringify(v):v;
const meta=(x,pad)=>Object.entries(x).filter(([,v])=>v!==undefined).map(([k,v])=>`${' '.repeat(pad)}metadata.x_orgchange.${k} ${val(v)}`).join('\n');
const el=(id,title,x)=>`    element ${id} as object${title?' : '+title:''}\n        with\n${meta(x,12)}\n`;
const link=(from,to,x={kind:'addresses'})=>`    connect ${from} to ${to} as assoc\n        with\n${meta(x,12)}\n`;
const group=(id,title,x={})=>el(id,title,{kind:'group',...x}),impact=(id,title,g,x={})=>el(id,title,{kind:'impact',group:g,...x}),concern=(id,title,by,x={})=>el(id,title,{kind:'concern',raised_by:by,...x});
const inter=(id,title,owner,due,status,x={})=>el(id,title,{kind:'intervention',owner,due,status,...x}),out=(id,title,measure,unit,before,after,x={})=>el(id,title,{kind:'outcome',measure,unit,before,after,...x});
const view=(...parts)=>`version sbnd_v1.00\n\nview V as org.change@1\n    with\n        id "v"\n        title "A change"\n${parts.join('')}`;
const ok=group('G1','Agents')+impact('I1','New screen','Agents')+concern('C1','Old tickets?','Agents')+inter('V1','Move tickets','Mira','May','done')+out('O1','Wait','Minutes','minutes',6,5)+link('V1','C1');
const run=(...parts)=>verify(view(...parts),'review'),draft=(...parts)=>verify(view(...parts),'semantic');
// The input of the module for the worked example (the same data as the conformance case orgchange-worked and the chapter).
const nodes=[
 ['G1','Support agents','group',{}],['G2','Team leads','group',{}],
 ['I1','New ticket screen','impact',{group:'Support agents'}],['I2','One shared inbox','impact',{group:'Support agents'}],['I3','New Monday report','impact',{group:'Team leads'}],
 ['C1','Old tickets searchable?','concern',{raisedBy:'Support agents'}],['C2','No time to train','concern',{raisedBy:'Team leads'}],['C3','Slower answers at first','concern',{raisedBy:'Customers'}],['C4','Refunds may get lost','concern',{raisedBy:'Billing team'}],
 ['V1','Move old tickets','intervention',{owner:'Mira',due:'2026-02-14',status:'done'}],['V2','Training sessions','intervention',{owner:'Jonas',due:'2026-03-01',status:'in-progress'}],['V3','Temporary agents','intervention',{owner:'Priya',due:'after the launch',status:'dropped'}],['V4','Keep the refund address','intervention',{owner:'Priya',due:'end of March',status:'planned'}],
 ['O1','Answered within an hour','outcome',{measure:'Percent of tickets, first week',unit:'percent',before:71,after:78}],['O2','Wait on the phone','outcome',{measure:'Minutes, phone system',unit:'minutes',before:6.5,after:5.25}]];
const L=[['l1','V1','C1'],['l2','V2','C2'],['l3','V2','C3'],['l4','V3','C2']];
function worked(extra={},links=L,title='Move'){
 return q.computeOrgChange(nodes.map(([key,t,kind,x])=>({key,title:t,kind,...x,...(extra[key]??{}),members:[]})),links.map(([key,from,to])=>({key,from,to,kind:'addresses',...(extra[key]??{})})),title);
}
test('the example verifies with no diagnostic',async()=>{const r=await verify(example);assert.equal(r.outcome,'valid',JSON.stringify(r.diagnostics));assert.deepEqual(codes(r),[]);});
test('the worked example: counts, impacts, links, differences and the concerns with no intervention, with an independent count',()=>{
 const r=worked();
 // The independent count: loops over the authored data, not the module.
 const st=['planned','in-progress','done','dropped'],ints=nodes.filter(n=>n[2]==='intervention');
 assert.deepEqual([...r.counts],st.map(w=>ints.filter(n=>n[3].status===w).length));assert.deepEqual([...r.counts],[1,1,1,1]);assert.equal(r.total,4);
 assert.equal(r.impacts,3);assert.deepEqual(r.groups.map(g=>g.impacts.length),[2,1]);
 assert.deepEqual(r.concerns.map(c=>c.interventions.length),[1,2,1,0]);assert.deepEqual(r.interventions.map(v=>v.addresses),[1,2,1,0]);
 assert.deepEqual(r.concerns[1].interventions,[1,2],'in the order the links are written');
 assert.deepEqual(r.unaddressed,[3]);assert.equal(r.concerns[3].title,'Refunds may get lost');
 assert.deepEqual(r.outcomes.map(o=>o.diff),['+7','-1.25']);assert.deepEqual(r.outcomes.map(o=>[o.before,o.after]),[['71','78'],['6.5','5.25']]);
 assert.equal(q.orgChangeCaption(r.groups.length,r.impacts,r.concerns.length,r.interventions.length,r.outcomes.length),'2 groups, 3 impacts, 4 concerns, 4 interventions, 2 outcomes');
 assert.deepEqual(r.issues,[]);assert.equal(r.change,'Move');
});
test('differences: the sign, the rounding, negative numbers, zero and what is not a number',()=>{
 const d=(b,a)=>q.orgChangeDifference(b,a);
 assert.equal(d(71,78),'+7');assert.equal(d(6.5,5.25),'-1.25');assert.equal(d(92,92),'0');assert.equal(d(.1,.3),'+0.2','0.3 - 0.1 is 0.19999999999999998 in doubles');assert.equal(d(-5,-2),'+3');assert.equal(d(0,-0.004),'0','rounds to zero, never -0');assert.equal(d(1.005,1),'0','-0.005 rounds up to 0');
 assert.equal(d(1234567.891,2234567.5),'+999999.61');
 assert.equal(q.orgChangeReadNumber('-4.5'),-4.5);for(const bad of ['1,5','many','1e3','.5','5.','+5','--1',' ','0x10'])assert.equal(q.orgChangeReadNumber(bad),undefined,bad);
 const r=worked({O1:{before:'many'},O2:{after:undefined}});assert.deepEqual(r.outcomes.map(o=>o.diff),['','']);assert.deepEqual(r.outcomes.map(o=>[o.beforeRead,o.afterRead]),[[false,true],[true,false]]);
 assert.ok(r.issues.some(i=>i.error&&/before is not a number: many/.test(i.message)));assert.ok(r.issues.some(i=>i.incomplete&&/needs after/.test(i.message)));
});
test('an intervention with no readable status is drawn and not counted; links count once for each pair',()=>{
 const r=worked({V1:{status:'blocked'},V2:{status:undefined}});assert.deepEqual([...r.counts],[1,0,0,1]);assert.equal(r.interventions.length,4);assert.equal(r.total,2);
 assert.ok(r.notDrawn.some(l=>/Not counted \(status not read: blocked\)/.test(l)));assert.ok(r.notDrawn.some(l=>/Not counted \(status not written\)/.test(l)));
 assert.ok(r.issues.some(i=>i.error&&/unknown status word: blocked/.test(i.message)));assert.ok(r.issues.some(i=>i.incomplete&&/needs a status/.test(i.message)));
 const t=worked({},[...L,['l5','V1','C1']]);assert.equal(t.links.length,4);assert.ok(t.issues.some(i=>i.error&&/Two links go from the intervention Move old tickets to the concern Old tickets searchable/.test(i.message)));assert.ok(t.notDrawn.some(l=>/Link not drawn: Move old tickets to Old tickets searchable/.test(l)));
 const u=worked({},[['l1','C1','V1'],['l2','V1','G1'],['l3','V1','C1']]);assert.deepEqual(u.links.map(x=>[x.intervention,x.concern]),[[0,0]]);assert.equal(u.issues.filter(i=>i.code==='SBN-ORGCHANGE-LINK'&&i.error).length,2);
 const k=worked({l1:{kind:'causes'}});assert.equal(k.links.length,3);assert.ok(k.issues.some(i=>i.error&&/must be addresses, not causes/.test(i.message)));
 const dropped=worked({},[['l4','V3','C2']]);assert.deepEqual(dropped.unaddressed,[0,2,3],'a dropped intervention still counts as linked');
});
test('the groups: a title that no other has, and an impact that names a group',()=>{
 const r=worked({G2:{title:' support  AGENTS'}});assert.deepEqual(r.groups.map(g=>g.title),['Support agents']);assert.ok(r.issues.some(i=>!i.error&&!i.incomplete&&/Two groups have the same title/.test(i.message)));assert.ok(r.notDrawn.some(l=>/Group left out \(same title as another\)/.test(l)));
 assert.equal(r.groups[0].impacts.length,2,'the impact of the left-out group names a group that is not there now');assert.ok(r.issues.some(i=>i.error&&/is not a group: Team leads/.test(i.message)));
 const s=worked({I1:{group:'SUPPORT   agents'}});assert.equal(s.groups[0].impacts.length,2,'matched ignoring capital letters and extra spaces');
 const t=worked({I1:{group:undefined},I2:{title:''}});assert.equal(t.impacts,1);assert.deepEqual(t.issues.filter(i=>i.incomplete).map(i=>i.code),['SBN-ORGCHANGE-IMPACT','SBN-ORGCHANGE-IMPACT']);
});
test('a missing value is a warning while drafting and an error in a review; a wrong value is an error in both',async()=>{
 const cases=[
  ['SBN-ORGCHANGE-KIND',ok+el('X1','Unfinished',{note:'no kind'})],
  ['SBN-ORGCHANGE-IMPACT',ok+impact('I9','Orphan',undefined)],
  ['SBN-ORGCHANGE-CONCERN',ok+concern('C9','Who said this?',undefined)],
  ['SBN-ORGCHANGE-INTERVENTION',ok+inter('V9','No owner',undefined,'May','planned')],
  ['SBN-ORGCHANGE-INTERVENTION',ok+inter('V9','No due','Mira',undefined,'planned')],
  ['SBN-ORGCHANGE-INTERVENTION',ok+inter('V9','No status','Mira','May',undefined)],
  ['SBN-ORGCHANGE-OUTCOME',ok+out('O9','No measure',undefined,'minutes',1,2)],
  ['SBN-ORGCHANGE-OUTCOME',ok+out('O9','No unit','Count',undefined,1,2)],
  ['SBN-ORGCHANGE-OUTCOME',ok+out('O9','No before','Count','tickets',undefined,2)],
  ['SBN-ORGCHANGE-OUTCOME',ok+out('O9','No after','Count','tickets',1,undefined)],
 ];
 for(const [code,...parts] of cases){const d=await draft(...parts),r=await run(...parts);assert.ok(codes(d).includes(code),code+' '+JSON.stringify(d.diagnostics));assert.equal(sev(d,code),'warning',code+' while drafting');assert.equal(sev(r,code),'error',code+' in a review');}
 const d=await verify(`version sbnd_v1.00\n\nview V as org.change@1\n    with\n        id "v"\n${ok}`,'semantic'),r=await verify(`version sbnd_v1.00\n\nview V as org.change@1\n    with\n        id "v"\n${ok}`,'review');
 assert.equal(sev(d,'SBN-ORGCHANGE-CHANGE'),'warning');assert.equal(sev(r,'SBN-ORGCHANGE-CHANGE'),'error');
});
test('each wrong value is an error and each other rule gives its code and severity',async()=>{
 assert.deepEqual(codes(await run(ok)),[]);
 const cases=[
  ['SBN-ORGCHANGE-KIND','error',ok+el('X1','Odd',{kind:'risk'})],
  ['SBN-ORGCHANGE-KIND','warning',ok+concern('C9','Extra field','Agents',{owner:'Mira'})],
  ['SBN-ORGCHANGE-GROUP','warning',ok+group('G9','agents')],
  ['SBN-ORGCHANGE-IMPACT','error',ok+impact('I9','Orphan','Finance')],
  ['SBN-ORGCHANGE-INTERVENTION','error',ok+inter('V9','Odd status','Mira','May','blocked')],
  ['SBN-ORGCHANGE-INTERVENTION','error',ok+inter('V9','Odd status','Mira','May','Planned')],
  ['SBN-ORGCHANGE-OUTCOME','error',ok+out('O9','Words','Count','tickets','many',2)],
  ['SBN-ORGCHANGE-OUTCOME','error',ok+out('O9','Comma','Count','tickets',1,'1,5')],
  ['SBN-ORGCHANGE-LINK','error',ok+link('C1','V1')],
  ['SBN-ORGCHANGE-LINK','error',ok+link('V1','C1')],
  ['SBN-ORGCHANGE-LINK','error',ok+link('V1','G1')],
  ['SBN-ORGCHANGE-LINK','error',ok+inter('V9','Another','Mira','May','planned')+link('V9','C1',{kind:'causes'})],
  ['SBN-ORGCHANGE-EMPTY','warning',''],
 ];
 for(const [code,severity,...parts] of cases){const r=await run(...parts),d=await draft(...parts);assert.ok(codes(r).includes(code),code+' '+JSON.stringify(r.diagnostics)+parts.join('').slice(-200));assert.equal(sev(r,code),severity,code);assert.equal(sev(d,code),severity,code+' while drafting');}
});
test('an element inside an element, and a group with no title (a model built another way) are reported',()=>{
 const r=q.computeOrgChange([{key:'a',title:'A',kind:'group',members:['b']},{key:'b',title:'B',kind:'group',members:[]}],[],'x');
 assert.deepEqual(r.issues.filter(i=>i.code==='SBN-ORGCHANGE-OUTSIDE').map(i=>[i.key,i.error]),[['b',true]]);
 const s=q.computeOrgChange([{key:'a',title:'',kind:'group',note:'No name yet',members:[]}],[],'x');
 assert.equal(s.groups.length,0);assert.deepEqual(s.issues.filter(i=>i.code==='SBN-ORGCHANGE-GROUP').map(i=>[!!i.error,!!i.incomplete]),[[false,true]]);assert.ok(s.notDrawn.some(l=>/A group with no title: No name yet/.test(l)));
});
test('there is no diagnostic about how good, full, late or successful a change is, and nothing is scored',async()=>{
 const odd=group('G1','Agents')+concern('C1','Nobody acts on this','Agents')+inter('V1','Late one','Mira','1999-01-01','dropped')+out('O1','Worse','Count','tickets',100,1)+out('O2','Better','Count','tickets',1,100);
 assert.deepEqual(codes(await run(odd)),[]);
 assert.ok(!q.computeOrgChange.toString().match(/success|score|rank|overdue|late\b|recommend|forecast|readiness|risk/i));
 assert.ok(!example.includes('success'));
});
