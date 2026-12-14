import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

// Recomputes the worked examples of standard/presentation/rendering-flow-metrics.md. The model below is written from the chapter, not from
// the code: it reads the dates, derives the figures by the chapter's counting rules, and places tiles, axis, bars and legend by its numbers.
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..');
const dir = path.join(root, 'standard/conformance/scenes');
const load = slug => JSON.parse(readFileSync(path.join(dir, readdirSync(dir).find(f => f.endsWith(`-${slug}.scene.json`))), 'utf8'));
const item = (scene, id) => scene.items.find(i => i.target === 'conf::' + id);
const marks = scene => scene.items.filter(i => i.target === 'view' && i.layer === 'content');
const texts = it => it.primitives.filter(p => p.kind === 'text').flatMap(p => p.runs.map(r => ({text: r.text, x: r.x, y: r.y, size: r.style['font-size'], ...(r.style['text-anchor'] ? {anchor: r.style['text-anchor']} : {})})));
const near = (a, b, what) => assert.ok(Math.abs(a - b) < 0.0021, `${what}: ${a} is not ${b}`);

// Section 2: the estimate and the wrapping.
const estimate = (text, size) => [...text].reduce((sum, ch) => sum + (/[^\u0000-ɏ]/u.test(ch) ? 1 : /[MW@#%]/.test(ch) ? .9 : /[il.,' :;]/.test(ch) ? .4 : .65) * size, 0) + 8;
const wrap = (text, limit, size) => {
    const lines = []; let line = '';
    for (const word of text.split(/\s+/).filter(Boolean)) { if (line && estimate(line + ' ' + word, size) > limit) { lines.push(line); line = word; } else line = line ? line + ' ' + word : word; }
    if (line) lines.push(line);
    return lines.length ? lines : [''];
};

// Section 3: days. A date is a whole day; a difference is a whole number of days.
const day = text => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text); return Math.round(Date.UTC(+m[1], +m[2] - 1, +m[3]) / 86400000); };
const iso = n => new Date(n * 86400000).toISOString().slice(0, 10);
const oneDecimal = (sum, n) => { if (!n) return 'n/a'; const tenths = Math.floor((20 * sum + n) / (2 * n)); return `${Math.floor(tenths / 10)}.${tenths % 10}`; };
const plural = (n, one, many) => n === 1 ? one : many;

// Sections 4 to 8: the picture. An item is {id, title, class, arrived, started, finished} (dates as written).
const PALETTE = ['#2563eb', '#d97706', '#059669', '#7c3aed', '#db2777', '#0891b2'], NEUTRAL = '#64748b';
function model(items, cutoffText, windowText) {
    const cutoff = day(cutoffText), left = 20, top = 64, WIDTH = 848, TILE = 200, GAP = 16, PLOT_L = 216, PLOT_W = 616, BAR = 14;
    const kept = items.filter(i => ![i.arrived, i.started, i.finished].some(d => d && day(d) > cutoff));
    const D = k => i => i[k] ? day(i[k]) : undefined;
    const arrivals = kept.map(D('arrived')).filter(d => d !== undefined), everything = kept.flatMap(i => [i.arrived, i.started, i.finished]).filter(Boolean).map(day);
    const windowStart = windowText ? day(windowText) : arrivals.length ? Math.min(...arrivals) : everything.length ? Math.min(...everything) : cutoff;
    const progress = kept.filter(i => i.started && !i.finished), done = kept.filter(i => i.finished && day(i.finished) >= windowStart);
    const sum = done.reduce((s, i) => s + day(i.finished) - day(i.started), 0);
    let oldest; for (const i of progress) if (!oldest || cutoff - day(i.started) > cutoff - day(oldest.started)) oldest = i;
    const windowDays = cutoff - windowStart;
    const tiles = [
        {head: 'WIP', value: String(progress.length), unit: plural(progress.length, 'item', 'items'), meaning: 'Started and not yet finished at the cutoff'},
        {head: 'Throughput', value: String(done.length), unit: `${plural(done.length, 'item', 'items')} in ${windowDays} ${plural(windowDays, 'day', 'days')}`, meaning: 'Finished inside the window'},
        {head: 'Average cycle time', value: oneDecimal(sum, done.length), unit: done.length ? 'days' : 'no item finished in the window', meaning: 'Finished minus started, averaged'},
        oldest ? {head: 'Oldest age', value: String(cutoff - day(oldest.started)), unit: `${plural(cutoff - day(oldest.started), 'day', 'days')}: ${oldest.title}`, meaning: 'Cutoff minus started, oldest item in progress'}
            : {head: 'Oldest age', value: 'n/a', unit: 'nothing in progress', meaning: 'Cutoff minus started, oldest item in progress'},
    ].map(t => ({...t, unitLines: wrap(t.unit, 172, 12), meaningLines: wrap(t.meaning, 172, 11)}));
    const U = Math.max(1, ...tiles.map(t => t.unitLines.length)), M = Math.max(1, ...tiles.map(t => t.meaningLines.length));
    const tileHeight = 82 + 15 * (U - 1) + 20 + 14 * (M - 1) + 14, bottom = top + tileHeight;
    const classes = []; for (const i of items) if (i.class && !classes.includes(i.class) && kept.includes(i)) classes.push(i.class);
    const colour = i => i.class ? PALETTE[classes.indexOf(i.class) % 6] : NEUTRAL;
    const drawn = kept.filter(i => i.arrived || i.started || i.finished);
    const axisStart = Math.min(cutoff, windowStart, ...drawn.flatMap(i => [i.arrived, i.started, i.finished]).filter(Boolean).map(day));
    const span = Math.max(1, cutoff - axisStart), X = d => left + PLOT_L + (d - axisStart) * PLOT_W / span;
    const step = [1, 2, 5, 7, 14, 30, 60, 90, 180, 365, 730, 1825, 3650].find(s => s * PLOT_W / span >= 72) ?? 3650;
    const axisTop = bottom + 36; let y = axisTop + 14;
    const rows = kept.map(i => { const lines = wrap(i.title, 192, 12), height = 12 + 16 * lines.length, row = {...i, lines, height, y}; y += height + 4; return row; });
    const rowsBottom = rows.length ? y - 4 : axisTop + 14;
    return {cutoff, windowStart, windowDays, tiles, tileHeight, bottom, axisStart, span, X, step, axisTop, rows, rowsBottom, classes, colour, sum, count: done.length, wip: progress.length, oldest, left, top, WIDTH, TILE, GAP, BAR};
}

const WORK = [
    {id: 'w1', title: 'Fix the order emails', class: 'bug', arrived: '2026-03-02', started: '2026-03-04', finished: '2026-03-09'},
    {id: 'w2', title: 'Rewrite the help search', class: 'feature', arrived: '2026-03-02', started: '2026-03-10'},
    {id: 'w3', title: 'Refund backlog', class: 'bug', arrived: '2026-03-03', started: '2026-03-05', finished: '2026-03-17'},
    {id: 'w4', title: 'Welcome message', class: 'feature', arrived: '2026-03-12', started: '2026-03-23'},
    {id: 'w5', title: 'Train two new agents', arrived: '2026-03-24'},
    {id: 'w6', title: 'Update the holiday hours', class: 'chore', arrived: '2026-03-25', started: '2026-03-26', finished: '2026-03-26'},
];

function checkPicture(scene, m) {
    const [tiles, axis] = marks(scene);
    assert.deepEqual(tiles.bounds, {x: m.left, y: m.top, width: m.WIDTH, height: m.tileHeight}, 'the tiles are one block 848 wide');
    const tileTexts = texts(tiles), U = Math.max(1, ...m.tiles.map(t => t.unitLines.length));
    const expected = m.tiles.flatMap((t, k) => {
        const x = m.left + k * (m.TILE + m.GAP) + 14;
        return [{text: t.head, x, y: m.top + 24, size: 13}, {text: t.value, x, y: m.top + 62, size: 30},
            ...t.unitLines.map((l, j) => ({text: l, x, y: m.top + 82 + 15 * j, size: 12})), ...t.meaningLines.map((l, j) => ({text: l, x, y: m.top + 82 + 15 * (U - 1) + 20 + 14 * j, size: 11}))];
    });
    assert.deepEqual(tileTexts.map(t => [t.text, t.x, t.y, t.size]), expected.map(t => [t.text, t.x, t.y, t.size]), 'the four tiles');
    const rects = tiles.primitives.filter(p => p.kind === 'rect').map(p => p.bounds);
    assert.deepEqual(rects, m.tiles.map((_, k) => ({x: m.left + k * 216, y: m.top, width: 200, height: m.tileHeight})), 'tile boxes');
    assert.deepEqual(axis.bounds, {x: m.left, y: m.axisTop - 12, width: 848, height: m.rowsBottom + 46 - (m.axisTop - 12)}, 'the axis block');
    const ticks = texts(axis).filter(t => t.anchor === 'middle');
    const days = []; for (let d = m.axisStart; d <= m.cutoff; d += m.step) days.push(d);
    assert.deepEqual(ticks.map(t => [t.text, t.x, t.y]), days.map(d => [iso(d), m.X(d), m.axisTop]).map(([t, x, y]) => [t, Math.round(x * 1000) / 1000, y]), 'a date at every tick');
    const cut = texts(axis).find(t => t.text.startsWith('Cutoff'));
    assert.deepEqual([cut.text, cut.x, cut.y], ['Cutoff ' + iso(m.cutoff), m.left + 216 + 616, m.rowsBottom + 18], 'the cutoff caption');
    for (const r of m.rows) {
        const it = item(scene, r.id);
        assert.deepEqual(it.bounds, {x: m.left, y: r.y, width: 848, height: r.height}, 'row ' + r.title);
        assert.deepEqual(texts(it).map(t => [t.text, t.x, t.y]), r.lines.map((l, k) => [l, m.left, r.y + 18 + 16 * k]), 'label ' + r.title);
        const shape = it.primitives.find(p => p.kind !== 'text'), barY = r.y + (r.height - m.BAR) / 2;
        if (r.finished) {
            const x0 = m.X(day(r.started)), x1 = m.X(day(r.finished));
            near(shape.bounds.x, x0, 'bar start ' + r.title); near(shape.bounds.width, Math.max(x1 - x0, 2), 'bar width ' + r.title); near(shape.bounds.y, barY, 'bar y'); assert.equal(shape.bounds.height, 14);
            assert.equal(shape.paint.fill, m.colour(r));
        } else if (r.started) {
            const x0 = m.X(day(r.started)), x1 = Math.max(m.X(m.cutoff), x0 + 8);
            const nums = shape.d.match(/-?\d+(\.\d+)?/g).map(Number);
            const want = [x0, barY, x1 - 8, barY, x1, barY + 7, x1 - 8, barY + 14, x0, barY + 14];
            want.forEach((v, k) => near(nums[k], v, 'arrow point ' + k + ' of ' + r.title)); assert.equal(shape.paint.fill, m.colour(r));
        } else if (r.arrived) {
            near(shape.bounds.x, m.X(day(r.arrived)), 'stub ' + r.title); assert.equal(shape.bounds.width, 6); assert.equal(shape.paint.fill, 'none'); assert.equal(shape.paint.stroke, m.colour(r));
        }
    }
}

test('the figures: WIP, throughput, average cycle time and oldest age are computed from the dates', () => {
    const m = model(WORK, '2026-03-31');
    assert.deepEqual([m.wip, m.count, m.windowDays, m.sum, m.tiles[2].value, m.tiles[3].value], [2, 3, 29, 17, '5.7', '21']);
    assert.equal(m.oldest.title, 'Rewrite the help search');
    const scene = load('flow-board'), [tiles] = marks(scene), t = texts(tiles);
    assert.deepEqual(['WIP', '2', 'Throughput', '3', 'items in 29 days', 'Average cycle time', '5.7', 'Oldest age', '21'].every(s => t.some(x => x.text === s)), true);
});

test('a board with every status: tiles, axis, bars, stub, arrow, class colours', () => {
    const scene = load('flow-board'), m = model(WORK, '2026-03-31');
    checkPicture(scene, m);
    assert.deepEqual(m.classes, ['bug', 'feature', 'chore']);
    assert.equal(m.step, 5); assert.equal(m.axisStart, day('2026-03-02'));
});

test('no item finished: the average is n/a and says so', () => {
    const items = [WORK[1], WORK[3], WORK[4]], scene = load('flow-none-finished'), m = model(items, '2026-03-31');
    assert.equal(m.tiles[2].value, 'n/a'); assert.equal(m.tiles[1].value, '0');
    checkPicture(scene, m);
});

test('the oldest item in progress: its age and title, the tile grows with a wrapped title', () => {
    const items = [{id: 'o1', title: 'Quick fix', started: '2026-03-20'}, {id: 'o2', title: 'Replace the billing system and move every customer record to the new database', started: '2026-02-10'}, {id: 'o3', title: 'Small change', started: '2026-03-25'}];
    const m = model(items, '2026-03-31'), scene = load('flow-oldest');
    assert.equal(m.tiles[3].value, '49'); assert.ok(m.tiles[3].unitLines.length > 1);
    checkPicture(scene, m);
});

test('waiting items: only stubs; the average and the oldest age are n/a', () => {
    const items = [{id: 'q1', title: 'Request one', arrived: '2026-03-02'}, {id: 'q2', title: 'Request two', arrived: '2026-03-16'}, {id: 'q3', title: 'Request three', arrived: '2026-03-30'}];
    const m = model(items, '2026-03-31'); assert.deepEqual([m.tiles[0].value, m.tiles[3].value], ['0', 'n/a']);
    checkPicture(load('flow-waiting'), m);
});

test('the same day: cycle time 0 and a bar 2 pixels wide', () => {
    const items = [{id: 's1', title: 'Quick job', started: '2026-03-10', finished: '2026-03-10'}, {id: 's2', title: 'Long job', started: '2026-03-01', finished: '2026-03-30'}];
    const m = model(items, '2026-03-31'); assert.equal(m.sum, 29);
    assert.equal(m.tiles[2].value, '14.5');
    checkPicture(load('flow-same-day'), m);
    const bar = item(load('flow-same-day'), 's1').primitives.find(p => p.kind === 'rect');
    assert.ok(bar.bounds.width >= 2);
});

test('a window start leaves out earlier finishes', () => {
    const m = model(WORK, '2026-03-31', '2026-03-10');
    assert.deepEqual([m.windowDays, m.count], [21, 2]);
    checkPicture(load('flow-window'), m);
});

test('an item with a date after the cutoff is not drawn and not counted', () => {
    const items = [...WORK.slice(0, 2), {id: 'a1', title: 'Future item', started: '2026-04-05'}], scene = load('flow-after-cutoff'), m = model(items, '2026-03-31');
    assert.equal(item(scene, 'a1'), undefined);
    assert.equal(m.rows.length, 2);
    checkPicture(scene, m);
});

test('a long span: ticks are further apart (step by the 72-pixel rule)', () => {
    const items = [{id: 'm1', title: 'Early item', started: '2025-01-06', finished: '2025-02-20'}, {id: 'm2', title: 'Late item', started: '2026-01-12'}];
    const m = model(items, '2026-03-31'); assert.equal(m.step, 60);
    checkPicture(load('flow-many-days'), m);
});

test('the step is the smallest of the list that leaves 72 pixels between ticks', () => {
    for (const [span, step] of [[10, 2], [50, 7], [100, 14], [300, 60], [600, 90], [1000, 180]]) assert.equal([1, 2, 5, 7, 14, 30, 60, 90, 180, 365, 730, 1825, 3650].find(s => s * 616 / span >= 72), step, 'span ' + span);
});

test('the average is rounded half up by whole numbers', () => {
    for (const [sum, n, text] of [[29, 5, '5.8'], [11, 2, '5.5'], [17, 3, '5.7'], [1, 8, '0.1'], [3, 8, '0.4'], [0, 3, '0.0'], [0, 0, 'n/a']]) assert.equal(oneDecimal(sum, n), text);
});

test('an item with an error in its dates has a row without a bar', () => {
    const scene = load('flow-error-no-start'), it = item(scene, 'e1');
    assert.equal(it.primitives.filter(p => p.kind !== 'text').length, 0);
    assert.ok(texts(it).some(t => t.text.endsWith('(check its dates)')));
});

test('no cutoff: one line asks for it, in place of the figures', () => {
    const scene = load('flow-no-cutoff'), [block] = marks(scene);
    assert.equal(marks(scene).length, 1);
    assert.deepEqual(texts(block).map(t => t.text), ['Add a cutoff date (projection.options.cutoff, YYYY-MM-DD) to see the figures.']);
});

test('the night theme moves nothing: the same bounds as the standard drawing', () => {
    const a = load('flow-dark'), b = load('flow-board');
    const content = s => s.items.filter(i => i.layer === 'content').map(i => i.bounds);
    assert.deepEqual(content(a), content(b));
});
