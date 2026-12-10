import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

// Recomputes the worked examples of standard/presentation/rendering-chart-samples.md from the conformance scenes.
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..');
const dir = path.join(root, 'standard/conformance/scenes');
const load = slug => JSON.parse(readFileSync(path.join(dir, readdirSync(dir).find(f => f.endsWith(`-${slug}.scene.json`))), 'utf8'));
const round = v => Math.round(v * 100) / 100;
const content = scene => scene.items.filter(i => i.layer === 'content');
const marks = scene => content(scene).filter(i => i.target.startsWith('conf::') || (i.target === 'view' && i.primitives[0].kind === 'rect' && i.primitives[0].paint.fill === '#337DB7'));
const texts = item => item.primitives.filter(p => p.kind === 'text').map(p => p.runs[0]);
const message = scene => content(scene)[0].primitives[0].runs[0].text;
const caption = scene => content(scene).filter(i => i.target === 'view').at(-1).primitives[0].runs[0].text;
const axisTexts = (scene, anchor) => texts(content(scene)[0]).filter(r => r.style['text-anchor'] === anchor).map(r => r.text);
const box = i => [round(i.bounds.x), round(i.bounds.y), round(i.bounds.width), round(i.bounds.height)];

test('a histogram with automatic bins', () => {
    const s = load('chart-hist-auto');
    const bars = marks(s);
    assert.deepEqual(bars.map(b => [b.bounds.x, b.bounds.width, b.bounds.height]), [[96, 159, 351], [256, 159, 117], [416, 159, 468], [576, 159, 0], [736, 159, 234]]);
    assert.equal(bars[3].target, 'view');
    assert.deepEqual(axisTexts(s, 'middle').slice(0, 6), ['2', '3.4', '4.8', '6.2', '7.6', '9']);
    assert.equal(texts(content(s)[0]).at(0).text, 'count');
    assert.equal(texts(content(s)[0]).at(-1).text, 'metadata.x_record.value');
    assert.equal(caption(s), 'n=10; 5 equal-width bins; left inclusive, right exclusive except final bin; count.');
});
test('bin_count, domain and step', () => {
    assert.deepEqual(marks(load('chart-hist-count')).map(b => [b.bounds.width, b.bounds.height]), [[199, 351], [199, 468], [199, 117], [199, 234]]);
    const d = load('chart-hist-domain');
    assert.deepEqual(marks(d).map(b => b.bounds.height), [0, 351, 468, 117, 234]);
    assert.deepEqual(axisTexts(d, 'middle').slice(0, 6), ['0', '2', '4', '6', '8', '10']);
    assert.deepEqual(marks(load('chart-hist-step')).map(b => b.bounds.height), [0, 351, 468, 117, 234]);
});
test('normalization changes the axis only', () => {
    assert.equal(axisTexts(load('chart-hist-probability-direct'), 'end').at(-1), '0.4');
    assert.equal(axisTexts(load('chart-hist-density-direct'), 'end').at(-1), '0.22857');
    assert.equal(caption(load('chart-hist-density-direct')), 'n=10; 4 equal-width bins; left inclusive, right exclusive except final bin; density.');
});
test('outside: error, clip, drop', () => {
    assert.equal(message(load('chart-hist-outside-error')), 'A sample is outside the declared histogram domain.');
    assert.deepEqual(marks(load('chart-hist-outside-clip')).map(b => b.bounds.height), [468, 156, 468, 156, 312]);
    assert.deepEqual(marks(load('chart-hist-outside-drop')).map(b => b.bounds.height), [312, 156, 468, 156, 156]);
    assert.match(caption(load('chart-hist-outside-drop')), /^n=8;/);
});
test('x_type defaults to number, and another type is an error; normalize true is probability', () => {
    assert.equal(message(load('chart-hist-category')), 'histogram has an incompatible x-axis type.');
    const t = load('chart-hist-normalize-true');
    assert.equal(texts(content(t)[0])[0].text, 'probability');
    assert.equal(caption(t), 'n=10; 4 equal-width bins; left inclusive, right exclusive except final bin; probability.');
    assert.match(marks(t)[0].description ?? '', /normalization probability|^$/);
});
test('density', () => {
    const s = load('chart-density');
    const item = marks(s)[0];
    assert.equal(item.primitives[0].paint['fill-opacity'], 0.18);
    assert.equal(item.primitives[0].d.split('L').length, 83);
    assert.ok(item.primitives[0].d.endsWith('L896,576L96,576Z'));
    assert.deepEqual(axisTexts(s, 'middle').slice(0, 6), ['-2.2088', '0.87475', '3.9582', '7.0418', '10.125', '13.209']);
    assert.equal(texts(content(s)[0])[0].text, 'Density');
    assert.equal(caption(s), 'Gaussian KDE; n=10; bandwidth 1.4029; area under curve ≈ 1.');
});
test('a Q-Q plot', () => {
    const s = load('chart-qq');
    const dots = content(s).filter(i => i.target.startsWith('conf::'));
    assert.equal(dots.length, 10);
    assert.deepEqual(box(dots[0]), [92, 572, 8, 8]);
    assert.deepEqual(box(dots[9]), [892, 104, 8, 8]);
    const line = content(s).find(i => i.primitives[0].kind === 'path' && i.primitives[0].paint['stroke-dasharray'] === '5 3');
    assert.equal(line.primitives[0].d, 'M167.951,576L896,205.055');
    assert.deepEqual(axisTexts(s, 'middle').slice(0, 6), ['-1.6449', '-0.98691', '-0.32897', '0.32897', '0.98691', '1.6449']);
    assert.equal(caption(s), 'Normal Q–Q: theoretical normal quantiles against sample; quartile reference line; n=10.');
    assert.match(caption(load('chart-qq-unit')), /against sample \(ms\);/);
});
test('quantile dots in lanes', () => {
    const s = load('chart-quantiledot');
    const dots = content(s).filter(i => i.target.startsWith('conf::'));
    assert.equal(dots.length, 10);
    assert.deepEqual(box(dots[0]), [140.43, 562, 14, 14]);
    assert.deepEqual(dots.slice(4, 7).map(d => d.bounds.y), [562, 545.2, 528.4]);
    assert.equal(caption(s), '10 equal-probability quantiles; vertical displacement avoids overlap and has no quantitative meaning.');
    const items = content(s);
    assert.ok(items.findIndex(i => i.target === 'view' && texts(i).some(r => r.text.startsWith('10 equal'))) < items.findIndex(i => i.target.startsWith('conf::')));
    const many = load('chart-quantiledot-many');
    assert.equal(content(many).filter(i => i.target.startsWith('conf::')).length, 20);
    assert.equal(texts(content(many)[0]).at(-1).text, '20 quantiles of ms');
});
test('errors are shown as text', () => {
    for (const [slug, text] of [
        ['chart-hist-one', 'histogram requires at least two observations.'],
        ['chart-hist-list', 'Direct histogram uses equal-width bins; explicit boundaries belong to the histogram transform.'],
        ['chart-hist-y', 'histogram accepts raw x samples without y or series.'],
        ['chart-hist-date', 'Record conf::r1 has an invalid x value; numeric strings are not coerced.'],
        ['chart-density-flat', 'KDE is UNKNOWN for zero-variance samples.'],
        ['chart-qq-flat', 'Normal QQ comparison is UNKNOWN for zero-variance samples.'],
    ]) assert.equal(message(load(slug)), text, slug);
});
