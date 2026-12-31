// Converters: event logs (CSV and XES) <-> the events of process.discovery@1, process.conformance@1 and process.performance@1.
// Expected values are worked out by hand from the formats (RFC 4180 quoting, XES concept:name / time:timestamp / lifecycle:transition,
// ISO 8601 offsets) and from the profiles' limits (500 events, 60 cases, 30 activities), not copied from the converter's output.
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
const build = process.env.SBN_BUILD_ROOT || path.resolve('.work/builds/sbn');
const mod = rel => import(pathToFileURL(path.join(build, 'sbn/packages', rel)));
const {fromCsvEvents, toCsvEvents, fromXes, toXes} = await mod('convert/src/index.js');
const {decodeSources} = await mod('language/src/index.js');
const {verifyText} = await mod('runtime/src/index.js');
const errors = async (sbn, level = 'review') => (await verifyText(sbn, {level})).diagnostics.filter(d => d.severity === 'error').map(d => d.code + ': ' + d.message);
const notes = (r, kind) => r.report.filter(n => !kind || n.kind === kind).map(n => n.message);
const BAGS = {'process.discovery@1': 'x_pdiscovery', 'process.conformance@1': 'x_pconformance', 'process.performance@1': 'x_pperformance'};
/** The events of SBN text as the real decoder reads them, as [case, activity, at, start]. */
function events(sbn) {
    const r = decodeSources({entry: 'a.sbnd', files: [{id: 'a.sbnd', text: sbn, revision: '0', encoding: 'utf-8', writable: true}]});
    assert.ok(r.syntaxValid, JSON.stringify(r.diagnostics));
    const doc = r.normalized.files[0].document, bag = BAGS[doc.views[0].profile];
    return {profile: doc.views[0].profile, title: doc.views[0].title, list: doc.definitions.map(d => d.metadata[bag]).map(m => [String(m.case), m.activity, m.at, m.start])};
}

const CSV = '﻿Case ID,Activity,Start Time,Complete Timestamp,Resource,Cost\r\n' +
    'A1,Register,2026-03-02 08:50:00,2026-03-02 09:00:00,Ann,10\r\n' +
    'A1,"Check, then ""approve""",2026-03-02T09:05,2026-03-02T09:30:15,Bob,20\r\n' +
    'A2,Register,,2026-03-02,Ann,10\r\n' +
    '"B\n7",Register,,2026-03-03T10:00Z,Cy,5\r\n';

test('CSV: common column names, BOM, CRLF, quoted commas, quotes and line breaks; times become SBN times; the rest is reported', async () => {
    const r = fromCsvEvents(CSV);
    assert.ok(r.sbnd, JSON.stringify(r.report)); assert.equal(r.profile, 'process.discovery@1'); assert.equal(r.diagram, 'csv-events');
    const e = events(r.sbnd);
    assert.deepEqual(e.list, [
        ['A1', 'Register', '2026-03-02T09:00', '2026-03-02T08:50'],
        ['A1', 'Check, then "approve"', '2026-03-02T09:30:15', '2026-03-02T09:05'],
        ['A2', 'Register', '2026-03-02', undefined],
        ['B 7', 'Register', '2026-03-03T10:00', undefined]]);
    assert.equal(e.title, 'Event log');
    const m = notes(r).join('\n');
    assert.match(m, /case = "Case ID", activity = "Activity", finish time = "Complete Timestamp", start time = "Start Time"/);
    assert.match(m, /line break inside a case/); assert.match(m, /resource column "Resource" is not carried/); assert.match(m, /Columns not carried: "Cost"/);
    assert.deepEqual(await errors(r.sbnd), []);
});

test('CSV: the same events go into any of the three views, and each verifies clean (conformance needs a model, which a log cannot give)', async () => {
    for (const view of ['discovery', 'performance']) {
        const r = fromCsvEvents(CSV, {view});
        assert.equal(r.profile, `process.${view}@1`); assert.deepEqual(await errors(r.sbnd), [], view);
        assert.equal(events(r.sbnd).list.length, 4);
    }
    const c = fromCsvEvents(CSV, {view: 'conformance'});
    assert.equal(c.profile, 'process.conformance@1');
    const errs = await errors(c.sbnd);
    assert.equal(errs.length, 1); assert.match(errs[0], /SBN-PCONFORMANCE-MODEL/, 'only the missing model is reported');
    assert.match(notes(c, 'unsupported').join(), /needs a model/);
    assert.match(notes(fromCsvEvents(CSV, {view: 'nope'})).join(), /not an event view/);
});

test('CSV: semicolon delimiter, zone offsets are converted to UTC, fractions are cut, no zone is read as UTC (each counted once)', () => {
    const r = fromCsvEvents('case;activity;time\n1;A;2026-03-02T09:00:00+02:00\n1;B;2026-03-02T23:30:00-01:30\n2;A;2026-03-02T09:00:00.987Z\n2;B;2026-03-02 10:00\n');
    assert.deepEqual(events(r.sbnd).list.map(x => x[2]), ['2026-03-02T07:00', '2026-03-03T01:00', '2026-03-02T09:00', '2026-03-02T10:00']);
    const m = notes(r).join('\n');
    assert.match(m, /2 times with a zone offset were converted to UTC/); assert.match(m, /1 time with fractions of a second was cut/); assert.match(m, /1 time has no zone/);
    assert.match(m, /delimiter ";"/);
});

test('CSV: --map names the columns (also when the common names are absent); a wrong or missing name is an error that lists the header', () => {
    const text = 'Order;Task;Done\n1;Pack;2026-03-02T09:00\n';
    const none = fromCsvEvents(text);
    assert.equal(none.sbnd, ''); assert.match(notes(none).join(), /no column for case, time \(the columns are: Order, Task, Done\)/);
    const r = fromCsvEvents(text, {map: {case: 'order', activity: 'TASK', time: 'Done'}});
    assert.deepEqual(events(r.sbnd).list, [['1', 'Pack', '2026-03-02T09:00', undefined]]);
    assert.match(notes(fromCsvEvents(text, {map: {case: 'Nope', activity: 'Task', time: 'Done'}})).join(), /column "Nope" given for case is not in the header/);
    assert.match(notes(fromCsvEvents(text, {map: {color: 'Task'}})).join(), /"color" is not a column role/);
});

test('CSV: events that cannot be carried are cut and reported with their line, never silently', () => {
    const r = fromCsvEvents('case,activity,timestamp,start\n1,A,2026-03-02T09:00,\n,B,2026-03-02T09:00,\n1,,2026-03-02T09:00,\n1,C,not a time,\n1,D,2026-02-30,\n1,E,2026-03-02T10:00,2026-03-02T11:00\n1,F,2026-03-02T10:00,bogus\n');
    const e = events(r.sbnd);
    assert.deepEqual(e.list.map(x => x[1]), ['A', 'E', 'F']);
    assert.deepEqual([e.list[1][3], e.list[2][3]], [undefined, undefined], 'a bad or late start is dropped, the event is kept');
    const m = r.report.map(n => `${n.kind}@${n.line}: ${n.message}`).join('\n');
    assert.match(m, /dropped@3: An event with no case/); assert.match(m, /dropped@4: An event with no activity/);
    assert.match(m, /dropped@5: .*"not a time".*2 times/); assert.equal(r.report.filter(n => n.line === 6).length, 0, 'the second unreadable time is counted in the first note');
    assert.match(m, /dropped@7: A start time after the finish time/); assert.match(m, /dropped@8: A start time that cannot be read \("bogus"\)/);
});

test('CSV: limits of 500 events, 60 cases and 30 activities are applied in file order and reported', async () => {
    let rows = 'case,activity,timestamp\n';
    for (let i = 0; i < 520; i++) rows += `c${i % 10},a${i % 5},2026-03-02T${String(9 + Math.floor(i / 60)).padStart(2, '0')}:${String(i % 60).padStart(2, '0')}\n`;
    const r = fromCsvEvents(rows);
    assert.equal(events(r.sbnd).list.length, 500); assert.match(notes(r, 'dropped').join(), /Events past the limit of 500 are not carried .*20 times/);
    assert.deepEqual(await errors(r.sbnd), []);
    let cases = 'case,activity,timestamp\n';
    for (let i = 0; i < 70; i++) cases += `c${i},a,2026-03-02T09:00\n`;
    const c = fromCsvEvents(cases);
    assert.equal(events(c.sbnd).list.length, 60); assert.match(notes(c, 'dropped').join(), /past the limit of 60 cases .*10 times/);
    let acts = 'case,activity,timestamp\n';
    for (let i = 0; i < 33; i++) acts += `c1,a${i},2026-03-02T09:00\n`;
    const a = fromCsvEvents(acts);
    assert.equal(events(a.sbnd).list.length, 30); assert.match(notes(a, 'dropped').join(), /past the limit of 30 different activities/);
});

test('CSV errors: empty, header only, unclosed quote, garbage; never throws', () => {
    for (const bad of ['', '  \n', 'case,activity,timestamp\n', 'just one column\nabc', '\u0000\u0001\u0002', '"unclosed,field\n1,2,3', ','.repeat(10000), 'case,activity,timestamp\n' + '"'.repeat(999)]) {
        const r = fromCsvEvents(bad); assert.equal(typeof r.sbnd, 'string'); assert.ok(Array.isArray(r.report));
    }
    assert.match(notes(fromCsvEvents('case,activity,timestamp\n')).join(), /header and no events/);
    assert.match(notes(fromCsvEvents('case,activity,timestamp\n1,"a,2026-03-02')).join(), /quoted field is not closed/);
});

const XES = `<?xml version="1.0" encoding="UTF-8"?>
<log xes.version="1.0" xmlns="http://www.xes-standard.org/">
<extension name="Concept" prefix="concept" uri="http://www.xes-standard.org/concept.xesext"/>
<classifier name="Activity" keys="concept:name"/>
<classifier name="Resource" keys="org:resource"/>
<string key="concept:name" value="Claims"/>
<trace><string key="concept:name" value="c1"/>
<event><string key="concept:name" value="Register"/><date key="time:timestamp" value="2026-03-02T09:00:00.000+01:00"/><string key="lifecycle:transition" value="complete"/><string key="org:resource" value="Ann"/></event>
<event><string key="concept:name" value="Assess"/><date key="time:timestamp" value="2026-03-02T09:30:00.000+01:00"/><string key="lifecycle:transition" value="start"/></event>
<event><string key="concept:name" value="Assess"/><date key="time:timestamp" value="2026-03-02T09:40:00.000+01:00"/><string key="lifecycle:transition" value="schedule"/></event>
<event><string key="concept:name" value="Assess"/><date key="time:timestamp" value="2026-03-02T10:15:00.000+01:00"/><string key="lifecycle:transition" value="complete"/><int key="cost" value="3"/></event>
</trace>
<trace>
<event><string key="concept:name" value="Register"/><date key="time:timestamp" value="2026-03-03T09:00:00Z"/></event>
<event><string key="concept:name" value="Pay"/><date key="time:timestamp" value="2026-03-03T09:05:00Z"/><string key="lifecycle:transition" value="start"/></event>
</trace>
<trace><string key="concept:name" value="c1"/><event><string key="concept:name" value="Close"/><date key="time:timestamp" value="2026-03-04T09:00:00Z"/></event></trace>
</log>`;

test('XES: concept:name is case and activity, time:timestamp the finish (UTC), a start event is paired with the next complete of its activity', async () => {
    const r = fromXes(XES);
    assert.ok(r.sbnd, JSON.stringify(r.report)); assert.equal(r.profile, 'process.discovery@1');
    const e = events(r.sbnd);
    assert.equal(e.title, 'Claims');
    assert.deepEqual(e.list, [
        ['c1', 'Register', '2026-03-02T08:00', undefined],
        ['c1', 'Assess', '2026-03-02T09:15', '2026-03-02T08:30'],
        ['trace 2', 'Register', '2026-03-03T09:00', undefined],
        ['c1', 'Close', '2026-03-04T09:00', undefined]]);
    const m = notes(r).join('\n');
    assert.match(m, /classifier "Resource" \(org:resource\) is not used/); assert.match(m, /1 event with the lifecycle transition "schedule" is not carried/);
    assert.match(m, /1 start event with no complete event after it is not carried/); assert.match(m, /1 trace has no concept:name and is called "trace N"/);
    assert.match(m, /1 trace has the same concept:name as an earlier trace/); assert.match(m, /org:resource of 1 event is not carried/); assert.match(m, /Other attributes/);
    assert.deepEqual(await errors(r.sbnd), []);
    assert.deepEqual(await errors(fromXes(XES, {view: 'performance'}).sbnd), []);
});

test('XES errors: bad XML, not XES, no traces, no events, a DOCTYPE with an entity is never loaded; never throws', () => {
    for (const bad of ['', 'plain', '<log><trace></log>', '<a/>', '<log/>', '<log><trace/></log>', '<!DOCTYPE log [<!ENTITY x SYSTEM "file:///etc/passwd">]><log><trace><string key="concept:name" value="&x;"/><event><string key="concept:name" value="A"/><date key="time:timestamp" value="2026-03-02T09:00:00Z"/></event></trace></log>', '<log>' + '<trace>'.repeat(3000)]) {
        const r = fromXes(bad); assert.equal(typeof r.sbnd, 'string'); assert.ok(Array.isArray(r.report));
        assert.ok(!r.sbnd.includes('root:'));
    }
    assert.match(notes(fromXes('<a/>')).join(), /not XES/); assert.match(notes(fromXes('<log/>')).join(), /no <trace>/);
    assert.match(notes(fromXes('<log><trace><event><string key="concept:name" value="A"/></event></trace></log>')).join(), /time of an event|cannot be read/i);
});

const SAMPLE = readFileSync('website/examples/basics/222-process-discovery.sbnd', 'utf8');
const key = list => list.map(x => x.join('|'));

test('export CSV: header case,activity,start,timestamp, one row per event in the order written, quoting; the loss is listed', () => {
    const e = toCsvEvents(SAMPLE);
    assert.equal(e.format, 'csv-events'); assert.equal(e.profile, 'process.discovery@1');
    const lines = e.text.trimEnd().split('\n');
    assert.equal(lines[0], 'case,activity,start,timestamp');
    assert.equal(lines.length, 1 + events(SAMPLE).list.length);
    assert.equal(lines[1], 'W-1001,Receive order,,2026-03-02T09:00');
    assert.match(notes(e).join(), /notes on events or in the drawing not exported/);
    const quoted = toCsvEvents('version sbnd_v1.00\n\nview "V" as process.performance@1\n    element E1 as object\n        with\n            metadata.x_pperformance.kind event\n            metadata.x_pperformance.case "a,1"\n            metadata.x_pperformance.activity "say ""hi"""\n            metadata.x_pperformance.at "2026-03-02T09:00"\n');
    assert.equal(quoted.text, 'case,activity,timestamp\n"a,1","say ""hi""",2026-03-02T09:00\n');
});

test('export: events the profile would not read are left out and reported; other views and no events are explained', () => {
    const sbn = 'version sbnd_v1.00\n\nview "V" as process.discovery@1\n    element E1 as object\n        with\n            metadata.x_pdiscovery.kind event\n            metadata.x_pdiscovery.case 1\n            metadata.x_pdiscovery.activity A\n            metadata.x_pdiscovery.at "2026-03-02T09:00"\n    element E2 as object\n        with\n            metadata.x_pdiscovery.kind event\n            metadata.x_pdiscovery.case 1\n            metadata.x_pdiscovery.activity B\n            metadata.x_pdiscovery.at "yesterday"\n';
    const e = toCsvEvents(sbn);
    assert.equal(e.text, 'case,activity,timestamp\n1,A,2026-03-02T09:00\n');
    assert.match(notes(e, 'dropped').join(), /An event is not exported: The time "yesterday" cannot be read/);
    assert.equal(e.report.find(n => /yesterday/.test(n.message)).line, 10, 'the line of the element in the SBN text');
    for (const bad of ['', 'nonsense ((', 'version sbnd_v1.00\n\nview "V" as chart.basic@1\n', 'version sbnd_v1.00\n\nview "V" as process.discovery@1\n']) { const x = toXes(bad), c = toCsvEvents(bad); assert.equal(x.text, ''); assert.equal(c.text, ''); assert.ok(x.report.length); }
});

test('export XES: log, extensions, globals, classifier, traces in case order; a start time is a start and a complete event', () => {
    const e = toXes(SAMPLE);
    assert.equal(e.format, 'xes');
    assert.match(e.text, /^<\?xml version="1.0" encoding="UTF-8"\?>\n<log xes\.version="1\.0" xes\.features="" xmlns="http:\/\/www\.xes-standard\.org\/">/);
    assert.match(e.text, /<classifier name="Activity" keys="concept:name"\/>/); assert.match(e.text, /<string key="concept:name" value="Online shop: how orders were handled in one week"\/>/);
    assert.match(e.text, /<date key="time:timestamp" value="2026-03-02T09:00:00\.000Z"\/>/);
    const r = fromXes(e.text);
    assert.ok(r.sbnd, JSON.stringify(r.report));
});

test('round trips: CSV, XES and SBN agree on the events; what is lost is what the report said', async () => {
    const sample = events(SAMPLE).list;
    // SBN -> CSV -> SBN
    const viaCsv = events(fromCsvEvents(toCsvEvents(SAMPLE).text, {view: 'performance'}).sbnd).list;
    assert.deepEqual(key(viaCsv), key(sample));
    // SBN -> XES -> SBN: events are the same set; a log is a list of traces, so cases come out grouped and ordered by time within the case
    const viaXes = events(fromXes(toXes(SAMPLE).text, {view: 'performance'}).sbnd).list;
    const sortKey = list => key(list).sort();
    assert.deepEqual(sortKey(viaXes), sortKey(sample));
    // XES -> SBN -> XES -> SBN is stable
    const first = fromXes(XES), again = fromXes(toXes(first.sbnd).text);
    assert.deepEqual(sortKey(events(again.sbnd).list), sortKey(events(first.sbnd).list));
    // CSV -> SBN -> CSV -> SBN is stable
    const c1 = fromCsvEvents(CSV), c2 = fromCsvEvents(toCsvEvents(c1.sbnd).text);
    assert.deepEqual(key(events(c2.sbnd).list), key(events(c1.sbnd).list));
    assert.deepEqual(await errors(again.sbnd), []);
});
