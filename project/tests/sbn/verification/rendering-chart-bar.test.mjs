import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

// Recomputes the worked examples of standard/presentation/rendering-chart-bar.md and rendering-chart-common.md from the conformance scenes.
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..');
const dir = path.join(root, 'standard/conformance/scenes');
const load = slug => JSON.parse(readFileSync(path.join(dir, readdirSync(dir).find(f => f.endsWith(`-${slug}.scene.json`))), 'utf8'));
const round = v => Math.round(v * 100) / 100;
const bars = (scene, id) => scene.items.filter(i => i.target === 'conf::' + id && i.primitives.some(p => p.kind === 'rect'));
const rect = (scene, id) => { const b = bars(scene, id)[0].primitives.find(p => p.kind === 'rect'); return [b.bounds.x, b.bounds.y, b.bounds.width, b.bounds.height].map(round); };
const axes = scene => scene.items.find(i => i.target === 'view' && i.layer === 'content' && i.primitives.some(p => p.kind === 'text' && p.runs[0].style['text-anchor'] === 'end'));
const texts = (item, anchor) => item.primitives.filter(p => p.kind === 'text' && (anchor === undefined || p.runs[0].style['text-anchor'] === anchor)).map(p => p.runs[0].text);
const message = scene => scene.items.find(i => i.target === 'view' && i.layer === 'content').primitives[0].runs[0];

test('the view is 960 by 710 and the plot is 800 by 468 at (96, 108)', () => {
    const s = load('chart-bar');
    assert.deepEqual(s.items[0].bounds, {x: 0, y: 0, width: 960, height: 710});
    const a = axes(s);
    assert.ok(a.primitives.some(p => p.kind === 'path' && p.d === 'M96,108V576H896'));
    assert.deepEqual(texts(a, 'end'), ['0', '1.4', '2.8', '4.2', '5.6', '7']);
    assert.deepEqual(texts(a, 'middle'), ['Mon', 'Tue', 'Wed']);
});
test('three bars', () => {
    const s = load('chart-bar');
    assert.deepEqual(rect(s, 'r1'), [122.67, 375.43, 212.33, 200.57]);
    assert.deepEqual(rect(s, 'r2'), [389.33, 108, 212.33, 468]);
    assert.deepEqual(['r1', 'r2', 'r3'].map(id => bars(s, id)[0].primitives[0].paint.fill), ['#337DB7', '#34976E', '#AC6538']);
});
test('a unit titles the y axis, else the binding does', () => {
    assert.equal(texts(axes(load('chart-bar-unit')))[0], 'ms');
    assert.equal(texts(axes(load('chart-bar')))[0], 'value');
});
test('a negative value hangs below zero', () => {
    const s = load('chart-bar-negative');
    assert.deepEqual(texts(axes(s), 'end'), ['-2', '-0.6', '0.8', '2.2', '3.6', '5']);
    assert.deepEqual(rect(s, 'r2'), [389.33, 442.29, 212.33, 133.71]);
});
test('one bar fills its band, and all zero has a domain of 0 to 1', () => {
    assert.deepEqual(rect(load('chart-bar-one'), 'r1'), [176, 108, 639, 468]);
    const z = load('chart-bar-zero');
    assert.deepEqual(texts(axes(z), 'end'), ['0', '0.2', '0.4', '0.6', '0.8', '1']);
    assert.deepEqual(rect(z, 'r1'), [136, 576, 319, 0]);
});
test('grouped bars share the band', () => {
    const s = load('chart-bar-group');
    assert.deepEqual(rect(s, 'r1'), [136, 342, 159, 234]);
    assert.deepEqual(rect(s, 'r2'), [296, 264, 159, 312]);
});
test('stacked bars rest on the running total', () => {
    const s = load('chart-bar-stack');
    assert.deepEqual(texts(axes(s), 'end'), ['0', '1.6', '3.2', '4.8', '6.4', '8']);
    assert.deepEqual(rect(s, 'r1'), [136, 400.5, 319, 175.5]);
    assert.deepEqual(rect(s, 'r2'), [136, 166.5, 319, 234]);
});
test('percent bars are 100 tall', () => {
    const s = load('chart-bar-percent');
    assert.deepEqual(texts(axes(s), 'end'), ['0', '20', '40', '60', '80', '100']);
    assert.deepEqual(rect(s, 'r1'), [136, 225, 319, 351]);
    assert.deepEqual(rect(s, 'r2'), [136, 108, 319, 117]);
});
test('a stack with a missing series is an error unless series_missing is zero', () => {
    assert.equal(message(load('chart-bar-stack-gap')).text, 'Stacks require complete data or explicit zero-filled series.');
    assert.deepEqual(rect(load('chart-bar-stack-zero'), 'r3'), [536, 174.86, 319, 401.14]);
});
test('top-k keeps the largest and groups the rest', () => {
    const s = load('chart-bar-topk');
    assert.deepEqual(texts(axes(s), 'middle'), ['B', 'A', 'Others']);
    assert.equal(bars(s, 'r4')[0].primitives[0].paint.fill, '#C6D5E6');
    const caption = s.items.find(i => i.primitives.some(p => p.kind === 'text' && p.runs[0].text.startsWith('Top 2')));
    assert.deepEqual([caption.primitives[0].runs[0].x, caption.primitives[0].runs[0].y], [48, 638]);
});
test('duplicates are an error until they are aggregated', () => {
    assert.equal(message(load('chart-bar-duplicate')).text, 'Duplicate coordinates require an applicable explicit aggregation.');
    assert.deepEqual(texts(axes(load('chart-bar-sum')), 'end'), ['0', '1.4', '2.8', '4.2', '5.6', '7']);
    assert.deepEqual(rect(load('chart-bar-sum'), 'r1'), [136, 108, 319, 468]);
    assert.deepEqual(rect(load('chart-bar-count'), 'r3'), [536, 342, 319, 234]);
});
test('an error interval', () => {
    const s = load('chart-bar-error');
    const interval = s.items.find(i => i.target === 'conf::r2' && i.primitives.some(p => p.kind === 'path'));
    assert.equal(interval.primitives[0].d, 'M696,225V108M692,225h8M692,108h8');
});
test('order sorts the records', () => {
    assert.deepEqual(texts(axes(load('chart-bar-order')), 'middle'), ['A', 'C', 'B']);
});
test('a gap keeps its category, skip drops it, a missing value is an error', () => {
    const gap = load('chart-bar-gap');
    assert.deepEqual(texts(axes(gap), 'middle'), ['Mon', 'Tue', 'Wed']);
    assert.deepEqual(gap.items.find(i => i.target === 'conf::r2').bounds, {x: 472, y: 598, width: 48, height: 18});
    assert.deepEqual(texts(axes(load('chart-bar-skip')), 'middle'), ['Mon', 'Wed']);
    assert.match(message(load('chart-bar-missing')).text, /^Record conf::r2 has no value for y \(field metadata\.x_record\.value\)\.$/);
    assert.equal(message(load('chart-bar-nobinding')).text, 'Choose the required x and y channel bindings.');
});
test('log transforms the values', () => {
    const s = load('chart-bar-log');
    assert.deepEqual(rect(s, 'r1'), [122.67, 576, 212.33, 0]);
    assert.deepEqual(rect(s, 'r2'), [389.33, 342, 212.33, 234]);
});
test('width and height set the plot, and the view follows', () => {
    const s = load('chart-bar-width');
    assert.deepEqual(s.items[0].bounds, {x: 0, y: 0, width: 564, height: 420});
    assert.ok(axes(s).primitives.some(p => p.kind === 'path' && p.d === 'M96,108V286H500'));
});

test('gridlines are 1 wide and a zero line is drawn when the domain has both signs', () => {
    const paths = scene => axes(scene).primitives.filter(p => p.kind === 'path');
    const plain = paths(load('chart-bar'));
    assert.equal(plain.length, 7);
    assert.deepEqual(plain.slice(1).map(p => p.paint['stroke-width']), [1, 1, 1, 1, 1, 1]);
    for (const slug of ['chart-bar-negative', 'chart-line-negative']) {
        const n = paths(load(slug));
        assert.equal(n.length, 8, slug);
        assert.deepEqual([n[7].d, n[7].paint.stroke, n[7].paint['stroke-width']], ['M96,442.286H896', '#64748b', 1.5], slug);
    }
});

test('an error interval is centred on its own bar in a grouped chart', () => {
    const s = load('chart-bar-error-group');
    const lines = s.items.filter(i => i.layer === 'content' && i.target.startsWith('conf::') && i.primitives[0].kind === 'path' && i.primitives[0].paint.stroke === '#334155');
    assert.deepEqual(lines.map(i => i.primitives[0].d.split('V')[0]), ['M216,442.286', 'M376,375.429', 'M616,241.714', 'M776,509.143']);
});
