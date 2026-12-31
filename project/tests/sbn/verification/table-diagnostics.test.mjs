import test from 'node:test';
import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';

// The verifier (profile rules) and the drawing must agree on what is wrong with the grid of a record table: this runs both on the same source.
const output = process.env.SBN_BUILD_ROOT ?? resolve('.work/builds/sbn');
const load = name => import(pathToFileURL(resolve(output, `sbn/packages/${name}/src/index.js`)));
const {createRuntime, createCompleteRuntimeOptions} = await load('runtime');
const {projectSnapshot} = await load('presentation');
const quote = value => JSON.stringify(value), pad = n => '    '.repeat(n);
function emit(key, value, indent, lines) {
    if (value === undefined) return;
    if (Array.isArray(value)) { lines.push(pad(indent) + key); for (const item of value) emit('item', item, indent + 1, lines); }
    else if (value !== null && typeof value === 'object') { lines.push(pad(indent) + key); for (const [k, v] of Object.entries(value)) emit(k, v, indent + 1, lines); }
    else lines.push(pad(indent) + key + ' ' + (typeof value === 'string' ? quote(value) : String(value)));
}
const COLUMNS = [{id: 'id', label: 'Id'}, {id: 'name', label: 'Name'}, {id: 'note', label: 'Note'}], ROWS = [['1', 'Ada', 'First program'], ['2', 'Grace', 'First compiler'], ['3', 'Edsger', 'Shortest paths']];
function tableSource(grid) {
    const lines = ['version sbnd_v1.00', '', 'element "d1" as "dataset"', '    with', '        id "d1"', '        title "Data"'];
    emit('data', {columns: COLUMNS, rows: ROWS}, 2, lines);
    lines.push('', 'view "view" as "table.records@1"', '    with', '        id "view"', '        title "Table"', '        selection', '            include empty list');
    emit('projection', {options: {records: [{id: 'd1'}], ...(grid ? {grid} : {})}}, 2, lines);
    lines.push('        background', '            color "#ffffff"', '');
    return lines.join('\n');
}
const source = text => ({entry: 'main.sbnd', files: [{id: 'main.sbnd', text, revision: '1', encoding: 'utf-8', writable: true}]});
async function verify(text) { const r = createRuntime(createCompleteRuntimeOptions()); try { return await r.verifier.verifySources(source(text), {scope: {kind: 'workarea'}, purpose: 'design', level: 'semantic'}); } finally { r.destroy(); } }
async function draw(text) {
    const runtime = createRuntime(createCompleteRuntimeOptions());
    try {
        const opened = await runtime.open(source(text));
        if (!opened.snapshot) return {opened: false, diagnostics: [], items: []};
        const snapshot = runtime.snapshot(), document = snapshot.normalized.files[0].document;
        const p = projectSnapshot(snapshot, {resolve: target => ({values: [...(document.definitions ?? []), ...(document.views ?? [])].find(r => r.id === target.id) ?? {}, properties: [], diagnostics: []}), measure: (value, size) => 0.58 * size * value.length});
        return {opened: true, diagnostics: p.diagnostics, items: p.items};
    } finally { runtime.destroy(); }
}
const codes = (list, severity) => list.filter(d => !severity || d.severity === severity).map(d => d.code);
const both = async grid => { const text = tableSource(grid); return {report: await verify(text), drawn: await draw(text)}; };

test('a table with no grid, and one with grid settings, verify and draw without a diagnostic', async () => {
    for (const grid of [undefined, {header: {background: '#1e3a8a', font: {color: '#ffffff'}, align: 'center'}, stripes: {odd: '#ffffff', even: '#f1f5f9'}, columns: [{field: 'id', width: 60, align: 'right'}, {field: 'note', width: {mode: 'fill'}}], width: 'fill', cells: [{row: 0, column: 1, colspan: 2}]}]) {
        const {report, drawn} = await both(grid);
        assert.equal(report.outcome, 'valid', JSON.stringify(report.diagnostics));
        assert.deepEqual(drawn.diagnostics, [], JSON.stringify(grid));
    }
});

test('the grid rules of a table: the verifier and the drawing agree', async () => {
    const cases = [
        [{column_width: {mode: 'auto', min: 400, max: 100}}, 'SBN-GRID-SIZE', 'A grid size has its minimum above its maximum.'],
        [{columns: [{field: 'id', width: 100}, {field: 'id', width: 120}]}, 'SBN-GRID-COLUMN', 'A grid column needs a distinct field.'],
        [{columns: [{index: 1, width: 100}, {index: 1, width: 120}]}, 'SBN-GRID-COLUMN', 'A grid column needs a distinct index from 0.'],
        [{cells: [{row: 0, column: 0, colspan: 2}, {row: 0, column: 1, rowspan: 2}]}, 'SBN-GRID-MERGE', 'Merged cells overlap.'],
        [{cells: [{row: 0, column: 0}, {row: 0, column: 0, background: '#eee'}]}, 'SBN-GRID-CELL', 'A grid cell needs a distinct id.'],
    ];
    for (const [grid, code, message] of cases) {
        const {report, drawn} = await both(grid);
        assert.ok(codes(report.diagnostics, 'error').includes(code), JSON.stringify(grid) + JSON.stringify(report.diagnostics));
        assert.deepEqual(drawn.diagnostics.map(d => d.message), [message], JSON.stringify(grid));
    }
});

test('a field that is not a column, and a merge beyond the rows, are found by both (the verifier reads the columns and the rows of the data)', async () => {
    const field = await both({columns: [{field: 'nowhere', width: 100}]});
    assert.ok(codes(field.report.diagnostics, 'error').includes('SBN-GRID-COLUMN'), JSON.stringify(field.report.diagnostics));
    assert.deepEqual(field.drawn.diagnostics.map(d => d.message), ['A grid column names a field that is not a column of the table.']);
    const beyond = await both({cells: [{row: 2, column: 0, rowspan: 3}]});
    assert.ok(codes(beyond.report.diagnostics, 'error').includes('SBN-GRID-MERGE'));
    assert.deepEqual(beyond.drawn.diagnostics.map(d => d.message), ['A merged cell goes beyond the grid.']);
});
