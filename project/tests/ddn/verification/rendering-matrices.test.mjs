import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

// Recomputes the worked examples of standard/presentation/rendering-matrices.md from the conformance scenes.
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..');
const dir = path.join(root, 'standard/conformance/scenes');
const load = slug => JSON.parse(readFileSync(path.join(dir, readdirSync(dir).find(f => f.endsWith(`-${slug}.scene.json`))), 'utf8'));
const round = v => Math.round(v * 1000) / 1000;
const content = scene => scene.items.filter(i => i.layer === 'content');
const text = item => item.primitives.filter(p => p.kind === 'text').flatMap(p => p.runs);
const message = scene => content(scene)[0].primitives[0].runs[0].text;
const cells = scene => content(scene).filter(i => i.bounds.y >= 133 && i.target !== 'view' && i.bounds.x > 100);
const fill = item => item.primitives[0].paint.fill;
const byTarget = (scene, target) => content(scene).filter(i => i.target === target);
const rgb = f => f.match(/\d+/g).map(Number);
// The ramp of rendering-matrices.md, section 6, computed here from its words.
const ramp = (steps, t) => {
    const p = Math.max(0, Math.min(1, t)) * (steps.length - 1), i = Math.min(steps.length - 2, Math.floor(p)), r = p - i;
    const hex = c => [1, 3, 5].map(o => parseInt(c.slice(o, o + 2), 16));
    const a = hex(steps[i]), b = hex(steps[i + 1]);
    return `rgb(${a.map((v, k) => Math.round(v * (1 - r) + b[k] * r)).join(',')})`;
};
const BLUE = ['#E5F0FB', '#225784'];

test('the layout of a RACI matrix: heading column 230, equal cells of 160 (the cap), rows of 62', () => {
    const s = load('matrix-raci'), all = content(s);
    const [heading, c1, c2, c3] = all;
    assert.deepEqual([heading.bounds.x, heading.bounds.y, heading.bounds.width, heading.bounds.height], [32, 58, 230, 75]);
    assert.deepEqual([c1, c2, c3].map(c => c.bounds.x), [262, 422, 582]);
    assert.deepEqual([c1, c2, c3].map(c => c.bounds.width), [160, 160, 160]);
    assert.equal(Math.min(160, (896 - 230) / 3), 160);
    const rows = all.filter(i => ['conf::row1', 'conf::row2', 'conf::row3'].includes(i.target) && i.bounds.x === 32);
    assert.deepEqual(rows.map(r => [r.bounds.y, r.bounds.height]), [[133, 62], [195, 62], [257, 62]]);
    assert.deepEqual(rows.map(r => fill(r)), ['#ffffff', '#f5f7fb', '#ffffff']);
    // A cell's text is centred, with its baseline at the middle of the row + 17 × 0.35.
    const a = byTarget(s, 'conf::cell1')[0], run = text(a)[0];
    assert.equal(run.text, 'A');
    assert.equal(run.x, 262 + 80);
    assert.equal(round(run.y), round(133 + 31 + 17 * 0.35));
    assert.equal(run.style['font-size'], 17);
    assert.equal(run.style['text-anchor'], 'middle');
    assert.equal(run.style['font-weight'], 600);
    // The empty cell belongs to its row, shows a dash, and the caption follows the last row.
    const empty = all.filter(i => i.target === 'conf::row3' && i.bounds.x === 422);
    assert.equal(empty.length, 1);
    assert.equal(text(empty[0])[0].text, '—');
    const caption = all.at(-1);
    assert.deepEqual([caption.bounds.y, caption.bounds.width, caption.bounds.height], [319, 710, 40]);
    assert.equal(text(caption)[0].text, 'R responsible · A accountable · C consulted · I informed. One A and at least one R per row.');
    assert.equal(text(caption)[0].x, 44);
    assert.equal(text(caption)[0].y, 339);
    assert.equal(text(heading)[0].text, 'ACTIVITY / RESPONSIBILITY');
});

test('a RACI matrix draws a row with two A or no R, and an unknown code, as it is', () => {
    for (const slug of ['matrix-raci-two-a', 'matrix-raci-no-r', 'matrix-raci-bad']) assert.equal(content(load(slug)).length, 10, slug);
    assert.equal(text(byTarget(load('matrix-raci-bad'), 'conf::cell2')[0])[0].text, 'X');
    assert.equal(text(byTarget(load('matrix-raci-two-a'), 'conf::cell2')[0])[0].text, 'A');
});

test('duplicates: joined with a slash, first, last, sum; error draws the joined text', () => {
    const cellText = slug => text(byTarget(load(slug), 'conf::cell1')[0])[0].text;
    assert.equal(cellText('matrix-relations-join'), '2 / 5');
    assert.equal(cellText('matrix-relations-first'), '2');
    assert.equal(cellText('matrix-relations-last'), '5');
    assert.equal(cellText('matrix-relations-sum'), '7');
    assert.equal(cellText('matrix-relations-error'), '2 / 5');
    assert.equal(cellText('matrix-raci-duplicate'), 'A / R');
    // A sum that cannot be made is a dash and an error is reported.
    assert.equal(cellText('matrix-relations-sum-text'), '—');
    // A cell is drawn in size 13 in a relationship matrix, 17 in the others.
    assert.equal(text(byTarget(load('matrix-relations'), 'conf::cell1')[0])[0].style['font-size'], 13);
    assert.equal(text(byTarget(load('matrix-crud'), 'conf::cell1')[0])[0].text, 'CU');
});

test('a cell without a value shows the title of its relation; an empty cell shows a dash', () => {
    const s = load('matrix-relations-title');
    assert.deepEqual(['conf::cell1', 'conf::cell2'].map(t => text(byTarget(s, t)[0])[0].text), ['posts to', 'reads']);
});

test('a long row title widens the heading column to its width + 32 and the cells are 160 wide at most', () => {
    const s = load('matrix-relations-long'), all = content(s);
    const heading = all[0].bounds.width;
    assert.equal(round(heading), 313.563);
    assert.equal(Math.min(160, round((896 - heading) / 2)), 160);
    assert.equal(all[1].bounds.width, 160);
    // The long column title wraps in four lines inside the cell width less 24, so the heading is 106 high.
    assert.deepEqual(text(all[1]).map(r => r.text), ['Quarterly', 'reconciliation of', 'intercompany', 'balances']);
    assert.equal(text(all[1])[1].y - text(all[1])[0].y, 19);
    assert.equal(all[0].bounds.height, 106);
});

test('a declared width widens the surface, not the cells: they stay 160 wide', () => {
    const s = load('matrix-relations-width'), all = content(s);
    assert.deepEqual([all[1].bounds.width, all[2].bounds.x], [160, 422]);
    assert.equal(Math.min(160, (1200 - 230) / 2), 160);
    assert.equal(all.at(-1).bounds.width, 550);
});

test('errors replace the matrix by their message', () => {
    for (const [slug, m] of [
        ['matrix-raci-join', 'Responsibility and CRUD cells cannot merge duplicate assignments.'],
        ['matrix-bcg-three', 'Strategy matrices require exactly two rows and two columns.'],
        ['matrix-heatmap-two', 'Encoded heatmap cells require exactly one contribution.'],
        ['matrix-heatmap-mode', 'Heatmap mode must be numeric, categorical or threshold.'],
        ['matrix-no-relation', 'Choose the matrix relation role.'],
        ['matrix-columns-many', 'Matrix exceeds 40 columns or 5,000 cells.'],
    ]) {
        const s = load(slug);
        assert.equal(content(s).length, 1, slug);
        assert.equal(message(s), m, slug);
        assert.deepEqual(content(s)[0].primitives[0].runs[0].x, 40);
        assert.deepEqual(content(s)[0].primitives[0].runs[0].y, 82);
    }
});

test('the heatmap ramp: default domain from 0 (or the lowest value) to the highest (or 1)', () => {
    const s = load('matrix-heatmap'), v = { cell1: 1, cell2: 4, cell3: 9 };
    for (const [t, value] of Object.entries(v)) assert.equal(fill(byTarget(s, 'conf::' + t)[0]), ramp(BLUE, (value - 0) / (9 - 0)), t);
    assert.equal(fill(byTarget(s, 'conf::cell3')[0]), 'rgb(34,87,132)');
    // Text turns white on a dark cell: 0.299 R + 0.587 G + 0.114 B < 145.
    const lum = f => { const [r, g, b] = rgb(f); return 0.299 * r + 0.587 * g + 0.114 * b; };
    for (const t of ['cell1', 'cell2', 'cell3']) {
        const item = byTarget(s, 'conf::' + t)[0];
        assert.equal(text(item)[0].style.fill, lum(fill(item)) < 145 ? '#ffffff' : '#1f2933', t);
    }
    // A missing cell is "— no record" on its row colour, in the dark text colour.
    const missing = content(s).filter(i => i.target === 'conf::row2' && i.bounds.x === 422)[0];
    assert.equal(text(missing)[0].text, '— no record');
    assert.equal(fill(missing), '#f5f7fb');
});

test('the heatmap scale: 64 swatches, five ticks, the values to five significant digits', () => {
    const s = load('matrix-heatmap'), legend = content(s).find(i => i.primitives.length === 74);
    const swatches = legend.primitives.filter(p => p.kind === 'rect');
    assert.equal(swatches.length, 64);
    assert.equal(round(swatches[0].bounds.width), round(308 / 64 + 0.1));
    assert.equal(swatches[0].bounds.y, 275);
    assert.equal(swatches[0].paint.stroke, 'none');
    assert.deepEqual(swatches.slice(0, 2).map(p => p.paint.fill), [0, 1].map(i => ramp(BLUE, i / 63)));
    assert.equal(swatches[63].paint.fill, 'rgb(34,87,132)');
    const ticks = legend.primitives.filter(p => p.kind === 'path').map(p => p.d);
    assert.deepEqual(ticks, [0, 1, 2, 3, 4].map(i => `M${262 + 77 * i},287v5`));
    assert.deepEqual(text(legend).map(r => r.text), ['0', '2.25', '4.5', '6.75', '9']);
    assert.deepEqual(text(legend).map(r => r.style['text-anchor']), ['start', 'middle', 'middle', 'middle', 'end']);
    // The legend is 44 high; the caption follows it by 30.
    assert.deepEqual([legend.bounds.y, legend.bounds.height], [275, 44]);
    assert.equal(content(s).at(-1).bounds.y, 257 + 18 + 44 + 30 - 18);
});

test('the other numeric scales: a declared domain, a diverging scale, declared colours', () => {
    const d = load('matrix-heatmap-domain');
    assert.deepEqual(['cell1', 'cell2', 'cell3'].map(t => fill(byTarget(d, 'conf::' + t)[0])), [1, 4, 9].map(v => ramp(BLUE, v / 20)));
    const v = load('matrix-heatmap-diverging'), DIV = ['#2166ac', '#f7f7f7', '#b2182b'];
    assert.deepEqual(['cell1', 'cell2', 'cell3'].map(t => fill(byTarget(v, 'conf::' + t)[0])), [-5, 0, 5].map(x => ramp(DIV, (x + 5) / 10)));
    assert.equal(fill(byTarget(v, 'conf::cell2')[0]), 'rgb(247,247,247)');
    const c = load('matrix-heatmap-colors');
    assert.deepEqual(['cell1', 'cell2', 'cell3'].map(t => fill(byTarget(c, 'conf::' + t)[0])), [1, 4, 9].map(x => ramp(['#fef3c7', '#b45309'], x / 9)));
    // A value outside a declared domain keeps the row colour and the matrix is drawn.
    const o = load('matrix-heatmap-outside');
    assert.equal(fill(byTarget(o, 'conf::cell3')[0]), '#f5f7fb');
    assert.equal(fill(byTarget(o, 'conf::cell2')[0]), ramp(BLUE, 4 / 5));
});

test('categorical heatmaps: the colour of a label is spread over the ramp in the order of the labels', () => {
    const s = load('matrix-heatmap-categorical');
    assert.deepEqual(['cell1', 'cell2', 'cell3'].map(t => text(byTarget(s, 'conf::' + t)[0])[0].text), ['low', 'high', 'mid']);
    assert.deepEqual(['cell1', 'cell2', 'cell3'].map(t => fill(byTarget(s, 'conf::' + t)[0])), [0, 2, 1].map(i => ramp(BLUE, i / 2)));
    const legend = content(s).find(i => i.primitives.length === 6);
    assert.deepEqual(text(legend).map(r => r.text), ['low', 'mid', 'high']);
    assert.deepEqual(legend.primitives.filter(p => p.kind === 'rect').map(p => p.bounds.x), [262, 310.063, 359.098].map(x => x - 0).map(x => x));
});

test('threshold heatmaps: lower-inclusive bands, the last includes its upper edge', () => {
    const r = load('matrix-heatmap-threshold');
    assert.deepEqual(['cell1', 'cell2', 'cell3'].map(t => text(byTarget(r, 'conf::' + t)[0])[0].text), ['low · 1', 'mid · 4', 'high · 9']);
    assert.deepEqual(['cell1', 'cell2', 'cell3'].map(t => fill(byTarget(r, 'conf::' + t)[0])), [0, 1, 2].map(i => ramp(BLUE, i / 2)));
    const legend = content(r).find(i => i.primitives.length === 6);
    assert.deepEqual(text(legend).map(x => x.text), ['Below 3', '3–8', '8 and above']);
    const b = load('matrix-heatmap-boundaries');
    assert.deepEqual(['cell1', 'cell2', 'cell3'].map(t => text(byTarget(b, 'conf::' + t)[0])[0].text), ['a · 1', 'b · 4', 'c · 9']);
    assert.deepEqual(['cell1', 'cell2', 'cell3'].map(t => fill(byTarget(b, 'conf::' + t)[0])), [0, 1, 2].map(i => ramp(BLUE, i / 2)));
    const legendB = content(b).find(i => i.primitives.length === 6);
    assert.deepEqual(text(legendB).map(x => x.text), ['a [0, 2)', 'b [2, 5)', 'c [5, 9]']);
});

test('a categorical value outside the declared labels leaves its cell on the row colour', () => {
    const s = load('matrix-heatmap-categorical-unknown');
    const cell = content(s).find(i => i.target === 'conf::cell2');
    assert.equal(fill(cell), '#ffffff');
    assert.equal(text(cell)[0].text, 'other');
});

test('strategy matrices: two by two, notes joined in a cell', () => {
    for (const [slug, head] of [['matrix-bcg', 'GROWTH / SHARE MATRIX'], ['matrix-ansoff', 'PRODUCT / MARKET MATRIX'], ['matrix-tows', 'TOWS STRATEGY MATRIX']]) assert.equal(text(content(load(slug))[0])[0].text, head);
    assert.deepEqual(text(byTarget(load('matrix-tows'), 'conf::cell1')[0]).map(r => r.text), ['Use brand /', 'Expand']);
    assert.equal(content(load('matrix-ansoff')).filter(i => i.target.startsWith('conf::cell')).length, 4);
});

test('a story map: stories by their title, joined; a story in two cells or not a task is reported', () => {
    const s = load('matrix-storymap');
    assert.equal(text(byTarget(s, 'conf::cell1')[0])[0].text, 'Sign up / Log in');
    assert.equal(text(byTarget(s, 'conf::cell4')[0])[0].text, 'Pay');
    assert.equal(text(byTarget(load('matrix-storymap-note'), 'conf::cell1')[0])[0].text, '—');
    const twice = load('matrix-storymap-twice');
    assert.deepEqual(['conf::cell1', 'conf::cell2'].map(t => text(byTarget(twice, t)[0])[0].text), ['Sign up', 'Sign up']);
});

test('a failing cell is outlined in red, inside its box; a good cell is not', () => {
    const outline = item => item.primitives.filter(p => p.kind === 'rect' && p.paint.stroke === '#dc2626');
    const bad = byTarget(load('matrix-raci-bad'), 'conf::cell2')[0], ok = byTarget(load('matrix-raci-bad'), 'conf::cell1')[0];
    assert.equal(outline(ok).length, 0);
    assert.equal(outline(bad).length, 1);
    const box = bad.bounds, o = outline(bad)[0];
    assert.deepEqual([o.bounds.x, o.bounds.y, o.bounds.width, o.bounds.height], [box.x + 1, box.y + 1, box.width - 2, box.height - 2]);
    assert.equal(o.paint.fill, 'none');
    assert.equal(o.paint['stroke-width'], 2);
    // The other cell failures: a repeated letter, a duplicate, a sum of text, a value outside the domain, a story that is not a task.
    for (const [slug, target] of [['matrix-crud-repeat', 'conf::cell1'], ['matrix-raci-duplicate', 'conf::cell1'], ['matrix-relations-sum-text', 'conf::cell1'], ['matrix-heatmap-outside', 'conf::cell3'], ['matrix-storymap-twice', 'conf::cell2']]) assert.equal(outline(byTarget(load(slug), target)[0]).length, 1, slug);
});

test('a heatmap colour that is not #rgb or #rrggbb replaces the matrix by its message', () => {
    const s = load('matrix-heatmap-named');
    assert.equal(content(s).length, 1);
    assert.equal(message(s), 'Heatmap colors must be #rgb or #rrggbb.');
});
