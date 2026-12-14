import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

// Recomputes the worked examples of standard/presentation/rendering-resource-load.md. The model below is written from the chapter, not
// from the code: it reads the dates, derives the buckets, loads and lanes by the chapter's counting rules, and places the header, rows,
// bars and strip by its numbers.
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..');
const dir = path.join(root, 'standard/conformance/scenes');
const load = slug => JSON.parse(readFileSync(path.join(dir, readdirSync(dir).find(f => f.endsWith(`-${slug}.scene.json`))), 'utf8'));
const item = (scene, id) => scene.items.find(i => i.target === 'conf::' + id);
const marks = scene => scene.items.filter(i => i.target === 'view' && i.layer === 'content');
const texts = it => it.primitives.filter(p => p.kind === 'text').flatMap(p => p.runs.map(r => ({text: r.text, x: r.x, y: r.y, size: r.style['font-size'], fill: r.style.fill, opacity: r.style.opacity, ...(r.style['text-anchor'] ? {anchor: r.style['text-anchor']} : {})})));

// Section 2: the estimate and the wrapping.
const estimate = (text, size) => [...text].reduce((sum, ch) => sum + (/[^\u0000-ɏ]/u.test(ch) ? 1 : /[MW@#%]/.test(ch) ? .9 : /[il.,' :;]/.test(ch) ? .4 : .65) * size, 0) + 8;
const wrap = (text, limit, size) => {
    const lines = []; let line = '';
    for (const word of text.split(/\s+/).filter(Boolean)) { if (line && estimate(line + ' ' + word, size) > limit) { lines.push(line); line = word; } else line = line ? line + ' ' + word : word; }
    if (line) lines.push(line);
    return lines.length ? lines : [''];
};

// Section 3: days, buckets, numbers.
const day = text => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text); return Math.round(Date.UTC(+m[1], +m[2] - 1, +m[3]) / 86400000); };
const iso = n => new Date(n * 86400000).toISOString().slice(0, 10);
const monday = d => d - (((d + 3) % 7) + 7) % 7;
const firstOfMonth = d => day(iso(d).slice(0, 8) + '01');
const nextMonth = d => { const [y, m] = iso(d).split('-').map(Number); return day(`${m === 12 ? y + 1 : y}-${String(m === 12 ? 1 : m + 1).padStart(2, '0')}-01`); };
const units = h => { const rest = h % 100; return rest === 0 ? String(Math.floor(h / 100)) : `${Math.floor(h / 100)}.${String(rest).padStart(2, '0').replace(/0$/, '')}`; };

// Sections 3 to 9: the picture. A resource is {id, title, capacity, unit, assignments: [{id, title, from, to, amount}]}.
function model(resources, options = {}) {
    const bucket = options.bucket ?? 'week', left = 20, top = 64, LABEL = 200, PLOT_GAP = 8, BW = bucket === 'month' ? 60 : 44, PX = left + LABEL + PLOT_GAP;
    const start = d => bucket === 'day' ? d : bucket === 'week' ? monday(d) : firstOfMonth(d), next = s => bucket === 'day' ? s + 1 : bucket === 'week' ? s + 7 : nextMonth(s);
    const valid = resources.flatMap(r => r.assignments).filter(a => a.from && a.to && day(a.to) >= day(a.from) && typeof a.amount === 'number');
    const rangeStart = options.range_start ? day(options.range_start) : valid.length ? Math.min(...valid.map(a => day(a.from))) : undefined;
    const rangeEnd = options.range_end ? day(options.range_end) : valid.length ? Math.max(...valid.map(a => day(a.to))) : undefined;
    const buckets = [];
    if (rangeStart !== undefined && rangeEnd !== undefined && rangeEnd >= rangeStart) for (let s = start(rangeStart); s <= rangeEnd; s = next(s)) buckets.push({start: s, end: next(s) - 1});
    assert.ok(buckets.length <= 60);
    const n = buckets.length, plotRight = PX + n * BW, rowsTop = top + 34;
    const indexOf = d => buckets.findIndex(b => b.start <= d && d <= b.end);
    let y = rowsTop;
    const rows = resources.map(r => {
        const capacity = typeof r.capacity === 'number' ? Math.round(r.capacity * 100) : undefined;
        const kept = [], listed = [], laneEnd = [];
        for (const a of r.assignments) {
            const ok = a.from && a.to && day(a.to) >= day(a.from) && typeof a.amount === 'number';
            if (!ok) { listed.push({a, why: 'check its dates and amount'}); continue; }
            if (!n) continue;
            const from = Math.max(day(a.from), rangeStart), to = Math.min(day(a.to), rangeEnd);
            if (from > to) { listed.push({a, why: 'outside the range'}); continue; }
            const first = indexOf(from), last = indexOf(to);
            let lane = laneEnd.findIndex(end => end < first); if (lane < 0) { lane = laneEnd.length; laneEnd.push(last); } else laneEnd[lane] = last;
            kept.push({a, first, last, lane, lines: wrap(a.title, (last - first + 1) * BW - 16, 11)});
        }
        const laneH = laneEnd.map((_, k) => 8 + 14 * Math.max(...kept.filter(b => b.lane === k).map(b => b.lines.length)));
        const lanesHeight = Math.max(26, laneH.reduce((s, h) => s + h + 4, 0));
        const titleLines = wrap(r.title, 192, 13), caption = capacity === undefined ? 'capacity missing' : 'capacity ' + units(capacity) + (r.unit ? ' ' + r.unit : ''), captionLines = wrap(caption, 192, 11);
        const labelHeight = 20 + 18 * (titleLines.length - 1) + 16 + 14 * (captionLines.length - 1) + 8, height = Math.max(lanesHeight + 30, labelHeight);
        const loads = buckets.map((_, i) => kept.filter(b => b.first <= i && i <= b.last).reduce((s, b) => s + Math.round(b.a.amount * 100), 0));
        const row = {r, capacity, kept, listed, laneH, lanesHeight, titleLines, captionLines, height, y, loads, caption};
        y += height + 10; return row;
    });
    const rowsBottom = rows.length ? y - 10 : rowsTop;
    return {bucket, left, top, BW, PX, n, plotRight, rowsTop, rowsBottom, buckets, rows, rangeStart, rangeEnd, iso};
}

function checkPicture(scene, m) {
    const [grid, ...rest] = marks(scene);
    if (!m.n) {
        assert.deepEqual(grid.bounds, {x: m.left, y: m.top, width: 200, height: 24});
        assert.deepEqual(texts(grid).map(t => [t.text, t.x, t.y, t.size]), [['No time range to show: add assignments with from and to dates, or set range_start and range_end.', m.left, m.top + 16, 14]]);
    } else {
        assert.deepEqual(grid.bounds, {x: m.PX, y: m.top, width: m.n * m.BW, height: m.rowsBottom - m.top}, 'the header and the grid');
        const labels = texts(grid), years = labels.filter(t => t.anchor === undefined), dates = labels.filter(t => t.anchor === 'middle');
        assert.ok(labels.every(t => t.opacity === 0.7), 'the header is muted');
        assert.deepEqual(dates.map(t => [t.text, t.x, t.y, t.size]), m.buckets.map((b, i) => [m.bucket === 'month' ? iso(b.start).slice(5, 7) : iso(b.start).slice(5), m.PX + i * m.BW + m.BW / 2, m.top + 26, 10]), 'a label for every bucket');
        const expectedYears = m.buckets.flatMap((b, i) => i === 0 || iso(b.start).slice(0, 4) !== iso(m.buckets[i - 1].start).slice(0, 4) ? [[iso(b.start).slice(0, 4), m.PX + i * m.BW + 2, m.top + 10, 10]] : []);
        assert.deepEqual(years.map(t => [t.text, t.x, t.y, t.size]), expectedYears, 'the year where it changes');
        const lines = grid.primitives.filter(p => p.kind === 'path').map(p => p.d);
        assert.deepEqual(lines, Array.from({length: m.n + 1}, (_, i) => `M${m.PX + i * m.BW},${m.top + 14}L${m.PX + i * m.BW},${m.rowsBottom}`), 'a vertical line at every edge');
    }
    for (const row of m.rows) {
        const it = item(scene, row.r.id);
        assert.deepEqual(it.bounds, {x: m.left, y: row.y, width: 208 + m.n * m.BW, height: row.height}, 'row ' + row.r.title);
        const t = texts(it), titles = t.filter(x => x.size === 13), captions = t.filter(x => x.size === 11 && x.anchor === undefined), numbers = t.filter(x => x.anchor === 'middle');
        assert.deepEqual(titles.map(x => [x.text, x.x, x.y]), row.titleLines.map((l, j) => [l, m.left, row.y + 20 + 18 * j]));
        assert.deepEqual(captions.map(x => [x.text, x.x, x.y]), row.captionLines.map((l, j) => [l, m.left, row.y + 20 + 18 * (row.titleLines.length - 1) + 16 + 14 * j]));
        assert.ok(captions.every(x => x.opacity === 0.7), 'captions are muted');
        assert.ok(it.primitives.some(p => p.kind === 'path' && p.d === `M${m.left},${row.y + row.height + 5}L${Math.max(m.plotRight, m.left + 200)},${row.y + row.height + 5}`), 'the rule under the row');
        if (!m.n) { assert.equal(numbers.length, 0); continue; }
        const stripY = row.y + 4 + row.lanesHeight + 2;
        assert.deepEqual(numbers.map(x => [x.text, x.x, x.y]), row.loads.map((h, i) => [units(h), m.PX + i * m.BW + m.BW / 2, stripY + 16]), 'the load strip of ' + row.r.title);
        const pills = it.primitives.filter(p => p.kind === 'path' && p.paint.stroke === '#b91c1c');
        const over = row.loads.map((h, i) => row.capacity !== undefined && h > row.capacity ? i : -1).filter(i => i >= 0);
        assert.equal(pills.length, over.length, 'one pill for each bucket over capacity');
        over.forEach((i, k) => {
            const x = m.PX + i * m.BW + 3, y = stripY + 2, w = m.BW - 6, h = 20, r = 10;
            assert.equal(pills[k].d, `M${x + r},${y}H${x + w - r}Q${x + w},${y} ${x + w},${y + r}V${y + h - r}Q${x + w},${y + h} ${x + w - r},${y + h}H${x + r}Q${x},${y + h} ${x},${y + h - r}V${y + r}Q${x},${y} ${x + r},${y}Z`);
            assert.equal(pills[k].paint.fill, '#b91c1c'); assert.equal(pills[k].paint['fill-opacity'], 0.15); assert.equal(pills[k].paint['stroke-width'], 1.5);
        });
        row.loads.forEach((h, i) => { if (h === 0) assert.equal(numbers[i].opacity, 0.7, 'zero is muted'); else assert.equal(numbers[i].opacity, undefined, 'a load is not muted'); });
        const laneTop = []; let acc = row.y + 4; row.laneH.forEach((h, k) => { laneTop[k] = acc; acc += h + 4; });
        for (const b of row.kept) {
            const bar = item(scene, b.a.id), h = row.laneH[b.lane];
            assert.deepEqual(bar.bounds, {x: m.PX + b.first * m.BW + 2, y: laneTop[b.lane], width: (b.last - b.first + 1) * m.BW - 4, height: h}, 'bar ' + b.a.title);
            assert.deepEqual(texts(bar).map(x => [x.text, x.x, x.y, x.size]), b.lines.map((l, j) => [l, bar.bounds.x + 6, laneTop[b.lane] + 15 + 14 * j, 11]), 'label ' + b.a.title);
            const shape = bar.primitives.find(p => p.kind === 'rect');
            assert.equal(shape.paint.fill, '#dbeafe'); assert.equal(shape.paint.stroke, '#2563eb');
        }
        for (const l of row.listed) if (l.why === 'outside the range') assert.equal(item(scene, l.a.id).primitives.filter(p => p.kind === 'rect').length, 1, 'a listed assignment has only its small square');
    }
    return rest;
}
const checkList = (scene, m, lines) => {
    const listed = scene.items.filter(i => i.layer === 'content' && i.target.startsWith('conf::') && texts(i).some(t => t.size === 13 && t.x === m.left + 16));
    const below = m.rowsBottom + (m.n && m.rows.length ? 32 : 0);
    assert.deepEqual(listed.map(i => { const t = texts(i)[0]; return [t.text, t.x, t.y]; }), lines.map((text, i) => [text, m.left + 16, below + 28 + 22 * i]));
    listed.forEach((i, k) => assert.deepEqual(i.bounds, {x: m.left, y: below + 28 + 22 * k - 14, width: Math.round((estimate(lines[k], 13) + 22) * 1000) / 1000, height: 18}));
};

const asg = (id, title, from, to, amount) => ({id, title, from, to, amount});
const TEAM = [
    {id: 'p', title: 'Priya Shah', capacity: 40, unit: 'hours', assignments: [asg('a1', 'Website redesign', '2026-03-02', '2026-03-20', 24), asg('a2', 'Customer support rota', '2026-03-09', '2026-03-27', 20)]},
    {id: 'm', title: 'Marcus Webb', capacity: 40, unit: 'hours', assignments: [asg('a3', 'Data migration', '2026-03-02', '2026-03-13', 30), asg('a4', 'Staff training', '2026-03-16', '2026-03-27', 16)]},
    {id: 'k', title: 'Aisha Khan', capacity: 20, unit: 'hours', assignments: [asg('a5', 'Survey analysis', '2026-03-09', '2026-03-20', 20), asg('a6', 'Year-end report', '2026-03-16', '2026-03-30', 10)]},
];
const dana = (assignments, capacity = 40, unit = 'hours', title = 'Dana Cruz') => [{id: 'r', title, capacity, unit, assignments}];

test('the figures: five weekly buckets and the loads of the worked example', () => {
    const m = model(TEAM);
    assert.equal(m.n, 5); assert.deepEqual(m.buckets.map(b => iso(b.start)), ['2026-03-02', '2026-03-09', '2026-03-16', '2026-03-23', '2026-03-30']);
    assert.deepEqual(m.rows.map(r => r.loads.map(h => h / 100)), [[24, 44, 44, 20, 0], [30, 30, 16, 16, 0], [0, 20, 30, 10, 10]]);
    assert.deepEqual(m.rows.map(r => r.y), [98, 218, 298]); assert.deepEqual(m.rows.map(r => r.height), [110, 70, 96]); assert.equal(m.rowsBottom, 394);
    assert.deepEqual(m.rows.map(r => r.kept.map(b => b.lane)), [[0, 1], [0, 0], [0, 1]]);
});

test('a team: header, rows, bars in lanes, load strip, over-capacity pills and the key', () => {
    const scene = load('load-board'), m = model(TEAM), rest = checkPicture(scene, m);
    const key = rest.find(i => i.bounds.y === m.rowsBottom + 12);
    assert.deepEqual(key.bounds, {x: 20, y: m.rowsBottom + 12, width: 120, height: 20});
    assert.deepEqual(texts(key).map(t => [t.text, t.x, t.y, t.size]), [['over capacity', 64, m.rowsBottom + 26, 11]]);
    assert.equal(item(scene, 'a1').bounds.y, 102); assert.deepEqual(item(scene, 'a6').bounds, {x: 318, y: 342, width: 128, height: 22});
    assert.deepEqual(m.rows[0].kept[0].lines, ['Website', 'redesign'], 'the estimate of the whole title is above the limit of 116');
});

test('a load equal to the capacity is plain; a load above it is a pill', () => {
    const at = dana([asg('a1', 'Audit', '2026-03-02', '2026-03-13', 25), asg('a2', 'Handover', '2026-03-09', '2026-03-13', 15)]);
    assert.deepEqual(model(at).rows[0].loads.map(h => h / 100), [25, 40]); checkPicture(load('load-at-capacity'), model(at));
    assert.equal(load('load-at-capacity').items.flatMap(i => i.primitives).filter(p => p.kind === 'path' && p.paint.stroke === '#b91c1c').length, 1, 'only the key has a pill');
    const over = dana([asg('a1', 'Audit', '2026-03-02', '2026-03-13', 30), asg('a2', 'Handover', '2026-03-09', '2026-03-13', 20)]);
    assert.deepEqual(model(over).rows[0].loads.map(h => h / 100), [30, 50]); checkPicture(load('load-over'), model(over));
});

test('lanes: first fit in the order written, a lane is used again once it is free', () => {
    const lanes = dana([asg('a1', 'Platform upgrade for the billing system', '2026-03-02', '2026-03-20', 10), asg('a2', 'Security review', '2026-03-09', '2026-03-20', 10), asg('a3', 'Onboarding', '2026-03-02', '2026-03-06', 10), asg('a4', 'Release', '2026-03-23', '2026-03-27', 10)], 40, 'hours', 'Tomas Reyes');
    const m = model(lanes);
    assert.deepEqual(m.rows[0].kept.map(b => b.lane), [0, 1, 2, 0]);
    checkPicture(load('load-lanes'), m);
});

test('an assignment past the range is clipped; one wholly outside is listed and counts nowhere', () => {
    const clip = dana([asg('a1', 'Long project', '2026-03-02', '2026-03-27', 20), asg('a2', 'Later project', '2026-03-23', '2026-03-27', 20), asg('a3', 'Inside', '2026-03-10', '2026-03-12', 10)]);
    const m = model(clip, {range_start: '2026-03-09', range_end: '2026-03-20'}), scene = load('load-clipped');
    assert.equal(m.n, 2); assert.deepEqual(m.rows[0].loads.map(h => h / 100), [30, 20]);
    checkPicture(scene, m); checkList(scene, m, ['Later project (outside the range)']);
});

test('an assignment that ends before it starts is listed and counts nowhere', () => {
    const bad = dana([asg('a1', 'Audit', '2026-03-02', '2026-03-13', 25), asg('a2', 'Backwards', '2026-03-20', '2026-03-10', 20)]);
    const m = model(bad), scene = load('load-error-dates');
    assert.deepEqual(m.rows[0].loads.map(h => h / 100), [25, 25]);
    checkPicture(scene, m); checkList(scene, m, ['Backwards (check its dates and amount)']);
});

test('day buckets: a load of 9 on the 4th is over a capacity of 8', () => {
    const days = dana([asg('a1', 'Audit', '2026-03-02', '2026-03-04', 5), asg('a2', 'Calls', '2026-03-04', '2026-03-06', 4)], 8);
    const m = model(days, {bucket: 'day'});
    assert.equal(m.n, 5); assert.deepEqual(m.rows[0].loads.map(h => h / 100), [5, 5, 9, 4, 4]);
    checkPicture(load('load-day'), m);
});

test('a week starts on Monday: Saturday and Sunday are in the week before the Monday', () => {
    const w = dana([asg('a1', 'Weekend cover', '2026-03-07', '2026-03-08', 10), asg('a2', 'Monday start', '2026-03-09', '2026-03-09', 10)]);
    const m = model(w);
    assert.deepEqual(m.buckets.map(b => iso(b.start)), ['2026-03-02', '2026-03-09']); assert.deepEqual(m.rows[0].loads.map(h => h / 100), [10, 10]);
    checkPicture(load('load-week-start'), m);
    for (const [d, mon] of [['2026-03-08', '2026-03-02'], ['2026-03-09', '2026-03-09'], ['2026-03-15', '2026-03-09'], ['2026-01-01', '2025-12-29'], ['1970-01-01', '1969-12-29']]) assert.equal(iso(monday(day(d))), mon, d);
});

test('month buckets: sixty pixels wide, the month number as label, the load of a month is the sum of what touches it', () => {
    const months = dana([asg('a1', 'Launch planning', '2026-01-12', '2026-02-27', 80), asg('a2', 'Partner programme', '2026-02-10', '2026-04-15', 40)], 100, '%', 'Helena Ortiz');
    const m = model(months, {bucket: 'month'});
    assert.equal(m.BW, 60); assert.equal(m.n, 4); assert.deepEqual(m.rows[0].loads.map(h => h / 100), [80, 120, 40, 40]);
    checkPicture(load('load-month'), m);
});

test('an assignment under no resource is listed; a resource with no capacity says so and is never over', () => {
    const one = dana([asg('a1', 'Audit', '2026-03-02', '2026-03-13', 25)]), scene = load('load-no-resource');
    const m = model(one, {range_start: '2026-03-02', range_end: '2026-03-13'});
    checkPicture(scene, m); checkList(scene, m, ['Nobody has this (no resource)']);
    const none = model([{id: 'r', title: 'Dana Cruz', capacity: undefined, unit: undefined, assignments: [asg('a1', 'Audit', '2026-03-02', '2026-03-13', 25)]}]);
    assert.equal(none.rows[0].caption, 'capacity missing'); checkPicture(load('load-no-capacity'), none);
    assert.equal(load('load-no-capacity').items.flatMap(i => i.primitives).filter(p => p.kind === 'path' && p.paint.stroke === '#b91c1c').length, 1, 'only the key has a pill');
});

test('nothing to show: no range, so no columns, no bars and no strip', () => {
    const m = model(dana([]));
    assert.equal(m.n, 0); checkPicture(load('load-empty'), m);
    assert.equal(marks(load('load-empty')).length, 1);
});

test('the numbers are read in hundredths and written with up to two decimals', () => {
    for (const [h, text] of [[4000, '40'], [750, '7.5'], [25, '0.25'], [4005, '40.05'], [0, '0'], [10, '0.1']]) assert.equal(units(h), text);
    assert.equal(Math.round(0.1 * 100) + Math.round(0.2 * 100), 30);
});

test('a note stands to the right of the plot', () => {
    const scene = load('load-note'), note = item(scene, 'n1');
    assert.deepEqual(note.bounds, {x: 448 + 24, y: 64, width: 220, height: 60}); // the note's own height, 60 for a plain note
});

test('the night theme moves nothing: the same bounds as the standard drawing', () => {
    const a = load('load-dark'), b = load('load-board');
    const content = s => s.items.filter(i => i.layer === 'content').map(i => i.bounds);
    assert.deepEqual(content(a), content(b));
});
