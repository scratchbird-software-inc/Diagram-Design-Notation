import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

// Recomputes the worked examples of standard/presentation/rendering-chart-hierarchy.md from the conformance scenes.
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..');
const dir = path.join(root, 'standard/conformance/scenes');
const load = slug => JSON.parse(readFileSync(path.join(dir, readdirSync(dir).find(f => f.endsWith(`-${slug}.scene.json`))), 'utf8'));
const round = v => Math.round(v * 100) / 100;
const content = scene => scene.items.filter(i => i.layer === 'content');
const nodes = scene => content(scene).filter(i => i.target.startsWith('conf::'));
const texts = item => item.primitives.filter(p => p.kind === 'text').map(p => p.runs[0]);
const message = scene => content(scene)[0].primitives[0].runs[0].text;
const caption = scene => content(scene).filter(i => i.target === 'view').at(-1).primitives[0].runs[0].text;
const box = i => [round(i.bounds.x), round(i.bounds.y), round(i.bounds.width), round(i.bounds.height)];
const shape = (item, kind) => item.primitives.find(p => p.kind === kind);

test('a treemap slices and dices', () => {
    const s = load('chart-treemap');
    const n = nodes(s);
    assert.deepEqual(n.map(box), [[56, 82, 339.2, 502], [56, 106, 339.2, 358.5], [56, 464.5, 339.2, 119.5], [395.2, 82, 508.8, 502], [395.2, 106, 508.8, 159.33], [395.2, 265.33, 508.8, 318.67]]);
    assert.deepEqual([shape(n[0], 'rect').paint.fill, shape(n[1], 'rect').paint.fill, shape(n[1], 'rect').paint['fill-opacity']], ['#edf2f8', '#337DB7', 0.8]);
    assert.deepEqual(texts(n[1]).map(r => [r.text, r.x, r.y]), [['x: 30', 61, 121]]);
    assert.equal(texts(n[1])[0].style.fill, '#ffffff');
    assert.equal(caption(s), 'Rectangle area encodes weight; header strips identify parent groups.');
});
test('three levels, depth, flat, small and zero', () => {
    const t = nodes(load('chart-treemap-three'));
    assert.deepEqual([box(t[2])[2], box(t[3])[2]], [226.13, 113.07]);
    const d = nodes(load('chart-treemap-depth'));
    assert.deepEqual(d.map(i => shape(i, 'rect').paint.fill), ['#337DB7', '#34976E']);
    const f = load('chart-treemap-flat');
    assert.deepEqual(nodes(f).map(i => box(i)[2]), [424, 141.33, 282.67]);
    assert.equal(texts(nodes(f)[0])[0].text, 'A: 30 ms');
    const small = nodes(load('chart-treemap-small'));
    assert.equal(box(small[1])[2], 1.63);
    assert.equal(texts(small[1]).length, 0);
    assert.deepEqual(texts(small[2]).map(r => r.text), ['C:', '20']);
    assert.deepEqual(nodes(load('chart-treemap-zero')).map(i => i.target), ['conf::r1', 'conf::r3']);
});
test('depth 0 is a summary', () => {
    const s = load('chart-hierarchy-summary');
    const n = nodes(s);
    assert.equal(n.length, 1);
    assert.deepEqual(box(n[0]), [32, 58, 896, 590]);
    assert.equal(texts(n[0])[0].text, 'Total 100');
    assert.equal(content(s).length, 2);
    assert.equal(caption(s), 'Total only (depth 0).');
});
test('a tidy tree', () => {
    const s = load('chart-tidytree');
    const c = content(s);
    const edges = c.filter(i => shape(i, 'path'));
    assert.deepEqual(edges.map(e => shape(e, 'path').d), ['M268,94L162,546', 'M268,94L374,546', 'M692,94L586,546', 'M692,94L798,546']);
    const dots = c.filter(i => shape(i, 'ellipse'));
    assert.deepEqual(dots.map(d => texts(d)[0].text), ['A', 'x', 'y', 'B', 'z', 'w']);
    assert.deepEqual(dots.map(d => [d.primitives[0].bounds.x + d.primitives[0].bounds.width / 2, d.primitives[0].bounds.y + d.primitives[0].bounds.height / 2].map(round)).slice(0, 2), [[268, 94], [162, 546]]);
    assert.equal(dots[0].primitives[0].paint.fill, '#1E2D43');
    assert.deepEqual(texts(dots[1])[0].y, 566);
    const idx = c.findIndex(i => shape(i, 'path')), nodeIdx = c.findIndex(i => shape(i, 'ellipse'));
    assert.ok(idx < nodeIdx);
    assert.equal(caption(s), 'Tidy hierarchy; named roots remain separate; position encodes hierarchy, not weight.');
    assert.deepEqual(content(load('chart-tidytree-flat')).filter(i => shape(i, 'ellipse')).map(i => round(texts(i)[0].x)), [197.33, 480, 762.67]);
});
test('a radial tree', () => {
    const c = content(load('chart-radialtree'));
    const edges = c.filter(i => shape(i, 'path'));
    assert.equal(shape(edges[0], 'path').d, 'M585.42,333L629.086,183.914');
    assert.equal(shape(edges[2], 'path').d, 'M374.58,333L330.914,482.086');
});
test('a sunburst', () => {
    const s = load('chart-sunburst');
    const n = nodes(s);
    assert.equal(shape(n[0], 'path').d, 'M480,207.5A125.5,125.5 0 0 1 553.767,434.532L480,333Z');
    assert.equal(shape(n[0], 'path').paint['fill-opacity'], 0.7);
    assert.equal(shape(n[1], 'path').paint['fill-opacity'], 0.95);
    assert.deepEqual(box(n[0]), [56, 82, 848, 502]);
    assert.equal(shape(n[3], 'path').paint.fill, '#34976E');
    assert.equal(caption(s), 'Sector angle encodes weight; concentric rings encode hierarchy depth.');
});
test('circle packing and packed bubbles', () => {
    const s = load('chart-circlepack');
    const n = nodes(s);
    assert.deepEqual([box(n[0])[2], box(n[1])[2], box(n[3])[2]], [382.42, 175.99, 441.58]);
    assert.equal(shape(n[0], 'ellipse').paint['fill-opacity'], 0);
    assert.equal(shape(n[0], 'ellipse').paint.stroke, '#C6D5E6');
    assert.equal(shape(n[1], 'ellipse').paint['fill-opacity'], 0.78);
    const total = content(s).find(i => texts(i).some(r => r.text === 'A: 40'));
    assert.deepEqual([texts(total)[0].x, texts(total)[0].y, texts(total)[0].style['font-size']], [247.21, 131.79, 12]);
    assert.deepEqual(nodes(load('chart-circlepack-flat')).map(i => box(i)[2]), [334.19, 192.95, 272.87]);
    const b = nodes(load('chart-packedbubble'));
    assert.deepEqual(texts(b[0]).map(r => [r.text, r.y]), [['A', 330], ['30', 346]]);
    assert.equal(nodes(load('chart-packedbubble-grouped')).length, 4);
});
test('errors are shown as text', () => {
    for (const [slug, text] of [
        ['chart-hierarchy-parent', 'A declared hierarchy leaf cannot also be a parent.'],
        ['chart-hierarchy-deep', 'Hierarchy depth exceeds three levels.'],
        ['chart-hierarchy-total', 'The hierarchy needs a positive total weight.'],
        ['chart-hierarchy-negative', 'Hierarchy needs nonempty dotted paths and nonnegative finite leaf weights.'],
        ['chart-hierarchy-depth', 'Hierarchy display depth must be an integer in 0..3.'],
    ]) assert.equal(message(load(slug)), text, slug);
});

test('a sunburst of a whole circle is two half arcs', () => {
    const n = nodes(load('chart-sunburst-single'));
    assert.equal(shape(n[0], 'path').d, 'M480,207.5A125.5,125.5 0 1 1 480,458.5A125.5,125.5 0 1 1 480,207.5Z');
});

test('the sunburst is coloured by top-level group; zero leaves are not packed', () => {
    for (const slug of ['chart-sunburst', 'chart-sunburst-three']) {
        const fills = nodes(load(slug)).map(i => [i.target, shape(i, 'path').paint.fill]);
        const a = new Set(fills.filter(([t]) => ['conf::r1', 'conf::r2', 'conf::r3'].includes(t) && slug === 'chart-sunburst-three' || ['conf::r1', 'conf::r2'].includes(t) && slug === 'chart-sunburst').map(([, f]) => f));
        assert.deepEqual([...a], ['#337DB7'], slug);
    }
    assert.equal(nodes(load('chart-circlepack-zero')).length, 2);
    assert.equal(nodes(load('chart-packedbubble-zero')).length, 2);
});
