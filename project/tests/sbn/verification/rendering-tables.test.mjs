import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';

// Recomputes the worked example of standard/presentation/rendering-tables.md with the reference code.
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..');
const build = process.env.SBN_BUILD ?? path.join(root, '.work/builds/sbn');
const {projectSnapshot, columnPercentages, layoutTable} = await import(pathToFileURL(path.join(build, 'sbn/packages/presentation/src/index.js')));
const snapshot = (definition, appearance = {}) => ({contract: 'sbnd_v1.00', rootFile: 'main.sbnd', revision: {model: '1', sources: {'main.sbnd': '1'}, data: {}}, versions: {api: '1.0', language: 'sbnd_v1.00', defaults: 'sbnd_v1.00', packs: {}}, semanticFingerprint: 't', coverage: {scope: {kind: 'workarea'}, complete: true, checked: [], unavailable: []}, normalized: {version: 'sbnd_v1.00', entry: 'main.sbnd', files: [{location: 'main.sbnd', document: {definitions: [definition], views: [{id: 'view', name: 'V', profile: 'sbn@1', selection: {include: [{id: 'e'}]}}], appearances: [{id: 'a', target: {id: 'e'}, parent: {id: 'view'}, position: {x: 0, y: 0}, ...appearance}]}}]}});
const resolver = input => (target, {appearance} = {}) => {
    const document = input.normalized.files[0].document;
    return {values: [...document.definitions, ...document.views, ...document.appearances].find(r => r.id === (appearance?.id ?? target.id)) ?? {}, properties: [], diagnostics: []};
};
const measure = (text, size) => 0.58 * size * text.length;
const round = v => Math.round(v * 100) / 100;

test('the worked example of the tables chapter', () => {
    const source = snapshot({id: 'e', role: 'table', name: 'Orders', data: {columns: [{id: 'id'}, {id: 'name'}, {id: 'status'}], rows: [['1', 'Ann', 'open'], ['2', 'Bo', 'closed']]}}, {size: {width: 300}});
    const entry = projectSnapshot(source, {resolve: resolver(source), measure}).entries.find(e => e.definition.ref.id === 'e');
    assert.deepEqual([entry.item.bounds.width, round(entry.item.bounds.height)], [300, 155.4]);
    const cells = entry.item.primitives.filter(p => p.kind === 'rect');
    assert.equal(cells.length, 9);
    assert.deepEqual(cells.slice(0, 3).map(c => [c.bounds.x, c.bounds.y, c.bounds.width, round(c.bounds.height)]), [[0, 61, 100, 28.8], [100, 61, 100, 28.8], [200, 61, 100, 28.8]]);
    assert.equal(cells[0].paint.fill, '#eef2f6'); assert.equal(cells[3].paint.fill, 'transparent');
    assert.deepEqual([cells[3].bounds.y, cells[6].bounds.y].map(round), [89.8, 118.6]);
    const texts = entry.item.primitives.filter(p => p.kind === 'text').map(p => p.runs[0]);
    const closed = texts.find(t => t.text === 'closed'), status = texts.find(t => t.text === 'status');
    assert.deepEqual([closed.x, round(closed.y)], [208, 138.6]);
    assert.deepEqual([status.x, status.y, status.style['font-weight']], [208, 81, 600]);
    // The painting order: the body comes before the icon, the label and the title.
    const order = entry.item.primitives.map(p => p.kind === 'text' ? p.runs[0].text : p.kind);
    assert.ok(order.indexOf('closed') < order.indexOf('TBL') && order.indexOf('TBL') < order.indexOf('Orders'));
});

test('column shares follow section 2: automatic columns share the rest, the last takes a shortfall, the largest are cut together', () => {
    assert.deepEqual(columnPercentages([{id: 'a'}, {id: 'b'}, {id: 'c'}]).map(round), [33.33, 33.33, 33.33]);
    assert.deepEqual(columnPercentages([{id: 'a', percentage: 25}, {id: 'b'}, {id: 'c'}]), [25, 37.5, 37.5]);
    assert.deepEqual(columnPercentages([{id: 'a', percentage: 20}, {id: 'b', percentage: 20}]), [20, 80]);
    assert.deepEqual(columnPercentages([{id: 'a', percentage: 70}, {id: 'b', percentage: 70}, {id: 'c', percentage: 10}]), [45, 45, 10]);
});

test('a word is never broken: a column is widened to its longest word, and a table that cannot fit is a placeholder', () => {
    const wide = layoutTable([{id: 'a'}, {id: 'b'}], [['x', 'Internationalization']], 400, (t) => t.length * 10, {header: false});
    assert.ok(wide.widths[1] >= 'Internationalization'.length * 10 + 16 - 1e-6);
    assert.equal(wide.rows[0].cells[1].lines.length, 1);
    assert.equal(layoutTable([{id: 'a', min_chars: 10}], [['x']], 50, t => t.length * 8).fits, false);
});
