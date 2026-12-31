import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {panelSource} from './panel-fixtures.mjs';

// The verifier (profile rules) and the drawing must agree on what is wrong with a panel view: this runs both on the same source.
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
        const resolveRecord = target => ({values: [...(document.definitions ?? []), ...(document.views ?? [])].find(r => r.id === target.id) ?? {}, properties: [], diagnostics: []});
        const projected = projectSnapshot(snapshot, {resolve: resolveRecord, measure: (value, size) => 0.58 * size * value.length});
        return {opened: true, items: projected.items, diagnostics: projected.diagnostics};
    } finally { runtime.destroy(); }
}
const codes = (list, severity) => list.filter(d => !severity || d.severity === severity).map(d => d.code);
const both = async spec => { const text = panelSource(spec); return {text, report: await verify(text), review: await verify(text, 'review'), drawn: await draw(text)}; };
const A = {key: 'a', title: 'A', row: 0, column: 0, items: [{title: 'x', text: 'one'}]}, B = {key: 'b', title: 'B', row: 0, column: 1, items: [{title: 'y'}]};

test('valid grids verify without a problem and draw without a diagnostic; so do the five new examples', async () => {
    const {report, drawn} = await both({list: [A, B], options: {columns: 2}});
    assert.equal(report.outcome, 'valid', JSON.stringify(report.diagnostics));
    assert.deepEqual(drawn.diagnostics, []);
    for (const name of ['140-panels-notes', '141-panels-composed-chart', '142-canvas-pest-notes', '143-venn-three-sets', '144-panels-grid-styled']) {
        const text = readFileSync(`website/examples/basics/${name}.sbnd`, 'utf8'), r = await verify(text), rr = await verify(text, 'review'), d = await draw(text);
        assert.equal(r.outcome, 'valid', name + JSON.stringify(r.diagnostics));
        assert.equal(rr.outcome, 'valid', name + ' at review: ' + JSON.stringify(rr.diagnostics));
        assert.deepEqual(codes(r.diagnostics, 'warning'), [], name);
        assert.deepEqual(d.diagnostics, [], name);
    }
});

test('two panels in one cell, or a panel past the last column, are errors in both', async () => {
    const overlap = await both({list: [A, {...B, column: 0}], options: {columns: 2}});
    assert.ok(codes(overlap.report.diagnostics, 'error').includes('SBN-PANEL-OVERLAP'));
    assert.deepEqual(overlap.drawn.diagnostics.map(d => d.message), ['Panel grid cells overlap.']);
    const outside = await both({list: [{...A, column: 1, colspan: 2}], options: {columns: 2}});
    assert.ok(codes(outside.report.diagnostics, 'error').includes('SBN-PANEL-BOUNDS'));
    assert.deepEqual(outside.drawn.diagnostics.map(d => d.message), ['Panel bounds or spans are outside the declared grid.']);
});

test('the verifier checks that panel ids are unique; the drawing does not look at it', async () => {
    const twice = await both({list: [A, {...B, key: 'a'}], options: {columns: 2}});
    assert.ok(codes(twice.report.diagnostics, 'error').includes('SBN-PANEL-ID'));
    assert.deepEqual(twice.drawn.diagnostics, []);
});

test('a pyramid needs three to five bands in order: the gap is an error in both, two bands only when drawn or reviewed', async () => {
    const band = (i, row = i) => ({key: 'b' + i, title: 'Band ' + i, row, column: 0, items: [{title: 'n' + i}]});
    const ok = await both({profile: 'panels.pyramid@1', list: [band(0), band(1), band(2)], options: {columns: 1}});
    assert.equal(ok.report.outcome, 'valid', JSON.stringify(ok.report.diagnostics));
    assert.deepEqual(ok.drawn.diagnostics, []);
    const gap = await both({profile: 'panels.pyramid@1', list: [band(0), band(1), band(2, 3)], options: {columns: 1}});
    assert.ok(codes(gap.report.diagnostics, 'error').includes('SBN-PYRAMID-BANDS'));
    assert.deepEqual(gap.drawn.diagnostics.map(d => d.message), ['Pyramid requires three to five contiguous one-column bands.']);
    const two = await both({profile: 'panels.pyramid@1', list: [band(0), band(1)], options: {columns: 1}});
    assert.equal(two.report.outcome, 'valid', 'at the semantic level two bands are not an error');
    assert.equal(two.review.outcome, 'incomplete');
    assert.deepEqual(two.drawn.diagnostics.map(d => d.message), ['Pyramid requires three to five contiguous one-column bands.']);
});

test('a canvas that lacks a block: refused by the drawing, and by the verifier at the review level', async () => {
    const {report, review, drawn} = await both({profile: 'canvas.lean@1', list: [{key: 'problem', title: 'Problem', items: [{title: 'a'}]}, {key: 'solution', title: 'Solution', items: [{title: 'b'}]}]});
    assert.equal(report.outcome, 'valid');
    assert.ok(codes(review.diagnostics, 'error').includes('SBN-CANVAS-PANELS'), JSON.stringify(review.diagnostics));
    assert.deepEqual(drawn.diagnostics.map(d => d.message), ['Required canvas panels are missing.']);
    const none = await both({profile: 'canvas.bmc@1'});
    assert.deepEqual(none.drawn.diagnostics, [], 'with no panel the template is drawn');
    assert.notEqual(none.review.outcome, 'valid', 'at the review level the verifier asks for the panels');
});

test('a Venn diagram: a member whose sets are not those that hold it is an error in both', async () => {
    const grace = {shared: 'grace', title: 'Grace', sets: ['a', 'b']};
    const ok = await both({profile: 'panels.venn@1', options: {columns: 2}, list: [{key: 'a', title: 'A', row: 0, column: 0, items: [grace]}, {key: 'b', title: 'B', row: 0, column: 1, items: [grace]}]});
    assert.equal(ok.report.outcome, 'valid', JSON.stringify(ok.report.diagnostics));
    assert.deepEqual(ok.drawn.diagnostics, []);
    const unknown = await both({profile: 'panels.venn@1', options: {columns: 2}, list: [{key: 'a', title: 'A', row: 0, column: 0, items: [{title: 'Ada', sets: ['a', 'z']}]}, {key: 'b', title: 'B', row: 0, column: 1, items: [{title: 'Ed', sets: ['b']}]}]});
    assert.ok(codes(unknown.report.diagnostics, 'error').includes('SBN-VENN-MEMBERSHIP'));
    assert.deepEqual(unknown.drawn.diagnostics.map(d => d.message), ['Venn member declares an unknown set.']);
    const four = await both({profile: 'panels.venn@1', options: {columns: 4}, list: ['a', 'b', 'c', 'd'].map((k, i) => ({key: k, title: k, row: 0, column: i, items: [{title: 'm' + k, sets: [k]}]}))});
    assert.ok(codes(four.report.diagnostics, 'error').includes('SBN-VENN-SETS'));
    assert.deepEqual(four.drawn.diagnostics.map(d => d.message), ['Venn requires two or three set panels.']);
});

test('a journey: an emotion outside 1 to 5 is an error in both; the grid is drawn', async () => {
    const phases = ['order', 'ship'], grid = phases.flatMap((slug, c) => ['phase', 'actions', 'touchpoints', 'opportunities'].map((prefix, r) => ({key: prefix + '-' + slug, title: prefix + ' ' + slug, row: r, column: c, items: prefix === 'phase' ? [] : [{title: prefix}]})));
    const emotions = value => ({key: 'emotions', title: 'Emotions', row: 4, column: 0, colspan: 2, items: [{title: 'm1', record: {phase: 'order', value: 4}}, {title: 'm2', record: {phase: 'ship', value}}]});
    const ok = await both({profile: 'panels.journey@1', options: {columns: 2}, list: [...grid, emotions(2)]});
    assert.equal(ok.report.outcome, 'valid', JSON.stringify(ok.report.diagnostics));
    assert.deepEqual(ok.drawn.diagnostics, []);
    const bad = await both({profile: 'panels.journey@1', options: {columns: 2}, list: [...grid, emotions(9)]});
    assert.ok(codes(bad.report.diagnostics, 'error').includes('SBN-JOURNEY-EMOTION'));
    assert.deepEqual(bad.drawn.diagnostics.map(d => d.message), ['Journey emotions require one supplied 1..5 value for each phase.']);
    assert.equal(bad.drawn.items.filter(i => /^p\d+$/.test(i.target?.id ?? '')).length, 9, 'the nine panels of the grid are drawn');
});

test('only a composed panel view may hold another view', async () => {
    const child = {profile: 'chart.basic@1', title: 'C', projection: {options: {records: [{id: 'q1'}], mark: 'bar', x: 'metadata.x_record.label', y: 'metadata.x_record.value'}}}, more = [{id: 'q1', title: 'Mon', record: {label: 'Mon', value: 3}}];
    const composed = await both({profile: 'panels.composed@1', list: [{key: 'c', title: 'Chart', view: true}], child, more});
    assert.equal(composed.report.outcome, 'valid', JSON.stringify(composed.report.diagnostics));
    assert.deepEqual(composed.drawn.diagnostics, []);
    const basic = await both({profile: 'panels.basic@1', list: [{key: 'c', title: 'Chart', view: true}], child, more});
    assert.deepEqual(basic.drawn.diagnostics.map(d => d.message), ['Only one child-view level is permitted in composed panels.']);
});

test('grid settings that are wrong are errors in both, with the same meaning', async () => {
    const withGrid = grid => both({list: [A, B], options: {columns: 2, grid}});
    const ok = await withGrid({column_width: {mode: 'auto', min: 60, max: 200}, header: {background: '#1e3a8a', font: {size: 16, color: '#ffffff'}}, stripes: {odd: '#ffffff', even: '#f1f5f9'}, columns: [{index: 1, align: 'right'}], cells: [{id: 'a', valign: 'middle'}]});
    assert.equal(ok.report.outcome, 'valid', JSON.stringify(ok.report.diagnostics));
    assert.deepEqual(ok.drawn.diagnostics, []);
    const cases = [
        [{column_width: {mode: 'auto', min: 400, max: 100}}, 'SBN-GRID-SIZE', 'A grid size has its minimum above its maximum.'],
        [{column_width: {mode: 'fixed', value: 0}}, 'SBN-GRID-SIZE', 'A fixed grid size needs a positive value.'],
        [{columns: [{index: 5, width: 100}]}, 'SBN-GRID-COLUMN', 'A grid column index is beyond the last column.'],
        [{columns: [{index: 0, width: 100}, {index: 0, width: 120}]}, 'SBN-GRID-COLUMN', 'A grid column needs a distinct index from 0.'],
        [{rows: [{index: 0, height: 100}, {index: 0, height: 120}]}, 'SBN-GRID-ROW', 'A grid row needs a distinct index from 0.'],
        [{cells: [{id: 'nowhere', background: '#fee2e2'}]}, 'SBN-GRID-CELL', 'A grid cell names a panel that is not in the grid.'],
        [{cells: [{id: 'a'}, {id: 'a'}]}, 'SBN-GRID-CELL', 'A grid cell needs a distinct id.'],
    ];
    for (const [grid, code, message] of cases) {
        const {report, drawn} = await withGrid(grid);
        assert.ok(codes(report.diagnostics, 'error').includes(code), JSON.stringify(grid) + JSON.stringify(report.diagnostics));
        assert.deepEqual(drawn.diagnostics.map(d => d.message), [message], JSON.stringify(grid));
    }
    // A colour that is not a colour, or a value of the wrong type, is refused when the file is opened.
    const colour = await withGrid({stripes: {odd: 'red'}});
    assert.equal(colour.report.outcome, 'invalid');
    assert.equal(colour.drawn.opened, false);
    const wrong = await withGrid({wrap: 'yes'});
    assert.equal(wrong.drawn.opened, false);
});

test('the grid does not touch the pyramid or the Venn diagram: they keep their own layouts', async () => {
    const band = i => ({key: 'b' + i, title: 'Band ' + i, row: i, column: 0, items: [{title: 'n' + i}]});
    const {report, drawn} = await both({profile: 'panels.pyramid@1', list: [band(0), band(1), band(2)], options: {columns: 1, grid: {header: {background: '#1e3a8a'}}}});
    assert.equal(report.outcome, 'valid', JSON.stringify(report.diagnostics));
    assert.deepEqual(drawn.diagnostics, []);
});
