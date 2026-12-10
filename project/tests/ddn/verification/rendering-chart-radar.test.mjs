import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

// Recomputes the worked examples of standard/presentation/rendering-chart-radar.md from the conformance scenes.
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..');
const dir = path.join(root, 'standard/conformance/scenes');
const load = slug => JSON.parse(readFileSync(path.join(dir, readdirSync(dir).find(f => f.endsWith(`-${slug}.scene.json`))), 'utf8'));
const content = scene => scene.items.filter(i => i.layer === 'content');
const marks = scene => content(scene).filter(i => i.target.startsWith('conf::'));
const views = scene => content(scene).filter(i => i.target === 'view');
const texts = item => item.primitives.filter(p => p.kind === 'text').map(p => p.runs[0]);
const paths = item => item.primitives.filter(p => p.kind === 'path');
const dots = item => item.primitives.filter(p => p.kind === 'ellipse');
const message = scene => content(scene)[0].primitives[0].runs[0].text;
const caption = scene => views(scene).at(-1).primitives[0].runs[0].text;

test('a radar: rings, axes and closed polygons', () => {
    const s = load('chart-radar');
    const v = views(s);
    const rings = v.filter(i => paths(i)[0]?.paint.stroke === '#D9E3EF');
    assert.equal(rings.length, 4);
    assert.equal(paths(rings[0])[0].d, 'M496,292.86L538.556,366.57L453.444,366.57Z');
    assert.deepEqual([texts(rings[0])[0].text, texts(rings[0])[0].x, texts(rings[0])[0].y], ['2', 502, 292.86]);
    assert.deepEqual(rings.map(r => texts(r)[0].text), ['2', '4', '6', '8']);
    const spokes = v.filter(i => paths(i)[0]?.paint.stroke === '#cbd5e1');
    assert.deepEqual(spokes.map(i => texts(i)[0].text), ['Speed', 'Power', 'Range']);
    assert.equal(paths(spokes[1])[0].d, 'M496,342L666.226,440.28');
    const [a, b] = marks(s);
    assert.equal(paths(a)[0].d, 'M496,243.72L666.226,440.28L368.331,415.71Z');
    assert.equal(paths(a)[0].paint['fill-opacity'], 0.12);
    assert.equal(paths(a)[0].paint.fill, '#337DB7');
    assert.equal(dots(a).length, 3);
    assert.equal(paths(b)[0].paint.stroke, '#34976E');
    assert.equal(caption(s), 'Shared radial scale: 0–8.');
});
test('a radar without a series, and with a unit', () => {
    const s = load('chart-radar-single');
    assert.equal(texts(views(s)[0])[0].text, 'value');
    assert.equal(paths(marks(s)[0])[0].d, 'M496,243.72L692.56,342L496,489.42L446.86,342Z');
    assert.equal(caption(load('chart-radar-unit')), 'Shared radial scale: 0–8 pts.');
});
test('a series lacking an axis is not drawn on a radar', () => {
    assert.equal(marks(load('chart-radar-absent')).length, 1);
});
test('parallel coordinates: axes at equal spacing, each with its own scale', () => {
    const s = load('chart-parallel');
    const axes = views(s).filter(i => paths(i)[0]?.paint.stroke === '#cbd5e1');
    assert.deepEqual(axes.map(i => paths(i)[0].d), ['M96,576L96,108', 'M496,576L496,108', 'M896,576L896,108']);
    assert.deepEqual(texts(axes[0]).map(r => [r.text, r.x, r.y]), [['Speed', 96, 102], ['7', 102, 122], ['4', 102, 572]]);
    const [a, b] = marks(s);
    assert.equal(paths(a)[0].d, 'M96,576L496,108L896,108');
    assert.equal(paths(a)[0].paint.fill, 'none');
    assert.equal(paths(b)[0].d, 'M96,108L496,576L896,576');
    assert.equal(caption(s), 'Each axis is normalized independently; constant or missing values are UNKNOWN at mid-height.');
});
test('a constant or missing axis is at mid-height', () => {
    const f = load('chart-parallel-flat');
    assert.deepEqual(marks(f).map(i => paths(i)[0].d), ['M96,576L896,342', 'M96,108L896,342']);
    const axis = views(f).filter(i => paths(i)[0]?.paint.stroke === '#cbd5e1')[1];
    assert.deepEqual(texts(axis).map(r => r.text), ['Power', '5.5', '4.5']);
    assert.deepEqual(marks(load('chart-parallel-absent')).map(i => paths(i)[0].d), ['M96,576L496,108L896,342', 'M96,108L496,576L896,342']);
});
test('candles: wicks and bodies', () => {
    const s = load('chart-candle');
    const [mon, tue, wed] = marks(s);
    assert.equal(paths(mon)[0].d, 'M229.333,186V576');
    assert.equal(paths(mon)[0].paint.stroke, '#34976E');
    const body = mon.primitives.find(p => p.kind === 'rect');
    assert.deepEqual([body.bounds.y, body.bounds.height, body.paint.fill, body.paint.stroke], [264, 234, '#34976E', '#cbd5e1']);
    assert.equal(Math.round(body.bounds.x * 100) / 100, 170.67);
    assert.equal(Math.round(body.bounds.width * 100) / 100, 117.33);
    assert.equal(tue.primitives.find(p => p.kind === 'rect').paint.fill, '#AC6538');
    assert.deepEqual([paths(wed)[0].d, wed.primitives.find(p => p.kind === 'rect').bounds.height], ['M762.667,342V342', 1]);
    const ticks = texts(views(s)[0]).filter(r => r.style['text-anchor'] === 'end').map(r => r.text);
    assert.deepEqual(ticks, ['9', '10.2', '11.4', '12.6', '13.8', '15']);
    assert.match(caption(s), /^OHLC: bodies span open to close/);
});
test('candles take other fields and dates', () => {
    assert.deepEqual(marks(load('chart-candle-fields')).map(i => paths(i)[0].d), marks(load('chart-candle')).map(i => paths(i)[0].d));
    const labels = texts(views(load('chart-candle-date'))[0]).filter(r => r.style['text-anchor'] === 'middle').map(r => r.text);
    assert.deepEqual(labels, ['2026-03-01', '2026-03-02', '2026-03-03']);
});
test('errors are shown as text', () => {
    for (const [slug, text] of [
        ['chart-radar-two', 'Axes and series must have unique samples and stay within the axis bound.'],
        ['chart-radar-negative', 'Radar values must be nonnegative.'],
        ['chart-parallel-noseries', 'parallelcoords requires a series binding.'],
        ['chart-candle-invalid', 'OHLC values must be finite and enclosed by low/high.'],
        ['chart-candle-number', 'Candlestick x must be category or UTC date.'],
        ['chart-candle-duplicate', 'Duplicate coordinates require an applicable explicit aggregation.'],
    ]) assert.equal(message(load(slug)), text, slug);
});

test('a candlestick y axis is titled with the unit, or nothing', () => {
    const title = slug => texts(views(load(slug))[0])[0].text;
    assert.equal(title('chart-candle-unit'), 'USD');
    assert.equal(title('chart-candle'), '');
});

test('a radar caption names an omitted series, and unknown parallel points are hollow', () => {
    assert.equal(caption(load('chart-radar-absent')), 'Shared radial scale: 0–8. Omitted: B (no value for Range).');
    const flat = marks(load('chart-parallel-flat'));
    assert.deepEqual(dots(flat[0]).map(p => [p.paint.fill, p.paint.stroke]), [['#337DB7', '#fff'], ['#fff', '#337DB7']]);
    assert.deepEqual(dots(flat[1]).map(p => [p.paint.fill, p.paint.stroke]), [['#34976E', '#fff'], ['#fff', '#34976E']]);
    const absent = marks(load('chart-parallel-absent'));
    assert.deepEqual(dots(absent[1]).map(p => p.paint.fill), ['#34976E', '#34976E', '#fff']);
});
