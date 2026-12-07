// Box mode, named shapes, "in the style of" another role, and the no-text rule (standard/codex/SYMBOL-PRESENTATION.md).
import test from 'node:test';
import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {sourceSet} from './fixtures.mjs';
const output = process.env.DDN_BUILD_ROOT ?? resolve('.work/builds/ddn');
const load = name => import(pathToFileURL(resolve(output, `ddn/packages/${name}/src/index.js`)));
const {createRuntime, createCompleteRuntimeOptions, verifyText} = await load('runtime');
const {projectSnapshot} = await load('presentation');
const {resolveProperties} = await load('defaults');

const SHAPES = ['rectangle', 'rounded', 'ellipse', 'circle', 'diamond', 'hexagon', 'parallelogram', 'trapezoid', 'cylinder', 'document', 'triangle', 'cloud', 'actor'];
/** A pinned element at (x, y) of the given size, with the given extra property lines (already indented under `with`). */
const element = (id, title, props, at = [20, 20], size = [160, 90]) => `    element "${id}" as object${title === undefined ? '' : ` : "${title}"`}
        with
${props.map(p => '            ' + p).join('\n')}${props.length ? '\n' : ''}            position
                x ${at[0]}
                y ${at[1]}
${size ? `            size\n                width ${size[0]}\n                height ${size[1]}\n` : ''}            pinned true
`;
const file = body => `version ddn-next-1\n\nview "V" as ddn@1\n    with\n        layout\n            algorithm "manual"\n${body}`;
async function project(body) {
    const runtime = createRuntime(createCompleteRuntimeOptions());
    try {
        const opened = await runtime.open(sourceSet(file(body)));
        assert.ok(opened.snapshot, JSON.stringify(opened.diagnostics));
        const projection = projectSnapshot(opened.snapshot, {resolve: (target, context) => resolveProperties(opened.snapshot, target, context)});
        // Elements get generated ids, so an element is found by what a screen reader would say: its title, or its name when the title is empty.
        const item = label => projection.items.find(i => i.accessible?.label === label && i.layer !== 'frames');
        const texts = label => (item(label)?.primitives ?? []).filter(p => p.kind === 'text').flatMap(p => p.runs.map(r => r.text));
        return {projection, item, texts, diagnostics: projection.diagnostics ?? []};
    } finally { runtime.destroy?.(); }
}

test('every named shape draws at exactly its size, with no card chrome, and its label inside', async () => {
    const {item, texts} = await project(SHAPES.map((s, i) => element('s' + i, s + ' shape', [`symbol.shape "${s}"`], [20 + (i % 5) * 190, 20 + Math.floor(i / 5) * 130])).join(''));
    SHAPES.forEach((s, i) => {
        const label = s + ' shape', it = item(label);
        assert.ok(it, s);
        assert.deepEqual([it.hitTargets[0].bounds.width, it.hitTargets[0].bounds.height], [160, 90], s + ' hit bounds are its size');
        assert.ok(it.primitives.some(p => p.kind === 'path' || p.kind === 'ellipse' || p.kind === 'rect'), s + ' has an outline');
        assert.ok(!texts(label).includes('OBJ'), s + ' has no card type badge');
        if (s !== 'actor') assert.ok(texts(label).join(' ').toLowerCase().includes(s.slice(0, 4)), s + ' shows its label');
    });
    assert.equal(item('actor shape').primitives.filter(p => p.kind === 'path').length >= 4, true, 'an actor is a figure of lines');
});

test('small boxes are exactly the size asked: down to 16 x 16, and 120 x 60 by default', async () => {
    const {item} = await project(element('tiny', 'x', ['symbol.mode "box"'], [20, 20], [16, 16]) + element('dflt', 'Default', ['symbol.mode "box"'], [60, 20], null));
    const size = label => { const b = item(label).hitTargets[0].bounds; return [b.width, b.height]; };
    assert.deepEqual(size('x'), [16, 16]);
    assert.deepEqual(size('Default'), [120, 60]);
});

test('the label is fitted: shrunk to fit, wrapped, drawn below when nothing fits, hidden by symbol.label none; an empty title draws no text; no title draws the name', async () => {
    const {item, texts} = await project(
        element('wrap', 'Circle shape', ['symbol.shape "circle"']) +
        element('small', 'A longer label here', ['symbol.mode "box"'], [220, 20], [80, 40]) +
        element('nofit', 'This label cannot possibly fit', ['symbol.mode "box"'], [340, 20], [20, 14]) +
        element('none', 'Hidden', ['symbol.mode "box"', 'symbol.label "none"'], [420, 20], [100, 40]) +
        element('empty', '', ['symbol.mode "box"'], [20, 160], [100, 40]) +
        element('untitled', undefined, ['symbol.mode "box"'], [160, 160], [100, 40]));
    assert.deepEqual(texts('Circle shape'), ['Circle', 'shape'], 'wrapped in the circle');
    assert.ok(texts('A longer label here').length >= 2, 'wrapped in a small box');
    const fontOf = label => item(label).primitives.find(p => p.kind === 'text').runs[0].style['font-size'];
    assert.ok(fontOf('A longer label here') < 16 && fontOf('A longer label here') >= 8, 'shrunk to fit, not below text.min_font');
    assert.ok(item('This label cannot possibly fit').bounds.height > item('This label cannot possibly fit').hitTargets[0].bounds.height, 'drawn below the box when nothing fits');
    assert.deepEqual(texts('Hidden'), []);
    assert.deepEqual(texts('empty'), [], 'an empty title draws no text');
    assert.deepEqual(texts('untitled'), ['untitled'], 'the name is drawn only when no title is given');
});

test('symbol.like draws the glyph of another role at the box size; unknown roles and a clash with symbol.shape are reported', async () => {
    const {item, texts, diagnostics} = await project(
        element('decide', 'Decide?', ['symbol.like "flow.decision"']) +
        element('odd', 'Odd', ['symbol.like "no.such.role"'], [220, 20]) +
        element('both', 'Both', ['symbol.like "flow.decision"', 'symbol.shape "circle"'], [420, 20]));
    assert.ok(item('Decide?').primitives.some(p => p.kind === 'path' && /^M[\d.]+,[\d.]+L/.test(p.d)), 'a diamond polygon');
    assert.ok(texts('Decide?').includes('Decide?'));
    const codes = diagnostics.map(d => d.code);
    assert.ok(codes.includes('symbol-like-unknown') && codes.includes('symbol-like-and-shape'), codes.join());
    assert.deepEqual([item('Odd').hitTargets[0].bounds.width, item('Odd').hitTargets[0].bounds.height], [160, 90], 'an unknown role is drawn as a rectangle');
});

test('the verifier accepts the shape names and the box mode and rejects an unknown shape', async () => {
    const ok = await verifyText(file(element('a', 'A', ['symbol.shape "hexagon"', 'symbol.mode "box"', 'symbol.like "flow.decision"'])), {level: 'review'});
    assert.deepEqual(ok.diagnostics.filter(d => d.severity === 'error').map(d => d.message), []);
    const bad = await verifyText(file(element('a', 'A', ['symbol.shape "blob"'])), {level: 'structural'});
    assert.ok(bad.diagnostics.some(d => d.severity === 'error'), 'blob is not a shape');
});

test('an element drawn as a card also honours the no-text rule: an empty title draws no title text', async () => {
    const {texts} = await project(element('c1', '', [], [20, 20], [248, 100]) + element('c2', 'Shown', [], [320, 20], [248, 100]));
    assert.ok(!texts('c1').includes('c1'), 'the name is not drawn for an empty title');
    assert.ok(texts('Shown').includes('Shown'));
});
