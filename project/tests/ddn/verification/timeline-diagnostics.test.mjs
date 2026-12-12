import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {timelineSource, D} from './timeline-fixtures.mjs';

// The verifier (profile rules) and the drawing must agree on what is wrong with a timeline: this runs both on the same source.
const output = process.env.DDN_BUILD_ROOT ?? resolve('.work/builds/ddn');
const load = name => import(pathToFileURL(resolve(output, `ddn/packages/${name}/src/index.js`)));
const {createRuntime, createCompleteRuntimeOptions} = await load('runtime');
const {projectSnapshot} = await load('presentation');
const source = text => ({entry: 'main.ddn', files: [{id: 'main.ddn', text, revision: '1', encoding: 'utf-8', writable: true}]});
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
        const text = readFileSync(`website/examples/basics/${name}.ddn`, 'utf8'), r = await verify(text), d = await draw(text);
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
        assert.ok(codes(report.diagnostics, 'error').includes('DDN-TIMELINE-DATE'), start + JSON.stringify(report.diagnostics));
        assert.deepEqual(drawn.diagnostics.map(d => d.severity), ['error'], start);
        assert.match(drawn.diagnostics[0].message, /^Timezone\/date UTC: Timeline dates must be ISO dates or zoned timestamps\.$/, start);
    }
});

test('an end before the start is an error in both', async () => {
    const {report, drawn} = await both({rows: [D('Backwards', '2026-05-10', '2026-05-01')]});
    assert.ok(codes(report.diagnostics, 'error').includes('DDN-TIMELINE-ORDER'));
    assert.deepEqual(drawn.diagnostics.map(d => d.message), ['Timeline end cannot precede start.']);
});

test('an unknown calendar is an error in both', async () => {
    const {report, drawn} = await both({rows: PLAN, options: {calendar: 'lunar'}});
    assert.ok(codes(report.diagnostics, 'error').includes('DDN-TIMELINE-CALENDAR'));
    assert.deepEqual(drawn.diagnostics.map(d => d.message), ['Timeline calendar must be gregorian, fiscal or business.']);
});

test('an unknown zone: the verifier only warns (the host may know it), the drawing refuses', async () => {
    const {report, drawn} = await both({rows: PLAN, options: {timezone: 'Mars/Olympus'}});
    assert.ok(codes(report.diagnostics, 'warning').includes('DDN-TIMEZONE-UNKNOWN'));
    assert.deepEqual(codes(report.diagnostics, 'error'), []);
    assert.equal(drawn.diagnostics[0].severity, 'error');
    assert.match(drawn.diagnostics[0].message, /^Timezone\/date Mars\/Olympus: /);
});

test('holidays and weekdays that are not valid are refused when the file is opened, with the holiday rule in the verifier', async () => {
    const holidays = await both({rows: PLAN, options: {calendar: 'business'}, calendar: {holidays: ['2026-13-45']}});
    assert.ok(codes(holidays.report.diagnostics, 'error').includes('DDN-TIMELINE-HOLIDAYS'));
    assert.equal(holidays.drawn.opened, false);
    const weekdays = await both({rows: PLAN, options: {calendar: 'business'}, calendar: {weekdays: [1, 1, 9]}});
    assert.equal(weekdays.report.outcome, 'invalid');
    assert.equal(weekdays.drawn.opened, false);
    const twice = await both({rows: PLAN, options: {calendar: 'business'}, calendar: {holidays: ['2026-01-12', '2026-01-12']}});
    assert.ok(codes(twice.report.diagnostics, 'error').includes('DDN-TIMELINE-HOLIDAYS'));
});

test('a dependency whose end is not drawn is an error in both; one between drawn rows is valid', async () => {
    const ok = await both({rows: PLAN, links: [[1, 2, 'Design before build']]});
    assert.equal(ok.report.outcome, 'valid', JSON.stringify(ok.report.diagnostics));
    assert.deepEqual(ok.drawn.diagnostics, []);
    assert.equal(ok.drawn.items.filter(i => /^d\d$/.test(i.target?.id ?? '')).length, 1);
    const out = await both({rows: PLAN, links: [[2, 3, 'Build before test']], hidden: 1});
    assert.ok(codes(out.report.diagnostics, 'error').includes('DDN-TIMELINE-DEPENDENCY'));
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
        [{cells: [{row: 0, column: 0, rowspan: 2}]}, 'DDN-GRID-MERGE', 'The rows of a timeline cannot be merged.'],
        [{columns: [{index: 1, width: 100}]}, 'DDN-GRID-COLUMN', 'A grid column index is beyond the last column.'],
        [{columns: [{field: 'label', width: 100}]}, 'DDN-GRID-COLUMN', 'The columns of a timeline are named by their index.'],
        [{cells: [{row: 9, column: 0}]}, undefined, 'A grid cell is outside the grid.'],
        [{column_width: {mode: 'auto', min: 300, max: 100}}, 'DDN-GRID-SIZE', 'A grid size has its minimum above its maximum.'],
    ]) {
        const r = await both({rows: PLAN, options: {grid}});
        if (code) assert.ok(codes(r.report.diagnostics, 'error').includes(code), JSON.stringify(grid) + JSON.stringify(r.report.diagnostics));
        assert.deepEqual(r.drawn.diagnostics.map(d => d.message), [message], JSON.stringify(grid));
    }
});
