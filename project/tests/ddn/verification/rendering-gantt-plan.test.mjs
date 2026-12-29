import test from 'node:test';
import assert from 'node:assert/strict';
import {scene as load} from './grid-model.mjs';

// Recomputes the critical path and the windows of the gantt chart (standard/presentation/rendering-grid.md, sections 14.11 and 14.12)
// from the dates and the dependencies written in the conformance cases, with plain day arithmetic written out here, not the renderer's.
const content = s => s.items.filter(i => i.layer === 'content');
const rowItems = s => content(s).filter(i => /^conf::t\d+$/.test(i.target)).sort((a, b) => Number(a.target.slice(7)) - Number(b.target.slice(7)));
const linkItems = s => content(s).filter(i => /^conf::d\d$/.test(i.target)).sort((a, b) => a.target < b.target ? -1 : 1);
const RED = '#dc2626', AMBER = '#fef3c7', day = d => Date.parse(d) / 86400000;
const hasRed = item => item.primitives.some(p => p.paint && (p.paint.stroke === RED || p.paint.fill === RED));
// The plan of gantt-critical: [start, end], then the dependencies as pairs of row numbers (1-based).
const TASKS = [['2026-10-05', '2026-10-09'], ['2026-10-09', '2026-10-16'], ['2026-10-16', '2026-10-22'], ['2026-10-05', '2026-10-08'], ['2026-10-12', '2026-10-16'], ['2026-10-22', '2026-10-22']];
const LINKS = [[1, 2], [2, 3], [3, 6], [4, 5], [5, 6]];
function expected() {
    const len = TASKS.map(([a, b]) => day(b) - day(a)), end = Math.max(...TASKS.map(t => day(t[1]))), memo = [];
    const latest = n => memo[n] ??= (() => { const next = LINKS.filter(l => l[0] === n).map(l => l[1]); return next.length ? Math.min(...next.map(m => latest(m) - len[m - 1])) : end; })();
    const linked = new Set(LINKS.flat()), critical = [...linked].filter(n => latest(n) - day(TASKS[n - 1][1]) <= 1e-9);
    const links = LINKS.map((l, i) => [i, critical.includes(l[0]) && critical.includes(l[1]) && day(TASKS[l[1] - 1][0]) === day(TASKS[l[0] - 1][1])]).filter(x => x[1]).map(x => x[0]);
    return {critical: critical.sort((a, b) => a - b), links};
}
test('the critical path is the chain with no slack: the tasks and the links between them are outlined in red', () => {
    const {critical, links} = expected();
    assert.deepEqual(critical, [1, 2, 3, 6], 'the model itself: the manual has slack and a task with no dependency is never critical');
    for (const slug of ['gantt-critical', 'gantt-critical-business']) {
        const s = load(slug);
        assert.deepEqual(rowItems(s).map((r, i) => hasRed(r) ? i + 1 : 0).filter(Boolean), critical, slug);
        assert.deepEqual(linkItems(s).map((l, i) => hasRed(l) ? i : -1).filter(i => i >= 0), links, slug);
        const bar = rowItems(s)[0].primitives.filter(p => p.kind === 'rect' && p.paint.stroke === RED)[0];
        assert.equal(bar.paint['stroke-width'], 2, slug);
        assert.ok(content(s).some(i => JSON.stringify(i).includes('Red outlines mark the critical path.')), slug);
    }
});
test('a critical milestone is outlined on its diamond and a critical link has a head of the same colour', () => {
    const s = load('gantt-critical'), diamond = rowItems(s)[5].primitives.filter(p => p.kind === 'path' && p.paint.stroke === RED);
    assert.equal(diamond.length, 1);
    const link = linkItems(s)[2];
    assert.equal(link.primitives[0].paint.stroke, RED); assert.equal(link.primitives[1].paint.fill, RED);
    assert.equal(linkItems(s)[3].primitives[0].paint.stroke, '#64748b', 'a link that is not critical keeps its colour');
});
test('without the option nothing is red, and dependencies that form a cycle are an error only when it is on', () => {
    const off = load('gantt-critical-off');
    assert.equal(content(off).filter(hasRed).length, 0);
    assert.ok(!JSON.stringify(off).includes('Red outlines'));
    const bad = load('gantt-error-critical-cycle');
    assert.equal(content(bad).length, 1); assert.equal(content(bad)[0].primitives[0].runs[0].text, 'Timeline dependencies form a cycle.');
});
test('a window is a band behind the bars of the rows it names, by id or by label, and is not a row', () => {
    const s = load('gantt-window'), rows = rowItems(s), off = load('gantt-window-off');
    assert.equal(rows.length, 8); assert.equal(rowItems(off).length, 9, 'without the option the record is a row');
    const bands = rows.map(r => r.primitives.filter(p => p.kind === 'rect' && p.paint.fill === AMBER));
    assert.deepEqual(bands.map(b => b.length), [0, 0, 1, 0, 0, 0, 1, 0], 'a2 by id, "Write the exporter" by label');
    // The scale from a bar whose dates are known: Build the charts runs 2026-10-08 to 2026-10-23.
    const bar = rows[2].primitives.filter(p => p.kind === 'rect' && p.paint.fill !== 'none' && p.paint.fill !== AMBER)[0].bounds, perDay = bar.width / (day('2026-10-23') - day('2026-10-08'));
    const band = bands[2][0].bounds;
    assert.ok(Math.abs(band.x - (bar.x + 11 * perDay)) < 0.01, 'starts on 2026-10-19');
    assert.ok(Math.abs(band.width - 4 * perDay) < 0.01, 'ends on 2026-10-23');
    assert.ok(Math.abs(band.height - rowItems(s)[2].bounds.height) < 0.01 || band.height > bar.height, 'the whole row');
    const first = rows[2].primitives.findIndex(p => p.paint?.fill === AMBER), barAt = rows[2].primitives.findIndex(p => p.kind === 'rect' && p.bounds.x === bar.x && p.paint.fill !== AMBER);
    assert.ok(first >= 0 && first < barAt, 'the band is drawn before the bar');
    assert.ok(content(s).some(i => JSON.stringify(i).includes('Shaded bands are windows: Code freeze.')));
});
test('a window that names a row that does not exist is an error', () => {
    const s = load('gantt-error-window-row');
    assert.equal(content(s).length, 1); assert.equal(content(s)[0].primitives[0].runs[0].text, 'A window names a row that does not exist: nowhere.');
});
test('the axis of a gantt chart keeps 8 clear at each end, so a milestone on the first or the last day is whole (14.13)', () => {
    const s = load('gantt-edge-milestones'), rows = rowItems(s);
    const axis = content(s).find(i => i.primitives.some(p => p.kind === 'path' && /^M[\d.]+,110h/.test(p.d))), line = axis.primitives.find(p => p.kind === 'path' && /^M[\d.]+,110h/.test(p.d)).d;
    const left = Number(line.match(/^M([\d.]+),/)[1]), width = Number(line.match(/h([\d.]+)$/)[1]), span = day('2026-10-30') - day('2026-10-05');
    const xs = d => left + 8 + (day(d) - day('2026-10-05')) / span * (width - 16);
    const points = item => item.primitives.find(p => p.kind === 'path' && p.paint.fill !== 'none').d.match(/[\d.]+,[\d.]+/g).map(q => Number(q.split(',')[0]));
    const first = points(rows[0]), last = points(rows[2]);
    assert.ok(Math.abs(Math.max(...first) - Math.min(...first) - 14) < 0.01 && Math.abs((Math.min(...first) + 7) - xs('2026-10-05')) < 0.01, 'Kick-off is centred on the first day, 8 inside');
    assert.ok(Math.min(...first) >= left + 1 - 1e-9 && Math.max(...last) <= left + width - 1 + 1e-9, 'both diamonds are whole inside the plot');
    assert.ok(Math.abs((Math.min(...last) + 7) - xs('2026-10-30')) < 0.01, 'Launch is centred on the last day');
});
test('an undated group takes the dates of its leaves, and the legend names the colours of a field (14.14, 14.15)', () => {
    const s = load('gantt-undated-group'), rows = rowItems(s);
    assert.equal(rows.length, 6);
    // The summary bar of a group runs from the first start to the last end of its leaves: the centres of the two milestone diamonds (a milestone has no length).
    const bar = item => item.primitives.find(p => p.kind === 'rect' && p.paint.fill !== 'none').bounds, centre = item => { const xs = item.primitives.find(p => p.kind === 'path' && p.paint.fill !== 'none' && p.d.includes('Z')).d.match(/[\d.]+,[\d.]+/g).map(q => Number(q.split(',')[0])); return (Math.min(...xs) + Math.max(...xs)) / 2; };
    assert.ok(Math.abs(bar(rows[0]).x - centre(rows[1])) < 0.01 && Math.abs(bar(rows[0]).x + bar(rows[0]).width - centre(rows[2])) < 0.01, 'Releases takes the dates of its two milestones');
    const task = i => i.primitives.find(p => p.kind === 'rect' && p.paint.fill !== 'none').bounds;
    assert.ok(Math.abs(bar(rows[3]).x - task(rows[4]).x) < 0.01 && Math.abs(bar(rows[3]).x + bar(rows[3]).width - (task(rows[5]).x + task(rows[5]).width)) < 0.01, 'Windows takes the dates of its two tasks');
    const free = load('gantt-legend'), legend = content(free).find(i => i.primitives.some(p => p.kind === 'text' && p.runs.some(run => run.text === 'feature')));
    assert.ok(legend, 'a legend item names the value feature');
    const names = legend.primitives.filter(p => p.kind === 'text').flatMap(p => p.runs.map(run => run.text));
    assert.deepEqual(names, ['feature', 'fix', 'docs'], 'values in the order they first appear in the rows');
    const swatches = legend.primitives.filter(p => p.kind === 'rect').map(p => p.paint.fill);
    assert.equal(new Set(swatches).size, 3);
    assert.equal(content(load('gantt-release')).some(i => i.primitives.some(p => p.kind === 'text' && p.runs.some(run => run.text === '(no value)'))), false, 'no legend when the colour is the group');
    const wrapped = content(load('gantt-legend-wrap')).find(i => i.primitives.some(p => p.kind === 'text' && p.runs.some(run => /kind number 1$/.test(run.text))));
    const ys = new Set(wrapped.primitives.filter(p => p.kind === 'rect').map(p => p.bounds.y));
    assert.ok(ys.size >= 2, 'six long names wrap to more than one line');
});
