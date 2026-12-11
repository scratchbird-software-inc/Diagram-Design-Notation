import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

// Recomputes the worked examples of standard/presentation/rendering-chart-links.md from the conformance scenes.
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..');
const dir = path.join(root, 'standard/conformance/scenes');
const load = slug => JSON.parse(readFileSync(path.join(dir, readdirSync(dir).find(f => f.endsWith(`-${slug}.scene.json`))), 'utf8'));
const round = v => Math.round(v * 100) / 100;
const content = scene => scene.items.filter(i => i.layer === 'content');
const nodes = scene => content(scene).filter(i => i.target.startsWith('conf::'));
const texts = item => item.primitives.filter(p => p.kind === 'text').map(p => p.runs[0]);
const message = scene => content(scene)[0].primitives[0].runs[0].text;
const caption = scene => content(scene).filter(i => i.target === 'view').at(-1).primitives[0].runs[0].text;
const shape = (item, kind) => item.primitives.find(p => p.kind === kind);
const links = scene => nodes(scene).filter(i => shape(i, 'path'));
const dots = scene => nodes(scene).filter(i => shape(i, 'ellipse') || shape(i, 'rect'));

test('a Sankey: columns, factor and ribbons', () => {
    const s = load('chart-sankey');
    const r = links(s);
    assert.equal(r.length, 4);
    assert.equal(shape(r[0], 'path').d, 'M122,238.125C296.5,238.125 296.5,238.125 471,238.125');
    assert.equal(shape(r[0], 'path').paint['stroke-width'], 296.25);
    assert.equal(shape(r[0], 'path').paint['stroke-opacity'], 0.45);
    assert.deepEqual(r.map(i => shape(i, 'path').paint.stroke), ['#337DB7', '#34976E', '#AC6538', '#8259B1']);
    assert.equal(shape(r[1], 'path').d, 'M122,475.125C296.5,475.125 296.5,491.125 471,491.125');
    const n = dots(s);
    assert.deepEqual(n.map(i => [shape(i, 'rect').bounds.x, shape(i, 'rect').bounds.y, shape(i, 'rect').bounds.width, shape(i, 'rect').bounds.height]), [[104, 90, 18, 474], [471, 90, 18, 296.25], [471, 402.25, 18, 177.75], [838, 90, 18, 355.5]]);
    assert.deepEqual(n.map(i => texts(i)[0].text), ['A: 8', 'B: 5', 'C: 3', 'D: 6']);
    assert.deepEqual([texts(n[3])[0].x, texts(n[3])[0].style['text-anchor'], texts(n[0])[0].x, texts(n[0])[0].style['text-anchor']], [830, 'end', 130, 'start']);
    const c = content(s);
    assert.ok(c.findIndex(i => i.target === 'conf::r4' && shape(i, 'path')) < c.findIndex(i => shape(i, 'rect')));
    assert.equal(caption(s), 'Ribbon thickness encodes flow; node totals are the greater of incoming and outgoing flow.');
});
test('a Sankey unit, and one wide ribbon', () => {
    assert.deepEqual(dots(load('chart-sankey-unit')).map(i => texts(i)[0].text), ['A: 8 GB', 'B: 5 GB', 'C: 3 GB', 'D: 6 GB']);
    const [ribbon] = links(load('chart-sankey-one'));
    assert.equal(shape(ribbon, 'path').paint['stroke-width'], 490);
    assert.deepEqual([round(ribbon.bounds.x), round(ribbon.bounds.y), round(ribbon.bounds.width), round(ribbon.bounds.height)], [122, 90, 716, 490]);
});
test('an arc diagram', () => {
    const s = load('chart-arc');
    const c = content(s);
    assert.equal(shape(c[0], 'path').d, 'M104,290H856');
    assert.deepEqual([c[0].bounds.height], [330]);
    const a = links(s);
    assert.deepEqual(a.map(i => shape(i, 'path').d), ['M386,290A94,94 0 0 1 198,290', 'M386,290A188,188 0 0 1 762,290', 'M198,290A188,188 0 0 1 574,290', 'M762,290A94,94 0 0 1 574,290']);
    assert.deepEqual(a.map(i => shape(i, 'path').paint['stroke-width']), [6, 4, 5, 3]);
    const n = dots(s);
    assert.deepEqual(n.map(i => texts(i)[0].text), ['A', 'B', 'C', 'D']);
    assert.deepEqual(n.map(i => round(shape(i, 'ellipse').bounds.x + shape(i, 'ellipse').bounds.width / 2)), [386, 198, 762, 574]);
    assert.equal(shape(n[1], 'ellipse').bounds.width, 28);
    assert.equal(caption(s), '4 nodes · 4 links · nodes ordered by total weight; arc thickness encodes value; arc height encodes distance only.');
});
test('a force layout is deterministic', () => {
    const s = load('chart-force');
    const l = links(s);
    assert.equal(shape(l[0], 'path').d, 'M429.466,125L786,300.257');
    assert.deepEqual([shape(l[0], 'path').paint.stroke, shape(l[0], 'path').paint['stroke-width'], shape(l[0], 'path').paint['stroke-opacity']], ['#CBD7E6', 5, 1]);
    const n = dots(s);
    assert.deepEqual(n.map(i => [round(shape(i, 'ellipse').bounds.x + shape(i, 'ellipse').bounds.width / 2), round(shape(i, 'ellipse').bounds.y + shape(i, 'ellipse').bounds.height / 2)]), [[429.47, 125], [786, 300.26], [174, 369.74], [530.49, 545]]);
    assert.deepEqual(n.map(i => shape(i, 'ellipse').paint.fill), ['#337DB7', '#34976E', '#AC6538', '#8259B1']);
    assert.match(caption(s), /^Deterministic force layout \(seed 0xB1024\)/);
});
test('an edge bundle follows the hierarchy', () => {
    const s = load('chart-edgebundle');
    const l = links(s);
    assert.equal(shape(l[2], 'path').d, 'M595.206,176.433Q573.204,304.716 619.805,350.142L666.407,395.567');
    assert.equal(shape(l[0], 'path').paint['stroke-opacity'], 0.6);
    const n = dots(s);
    assert.deepEqual(n.map(i => texts(i)[0].text), ['a', 'c', 'b', 'd', 'e']);
    assert.equal(shape(n[0], 'ellipse').bounds.width, 7);
    assert.deepEqual(n.map(i => texts(i)[0].style['text-anchor']), ['start', 'start', 'start', 'end', 'end']);
});
test('errors are shown as text', () => {
    for (const [slug, text] of [
        ['chart-sankey-cycle', 'Sankey flows must form a directed acyclic graph.'],
        ['chart-edgebundle-deep', 'Edge bundles are bounded to three hierarchy levels.'],
        ['chart-links-self', 'Weighted links require distinct nonempty endpoints and positive finite weights.'],
        ['chart-links-zero', 'Weighted links require distinct nonempty endpoints and positive finite weights.'],
        ['chart-links-notarget', 'Weighted links require distinct nonempty endpoints and positive finite weights.'],
        ['chart-links-many', 'Link projection exceeds 200 nodes or 1000 links.'],
    ]) assert.equal(message(load(slug)), text, slug);
});

test('an arc item has the bounds of its own arc', () => {
    const a = links(load('chart-arc'));
    assert.deepEqual(a.slice(0, 4).map(i => [round(i.bounds.x), round(i.bounds.y), round(i.bounds.width), round(i.bounds.height)]), [[195, 287, 194, 100], [384, 100, 380, 192], [195.5, 99.5, 381, 193], [572.5, 288.5, 191, 97]]);
});
