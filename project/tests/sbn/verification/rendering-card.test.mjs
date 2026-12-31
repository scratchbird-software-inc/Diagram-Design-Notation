import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';

// Recomputes the worked example of standard/presentation/rendering-card.md with the reference code.
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..');
const build = process.env.SBN_BUILD ?? path.join(root, '.work/builds/sbn');
const {projectSnapshot} = await import(pathToFileURL(path.join(build, 'sbn/packages/presentation/src/index.js')));
const snapshot = (definition, appearance = {}) => ({contract: 'sbnd_v1.00', rootFile: 'main.sbnd', revision: {model: '1', sources: {'main.sbnd': '1'}, data: {}}, versions: {api: '1.0', language: 'sbnd_v1.00', defaults: 'sbnd_v1.00', packs: {}}, semanticFingerprint: 't', coverage: {scope: {kind: 'workarea'}, complete: true, checked: [], unavailable: []}, normalized: {version: 'sbnd_v1.00', entry: 'main.sbnd', files: [{location: 'main.sbnd', document: {definitions: [definition], views: [{id: 'view', name: 'V', profile: 'sbn@1', selection: {include: [{id: 'e'}]}}], appearances: [{id: 'a', target: {id: 'e'}, parent: {id: 'view'}, position: {x: 0, y: 0}, ...appearance}]}}]}});
const resolver = input => (target, {appearance} = {}) => {
    const document = input.normalized.files[0].document;
    return {values: [...document.definitions, ...document.views, ...document.appearances].find(r => r.id === (appearance?.id ?? target.id)) ?? {}, properties: [], diagnostics: []};
};
const measure = (text, size) => 0.58 * size * text.length;

test('the worked example of the card chapter', () => {
    const source = snapshot({id: 'e', role: 'table', name: 'Orders'});
    const entry = projectSnapshot(source, {resolve: resolver(source), measure}).entries.find(e => e.definition.ref.id === 'e');
    const {bounds, primitives} = entry.item;
    assert.deepEqual([bounds.width, bounds.height], [248, 100]);
    const outline = primitives[0];
    assert.equal(outline.kind, 'path');
    assert.equal(outline.d, 'M5,0H243Q248,0 248,5V95Q248,100 243,100H5Q0,100 0,95V5Q0,0 5,0Z');
    assert.equal(outline.paint['stroke-width'], 1.2);
    const texts = primitives.filter(p => p.kind === 'text').map(p => p.runs[0]);
    const code = texts.find(t => t.text === 'TBL'), title = texts.find(t => t.text === 'Orders');
    assert.deepEqual([code.x, code.y, code.style['font-size'], code.style['font-weight']], [14, 48, 10.5, 700]);
    assert.deepEqual([title.x, Math.round(title.y * 10) / 10, title.style['font-size'], title.style['font-weight']], [46, 30.8, 16, 600]);
    const dot = primitives.find(p => p.kind === 'ellipse');
    assert.deepEqual(dot.bounds, {x: 231, y: 9, width: 7, height: 7});
    assert.equal(dot.paint.fill, '#d97706');
});

test('the header grows with the type column and a declared width is used as given', () => {
    const source = snapshot({id: 'e', role: 'table', name: 'Orders'}, {size: {width: 300, height: 120}});
    const entry = projectSnapshot(source, {resolve: resolver(source), measure}).entries.find(e => e.definition.ref.id === 'e');
    assert.deepEqual([entry.item.bounds.width, entry.item.bounds.height], [300, 120]);
    const title = entry.item.primitives.filter(p => p.kind === 'text').map(p => p.runs[0]).find(t => t.text === 'Orders');
    assert.equal(title.x, 46);
});

test('a title is measured in the weight it is drawn in (600), so bold text that does not fit wraps', () => {
    // A measurement that makes weight 600 text 10 percent wider than weight 400.
    const weighted = (text, size, font, weight = 400) => 0.58 * size * text.length * (weight >= 600 ? 1.1 : 1);
    const lines = title => {
        const source = snapshot({id: 'e', role: 'table', name: title});
        const entry = projectSnapshot(source, {resolve: resolver(source), measure: weighted}).entries.find(e => e.definition.ref.id === 'e');
        return entry.item.primitives.filter(p => p.kind === 'text').map(p => p.runs[0]).filter(t => t.style['font-weight'] === 600).map(t => t.text);
    };
    // 31 characters: 288 wide at weight 400 and 316 at weight 600; the card is at its widest (360), so the title has room for 300.
    assert.deepEqual(lines('AAAA BBBB CCCC DDDD EEEE FFFF G'), ['AAAA BBBB CCCC DDDD EEEE FFFF', 'G']);
    assert.deepEqual(lines('AAAA BBBB CCC'), ['AAAA BBBB CCC']);
});
