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
const irel=await import(pathToFileURL(resolve(output,'sbn/packages/profiles/src/irel.js')));
const example=readFileSync('website/examples/basics/162-interrelationship.sbnd','utf8');
const source=text=>({entry:'main.sbnd',files:[{id:'main.sbnd',text,revision:'1',encoding:'utf-8',writable:true}]});
const context={checkpoint:async()=>{}};
async function verify(text,level='review'){const r=createRuntime(createCompleteRuntimeOptions());try{return await r.verifier.verifySources(source(text),{scope:{kind:'workarea'},purpose:'design',level});}finally{r.destroy();}}
async function scene(text,id='issues'){
 const runtime=createRuntime(createCompleteRuntimeOptions());
 try{
  await runtime.open(source(text));
  const snapshot=runtime.snapshot(),definition=createCompletePresentationPack().registrations.projections.find(p=>p.id===getProfile('irel.diagram@1').projection);
  const input={snapshot,scope:{kind:'view',target:{file:'main.sbnd',id}},resolvedProperties:{},fontGeneration:'f',styleGeneration:'s'};
  const requests=await definition.measure(input,context);
  return await definition.project(input,{revision:snapshot.revision,versions:snapshot.versions,fingerprint:snapshot.semanticFingerprint,fontGeneration:'f',coverage:snapshot.coverage,measurements:Object.fromEntries(requests.map(r=>[r.id,{width:r.text.length*9}]))},context);
 }finally{runtime.destroy();}
}
const texts=item=>(item.primitives??[]).filter(p=>p.kind==='text').flatMap(p=>p.runs.map(r=>r.text));
const diagnostics=report=>report.diagnostics.filter(d=>d.severity!=='info');
const codes=report=>diagnostics(report).map(d=>d.code);
const issue=(id,title,note)=>`    element ${id} as object : ${title}\n${note?`        with\n            metadata.x_irel.note ${JSON.stringify(note)}\n`:''}`;
const link=(a,b,label)=>`    connect ${a} to ${b} as sysml.trace${label?' : '+label:''}\n`;
const view=(...parts)=>`version sbnd_v1.00\n\nview issues as irel.diagram@1\n    with\n        id "issues"\n${parts.join('')}`;
const names=n=>Array.from({length:n},(_,i)=>String.fromCharCode(65+i));
// n issues A, B, ... each influencing the next one (a ring), so no issue is loose.
const ring=n=>view(...names(n).map(k=>issue(k,'Issue '+k)),...names(n).map((k,i)=>link(k,names(n)[(i+1)%n])));
const find=(items,word)=>items.find(i=>texts(i).includes(word));
const centre=b=>[b.x+b.width/2,b.y+b.height/2];
// The drawn rectangle of a box, from its first primitive (the rounded outline M x+8,y H x+w-8 ... V y+h-8): in the picture's own coordinates.
const rect=i=>{const m=/^M([-\d.]+),([-\d.]+)H([-\d.]+)Q[^V]*V([-\d.]+)/.exec(i.primitives[0].d);return {x:+m[1]-8,y:+m[2],width:+m[3]-+m[1]+16,height:+m[4]-+m[2]+8};};
const isArrow=i=>i.primitives.some(p=>p.kind==='path'&&p.paint.fill==='none'&&/^M[-\d.,]+[LQ]/.test(p.d));

test('the example verifies with no diagnostics at review level and draws its caption',async()=>{
 const report=await verify(example);
 assert.equal(report.outcome,'valid',JSON.stringify(report.diagnostics));
 assert.deepEqual(codes(report),[]);
 const t=(await scene(example)).upsert.flatMap(texts);
 assert.ok(t.includes('6 issues, 8 influences'));
 for(const s of ['out 2','in 1','out 0','in 2','slower work','stress'])assert.ok(t.includes(s),s);
});
test('every issue has an out and an in badge with the number of different influences leaving and arriving',async()=>{
 const text=view(issue('A','Alpha'),issue('B','Beta'),issue('C','Gamma'),issue('D','Delta'),link('A','B'),link('A','C'),link('A','D'),link('B','C'),link('A','B'));
 const items=(await scene(text)).upsert;
 const badges=w=>texts(find(items,w)).filter(s=>/^(out|in) \d+$/.test(s));
 assert.deepEqual(badges('Alpha'),['out 3','in 0']);assert.deepEqual(badges('Beta'),['out 1','in 1']);assert.deepEqual(badges('Gamma'),['out 0','in 2']);assert.deepEqual(badges('Delta'),['out 0','in 1']);
 assert.ok(items.flatMap(texts).includes('4 issues, 4 influences'),'the repeated influence counts once');
});
test('the issues stand on a circle in the order written: the first at the top, the others clockwise',async()=>{
 const items=(await scene(ring(5))).upsert;
 const c=names(5).map(k=>centre(find(items,'Issue '+k).bounds));
 const mid=[c.reduce((s,p)=>s+p[0],0)/5,c.reduce((s,p)=>s+p[1],0)/5];
 const radii=c.map(p=>Math.hypot(p[0]-mid[0],p[1]-mid[1]));
 assert.ok(radii.every(r=>Math.abs(r-radii[0])<1),'all on one circle: '+radii);
 assert.ok(Math.abs(c[0][0]-mid[0])<1&&c[0][1]<mid[1],'the first is at the top');
 assert.ok(c[1][0]>mid[0]&&c[1][1]<c[2][1]&&c[2][0]>mid[0]&&c[3][0]<mid[0]&&c[4][0]<mid[0],'clockwise: right side top to bottom, then left side bottom to top');
});
test('the radius rule and the centres follow the shared formulas',()=>{
 const {irelRadius,irelCentre}=irel;
 assert.equal(irelRadius(1,168,64),0);assert.equal(irelRadius(2,168,64),Math.max(120,Math.ceil((Math.hypot(168,64)+40)/2)));
 assert.equal(irelRadius(12,168,64),Math.ceil((Math.hypot(168,64)+40)/(2*Math.sin(Math.PI/12))));
 assert.deepEqual(irelCentre(0,4,100,200,200),{x:200,y:100});assert.deepEqual(irelCentre(1,4,100,200,200),{x:300,y:200});assert.deepEqual(irelCentre(2,4,100,200,200),{x:200,y:300});assert.deepEqual(irelCentre(3,4,100,200,200),{x:100,y:200});
 assert.equal(irel.irelCaption(1,1),'1 issue, 1 influence');assert.equal(irel.irelCaption(5,7),'5 issues, 7 influences');
});
test('two issues give the smallest case; twelve is the largest allowed with no warning',async()=>{
 const two=view(issue('A','First'),issue('B','Second'),link('A','B'));
 const r=await verify(two);assert.equal(r.outcome,'valid');assert.deepEqual(codes(r),[]);
 assert.ok((await scene(two)).upsert.flatMap(texts).includes('2 issues, 1 influence'));
 const twelve=await verify(ring(12));assert.equal(twelve.outcome,'valid');assert.deepEqual(codes(twelve),[]);
});
test('two opposite influences are two separate arcs; a single influence is a straight line',async()=>{
 const text=view(issue('A','Alpha'),issue('B','Beta'),issue('C','Gamma'),link('A','B','one way'),link('B','A','back'),link('A','C'));
 const items=(await scene(text)).upsert;
 const paths=i=>i.primitives.filter(p=>p.kind==='path'&&p.paint.fill==='none').map(p=>p.d);
 const arcs=items.filter(i=>paths(i).some(d=>d.includes('Q'))),straight=items.filter(i=>paths(i).some(d=>/^M[^QL]*L[^QL]*$/.test(d)));
 assert.equal(arcs.length,2);assert.equal(straight.length,1);
 const mids=arcs.map(a=>texts(a)[0]);assert.deepEqual(mids.sort(),['back','one way']);
});
test('an influence has its arrowhead at the influenced end (a filled triangle at the edge of the second box)',async()=>{
 const items=(await scene(view(issue('A','Alpha'),issue('B','Beta'),link('A','B')))).upsert;
 const a=rect(find(items,'Alpha')),b=rect(find(items,'Beta'));
 const arrow=items.find(isArrow);assert.ok(arrow,'an arrow item');
 const tri=arrow.primitives.find(p=>p.d.endsWith('Z')&&p.paint.fill!=='none'),tip=tri.d.slice(1).split('L')[0].split(',').map(Number);
 assert.ok(Math.abs(tip[0]-(b.x+b.width/2))<1&&Math.abs(tip[1]-b.y)<1,'the tip is on the top edge of the lower box: '+JSON.stringify([tip,b]));
 assert.ok(b.y>a.y);
});
test('a label is drawn on its influence; an influence with no label has no text',async()=>{
 const items=(await scene(view(issue('A','Alpha'),issue('B','Beta'),issue('C','Gamma'),link('A','B','slows down'),link('B','C')))).upsert;
 assert.ok(items.some(i=>texts(i).includes('slows down')));
 const arrows=items.filter(isArrow);
 assert.equal(arrows.length,2);assert.equal(arrows.filter(i=>texts(i).length===0).length,1);
});
test('a self influence is the error SBN-IREL-SELF and is neither drawn nor counted',async()=>{
 const text=view(issue('A','Alpha'),issue('B','Beta'),link('A','B'),link('A','A'));
 const r=await verify(text,'semantic');assert.equal(r.outcome,'invalid');assert.deepEqual(codes(r),['SBN-IREL-SELF']);
 const t=(await scene(text)).upsert.flatMap(texts);assert.ok(t.includes('2 issues, 1 influence')&&t.includes('out 1'));assert.ok(!t.includes('out 2'));
});
test('the same influence written twice is the warning SBN-IREL-DUPLICATE; the opposite direction is not a duplicate',async()=>{
 const r=await verify(view(issue('A','Alpha'),issue('B','Beta'),link('A','B'),link('A','B')));
 assert.equal(r.outcome,'valid');assert.deepEqual(codes(r),['SBN-IREL-DUPLICATE']);assert.equal(diagnostics(r)[0].severity,'warning');
 assert.deepEqual(codes(await verify(view(issue('A','Alpha'),issue('B','Beta'),link('A','B'),link('B','A')))),[]);
});
test('an issue with no influence is the warning SBN-IREL-ORPHAN; a lone issue is only SBN-IREL-SMALL',async()=>{
 const r=await verify(view(issue('A','Alpha'),issue('B','Beta'),issue('C','Loose'),link('A','B')));
 assert.equal(r.outcome,'valid');assert.deepEqual(codes(r),['SBN-IREL-ORPHAN']);assert.equal(diagnostics(r)[0].severity,'warning');
 const one=await verify(view(issue('A','Alone')));assert.equal(one.outcome,'valid');assert.deepEqual(codes(one),['SBN-IREL-SMALL']);
 assert.ok((await scene(view(issue('A','Alone')))).upsert.flatMap(texts).includes('1 issue, 0 influences'));
});
test('more than twelve issues is the warning SBN-IREL-LARGE and still draws',async()=>{
 const r=await verify(ring(13));assert.equal(r.outcome,'valid');assert.deepEqual(codes(r),['SBN-IREL-LARGE']);
 assert.ok((await scene(ring(13))).upsert.flatMap(texts).includes('13 issues, 13 influences'));
});
test('long titles wrap inside a box of fixed width and the box grows',async()=>{
 const items=(await scene(view(issue('A','Customers wait far too long for a reply to a simple question','A note that is also quite long and has to wrap too'),issue('B','Short'),link('A','B')))).upsert;
 const long=items.find(i=>texts(i).some(s=>/^Customers/.test(s))).bounds,short=find(items,'Short').bounds;
 assert.equal(long.width,168);assert.equal(short.width,168);assert.ok(long.height>short.height);
});
test('nothing is ranked, coloured or marked as a cause, and no text or message says so',async()=>{
 const text=view(issue('A','Alpha'),issue('B','Beta'),issue('C','Gamma'),issue('D','Delta'),link('A','B'),link('A','C'),link('A','D'),link('A','B'),link('C','C'));
 const items=(await scene(text)).upsert;
 const boxes=items.filter(i=>texts(i).some(s=>/^(Alpha|Beta|Gamma|Delta)$/.test(s))).map(i=>JSON.stringify(i.primitives.filter(p=>p.kind!=='text')));
 assert.equal(new Set(boxes.map(b=>b.replace(/"[xy]":[-0-9.]+|"[dw]":"[^"]*"|[Mm][^"]*/g,''))).size,1,'every box is drawn alike');
 const messages=irel.computeIrel([{key:'a',title:'A'},{key:'b',title:'B'},{key:'c',title:'C'}],[{from:'a',to:'b'},{from:'a',to:'b'},{from:'a',to:'a'}]).issues.map(i=>i.message).join(' ')+items.flatMap(texts).join(' ');
 assert.ok(!(/root cause|driver|outcome|effect|rank/i.test(messages)),messages);
});
test('the calculation: repeated and self influences, unknown issues and the checks',()=>{
 const {computeIrel}=irel;
 const r=computeIrel([{key:'a',title:'A',note:' hi '},{key:'b',title:'B'},{key:'c',title:'C'}],[{from:'a',to:'b',label:' x '},{from:'b',to:'a'},{from:'a',to:'b'},{from:'a',to:'a'},{from:'a',to:'zz'}]);
 assert.deepEqual(r.nodes.map(n=>[n.out,n.in]),[[1,1],[1,1],[0,0]]);assert.equal(r.nodes[0].note,'hi');
 assert.deepEqual(r.links.map(l=>[l.from,l.to,l.label,l.opposite]),[['a','b','x',true],['b','a','',true]]);
 assert.deepEqual(r.issues.map(i=>i.code).sort(),['SBN-IREL-DUPLICATE','SBN-IREL-ORPHAN','SBN-IREL-SELF']);
 assert.deepEqual(computeIrel([],[]).issues.map(i=>i.code),['SBN-IREL-SMALL']);
});
