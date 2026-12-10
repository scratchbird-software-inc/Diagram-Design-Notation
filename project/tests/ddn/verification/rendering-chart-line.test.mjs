import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

// Recomputes the worked examples of standard/presentation/rendering-chart-line.md from the conformance scenes.
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..');
const dir = path.join(root, 'standard/conformance/scenes');
const load = slug => JSON.parse(readFileSync(path.join(dir, readdirSync(dir).find(f => f.endsWith(`-${slug}.scene.json`))), 'utf8'));
const round = v => Math.round(v * 100) / 100;
const content = scene => scene.items.filter(i => i.layer === 'content');
const axes = scene => content(scene).find(i => i.primitives.some(p => p.kind === 'text' && p.runs[0].style['text-anchor'] === 'end'));
const labels = (item, anchor) => item.primitives.filter(p => p.kind === 'text' && p.runs[0].style['text-anchor'] === anchor).map(p => p.runs[0].text);
const lines = scene => content(scene).filter(i => i.target.startsWith('conf::') && i.primitives[0].kind === 'path');
const dots = item => item.primitives.filter(p => p.kind === 'ellipse');
const message = scene => content(scene)[0].primitives[0].runs[0].text;

test('a line through three categories', () => {
    const [line] = lines(load('chart-line'));
    assert.equal(line.primitives[0].d, 'M229.333,375.429L496,108L762.667,241.714');
    assert.deepEqual(line.primitives[0].paint, {fill: 'none', stroke: '#337DB7', 'stroke-width': 2, 'fill-opacity': 0.2, opacity: 1});
    assert.equal(dots(line).length, 3);
    assert.deepEqual(dots(line)[0].bounds.width, 6);
});
test('a numeric axis is linear in x', () => {
    const s = load('chart-line-number');
    assert.deepEqual(labels(axes(s), 'middle'), ['0', '4', '8', '12', '16', '20']);
    assert.equal(lines(s)[0].primitives[0].d, 'M96,482.4L496,108L896,295.2');
});
test('a date axis shows dates', () => {
    const s = load('chart-line-date');
    assert.deepEqual(labels(axes(s), 'middle'), ['2026-01-01', '2026-01-05', '2026-01-09', '2026-01-13', '2026-01-17', '2026-01-21']);
    assert.equal(lines(s)[0].primitives[0].d, 'M96,420L496,108L896,264');
});
test('the second series is dashed', () => {
    const [a, b] = lines(load('chart-line-series'));
    assert.equal(a.primitives[0].paint['stroke-dasharray'], undefined);
    assert.equal(b.primitives[0].paint['stroke-dasharray'], '6 3');
    assert.equal(b.primitives[0].paint.stroke, '#34976E');
});
test('a gap makes two segments', () => {
    const s = load('chart-line-gap');
    assert.deepEqual(lines(s).map(l => l.primitives[0].d), ['M176,342L336,108', 'M656,264L816,186']);
    assert.deepEqual(s.items.find(i => i.target === 'conf::r3').bounds, {x: 472, y: 598, width: 48, height: 18});
});
test('an absent point breaks the line, or is zero', () => {
    assert.deepEqual(lines(load('chart-line-absent')).map(l => l.primitives[0].d), ['M229.333,375.429L496,108L762.667,442.286', 'M229.333,241.714', 'M762.667,308.571']);
    assert.deepEqual(lines(load('chart-line-zero')).map(l => l.primitives[0].d), ['M296,375.429L696,108', 'M296,241.714L696,576']);
});
test('duplicates in a line are an error', () => {
    assert.equal(message(load('chart-line-duplicate')), 'Duplicate coordinates require an applicable explicit aggregation.');
});
test('an area is a closed polygon without markers', () => {
    const [area] = lines(load('chart-area'));
    assert.equal(area.primitives[0].d, 'M229.333,375.429L496,108L762.667,241.714L762.667,576L496,576L229.333,576Z');
    assert.equal(area.primitives[0].paint.fill, '#337DB7');
    assert.equal(dots(area).length, 0);
});
test('stacked areas rest on each other', () => {
    const [a, b] = lines(load('chart-area-stack'));
    assert.equal(a.primitives[0].d, 'M296,400.5L696,225L696,576L296,576Z');
    assert.equal(b.primitives[0].d, 'M296,166.5L696,108L696,225L296,400.5Z');
});
test('points are circles of radius √size, 5 by default', () => {
    const s = load('chart-point');
    const c = content(s).find(i => i.target === 'conf::r1').primitives[0];
    assert.deepEqual([c.kind, round(c.bounds.width), c.paint.stroke], ['ellipse', 10, '#fff']);
    const t = load('chart-point-size');
    assert.deepEqual(['r1', 'r2'].map(id => content(t).find(i => i.target === 'conf::' + id).primitives[0].bounds.width), [20, 40]);
    assert.deepEqual(labels(axes(load('chart-point-number')), 'middle'), ['1', '2.6', '4.2', '5.8', '7.4', '9']);
});
test('a linear trend', () => {
    const s = load('chart-trend');
    const trend = content(s).find(i => i.target === 'view' && i.primitives[0].kind === 'path' && i.primitives[0].paint.stroke === '#dc2626');
    assert.equal(trend.primitives[0].d, 'M96,442.286L896,148.114');
    assert.equal(trend.primitives[0].paint['stroke-dasharray'], '6 3');
});
test('a LOESS trend has a vertex for each distinct x, and show false draws none', () => {
    const s = load('chart-trend-loess');
    const trend = content(s).find(i => i.primitives[0].kind === 'path' && i.primitives[0].paint.stroke === '#dc2626');
    assert.equal(trend.primitives[0].d.split('L').length, 5);
    assert.ok(trend.primitives[0].d.startsWith('M96,450.293L'));
    assert.equal(content(load('chart-trend-hidden')).some(i => i.primitives[0].kind === 'path' && i.primitives[0].paint.stroke === '#dc2626'), false);
});
test('layers: only the bar layers share a band, so a bar next to a line has its whole band', () => {
    const s = load('chart-layers');
    const bar = content(s).find(i => i.target === 'conf::r1' && i.primitives[0].kind === 'rect');
    assert.deepEqual([round(bar.primitives[0].bounds.x), round(bar.primitives[0].bounds.width)], [122.67, 212.33]);
    const [line] = lines(s);
    assert.deepEqual([line.primitives[0].paint.stroke, line.primitives[0].paint['stroke-dasharray']], ['#34976E', '6 3']);
});
