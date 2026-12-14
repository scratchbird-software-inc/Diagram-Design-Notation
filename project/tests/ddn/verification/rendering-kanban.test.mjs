import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

// Recomputes the worked examples of standard/presentation/rendering-kanban.md. The model below is written from the chapter, not from
// the code: it counts text with the label estimate, wraps it, and places columns, cards, loose cards and notes by the chapter's numbers.
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..');
const dir = path.join(root, 'standard/conformance/scenes');
const load = slug => JSON.parse(readFileSync(path.join(dir, readdirSync(dir).find(f => f.endsWith(`-${slug}.scene.json`))), 'utf8'));
const item = (scene, id) => scene.items.find(i => i.target === 'conf::' + id);
const texts = it => it.primitives.filter(p => p.kind === 'text').flatMap(p => p.runs.map(r => ({text: r.text, x: r.x, y: r.y, ...r.style})));
const near = (a, b, what) => assert.ok(Math.abs(a - b) < 0.0021, `${what}: ${a} is not ${b}`);

// Section 2: the estimate and the wrapping.
const estimate = (text, size) => [...text].reduce((sum, ch) => sum + (/[^\u0000-ɏ]/u.test(ch) ? 1 : /[MW@#%]/.test(ch) ? .9 : /[il.,' :;]/.test(ch) ? .4 : .65) * size, 0) + 8;
const wrap = (text, limit, size) => {
    const lines = []; let line = '';
    for (const word of text.split(/\s+/).filter(Boolean)) { if (line && estimate(line + ' ' + word, size) > limit) { lines.push(line); line = word; } else line = line ? line + ' ' + word : word; }
    if (line) lines.push(line);
    return lines.length ? lines : [''];
};

// Sections 3 to 5: the board. A column is {title, kind, wip, cards: [{title, owner, size, blocked}]}.
const W = 220, CW = 200;
function board(columns, loose = [], notes = 0) {
    const left = 20, top = 64, out = {columns: [], cards: [], loose: []};
    const laid = columns.map((c, i) => {
        const done = c.kind === 'done', titleLines = wrap(c.title, W - 24 - 64 - (done ? 20 : 0), 14), header = 22 + 18 * titleLines.length;
        const cards = c.cards.map(k => { const lines = wrap(k.title, CW - 24, 13), meta = !!(k.owner || k.size || k.blocked); return {...k, lines, meta, height: 10 + 17 * lines.length + (meta ? 22 : 0) + 10}; });
        const stack = cards.reduce((s, k) => s + k.height, 0) + 8 * Math.max(0, cards.length - 1);
        return {...c, x: left + i * (W + 16), done, titleLines, header, cards, stack, count: c.wip ? `${cards.length} / ${c.wip}` : String(cards.length), over: !!c.wip && cards.length > c.wip};
    });
    const height = Math.max(160, ...laid.map(c => c.header + 10 + c.stack + 10));
    for (const c of laid) {
        out.columns.push({...c, bounds: {x: c.x, y: top, width: W, height}});
        let y = top + c.header + 10;
        for (const k of c.cards) { out.cards.push({...k, column: c, bounds: {x: c.x + 10, y, width: CW, height: k.height}}); y += k.height + 8; }
    }
    const bottom = top + (laid.length ? height : 0);
    loose.forEach((title, j) => { const y = bottom + 28 + 22 * j; out.loose.push({title, bounds: {x: left, y: y - 14, width: estimate(title + ' (no column)', 13) + 22, height: 18}, y}); });
    out.noteX = left + laid.length * 236 + 24; out.height = height; out.top = top;
    return out;
}
const SPRINT = [
    {title: 'To do', kind: 'start', cards: [{id: 'k1', title: 'Write the guide', size: 'M'}]},
    {title: 'Doing', wip: 3, cards: [{id: 'k2', title: 'Fix the login page', owner: 'AB', size: 'S'}, {id: 'k3', title: 'Order emails', owner: 'JM'}]},
    {title: 'Done', kind: 'done', cards: [{id: 'k4', title: 'Set up the build', owner: 'SK', size: 'L'}]},
];
const checkBounds = (scene, model, ids) => {
    model.columns.forEach((c, i) => { const it = item(scene, ids.columns[i]); assert.deepEqual(it.bounds, c.bounds, 'column ' + c.title); });
    model.cards.forEach(k => { const it = item(scene, k.id); assert.deepEqual(it.bounds, k.bounds, 'card ' + k.title); });
};

test('a board: every column as high as the highest, cards stacked 8 apart, the count, the check mark', () => {
    const scene = load('kanban-board'), model = board(SPRINT);
    assert.equal(model.height, 186);
    checkBounds(scene, model, {columns: ['c1', 'c2', 'c3']});
    assert.deepEqual(item(scene, 'c2').bounds, {x: 256, y: 64, width: 220, height: 186});
    assert.deepEqual(item(scene, 'k2').bounds, {x: 266, y: 114, width: 200, height: 59});
    assert.deepEqual(item(scene, 'k3').bounds, {x: 266, y: 181, width: 200, height: 59});
    const doing = texts(item(scene, 'c2'));
    assert.deepEqual(doing.map(t => [t.text, t.x, t.y]), [['Doing', 268, 89], ['2 / 3', 464, 89]]);
    const k2 = texts(item(scene, 'k2'));
    assert.deepEqual(k2.map(t => [t.text, t.x, t.y]), [['Fix the login page', 278, 137], ['AB', 278, 157], ['S', 454, 157]]);
    const done = item(scene, 'c3'), check = done.primitives.find(p => p.kind === 'path' && p.paint.stroke === '#16a34a');
    assert.equal(check.d, 'M504,85L508,89L515,79');
    assert.equal(texts(done)[0].x, 524);
    assert.ok(!item(scene, 'c1').primitives.some(p => p.kind === 'path' && p.paint.stroke === '#16a34a'), 'only a done column has the check mark');
    assert.deepEqual(item(scene, 'c1').primitives.slice(0, 2).map(p => p.kind === 'rect' ? [p.paint.fill, p.paint.stroke] : p.d), [['#f1f5f9', '#cbd5e1'], 'M20,104L240,104']);
});

test('a column over its limit draws its count in a pill; one at its limit does not', () => {
    const over = load('kanban-over-limit'), model = board([{title: 'Doing', wip: 2, cards: ['One', 'Two', 'Three'].map((t, i) => ({id: 'k' + (i + 1), title: t}))}]);
    assert.equal(model.height, 187);
    checkBounds(over, model, {columns: ['c1']});
    const w = estimate('3 / 2', 13);
    near(w, 43.75, 'width of the count');
    const column = item(over, 'c1'), pill = column.primitives.find(p => p.kind === 'path' && p.paint['fill-opacity'] === 0.15);
    assert.deepEqual([pill.paint.fill, pill.paint.stroke, pill.paint['stroke-width']], ['#b91c1c', '#b91c1c', 1.5]);
    const l = 20 + 220 - 12 - w, r = l + w, t = 73, b = 95;
    assert.equal(pill.d, `M${l + 11},${t}H${r - 11}Q${r},${t} ${r},${t + 11}V${b - 11}Q${r},${b} ${r - 11},${b}H${l + 11}Q${l},${b} ${l},${b - 11}V${t + 11}Q${l},${t} ${l + 11},${t}Z`);
    const count = texts(column).at(-1);
    assert.deepEqual([count.text, count['font-weight'], count['text-anchor']], ['3 / 2', 700, 'middle']);
    near(count.x, 206.125, 'centre of the count'); assert.equal(count.y, 89);
    const at = load('kanban-at-limit'), plain = texts(item(at, 'c1')).at(-1);
    assert.deepEqual([plain.text, plain.x, plain['text-anchor'], plain['font-weight']], ['2 / 2', 228, 'end', undefined]);
    assert.ok(!item(at, 'c1').primitives.some(p => p.paint?.['fill-opacity'] !== undefined));
});

test('a blocked card: a stripe 4 wide, the word blocked, moved left of the size', () => {
    const scene = load('kanban-blocked');
    const model = board([{title: 'Doing', cards: [{id: 'k1', title: 'Waiting for a reply', blocked: true}, {id: 'k2', title: 'Refund backlog', owner: 'SK', size: 'L', blocked: true}, {id: 'k3', title: 'Not blocked', owner: 'AB'}]}]);
    checkBounds(scene, model, {columns: ['c1']});
    for (const id of ['k1', 'k2']) {
        const card = item(scene, id), stripe = card.primitives.find(p => p.kind === 'rect' && p.paint.fill === '#dc2626');
        assert.deepEqual(stripe.bounds, {...card.bounds, width: 4});
        assert.equal(stripe.paint.stroke, 'none');
    }
    const only = texts(item(scene, 'k1')).find(t => t.text === 'blocked');
    assert.deepEqual([only.x, only.y, only['text-anchor'], only['font-weight']], [30 + 200 - 12, 114 + 26 + 17, 'end', 700]);
    const both = texts(item(scene, 'k2')), word = both.find(t => t.text === 'blocked'), size = both.find(t => t.text === 'L');
    assert.equal(size.x, 218);
    near(word.x, 218 - (estimate('L', 11) + 6), 'blocked is left of the size');
    assert.ok(!texts(item(scene, 'k3')).some(t => t.text === 'blocked'));
    assert.ok(!item(scene, 'k3').primitives.some(p => p.paint?.fill === '#dc2626'));
});

test('cards in no column are listed under the board', () => {
    const scene = load('kanban-no-column'), model = board([{title: 'Doing', cards: [{id: 'k1', title: 'In a column'}]}], ['Not in any column', 'Another loose card']);
    assert.equal(model.height, 160);
    model.loose.forEach((k, j) => {
        const it = item(scene, 'k' + (j + 2));
        for (const key of ['x', 'y', 'height']) assert.equal(it.bounds[key], k.bounds[key], k.title); near(it.bounds.width, k.bounds.width, k.title); assert.equal(k.y, 252 + 22 * j);
        const text = texts(it)[0];
        assert.deepEqual([text.text, text.x, text.y], [k.title + ' (no column)', 36, k.y]);
        assert.deepEqual(it.primitives[0].bounds, {x: 20, y: k.y - 10, width: 10, height: 10});
    });
});

test('a long column title wraps, a done column leaves room for its check mark; empty columns keep the minimum height', () => {
    const scene = load('kanban-done');
    const long = 'Waiting for the customer to answer', lines = wrap(long, 132, 14);
    assert.deepEqual(lines, ['Waiting for', 'the customer', 'to answer']);
    assert.ok(estimate('Waiting for the', 14) > 132);
    assert.deepEqual(wrap('Done and released', 112, 14), ['Done and', 'released']);
    const model = board([{title: long, cards: [{id: 'k1', title: 'Reply to the survey and the follow-up question about the invoice'}]}, {title: 'Done and released', kind: 'done', cards: [{id: 'k2', title: 'Internationalisation'}]}]);
    assert.equal(model.columns[0].header, 76);
    checkBounds(scene, model, {columns: ['c1', 'c2']});
    assert.deepEqual(texts(item(scene, 'c1')).slice(0, 3).map(t => [t.text, t.x, t.y]), [['Waiting for', 32, 89], ['the customer', 32, 107], ['to answer', 32, 125]]);
    assert.deepEqual(texts(item(scene, 'k1')).map(t => t.text), wrap('Reply to the survey and the follow-up question about the invoice', 176, 13));
    const empty = load('kanban-empty'), m = board([{title: 'To do', kind: 'start', cards: []}, {title: 'Done', kind: 'done', cards: []}]);
    assert.equal(m.height, 160);
    assert.deepEqual(item(empty, 'c2').bounds, m.columns[1].bounds);
});

test('a note stands to the right of the last column', () => {
    const scene = load('kanban-note'), model = board(SPRINT);
    assert.equal(model.noteX, 752);
    assert.deepEqual(item(scene, 'n1').bounds, {x: 752, y: 64, width: 220, height: 60});
});
