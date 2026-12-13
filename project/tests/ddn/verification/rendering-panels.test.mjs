import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {layout} from './grid-model.mjs';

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
const model = (slug, spec, ids) => {
    const sc = load(slug), L = layout(spec);
    spec.panels.forEach((p, k) => assert.deepEqual(['x', 'y', 'width', 'height'].map(key => round(byTarget(sc, ids[k])[0].bounds[key])), ['x', 'y', 'width', 'height'].map(key => round(L.frames[p.id][key])), `${slug} ${p.id}`));
    return {sc, L};
};
const BASIC = [
    {id: 'goals', title: 'Goals', row: 0, column: 0, items: [{title: 'Ship the beta', text: 'By the end of the quarter, with the two pilot customers.'}, {title: 'Cut costs', text: 'Ten percent.'}]},
    {id: 'risks', title: 'Risks', row: 0, column: 1, items: [{title: 'Staffing', text: 'One engineer is leaving in March.'}]},
    {id: 'plan', title: 'Plan', row: 1, column: 0, colspan: 2, items: [{title: 'Phase 1'}, {title: 'Phase 2', text: 'Starts after the review.'}]},
];

test('a grid of two columns: columns as wide as their text up to 320, rows as tall as their panels need, the items under the header', () => {
    const {sc, L} = model('panels-basic', {columns: 2, panels: BASIC}, ['conf::p1', 'conf::p2', 'conf::p3']);
    assert.equal(round(L.tracks[0]), 320, 'Goals: its text is wider than the maximum and wraps');
    assert.ok(L.tracks[1] < 320, 'Risks: as wide as its text');
    assert.deepEqual(L.rows.map(round), [208, 172]);
    for (const [target, panel] of [['conf::p1', 'goals'], ['conf::p2', 'risks'], ['conf::p3', 'plan']]) {
        const item = byTarget(sc, target)[0], f = L.frames[panel];
        assert.deepEqual(item.clip, {x: round(f.x - 1), y: round(f.y - 1), width: round(f.width + 2), height: round(f.height + 2)}, 'the clip is the frame grown by 1');
        assert.deepEqual(item.primitives[0].paint, {fill: '#ffffff', stroke: '#94a3b8', 'stroke-width': 1, rx: 0, ry: 0});
        assert.deepEqual([texts(item)[0].x, texts(item)[0].y, texts(item)[0].style['font-size'], texts(item)[0].style['font-weight']], [f.x + 18, f.y + 28, 14, 700]);
        assert.equal(item.primitives[2].d, `M${round(f.x)},${round(f.y + 44)}h${round(f.width)}`);
        assert.deepEqual([item.primitives[2].paint.stroke, item.primitives[2].paint['stroke-width']], ['#cbd5e1', 1.5]);
    }
    const a = byTarget(sc, 'conf::c1_1')[0];
    assert.deepEqual([a.bounds.x, a.bounds.y, a.bounds.width], [50, 112, round(320 - 36)]);
    assert.deepEqual(texts(a).slice(0, 2).map(r => [r.text, r.x, r.y, r.style['font-size'], r.style['font-weight']]), [['Ship the beta', 50, 128, 14, 600], ['By the end of the quarter, with the two pilot', 50, 148, 12, undefined]]);
    assert.equal(byTarget(sc, 'conf::c3_1')[0].bounds.height, 33, 'an item without a text is 45 - 12 high');
});

test('a panel across two rows takes the height of both; the others are as the rows need', () => {
    const panels = [{id: 'tall', title: 'Tall', row: 0, column: 0, rowspan: 2, items: [{title: 'Notes', text: 'Several lines of text that make this panel taller than its neighbours would need.'}]}, {id: 'a', title: 'Top', row: 0, column: 1, items: [{title: 'One'}]}, {id: 'b', title: 'Bottom', row: 1, column: 1, items: [{title: 'Two'}]}];
    const {L} = model('panels-rowspan', {columns: 2, panels}, ['conf::p1', 'conf::p2', 'conf::p3']);
    assert.equal(L.frames.tall.height, L.rows[0] + 22 + L.rows[1]);
    assert.equal(L.frames.a.height, L.rows[0]);
});

test('without a place a panel goes by its index; a panel left out leaves its cell empty', () => {
    const p = load('panels-placed'), cell = (t) => [byTarget(p, t)[0].bounds.x, byTarget(p, t)[0].bounds.y];
    const L = layout({columns: 2, panels: [{id: 'a', title: 'First', row: 0, column: 0, items: [{title: 'a'}]}, {id: 'b', title: 'Second', row: 0, column: 1, items: [{title: 'b'}]}, {id: 'c', title: 'Third', row: 1, column: 0, items: [{title: 'c'}]}]});
    assert.deepEqual(['conf::p1', 'conf::p2', 'conf::p3'].map(cell), [[L.frames.a.x, L.frames.a.y], [L.frames.b.x, L.frames.b.y], [L.frames.c.x, L.frames.c.y]].map(a => a.map(round)));
    const c = load('panels-condition');
    assert.equal(byTarget(c, 'conf::p2').length, 0);
    assert.equal(byTarget(c, 'conf::p3')[0].bounds.x, 32, 'the third inclusion is index 2: row 1, column 0');
    assert.ok(byTarget(c, 'conf::p3')[0].bounds.y > byTarget(c, 'conf::p1')[0].bounds.y, 'below the first panel');
});

test('a long heading and text make the row taller; the option width is the width available, not a minimum of the columns', () => {
    const long = [{id: 'long', title: 'A heading that is long enough to need more than one line in a panel', row: 0, column: 0, items: [{title: 'Item', text: 'A body text that runs on and on, with many words, so that it wraps over several lines inside the panel and the row has to grow to hold all of it.'}]}, {id: 'short', title: 'Short', row: 0, column: 1, items: [{title: 'x'}]}];
    const {L} = model('panels-long', {columns: 2, panels: long}, ['conf::p1', 'conf::p2']);
    assert.ok(L.header.long > 44, 'the heading wraps');
    assert.equal(L.frames.short.height, L.frames.long.height, 'the neighbour is as tall (one row)');
    const {sc} = model('panels-width', {columns: 2, panels: BASIC, width: 1400, height: 800}, ['conf::p1', 'conf::p2', 'conf::p3']);
    assert.ok(sc.items[0].bounds.width >= 1464, 'the surface is at least as wide as the option width');
});

test('four columns are as wide as their text, not 230', () => {
    const panels = ['One', 'Two', 'Three', 'Four'].map((title, i) => ({id: 'p' + i, title, row: 0, column: i, items: [{title: 'abcd'[i]}]}));
    const {L} = model('panels-columns', {columns: 4, panels}, ['conf::p1', 'conf::p2', 'conf::p3', 'conf::p4']);
    assert.ok(L.tracks.every(t => t < 230), 'short texts make narrow columns');
});

// Each canvas template: [title, row, column, colspan, rowspan] as rendering-panels.md lists them.
const TEMPLATES = {
    'canvas-bmc': [10, [['Key partners', 0, 0, 2, 2], ['Key activities', 0, 2, 2, 1], ['Key resources', 1, 2, 2, 1], ['Value proposition', 0, 4, 2, 2], ['Customer relationships', 0, 6, 2, 1], ['Channels', 1, 6, 2, 1], ['Customer segments', 0, 8, 2, 2], ['Cost structure', 2, 0, 5, 1], ['Revenue streams', 2, 5, 5, 1]]],
    'canvas-lean': [10, [['Problem', 0, 0, 2, 2], ['Solution', 0, 2, 2, 1], ['Key metrics', 1, 2, 2, 1], ['Unique value proposition', 0, 4, 2, 2], ['Unfair advantage', 0, 6, 2, 1], ['Channels', 1, 6, 2, 1], ['Customer segments', 0, 8, 2, 2], ['Cost structure', 2, 0, 5, 1], ['Revenue streams', 2, 5, 5, 1]]],
    'canvas-pest': [4, ['political', 'economic', 'social', 'technological'].map((t, i) => [t, 0, i, 1, 1])],
    'canvas-pestle': [3, ['political', 'economic', 'social', 'technological', 'legal', 'environmental'].map((t, i) => [t, Math.floor(i / 3), i % 3, 1, 1])],
    'canvas-empathy': [3, [['Says', 0, 0, 1, 1], ['Thinks', 0, 2, 1, 1], ['Persona', 0, 1, 1, 2], ['Does', 1, 0, 1, 1], ['Feels', 1, 2, 1, 1]]],
    'canvas-scorecard': [1, ['financial', 'customer', 'internal', 'learning'].map((t, i) => [t, i, 0, 1, 1])],
    'canvas-porter5': [3, [['New entrants', 0, 1, 1, 1], ['Supplier power', 1, 0, 1, 1], ['Competitive rivalry', 1, 1, 1, 1], ['Buyer power', 1, 2, 1, 1], ['Substitutes', 2, 1, 1, 1]]],
};
test('the seven canvases draw their template blocks, titled by the template, sized by their titles', () => {
    for (const [slug, [columns, blocks]] of Object.entries(TEMPLATES)) {
        const sc = load(slug), items = content(sc), L = layout({columns, rowMin: 120, panels: blocks.map(([title, row, column, colspan, rowspan], i) => ({id: 'b' + i, title, row, column, colspan, rowspan, items: []}))});
        assert.equal(items.length, blocks.length, slug);
        // The order of the items is the order of the template (not of the rows).
        blocks.forEach(([title], i) => {
            const got = items.find(item => texts(item)[0].text === title);
            assert.ok(got, slug + ' ' + title);
            assert.deepEqual(['x', 'y', 'width', 'height'].map(k => round(got.bounds[k])), ['x', 'y', 'width', 'height'].map(k => round(L.frames['b' + i][k])), slug + ' ' + title);
        });
        assert.equal(items[0].target, 'view', 'the template panels belong to the view');
    }
    const widest = content(load('canvas-bmc')).map(i => i.bounds.x + i.bounds.width);
    assert.ok(Math.max(...widest) < 1100, 'a business model canvas is no longer 2,498 wide');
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
    const s = load('journey-basic'), emotions = byTarget(s, 'conf::p13')[0], b = emotions.bounds;
    assert.equal(b.height, 44 + 220, 'the emotions panel is its header and 220 high');
    assert.equal(emotions.primitives.length, 3, 'only the frame, the heading and the rule: no note cards');
    const curve = content(s).filter(i => i.target === 'conf::p13').at(-1), top = b.y + 44 + 34, bottom = b.y + b.height - 30, at = v => bottom - (v - 1) / 4 * (bottom - top);
    const centre = t => { const f = byTarget(s, t)[0].bounds; return f.x + f.width / 2; };
    const xs = ['conf::p1', 'conf::p5', 'conf::p9'].map(centre), values = [4, 2, 5];
    assert.deepEqual(nums(curve.primitives[0].d).map(round), xs.flatMap((x, k) => [x, at(values[k])]).map(round));
    assert.deepEqual([curve.primitives[0].paint.stroke, curve.primitives[0].paint['stroke-width']], ['#337DB7', 2.5]);
    assert.deepEqual(curve.primitives.filter(p => p.kind === 'path').slice(1).map(p => p.d), [1, 2, 3, 4, 5].map(v => `M${b.x + 34},${round(at(v))}H${round(b.x + b.width - 18)}`));
    assert.deepEqual(curve.primitives.filter(p => p.kind === 'ellipse').map(p => [round(p.bounds.x + p.bounds.width / 2), round(p.bounds.y + p.bounds.height / 2), p.bounds.width / 2]), xs.map((x, k) => [round(x), round(at(values[k])), 5]));
    const bad = load('journey-bad');
    assert.equal(content(bad).filter(i => i.target === 'conf::p13').length, 1, 'no curve');
    assert.ok(content(bad).filter(i => i.target.startsWith('conf::p')).length >= 13, 'the grid is still drawn');
});
const nums = d => d.match(/-?\d+(?:\.\d+)?/g).map(Number);

test('a panel can hold another view, moved into it by a translation; each column is as wide as its own content', () => {
    const s = load('panels-composed'), frame = byTarget(s, 'conf::p2')[0], panel = content(s).find(i => i.target === 'child' && i.primitives.some(p => p.kind === 'text' && p.runs[0].text === 'Orders'));
    assert.deepEqual(panel.bounds, {x: 32, y: 58, width: 996, height: 790});
    assert.equal(round(frame.bounds.x), 32 + 996 + GAP);
    assert.ok(frame.bounds.width < 996, 'the second column is as wide as its text, not as wide as the first');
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
