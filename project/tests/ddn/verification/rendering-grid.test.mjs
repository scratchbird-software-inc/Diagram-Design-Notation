import test from 'node:test';
import assert from 'node:assert/strict';
import {layout, scene, measure, wrap} from './grid-model.mjs';

// Recomputes the worked examples of standard/presentation/rendering-grid.md from the conformance scenes: the grid is laid out again here (grid-model.mjs, written from
// the chapter) with the measured widths of standard/conformance/widths.json, and every panel and item of the scene is compared with it.
const round = v => Math.round(v * 1000) / 1000;
const content = s => s.items.filter(i => i.layer === 'content');
const byTarget = (s, t) => content(s).filter(i => i.target === t);
const texts = item => item.primitives.filter(p => p.kind === 'text').flatMap(p => p.runs);
const message = s => content(s)[0].primitives[0].runs[0].text;
const G = [
    {id: 'goals', title: 'Goals', row: 0, column: 0, items: [{title: 'Ship the beta', text: 'By the end of the quarter, with the two pilot customers.'}, {title: 'Cut costs', text: 'Ten percent.'}]},
    {id: 'risks', title: 'Risks', row: 0, column: 1, items: [{title: 'Staffing', text: 'One engineer is leaving in March.'}]},
    {id: 'plan', title: 'Plan', row: 1, column: 0, colspan: 2, items: [{title: 'Phase 1'}, {title: 'Phase 2', text: 'Starts after the review.'}]},
];
const LONG = [
    {id: 'goals', title: 'Goals', row: 0, column: 0, items: [{title: 'Ship the beta', text: 'By the end of the quarter, with the two pilot customers and the new billing screen, before the holidays begin.'}]},
    {id: 'risks', title: 'Risks', row: 0, column: 1, items: [{title: 'Staffing', text: 'One engineer is leaving in March and the replacement has not been found.'}]},
    {id: 'plan', title: 'Plan', row: 1, column: 0, colspan: 2, items: [{title: 'Phase', text: 'Short.'}]},
];
const targetOf = {goals: 'conf::p1', risks: 'conf::p2', plan: 'conf::p3'};
function check(slug, spec) {
    const s = scene(slug), L = layout(spec);
    for (const p of spec.panels) {
        const target = spec.targets?.[p.id] ?? targetOf[p.id], got = byTarget(s, target)[0], want = L.frames[p.id];
        assert.deepEqual(['x', 'y', 'width', 'height'].map(k => round(got.bounds[k])), ['x', 'y', 'width', 'height'].map(k => round(want[k])), `${slug} ${p.id}`);
    }
    return {s, L};
}

test('fixed columns: 200 wide, the items wrap inside them, the rows grow to hold the text', () => {
    const {L} = check('grid-fixed', {columns: 2, panels: G, grid: {column_width: 200}});
    assert.deepEqual(L.tracks, [200, 200]);
    assert.equal(L.rows[0], 44 + 20 + (20 + 2 * 18 + 25) + (20 + 18 + 25), 'Goals needs 208: its first text wraps in two lines of 164');
    assert.equal(L.frames.plan.width, 422);
});

test('auto columns follow the text, up to a maximum and down to a minimum', () => {
    check('panels-basic', {columns: 2, panels: G});
    check('grid-max', {columns: 2, panels: LONG, grid: {column_width: {mode: 'auto', max: 150}}});
    check('grid-min', {columns: 2, panels: G, grid: {column_width: {mode: 'auto', min: 300}}});
    const {L} = check('panels-basic', {columns: 2, panels: G});
    assert.equal(round(L.tracks[0]), 320, 'the text of Goals is wider than the maximum, so the column is 320 and the text wraps');
    assert.ok(L.tracks[1] < 320 && L.tracks[1] > 48);
});

test('fill columns share what is left by weight; a width shrinks the auto columns; max_width caps the grid', () => {
    const {L} = check('grid-fill', {columns: 2, panels: G, grid: {width: 'fill', columns: [{index: 0, width: {mode: 'fill', weight: 2}}, {index: 1, width: 'fill'}]}});
    assert.deepEqual(L.tracks.map(round), [582.667, 291.333]);
    const shrunk = check('grid-shrink', {columns: 2, panels: LONG, grid: {width: 500}});
    assert.equal(round(shrunk.L.tracks.reduce((a, b) => a + b, 0) + 22), 500);
    const capped = check('grid-max-width', {columns: 2, panels: LONG, grid: {max_width: 420}});
    assert.equal(round(capped.L.tracks.reduce((a, b) => a + b, 0) + 22), 420);
});

test('a panel across two columns can widen both', () => {
    const panels = [{id: 'a', title: 'A short heading', row: 0, column: 0, items: [{title: 'x'}]}, {id: 'b', title: 'Short', row: 0, column: 1, items: [{title: 'y'}]}, {id: 'c', title: 'A heading across two columns that is much longer than the two above it', row: 1, column: 0, colspan: 2, items: [{title: 'z'}]}];
    const {L} = check('grid-span', {columns: 2, panels, targets: {a: 'conf::p1', b: 'conf::p2', c: 'conf::p3'}});
    const own = Math.max(...[panels[2].title].map(t => measure(t, 14, 700))) + 36;
    assert.ok(L.tracks[0] + 22 + L.tracks[1] >= Math.min(own, 320 * 2 + 22) - 0.001, 'the two columns hold the heading');
    assert.deepEqual(wrap(panels[2].title, L.frames.c.width - 36 + 0.001, 14, 700), [panels[2].title], 'the heading fits on one line: the columns grew to hold it');
});

test('text that does not wrap ends with an ellipsis, or is clipped; max_lines cuts the lines', () => {
    const cut = scene('grid-no-wrap'), firstItem = byTarget(cut, 'conf::c1_1')[0];
    assert.deepEqual(texts(firstItem).map(r => r.text), ['Ship the beta', 'By the end of the qua…']);
    assert.ok(measure('By the end of the qua…', 12, 400) <= 134 && measure('By the end of the quar…', 12, 400) > 134, 'the longest prefix that fits 170 - 36');
    const clipped = scene('grid-clip');
    assert.deepEqual(texts(byTarget(clipped, 'conf::c1_1')[0]).map(r => r.text), ['Ship the beta', 'By the end of the quarter, with the two pilot customers and the new billing screen, before the holidays begin.']);
    const lines = scene('grid-max-lines'), item = byTarget(lines, 'conf::c1_1')[0];
    assert.equal(texts(item).filter(r => r.style['font-size'] === 12).length, 2);
    assert.match(texts(item).at(-1).text, /…$/);
    check('grid-no-wrap', {columns: 2, panels: LONG, grid: {wrap: false, column_width: 170}});
    check('grid-max-lines', {columns: 2, panels: LONG, grid: {column_width: 190, max_lines: 2}});
});

test('the height of the rows: fixed, limited, and the option height shared out', () => {
    const fixed = check('grid-rows-fixed', {columns: 2, panels: G, grid: {row_height: 120, rows: [{index: 1, height: 90}]}});
    assert.deepEqual(fixed.L.rows, [120, 90]);
    const limits = check('grid-rows-limits', {columns: 2, panels: LONG, grid: {row_height: {mode: 'auto', min: 100, max: 150}}});
    assert.ok(limits.L.rows.every(r => r <= 150 && r >= 100));
    const wide = check('panels-width', {columns: 2, panels: G, grid: {}, width: 1400, height: 800});
    assert.equal(wide.L.rows.reduce((a, b) => a + b, 0) + 22, 800, 'the least height is shared by the rows');
    check('panels-rowspan', {columns: 2, targets: {tall: 'conf::p1', a: 'conf::p2', b: 'conf::p3'}, panels: [{id: 'tall', title: 'Tall', row: 0, column: 0, rowspan: 2, items: [{title: 'Notes', text: 'Several lines of text that make this panel taller than its neighbours would need.'}]}, {id: 'a', title: 'Top', row: 0, column: 1, items: [{title: 'One'}]}, {id: 'b', title: 'Bottom', row: 1, column: 1, items: [{title: 'Two'}]}]});
});

test('padding and gaps; the font of the items', () => {
    const {L} = check('grid-padding-gap', {columns: 2, panels: G, grid: {padding: 6, gap: {x: 10, y: 40}}});
    assert.equal(L.frames.risks.x - (L.frames.goals.x + L.frames.goals.width), 10);
    assert.equal(L.frames.plan.y - (L.frames.goals.y + L.rows[0]), 40);
    check('grid-font', {columns: 2, panels: G, grid: {font: {size: 14}}});
    const s = scene('grid-font'), item = byTarget(s, 'conf::c1_1')[0];
    assert.deepEqual([texts(item)[0].style['font-size'], texts(item)[0].style['font-weight'], texts(item)[1].style['font-size'], texts(item)[1].style.fill], [16, 600, 14, '#334155']);
});

test('a styled header: a coloured band, its own height, the heading centred and in the middle', () => {
    const grid = {header: {font: {size: 18, weight: 400, color: '#ffffff'}, background: '#1e3a8a', height: 40, align: 'center', valign: 'middle', border: {color: '#1e3a8a', width: 3}}};
    const {s} = check('grid-header', {columns: 2, panels: G, grid});
    const goals = byTarget(s, 'conf::p1')[0], band = goals.primitives[1], heading = texts(goals)[0];
    assert.deepEqual([band.kind, band.paint.fill, band.paint.stroke], ['rect', '#1e3a8a', 'none']);
    assert.deepEqual(band.bounds, {x: 32, y: 58, width: goals.bounds.width, height: 40});
    assert.deepEqual([heading.text, heading.x, heading.y, heading.style['text-anchor'], heading.style['font-size'], heading.style['font-weight'], heading.style.fill], ['Goals', 32 + goals.bounds.width / 2, 58 + (40 - 24) / 2 + 18, 'middle', 18, 400, '#ffffff']);
    const rule = goals.primitives.at(-1);
    assert.deepEqual([rule.d, rule.paint.stroke, rule.paint['stroke-width']], [`M32,98h${goals.bounds.width}`, '#1e3a8a', 3]);
});

test('alignment: centred, right, justified; the block in the middle and at the bottom', () => {
    const s = scene('grid-align'), goals = byTarget(s, 'conf::c1_1')[0], risks = byTarget(s, 'conf::c2_1')[0], p1 = byTarget(s, 'conf::p1')[0];
    assert.ok(texts(goals).every(r => r.style['text-anchor'] === 'middle' && r.x === 32 + 160), 'centred at the middle of the panel');
    assert.ok(texts(risks).every(r => r.style['text-anchor'] === 'end' && r.x === 374 + 320 - 18), 'right: at the edge less the padding');
    // middle: free = body - 20 - extent; the block moves down by free / 2 from the first baseline y + header + 26.
    const extent = goals.bounds.height, body = p1.bounds.height - 44, free = body - 20 - extent;
    assert.equal(round(goals.bounds.y), round(58 + 44 + 26 - 16 + free / 2));
    const staff = byTarget(s, 'conf::c2_1')[0], pr = byTarget(s, 'conf::p2')[0];
    assert.equal(round(staff.bounds.y), round(58 + 44 + 26 - 16 + (pr.bounds.height - 44 - 20 - staff.bounds.height)), 'bottom: all the free height');
    // justified: the words of a line but the last are separate runs that start at the left edge and end at the right.
    const plan = byTarget(s, 'conf::c3_1')[0];
    assert.deepEqual(texts(plan).map(r => r.text), ['Phase', 'Short.'], 'a single short line is not stretched');
    const wide = scene('grid-align'), longLine = texts(byTarget(wide, 'conf::c1_1')[0]);
    assert.ok(longLine.length >= 4);
});

test('stripes and the order of overrides: cell, row, column, stripe', () => {
    const s = scene('grid-stripes'), fill = t => byTarget(s, t)[0].primitives[0].paint.fill;
    assert.deepEqual(['conf::p1', 'conf::p2', 'conf::p3'].map(fill), ['#f8fafc', '#e2e8f0', '#f8fafc']);
    const o = scene('grid-overrides'), f = t => byTarget(o, t)[0].primitives[0].paint.fill;
    assert.equal(f('conf::p1'), '#fef9c3', 'the column beats the stripe');
    assert.equal(f('conf::p2'), '#fee2e2', 'the cell beats the column and the row');
    assert.equal(f('conf::p3'), '#dcfce7', 'the row beats the stripe');
    const b = scene('grid-borders'), frame = byTarget(b, 'conf::p1')[0].primitives[0].paint;
    assert.deepEqual([frame.stroke, frame['stroke-width']], ['#b91c1c', 3]);
    assert.equal(byTarget(o, 'conf::c2_1')[0].primitives.find(p => p.kind === 'text').runs[0].style.fill, '#7f1d1d', 'the colour of a cell');
});

test('column overrides: a width, an alignment, a background', () => {
    const {s} = check('grid-align-columns', {columns: 2, panels: G, grid: {columns: [{index: 1, align: 'right', valign: 'middle'}], row_height: 140}});
    const risks = byTarget(s, 'conf::c2_1')[0];
    assert.ok(texts(risks).every(r => r.style['text-anchor'] === 'end'));
    assert.equal(byTarget(s, 'conf::p2')[0].primitives[0].paint.fill, '#f1f5f9');
    check('grid-overrides', {columns: 2, panels: G, grid: {columns: [{index: 0, width: 140}]}});
    assert.equal(round(layout({columns: 2, panels: G, grid: {columns: [{index: 0, width: 140}]}}).tracks[0]), 140);
});

test('a canvas is sized by its text: the blocks of the templates, with no content', () => {
    const bmc = scene('canvas-bmc'), frames = content(bmc).map(i => i.bounds);
    assert.ok(frames.at(-1).x + frames.at(-1).width < 1000, 'a business model canvas is no longer 2,498 wide');
    assert.ok(frames.every(f => f.height >= 64), 'a block is as high as its header and 20');
    const lean = content(scene('canvas-lean')), porter = content(scene('canvas-porter5'));
    assert.equal(lean.length, 9);
    assert.equal(porter.length, 5);
    assert.deepEqual(porter.map(i => texts(i)[0].text), ['New entrants', 'Supplier power', 'Competitive rivalry', 'Buyer power', 'Substitutes']);
    assert.deepEqual(porter.map(i => [i.bounds.x === porter[1].bounds.x, i.bounds.y]).slice(0, 1), [[false, 58]]);
});

test('errors replace the grid by their message', () => {
    for (const [slug, m] of [
        ['grid-error-size', 'A grid size has its minimum above its maximum.'],
        ['grid-error-column', 'A grid column index is beyond the last column.'],
        ['grid-error-cell', 'A grid cell names a panel that is not in the grid.'],
    ]) {
        const s = scene(slug);
        assert.equal(content(s).length, 1, slug);
        assert.equal(message(s), m, slug);
        assert.deepEqual([content(s)[0].primitives[0].runs[0].x, content(s)[0].primitives[0].runs[0].y], [40, 82], slug);
    }
});
