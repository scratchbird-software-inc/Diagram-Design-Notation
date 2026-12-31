import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {timelineSource, D} from './timeline-fixtures.mjs';

// The verifier (profile rules) and the drawing must agree on what is wrong with a timeline: this runs both on the same source.
const output = process.env.SBN_BUILD_ROOT ?? resolve('.work/builds/sbn');
const load = name => import(pathToFileURL(resolve(output, `sbn/packages/${name}/src/index.js`)));
const {createRuntime, createCompleteRuntimeOptions} = await load('runtime');
const {projectSnapshot} = await load('presentation');
const source = text => ({entry: 'main.sbnd', files: [{id: 'main.sbnd', text, revision: '1', encoding: 'utf-8', writable: true}]});
async function verify(text, level = 'semantic') {
    const runtime = createRuntime(createCompleteRuntimeOptions());
    try { return await runtime.verifier.verifySources(source(text), {scope: {kind: 'workarea'}, purpose: 'design', level}); } finally { runtime.destroy(); }
}
async function draw(text) {
    const runtime = createRuntime(createCompleteRuntimeOptions());
    try {
        const opened = await runtime.open(source(text));
        if (!opened.snapshot) return {opened: false, items: [], diagnostics: []};
        const snapshot = runtime.snapshot(), document = snapshot.normalized.files[0].document;
        const resolveRecord = target => ({values: [...document.definitions, ...document.views].find(r => r.id === target.id) ?? {}, properties: [], diagnostics: []});
        const projected = projectSnapshot(snapshot, {resolve: resolveRecord, measure: (value, size) => 0.58 * size * value.length});
        return {opened: true, items: projected.items, diagnostics: projected.diagnostics};
    } finally { runtime.destroy(); }
}
const codes = (list, severity) => list.filter(d => !severity || d.severity === severity).map(d => d.code);
const both = async spec => { const text = timelineSource(spec); return {text, report: await verify(text), drawn: await draw(text)}; };
const PLAN = [D('Design', '2026-01-05', '2026-01-16'), D('Build', '2026-01-12', '2026-02-13')];

test('a valid timeline verifies without a problem and draws without a diagnostic; so do the four new examples', async () => {
    const {report, drawn} = await both({rows: PLAN});
    assert.equal(report.outcome, 'valid', JSON.stringify(report.diagnostics));
    assert.deepEqual(drawn.diagnostics, []);
    for (const name of ['132-timeline-releases', '133-timeline-zones', '134-timeline-business', '135-timeline-fiscal']) {
        const text = readFileSync(`website/examples/basics/${name}.sbnd`, 'utf8'), r = await verify(text), d = await draw(text);
        assert.equal(r.outcome, 'valid', name + JSON.stringify(r.diagnostics));
        assert.deepEqual(codes(r.diagnostics, 'warning'), [], name);
        assert.deepEqual(d.diagnostics, [], name);
    }
});

test('a milestone (no end, or an end of null) is valid in both', async () => {
    const {report, drawn} = await both({rows: [{label: 'Launch', start: '2026-01-05'}, {label: 'Freeze', start: '2026-01-06', end: null}]});
    assert.equal(report.outcome, 'valid', JSON.stringify(report.diagnostics));
    assert.deepEqual(drawn.diagnostics, []);
});

test('a date that is not an ISO date or a zoned timestamp is an error in both', async () => {
    for (const start of ['next week', '2026-02-30', '2026-01-05T09:00:00']) {
        const {report, drawn} = await both({rows: [D('A', start, '2026-03-01T00:00:00Z')]});
        assert.ok(codes(report.diagnostics, 'error').includes('SBN-TIMELINE-DATE'), start + JSON.stringify(report.diagnostics));
        assert.deepEqual(drawn.diagnostics.map(d => d.severity), ['error'], start);
        assert.match(drawn.diagnostics[0].message, /^Timezone\/date UTC: Timeline dates must be ISO dates or zoned timestamps\.$/, start);
    }
});

test('an end before the start is an error in both', async () => {
    const {report, drawn} = await both({rows: [D('Backwards', '2026-05-10', '2026-05-01')]});
    assert.ok(codes(report.diagnostics, 'error').includes('SBN-TIMELINE-ORDER'));
    assert.deepEqual(drawn.diagnostics.map(d => d.message), ['Timeline end cannot precede start.']);
});

test('an unknown calendar is an error in both', async () => {
    const {report, drawn} = await both({rows: PLAN, options: {calendar: 'lunar'}});
    assert.ok(codes(report.diagnostics, 'error').includes('SBN-TIMELINE-CALENDAR'));
    assert.deepEqual(drawn.diagnostics.map(d => d.message), ['Timeline calendar must be gregorian, fiscal or business.']);
});

test('an unknown zone: the verifier only warns (the host may know it), the drawing refuses', async () => {
    const {report, drawn} = await both({rows: PLAN, options: {timezone: 'Mars/Olympus'}});
    assert.ok(codes(report.diagnostics, 'warning').includes('SBN-TIMEZONE-UNKNOWN'));
    assert.deepEqual(codes(report.diagnostics, 'error'), []);
    assert.equal(drawn.diagnostics[0].severity, 'error');
    assert.match(drawn.diagnostics[0].message, /^Timezone\/date Mars\/Olympus: /);
});

test('holidays and weekdays that are not valid are refused when the file is opened, with the holiday rule in the verifier', async () => {
    const holidays = await both({rows: PLAN, options: {calendar: 'business'}, calendar: {holidays: ['2026-13-45']}});
    assert.ok(codes(holidays.report.diagnostics, 'error').includes('SBN-TIMELINE-HOLIDAYS'));
    assert.equal(holidays.drawn.opened, false);
    const weekdays = await both({rows: PLAN, options: {calendar: 'business'}, calendar: {weekdays: [1, 1, 9]}});
    assert.equal(weekdays.report.outcome, 'invalid');
    assert.equal(weekdays.drawn.opened, false);
    const twice = await both({rows: PLAN, options: {calendar: 'business'}, calendar: {holidays: ['2026-01-12', '2026-01-12']}});
    assert.ok(codes(twice.report.diagnostics, 'error').includes('SBN-TIMELINE-HOLIDAYS'));
});

test('a dependency whose end is not drawn is an error in both; one between drawn rows is valid', async () => {
    const ok = await both({rows: PLAN, links: [[1, 2, 'Design before build']]});
    assert.equal(ok.report.outcome, 'valid', JSON.stringify(ok.report.diagnostics));
    assert.deepEqual(ok.drawn.diagnostics, []);
    assert.equal(ok.drawn.items.filter(i => /^d\d$/.test(i.target?.id ?? '')).length, 1);
    const out = await both({rows: PLAN, links: [[2, 3, 'Build before test']], hidden: 1});
    assert.ok(codes(out.report.diagnostics, 'error').includes('SBN-TIMELINE-DEPENDENCY'));
    assert.deepEqual(out.drawn.diagnostics.map(d => d.message), ['Timeline dependency endpoints must identify one unambiguous displayed record each.']);
    assert.equal(out.drawn.items.filter(i => /^d\d$/.test(i.target?.id ?? '')).length, 0);
});

test('fiscal and business calendars and the fiscal start verify', async () => {
    for (const options of [{calendar: 'fiscal'}, {calendar: 'fiscal', fiscal_year_start: 7}, {calendar: 'business'}, {timezone: 'America/New_York'}]) {
        const {report, drawn} = await both({rows: PLAN, options});
        assert.equal(report.outcome, 'valid', JSON.stringify(options) + JSON.stringify(report.diagnostics));
        assert.deepEqual(drawn.diagnostics, [], JSON.stringify(options));
    }
    const bad = await both({rows: PLAN, options: {calendar: 'fiscal', fiscal_year_start: 13}});
    assert.equal(bad.report.outcome, 'invalid');
    assert.equal(bad.drawn.opened, false);
});

test('the grid settings of the label column: the verifier and the drawing find the same faults, and a good grid is accepted', async () => {
    const ok = await both({rows: PLAN, options: {grid: {stripes: {odd: '#f8fafc'}, header: {visible: true}, columns: [{index: 0, title: 'TASK', width: 140}], cells: [{row: 0, column: 0, align: 'right'}]}}});
    assert.equal(ok.report.outcome, 'valid', JSON.stringify(ok.report.diagnostics));
    assert.deepEqual(ok.drawn.diagnostics, []);
    for (const [grid, code, message] of [
        [{cells: [{row: 0, column: 0, rowspan: 2}]}, 'SBN-GRID-MERGE', 'The rows of a timeline cannot be merged.'],
        [{columns: [{index: 1, width: 100}]}, 'SBN-GRID-COLUMN', 'A grid column index is beyond the last column.'],
        [{columns: [{field: 'label', width: 100}]}, 'SBN-GRID-COLUMN', 'The columns of a timeline are named by their index.'],
        [{cells: [{row: 9, column: 0}]}, undefined, 'A grid cell is outside the grid.'],
        [{column_width: {mode: 'auto', min: 300, max: 100}}, 'SBN-GRID-SIZE', 'A grid size has its minimum above its maximum.'],
    ]) {
        const r = await both({rows: PLAN, options: {grid}});
        if (code) assert.ok(codes(r.report.diagnostics, 'error').includes(code), JSON.stringify(grid) + JSON.stringify(r.report.diagnostics));
        assert.deepEqual(r.drawn.diagnostics.map(d => d.message), [message], JSON.stringify(grid));
    }
});

const GANTT = [
    {id: 'g', label: 'Group', start: '2026-01-05', end: '2026-01-30'},
    {id: 'a', label: 'First', start: '2026-01-05', end: '2026-01-16', parent: 'g', progress: 50},
    {id: 'b', label: 'Second', start: '2026-01-12', end: '2026-01-30', parent: 'g', progress: 10},
];
const gantt = (rows, grid = {hierarchy: {parent: 'parent'}, columns: [{field: 'label', kind: 'hierarchy'}, {field: 'progress', kind: 'progress_ring', title: 'Progress'}]}, options = {}) => both({profile: 'timeline.gantt@1', rows, options: {progress: 'progress', grid, ...options}});
test('a gantt chart: the verifier and the drawing accept a tree, and find the same faults', async () => {
    const ok = await gantt(GANTT);
    assert.equal(ok.report.outcome, 'valid', JSON.stringify(ok.report.diagnostics));
    assert.deepEqual(ok.drawn.diagnostics, []);
    const parent = await gantt([{...GANTT[0]}, {...GANTT[1], parent: 'nowhere'}]);
    assert.ok(codes(parent.report.diagnostics, 'error').includes('SBN-TIMELINE-PARENT'), JSON.stringify(parent.report.diagnostics));
    assert.deepEqual(parent.drawn.diagnostics.map(d => d.message), ['A timeline parent is not one of the records.']);
    const cycle = await gantt([{...GANTT[0], parent: 'a'}, {...GANTT[1]}]);
    assert.ok(codes(cycle.report.diagnostics, 'error').includes('SBN-TIMELINE-CYCLE'));
    assert.deepEqual(cycle.drawn.diagnostics.map(d => d.message), ['Timeline parents form a cycle.']);
    const self = await gantt([{...GANTT[0], parent: 'g'}]);
    assert.ok(codes(self.report.diagnostics, 'error').includes('SBN-TIMELINE-PARENT'), 'a record cannot be its own parent');
    // A progress outside 0..100 is a warning (the drawing clamps it); a field that is not a number is one too.
    const range = await gantt([GANTT[0], {...GANTT[1], progress: 140}, {...GANTT[2], progress: 'half'}]);
    assert.equal(range.report.outcome, 'valid');
    assert.equal(codes(range.report.diagnostics, 'warning').filter(c => c === 'SBN-TIMELINE-PROGRESS').length, 2);
    // A hierarchy without its parent field, and a column kind that is not one of the four.
    const bare = await gantt(GANTT, {hierarchy: {}});
    assert.equal(bare.report.outcome, 'invalid');
});
test('a column kind and a hierarchy belong to the gantt chart alone', async () => {
    for (const grid of [{columns: [{index: 0, kind: 'hierarchy'}]}, {hierarchy: {parent: 'parent'}}]) {
        const r = await both({rows: PLAN, options: {grid}});
        assert.ok(codes(r.report.diagnostics, 'error').includes('SBN-GRID-COLUMN'), JSON.stringify(grid));
        assert.deepEqual(r.drawn.diagnostics.map(d => d.message), ['A column kind and a hierarchy belong to timeline.gantt@1.']);
    }
    // `progress` and `bar` are options of the gantt chart too.
    const basic = await both({rows: PLAN, options: {progress: 'progress'}});
    assert.equal(basic.report.outcome, 'invalid');
});

test('the scale and the declared today belong to the gantt chart; a bad today is found by both', async () => {
    const ok = await gantt(GANTT, {hierarchy: {parent: 'parent'}}, {scale: 'week', today: '2026-01-14'});
    assert.equal(ok.report.outcome, 'valid', JSON.stringify(ok.report.diagnostics));
    const zoned = await gantt(GANTT, {hierarchy: {parent: 'parent'}}, {today: '2026-01-14T09:00:00+01:00'});
    assert.equal(zoned.report.outcome, 'valid');
    const bad = await gantt(GANTT, {hierarchy: {parent: 'parent'}}, {today: 'tomorrow'});
    assert.ok(codes(bad.report.diagnostics, 'error').includes('SBN-TIMELINE-TODAY'), JSON.stringify(bad.report.diagnostics));
    assert.deepEqual(bad.drawn.diagnostics.map(d => d.message), ['The today date must be an ISO date or a zoned timestamp.']);
    const sunday = await gantt(GANTT, {hierarchy: {parent: 'parent'}}, {week_start: 'sunday'});
    assert.equal(sunday.report.outcome, 'valid');
    assert.equal((await gantt(GANTT, {hierarchy: {parent: 'parent'}}, {week_start: 'someday'})).report.outcome, 'invalid');
    const scale = await gantt(GANTT, {hierarchy: {parent: 'parent'}}, {scale: 'fortnight'});
    assert.equal(scale.report.outcome, 'invalid');
    for (const options of [{scale: 'week'}, {today: '2026-01-14'}, {week_start: 'sunday'}]) assert.equal((await both({rows: PLAN, options})).report.outcome, 'invalid', JSON.stringify(options) + ' on timeline.basic@1');
});

test('a group may be written with no dates; a task may not (14.14): the verifier and the drawing agree', async () => {
    const undated = [{id: 'g', label: 'Group'}, {...GANTT[1]}, {...GANTT[2]}];
    const ok = await gantt(undated);
    assert.equal(ok.report.outcome, 'valid', JSON.stringify(ok.report.diagnostics));
    assert.deepEqual(ok.drawn.diagnostics, []);
    const nested = await gantt([{id: 'top', label: 'Top'}, {id: 'g', label: 'Group', parent: 'top'}, {...GANTT[1]}, {...GANTT[2]}]);
    assert.equal(nested.report.outcome, 'valid', JSON.stringify(nested.report.diagnostics));
    assert.deepEqual(nested.drawn.diagnostics, []);
    const task = await gantt([{id: 'g', label: 'Group'}, {id: 'a', label: 'No start', end: '2026-01-16', parent: 'g'}, {...GANTT[2]}]);
    assert.ok(codes(task.report.diagnostics, 'error').includes('SBN-TIMELINE-DATE'), JSON.stringify(task.report.diagnostics));
    const off = await gantt(undated, {hierarchy: {parent: 'parent', summary: false}});
    assert.ok(codes(off.report.diagnostics, 'error').includes('SBN-TIMELINE-DATE'), 'with summary off a record with children is a task and needs dates');
});
