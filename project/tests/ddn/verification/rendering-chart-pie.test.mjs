import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

// Recomputes the worked examples of standard/presentation/rendering-chart-pie.md from the conformance scenes.
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..');
const dir = path.join(root, 'standard/conformance/scenes');
const load = slug => JSON.parse(readFileSync(path.join(dir, readdirSync(dir).find(f => f.endsWith(`-${slug}.scene.json`))), 'utf8'));
const round = v => Math.round(v * 1000) / 1000;
const content = scene => scene.items.filter(i => i.layer === 'content');
const marks = scene => content(scene).filter(i => i.target.startsWith('conf::'));
const named = (scene, name) => content(scene).find(i => i.target === 'view' && i.primitives.some(p => p.kind === 'rect'));
const texts = item => item.primitives.filter(p => p.kind === 'text').map(p => p.runs[0]);
const message = scene => content(scene)[0].primitives[0].runs[0].text;
const caption = scene => content(scene).filter(i => i.target === 'view').at(-1).primitives[0].runs[0].text;

test('a pie: clockwise from the top, labels at 0.72 of the radius', () => {
    const s = load('chart-pie');
    const [a, b, c] = marks(s);
    assert.equal(a.primitives[0].d, 'M376,108A234,234 0 0 1 598.547,414.31L376,342Z');
    assert.equal(c.primitives[0].d, 'M376,576A234,234 0 0 1 376,108L376,342Z');
    assert.deepEqual(a.bounds, {x: 142, y: 108, width: 468, height: 468});
    assert.deepEqual(b.bounds, a.bounds);
    assert.deepEqual(a.primitives[0].paint, {fill: '#337DB7', stroke: '#fff', 'stroke-width': 1.5});
    const [t] = texts(a);
    assert.deepEqual([t.text, round(t.x), round(t.y), t.style['text-anchor']], ['30%', 512.303, 242.97, 'middle']);
    assert.equal(caption(s), 'Shares of total 100; angles encode values.');
});
test('the legend is vertical and 22 apart', () => {
    const rows = texts(named(load('chart-pie'), 'Legend'));
    assert.deepEqual(rows.map(r => [r.text, r.x, r.y]), [['A: 30', 672, 128], ['B: 20', 672, 150], ['C: 50', 672, 172]]);
});
test('a slice under 5 percent has no label; a zero slice has no item but keeps its colour and legend row', () => {
    const small = marks(load('chart-pie-small'));
    assert.equal(texts(small[0]).length, 1);
    assert.equal(texts(small[1]).length, 0);
    const z = load('chart-pie-zero');
    assert.equal(marks(z).length, 2);
    assert.equal(marks(z)[1].primitives[0].paint.fill, '#AC6538');
    assert.deepEqual(texts(named(z, 'Legend')).map(r => r.text), ['A: 5', 'B: 0', 'C: 5']);
});
test('a pie of one slice is an arc with equal ends', () => {
    const [a] = marks(load('chart-pie-one'));
    assert.equal(a.primitives[0].d, 'M376,108A234,234 0 1 1 376,576A234,234 0 1 1 376,108Z');
    assert.equal(texts(a)[0].text, '100%');
});
test('unit and aggregation', () => {
    assert.deepEqual(texts(named(load('chart-pie-unit'), 'Legend')).map(r => r.text), ['A: 30 ms', 'B: 20 ms', 'C: 50 ms']);
    assert.equal(caption(load('chart-pie-unit')), 'Shares of total 100 ms; angles encode values.');
    const s = load('chart-pie-sum');
    assert.equal(marks(s).length, 2);
    assert.deepEqual(texts(named(s, 'Legend')).map(r => r.text), ['A: 30', 'B: 30']);
});
test('a donut has a hole of 0.55 of the radius, or inner_radius cut at 0.9', () => {
    assert.equal(marks(load('chart-donut'))[0].primitives[0].d, 'M376,108A234,234 0 0 1 598.547,414.31L498.401,381.77A128.7,128.7 0 0 0 376,213.3Z');
    assert.ok(marks(load('chart-donut-inner'))[0].primitives[0].d.includes('A40,40 0 0 0 376,302Z'));
    assert.ok(marks(load('chart-donut-wide'))[0].primitives[0].d.includes('A210.6,210.6 0 0 0 376,131.4Z'));
    assert.equal(texts(marks(load('chart-donut-wide'))[0])[0].x, 555.844);
});
test('a funnel narrows from stage to stage', () => {
    const s = load('chart-funnel');
    const m = marks(s);
    assert.equal(m[0].primitives[0].d, 'M96,108L896,108L736,225L256,225Z');
    assert.equal(m[3].primitives[0].d, 'M460,459L532,459L532,576L460,576Z');
    assert.deepEqual(m.map(i => texts(i)[0].text), ['Visit: 1,000', 'Sign up: 600', 'Trial: 300', 'Pay: 90']);
    assert.equal(texts(m[0])[0].style['text-anchor'], 'middle');
    assert.equal(caption(s), 'Stage widths encode values; 4 stages; total 1,990.');
});
test('a funnel text that does not fit is outside, and the height has a minimum', () => {
    const u = marks(load('chart-funnel-unit'));
    assert.deepEqual([texts(u[0])[0].text, texts(u[0])[0].x, texts(u[0])[0].style['text-anchor']], ['Visit: 1,000 users', 908, 'start']);
    assert.equal(caption(load('chart-funnel-unit')), 'Stage widths encode values; 2 stages; total 1,090 users.');
    const many = marks(load('chart-funnel-many'));
    assert.equal(many[1].bounds.y - many[0].bounds.y, 58.5);
});
test('a gauge', () => {
    const s = load('chart-gauge');
    const [g] = marks(s);
    const p = g.primitives;
    assert.equal(p.filter(x => x.kind === 'path' && x.paint.stroke === '#fff').length, 4);
    assert.equal(p[0].d, 'M131,485A365,365 0 0 1 237.906,226.906L294.687,283.687A284.7,284.7 0 0 0 211.3,485Z');
    assert.deepEqual(texts(g).map(r => r.text), ['0', '25', '50', '75', '100', '62%', 'CPU']);
    const needle = p.find(x => x.kind === 'path' && x.paint.stroke === '#1E2D43');
    assert.equal(needle.d, 'M496,485L597.124,229.59');
    assert.equal(needle.paint['stroke-width'], 3);
    assert.equal(caption(s), 'Gauge: 0–100%; needle encodes value.');
});
test('a gauge target, and a gauge at zero', () => {
    const t = load('chart-gauge-target');
    const ticks = marks(t)[0].primitives.filter(x => x.kind === 'path' && x.paint.stroke === '#1E2D43');
    assert.equal(ticks.at(-1).d, 'M792.909,269.283L804.235,261.054');
    assert.equal(caption(t), 'Gauge: 0–100%; needle encodes value; outer tick marks target 80%.');
    assert.equal(marks(load('chart-gauge-zero'))[0].primitives.find(x => x.kind === 'path' && x.paint.stroke === '#1E2D43').d, 'M496,485L221.3,485');
});
test('gauge bands', () => {
    const s = load('chart-gauge-bands');
    const g = marks(s)[0], p = g.primitives;
    const bands = p.filter(x => x.kind === 'path' && x.paint.stroke === '#fff');
    assert.equal(bands.length, 3);
    assert.deepEqual(bands.map(b => b.paint.fill).slice(1), ['#f59e0b', '#dc2626']);
    assert.equal(bands[0].paint.fill, '#AC6538');
    assert.deepEqual(texts(g).map(r => r.text), ['0', '60', '90', '100', '62%', 'CPU']);
});
test('errors are shown as text', () => {
    for (const [slug, text] of [
        ['chart-pie-negative', 'Arc shares require nonnegative values and a positive total without series.'],
        ['chart-pie-total', 'Arc shares require nonnegative values and a positive total without series.'],
        ['chart-pie-series', 'Option series does not apply to pie'],
        ['chart-pie-duplicate', 'Duplicate coordinates require an applicable explicit aggregation.'],
        ['chart-funnel-one', 'Funnel requires at least two distinct stages.'],
        ['chart-funnel-negative', 'Funnel requires nonnegative values without series.'],
        ['chart-gauge-range', 'Gauge requires one value and optional target in 0..100.'],
        ['chart-gauge-two', 'Gauge requires one value and optional target in 0..100.'],
        ['chart-gauge-bands-end', 'Gauge bands must be one to eight entries whose to rises to 100.'],
        ['chart-gauge-bands-order', 'Gauge bands must be one to eight entries whose to rises to 100.'],
    ]) assert.equal(message(load(slug)), text, slug);
});

test('donut labels are at the middle of the ring; a whole circle is two half arcs', () => {
    const label = slug => texts(marks(load(slug))[0])[0];
    assert.deepEqual([label('chart-donut').x, label('chart-donut').y], [522.715, 235.405]);
    assert.deepEqual([label('chart-donut-inner').x, label('chart-donut-inner').y], [486.835, 261.473]);
    assert.deepEqual([label('chart-donut-one').x, label('chart-donut-one').y], [376, 523.35]);
    const d = marks(load('chart-donut-one'))[0].primitives[0].d;
    assert.equal(d.split('M').length - 1, 2);
    assert.equal(d.split('A').length - 1, 4);
    assert.ok(d.startsWith('M376,108A234,234 0 1 1 376,576A234,234 0 1 1 376,108Z'));
});
