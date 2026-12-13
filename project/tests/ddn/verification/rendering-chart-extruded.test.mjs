import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

// Recomputes the worked examples of standard/presentation/rendering-chart-extruded.md. The model below is written from the chapter:
// the walls are built from the items of the FLAT chart (the same data, drawn without `iso`) and compared with the extruded scene.
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..');
const dir = path.join(root, 'standard/conformance/scenes');
const load = slug => JSON.parse(readFileSync(path.join(dir, readdirSync(dir).find(f => f.endsWith(`-${slug}.scene.json`))), 'utf8'));
const content = scene => scene.items.filter(i => i.layer === 'content');
const page = scene => scene.items.find(i => i.layer === 'views');
const isMark = item => item.target !== 'view';
const CAPTION = 'Top faces preserve the value scale; depth is a presentation setting.';
const isCaption = item => item.primitives.some(p => p.kind === 'text' && p.runs[0].text === CAPTION);
const near = (a, b, what) => assert.ok(Math.abs(a - b) < 0.0021, `${what}: ${a} is not ${b}`);
const nearAll = (a, b, what) => { assert.equal(a.length, b.length, `${what}: ${a.length} numbers, not ${b.length}`); a.forEach((v, i) => near(v, b[i], `${what} [${i}]`)); };
const numbers = d => (d.match(/[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?/gi) ?? []).map(Number);
const letters = d => d.replace(/[^A-Za-z]/g, '');

// Section 7: the shade is 0.62 of each channel, rounded; other notations are one grey.
const shade = colour => {
    const hex = /^#([0-9a-f]{6})$/i.exec(colour);
    if (hex) return '#' + [0, 2, 4].map(i => Math.round(parseInt(hex[1].slice(i, i + 2), 16) * 0.62).toString(16).padStart(2, '0')).join('');
    const rgb = /^rgb\((\d+),\s*(\d+),\s*(\d+)\)$/.exec(colour);
    return rgb ? `rgb(${rgb.slice(1).map(v => Math.round(Number(v) * 0.62)).join(',')})` : '#475569';
};
const filled = p => p.kind !== 'text' && p.kind !== 'image' && p.paint?.fill && p.paint.fill !== 'none' && p.paint.fill !== 'transparent';

// Section 1: the direction.
const delta = depth => ({dx: depth * Math.sqrt(3) / 2, dy: -depth / 2});

/** The walls (sections 2 to 6) of one flat mark item; `kind` is `area` for an area and `other` for the rest. */
function wallsOf(item, depth, kind) {
    const {dx, dy} = delta(depth), f = item.primitives.filter(filled), out = [];
    const grown = bounds => ({...bounds, y: bounds.y + dy, width: bounds.width + dx, height: bounds.height - dy});
    const rects = f.filter(p => p.kind === 'rect');
    if (rects.length) out.push({kind: 'rect', item, bounds: grown(item.bounds), paths: rects.map(p => {
        const {x, y, width, height} = p.bounds, right = x + width, bottom = y + height;
        return {d: `M${x},${y}L${x + dx},${y + dy}L${right + dx},${y + dy}L${right + dx},${bottom + dy}L${right},${bottom}L${x},${bottom}Z`, paint: {...p.paint, fill: shade(p.paint.fill), stroke: 'none'}};
    })});
    if (kind === 'area') {
        for (const p of f.filter(q => q.kind === 'path')) {
            const n = numbers(p.d), upper = Array.from({length: n.length / 4}, (_, i) => [n[i * 2], n[i * 2 + 1]]);
            const ribbon = [...upper, ...[...upper].reverse().map(([x, y]) => [x + dx, y + dy])];
            out.push({kind: 'ribbon', item, bounds: grown(item.bounds), paths: [{d: 'M' + ribbon.map(q => q.join(',')).join('L') + 'Z', paint: {fill: shade(p.paint.fill), stroke: 'none', 'fill-opacity': 0.65, opacity: p.paint.opacity ?? 1}}]});
        }
        return out;
    }
    const curves = f.filter(p => p.kind === 'path' || p.kind === 'ellipse');
    if (curves.length) for (let k = 12; k >= 1; k--) out.push({kind: 'copy', item, k, paths: curves.map(p => ({...p, paint: {...p.paint, fill: shade(p.paint.fill), stroke: 'none'}})), transform: [item.transform[0], item.transform[1], item.transform[2], item.transform[3], item.transform[4] + dx * k / 12, item.transform[5] + dy * k / 12]});
    return out;
}

/** Compares an extruded scene with the model built from the flat scene: `depths` is the depth of each mark item in order, `kind` the mark. */
function check(isoSlug, flatSlug, depths, kind, {caption}) {
    const iso = load(isoSlug), flat = load(flatSlug), I = content(iso), F = content(flat);
    const marksF = F.filter(isMark);
    assert.equal(marksF.length, depths.length, 'one depth for each mark item of the flat chart');
    const walls = marksF.flatMap((item, i) => depths[i] === 0 ? [] : wallsOf(item, depths[i], kind));
    const first = Math.max(0, F.findIndex(isMark));
    const have = I.filter(i => !isCaption(i));
    assert.equal(I.length - have.length, caption ? 1 : 0, caption ? 'one caption of depth' : 'no caption of depth');
    assert.equal(have.length, F.length + walls.length, 'the flat items and the walls');
    // Before the first mark: unchanged. Then the walls. Then the flat chart from its first mark on, item by item unchanged.
    have.slice(0, first).forEach((item, i) => assert.deepEqual(item, F[i], `item ${i} before the marks`));
    walls.forEach((wall, j) => {
        const got = have[first + j], same = (a, b, what) => {
            assert.equal(letters(a.d ?? ''), letters(b.d ?? ''), `${what}: the commands`);
            if (a.d) nearAll(numbers(a.d), numbers(b.d), what);
            assert.equal(a.paint.fill, b.paint.fill, `${what}: fill`);
            assert.equal(a.paint.stroke, b.paint.stroke, `${what}: stroke`);
            for (const key of ['fill-opacity', 'opacity']) assert.equal(a.paint[key], b.paint[key], `${what}: ${key}`);
        };
        assert.equal(got.target, wall.item.target, `wall ${j}: the target of its mark`);
        assert.equal(got.primitives.length, wall.paths.length, `wall ${j}: one path for each shape`);
        got.primitives.forEach((p, q) => same(p, wall.paths[q], `wall ${j} path ${q}`));
        if (wall.kind === 'copy') {
            nearAll(got.transform, wall.transform, `wall ${j} transform`);
            assert.deepEqual(got.bounds, wall.item.bounds, `wall ${j}: the bounds of the mark do not change`);
        } else {
            ['x', 'y', 'width', 'height'].forEach(key => near(got.bounds[key], wall.bounds[key], `wall ${j} bounds ${key}`));
            assert.deepEqual(got.transform, wall.item.transform);
        }
    });
    have.slice(first + walls.length).forEach((item, i) => assert.deepEqual(item, F[first + i], `flat item ${first + i} after the walls`));
    // Section 7: the sheet is wider by the greatest depth, and as high.
    const widest = Math.max(0, ...depths) * Math.sqrt(3) / 2;
    near(page(iso).bounds.width, page(flat).bounds.width + widest, 'the sheet is wider by Dmax × √3 / 2');
    assert.equal(page(iso).bounds.height, page(flat).bounds.height);
    return {iso, flat, walls};
}

test('extruded bars: a wall of six points behind each bar, the shade 0.62, the sheet wider by the depth (examples 1)', () => {
    const {iso, walls} = check('chart-iso-bar', 'chart-bar', [18, 18, 18], 'other', {caption: true});
    assert.equal(walls.length, 3);
    const first = content(iso).filter(isMark)[0];
    assert.equal(first.primitives[0].d, 'M122.667,375.429L138.255,366.429L350.588,366.429L350.588,567L335,576L122.667,576Z');
    assert.equal(first.primitives[0].paint.fill, '#204e71', 'the shade of #337DB7');
    assert.equal(first.primitives[0].paint.stroke, 'none');
    assert.deepEqual(first.bounds, {x: 122.667, y: 366.429, width: 227.922, height: 209.571});
    assert.equal(page(iso).bounds.width, 975.588);
    assert.equal(page(iso).bounds.height, 710);
    // The walls are not selectable: the same target, the order of the marks, and the wall comes before every top face.
    const order = content(iso).map(i => i.primitives[0]?.kind === 'rect' && i.primitives[0].paint.fill?.startsWith('#') ? 'top' : i.primitives[0]?.kind === 'path' && i.target !== 'view' ? 'wall' : 'other');
    assert.deepEqual(order.filter(o => o !== 'other'), ['wall', 'wall', 'wall', 'top', 'top', 'top']);
    assert.equal(shade('#337DB7'), '#204e71');
    assert.equal(shade('rgb(100, 200, 50)'), 'rgb(62,124,31)');
    assert.equal(shade('#abc'), '#475569', 'another notation is one grey');
    assert.equal(shade('red'), '#475569');
});
test('a declared depth: 40 gives dx 34.641 and dy −20; the default is 18', () => {
    const {iso} = check('chart-iso-bar-depth', 'chart-bar', [40, 40, 40], 'other', {caption: true});
    assert.equal(page(iso).bounds.width, 994.641);
    const {dx, dy} = delta(40);
    near(dx, 34.641, 'dx'); near(dy, -20, 'dy');
    near(delta(18).dx, 15.588, 'the default dx');
});
test('a depth for each record from a field: 0 draws no wall, the sheet follows the greatest', () => {
    const {iso, walls} = check('chart-iso-bar-channel', 'chart-bar', [10, 0, 30], 'other', {caption: true});
    assert.equal(walls.length, 2);
    assert.equal(page(iso).bounds.width, 985.981);
    near(delta(10).dx, 8.66, 'Mon dx');
    const mon = content(iso).filter(isMark)[0];
    assert.match(mon.primitives[0].d, /^M122\.667,375\.429L131\.327,370\.429L/);
});
test('a bar below zero and grouped bars are extruded from their own rectangles; a treemap has a wall for every tile', () => {
    check('chart-iso-bar-negative', 'chart-bar-negative', [18, 18, 18], 'other', {caption: true});
    check('chart-iso-bar-group', 'chart-bar-group', [18, 18, 18, 18], 'other', {caption: true});
    const {walls} = check('chart-iso-treemap', 'chart-treemap', [18, 18, 18, 18, 18, 18], 'other', {caption: false});
    assert.equal(walls.length, 6, 'two group tiles and four leaves, in the order of the flat chart (a group tile first)');
    assert.equal(shade('#edf2f8'), '#93969a', 'the shade of the tile of a group');
});
test('an area has a ribbon along its upper edge, in the shade and 0.65 transparent; stacked areas one each', () => {
    const {walls} = check('chart-iso-area', 'chart-area', [18], 'area', {caption: true});
    nearAll(numbers(walls[0].paths[0].d), numbers('M229.333,375.429L496,108L762.667,241.714L778.255,232.714L511.588,99L244.922,366.429Z'), 'the ribbon of example 4');
    check('chart-iso-area-stack', 'chart-area-stack', [18, 18], 'area', {caption: true});
});
test('a pie and a donut: twelve copies of each slice, the farthest first, the hole kept', () => {
    const pie = check('chart-iso-pie', 'chart-pie', [18, 18, 18], 'other', {caption: false});
    assert.equal(pie.walls.length, 36);
    const items = content(pie.iso).filter(isMark);
    assert.deepEqual(items.slice(0, 12).map(i => i.transform.slice(4).map(v => Math.round(v * 1000) / 1000)).slice(0, 2), [[15.588, -9], [14.289, -8.25]]);
    assert.deepEqual(items[11].transform.slice(4).map(v => Math.round(v * 1000) / 1000), [1.299, -0.75]);
    const donut = check('chart-iso-donut', 'chart-donut', [18, 18, 18], 'other', {caption: false});
    assert.equal(donut.walls.length, 36);
    assert.match(content(donut.iso).filter(isMark)[0].primitives[0].d, /A128\.7,128\.7 0 0 0/, 'the hole is in every copy');
});
test('a depth of 0 is the flat chart with the caption; a depth that is not allowed is a message', () => {
    const iso = load('chart-iso-zero'), flat = load('chart-bar');
    assert.equal(content(iso).filter(i => !isCaption(i)).filter(isMark).length, 2, 'two tops and no wall');
    assert.equal(content(iso).filter(isCaption).length, 1);
    assert.equal(page(iso).bounds.width, 960);
    assert.equal(page(flat).bounds.width, 960);
    const bad = load('chart-iso-error-depth');
    assert.equal(content(bad)[0].primitives[0].runs[0].text, 'Every extrusion depth must be finite and between 0 and 2000');
    assert.equal(content(bad).length, 1);
});
