import test from 'node:test';
import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';

// The edits of the designer's grid panel (designer/src/grid-edit.ts) are pure; what they write must be what the verifier and the drawing accept.
const output = process.env.SBN_BUILD_ROOT ?? resolve('.work/builds/sbn');
const load = name => import(pathToFileURL(resolve(output, `sbn/packages/${name}/src/index.js`)));
const {createRuntime, createCompleteRuntimeOptions} = await load('runtime');
const {projectSnapshot} = await load('presentation');
const edit = await import(pathToFileURL(resolve(output, 'sbn/packages/designer/src/grid-edit.js')));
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

const ok = result => { assert.ok(!('error' in result), JSON.stringify(result)); return result; };
test('merging records a rectangle on the top left cell and un-merging removes it', () => {
    const merged = ok(edit.mergeCells({}, 0, 1, 2, 2));
    assert.deepEqual(merged, {cells: [{row: 0, column: 1, rowspan: 2, colspan: 2}]});
    assert.deepEqual(edit.merges(merged), [{row: 0, column: 1, rowspan: 2, colspan: 2}]);
    // Any covered place un-merges the whole rectangle; an entry with nothing else in it goes away with it.
    assert.deepEqual(ok(edit.unmergeCells(merged, 1, 2)), {});
    // The style of the top left cell stays when it is un-merged, and a merge keeps the style it finds.
    const styled = {cells: [{row: 0, column: 1, align: 'right'}]};
    const again = ok(edit.mergeCells(styled, 0, 1, 1, 3));
    assert.deepEqual(again.cells, [{row: 0, column: 1, align: 'right', rowspan: 1, colspan: 3}]);
    assert.deepEqual(ok(edit.unmergeCells(again, 0, 1)).cells, [{row: 0, column: 1, align: 'right'}]);
});
test('a merge is refused when it overlaps another, is one cell, or is not whole numbers; nothing else is touched', () => {
    const merged = ok(edit.mergeCells({header: {visible: true}}, 1, 1, 2, 2));
    assert.deepEqual(edit.mergeCells(merged, 2, 2, 2, 2), {error: 'merge.overlap'});
    assert.deepEqual(edit.mergeCells(merged, 0, 0, 2, 2), {error: 'merge.overlap'});
    assert.deepEqual(edit.mergeCells(merged, 0, 0, 1, 1), {error: 'merge.single'});
    assert.deepEqual(edit.mergeCells(merged, -1, 0, 2, 1), {error: 'merge.numbers'});
    assert.deepEqual(edit.mergeCells(merged, 0, 0, 1.5, 1), {error: 'merge.numbers'});
    assert.deepEqual(edit.unmergeCells(merged, 0, 0), {error: 'merge.none'});
    assert.deepEqual(merged.header, {visible: true});
    // Next to a merge is fine.
    ok(edit.mergeCells(merged, 3, 1, 1, 2)); ok(edit.mergeCells(merged, 1, 3, 2, 1));
});
test('columns are added, set, moved and removed in the order of the list; an unset value goes away', () => {
    let grid = edit.addColumn(edit.addColumn({}, {title: 'A'}), {title: 'B'});
    grid = edit.setColumn(grid, 1, 'align', 'right');
    assert.deepEqual(grid.columns, [{title: 'A'}, {title: 'B', align: 'right'}]);
    grid = edit.moveColumn(grid, 1, -1);
    assert.deepEqual(grid.columns.map(c => c.title), ['B', 'A']);
    assert.equal(edit.moveColumn(grid, 0, -1), grid, 'cannot move past the start');
    grid = edit.setColumn(grid, 0, 'align', undefined);
    assert.deepEqual(grid.columns[0], {title: 'B'});
    grid = edit.removeColumn(edit.removeColumn(grid, 0), 0);
    assert.deepEqual(grid, {}, 'no columns left: the key is dropped');
    assert.equal(edit.setColumn({}, 3, 'title', 'x') !== undefined, true);
});
test('nested settings are set and cleared, and empty objects are dropped', () => {
    let grid = edit.setPath({}, ['header', 'font', 'size'], 11);
    assert.deepEqual(grid, {header: {font: {size: 11}}});
    grid = edit.setPath(grid, ['header', 'background'], '#eee');
    assert.deepEqual(grid, {header: {font: {size: 11}, background: '#eee'}});
    grid = edit.setPath(edit.setPath(grid, ['header', 'font', 'size'], undefined), ['header', 'background'], undefined);
    assert.deepEqual(grid, {});
    assert.deepEqual([undefined, 'fill', 120, {mode: 'auto', max: 200}, 'auto'].map(edit.widthMode), ['auto', 'fill', 'fixed', 'custom', 'auto']);
});
test('what the panel writes is what the verifier and the drawing accept: a merge on a record table', async () => {
    const grid = ok(edit.mergeCells({header: {background: '#e0f2fe'}, columns: [{index: 0, title: 'Id'}, {index: 1, title: 'Name'}, {index: 2, title: 'Note'}]}, 0, 1, 2, 2));
    const text = tableSource(grid), report = await verify(text), drawn = await draw(text);
    assert.equal(report.outcome, 'valid', JSON.stringify(report.diagnostics));
    assert.deepEqual(drawn.diagnostics, []);
    // The panel does not know the size of the table; the verifier does, and says so.
    const outside = await verify(tableSource(ok(edit.mergeCells(grid, 0, 3, 1, 5))));
    assert.ok(codes(outside.diagnostics, 'error').includes('SBN-GRID-MERGE'), JSON.stringify(outside.diagnostics));
});

test('the padding of one side: a number or x and y stay what they mean for the other sides; an empty padding goes away', () => {
    assert.deepEqual(edit.SIDES, ['top', 'right', 'bottom', 'left']);
    // A padding of 12 on every side, left changed: the others keep 12 (written as x and y).
    const left = edit.setPaddingSide({padding: 12}, 'left', 30);
    assert.deepEqual(left, {padding: {x: 12, y: 12, left: 30}});
    assert.deepEqual(edit.SIDES.map(s => edit.paddingSide(left, s)), [12, 12, 12, 30]);
    assert.deepEqual(edit.SIDES.map(s => edit.paddingSide({padding: {x: 8, bottom: 2}}, s)), [undefined, 8, 2, 8]);
    assert.equal(edit.paddingSide({}, 'top'), undefined);
    assert.deepEqual(edit.setPaddingSide({padding: {left: 5}}, 'left', undefined), {});
    assert.deepEqual(edit.setPaddingSide({header: {visible: true}}, 'top', 4), {header: {visible: true}, padding: {top: 4}});
});
test('a dash is written whole: one length given writes both, with 6 drawn and 3 left for the one not given; clearing either removes it', () => {
    const path = ['borders', 'dash'];
    const one = edit.setDash({}, path, 0, 2);
    assert.deepEqual(one, {borders: {dash: [2, 3]}});
    const both = edit.setDash(one, path, 1, 8);
    assert.deepEqual([edit.dashPart(both, path, 0), edit.dashPart(both, path, 1)], [2, 8]);
    assert.deepEqual(edit.setDash({borders: {color: '#000', dash: [2, 8]}}, path, 0, undefined), {borders: {color: '#000'}});
    assert.deepEqual(edit.setDash(both, path, 1, undefined), {});
    assert.deepEqual(edit.setDash({}, ['header', 'border', 'dash'], 1, 4), {header: {border: {dash: [6, 4]}}});
});
test('what the panel writes for borders and padding is what the verifier and the drawing accept', async () => {
    let grid = {};
    grid = edit.setPath(grid, ['borders', 'style'], 'dashed'); grid = edit.setPath(grid, ['borders', 'color'], '#1e3a8a');
    grid = edit.setDash(grid, ['borders', 'dash'], 0, 4); grid = edit.setDash(grid, ['borders', 'dash'], 1, 2);
    grid = edit.setPath(grid, ['header', 'border', 'style'], 'dotted');
    for (const [side, value] of [['left', 20], ['top', 6]]) grid = edit.setPaddingSide(grid, side, value);
    const text = tableSource(grid), report = await verify(text), drawn = await draw(text);
    assert.equal(report.outcome, 'valid', JSON.stringify(report.diagnostics));
    assert.deepEqual(drawn.diagnostics, []);
    assert.ok(drawn.items.some(i => JSON.stringify(i).includes('"stroke-dasharray":"4 2"')), 'the outline is dashed with the dash written');
    // A style the schema does not know is refused by the verifier, not drawn.
    const bad = await verify(tableSource({borders: {style: 'wavy'}}));
    assert.notEqual(bad.outcome, 'valid');
});
