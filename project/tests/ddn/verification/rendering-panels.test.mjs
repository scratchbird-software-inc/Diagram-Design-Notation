import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

// Recomputes the worked examples of standard/presentation/rendering-panels.md from the conformance scenes. The grid is laid out here from the words of the
// chapter; only the number of lines each text wraps to is read from the scene (the wrapping itself is the text measure of rendering-tables.md).
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..');
const dir = path.join(root, 'standard/conformance/scenes');
const load = slug => JSON.parse(readFileSync(path.join(dir, readdirSync(dir).find(f => f.endsWith(`-${slug}.scene.json`))), 'utf8'));
const round = v => Math.round(v * 1000) / 1000;
const content = scene => scene.items.filter(i => i.layer === 'content');
const texts = item => item.primitives.filter(p => p.kind === 'text').flatMap(p => p.runs);
const message = scene => content(scene)[0].primitives[0].runs[0].text;
const byTarget = (scene, target) => content(scene).filter(i => i.target === target);
const GAP = 22, PAD = 18;

// A panel is {id, row, column, colspan, rowspan, heading: lines, items: [[titleLines, textLines]]}; returns the frames of section 2.
function layout(panels, columns, W = 896, minimum = 0) {
    const unit = Math.max(230, (W - GAP * (columns - 1)) / columns), rowCount = Math.max(...panels.map(p => p.row + p.rowspan));
    const rows = Array(rowCount).fill(160), header = p => p.heading * 20 + 24;
    for (const p of [...panels].sort((a, b) => a.rowspan - b.rowspan)) {
        const needed = header(p) + (p.fixed ?? 20 + p.items.reduce((n, [t, b]) => n + t * 20 + b * 18 + 25, 0));
        const existing = rows.slice(p.row, p.row + p.rowspan).reduce((a, b) => a + b, 0) + GAP * (p.rowspan - 1), extra = Math.max(0, needed - existing) / p.rowspan;
        for (let r = p.row; r < p.row + p.rowspan; r++) rows[r] += extra;
    }
    const total = rows.reduce((a, b) => a + b, 0) + GAP * (rowCount - 1);
    if (minimum > total) for (let r = 0; r < rowCount; r++) rows[r] += (minimum - total) / rowCount;
    const top = r => 58 + rows.slice(0, r).reduce((a, b) => a + b, 0) + r * GAP;
    return {unit, rows, frame: p => ({x: 32 + p.column * (unit + GAP), y: top(p.row), width: unit * p.colspan + GAP * (p.colspan - 1), height: rows.slice(p.row, p.row + p.rowspan).reduce((a, b) => a + b, 0) + GAP * (p.rowspan - 1)}), header};
}
const lineCount = (item, first) => texts(item).filter(r => r.style['font-size'] === first).length;

test('a grid of two columns: unit 437, rows as tall as their panels need, the items under the header', () => {
    const s = load('panels-basic'), L = layout([
        {id: 'p1', row: 0, column: 0, colspan: 1, rowspan: 1, heading: 1, items: [[1, 1], [1, 1]]},
        {id: 'p2', row: 0, column: 1, colspan: 1, rowspan: 1, heading: 1, items: [[1, 1]]},
        {id: 'p3', row: 1, column: 0, colspan: 2, rowspan: 1, heading: 1, items: [[1, 0], [1, 1]]}], 2);
    assert.equal(L.unit, 437);
    assert.deepEqual(L.rows, [190, 172]);
    const panels = [['conf::p1', 0], ['conf::p2', 1], ['conf::p3', 2]];
    const defs = [{row: 0, column: 0, colspan: 1, rowspan: 1}, {row: 0, column: 1, colspan: 1, rowspan: 1}, {row: 1, column: 0, colspan: 2, rowspan: 1}];
    panels.forEach(([target, i]) => {
        const item = byTarget(s, target)[0], f = L.frame(defs[i]);
        assert.deepEqual(item.bounds, f, target);
        assert.deepEqual(item.clip, {x: f.x - 1, y: f.y - 1, width: f.width + 2, height: f.height + 2}, 'the clip is the frame grown by 1');
        assert.deepEqual(item.primitives[0].paint, {fill: '#ffffff', stroke: '#94a3b8', 'stroke-width': 1, rx: 0, ry: 0});
        assert.deepEqual([texts(item)[0].x, texts(item)[0].y, texts(item)[0].style['font-size'], texts(item)[0].style['font-weight']], [f.x + 18, f.y + 28, 14, 700]);
        assert.equal(item.primitives[2].d, `M${f.x},${f.y + 44}h${f.width}`);
        assert.deepEqual([item.primitives[2].paint.stroke, item.primitives[2].paint['stroke-width']], ['#cbd5e1', 1.5]);
    });
    // The items of Goals: 63 and 63 high, the first box at y = 58 + 44 + 26 - 16 = 112, 12 less than its height.
    const [a, b] = [byTarget(s, 'conf::c1_1')[0], byTarget(s, 'conf::c1_2')[0]];
    assert.deepEqual(a.bounds, {x: 50, y: 112, width: 401, height: 51});
    assert.deepEqual(b.bounds, {x: 50, y: 175, width: 401, height: 51});
    assert.deepEqual(texts(a).map(r => [r.text, r.x, r.y, r.style['font-size'], r.style['font-weight']]), [['Ship the beta', 50, 128, 14, 600], ['By the end of the quarter, with the two pilot customers.', 50, 148, 12, undefined]]);
    assert.deepEqual(byTarget(s, 'conf::c3_1')[0].bounds, {x: 50, y: 324, width: 860, height: 33}, 'an item without a text is 45 - 12 high');
});

test('a panel across two rows takes the height of both; the others are as the rows need', () => {
    const s = load('panels-rowspan'), tall = byTarget(s, 'conf::p1')[0], top = byTarget(s, 'conf::p2')[0], bottom = byTarget(s, 'conf::p3')[0];
    const needed = 44 + 20 + (20 + 2 * 18 + 25);
    assert.equal(needed, 145);
    assert.equal(texts(byTarget(s, 'conf::c1_1')[0]).length, 3, 'a title and two lines');
    assert.deepEqual([tall.bounds.height, top.bounds.height, bottom.bounds.height], [160 + 22 + 160, 160, 160]);
    assert.deepEqual([top.bounds.y, bottom.bounds.y], [58, 58 + 160 + 22]);
});

test('without a place a panel goes by its index; a panel left out leaves its cell empty', () => {
    const p = load('panels-placed');
    assert.deepEqual(['conf::p1', 'conf::p2', 'conf::p3'].map(t => [byTarget(p, t)[0].bounds.x, byTarget(p, t)[0].bounds.y]), [[32, 58], [491, 58], [32, 240]]);
    const c = load('panels-condition');
    assert.equal(byTarget(c, 'conf::p2').length, 0);
    assert.deepEqual([byTarget(c, 'conf::p3')[0].bounds.x, byTarget(c, 'conf::p3')[0].bounds.y], [32, 240], 'the third inclusion is index 2: row 1, column 0');
});

test('a long heading and text make the row taller; a declared width and height are minimums', () => {
    const s = load('panels-long'), long = byTarget(s, 'conf::p1')[0], lines = texts(long).length;
    assert.equal(lines, 2, 'the heading wraps in two lines');
    const itemLines = texts(byTarget(s, 'conf::c1_1')[0]).length - 1;
    const header = lines * 20 + 24, needed = header + 20 + (20 + itemLines * 18 + 25);
    assert.equal(long.bounds.height, needed);
    assert.equal(byTarget(s, 'conf::p2')[0].bounds.height, needed, 'the neighbour is as tall (one row)');
    const w = load('panels-width'), L = layout([
        {row: 0, column: 0, colspan: 1, rowspan: 1, heading: 1, items: [[1, 1], [1, 1]]}, {row: 0, column: 1, colspan: 1, rowspan: 1, heading: 1, items: [[1, 1]]}, {row: 1, column: 0, colspan: 2, rowspan: 1, heading: 1, items: [[1, 0], [1, 1]]}], 2, 1400, 800);
    assert.equal(L.unit, 689);
    assert.deepEqual(L.rows.map(round), [398, 380], '800 - (190 + 22 + 172) = 416 shared: 208 each');
    assert.deepEqual(byTarget(w, 'conf::p3')[0].bounds, {x: 32, y: 478, width: 1400, height: 380});
    assert.deepEqual([w.items[0].bounds.width, w.items[0].bounds.height], [1464, 944]);
});

test('a grid is never narrower than 230 per column', () => {
    const s = load('panels-columns'), frames = ['conf::p1', 'conf::p2', 'conf::p3', 'conf::p4'].map(t => byTarget(s, t)[0].bounds);
    assert.deepEqual(frames.map(f => [f.x, f.width]), [[32, 230], [284, 230], [536, 230], [788, 230]]);
    assert.equal((896 - GAP * 3) / 4 < 230, true);
    assert.equal(s.items[0].bounds.width, 4 * 230 + 3 * GAP + 64);
});

// Each canvas template: [id, title, row, column, colspan, rowspan] as the chapter lists them.
const TEMPLATES = {
    'canvas-bmc': [10, [['Key partners', 0, 0, 2, 2], ['Key activities', 0, 2, 2, 1], ['Key resources', 1, 2, 2, 1], ['Value proposition', 0, 4, 2, 2], ['Customer relationships', 0, 6, 2, 1], ['Channels', 1, 6, 2, 1], ['Customer segments', 0, 8, 2, 2], ['Cost structure', 2, 0, 5, 1], ['Revenue streams', 2, 5, 5, 1]]],
    'canvas-lean': [10, [['Problem', 0, 0, 2, 2], ['Solution', 0, 2, 2, 1], ['Key metrics', 1, 2, 2, 1], ['Unique value proposition', 0, 4, 2, 2], ['Unfair advantage', 0, 6, 2, 1], ['Channels', 1, 6, 2, 1], ['Customer segments', 0, 8, 2, 2], ['Cost structure', 2, 0, 5, 1], ['Revenue streams', 2, 5, 5, 1]]],
    'canvas-pest': [4, ['political', 'economic', 'social', 'technological'].map((t, i) => [t, 0, i, 1, 1])],
    'canvas-pestle': [3, ['political', 'economic', 'social', 'technological', 'legal', 'environmental'].map((t, i) => [t, Math.floor(i / 3), i % 3, 1, 1])],
    'canvas-empathy': [3, [['Says', 0, 0, 1, 1], ['Thinks', 0, 2, 1, 1], ['Persona', 0, 1, 1, 2], ['Does', 1, 0, 1, 1], ['Feels', 1, 2, 1, 1]]],
    'canvas-scorecard': [1, ['financial', 'customer', 'internal', 'learning'].map((t, i) => [t, i, 0, 1, 1])],
};
test('the six canvases draw their template blocks, titled by the template, in a grid of 230 columns', () => {
    for (const [slug, [columns, blocks]] of Object.entries(TEMPLATES)) {
        const s = load(slug), items = content(s), L = layout(blocks.map(([, row, column, colspan, rowspan]) => ({row, column, colspan, rowspan, heading: 1, items: []})), columns);
        assert.equal(items.length, blocks.length, slug);
        blocks.forEach(([title, row, column, colspan, rowspan], i) => {
            assert.deepEqual(items[i].bounds, L.frame({row, column, colspan, rowspan}), slug + ' ' + title);
            assert.equal(texts(items[i])[0].text, title, slug);
        });
        assert.equal(items[0].target, 'view', 'the template panels belong to the view');
    }
    assert.deepEqual(content(load('canvas-bmc')).map(i => i.bounds.width).slice(0, 2), [482, 482]);
    assert.equal(content(load('canvas-bmc')).at(-1).bounds.width, 1238);
});

test('a canvas with its blocks declared: their own titles and notes; a missing block is an error', () => {
    const s = load('canvas-bmc-filled'), items = content(s);
    assert.equal(items.filter(i => i.target.startsWith('conf::p')).length, 9);
    assert.ok(texts(byTarget(s, 'conf::p4')[0]).some(r => r.text === 'WHY US'), 'the inclusion title replaces the element title');
    assert.ok(items.some(i => i.target === 'conf::c1_1'));
    assert.equal(message(load('canvas-missing')), 'Required canvas panels are missing.');
    assert.equal(content(load('canvas-scorecard-filled')).filter(i => i.target.startsWith('conf::c')).length, 4);
});

test('a pyramid: trapezoids that widen by one step each, the notes beside them', () => {
    const s = load('pyramid-three'), n = 3, width = 896, cx = 32 + 448, band = 150, gap = 10;
    for (let i = 0; i < n; i++) {
        const top = width * (i + 1) / (n + 1), bottom = width * (i + 2) / (n + 1), y = 58 + i * (band + gap), item = byTarget(s, 'conf::p' + (i + 1))[0];
        assert.equal(item.primitives[0].d, `M${cx - top / 2},${y}L${cx + top / 2},${y}L${cx + bottom / 2},${y + band}L${cx - bottom / 2},${y + band}Z`);
        assert.deepEqual(item.primitives[0].paint, {fill: ['#337DB7', '#34976E', '#AC6538'][i], stroke: ['#337DB7', '#34976E', '#AC6538'][i], 'stroke-width': 1.6, 'fill-opacity': 0.18});
        assert.deepEqual([texts(item)[0].x, texts(item)[0].y, texts(item)[0].style['text-anchor']], [cx, y + band / 2 + 5, 'middle']);
        assert.deepEqual(item.bounds, {x: cx - bottom / 2, y, width: bottom, height: band});
        const note = byTarget(s, 'conf::c' + (i + 1) + '_1')[0], x = cx + bottom / 2 + 18;
        assert.deepEqual(note.bounds, {x, y: y + 26 - 12, width: 240, height: 17});
        assert.deepEqual([texts(note)[0].x, texts(note)[0].y, texts(note)[0].style['font-size']], [x, y + 26, 11]);
    }
    assert.equal(s.items[0].bounds.width, 896 + 240 + 36 + 64);
    assert.equal(content(load('pyramid-five')).filter(i => i.target.startsWith('conf::p')).length, 5);
    assert.equal(message(load('pyramid-two')), 'Pyramid requires three to five contiguous one-column bands.');
    assert.equal(message(load('pyramid-gap')), 'Pyramid requires three to five contiguous one-column bands.');
});

test('a Venn diagram: circles of 0.3 of the smaller side, a count in each region, and the member checks', () => {
    const s = load('venn-two'), r = 0.3 * 600, cx = 480, cy = 58 + 300 + 10;
    const circles = ['conf::p1', 'conf::p2'].map(t => byTarget(s, t)[0].primitives.find(p => p.kind === 'ellipse'));
    assert.deepEqual(circles.map(c => [c.bounds.x + c.bounds.width / 2, c.bounds.y + c.bounds.height / 2, c.bounds.width / 2]), [[cx - r / 2, cy, r], [cx + r / 2, cy, r]]);
    assert.deepEqual(circles[0].paint, {fill: '#337DB7', stroke: '#337DB7', 'stroke-width': 1.8, 'fill-opacity': 0.16});
    assert.deepEqual([byTarget(s, 'conf::s_ada')[0], byTarget(s, 'conf::s_grace')[0], byTarget(s, 'conf::s_edsger')[0]].map(i => [texts(i)[0].text, texts(i)[0].x, texts(i)[0].y]), [['1', cx - 0.9 * r, cy + 4], ['1', cx, cy + 4], ['1', cx + 0.9 * r, cy + 4]]);
    const three = load('venn-three'), counts = content(three).filter(i => i.bounds.width === 20).map(i => texts(i)[0].text);
    assert.deepEqual(counts.sort(), ['0', '0', '1', '1', '1', '1', '1'].sort(), 'seven regions: five with one member and two empty');
    assert.equal(message(load('venn-one')), 'Venn requires two or three set panels.');
    // An unknown set: the diagram is still drawn, with the member left out.
    const u = load('venn-unknown');
    assert.equal(content(u).filter(i => i.bounds.width === 20).length, 3);
});

test('a journey: the grid, no notes for the emotions, and the curve at the heights of the values', () => {
    const s = load('journey-basic'), emotions = byTarget(s, 'conf::p13')[0];
    assert.deepEqual(emotions.bounds, {x: 32, y: 786, width: 896, height: 264});
    assert.equal(emotions.primitives.length, 3, 'only the frame, the heading and the rule: no note cards');
    const curve = content(s).filter(i => i.target === 'conf::p13').at(-1), top = 786 + 44 + 34, bottom = 786 + 264 - 30, at = v => bottom - (v - 1) / 4 * (bottom - top);
    assert.equal(curve.primitives[0].d, `M174,${at(4)}L480,${at(2)}L786,${at(5)}`);
    assert.deepEqual([curve.primitives[0].paint.stroke, curve.primitives[0].paint['stroke-width']], ['#337DB7', 2.5]);
    assert.deepEqual(curve.primitives.filter(p => p.kind === 'path').slice(1).map(p => p.d), [1, 2, 3, 4, 5].map(v => `M66,${at(v)}H910`));
    assert.deepEqual(curve.primitives.filter(p => p.kind === 'ellipse').map(p => [p.bounds.x + p.bounds.width / 2, p.bounds.y + p.bounds.height / 2, p.bounds.width / 2]), [[174, at(4), 5], [480, at(2), 5], [786, at(5), 5]]);
    const bad = load('journey-bad');
    assert.equal(content(bad).filter(i => i.target === 'conf::p13').length, 1, 'no curve');
    assert.ok(content(bad).filter(i => i.target.startsWith('conf::p')).length >= 13, 'the grid is still drawn');
});

test('a panel can hold another view, moved into it by a translation', () => {
    const s = load('panels-composed'), frame = byTarget(s, 'conf::p2')[0], panel = content(s).find(i => i.target === 'child' && i.primitives.some(p => p.kind === 'text' && p.runs[0].text === 'Orders'));
    assert.deepEqual(panel.bounds, {x: 32, y: 58, width: 996, height: 790});
    assert.deepEqual([frame.bounds.x, frame.bounds.width], [32 + 996 + GAP, 996], 'every column is as wide as the child needs');
    const moved = s.items.filter(i => JSON.stringify(i.transform) === '[1,0,0,1,50,120]');
    assert.ok(moved.length >= 4, 'the child frame and its items are translated by (50, 120)');
    assert.deepEqual(moved[0].clip, {x: 50, y: 120, width: 960, height: 710});
    assert.deepEqual(moved[0].bounds, {x: 50, y: 120, width: 960, height: 710}, 'the child frame is 960 by 710');
    assert.equal(panel.bounds.height, 44 + 710 + 2 * PAD);
});

test('errors replace the grid by their message', () => {
    for (const [slug, m] of [['panels-overlap', 'Panel grid cells overlap.'], ['panels-outside', 'Panel bounds or spans are outside the declared grid.'], ['canvas-missing', 'Required canvas panels are missing.'], ['pyramid-two', 'Pyramid requires three to five contiguous one-column bands.'], ['venn-one', 'Venn requires two or three set panels.']]) {
        const s = load(slug);
        assert.equal(content(s).length, 1, slug);
        assert.equal(message(s), m, slug);
        assert.deepEqual([content(s)[0].primitives[0].runs[0].x, content(s)[0].primitives[0].runs[0].y], [40, 82], slug);
    }
});
