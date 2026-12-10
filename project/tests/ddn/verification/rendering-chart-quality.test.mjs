import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

// Recomputes the worked examples of standard/presentation/rendering-chart-quality.md from the conformance scenes.
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..');
const dir = path.join(root, 'standard/conformance/scenes');
const load = slug => JSON.parse(readFileSync(path.join(dir, readdirSync(dir).find(f => f.endsWith(`-${slug}.scene.json`))), 'utf8'));
const round = v => Math.round(v * 100) / 100;
const content = scene => scene.items.filter(i => i.layer === 'content');
const marks = scene => content(scene).filter(i => i.target.startsWith('conf::'));
const bars = scene => marks(scene).filter(i => i.primitives[0].kind === 'rect');
const texts = item => item.primitives.filter(p => p.kind === 'text').map(p => p.runs[0]);
const message = scene => content(scene)[0].primitives[0].runs[0].text;
const caption = scene => content(scene).at(-1).primitives[0].runs[0].text;
const yLabels = scene => texts(content(scene)[0]).filter(r => r.style['text-anchor'] === 'end').map(r => r.text);
const xLabels = scene => texts(content(scene)[0]).filter(r => r.style['text-anchor'] === 'middle').map(r => r.text);
const box = i => [round(i.bounds.x), round(i.bounds.y), round(i.bounds.width), round(i.bounds.height)];

test('a histogram of explicit bins', () => {
    const s = load('chart-hist');
    assert.deepEqual(bars(s).map(box), [[84, 108, 251.52, 468], [346, 459, 251.52, 117], [608, 225, 251.52, 351]]);
    assert.deepEqual(yLabels(s), ['0', '0.8', '1.6', '2.4', '3.2', '4']);
    assert.deepEqual(xLabels(s), ['0', '2.4', '4.8', '7.2', '9.6', '12']);
    assert.equal(bars(s)[0].primitives[0].paint.fill, '#337DB7');
    assert.equal(caption(s), 'Explicit bins; left inclusive, right exclusive except final upper boundary; count');
});
test('normalization changes the axis, not the bars', () => {
    assert.deepEqual(yLabels(load('chart-hist-probability')).at(-1), '0.5');
    assert.deepEqual(yLabels(load('chart-hist-density')).at(-1), '0.125');
    assert.deepEqual(bars(load('chart-hist-density')).map(box), bars(load('chart-hist')).map(box));
});
test('outside: error, drop, clip', () => {
    assert.equal(message(load('chart-hist-outside')), 'Error: A sample is outside the declared histogram boundaries.');
    assert.deepEqual(bars(load('chart-hist-drop')).map(box), bars(load('chart-hist')).map(box));
    assert.equal(box(bars(load('chart-hist-clip'))[2])[3], 468);
});
test('a Pareto sorts, sums and accumulates', () => {
    const s = load('chart-pareto');
    assert.deepEqual(xLabels(s), ['B', 'A', 'C']);
    const b = marks(s).filter(i => i.primitives[0].kind === 'rect');
    assert.deepEqual(b.map(box), [[110.2, 108, 209.6, 468], [372.2, 342, 209.6, 234], [634.2, 342, 209.6, 234]]);
    assert.deepEqual(b.map(i => i.primitives[0].paint.fill), ['#337DB7', '#34976E', '#AC6538']);
    const dots = marks(s).filter(i => i.primitives[0].kind === 'ellipse');
    assert.deepEqual(dots.map(i => i.primitives[0].paint.fill), ['#dc2626', '#dc2626', '#dc2626']);
    const line = marks(s).find(i => i.primitives[0].kind === 'path' && i.primitives[0].paint.stroke === '#dc2626');
    assert.equal(line.primitives[0].d, 'M215,342L477,225L739,108');
    assert.deepEqual(texts(line).map(r => r.text), ['0%', '25%', '50%', '75%', '100%']);
    assert.equal(texts(line)[0].x, 876);
    assert.equal(caption(s), 'Descending measurements; line shows cumulative percentage.');
});
test('a waterfall', () => {
    const s = load('chart-waterfall');
    const b = bars(s);
    assert.deepEqual(b.map(i => i.primitives[0].paint.fill), ['#34976E', '#34976E', '#AC6538', '#337DB7', '#AC6538', '#8259B1']);
    assert.deepEqual(box(b[0]), [97.1, 264, 104.8, 312]);
    assert.deepEqual(box(b[2]), [359.1, 108, 104.8, 93.6]);
    assert.deepEqual(box(b[3]), [490.1, 201.6, 104.8, 374.4]);
    assert.equal(b[0].primitives[1].d, 'M201.9,264H228.1');
    assert.equal(b[0].primitives[1].paint['stroke-dasharray'], '3 2');
    assert.equal(b[5].primitives.length, 1);
    assert.deepEqual(yLabels(s), ['0', '30', '60', '90', '120', '150']);
    assert.equal(caption(s), 'Running totals; deltas change the total, subtotals and totals summarize it.');
});
test('a waterfall baseline starts the running total', () => {
    const s = load('chart-waterfall-baseline');
    assert.deepEqual(box(bars(s)[0]), [97.1, 254.25, 104.8, 292.5]);
    assert.equal(yLabels(s).at(-1), '160');
});
test('errors are shown as text', () => {
    for (const [slug, text] of [
        ['chart-hist-nobins', 'Error: Histogram transform requires explicit bin boundaries.'],
        ['chart-hist-order', 'Error: Histogram needs 2..101 finite, strictly increasing bin boundaries.'],
        ['chart-pareto-negative', 'Error: Pareto requires nonnegative finite category measurements.'],
        ['chart-waterfall-mismatch', 'Error: Waterfall subtotal/total differs from the running total.'],
        ['chart-waterfall-step', 'Error: Waterfall step values are delta, subtotal or total.'],
        ['chart-waterfall-nostep', 'Waterfall requires a step field binding.'],
        ['chart-waterfall-duplicate', 'Error: Waterfall requires distinct ordered stage labels.'],
        ['chart-quality-series', 'Option series does not apply to bar'],
    ]) assert.equal(message(load(slug)), text, slug);
});
