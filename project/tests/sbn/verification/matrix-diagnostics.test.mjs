import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {matrixSource, code, val} from './matrix-fixtures.mjs';

// The verifier (profile rules) and the drawing must agree on what is wrong with a matrix: this runs both on the same source.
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
        await runtime.open(source(text));
        const snapshot = runtime.snapshot(), document = snapshot.normalized.files[0].document;
        const resolve = target => ({values: [...document.definitions, ...document.views].find(r => r.id === target.id) ?? {}, properties: [], diagnostics: []});
        const projected = projectSnapshot(snapshot, {resolve, measure: (value, size) => 0.58 * size * value.length});
        return {items: projected.items, diagnostics: projected.diagnostics};
    } finally { runtime.destroy(); }
}
const codes = (list, severity) => list.filter(d => !severity || d.severity === severity).map(d => d.code);
const RED = '#dc2626';
const outlined = items => items.filter(i => (i.primitives ?? []).some(p => p.kind === 'rect' && p.paint?.stroke === RED));
const texts = item => (item.primitives ?? []).filter(p => p.kind === 'text').flatMap(p => p.runs.map(r => r.text));
const REL = {kind: 'relations', rows: ['Billing', 'Orders'], columns: ['Ledger', 'Stock']};
const both = async spec => { const text = matrixSource(spec); return {text, report: await verify(text), drawn: await draw(text)}; };

test('the three new examples verify without a problem and draw without a diagnostic', async () => {
    for (const name of ['129-matrix-merged-readings', '130-matrix-risk-heatmap', '131-matrix-latest-reading']) {
        const text = readFileSync(`website/examples/basics/${name}.sbnd`, 'utf8');
        const report = await verify(text), drawn = await draw(text);
        assert.equal(report.outcome, 'valid', name + JSON.stringify(report.diagnostics));
        assert.deepEqual(codes(report.diagnostics, 'warning'), [], name);
        assert.deepEqual(drawn.diagnostics, [], name);
        assert.equal(outlined(drawn.items).length, 0, name);
    }
});

test('the duplicates modes: first, last, sum and join verify; error and an unknown mode do not', async () => {
    const cells = [[0, 0, val(2), 'a'], [0, 0, val(5), 'b'], [1, 1, val(4), 'c']];
    for (const mode of ['join', 'first', 'last', 'sum']) {
        const {report, drawn} = await both({...REL, cells, options: {duplicates: mode}});
        assert.equal(report.outcome, 'valid', mode + JSON.stringify(report.diagnostics));
        assert.deepEqual(codes(drawn.diagnostics), [], mode);
    }
    const dup = await both({...REL, cells});
    assert.equal(dup.report.outcome, 'invalid');
    assert.deepEqual(codes(dup.report.diagnostics, 'error'), ['SBN-MATRIX-DUPLICATE']);
    assert.deepEqual(codes(dup.drawn.diagnostics, 'error'), ['SBN-MATRIX-DUPLICATE']);
    assert.equal(outlined(dup.drawn.items).length, 1, 'the cell with two readings is outlined');
    // An unknown mode is refused already when the model is opened (the option is an enumeration), so there is nothing to draw.
    const unknown = await verify(matrixSource({...REL, cells, options: {duplicates: 'average'}}));
    assert.equal(unknown.outcome, 'invalid');
    assert.ok(codes(unknown.diagnostics, 'error').length > 0, JSON.stringify(unknown.diagnostics));
});

test('the strategy matrices and the story map join the notes of a cell without being asked to', async () => {
    const {report, drawn} = await both({kind: 'tows', rows: ['Strengths', 'Weaknesses'], columns: ['Opportunities', 'Threats'], levels: [['strength', 'weakness'], ['opportunity', 'threat']], cells: [[0, 0, val('Use brand'), 'a'], [0, 0, val('Expand'), 'b']]});
    assert.equal(report.outcome, 'valid', JSON.stringify(report.diagnostics));
    assert.deepEqual(drawn.diagnostics, []);
    assert.ok(drawn.items.some(i => texts(i).join(' ') === 'Use brand / Expand'));
});

test('RACI and CRUD cannot merge duplicates: the verifier and the drawing both say so', async () => {
    const raci = {kind: 'raci', rows: ['Draft', 'Review'], columns: ['Ada', 'Grace'], cells: [[0, 0, code('A'), 'a'], [0, 1, code('R'), 'b'], [1, 0, code('A'), 'c'], [1, 1, code('R'), 'd']], options: {value: 'metadata.x_assignment.code', duplicates: 'join'}};
    const {report, drawn} = await both(raci);
    assert.equal(report.outcome, 'invalid');
    assert.ok(codes(report.diagnostics, 'error').includes('SBN-MATRIX-DUPLICATES'));
    assert.deepEqual(drawn.diagnostics.map(d => d.message), ['Responsibility and CRUD cells cannot merge duplicate assignments.']);
});

test('a sum that cannot be made: the verifier rejects it and the drawing shows a dash in an outlined cell', async () => {
    const {report, drawn} = await both({...REL, cells: [[0, 0, val('x'), 'a'], [0, 0, val('y'), 'b']], options: {duplicates: 'sum'}});
    assert.ok(codes(report.diagnostics, 'error').includes('SBN-MATRIX-SUM'), JSON.stringify(report.diagnostics));
    assert.equal(report.outcome, 'invalid');
    assert.ok(drawn.diagnostics.some(d => d.message === 'Summed matrix cells require finite numbers without string coercion.'));
    const cell = outlined(drawn.items);
    assert.equal(cell.length, 1);
    assert.deepEqual(texts(cell[0]), ['—']);
    const ok = await both({...REL, cells: [[0, 0, val(2), 'a'], [0, 0, val(5), 'b']], options: {duplicates: 'sum'}});
    assert.equal(ok.report.outcome, 'valid');
    assert.ok(ok.drawn.items.some(i => texts(i).includes('7')));
});

test('a relation that is ignored is a warning in the verifier and in the drawing, and nothing is outlined', async () => {
    const cells = [[0, 0, val('uses'), 'ok'], [1, 1, val('feeds'), 'swapped', 'reversed']];
    const {report, drawn} = await both({...REL, cells});
    assert.equal(report.outcome, 'valid', 'a warning does not make the model invalid');
    assert.deepEqual(codes(report.diagnostics, 'warning'), ['SBN-MATRIX-RELATION']);
    assert.deepEqual(drawn.diagnostics.map(d => [d.code, d.severity]), [['SBN-MATRIX-RELATION', 'warning']]);
    assert.equal(drawn.diagnostics[0].message, 'Relation swapped is ignored: its first endpoint must be a row and its second a column.');
    assert.equal(outlined(drawn.items).length, 0);
    // One end in the matrix and the other outside it is reported; neither end in the matrix is left out silently.
    const half = await both({...REL, cells: [[0, 0, val('uses'), 'ok'], [1, 1, val('x'), 'half', 'outside']], extra: [['outside', 'Elsewhere']]});
    assert.deepEqual(codes(half.report.diagnostics, 'warning'), ['SBN-MATRIX-RELATION']);
    assert.deepEqual(codes(half.drawn.diagnostics), ['SBN-MATRIX-RELATION']);
    const text = matrixSource({...REL, cells: [[0, 0, val('uses'), 'ok']], extra: [['x1', 'X'], ['x2', 'Y']]}).replace('view "view"', 'relation "stray" as "assoc"\n    with\n        id "stray"\n        endpoints\n            item\n                definition\n                    id "x1"\n            item\n                definition\n                    id "x2"\n\nview "view"');
    assert.deepEqual(codes((await verify(text)).diagnostics, 'warning'), []);
    assert.deepEqual((await draw(text, 'matrix.relations@1')).diagnostics, []);
});

test('a heatmap colour that is not #rgb or #rrggbb is an error in the verifier and replaces the matrix', async () => {
    const heat = colors => ({kind: 'heatmap', rows: ['North'], columns: ['Q1', 'Q2'], cells: [[0, 0, val(1), 'a'], [0, 1, val(4), 'b']], options: {value: 'value', encoding: {mode: 'numeric', colors}}});
    const bad = await both(heat(['red', '#225784']));
    assert.equal(bad.report.outcome, 'invalid');
    assert.ok(codes(bad.report.diagnostics, 'error').includes('SBN-MATRIX-COLORS'), JSON.stringify(bad.report.diagnostics));
    assert.deepEqual(bad.drawn.diagnostics.map(d => d.message), ['Heatmap colors must be #rgb or #rrggbb.']);
    const good = await both(heat(['#fef3c7', '#b45309']));
    assert.equal(good.report.outcome, 'valid', JSON.stringify(good.report.diagnostics));
    assert.deepEqual(good.drawn.diagnostics, []);
    const short = await both(heat(['#fc7', '#b45309']));
    assert.equal(short.report.outcome, 'valid');
});

test('cells that fail are outlined: a RACI code, a CRUD letter, a value outside the domain; a RACI row with two A is only a warning', async () => {
    const raci = {kind: 'raci', rows: ['Draft', 'Review'], columns: ['Ada', 'Grace'], options: {value: 'metadata.x_assignment.code'}};
    const bad = await both({...raci, cells: [[0, 0, code('A'), 'a'], [0, 1, code('X'), 'b'], [1, 0, code('A'), 'c'], [1, 1, code('R'), 'd']]});
    assert.ok(codes(bad.report.diagnostics, 'error').includes('SBN-RACI-CODE'));
    assert.deepEqual(codes(bad.drawn.diagnostics, 'error'), ['SBN-DATA-PROJECTION']);
    assert.equal(outlined(bad.drawn.items).length, 1);
    assert.deepEqual(texts(outlined(bad.drawn.items)[0]), ['X']);
    const twoA = await both({...raci, cells: [[0, 0, code('A'), 'a'], [0, 1, code('A'), 'b'], [1, 0, code('A'), 'c'], [1, 1, code('R'), 'd']]});
    assert.equal(twoA.report.outcome, 'valid', JSON.stringify(twoA.report.diagnostics));
    assert.ok(codes(twoA.report.diagnostics, 'error').length === 0);
    assert.deepEqual(codes(twoA.drawn.diagnostics), ['SBN-RACI-COMPLETE']);
    assert.equal(twoA.drawn.diagnostics[0].severity, 'warning');
    assert.equal(outlined(twoA.drawn.items).length, 0);
    const crud = await both({kind: 'crud', rows: ['Place order'], columns: ['Order'], cells: [[0, 0, code('CC'), 'a']], options: {value: 'metadata.x_assignment.code'}});
    assert.ok(codes(crud.report.diagnostics, 'error').includes('SBN-CRUD-CODE'));
    assert.equal(outlined(crud.drawn.items).length, 1);
    const outside = await both({kind: 'heatmap', rows: ['North', 'South'], columns: ['Q1', 'Q2'], cells: [[0, 0, val(1), 'a'], [0, 1, val(4), 'b'], [1, 0, val(9), 'c']], options: {value: 'value', encoding: {mode: 'numeric', domain: {min: 0, max: 5}}}});
    assert.ok(codes(outside.report.diagnostics, 'error').includes('SBN-MATRIX-VALUE'));
    assert.equal(outlined(outside.drawn.items).length, 1);
});

test('the levels of a strategy matrix are checked by the verifier, not by the drawing', async () => {
    const spec = levels => ({kind: 'bcg', rows: ['High growth', 'Low growth'], columns: ['High share', 'Low share'], levels, cells: [[0, 0, val('Star'), 'a']]});
    const good = await both(spec([['high', 'low'], ['high', 'low']]));
    assert.equal(good.report.outcome, 'valid', JSON.stringify(good.report.diagnostics));
    const bad = await both(spec([['high', 'medium'], ['high', 'low']]));
    assert.ok(codes(bad.report.diagnostics, 'error').includes('SBN-STRATEGY-CATEGORY'), JSON.stringify(bad.report.diagnostics));
    assert.deepEqual(bad.drawn.diagnostics, [], 'the matrix is drawn in the order of rows and columns');
});

test('a matrix cell is as wide as its text, at most 320: the verified example draws narrow cells', async () => {
    const drawn = await draw(readFileSync('website/examples/basics/131-matrix-latest-reading.sbnd', 'utf8'));
    const widths = drawn.items.filter(i => i.target?.id?.startsWith('cell') || i.target?.id?.startsWith('row') || i.target?.id?.startsWith('col')).map(i => Math.round(i.bounds.width));
    assert.ok(widths.length > 0 && widths.every(w => w <= 320), JSON.stringify(widths));
    assert.ok(widths.some(w => w < 160), 'a cell of a short text is narrow: ' + JSON.stringify(widths));
});

test('grid settings of a matrix: the verifier and the drawing agree on what is wrong', async () => {
    const cells = [[0, 0, val('uses'), 'a'], [0, 1, val(3), 'b'], [1, 1, val('feeds'), 'c']], withGrid = grid => both({...REL, cells, options: {grid}});
    const ok = await withGrid({header: {background: '#1e3a8a', font: {color: '#ffffff'}}, stripes: {odd: '#fff', even: '#eee'}, columns: [{index: 1, align: 'right', width: 120}], cells: [{row: 0, column: 0, colspan: 2}], row_header: {width: 100}});
    assert.equal(ok.report.outcome, 'valid', JSON.stringify(ok.report.diagnostics));
    assert.deepEqual(ok.drawn.diagnostics, []);
    const cases = [
        [{column_width: {mode: 'auto', min: 400, max: 100}}, 'SBN-GRID-SIZE', 'A grid size has its minimum above its maximum.'],
        [{columns: [{index: 7, width: 100}]}, 'SBN-GRID-COLUMN', 'A grid column index is beyond the last column.'],
        [{columns: [{field: 'a', width: 100}]}, 'SBN-GRID-COLUMN', 'The columns of a matrix are named by their index.'],
        [{cells: [{row: 0, column: 0, colspan: 2}, {row: 0, column: 1, rowspan: 2}]}, 'SBN-GRID-MERGE', 'Merged cells overlap.'],
        [{cells: [{row: 1, column: 1, colspan: 2}]}, 'SBN-GRID-MERGE', 'A merged cell goes beyond the grid.'],
        [{cells: [{row: 5, column: 0, background: '#fee2e2'}]}, 'SBN-GRID-CELL', 'A grid cell is outside the grid.'],
    ];
    for (const [grid, code, message] of cases) {
        const {report, drawn} = await withGrid(grid);
        assert.ok(codes(report.diagnostics, 'error').includes(code), JSON.stringify(grid) + JSON.stringify(report.diagnostics));
        assert.deepEqual(drawn.diagnostics.map(d => d.message), [message], JSON.stringify(grid));
    }
});
