import test from 'node:test';
import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const output=process.env.DDN_BUILD_ROOT??resolve('.work/builds/ddn');
const {parseTimestamp,formatDuration,buildEventLog,EVENTLOG_MAX_EVENTS,EVENTLOG_MAX_CASES,EVENTLOG_MAX_ACTIVITIES}=await import(pathToFileURL(resolve(output,'ddn/packages/profiles/src/eventlog.js')));
const ev=(id,caseId,activity,at,order,start)=>({id,caseId,activity,at,order,...(start?{start}:{})});

test('times are read as UTC in the three forms, and impossible dates are refused',()=>{
 assert.equal(parseTimestamp('1970-01-01').ms,0);
 assert.equal(parseTimestamp('2025-03-04T10:30').ms,Date.UTC(2025,2,4,10,30));
 assert.equal(parseTimestamp('2025-03-04T10:30:15Z').ms,Date.UTC(2025,2,4,10,30,15));
 assert.equal(parseTimestamp('2024-02-29').ok,true);
 for(const bad of ['2025-02-30','2025-13-01','2025-00-10','2025-03-04T24:00','2025-03-04T10:60','2025-03-04T10:30:60','2025-03-04 10:30','2025-3-4','10:30','','2025-03-04T10:30+02:00','tomorrow'])assert.equal(parseTimestamp(bad).ok,false,bad);
});
test('durations are written from the largest unit that fits',()=>{
 assert.equal(formatDuration(0),'0 s');assert.equal(formatDuration(30000),'30 s');assert.equal(formatDuration(59400),'59 s');
 assert.equal(formatDuration(60000),'1 min');assert.equal(formatDuration(45*60000),'45 min');assert.equal(formatDuration(3600000),'1 h');
 assert.equal(formatDuration(3*3600000+5*60000),'3 h 5 min');assert.equal(formatDuration(2*86400000+3*3600000+5*60000),'2 d 3 h 5 min');assert.equal(formatDuration(86400000),'1 d');
 assert.equal(formatDuration(-1),'');assert.equal(formatDuration(NaN),'');
});
test('events are grouped into cases in order of first appearance and ordered by time then authored position',()=>{
 const log=buildEventLog([ev('e1','A','Ship','2025-01-03',1),ev('e2','B','Order','2025-01-01',2),ev('e3','A','Order','2025-01-01',3),ev('e4','A','Pay','2025-01-02',4),ev('e5','B','Pay','2025-01-01',5)]);
 assert.deepEqual(log.errors,[]);assert.deepEqual(log.cases.map(c=>c.id),['A','B']);
 assert.deepEqual(log.cases[0].trace,['Order','Pay','Ship']);assert.deepEqual(log.cases[1].trace,['Order','Pay'],'equal times keep the authored order');
 assert.deepEqual(log.activities,['Ship','Order','Pay']);assert.equal(log.eventCount,5);
 assert.equal(log.cases[0].elapsed,2*86400000);assert.equal(log.cases[1].elapsed,0);
});
test('the input order of the array does not matter, only the authored position',()=>{
 const a=[ev('e1','A','X','2025-01-01',1),ev('e2','A','Y','2025-01-01',2)];
 assert.deepEqual(buildEventLog([...a].reverse()).cases[0].trace,['X','Y']);
});
test('an event with a start time counts from its start, and a start after the finish is refused',()=>{
 const log=buildEventLog([ev('e1','A','Cut','2025-01-01T10:00',1,'2025-01-01T08:00'),ev('e2','A','Pack','2025-01-01T12:00',2)]);
 assert.equal(log.cases[0].first,Date.UTC(2025,0,1,8));assert.equal(log.cases[0].elapsed,4*3600000);assert.equal(log.cases[0].events[0].start,Date.UTC(2025,0,1,8));assert.equal(log.cases[0].events[1].start,undefined);
 const bad=buildEventLog([ev('e1','A','Cut','2025-01-01T10:00',1,'2025-01-01T11:00')]);
 assert.deepEqual(bad.errors.map(e=>e.code),['start-after-finish']);assert.equal(bad.cases.length,0);
});
test('every unreadable event is reported by id and left out',()=>{
 const log=buildEventLog([ev('e1','','A','2025-01-01',1),ev('e2','C','','2025-01-01',2),ev('e3','C','A','soon',3),ev('e4','C','A','2025-01-01',4,'later'),ev('e5','C','A','2025-01-01',5)]);
 assert.deepEqual(log.errors.map(e=>[e.code,e.eventId]),[['no-case','e1'],['no-activity','e2'],['bad-time','e3'],['bad-start','e4']]);
 assert.equal(log.eventCount,1);assert.deepEqual(log.cases.map(c=>c.id),['C']);
});
test('variants count identical activity sequences and list the most common first',()=>{
 const rows=[];let n=0;
 for(const [c,t] of [['c1',['A','B']],['c2',['A','C']],['c3',['A','B']],['c4',['A','C']],['c5',['A','B']],['c6',['B']]])t.forEach((a,i)=>rows.push(ev('e'+(++n),c,a,`2025-01-0${i+1}`,n)));
 const v=buildEventLog(rows).variants;
 assert.deepEqual(v.map(x=>[x.trace.join('>'),x.count,x.cases.join(',')]),[['A>B',3,'c1,c3,c5'],['A>C',2,'c2,c4'],['B',1,'c6']]);
 const tie=buildEventLog([ev('e1','p','A','2025-01-01',1),ev('e2','q','B','2025-01-01',2)]).variants;
 assert.deepEqual(tie.map(x=>x.trace[0]),['A','B'],'equal counts keep the authored order of the first case');
});
test('the limits are reported, not silently applied',()=>{
 const many=Array.from({length:EVENTLOG_MAX_EVENTS+3},(_,i)=>ev('e'+i,'C'+(i%5),'A'+(i%4),'2025-01-01',i));
 const log=buildEventLog(many);assert.equal(log.eventCount,EVENTLOG_MAX_EVENTS);assert.equal(log.errors.filter(e=>e.code==='limit-events').length,3);
 const cases=buildEventLog(Array.from({length:EVENTLOG_MAX_CASES+2},(_,i)=>ev('e'+i,'C'+i,'A','2025-01-01',i)));
 assert.equal(cases.cases.length,EVENTLOG_MAX_CASES);assert.equal(cases.errors.filter(e=>e.code==='limit-cases').length,2);
 const acts=buildEventLog(Array.from({length:EVENTLOG_MAX_ACTIVITIES+1},(_,i)=>ev('e'+i,'C','A'+i,'2025-01-01',i)));
 assert.equal(acts.activities.length,EVENTLOG_MAX_ACTIVITIES);assert.deepEqual(acts.errors.map(e=>e.code),['limit-activities']);
 const later=buildEventLog([...Array.from({length:EVENTLOG_MAX_CASES},(_,i)=>ev('e'+i,'C'+i,'A','2025-01-01',i)),ev('x','C0','A','2025-01-02',999)]);
 assert.deepEqual(later.errors,[],'an event of a case that is already read stays readable');
});
