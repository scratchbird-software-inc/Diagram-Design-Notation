import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const output=process.env.DDN_BUILD_ROOT??resolve('.work/builds/ddn');
const load=name=>import(pathToFileURL(resolve(output,`ddn/packages/${name}/src/index.js`)));
const {createRuntime,createCompleteRuntimeOptions}=await load('runtime');
const {createCompletePresentationPack}=await load('presentation');
const {getProfile}=await load('profiles');
const dod=await import(pathToFileURL(resolve(output,'ddn/packages/profiles/src/dod.js')));
const example=readFileSync('website/examples/basics/168-dod.ddn','utf8');
const source=text=>({entry:'main.ddn',files:[{id:'main.ddn',text,revision:'1',encoding:'utf-8',writable:true}]});
const context={checkpoint:async()=>{}};
async function verify(text,level='review'){const r=createRuntime(createCompleteRuntimeOptions());try{return await r.verifier.verifySources(source(text),{scope:{kind:'workarea'},purpose:'design',level});}finally{r.destroy();}}
async function scene(text,id='dod'){
 const runtime=createRuntime(createCompleteRuntimeOptions());
 try{
  await runtime.open(source(text));
  const snapshot=runtime.snapshot(),definition=createCompletePresentationPack().registrations.projections.find(p=>p.id===getProfile('dod.sheet@1').projection);
  const input={snapshot,scope:{kind:'view',target:{file:'main.ddn',id}},resolvedProperties:{},fontGeneration:'f',styleGeneration:'s'};
  const requests=await definition.measure(input,context);
  return await definition.project(input,{revision:snapshot.revision,versions:snapshot.versions,fingerprint:snapshot.semanticFingerprint,fontGeneration:'f',coverage:snapshot.coverage,measurements:Object.fromEntries(requests.map(r=>[r.id,{width:r.text.length*9}]))},context);
 }finally{runtime.destroy();}
}
const texts=item=>(item.primitives??[]).filter(p=>p.kind==='text').flatMap(p=>p.runs.map(r=>r.text));
const diagnostics=report=>report.diagnostics.filter(d=>d.severity!=='info');
const codes=report=>diagnostics(report).map(d=>d.code);
const severity=(report,code)=>diagnostics(report).find(d=>d.code===code)?.severity;
const item=(id,title,x={})=>`    element ${id} as object : ${title}\n${Object.keys(x).length?`        with\n${Object.entries(x).map(([k,v])=>`            metadata.x_dod.${k} ${/^[a-z0-9]+$/.test(String(v))?v:JSON.stringify(String(v))}\n`).join('')}`:''}`;
const link=(a,b)=>`    connect ${a} to ${b} as assoc\n`;
const view=(options,...parts)=>`version ddn-next-1\n\nview dod as dod.sheet@1\n    with\n        id "dod"\n${options===null?'':`        projection\n            options\n${Object.entries(options).map(([k,v])=>`                ${k} ${JSON.stringify(v)}\n`).join('')}`}${parts.join('')}`;
const OPT={version:'3.2',increment:'Release 12'};
const find=(items,word)=>items.find(i=>texts(i).includes(word));
const full=(...extra)=>view(OPT,item('S','Express checkout',{kind:'scope'}),item('C','Tests pass',{kind:'criterion',checked:'yes'}),item('E','Run 482 passed',{kind:'evidence',source:'build server'}),link('S','C'),link('E','C'),...extra);

test('the example verifies with no diagnostics at review level and draws the header, three columns, the author claims and the caption',async()=>{
 const report=await verify(example);
 assert.equal(report.outcome,'valid',JSON.stringify(report.diagnostics));
 assert.deepEqual(codes(report),[]);
 const t=(await scene(example)).upsert.flatMap(texts);
 for(const s of ['Definition of Done: 3.2','Release 12','Scope','Criteria','Evidence','2 entries','3 entries','Source: build server, run 482','2 scope items, 4 criteria (2 checked), 2 evidence'])assert.ok(t.includes(s),s);
});
test('the three columns stand left to right and each lists its entries in the order written',async()=>{
 const text=view(OPT,item('A','Evidence one',{kind:'evidence'}),item('B','Scope one',{kind:'scope'}),item('C','Criterion one',{kind:'criterion'}),item('D','Scope two',{kind:'scope'}),item('E','Evidence two',{kind:'evidence'}));
 const items=(await scene(text)).upsert,at=w=>find(items,w);
 assert.ok(at('Scope one').bounds.x<at('Criterion one').bounds.x&&at('Criterion one').bounds.x<at('Evidence one').bounds.x);
 assert.equal(at('Scope one').bounds.x,at('Scope two').bounds.x);assert.ok(at('Scope one').bounds.y<at('Scope two').bounds.y);
 assert.ok(at('Evidence one').bounds.y<at('Evidence two').bounds.y);
 assert.equal(at('Scope one').bounds.width,208);
});
test('a criterion shows the author claim: a ticked box for yes, an open box for no and no mark when absent; no colour says verified',async()=>{
 const items=(await scene(view(OPT,item('A','Said yes',{kind:'criterion',checked:'yes'}),item('B','Said no',{kind:'criterion',checked:'no'}),item('C','Said nothing',{kind:'criterion'}),item('D','Odd',{kind:'criterion',checked:'maybe'})))).upsert;
 const marks=w=>find(items,w).primitives.filter(p=>p.kind==='rect'),ticks=w=>find(items,w).primitives.filter(p=>p.kind==='path').slice(1);
 assert.equal(marks('Said yes').length,1);assert.equal(ticks('Said yes').length,1);
 assert.equal(marks('Said no').length,1);assert.equal(ticks('Said no').length,0);
 assert.equal(marks('Said nothing').length,0);assert.equal(marks('Odd').length,0);
 const same=['Said yes','Said no','Said nothing'].map(w=>find(items,w).primitives[0].paint.stroke);assert.equal(new Set(same).size,1,'the card outline is the same whatever was claimed');
});
test('evidence shows its source as written; only evidence reads it',async()=>{
 const items=(await scene(view(OPT,item('E','Run 482',{kind:'evidence',source:' build server, run 482 ',note:'Green'}),item('C','Tests',{kind:'criterion',source:'ignored'})))).upsert;
 assert.deepEqual(texts(find(items,'Run 482')).filter(s=>/^Source:/.test(s)),['Source: build server, run 482']);
 assert.ok(texts(find(items,'Run 482')).includes('Green'));
 assert.ok(!texts(find(items,'Tests')).some(s=>s.startsWith('Source')));
});
test('a full sheet: scope and evidence links are plain lines between facing card edges and the whole sheet has no diagnostic',async()=>{
 const text=full();
 const r=await verify(text);assert.equal(r.outcome,'valid');assert.deepEqual(codes(r),[]);
 const items=(await scene(text)).upsert,lines=items.filter(x=>x.primitives?.length&&x.primitives.every(p=>p.kind==='path'&&!p.paint['stroke-dasharray'])&&x.bounds.width>0&&x.bounds.width<60);
 assert.equal(lines.length,2);
 const s=find(items,'Express checkout'),c=find(items,'Tests pass'),e=find(items,'Run 482 passed');
 assert.ok(lines.some(l=>l.bounds.x===s.bounds.x+s.bounds.width&&l.bounds.x+l.bounds.width===c.bounds.x),'scope to criterion');
 assert.ok(lines.some(l=>l.bounds.x===c.bounds.x+c.bounds.width&&l.bounds.x+l.bounds.width===e.bounds.x),'evidence to criterion');
});
test('a criterion checked yes with evidence linked to it has no warning; with no evidence it is DDN-DOD-EVIDENCE; scope alone does not count as evidence',async()=>{
 const bare=await verify(view(OPT,item('C','Tests pass',{kind:'criterion',checked:'yes'})));
 assert.equal(bare.outcome,'valid');assert.deepEqual(codes(bare),['DDN-DOD-EVIDENCE']);assert.equal(severity(bare,'DDN-DOD-EVIDENCE'),'warning');
 assert.match(bare.diagnostics.find(d=>d.code==='DDN-DOD-EVIDENCE').message,/without recorded evidence/);
 assert.deepEqual(codes(await verify(view(OPT,item('S','Item',{kind:'scope'}),item('C','Tests pass',{kind:'criterion',checked:'yes'}),link('S','C')))),['DDN-DOD-EVIDENCE']);
 assert.deepEqual(codes(await verify(view(OPT,item('C','Tests pass',{kind:'criterion',checked:'no'})))),[],'no claim, no warning');
 assert.deepEqual(codes(await verify(view(OPT,item('C','Tests pass',{kind:'criterion'})))),[]);
 assert.deepEqual(codes(await verify(full())),[]);
});
test('an empty column is drawn and is not a diagnostic',async()=>{
 const text=view(OPT,item('C','Tests pass',{kind:'criterion'}));
 const r=await verify(text);assert.equal(r.outcome,'valid');assert.deepEqual(codes(r),[]);
 const t=(await scene(text)).upsert.flatMap(texts);
 assert.ok(t.includes('0 entries')&&t.includes('No entries written')&&t.includes('0 scope items, 1 criterion (0 checked), 0 evidence'));
});
test('no increment is fine; no version is a warning in a draft and an error in a review',async()=>{
 const noInc=view({version:'1'},item('C','Tests pass',{kind:'criterion'}));
 const r=await verify(noInc);assert.equal(r.outcome,'valid');assert.deepEqual(codes(r),[]);
 assert.ok(!(await scene(noInc)).upsert.flatMap(texts).includes('Release 12'));
 const noVersion=view({increment:'Release 12'},item('C','Tests pass',{kind:'criterion'}));
 const draft=await verify(noVersion,'semantic'),rev=await verify(noVersion,'review');
 assert.equal(draft.outcome,'valid');assert.deepEqual(codes(draft),['DDN-DOD-VERSION']);assert.equal(severity(draft,'DDN-DOD-VERSION'),'warning');
 assert.equal(rev.outcome,'invalid');assert.equal(severity(rev,'DDN-DOD-VERSION'),'error');
 assert.ok((await scene(noVersion)).upsert.flatMap(texts).includes('Definition of Done'));
});
test('a missing kind is a warning in a draft and an error in a review; an unknown kind is always an error; both are drawn in the column Unsorted',async()=>{
 const missing=view(OPT,item('A','No kind'),item('C','Tests pass',{kind:'criterion'}));
 const draft=await verify(missing,'semantic'),rev=await verify(missing,'review');
 assert.equal(draft.outcome,'valid');assert.equal(severity(draft,'DDN-DOD-KIND'),'warning');assert.equal(rev.outcome,'invalid');assert.equal(severity(rev,'DDN-DOD-KIND'),'error');
 const unknown=view(OPT,item('A','Odd kind',{kind:'verdict'}),item('C','Tests pass',{kind:'criterion'}));
 for(const level of ['semantic','review']){const r=await verify(unknown,level);assert.equal(r.outcome,'invalid');assert.equal(severity(r,'DDN-DOD-KIND'),'error');}
 const items=(await scene(unknown)).upsert;
 assert.ok(items.flatMap(texts).includes('Unsorted'));
 assert.ok(find(items,'Odd kind').bounds.x>find(items,'Evidence').bounds.x,'the fourth column stands after the three');
});
test('checked on something that is not a criterion, or a word that is not yes or no, is the warning DDN-DOD-CHECKED',async()=>{
 for(const parts of [[item('A','Run',{kind:'evidence',checked:'yes'}),item('C','Tests',{kind:'criterion'})],[item('C','Tests',{kind:'criterion',checked:'maybe'})]]){
  const r=await verify(view(OPT,...parts));assert.equal(r.outcome,'valid');assert.deepEqual(codes(r),['DDN-DOD-CHECKED']);assert.equal(severity(r,'DDN-DOD-CHECKED'),'warning');
 }
});
test('a link between any other pair of kinds, or in the wrong direction, is the error DDN-DOD-LINK and is drawn dashed and red',async()=>{
 for(const [a,b] of [['C','E'],['C','S'],['S','E'],['E','S'],['E','E'],['S','S'],['C','C']]){
  const text=view(OPT,item('S','Item',{kind:'scope'}),item('C','Tests',{kind:'criterion'}),item('E','Run',{kind:'evidence'}),item('D','Other',{kind:'criterion'}),link('S','C'),link('E','C'),link(a,b));
  const r=await verify(text);assert.equal(r.outcome,'invalid',a+b);assert.ok(codes(r).includes('DDN-DOD-LINK'),a+b);assert.equal(severity(r,'DDN-DOD-LINK'),'error');
  assert.ok((await scene(text)).upsert.some(x=>x.primitives?.some(p=>p.kind==='path'&&p.paint['stroke-dasharray']==='4 3'&&p.paint.stroke==='#b91c1c'&&x.bounds.height<900)),a+b);
 }
});
test('a sheet with no criteria is the warning DDN-DOD-CRITERIA; a criterion clears it',async()=>{
 const bare=await verify(view(OPT,item('S','Item',{kind:'scope'})));
 assert.equal(bare.outcome,'valid');assert.deepEqual(codes(bare),['DDN-DOD-CRITERIA']);assert.equal(severity(bare,'DDN-DOD-CRITERIA'),'warning');
 assert.deepEqual(codes(await verify(view(OPT,item('C','Tests',{kind:'criterion'})))),[]);
});
test('long titles wrap and the card grows (a marked criterion wraps earlier); many entries stack',async()=>{
 const long='A title that is long enough that it has to wrap onto several lines of the card';
 const text=view(OPT,item('A',long,{kind:'criterion',checked:'yes',note:'Said twice'}),item('B','Short',{kind:'criterion'}),item('C','Third',{kind:'criterion'}));
 const items=(await scene(text)).upsert,l=items.find(i=>texts(i).some(s=>/^A title/.test(s))),s=find(items,'Short'),third=find(items,'Third');
 assert.ok(texts(l).includes('Said twice'));
 assert.ok(l.bounds.height>s.bounds.height&&s.bounds.height===44);
 assert.equal(third.bounds.y,s.bounds.y+s.bounds.height+8,'cards stack with a gap of 8');
});
test('nothing says verified, passed, complete, done or a percentage',async()=>{
 const t=(await scene(example)).upsert.flatMap(texts).join(' ')+' '+dod.computeDod([{key:'a',title:'A',kind:'criterion',checked:'yes'},{key:'b',title:'B',kind:'evidence'},{key:'c',title:'C',kind:'scope'}],[],'1','x').issues.map(i=>i.message).join(' ');
 assert.ok(!(/verified|passed all|complete\b|percent|%|pass\b|fail|released|ready/i.test(t.replace(/Test run \d+ passed/,''))),t);
});
test('the calculation: columns, counts, trimming and the checks',()=>{
 const {computeDod,dodCount,dodCaption}=dod;
 assert.equal(dodCount(1),'1 entry');assert.equal(dodCount(0),'0 entries');
 assert.equal(dodCaption(1,1,1,1),'1 scope item, 1 criterion (1 checked), 1 evidence');
 assert.equal(dodCaption(0,2,0,3),'0 scope items, 2 criteria (0 checked), 3 evidence');
 const r=computeDod([{key:'s',title:'S',kind:' scope ',note:' n ',checked:'yes',source:'x'},{key:'c',title:'C',kind:'criterion',checked:' yes ',source:'x'},{key:'d',title:'D',kind:'criterion',checked:'no'},{key:'e',title:'E',kind:'evidence',source:' build ',checked:'yes'},{key:'f',title:'F',kind:'criterion',checked:'maybe'},{key:'g',title:'G',kind:'what'},{key:'h',title:'H'},{key:'i',title:'I',kind:'criterion',checked:'yes'}],[{from:'e',to:'c'},{from:'e',to:'c'},{from:'s',to:'d'},{from:'c',to:'e'},{from:'e',to:'s'},{from:'e',to:'missing'}],' 3.2 ',' Release 12 ');
 assert.equal(r.version,'3.2');assert.equal(r.increment,'Release 12');
 assert.deepEqual(r.entries.map(e=>[e.kind,e.checked,e.source,e.note]),[['scope','','','n'],['criterion','yes','',''],['criterion','no','',''],['evidence','','build',''],['criterion','','',''],['','','',''],['','','',''],['criterion','yes','','']]);
 assert.deepEqual(r.columns.map(c=>[c.heading,c.entries.map(e=>e.key)]),[['Scope',['s']],['Criteria',['c','d','f','i']],['Evidence',['e']],['Unsorted',['g','h']]]);
 assert.deepEqual([r.scope,r.criteria,r.checked,r.evidence],[1,4,2,1]);
 assert.deepEqual(r.issues.map(i=>[i.code,i.key,!!i.incomplete,!!i.error]),[['DDN-DOD-CHECKED','s',false,false],['DDN-DOD-CHECKED','e',false,false],['DDN-DOD-CHECKED','f',false,false],['DDN-DOD-KIND','g',false,true],['DDN-DOD-KIND','h',true,false],['DDN-DOD-LINK','c',false,true],['DDN-DOD-LINK','e',false,true],['DDN-DOD-EVIDENCE','i',false,false]]);
 assert.deepEqual(computeDod([],[],undefined,undefined).issues.map(i=>[i.code,!!i.incomplete]),[['DDN-DOD-VERSION',true],['DDN-DOD-CRITERIA',false]]);
 assert.equal(computeDod([],[],'1',undefined).columns.length,3,'the three columns stand even when empty');
});
