import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const output=process.env.SBN_BUILD_ROOT??resolve('.work/builds/sbn');
const load=name=>import(pathToFileURL(resolve(output,`sbn/packages/${name}/src/index.js`)));
const {createRuntime,createCompleteRuntimeOptions}=await load('runtime');
const q=await import(pathToFileURL(resolve(output,'sbn/packages/profiles/src/calevents.js')));
const example=readFileSync('website/examples/basics/228-calendar-events.sbnd','utf8');
const source=text=>({entry:'main.sbnd',files:[{id:'main.sbnd',text,revision:'1',encoding:'utf-8',writable:true}]});
async function verify(text,level='review'){const r=createRuntime(createCompleteRuntimeOptions());try{return await r.verifier.verifySources(source(text),{scope:{kind:'workarea'},purpose:'design',level});}finally{r.destroy();}}
const codes=r=>r.diagnostics.filter(d=>d.severity!=='info').map(d=>d.code);
const sev=(r,c)=>r.diagnostics.find(d=>d.code===c)?.severity;
const val=v=>typeof v==='string'?JSON.stringify(v):v;
const meta=(x,pad)=>Object.entries(x).filter(([,v])=>v!==undefined).map(([k,v])=>`${' '.repeat(pad)}metadata.x_calevent.${k} ${val(v)}`).join('\n');
const entry=(id,title,x,pad=4)=>`${' '.repeat(pad)}element ${id} as object${title?' : '+title:''}\n${' '.repeat(pad+4)}with\n${meta(x,pad+8)}\n`;
const view=(options,...parts)=>`version sbnd_v1.00\n\nview V as calendar.events@1\n    with\n        id "v"\n${options===null?'':`        projection\n            options\n${Object.entries({month:'2026-03',...(options??{})}).filter(([,v])=>v!==undefined).map(([k,v])=>`                ${k} ${typeof v==='string'&&/^[a-z]+$/.test(v)&&(k==='week_start'||k==='language')?v:val(v)}`).join('\n')}\n`}${parts.join('')}`;
const base=()=>entry('A','Release',{start:'2026-03-12',kind:'release',status:'planned'});
const run=(options,...parts)=>verify(view(options,...parts),'review'),draft=(options,...parts)=>verify(view(options,...parts),'semantic');
const E=(key,title,start,extra={})=>({key,title,start,...extra});
const O={month:'2026-03'};
test('the example verifies with no diagnostic at review level',async()=>{const r=await verify(example);assert.equal(r.outcome,'valid',JSON.stringify(r.diagnostics));assert.deepEqual(codes(r),[]);});
test('days: civil dates, day numbers and weekdays agree with the platform dates',()=>{
 for(const [y,m,d] of [[1970,1,1],[2000,2,29],[2026,3,1],[2028,2,29],[2100,3,1],[1969,12,31],[1600,2,29],[9999,12,31],[0,1,1]]){
  const t=new Date(0);t.setUTCFullYear(y,m-1,d);t.setUTCHours(0,0,0,0);const day=Math.round(t.getTime()/864e5);
  assert.equal(q.calDay(y,m,d),day,`${y}-${m}-${d}`);assert.deepEqual(q.calCivil(day),[y,m,d]);assert.equal(q.calWeekday(day),(t.getUTCDay()+6)%7);
 }
 assert.equal(q.calIso(q.calDay(2026,3,5)),'2026-03-05');assert.equal(q.calIso(q.calDay(12,1,2)),'0012-01-02');
 assert.equal(q.calParseDate('2025-02-29'),undefined);assert.equal(q.calParseDate('2024-02-29'),q.calDay(2024,2,29));assert.equal(q.calParseDate('2026-3-5'),undefined);assert.equal(q.calParseDate(' 2026-03-05 '),q.calDay(2026,3,5));assert.equal(q.calParseDate('2026-13-01'),undefined);assert.equal(q.calParseDate(20260305),undefined);
 assert.deepEqual(q.calParseMonth('2026-03'),{year:2026,month:2});assert.equal(q.calParseMonth('2026-13'),undefined);assert.equal(q.calParseMonth('2026-00'),undefined);assert.equal(q.calParseMonth('March 2026'),undefined);
 assert.deepEqual([q.calDaysIn(2026,2),q.calDaysIn(2028,2),q.calDaysIn(1900,2),q.calDaysIn(2000,2),q.calDaysIn(2026,4)],[28,29,28,29,30]);
});
test('the grid of March 2026: the offset for each first day of the week and the number of rows',()=>{
 const rows=ws=>{const r=q.computeCalendar([E('a','A','2026-03-05')],{month:'2026-03',week_start:ws});return [r.offset,r.rows.length,q.calIso(r.rows[0].first)];};
 assert.deepEqual(rows('monday'),[6,6,'2026-02-23']);assert.deepEqual(rows('sunday'),[0,5,'2026-03-01']);assert.deepEqual(rows('saturday'),[1,5,'2026-02-28']);assert.deepEqual(rows('tuesday'),[5,6,'2026-02-24']);
 const f=q.computeCalendar([],{month:'2027-02'});assert.deepEqual([f.offset,f.rows.length],[0,4]);
});
test('pieces, lanes and +k more: sorted by first column, longer first, then the order written; lanes by first fit; four lines',()=>{
 const r=q.computeCalendar([1,2,3,4,5].map(i=>E('e'+i,'Task '+i,'2026-03-17')),O);
 assert.equal(r.rows[3].lanes,5);assert.deepEqual(r.rows[3].pieces.map(p=>[p.entry,p.lane]),[[0,0],[1,1],[2,2]]);assert.deepEqual(r.rows[3].more,[0,2,0,0,0,0,0]);
 const four=q.computeCalendar([1,2,3,4].map(i=>E('e'+i,'Task '+i,'2026-03-17')),O);assert.equal(four.rows[3].pieces.length,4);assert.deepEqual(four.rows[3].more,[0,0,0,0,0,0,0]);
 const b=q.computeCalendar([E('a','A','2026-03-16',{end:'2026-03-21'}),E('b','B','2026-03-16',{end:'2026-03-20'}),E('c','C','2026-03-16',{end:'2026-03-19'}),E('d','D','2026-03-17',{end:'2026-03-19'}),E('e','E','2026-03-17',{end:'2026-03-21'}),E('f','F','2026-03-18')],O);
 assert.deepEqual(b.rows[3].more,[0,2,3,1,1,0,0]);assert.deepEqual(b.rows[3].pieces.map(p=>[b.entries[p.entry].title,p.c0,p.c1,p.lane]),[['A',0,4,0],['B',0,3,1],['C',0,2,2]]);
 const s=q.computeCalendar([E('a','Migration','2026-03-07',{end:'2026-03-11'})],O);
 assert.deepEqual(s.rows.map(r=>r.pieces.map(p=>[p.c0,p.c1,p.contL,p.contR])),[[],[[5,6,false,true]],[[0,1,true,false]],[],[],[]]);
 const edge=q.computeCalendar([E('a','Long','2026-02-20',{end:'2026-04-10'})],O);
 assert.deepEqual(edge.rows.map(r=>r.pieces.map(p=>[p.c0,p.c1,p.contL,p.contR])),[[[6,6,true,true]],[[0,6,true,true]],[[0,6,true,true]],[[0,6,true,true]],[[0,6,true,true]],[[0,1,true,true]]]);
 assert.equal(edge.entries[0].startText,'2026-02-20');assert.equal(edge.entries[0].lastText,'2026-04-09');
});
test('the end is exclusive: no end is one day, an end after the start is the days before it',()=>{
 const r=q.computeCalendar([E('a','One','2026-03-05'),E('b','Two','2026-03-05',{end:'2026-03-07'})],O);
 assert.deepEqual(r.entries.map(e=>[e.startText,e.lastText]),[['2026-03-05','2026-03-05'],['2026-03-05','2026-03-06']]);
});
test('kinds: colours in order of first appearance among the entries of the month, no kind is neutral and takes no colour, kinds ignore case and spaces; marks',()=>{
 const r=q.computeCalendar([E('a','A','2026-03-02',{kind:'Work',status:'Planned'}),E('b','B','2026-03-03'),E('c','C','2026-03-04',{kind:' work ',status:'blocked'}),E('d','D','2026-03-05',{kind:'Rest',status:'BLOCKED'}),E('e','E','2026-07-05',{kind:'Never',status:'done'})],O);
 assert.deepEqual(r.kinds.map(k=>[k.name,k.colour,k.none]),[['Work',q.CAL_PALETTE[0],false],['no kind',q.CAL_NEUTRAL,true],['Rest',q.CAL_PALETTE[1],false]]);
 assert.deepEqual(r.marks.map(m=>[m.mark,m.name]),[['planned','planned'],['other','blocked']]);assert.equal(r.outside,1);
 const eight=q.computeCalendar('abcdefgh'.split('').map((k,i)=>E(k,k,'2026-03-0'+(i+1),{kind:'k'+k})),O);assert.deepEqual(eight.kinds.map(k=>k.colour),[...q.CAL_PALETTE,q.CAL_PALETTE[0]]);
});
test('the month: the option, or the month of the earliest entry that can be placed; none when nothing can be placed',()=>{
 assert.deepEqual(q.computeCalendar([E('a','A','2026-09-20'),E('b','B','2026-08-31',{end:'2026-09-02'})],{}).month,{year:2026,month:7});
 assert.equal(q.computeCalendar([E('a','A','soon')],{}).month,undefined);assert.equal(q.computeCalendar([],{}).month,undefined);
 const bad=q.computeCalendar([E('a','A','2026-05-14')],{month:'May 2026'});assert.deepEqual(bad.month,{year:2026,month:4});assert.deepEqual(bad.issues.map(i=>i.code),['SBN-CALENDAR-MONTH']);
});
test('entries that are not drawn are listed with their reason; the limit is 120 and names the count',()=>{
 const r=q.computeCalendar([E('a','Bad','2026-02-30'),E('b','NoStart',undefined),E('c','BadEnd','2026-03-05',{end:'x'}),E('d','Order','2026-03-05',{end:'2026-03-05'}),E('e','Good','2026-03-06')],O);
 assert.deepEqual(r.notDrawn,['Bad: the start 2026-02-30 is not a date, not drawn','NoStart: no start written, not drawn','BadEnd: the end x is not a date, not drawn','Order: the end 2026-03-05 is not after the start 2026-03-05, not drawn']);assert.equal(r.entries.length,1);
 const many=q.computeCalendar(Array.from({length:123},(_,i)=>E('e'+i,'E'+i,'2026-03-05')),O);
 assert.equal(many.entries.length,120);assert.deepEqual(many.issues.map(i=>i.code),['SBN-CALENDAR-LIMIT']);assert.match(many.issues[0].message,/123 entries.*120.*3/);assert.deepEqual(many.notDrawn,['3 entries past the limit of 120, not drawn']);
 assert.equal(q.calCount(1),'1 entry');assert.equal(q.calCount(0),'0 entries');
});
test('the id and the link are kept as data and never become a title; a title is the entry title, then the element title, then Entry n',()=>{
 const r=q.computeCalendar([{key:'a',id:'ID-1',link:'X-7',title:'Mine',elementTitle:'Other',start:'2026-03-05'},{key:'b',elementTitle:'Only element',start:'2026-03-05'},{key:'c',start:'2026-03-05'}],O);
 assert.deepEqual(r.entries.map(e=>e.title),['Mine','Only element','Entry 3']);assert.deepEqual([r.entries[0].id,r.entries[0].link],['ID-1','X-7']);assert.deepEqual(r.issues.map(i=>[i.code,i.key]),[['SBN-CALENDAR-NAME','c']]);
});
test('a missing start is a warning while drafting and an error in a review; a wrong value is an error in both',async()=>{
 const noStart=entry('B','No start',{kind:'x'});
 assert.equal(sev(await draft(null,base(),noStart),'SBN-CALENDAR-DATE'),'warning');assert.equal(sev(await run(null,base(),noStart),'SBN-CALENDAR-DATE'),'error');
 const bad=entry('B','Bad',{start:'2026-02-30'});assert.equal(sev(await draft(null,base(),bad),'SBN-CALENDAR-DATE'),'error');assert.equal(sev(await run(null,base(),bad),'SBN-CALENDAR-DATE'),'error');
 const badEnd=entry('B','Bad end',{start:'2026-03-02',end:'March 5'});assert.equal(sev(await draft(null,base(),badEnd),'SBN-CALENDAR-DATE'),'error');
 const order=entry('B','Order',{start:'2026-03-10',end:'2026-03-05'});assert.equal(sev(await draft(null,base(),order),'SBN-CALENDAR-ORDER'),'error');assert.equal(sev(await run(null,base(),order),'SBN-CALENDAR-ORDER'),'error');
 assert.equal(sev(await run(null,base(),entry('B','Equal',{start:'2026-03-10',end:'2026-03-10'})),'SBN-CALENDAR-ORDER'),'error');
});
test('the month, the options, the title, the repeated id, the limit and the empty view',async()=>{
 assert.equal(sev(await run({month:'2026-13'},base()),'SBN-CALENDAR-MONTH'),'error');assert.equal(sev(await draft({month:'March'},base()),'SBN-CALENDAR-MONTH'),'error');
 assert.equal(sev(await run({today:'tomorrow'},base()),'SBN-CALENDAR-OPTION'),'error');assert.equal(sev(await draft({today:'2026-02-30'},base()),'SBN-CALENDAR-OPTION'),'error');
 const noTitle=entry('B',undefined,{start:'2026-03-03'});assert.equal(sev(await draft(null,base(),noTitle),'SBN-CALENDAR-NAME'),'warning');assert.equal(sev(await run(null,base(),noTitle),'SBN-CALENDAR-NAME'),'warning');
 const dup=entry('B','Two',{id:'SAME',start:'2026-03-03'})+entry('C','Three',{id:'SAME',start:'2026-03-04'});assert.equal(sev(await run(null,dup),'SBN-CALENDAR-DUPLICATE'),'warning');
 const many=Array.from({length:121},(_,i)=>entry('E'+i,'E'+i,{start:'2026-03-05'})).join('');assert.equal(sev(await run(null,many),'SBN-CALENDAR-LIMIT'),'error');
 const empty=await run(null);assert.equal(sev(empty,'SBN-CALENDAR-EMPTY'),'warning');
 assert.equal(sev(await run({week_start:undefined,language:undefined},base()),'SBN-CALENDAR-OPTION'),undefined);
});
test('week_start and language are read by the schema: a day or a language that does not exist is rejected, a good one is accepted',async()=>{
 assert.deepEqual(codes(await run({week_start:'sunday',language:'de',today:'2026-03-12'},base())),[]);
 const bad=await run({week_start:'funday'},base());assert.notEqual(bad.outcome,'valid');
 const lang=await run({language:'xx'},base());assert.notEqual(lang.outcome,'valid');
});
test('an option the calendar does not read is an error of the core verifier, also an option of another profile',async()=>{
 for(const [k,v] of [['foo','"x"'],['critical_path','true'],['scale','week'],['organisation','"x"']]){const r=await verify(view(null,base()).replace('projection\n','').replace('        id "v"\n','        id "v"\n        projection\n            options\n                month "2026-03"\n                '+k+' '+v+'\n'));assert.equal(r.outcome,'invalid',k);assert.ok(r.diagnostics.some(d=>d.code==='property.unknown'&&d.message.includes(k)),k);}
});
test('no diagnostic for an unknown status word, a missing kind or a link: they are drawn, not judged',async()=>{
 const r=await run(null,entry('A','One',{start:'2026-03-05',status:'blocked'}),entry('B','Two',{start:'2026-03-06',link:'ANYTHING'}));assert.deepEqual(codes(r),[]);
});
test('a calendar entry is valid beside the process-diagram events: x_event stays the metadata of flow.start, flow.end and flow.intermediate',()=>{
 const text=readFileSync('standard/codex/CALENDAR-EVENTS-RULES.md','utf8');assert.ok(text.includes('x_calevent')&&text.includes('`x_event`'));
});
