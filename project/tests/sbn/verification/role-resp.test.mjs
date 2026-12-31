import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const output=process.env.SBN_BUILD_ROOT??resolve('.work/builds/sbn');
const load=name=>import(pathToFileURL(resolve(output,`sbn/packages/${name}/src/index.js`)));
const {createRuntime,createCompleteRuntimeOptions}=await load('runtime');
const q=await import(pathToFileURL(resolve(output,'sbn/packages/profiles/src/role-resp.js')));
const example=readFileSync('website/examples/basics/217-role-resp.sbnd','utf8');
const source=text=>({entry:'main.sbnd',files:[{id:'main.sbnd',text,revision:'1',encoding:'utf-8',writable:true}]});
async function verify(text,level='review'){const r=createRuntime(createCompleteRuntimeOptions());try{return await r.verifier.verifySources(source(text),{scope:{kind:'workarea'},purpose:'design',level});}finally{r.destroy();}}
const codes=r=>r.diagnostics.filter(d=>d.severity!=='info').map(d=>d.code);
const sev=(r,c)=>r.diagnostics.find(d=>d.code===c)?.severity;
const val=v=>typeof v==='string'?JSON.stringify(v):v;
const meta=(x,pad)=>Object.entries(x).filter(([,v])=>v!==undefined).map(([k,v])=>`${' '.repeat(pad)}metadata.x_role.${k} ${val(v)}`).join('\n');
const role=(id,title,x={})=>`    element ${id} as container${title?' : '+title:''}\n        with\n${meta({kind:'role',...x},12)}\n`;
const resp=(id,title,x={},pad=4)=>`${' '.repeat(pad)}element ${id} as object${title?' : '+title:''}\n${' '.repeat(pad+4)}with\n${meta({kind:'responsibility',...x},pad+8)}\n`;
const link=(from,to,x={})=>`    connect ${from} to ${to} as assoc\n        with\n${meta({kind:'assign',...x},12)}\n`;
const view=(...parts)=>`version sbnd_v1.00\n\nview V as role.resp@1\n    with\n        id "v"\n${parts.join('')}`;
const ok=role('R1','Lead')+resp('P1','First')+link('R1','P1',{raci:'R'})+link('R1','P1',{raci:'A'});
const run=(...parts)=>verify(view(...parts),'review'),draft=(...parts)=>verify(view(...parts),'semantic');
const mk=(key,title,x={},members=[])=>({key,title,members,...x});
const L=(key,from,to,raci,x={})=>({key,from,to,raci,...x});
// The worked record of the chapter and of the conformance case role-worked.
function worked(){
 return q.computeRoleResp([mk('r1','Baker',{purpose:'Makes the bread'}),mk('r2','Shop lead',{purpose:'Runs the counter'}),mk('r3','Driver')],
  [mk('p1','Bake the morning batch',{decision:'decides'}),mk('p2','Order flour'),mk('p3','Deliver orders',{decision:'informed'}),mk('p4','Sign off new recipes')],
  [L('a','r1','p1','R'),L('b','r2','p1','A'),L('c','r2','p2','R'),L('d','r2','p2','A'),L('e','r1','p2','C'),L('f','r3','p3','R'),L('g','r2','p3','A'),L('h','r1','p3','I'),L('i','r1','p4','A'),L('j','r2','p4','A')]);
}
test('the example verifies with no diagnostic',async()=>{const r=await verify(example);assert.equal(r.outcome,'valid',JSON.stringify(r.diagnostics));assert.deepEqual(codes(r),[]);});
test('the worked record: letters of each cell, plain checks and counts',()=>{
 const r=worked();
 assert.equal(q.roleCaption(r.roleCount,r.responsibilityCount,r.assignmentCount),'3 roles, 4 responsibilities, 10 assignments');
 assert.deepEqual(r.rows.map(x=>[x.title,x.decision,...x.cells,x.checks]),[['Bake the morning batch','decides','R','A','',''],['Order flour','','C','R A','',''],['Deliver orders','informed','I','A','R',''],['Sign off new recipes','','A','A','','2 A, no R']]);
 assert.deepEqual(r.counts.map(c=>[c.title,...c.counts,c.held]),[['Baker',1,1,1,1,4],['Shop lead',1,4,0,0,4],['Driver',1,0,0,0,1]]);
 assert.deepEqual(r.issues.map(i=>[i.code,i.message]),[['SBN-ROLE-RACI','Sign off new recipes: 2 A'],['SBN-ROLE-RACI','Sign off new recipes: no R']]);
});
test('the three checks are written exactly as no A, n A and no R',()=>{
 assert.deepEqual([[0,0],[1,0],[1,1],[2,1],[3,2],[0,3]].map(([a,r])=>q.roleChecks(a,r)),[['no A','no R'],['no R'],[],['2 A'],['3 A'],['no A']]);
});
test('a missing value is a warning while drafting and an error in a review; a wrong value is an error in both',async()=>{
 const cases=[
  ['SBN-ROLE-ROLE',role('R1',undefined)+resp('P1','First')+link('R1','P1',{raci:'R'})],
  ['SBN-ROLE-RESPONSIBILITY',role('R1','Lead')+resp('P1',undefined)+link('R1','P1',{raci:'R'})],
  ['SBN-ROLE-LINK',role('R1','Lead')+resp('P1','First')+link('R1','P1',{raci:undefined})],
 ];
 for(const [code,...parts] of cases){const d=await draft(...parts),r=await run(...parts);assert.ok(codes(d).includes(code),code+' '+JSON.stringify(d.diagnostics));assert.equal(sev(d,code),'warning',code+' while drafting');assert.equal(sev(r,code),'error',code+' in a review');}
});
test('each wrong value is an error and each other rule gives its code and severity',async()=>{
 assert.deepEqual(codes(await run(ok)),[]);
 const cases=[
  ['SBN-ROLE-KIND','error',role('R1','Lead',{kind:'team'})+resp('P1','First')+link('R1','P1',{raci:'R'})+link('R1','P1',{raci:'A'})],
  ['SBN-ROLE-KIND','error',role('R1','Lead')+resp('P1','First',{kind:'task'})+link('R1','P1',{raci:'R'})],
  ['SBN-ROLE-KIND','error',ok+role('R2','Deputy')+link('R2','P1',{raci:'C',kind:'reports-to'})],
  ['SBN-ROLE-DECISION','error',role('R1','Lead')+resp('P1','First',{decision:'vetoes'})+link('R1','P1',{raci:'R'})+link('R1','P1',{raci:'A'})],
  ['SBN-ROLE-LINK','error',ok+role('R2','Deputy')+link('R2','P1',{raci:'S'})],
  ['SBN-ROLE-LINK','error',ok+role('R2','Deputy')+link('R2','P1',{raci:'RA'})],
  ['SBN-ROLE-DUPLICATE','warning',ok+role('R2','lead')+link('R2','P1',{raci:'C'})],
  ['SBN-ROLE-DUPLICATE','warning',ok+resp('P2','first')+link('R1','P2',{raci:'R'})+link('R1','P2',{raci:'A'})],
  ['SBN-ROLE-DUPLICATE','warning',ok+link('R1','P1',{raci:'R'})],
  ['SBN-ROLE-RACI','warning',role('R1','Lead')+resp('P1','First')+link('R1','P1',{raci:'R'})],
  ['SBN-ROLE-RACI','warning',role('R1','Lead')+role('R2','Deputy')+resp('P1','First')+link('R1','P1',{raci:'A'})+link('R2','P1',{raci:'A'})],
  ['SBN-ROLE-EMPTY','warning',ok+role('R2','Deputy')],
 ];
 for(const [code,severity,...parts] of cases){const r=await run(...parts),d=await draft(...parts);assert.ok(codes(r).includes(code),code+' '+JSON.stringify(r.diagnostics)+parts.join('').slice(-200));assert.equal(sev(r,code),severity,code);assert.equal(sev(d,code),severity,code+' while drafting');}
 const none=await verify(view(''),'review');assert.ok(codes(none).includes('SBN-ROLE-EMPTY'));
});
test('a responsibility inside a role, a role inside a role and an element inside a responsibility are reported',async()=>{
 // The nesting of the text form is not part of this profile (nothing is written inside a role), so the lists of members stand in a text with the elements on their own.
 const one=(id,as,x,members)=>`element "${id}" as "${as}"\n    with\n        id "${id}"\n        title "${id}"\n        metadata\n            x_role\n                kind "${x}"\n${members?`        members\n${members.map(m=>`            item\n                id "${m}"\n`).join('')}`:''}\n`;
 const text=(...parts)=>`version sbnd_v1.00\n\n${parts.join('')}view "v" as "role.resp@1"\n    with\n        id "v"\n        title "t"\n        selection\n            include\n${parts.map(x=>`                item\n                    id "${/^element "([^"]+)"/.exec(x)[1]}"\n`).join('')}`;
 const found=async(...parts)=>codes(await verify(text(...parts),'review')).filter(c=>c==='SBN-ROLE-OUTSIDE').length;
 assert.equal(await found(one('r1','container','role',['p1']),one('p1','object','responsibility')),1);
 assert.equal(await found(one('r1','container','role',['r2']),one('r2','container','role')),1);
 assert.equal(await found(one('r1','container','role'),one('p1','object','responsibility',['p2']),one('p2','object','responsibility')),1);
 const r=q.computeRoleResp([mk('r','Lead',{},['p'])],[mk('p','First',{},[]),mk('q','Second')],[L('a','r','p','R')]);
 assert.deepEqual(r.issues.filter(i=>i.code==='SBN-ROLE-OUTSIDE').map(i=>[i.key,i.error]),[['p',true]]);assert.equal(r.responsibilityCount,2);
});
test('the limits: twelve roles and forty responsibilities are drawn, the rest is listed and is an error',()=>{
 const roles=Array.from({length:13},(_,i)=>mk('r'+i,'Role '+(i+1))),resps=Array.from({length:41},(_,i)=>mk('p'+i,'Task '+(i+1)));
 const r=q.computeRoleResp(roles,resps,[L('a','r12','p0','R'),L('b','r0','p40','R')]);
 assert.equal(r.roleCount,12);assert.equal(r.responsibilityCount,40);assert.equal(r.issues.filter(i=>i.code==='SBN-ROLE-LIMIT').length,2);
 assert.equal(r.notDrawn.length,4);assert.equal(r.assignmentCount,0);
});
test('more than twelve roles or forty responsibilities is an error, in a draft and in a review',async()=>{
 const roles=Array.from({length:13},(_,i)=>role('R'+i,'Role '+(i+1))).join(''),resps=Array.from({length:41},(_,i)=>resp('P'+i,'Task '+(i+1))).join('');
 for(const parts of [[roles+resp('P1','First')],[role('R1','Lead')+resps]]){const d=await draft(...parts),r=await run(...parts);assert.equal(sev(d,'SBN-ROLE-LIMIT'),'error','in a draft');assert.equal(sev(r,'SBN-ROLE-LIMIT'),'error','in a review');}
});
test('each assignment keeps its own letter: nothing is merged, scored or judged',async()=>{
 const r=q.computeRoleResp([mk('r','Lead')],[mk('p','First')],[L('a','r','p','R',{note:'One'}),L('b','r','p','A',{note:'Two'}),L('c','r','p','r')]);
 assert.equal(r.assignmentCount,2);assert.deepEqual(r.rows[0].cells,['R A']);assert.deepEqual(r.notes,['Lead, First (R): One','Lead, First (A): Two']);
 assert.ok(!q.computeRoleResp.toString().match(/competen|score|rank|rating|perform/i));
 const x=await run(role('R1','Lead')+resp('P1','First',{decision:'informed',process:'Weekly review',asset:'Ledger'})+link('R1','P1',{raci:'R'})+link('R1','P1',{raci:'A'}));assert.deepEqual(codes(x),[]);
});
