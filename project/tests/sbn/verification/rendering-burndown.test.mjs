import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

// Recomputes the worked examples of standard/presentation/rendering-burndown.md. The model is written from the chapter, not from the code: it chooses the axis,
// places the plot, the slots, the points, the lines, the legend and the caption, then compares every box, text, mark and line with the committed scenes.
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..');
const dir = path.join(root, 'standard/conformance/scenes');
const load = slug => JSON.parse(readFileSync(path.join(dir, readdirSync(dir).find(f => f.endsWith(`-${slug}.scene.json`))), 'utf8'));
const near = (a, b, what) => assert.ok(Math.abs(a - b) < 0.011, `${what}: ${a} vs ${b}`);
const nums = d => d.match(/-?\d+(?:\.\d+)?/g).map(Number);
const sameNums = (d, expected, what) => { const got = nums(d); assert.equal(got.length, expected.length, `${what}: ${d}`); got.forEach((v, i) => near(v, expected[i], `${what} #${i}`)); };

// Section 2: the label estimate and the cut.
const estimate = (text, size) => [...text].reduce((sum, ch) => sum + (/[^\u0000-ɏ]/u.test(ch) ? 1 : /[MW@#%]/.test(ch) ? .9 : /[il.,' :;]/.test(ch) ? .4 : .65) * size, 0) + 8;
function cut(text, limit, size) { let shown = text; while (shown.length > 1 && estimate(shown, size) > limit) shown = shown.slice(0, -2) + '…'; return shown; }
// Section 3: the axis. The step is the smallest of 1, 2 and 5 times a power of ten for which at most 5 steps reach the largest number.
function axis(largest) {
    const r = v => Number(v.toPrecision(12));
    let step = 1;
    if (largest > 0) {
        const start = Math.floor(Math.log10(largest)) - 1;
        outer: for (let e = start; e <= start + 3; e++) for (const m of [1, 2, 5]) { const s = r(m * 10 ** e); if (Math.ceil(r(largest / s)) <= 5) { step = s; break outer; } }
    }
    const steps = Math.max(1, Math.ceil(r(largest / step)));
    return {step, max: r(step * steps), ticks: Array.from({length: steps + 1}, (_, i) => r(step * i))};
}
const tickText = t => String(Number(t.toPrecision(5)));
// Constants (sections 3 to 7).
const LEFT = 20, TOP = 64, UNIT_Y = 32, SLOT = 56, MIN_W = 280, H = 240, AXIS_W = 56, PLOT_TOP = 58, SAMPLE = 24, LEGEND_GAP = 16, R = 4;
const NUM = 11, BLUE = '#337DB7', GREY = '#64748b', GRID = '#e2e8f0';
const good = v => typeof v === 'number' && Number.isFinite(v) && v >= 0;
// `days`: {id, label, remaining, ideal} in the order written; a value that is not good is not plotted. `options`: {unit, sprint}.
function model(days, options = {}) {
    const n = days.length, W = Math.max(MIN_W, SLOT * n), slot = W / Math.max(1, n), PX = LEFT + AXIS_W, plotTop = TOP + PLOT_TOP, plotBottom = plotTop + H, plotRight = PX + W;
    const ds = days.map(d => ({...d, remaining: good(d.remaining) ? d.remaining : undefined, ideal: good(d.ideal) ? d.ideal : undefined}));
    const largest = Math.max(0, ...ds.flatMap(d => [d.remaining, d.ideal]).filter(v => v !== undefined)), ax = axis(largest);
    const yOf = v => plotBottom - v / ax.max * H, xOf = i => PX + (i + .5) * slot;
    const runs = pick => { const found = []; let run = []; ds.forEach((d, i) => { if (pick(d) !== undefined) run.push(i); else { if (run.length) found.push(run); run = []; } }); if (run.length) found.push(run); return found; };
    return {ds, n, W, slot, PX, plotTop, plotBottom, plotRight, ax, yOf, xOf, runs, options, caption: n === 1 ? '1 day' : `${n} days`};
}
function check(slug, days, options = {}) {
    const scene = load(slug), m = model(days, options), colour = (a, b) => { if (slug !== 'burndown-dark') assert.equal(a, b); }, texts = it => it.primitives.filter(p => p.kind === 'text').flatMap(p => p.runs);
    const views = scene.items.filter(i => i.target === 'view' && i.bounds.x >= LEFT);
    // The plot: grid lines and tick labels, the axes, the unit, the empty message.
    const plot = views[0], prims = plot.primitives;
    assert.deepEqual([plot.bounds.x, plot.bounds.y, plot.bounds.width, plot.bounds.height], [LEFT, TOP, AXIS_W + m.W, PLOT_TOP + H + 24], slug + ' plot bounds');
    let k = 0;
    for (const t of m.ax.ticks) {
        const y = m.yOf(t);
        if (t > 0) { const g = prims[k++]; assert.equal(g.kind, 'path'); sameNums(g.d, [m.PX, y, m.plotRight], slug + ' grid ' + t); colour(g.paint.stroke, GRID); assert.equal(g.paint['stroke-width'], 1); }
        const r = prims[k++].runs[0]; assert.equal(r.text, tickText(t)); near(r.x, m.PX - 6, 'tick x'); near(r.y, y + 4, 'tick y'); assert.equal(r.style['font-size'], 10); assert.equal(r.style['text-anchor'], 'end');
    }
    const ax = prims[k++]; assert.equal(ax.kind, 'path'); sameNums(ax.d, [m.PX, m.plotTop, m.plotBottom, m.plotRight], slug + ' axes'); colour(ax.paint.stroke, GREY); assert.equal(ax.paint['stroke-width'], 1.5);
    if (options.unit) { const r = prims[k++].runs[0]; assert.equal(r.text, cut(options.unit, m.W, 12)); near(r.x, m.PX, 'unit x'); near(r.y, TOP + UNIT_Y, 'unit y'); assert.equal(r.style['font-size'], 12); }
    if (!m.n) { const r = prims[k++].runs[0]; assert.equal(r.text, 'No days written'); near(r.x, m.PX + m.W / 2, 'empty x'); near(r.y, m.plotTop + H / 2, 'empty y'); assert.equal(r.style['text-anchor'], 'middle'); }
    assert.equal(prims.length, k, slug + ' plot primitives');
    // The two series.
    let v = 1;
    const idealRuns = m.runs(d => d.ideal);
    if (idealRuns.length) {
        const item = views[v++];
        assert.equal(item.primitives.length, idealRuns.length);
        idealRuns.forEach((run, j) => {
            const p = item.primitives[j];
            if (run.length > 1) { sameNums(p.d, run.flatMap(i => [m.xOf(i), m.yOf(m.ds[i].ideal)]), slug + ' ideal run'); assert.equal(p.paint['stroke-dasharray'], '6 4'); assert.equal(p.paint['stroke-width'], 2); }
            else { const i = run[0]; sameNums(p.d, [m.xOf(i) - 4, m.yOf(m.ds[i].ideal), m.xOf(i) + 4, m.yOf(m.ds[i].ideal)], slug + ' ideal dash'); assert.equal(p.paint['stroke-dasharray'], undefined); }
            colour(p.paint.stroke, GREY);
        });
    }
    const lines = m.runs(d => d.remaining).filter(r => r.length > 1);
    if (lines.length) {
        const item = views[v++];
        assert.equal(item.primitives.length, lines.length);
        lines.forEach((run, j) => { const p = item.primitives[j]; sameNums(p.d, run.flatMap(i => [m.xOf(i), m.yOf(m.ds[i].remaining)]), slug + ' remaining run'); colour(p.paint.stroke, BLUE); assert.equal(p.paint['stroke-width'], 2.5); assert.equal(p.paint['stroke-dasharray'], undefined); });
    }
    // The days.
    m.ds.forEach((d, i) => {
        const item = scene.items.find(x => x.target === 'conf::' + d.id), x = m.xOf(i), p = item.primitives, rt = texts(item);
        assert.deepEqual([item.bounds.y, item.bounds.height], [m.plotTop, H + 24], slug + ' day ' + d.id); near(item.bounds.x, m.PX + i * m.slot, 'day x'); near(item.bounds.width, m.slot, 'day width');
        let q = 0;
        const want = [];
        if (d.remaining !== undefined) {
            const y = m.yOf(d.remaining), o = p[q++];
            assert.equal(o.kind, 'ellipse'); near(o.bounds.x, x - R, 'point x'); near(o.bounds.y, y - R, 'point y'); assert.equal(o.bounds.width, 8); assert.equal(o.bounds.height, 8); colour(o.paint.fill, BLUE);
            want.push([String(d.remaining), Math.max(x, m.PX + 4 + estimate(String(d.remaining), 11) / 2), y - 9, 11, 'middle']);
        }
        if (d.label) want.push([cut(d.label, m.slot - 4, 10), x, m.plotBottom + 18, 10, 'middle']);
        assert.equal(rt.length, want.length, slug + ' texts of ' + d.id);
        want.forEach((w, j) => { assert.equal(rt[j].text, w[0]); near(rt[j].x, w[1], w[0] + ' x'); near(rt[j].y, w[2], w[0] + ' y'); assert.equal(rt[j].style['font-size'], w[3]); assert.equal(rt[j].style['text-anchor'], w[4]); });
        assert.equal(p.length, (d.remaining !== undefined ? 1 : 0) + want.length, 'primitives of ' + d.id);
    });
    // The legend.
    const legend = views[v++], lt = texts(legend), hasIdeal = m.ds.some(d => d.ideal !== undefined), words = hasIdeal ? ['Remaining', 'Ideal'] : ['Remaining'];
    const widths = words.map(w => SAMPLE + 6 + estimate(w, 12)), total = widths.reduce((a, b) => a + b, 0) + LEGEND_GAP * (words.length - 1);
    let lx = m.plotRight - total, q = 0;
    words.forEach((w, i) => {
        const l = legend.primitives[q++]; sameNums(l.d, [lx, TOP + 12, lx + SAMPLE, TOP + 12], slug + ' legend sample'); colour(l.paint.stroke, i === 0 ? BLUE : GREY); assert.equal(l.paint['stroke-dasharray'], i === 0 ? undefined : '6 4');
        const t = legend.primitives[q++].runs[0]; assert.equal(t.text, w); near(t.x, lx + SAMPLE + 6, w + ' x'); near(t.y, TOP + 16, w + ' y'); assert.equal(t.style['font-size'], 12);
        lx += widths[i] + LEGEND_GAP;
    });
    if (options.sprint) { const t = legend.primitives[q++].runs[0]; assert.equal(t.text, cut(options.sprint, Math.max(m.W - total - 16, 40), 14)); near(t.x, m.PX, 'sprint x'); near(t.y, TOP + 16, 'sprint y'); assert.equal(t.style['font-size'], 14); assert.equal(t.style['font-weight'], 700); }
    assert.equal(legend.primitives.length, q, slug + ' legend primitives');
    assert.deepEqual(lt.map(x => x.text).slice(0, words.length), words);
    // The caption.
    const strip = views[v++], st = texts(strip);
    near(strip.bounds.x, LEFT, 'caption x'); near(strip.bounds.y, m.plotBottom + 34, 'caption y'); near(strip.bounds.width, estimate(m.caption, 13) + 16, 'caption width'); assert.equal(strip.bounds.height, 28);
    assert.deepEqual(st.map(x => x.text), [m.caption]); near(st[0].x, LEFT + 8, 'caption text x'); near(st[0].y, strip.bounds.y + 19, 'caption text y');
    assert.equal(views.length, v, slug + ' no other marks');
    return m;
}
const d = (id, label, remaining, ideal) => ({id, label, remaining, ideal});
const REMAINING = [40, 38, 35, 36, 28, 22, 17, 9, 4, 0], IDEAL = [40, 36, 32, 28, 24, 20, 16, 12, 8, 4];
const FULL = REMAINING.map((r, i) => d('d' + (i + 1), String(i + 1), r, IDEAL[i]));
const OPT = {unit: 'story points', sprint: 'Sprint 7'};
const five = (rem, ideal) => rem.map((r, i) => d('d' + (i + 1), String(i + 1), r, ideal?.[i]));

test('worked example 1: a ten-day sprint: axis 0 to 40, ten slots of 56, points, both lines, legend and caption', () => {
    const m = check('burndown-full', FULL, OPT);
    assert.deepEqual([m.ax.step, m.ax.max], [10, 40]);
    assert.deepEqual([m.W, m.slot, m.PX, m.plotTop, m.plotBottom, m.plotRight], [560, 56, 76, 122, 362, 636]);
    assert.equal(m.caption, '10 days');
    near(m.xOf(0), 104, 'first point x'); near(m.yOf(40), 122, 'top'); near(m.yOf(38), 362 - 38 / 40 * 240, 'day 2');
    near(m.yOf(30), 182, 'grid 30'); near(m.xOf(1), 160, 'day 2 x'); near(m.yOf(38), 134, 'day 2 y'); near(m.yOf(36), 146, 'ideal day 2');
    near(estimate('Remaining', 12), 72.2, 'Remaining'); near(estimate('Ideal', 12), 44, 'Ideal'); near(estimate('10 days', 13), 63.9, 'caption');
    near(636 - (102.2 + 16 + 74), 443.8, 'legend start');
    check('burndown-dark', FULL, OPT);
});
test('worked example 2: no ideal series (one line, one legend entry), one day (no line), numbers that go up (drawn as written)', () => {
    check('burndown-no-ideal', five([40, 38, 35, 36, 28, 22]), OPT);
    const one = check('burndown-one-day', [d('d1', '1', 12, 12)], OPT);
    assert.deepEqual([one.W, one.slot], [280, 280]); near(one.xOf(0), 76 + 140, 'the one point stands in the middle');
    check('burndown-goes-up', five([20, 15, 18, 10, 6]), OPT);
});
test('worked example 3: a value that is not a number or is negative leaves a gap; a day to come is not plotted; ideal runs and single dashes', () => {
    check('burndown-bad-remaining', [d('d1', '1', 20, 20), d('d2', '2', 17, 15), d('d3', '3', 'ten', 10), d('d4', '4', 8, 5), d('d5', '5', 3, 0)], OPT);
    check('burndown-negative', [d('d1', '1', 10, 10), d('d2', '2', -4, 7), d('d3', '3', 5, -2), d('d4', '4', 2, 2)], OPT);
    check('burndown-future', [d('d1', '1', 10, 10), d('d2', '2', 8, 8), d('d3', '3', 7, 6), d('d4', '4', undefined, 4), d('d5', '5', undefined, 2), d('d6', '6', undefined, 0)], OPT);
    const p = check('burndown-partial-ideal', [d('d1', '1', 12, 12), d('d2', '2', 10, 9), d('d3', '3', 9), d('d4', '4', 6, 4), d('d5', '5', 3), d('d6', '6', 1, 0), d('d7', '7', 0, 0)], OPT);
    assert.deepEqual(p.runs(x => x.ideal), [[0, 1], [3], [5, 6]]);
});
test('worked example 4: the axis rule: 1234 gives 500 and 1500; all zero gives 1; 0.3 gives 0.1; a unit alone', () => {
    const big = check('burndown-large', [d('d1', 'Mon', 1234, 1200), d('d2', 'Tue', 980, 900), d('d3', 'Wed', 760, 600), d('d4', 'Thu', 410, 300), d('d5', 'Fri', 120, 0)], OPT);
    assert.deepEqual([big.ax.step, big.ax.max, big.ax.ticks], [500, 1500, [0, 500, 1000, 1500]]);
    const zero = check('burndown-zero', [d('d1', '1', 0, 0), d('d2', '2', 0, 0), d('d3', '3', 0, 0)], OPT);
    assert.deepEqual([zero.ax.step, zero.ax.max, zero.ax.ticks], [1, 1, [0, 1]]);
    const small = check('burndown-decimal', [d('d1', '1', 0.3, 0.3), d('d2', '2', 0.2, 0.2), d('d3', '3', 0.1, 0.1)], OPT);
    assert.deepEqual([small.ax.step, small.ax.max, small.ax.ticks], [0.1, 0.3, [0, 0.1, 0.2, 0.3]]);
    check('burndown-unit', five([20, 16, 11, 7, 2], [20, 15, 10, 5, 0]), {unit: 'hours'});
    for (const [v, step, max] of [[1, 0.2, 1], [3, 1, 3], [5, 1, 5], [7, 2, 8], [10, 2, 10], [12, 5, 15], [41, 10, 50], [101, 50, 150]]) assert.deepEqual([axis(v).step, axis(v).max], [step, max], 'largest ' + v);
});
test('worked example 5: no day label, two days with one label, no days, long day labels cut at the slot, a note, narrow slots', () => {
    check('burndown-no-day', [d('d1', '1', 9), d('d2', '', 6), d('d3', '3', 2)], OPT);
    check('burndown-duplicate', [d('d1', '1', 8), d('d2', '2', 6), d('d3', '2', 5), d('d4', '4', 1)], OPT);
    const empty = check('burndown-empty', [], OPT); assert.equal(empty.caption, '0 days');
    const long = check('burndown-long-labels', Array.from({length: 12}, (_, i) => d('d' + (i + 1), ['Monday the first', 'Tue', 'Wednesday', 'Thursday the fourth', '5', '6', 'Weekend', '8', '9', 'The tenth working day', '11', '12'][i], 24 - 2 * i, 24 - 2 * i)), OPT);
    assert.equal(long.W, 672); assert.ok(cut('Monday the first', 52, 10).endsWith('…'));
    check('burndown-note', five([20, 16, 11, 7, 2], [20, 15, 10, 5, 0]), OPT);
    const note = load('burndown-note').items.find(i => i.target === 'conf::n1'); assert.ok(note, 'the note is drawn');
    assert.deepEqual([note.bounds.x, note.bounds.y, note.bounds.width], [76 + 280 + 24, 64, 220]);
});

test('clear band: no number of a point can touch the unit or a tick label (section 6)', () => {
    // The highest number: baseline 122 - 9 = 113, top 113 - 0.8 x 11; the unit: baseline 96, bottom 96 + 0.2 x 12. The sprint label ends above the unit starts.
    const numberTop = 122 - 9 - 0.8 * NUM, unitBottom = TOP + UNIT_Y + 0.2 * 12, unitTop = TOP + UNIT_Y - 0.8 * 12, sprintBottom = TOP + 16 + 0.2 * 14;
    assert.ok(numberTop - unitBottom >= 5, `number ${numberTop} vs unit ${unitBottom}`); assert.ok(unitTop - sprintBottom >= 3, `unit ${unitTop} vs sprint ${sprintBottom}`);
    // Every drawn number in every burndown scene stands right of the tick labels and (when a unit is written) not level with it.
    for (const f of readdirSync(dir).filter(f => /-burndown-.*\.scene\.json$/.test(f))) {
        const scene = JSON.parse(readFileSync(path.join(dir, f), 'utf8')), runs = scene.items.flatMap(i => i.primitives.filter(p => p.kind === 'text').flatMap(p => p.runs.map(r => ({...r, item: i}))));
        const unit = runs.find(r => r.style['font-size'] === 12 && r.x === 76 && r.y === TOP + UNIT_Y), numbers = runs.filter(r => r.style['font-size'] === 11 && r.style['font-weight'] === 600);
        for (const n of numbers) {
            assert.ok(n.x - estimate(n.text, 11) / 2 >= 76 + 4 - 0.011, `${f}: number ${n.text} reaches the axis`);
            if (unit) assert.ok(n.y - 0.8 * 11 - (unit.y + 0.2 * 12) >= 5 - 0.011, `${f}: number ${n.text} touches the unit`);
        }
    }
});
