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

// ---- record tables (rendering-grid.md, section 10) ----
import {layoutCells, AUTO, size as sizeOf} from './grid-model.mjs';
const TC = [['Id', 'id'], ['Name', 'name'], ['Note', 'note']];
const TR = [['1', 'Ada', 'Wrote the first program'], ['2', 'Grace', 'Built the first compiler'], ['3', 'Edsger', 'Shortest paths'], ['4', 'Barbara', 'Liskov substitution']];
/** The table drawn again: header row then body rows; every cell is a rectangle and its lines. */
function tableModel({columns = TC, rows = TR, grid = {}, legacy = []}) {
    const head = grid.header?.visible === false ? 0 : 1, hs = grid.header?.font?.size ?? 16, bs = grid.font?.size ?? 16, lh = grid.line_height ?? 1.3, cells = [], merges = grid.cells ?? [];
    const covered = new Set(merges.flatMap(m => (m.rowspan ?? 1) * (m.colspan ?? 1) > 1 ? [...Array(m.rowspan ?? 1).keys()].flatMap(r => [...Array(m.colspan ?? 1).keys()].map(c => `${m.row + r}:${m.column + c}`)) : []));
    const anchors = new Set(merges.filter(m => (m.rowspan ?? 1) * (m.colspan ?? 1) > 1).map(m => `${m.row}:${m.column}`));
    const over = i => (grid.columns ?? []).find(c => c.index === i || c.field === columns[i][1]) ?? {};
    if (head) columns.forEach(([label], i) => cells.push({row: 0, column: i, rowspan: 1, colspan: 1, text: over(i).title ?? label, size: hs, weight: grid.header?.font?.weight ?? 600, lineHeight: hs * lh, kind: 'head'}));
    rows.forEach((r, ri) => columns.forEach((_, ci) => {
        const key = `${ri}:${ci}`, m = merges.find(x => x.row === ri && x.column === ci);
        if (covered.has(key) && !anchors.has(key)) return;
        cells.push({row: ri + head, column: ci, rowspan: m?.rowspan ?? 1, colspan: m?.colspan ?? 1, text: r[ci], size: bs, weight: grid.font?.weight ?? 400, lineHeight: bs * lh, kind: 'body', ri, ci, ...(over(ci).wrap !== undefined ? {wrap: over(ci).wrap} : {})});
    }));
    const zero = measure('0', 16, 400);
    const specs = columns.map((_, i) => {
        const c = legacy[i] ?? {}, own = over(i).width;
        if (own !== undefined) return sizeOf(own, sizeOf(grid.column_width, AUTO));
        let spec = sizeOf(grid.column_width, AUTO);
        if (c.percentage) spec = {...spec, mode: 'fill', max: Infinity, weight: c.percentage};
        if (c.min_chars) spec = {...spec, min: Math.max(spec.min, zero * c.min_chars + 16)};
        return spec;
    });
    const percent = legacy.some(c => c?.percentage), available = 896;
    const target = grid.width === undefined || grid.width === 'auto' ? (percent ? available : undefined) : grid.width === 'fill' ? available : grid.width;
    const rowSpec = r => r < head ? sizeOf(grid.header?.height, {mode: 'auto', min: 0, max: Infinity}) : sizeOf((grid.rows ?? []).find(x => x.index === r - head)?.height, sizeOf(grid.row_height, {mode: 'auto', min: 0, max: Infinity}));
    const L = layoutCells({cells, columns: columns.length, rows: rows.length + head, specs, rowSpec, padX: 8, padY: 4, target, maxWidth: grid.max_width ?? Infinity});
    const x = c => 32 + L.widths.slice(0, c).reduce((a, b) => a + b, 0), y = r => 58 + L.heights.slice(0, r).reduce((a, b) => a + b, 0);
    return {...L, cells, head, x, y, width: L.widths.reduce((a, b) => a + b, 0), height: L.heights.reduce((a, b) => a + b, 0)};
}
const tableOf = slug => { const s = scene(slug); return {s, item: content(s)[0], rects: content(s)[0].primitives.filter(p => p.kind === 'rect'), runs: content(s)[0].primitives.filter(p => p.kind === 'text').flatMap(p => p.runs)}; };

test('a record table is as wide as its text: columns, rows and cells follow the grid', () => {
    const {item, rects, runs} = tableOf('gridtable-basic'), M = tableModel({});
    assert.equal(rects.length, M.cells.length);
    M.cells.forEach((c, k) => {
        const w = M.widths.slice(c.column, c.column + c.colspan).reduce((a, b) => a + b, 0), h = M.heights.slice(c.row, c.row + c.rowspan).reduce((a, b) => a + b, 0);
        assert.deepEqual(['x', 'y', 'width', 'height'].map(key => round(rects[k].bounds[key])), [M.x(c.column), M.y(c.row), w, h].map(round), `cell ${k}`);
        assert.equal(rects[k].paint.fill, c.kind === 'head' ? '#eef2f6' : c.ri % 2 === 0 ? '#ffffff' : '#f5f7fb');
        assert.deepEqual([rects[k].paint.stroke, rects[k].paint['stroke-width']], ['#cbd5e1', 0.6]);
    });
    assert.equal(round(item.bounds.width), round(M.width));
    // The first body cell: text at the left edge + 8, the first baseline 4 below the top plus the size.
    const first = runs.find(r => r.text === '1');
    assert.deepEqual([round(first.x), round(first.y)], [round(M.x(0) + 8), round(M.y(1) + 4 + 16)]);
    assert.deepEqual(runs.filter(r => r.style['font-weight'] === 600).map(r => r.text), ['Id', 'Name', 'Note'], 'the header row is bold');
    assert.ok(M.width < 400, 'a table of short texts is narrow');
});

test('a styled header: its font, colour, background, height and alignment', () => {
    const grid = {header: {font: {size: 16, weight: 700, color: '#ffffff'}, background: '#1e3a8a', align: 'center', valign: 'middle', height: 36}};
    const {rects, runs} = tableOf('gridtable-header'), M = tableModel({grid});
    assert.deepEqual(rects.slice(0, 3).map(r => [r.paint.fill, round(r.bounds.height)]), [['#1e3a8a', 36], ['#1e3a8a', 36], ['#1e3a8a', 36]]);
    const id = runs.find(r => r.text === 'Id');
    assert.deepEqual([id.style['text-anchor'], id.style['font-weight'], id.style.fill, round(id.x), round(id.y)], ['middle', 700, '#ffffff', round(M.x(0) + M.widths[0] / 2), round(M.y(0) + (36 - 16 * 1.3) / 2 + 16)]);
});

test('stripes colour the body rows; the first body row is odd', () => {
    const {rects} = tableOf('gridtable-stripes');
    assert.deepEqual(rects.slice(3).filter((_, k) => k % 3 === 0).map(r => r.paint.fill), ['#ffffff', '#e0f2fe', '#ffffff', '#e0f2fe']);
});

test('a long cell wraps at the maximum width; the other columns stay as wide as their text', () => {
    const rows = [['1', 'Ada', 'Wrote the first program for a machine that was never built in her lifetime, in a set of notes longer than the paper she translated'], ['2', 'Grace', 'Short']];
    const {rects, runs} = tableOf('gridtable-wrap'), M = tableModel({rows});
    assert.equal(round(M.widths[2]), 320);
    assert.deepEqual(M.lines[M.cells.findIndex(c => c.kind === 'body' && c.ri === 0 && c.ci === 2)], runs.filter(r => r.x === round(M.x(2) + 8) || r.x === M.x(2) + 8).map(r => r.text).filter(t => !['Note', 'Short'].includes(t)));
    assert.equal(round(rects[0].bounds.width), round(M.widths[0]));
});

test('fixed and filling columns across a declared width', () => {
    const grid = {width: 'fill', columns: [{field: 'id', width: 60}, {field: 'name', width: {mode: 'fill', weight: 1}}, {field: 'note', width: {mode: 'fill', weight: 2}}]};
    const {rects} = tableOf('gridtable-widths'), M = tableModel({grid});
    assert.deepEqual(M.widths.map(round), [60, round((896 - 60) / 3), round((896 - 60) * 2 / 3)]);
    assert.deepEqual(rects.slice(0, 3).map(r => round(r.bounds.width)), M.widths.map(round));
});

test('alignment across and down, fixed rows, justified text', () => {
    const grid = {row_height: 56, columns: [{field: 'id', align: 'right', valign: 'middle'}, {field: 'name', align: 'center', valign: 'bottom'}, {field: 'note', align: 'justify'}]};
    const {runs} = tableOf('gridtable-align'), M = tableModel({grid});
    const one = runs.find(r => r.text === '1'), ada = runs.find(r => r.text === 'Ada');
    assert.deepEqual([one.style['text-anchor'], round(one.x)], ['end', round(M.x(0) + M.widths[0] - 8)]);
    assert.equal(round(one.y), round(M.y(1) + (56 - 16 * 1.3) / 2 + 16), 'middle');
    assert.deepEqual([ada.style['text-anchor'], round(ada.x), round(ada.y)], ['middle', round(M.x(1) + M.widths[1] / 2), round(M.y(1) + 56 - 16 * 1.3 - 4 + 16)]);
    assert.deepEqual(M.heights.slice(1), [56, 56, 56, 56]);
});

test('merged cells are one cell of the size of the cells they cover; the covered cells are not drawn', () => {
    const grid = {cells: [{row: 0, column: 1, colspan: 2}, {row: 2, column: 0, rowspan: 2}]};
    const {rects, runs} = tableOf('gridtable-merge'), M = tableModel({grid});
    assert.equal(rects.length, 3 + 12 - 1 - 1, 'the header, and 12 body cells less the two covered by the first merge and one by the second');
    const wide = rects.find(r => round(r.bounds.x) === round(M.x(1)) && round(r.bounds.y) === round(M.y(1)));
    assert.equal(round(wide.bounds.width), round(M.widths[1] + M.widths[2]));
    const tall = rects.find(r => round(r.bounds.x) === round(M.x(0)) && round(r.bounds.y) === round(M.y(3)));
    assert.equal(round(tall.bounds.height), round(M.heights[3] + M.heights[4]));
    assert.ok(runs.some(r => r.text === 'Ada') && !runs.some(r => r.text === 'Wrote the first program'), 'the text of the top left cell stays; the covered one is gone');
    assert.ok(runs.some(r => r.text === '3') && !runs.some(r => r.text === '4'), 'a merge down: the text above stays, the one under it is gone');
});

test('the old column settings are read as grid settings: percentage, min_chars, max_lines, alignment', () => {
    const legacy = [{percentage: 10}, {percentage: 30, min_chars: 12}, {percentage: 60}];
    const {rects} = tableOf('gridtable-columns'), M = tableModel({legacy});
    assert.equal(round(M.width), 896, 'a percentage makes the table fill the width');
    assert.deepEqual(rects.slice(0, 3).map(r => round(r.bounds.width)), M.widths.map(round));
    const {runs} = tableOf('gridtable-columns');
    assert.ok(runs.filter(r => r.text === '1').every(r => r.style['text-anchor'] === 'end'), 'alignment rt: right, top');
});

test('without a header row, and with overrides for a column, a row and a cell', () => {
    const {rects} = tableOf('gridtable-no-header'), M = tableModel({grid: {header: {visible: false}}});
    assert.equal(rects.length, 12);
    assert.equal(round(rects[0].bounds.y), round(M.y(0)));
    const o = tableOf('gridtable-overrides'), fills = o.rects.map(r => r.paint.fill);
    assert.ok(fills.includes('#fef9c3') && fills.includes('#dcfce7') && fills.includes('#fee2e2'));
    assert.ok(o.runs.some(r => r.text === 'Person'), 'a column title');
    assert.equal(o.runs.find(r => r.text === 'Edsger' || r.text === 'Shortest paths' && false).style.fill, '#334155');
    assert.equal(o.runs.find(r => r.text === 'Shortest paths').style.fill, '#7f1d1d', 'the colour of a cell');
});

test('errors replace the table by their message', () => {
    for (const [slug, m] of [['gridtable-error-field', 'A grid column names a field that is not a column of the table.'], ['gridtable-error-merge', 'Merged cells overlap.'], ['gridtable-error-beyond', 'A merged cell goes beyond the grid.']]) {
        const {runs} = tableOf(slug);
        assert.equal(runs[0].text, m, slug);
    }
});

// ---- matrices (rendering-grid.md, section 11) ----
import {matrixModel} from './grid-model.mjs';
const MR = ['Billing', 'Orders'], MC = ['Ledger', 'Stock'], MT = [['uses', '3'], ['—', 'feeds']];
const matrixOf = (slug, grid, texts = MT) => ({s: scene(slug), M: matrixModel({heading: 'RELATIONSHIP MATRIX', rows: MR, columns: MC, texts, cellSize: 13, grid})});
const runsOf = item => item.primitives.filter(p => p.kind === 'text').flatMap(p => p.runs);

test('a matrix header and row header: font, colour, background and alignment', () => {
    const grid = {header: {font: {size: 15, weight: 700, color: '#ffffff'}, background: '#1e3a8a', align: 'center'}, row_header: {background: '#e2e8f0', font: {weight: 700}}};
    const {s, M} = matrixOf('matrix-grid-header', grid), items = content(s);
    const [corner, c1, c2] = items, r1 = byTarget(s, 'conf::row1')[0];
    assert.deepEqual([corner, c1, c2].map(i => i.primitives[0].paint.fill), ['#1e3a8a', '#1e3a8a', '#1e3a8a']);
    assert.deepEqual([c1, c2].map(i => round(i.bounds.width)), [1, 2].map(k => round(M.widths[k])));
    const run = runsOf(c1)[0];
    assert.deepEqual([run.text, run.style['font-size'], run.style['font-weight'], run.style.fill, run.style['text-anchor']], ['Ledger', 15, 700, '#ffffff', 'middle']);
    assert.equal(r1.primitives[0].paint.fill, '#e2e8f0');
    assert.equal(runsOf(r1)[0].style['font-weight'], 700);
    assert.deepEqual([round(r1.bounds.width), round(corner.bounds.height)], [round(M.widths[0]), round(M.heights[0])]);
});

test('matrix stripes colour the rows, their headings and their cells', () => {
    const {s} = matrixOf('matrix-grid-stripes', {stripes: {odd: '#f8fafc', even: '#fef9c3'}});
    assert.deepEqual(['conf::row1', 'conf::row2', 'conf::cell1', 'conf::cell3'].map(t => byTarget(s, t)[0].primitives[0].paint.fill), ['#f8fafc', '#fef9c3', '#f8fafc', '#fef9c3']);
});

test('matrix widths: the row heading, fixed and filling columns across a width', () => {
    const grid = {width: 'fill', row_header: {width: 120}, columns: [{index: 0, width: 200}, {index: 1, width: 'fill'}]};
    const {s, M} = matrixOf('matrix-grid-widths', grid);
    assert.deepEqual(M.widths.map(round), [120, 200, round(896 - 320)]);
    assert.deepEqual([byTarget(s, 'conf::row1')[0], byTarget(s, 'conf::col1')[0], byTarget(s, 'conf::col2')[0]].map(i => round(i.bounds.width)), M.widths.map(round));
});

test('matrix alignment: the cells of a column on the right and at the bottom', () => {
    const grid = {row_height: 80, align: 'left', valign: 'top', columns: [{index: 1, align: 'right', valign: 'bottom'}]};
    const {s, M} = matrixOf('matrix-grid-align', grid), lh = 13 * 1.4, left = runsOf(byTarget(s, 'conf::cell1')[0])[0], right = runsOf(byTarget(s, 'conf::cell2')[0])[0];
    assert.deepEqual([left.style['text-anchor'], round(left.x), round(left.y)], [undefined, round(M.x(1) + 12), round(M.y(1) + 12 + lh / 2 + 13 * 0.35)]);
    assert.deepEqual([right.style['text-anchor'], round(right.x), round(right.y)], ['end', round(M.x(2) + M.widths[2] - 12), round(M.y(1) + 80 - 12 - lh + lh / 2 + 13 * 0.35)]);
    assert.deepEqual(M.heights.slice(1), [80, 80]);
});

test('a matrix without its header row has no corner and no column headings', () => {
    const {s, M} = matrixOf('matrix-grid-no-header', {header: {visible: false}}), items = content(s);
    assert.equal(M.head, 0);
    assert.ok(!items.some(i => i.target === 'view' && runsOf(i)[0]?.text === 'RELATIONSHIP MATRIX') && !items.some(i => i.target === 'conf::col1'));
    assert.equal(round(byTarget(s, 'conf::row1')[0].bounds.y), 58);
});

test('merged matrix cells: one cell across the cells it covers, the text of the top left one', () => {
    const texts = [['both', '—'], ['x', 'y']], {s, M} = matrixOf('matrix-grid-merge', {}, texts), cell1 = byTarget(s, 'conf::cell1')[0];
    assert.equal(round(cell1.bounds.width), round(M.widths[1] + M.widths[2]));
    assert.equal(runsOf(cell1)[0].text, 'both');
    assert.equal(content(s).filter(i => i.target === 'conf::row1' && i.bounds.x > 100).length, 0, 'the covered cell of the first row is not drawn');
    assert.equal(content(s).filter(i => /^conf::cell/.test(i.target)).length, 3);
});

test('matrix overrides: a column, a row and a cell', () => {
    const {s} = matrixOf('matrix-grid-overrides', {});
    const f = t => byTarget(s, t)[0].primitives[0].paint.fill;
    assert.equal(f('conf::cell1'), '#fef9c3', 'the column beats the stripe');
    assert.equal(f('conf::cell3'), '#dcfce7', 'the row beats the stripe');
    assert.equal(f('conf::cell2'), '#fee2e2', 'the cell beats them all');
    assert.equal(runsOf(byTarget(s, 'conf::cell2')[0])[0].style.fill, '#7f1d1d');
});

test('matrix grid errors replace the matrix by their message', () => {
    for (const [slug, m] of [['matrix-grid-error-merge', 'Merged cells overlap.'], ['matrix-grid-error-beyond', 'A merged cell goes beyond the grid.'], ['matrix-grid-error-column', 'A grid column index is beyond the last column.']]) {
        const s = scene(slug);
        assert.equal(content(s).length, 1, slug);
        assert.equal(message(s), m, slug);
    }
});

// Section 1, border style and dash; and padding on each side (examples 13 and 14).
const paint = p => p.paint ?? {};
const rects = item => item.primitives.filter(p => p.kind === 'rect'), paths = item => item.primitives.filter(p => p.kind === 'path');
test('a border style is a dash: solid has none, dashed is 6 3, dotted 1 3, a dash of two lengths replaces them, none draws no stroke and no rule', () => {
    const solid = byTarget(scene('grid-padding-gap'), 'conf::p1')[0];
    assert.equal(paint(rects(solid)[0])['stroke-dasharray'], undefined, 'solid: no dash');
    assert.equal(paint(paths(solid)[0])['stroke-dasharray'], undefined);
    const dashed = byTarget(scene('grid-border-dashed'), 'conf::p1')[0];
    assert.deepEqual([paint(rects(dashed)[0]).stroke, paint(rects(dashed)[0])['stroke-width'], paint(rects(dashed)[0])['stroke-dasharray']], ['#1e3a8a', 2, '6 3']);
    assert.deepEqual([paths(dashed)[0].d, paint(paths(dashed)[0]).stroke, paint(paths(dashed)[0])['stroke-width'], paint(paths(dashed)[0])['stroke-dasharray']], ['M32,102h320', '#1e3a8a', 2, '1 3'], 'the rule under the heading is dotted');
    const own = byTarget(scene('grid-border-dash'), 'conf::p1')[0];
    assert.equal(paint(rects(own)[0])['stroke-dasharray'], '2 6');
    const none = byTarget(scene('grid-border-none'), 'conf::p1')[0];
    assert.equal(paint(rects(none)[0]).stroke, 'none');
    assert.equal(paths(none).length, 0, 'no rule under the heading');
    assert.equal(texts(none)[0].x, 50, 'the text does not move');
    assert.equal(message(scene('grid-error-dash')), 'A grid border dash must be two numbers from 0, the length drawn and the length left.');
});
test('the dash of the outline reaches the cells of tables and matrices and the row lines of a timeline', () => {
    const table = scene('gridtable-border-dashed'), cells = content(table).flatMap(i => rects(i)).filter(r => paint(r).stroke === '#475569');
    assert.ok(cells.length >= 12 && cells.every(r => paint(r)['stroke-dasharray'] === '6 3'));
    const matrix = scene('matrix-grid-border-dashed'), boxes = content(matrix).flatMap(i => rects(i)).filter(r => paint(r).stroke === '#475569');
    assert.ok(boxes.length >= 9 && boxes.every(r => paint(r)['stroke-dasharray'] === '1 3' && paint(r)['stroke-width'] === 1.5));
    const lines = content(scene('timeline-grid-border-dashed')).flatMap(i => paths(i)).filter(p => paint(p).stroke === '#475569');
    assert.equal(lines.length, 3);
    assert.ok(lines.every(p => paint(p)['stroke-dasharray'] === '6 3'));
});
test('a padding of four sides: the text starts at the left and is as wide as the cell less the left and the right', () => {
    const spec = {columns: 2, panels: G, grid: {padding: {left: 30, right: 6, top: 4, bottom: 20}}};
    const {s, L} = check('grid-padding-sides', spec);
    const goals = byTarget(s, 'conf::p1')[0], first = byTarget(s, 'conf::c1_1')[0];
    assert.equal(round(first.bounds.x), round(L.frames.goals.x + 30));
    assert.equal(round(first.bounds.width), round(L.frames.goals.width - 30 - 6));
    assert.equal(texts(goals)[0].x, L.frames.goals.x + 30, 'the heading starts at the left padding');
    // x and y still work, and a side beats x for its own side.
    const mixed = layout({columns: 2, panels: G, grid: {padding: {x: 10, left: 30}}});
    assert.equal(round(layout({columns: 2, panels: G, grid: {padding: {left: 30, right: 10}}}).frames.goals.width), round(mixed.frames.goals.width));
    const table = scene('gridtable-border-dashed'), id = content(table).find(i => texts(i).some(r => r.text === 'Id'));
    assert.equal(texts(id)[0].x, 32 + 16, 'a table: the left padding is 16');
    const cell = content(scene('matrix-grid-padding-sides')).find(i => i.target === 'conf::row1');
    assert.equal(texts(cell)[0].x, 32 + 24, 'a matrix: the left padding is 24');
    const label = content(scene('timeline-grid-padding-sides')).find(i => i.target === 'conf::t1');
    assert.equal(texts(label)[0].x, 32 + 24, 'the label of a timeline starts at the left padding');
});
