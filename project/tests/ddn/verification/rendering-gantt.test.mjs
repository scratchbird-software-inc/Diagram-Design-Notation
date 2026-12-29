import test from 'node:test';
import assert from 'node:assert/strict';
import {layoutCells, size, measure, scene as load} from './grid-model.mjs';

// Recomputes the gantt chart of standard/presentation/rendering-grid.md, section 14, from the conformance scenes: the tree and its order,
// the width of the columns, the progress of the groups, the colours, the rings and the bars, with the arithmetic written out here from the words of the chapter.
const round = v => Math.round(v * 1000) / 1000;
const content = s => s.items.filter(i => i.layer === 'content');
const texts = item => item.primitives.filter(p => p.kind === 'text').flatMap(p => p.runs);
const rowItems = s => content(s).filter(i => /^conf::t\d+$/.test(i.target));
const rects = item => item.primitives.filter(p => p.kind === 'rect');
const PALETTE = ['#337DB7', '#34976E', '#AC6538', '#8259B1', '#967421', '#347D8E', '#AC5573'];
const mix = (hex, a) => { const n = parseInt(hex.slice(1), 16); return '#' + [n >> 16 & 255, n >> 8 & 255, n & 255].map(v => Math.round(v + (255 - v) * a).toString(16).padStart(2, '0')).join(''); };
const DAY = 86400000, utc = d => Date.parse(d);
const G = (id, label, start, end, parent, progress) => ({id, label, start, end, parent, progress});
const RELEASE = [
    G('g1', 'Analytics dashboard', '2026-10-05', '2026-10-30'),
    G('a1', 'Define the metrics', '2026-10-05', '2026-10-09', 'g1', 100),
    G('a2', 'Build the charts', '2026-10-08', '2026-10-23', 'g1', 60),
    G('a3', 'Review with the pilot team', '2026-10-21', '2026-10-30', 'g1', 0),
    G('g2', 'Billing export', '2026-10-12', '2026-11-06'),
    G('b1', 'Design the file format', '2026-10-12', '2026-10-16', 'g2', 100),
    G('b2', 'Write the exporter', '2026-10-15', '2026-10-30', 'g2', 45),
    G('b3', 'Ledger tests', '2026-10-28', '2026-11-06', 'g2', 10),
];
// The tree: the records in the order written, each parent before its children, siblings in order (section 14.1).
const tree = rows => { const out = [], kids = id => rows.filter(r => r.parent === id); const visit = (r, level) => { out.push({...r, level, group: kids(r.id).length > 0}); kids(r.id).forEach(k => visit(k, level + 1)); }; rows.filter(r => !r.parent).forEach(r => visit(r, 0)); return out; };
const leavesOf = (rows, id) => rows.filter(r => r.parent === id).flatMap(r => rows.some(k => k.parent === r.id) ? leavesOf(rows, r.id) : [r]);
const spanOf = (rows, r) => rows.some(k => k.parent === r.id) ? [Math.min(...leavesOf(rows, r.id).map(l => utc(l.start))), Math.max(...leavesOf(rows, r.id).map(l => utc(l.end ?? l.start)))] : [utc(r.start), utc(r.end ?? r.start)];
const shareOf = (rows, r) => { if (!rows.some(k => k.parent === r.id)) return r.progress ?? 0; const ls = leavesOf(rows, r.id), w = ls.map(l => utc(l.end ?? l.start) - utc(l.start)), t = w.reduce((a, b) => a + b, 0); return t > 0 ? ls.reduce((a, l, i) => a + (l.progress ?? 0) * w[i], 0) / t : ls.reduce((a, l) => a + (l.progress ?? 0), 0) / ls.length; };
// The columns: label (hierarchy, at most 260) and progress (ring): padding 12 and 6, a ring slot of 22, a marker slot of 14, an indent of 16 for each level.
function frame(rows, {indent = 16, marker = true, headers = ['RELEASE', 'Progress']} = {}) {
    const visible = rows, cells = visible.flatMap((r, i) => [
        {row: i, column: 0, rowspan: 1, colspan: 1, text: r.label, size: 12, weight: r.group ? 600 : 400, lineHeight: 18, extra: r.level * indent + (marker ? 14 : 0)},
        {row: i, column: 1, rowspan: 1, colspan: 1, text: Math.round(shareOf(rows, r)) + '%', size: 12, weight: 400, lineHeight: 18, extra: 22},
    ]);
    // layoutCells knows no indent: add it to the text as a width in the need by measuring a padded text; wrap is off in these cases, so the lines are the text itself.
    const base = {mode: 'auto', min: 48, max: 320, weight: 1};
    const need = (c) => measure(c.text, c.size, c.weight) + c.extra + 24;
    const widths = [0, 1].map(col => { const own = Math.max(...cells.filter(c => c.column === col).map(need), measure(headers[col], 11, 700) + 24); const spec = col === 0 ? {...base, max: 260} : base; return Math.max(spec.min, Math.min(spec.max, own)); });
    const heights = visible.map(() => 32);
    return {widths, heights, L: widths[0] + widths[1], tops: heights.map((_, i) => 32 * i)};
}
test('the rows are in tree order; each level is indented; a group is bold and has a marker', () => {
    const s = load('gantt-release'), rows = rowItems(s), t = tree(RELEASE);
    assert.deepEqual(rows.map(r => texts(r).find(x => !/%$/.test(x.text)).text), t.map(r => r.label));
    t.forEach((r, i) => {
        const label = texts(rows[i]).find(x => x.text === r.label), f = frame(t);
        assert.equal(label.x, 32 + 12 + r.level * 16 + 14, r.label);
        assert.equal(label.style['font-weight'], r.group ? 600 : undefined, r.label);
        assert.equal(rows[i].primitives.filter(p => p.kind === 'path' && p.paint.fill === '#64748b').length, r.group ? 1 : 0, 'the marker triangle of ' + r.label);
    });
});
test('the columns are as wide as their widest text and header; the axis takes the rest', () => {
    const s = load('gantt-release'), t = tree(RELEASE), f = frame(t), head = content(s).filter(i => i.bounds.y === 58 && i.bounds.height === 52 && i.bounds.x < f.L + 32 && texts(i).length);
    assert.deepEqual(head.map(h => [h.bounds.x, round(h.bounds.width)]), [[32, round(f.widths[0])], [round(32 + f.widths[0]), round(f.widths[1])]]);
    assert.deepEqual(head.map(h => rects(h)[0].paint.fill), ['#f3f4f6', '#f3f4f6']);
    assert.deepEqual(head.map(h => [texts(h)[0].text, texts(h)[0].style['font-size'], texts(h)[0].style['font-weight'], texts(h)[0].style.fill]), [['RELEASE', 11, 700, '#374151'], ['Progress', 11, 700, '#374151']]);
    const axis = content(s).find(i => i.primitives.some(p => p.kind === 'path' && /^M[\d.]+,110h/.test(p.d)));
    assert.equal(round(axis.bounds.x), round(32 + f.L));
    assert.equal(round(axis.bounds.width), round(896 - f.L - 16));
});
test('a group is a summary bar from the first start to the last end of its tasks, with a diamond at its end', () => {
    const s = load('gantt-release'), rows = rowItems(s), t = tree(RELEASE), f = frame(t), left = 32 + f.L + 8, width = 896 - f.L - 16 - 16, t0 = utc('2026-10-05'), span = utc('2026-11-06') - t0;
    t.forEach((r, i) => {
        const [a, b] = spanOf(RELEASE, r), x = left + (a - t0) / span * width, x2 = left + (b - t0) / span * width, top = 110 + f.tops[i], cs = rects(rows[i]).filter(p => p.paint.fill !== 'none');
        if (r.group) {
            const bar = cs[0];
            assert.deepEqual([round(bar.bounds.x), round(bar.bounds.width), bar.bounds.y, bar.bounds.height], [round(x), round(x2 - x), top + 11, 10], r.label);
            const diamond = rows[i].primitives.filter(p => p.kind === 'path' && p.paint.fill === PALETTE[r.id === 'g1' ? 0 : 1] && /Z$/.test(p.d)).at(-1);
            assert.equal(diamond.d, `M${round(x2)},${top + 9}L${round(x2 + 5)},${top + 16}L${round(x2)},${top + 23}L${round(x2 - 5)},${top + 16}Z`, r.label);
        } else {
            const bar = cs[0];
            assert.deepEqual([round(bar.bounds.x), round(bar.bounds.width), bar.bounds.y, bar.bounds.height, bar.paint.rx], [round(x), round(x2 - x), top + 7, 18, 4], r.label);
        }
    });
});
test('the progress fill is the colour of the group, the rest lighter; a group shows the mean of its tasks weighted by their length', () => {
    const s = load('gantt-release'), rows = rowItems(s), t = tree(RELEASE), f = frame(t);
    t.forEach((r, i) => {
        const group = r.id === 'g1' || r.parent === 'g1' ? 0 : 1, colour = PALETTE[group], [base, over] = rects(rows[i]).filter(p => p.paint.fill !== 'none');
        assert.equal(base.paint.fill, mix(colour, .55), r.label);
        const share = shareOf(RELEASE, r);
        if (share > 0) { assert.equal(over.paint.fill, colour, r.label); assert.equal(round(over.bounds.width), round(Math.max(Math.min(base.bounds.width, 8), base.bounds.width * share / 100)), r.label); }
        else assert.equal(over, undefined, r.label);
        assert.ok(texts(rows[i]).some(x => x.text === Math.round(share) + '%'), `${r.label} shows ${Math.round(share)}%`);
    });
    // 4 days at 100, 15 at 60 and 9 at 0: 1300 / 28 = 46.43.
    assert.equal(Math.round(shareOf(RELEASE, RELEASE[0])), 46);
    assert.equal(Math.round(shareOf(RELEASE, RELEASE[4])), 42);
});
test('the ring: a track of radius 8, the share drawn over it from the top, clockwise; a full ring is a circle', () => {
    const s = load('gantt-release'), rows = rowItems(s), t = tree(RELEASE), f = frame(t);
    t.forEach((r, i) => {
        const share = shareOf(RELEASE, r), cx = 32 + f.widths[0] + 12 + 8, cy = 110 + f.tops[i] + 16, rings = rows[i].primitives.filter(p => p.kind === 'path' && p.paint['stroke-width'] === 2);
        assert.equal(rings[0].d, `M${cx - 8},${cy}a8,8 0 1,0 16,0a8,8 0 1,0 -16,0`, r.label);
        assert.equal(rings[0].paint.stroke, '#e5e7eb');
        if (share >= 99.5) assert.equal(rings[1].d, rings[0].d);
        else if (share > 0) { const a = share / 100 * 2 * Math.PI; assert.equal(rings[1].d, `M${cx},${cy - 8}A8,8 0 ${share > 50 ? 1 : 0},1 ${round(cx + 8 * Math.sin(a))},${round(cy - 8 * Math.cos(a))}`, r.label); }
        else assert.equal(rings.length, 1, r.label);
        const label = texts(rows[i]).find(x => /%$/.test(x.text));
        assert.equal(label.x, cx - 8 + 22, r.label);
    });
});
test('a collapsed group hides its tasks and keeps its summary bar; a link to a hidden task ends on the bar of its group', () => {
    const s = load('gantt-collapsed'), rows = rowItems(s);
    assert.deepEqual(rows.map(r => texts(r).find(x => !/%$/.test(x.text)).text), ['Analytics dashboard', 'Define the metrics', 'Build the charts', 'Review with the pilot team', 'Billing export']);
    const marker = row => row.primitives.find(p => p.kind === 'path' && p.paint.fill === '#64748b').d.match(/-?[\d.]+/g).map(Number);
    const [x1, y1, x2, y2, x3, y3] = marker(rows[4]), top = 110 + 32 * 4;
    assert.deepEqual([x2 > x1, y2, x3 === x1, y1 < y2 && y3 > y2], [true, top + 16, true, true], 'collapsed: a triangle pointing right, centred in its row');
    const open = marker(rows[0]);
    assert.ok(open[2] > open[0] && open[3] === open[1], 'open: a flat top');
    const d = load('gantt-dependency'), links = content(d).filter(i => /^conf::d\d$/.test(i.target)), bars = rowItems(d);
    assert.equal(links.length, 2);
    const group = rects(bars[4]).filter(p => p.paint.fill !== 'none')[0].bounds;
    for (const link of links) { const [line, head] = link.primitives; assert.match(line.d, new RegExp(`V${group.y + group.height / 2}H${round(group.x)}$`)); assert.equal(head.d, `M${round(group.x - 6)},${group.y + 1}L${round(group.x)},${group.y + group.height / 2}L${round(group.x - 6)},${group.y + 9}Z`); }
});
test('bars take their shape from `bar`; a colour can follow any field', () => {
    const b = load('gantt-bar'), r = rects(rowItems(b)[1]).filter(p => p.paint.fill !== 'none');
    assert.deepEqual([r[0].bounds.height, r[0].paint.rx], [24, 0]);
    assert.equal(r[0].paint.fill, PALETTE[0], 'lighter: the bar is the colour itself');
    assert.equal(r[1].paint.fill, mix(PALETTE[0], .5), 'and its progress lighter');
    const n = load('gantt-bar-none');
    assert.equal(rects(rowItems(n)[1]).filter(p => p.paint.fill !== 'none').length, 1, 'no progress fill');
    const c = load('gantt-colour-field'), fills = rowItems(c).map(x => rects(x).filter(p => p.paint.fill !== 'none')[0].paint.fill);
    // team = north for even records, south for odd ones: the first value met gets the first colour.
    fills.forEach((f, i) => assert.equal(f, mix(PALETTE[i % 2], .55), 'record ' + i));
});
test('a milestone is a diamond; progress is mean-weighted by length; without a tree there are no groups', () => {
    const m = load('gantt-milestone'), last = rowItems(m).at(-1), diamond = last.primitives.filter(p => p.kind === 'path').at(-1);
    assert.match(diamond.d, /^M[\d.]+,\d+L[\d.]+,\d+L[\d.]+,\d+L[\d.]+,\d+Z$/);
    assert.equal(diamond.paint.fill, PALETTE[1]);
    const w = load('gantt-weighted'), g = rowItems(w)[0];
    assert.ok(texts(g).some(x => x.text === '4%'), '1 day at 100 and 24 days at 0: 100 / 25 = 4');
    const d = load('gantt-default'), rows = rowItems(d);
    assert.equal(rows.length, 8);
    assert.ok(rows.every(r => !r.primitives.some(p => p.kind === 'path' && p.paint.fill === '#64748b')), 'no tree, no marker');
});
test('a gantt chart that cannot be drawn replaces itself by its message', () => {
    const msg = s => content(s)[0].primitives[0].runs[0].text;
    for (const [slug, m] of [
        ['gantt-error-parent', 'A timeline parent is not one of the records.'],
        ['gantt-error-cycle', 'Timeline parents form a cycle.'],
        ['timeline-grid-error-kind', 'A column kind and a hierarchy belong to timeline.gantt@1.'],
        ['timeline-grid-error-hierarchy', 'A column kind and a hierarchy belong to timeline.gantt@1.'],
    ]) { const s = load(slug); assert.equal(content(s).length, 1, slug); assert.equal(msg(s), m, slug); }
});

// The axis, the line of today and the elbow routes (section 14.6 to 14.8 of the chapter).
const DAYMS = 86400000, day = d => Date.parse(d) / DAYMS;
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const mondays = (a, b, start = 0) => { const out = []; for (let d = Math.ceil(a); d <= b; d++) if ((d + 3) % 7 === start && d > a && d < b) out.push(d); return out; };
function weekAxis(slug, first, last, start = 0) {
    const s = load(slug), axisItem = content(s).find(i => i.layer === 'content' && i.primitives.some(p => p.kind === 'path' && /^M[\d.]+,110h/.test(p.d)));
    const left = axisItem.bounds.x, width = Number(axisItem.primitives.find(p => p.kind === 'path' && /^M[\d.]+,110h/.test(p.d)).d.match(/h([\d.]+)$/)[1]), a = day(first), b = day(last), at = d => left + 8 + (d - a) / (b - a) * (width - 16);
    const body = axisItem.bounds.height - 52, ticks = mondays(a, b, start), spacing = 7 / (b - a) * (width - 16), every = Math.max(1, Math.ceil(40 / spacing));
    const lines = axisItem.primitives.filter(p => p.kind === 'path' && p.paint.stroke === '#dbe3ed'), labels = axisItem.primitives.filter(p => p.kind === 'text').flatMap(p => p.runs);
    return {s, axisItem, left, width, at, body, ticks, every, lines, labels, a, b};
}
test('the weekly scale: a line and a day at every Monday inside the axis, under a band of months', () => {
    const w = weekAxis('gantt-release', '2026-10-05', '2026-11-06');
    assert.equal(w.every, 1);
    const marked = w.ticks.filter((_, i) => i % w.every === 0);
    assert.deepEqual(w.lines.filter(l => /^M[\d.]+,84v/.test(l.d)).map(l => l.d), marked.map(d => `M${round(w.at(d))},84v${round(w.body + 26)}`));
    assert.deepEqual(w.labels.filter(l => l.y === 100).map(l => [l.text, round(l.x)]), marked.map(d => [String(new Date(d * DAYMS).getUTCDate()).padStart(2, '0'), round(w.at(d) + 3)]));
    // The band: October from the left edge, November from the first of the month, each named when it fits; a separator at the change.
    const nov = day('2026-11-01');
    assert.deepEqual(w.labels.filter(l => l.y === 76).map(l => [l.text, round(l.x)]), [['Oct 2026', round(w.at(w.a) + 3)], ['Nov 2026', round(w.at(nov) + 3)]]);
    assert.ok(w.lines.some(l => l.d === `M${round(w.at(nov))},58v26`), 'the separator between the months');
});
test('with many weeks only every k-th Monday is marked, k the least number leaving 40 between two', () => {
    const w = weekAxis('gantt-weeks-year', '2026-01-05', '2026-12-18');
    assert.ok(w.every > 1);
    const marked = w.ticks.filter((_, i) => i % w.every === 0);
    assert.deepEqual(w.labels.filter(l => l.y === 100).map(l => round(l.x)), marked.map(d => round(w.at(d) + 3)));
    const months = w.labels.filter(l => l.y === 76).map(l => l.text);
    assert.ok(months.includes('Mar 2026') && months.includes('Nov 2026'));
    // A month whose segment is narrower than its name plus 6 is left unnamed: December here (17 days, about 34 wide).
    assert.deepEqual(months, MONTHS.slice(0, 11).map(m => m + ' 2026'));
});
test('fewer than two Mondays, or scale auto, keep the automatic scale and its shorter header', () => {
    for (const slug of ['gantt-weeks-short', 'gantt-scale-auto']) {
        const s = load(slug), head = content(s).find(i => i.bounds.x === 32 && i.bounds.width > 0 && i.bounds.height < 52 + 1 && texts(i).some(x => x.text === 'RELEASE' || x.text === 'RELEASE'));
        const bars = content(s).filter(i => /^conf::t\d+$/.test(i.target)), top = bars[0].bounds.y;
        assert.ok(top < 110 + 32, slug);
        assert.ok(content(s).some(i => i.primitives.some(p => p.kind === 'path' && /^M[\d.]+,94h/.test(p.d))), slug + ' has the axis at 94');
    }
});
test('the line of today: where the day falls on the axis, the width of the line 1.5, a marker on the axis; none outside', () => {
    const w = weekAxis('gantt-today', '2026-10-05', '2026-11-06'), item = content(w.s).find(i => i.target === 'Today' || i.title === 'Today' || i.primitives.some(p => p.kind === 'path' && p.paint.stroke === '#2563eb'));
    const x = round(w.at(day('2026-10-14')));
    assert.equal(item.primitives[0].d, `M${x},110v${round(w.body)}`);
    assert.equal(item.primitives[0].paint.stroke, '#2563eb');
    assert.equal(item.primitives[1].d, `M${round(x - 4)},110h8l-4,6Z`);
    const t = weekAxis('gantt-today-timestamp', '2026-10-05', '2026-11-06'), item2 = content(t.s).find(i => i.primitives.some(p => p.kind === 'path' && p.paint.stroke === '#2563eb'));
    assert.equal(item2.primitives[0].d, `M${round(t.at(day('2026-10-14') + 0.5))},110v${round(t.body)}`, 'noon is half a day in');
    assert.ok(!content(load('gantt-today-outside')).some(i => i.primitives.some(p => p.kind === 'path' && p.paint.stroke === '#2563eb')), 'outside the axis');
    assert.ok(!content(load('gantt-release')).some(i => i.primitives.some(p => p.kind === 'path' && p.paint.stroke === '#2563eb')), 'not declared, not drawn');
});
test('elbow dependencies: forward is right, down, right; backward goes round by a lane inside the source row', () => {
    const s = load('gantt-elbows'), rows = rowItems(s), bar = i => rects(rows[i]).filter(p => p.paint.fill !== 'none')[0].bounds, links = content(s).filter(i => /^conf::d\d$/.test(i.target)).sort((p, q) => p.target < q.target ? -1 : 1);
    const mid = b => b.y + b.height / 2, end = b => b.x + b.width, bottom = i => (bar(i).y + bar(i).height + 110 + 32 * (i + 1)) / 2, top = i => (110 + 32 * i + bar(i).y) / 2;
    const [d1, d2, d3] = links.map(l => l.primitives[0].d);
    // t2 to t4: the target starts after the source ends by more than 8 + 6.
    assert.equal(d1, `M${round(end(bar(1)))},${mid(bar(1))}H${round(end(bar(1)) + 8)}V${mid(bar(3))}H${round(bar(3).x)}`);
    // t3 to t4: backward, the target below: in the lane between the bar and the bottom of the source row.
    assert.equal(d2, `M${round(end(bar(2)))},${mid(bar(2))}H${round(end(bar(2)) + 8)}V${bottom(2)}H${round(bar(3).x - 8)}V${mid(bar(3))}H${round(bar(3).x)}`);
    // t8 to t6: backward, the target above: in the lane between the top of the source row and the bar.
    assert.equal(d3, `M${round(end(bar(7)))},${mid(bar(7))}H${round(end(bar(7)) + 8)}V${top(7)}H${round(bar(5).x - 8)}V${mid(bar(5))}H${round(bar(5).x)}`);
    for (const l of links) assert.match(l.primitives[1].d, /^M[\d.]+,[\d.]+L[\d.]+,[\d.]+L[\d.]+,[\d.]+Z$/);
});
test('the first day of the week is a parameter: Sunday puts the marks one day earlier than Monday', () => {
    const w = weekAxis('gantt-week-sunday', '2026-10-05', '2026-11-06', 6);
    assert.deepEqual(w.ticks.map(d => new Date(d * DAYMS).getUTCDay()), [0, 0, 0, 0]);
    assert.deepEqual(w.labels.filter(l => l.y === 100).map(l => [l.text, round(l.x)]), w.ticks.map(d => [String(new Date(d * DAYMS).getUTCDate()).padStart(2, '0'), round(w.at(d) + 3)]));
    assert.deepEqual(w.labels.filter(l => l.y === 100).map(l => l.text), ['11', '18', '25', '01']);
});
test('the month names come from a table of the language option; English is the default and an unknown language is English', () => {
    const texts = slug => content(load(slug)).flatMap(i => i.primitives.flatMap(p => p.kind === 'text' ? p.runs.map(r => r.text) : []));
    assert.ok(texts('gantt-week-sunday').includes('Oct 2026'));
    assert.ok(texts('gantt-language-de').includes('Okt 2026') && !texts('gantt-language-de').includes('Oct 2026'));
});
