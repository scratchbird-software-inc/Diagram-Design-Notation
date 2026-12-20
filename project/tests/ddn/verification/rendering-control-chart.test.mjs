import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';

// Recomputes the worked examples of standard/presentation/rendering-control-chart.md. The model is written from the chapter, not from the code and not from the shared calculation module:
// it reads the points (section 1), computes X-bar, the moving ranges, MR-bar, the limits and the flags with its own formulas (section 2), builds the two axes (section 3), sizes the plot (section 4),
// places every item, text, marker and stroke (sections 5 to 9) and compares them with the committed scenes. The inputs are the conformance cases themselves (tooling/website/conformance-cases.mjs).
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..');
const dir = path.join(root, 'standard/conformance/scenes');
const load = slug => JSON.parse(readFileSync(path.join(dir, readdirSync(dir).find(f => f.endsWith(`-${slug}.scene.json`))), 'utf8'));
const cases = (await import(pathToFileURL(path.join(root, 'tooling/website/conformance-cases.mjs')))).default;
const near = (a, b, what) => assert.ok(Math.abs(a - b) < 0.011, `${what}: ${a} vs ${b}`);
const nums = d => (d.match(/-?\d+(?:\.\d+)?/g) ?? []).map(Number);

// Section 4: the label estimate and wrapping.
const estimate = (text, size) => [...text].reduce((sum, ch) => sum + (/[^\u0000-ɏ]/u.test(ch) ? 1 : /[MW@#%]/.test(ch) ? .9 : /[il.,' :;]/.test(ch) ? .4 : .65) * size, 0) + 8;
const words = text => text.split(/\s+/).filter(Boolean);
function wrap(text, limit, size) {
    const lines = []; let current = '';
    for (const word of words(text)) { if (current && estimate(current + ' ' + word, size) > limit) { lines.push(current); current = word; } else current = current ? current + ' ' + word : word; }
    return current ? [...lines, current] : lines;
}
const r12 = v => Number(v.toPrecision(12));
const shown = v => String(Number(v.toFixed(4)) || 0);          // section 2: at most 4 decimals, trailing zeros removed
const tick = v => Number(v.toPrecision(5)).toString();           // section 3: the label of a tick
// Section 3: the range of the individuals chart and the axis of the moving ranges.
export function range(lowest, highest) {
    const lo = highest > lowest ? lowest : lowest - 1, hi = highest > lowest ? highest : highest + 1;
    for (let e = Math.floor(Math.log10(hi - lo)) - 1; ; e++) for (const m of [1, 2, 5]) {
        const step = r12(m * 10 ** e), a = Math.floor(r12(lo / step)), b = Math.ceil(r12(hi / step));
        if (b - a <= 6) return {lo: r12(a * step), hi: r12(b * step), step, ticks: Array.from({length: b - a + 1}, (_, i) => r12((a + i) * step))};
    }
}
function zeroAxis(largest) {
    let step = 1;
    if (largest > 0) { const start = Math.floor(Math.log10(largest)) - 1; search: for (let e = start; e <= start + 3; e++) for (const m of [1, 2, 5]) { const s = r12(m * 10 ** e); if (Math.ceil(r12(largest / s)) <= 5) { step = s; break search; } } }
    const steps = Math.max(1, Math.ceil(r12(largest / step)));
    return {max: r12(step * steps), ticks: Array.from({length: steps + 1}, (_, i) => r12(step * i))};
}

// Section 2: the statistics, written from the formulas of the chapter.
export function statistics(inputs, baselineOption) {
    const pts = inputs.map(p => ({...p, ok: typeof p.value === 'number' && Number.isFinite(p.value)}));
    const valid = pts.filter(p => p.ok);
    let usable = valid.length >= 2, size = valid.length;
    if (baselineOption !== undefined) { usable = Number.isInteger(baselineOption) && baselineOption >= 2 && baselineOption <= valid.length; size = baselineOption; }
    let previous, seen = 0;
    for (const p of pts) { if (!p.ok) continue; p.mr = previous === undefined ? undefined : Math.abs(p.value - previous); previous = p.value; seen += 1; p.base = usable && seen <= size; }
    const base = valid.filter(p => p.base);
    if (!usable) return {pts, valid: valid.length, base: 0, flagged: 0};
    const xbar = r12(base.reduce((s, p) => s + p.value, 0) / base.length), mrs = base.filter(p => p.mr !== undefined).map(p => p.mr), mrbar = r12(mrs.reduce((s, m) => s + m, 0) / mrs.length);
    const ucl = r12(xbar + 2.66 * mrbar), lcl = r12(xbar - 2.66 * mrbar);
    for (const p of pts) p.flag = p.ok && (r12(p.value) > ucl || r12(p.value) < lcl);
    return {pts, valid: valid.length, base: base.length, flagged: pts.filter(p => p.flag).length, xbar, mrbar, ucl, lcl};
}

export function model(slug) {
    const c = cases.find(x => x.slug === slug), options = c.view?.projection?.options ?? {};
    const inputs = c.elements.filter(e => e.role === 'object').map(e => { const x = e.def.metadata.x_spc; const l = typeof x.label === 'number' ? String(x.label) : typeof x.label === 'string' ? x.label.trim() : ''; return {label: l || e.title.trim(), note: typeof x.note === 'string' ? x.note.trim() : '', value: x.value}; });
    const st = statistics(inputs, options.spc_baseline), pts = st.pts, n = pts.length, limits = st.ucl !== undefined, unit = typeof options.unit === 'string' ? options.unit.trim() : '';
    // Section 3.
    const values = pts.filter(p => p.ok).map(p => p.value), mrs = pts.filter(p => p.mr !== undefined).map(p => p.mr);
    const yr = range(values.length || limits ? Math.min(...values, ...(limits ? [st.lcl] : [])) : 0, values.length || limits ? Math.max(...values, ...(limits ? [st.ucl] : [])) : 1);
    const mr = zeroAxis(Math.max(0, ...mrs, limits ? st.mrbar : 0));
    // Section 4: widths.
    const tickW = Math.max(0, ...yr.ticks.map(t => estimate(tick(t), 10)), ...mr.ticks.map(t => estimate(tick(t), 10)));
    const AXIS_W = Math.max(56, Math.ceil(tickW) + 14), longest = Math.max(0, ...pts.flatMap(p => words(p.label)).map(w => estimate(w, 10))), SLOT = Math.max(44, Math.ceil(longest) + 8);
    const labels = limits ? [`UCL = ${shown(st.ucl)}`, `X-bar = ${shown(st.xbar)}`, `LCL = ${shown(st.lcl)}`, `MR-bar = ${shown(st.mrbar)}`] : [], GUT = labels.length ? Math.ceil(Math.max(...labels.map(t => estimate(t, 11)))) + 12 : 0;
    const left = 20, top = 64, W = Math.max(280, SLOT * n), slot = W / Math.max(1, n), PX = left + AXIS_W, plotRight = PX + W;
    // Section 5: the individuals chart.
    const plotTop = top + 62, plotBottom = plotTop + 240, PAD1 = 26, H1 = 240;
    const yOf = v => plotBottom - PAD1 - (v - yr.lo) / (yr.hi - yr.lo) * (H1 - 2 * PAD1), xOf = i => PX + (i + .5) * slot;
    const lines = pts.map(p => wrap(p.label, slot - 4, 10)), maxLines = Math.max(1, ...lines.map(l => l.length));
    const labelsBottom = plotBottom + 16 + 12 * (maxLines - 1) + 3, baseIdx = pts.flatMap((p, i) => p.base ? [i] : []);
    const bracketY = labelsBottom + 10, belowBracket = baseIdx.length ? bracketY + 16 : labelsBottom;
    // Section 6: the moving-range chart.
    const mrTop = belowBracket + 24, mrPlotTop = mrTop + 26, mrPlotBottom = mrPlotTop + 120, PAD2 = 14;
    const yMr = v => mrPlotBottom - PAD2 - v / mr.max * (120 - 2 * PAD2);
    const T = (t, x, y, size, weight, anchor) => ({t, x, y, size, weight, anchor});
    const items = [];
    const plotRuns = [T('Individuals', PX, top + 14, 13, 700)], plotPaths = [];
    yr.ticks.forEach(t => { plotPaths.push([PX, yOf(t), plotRight]); plotRuns.push(T(tick(t), PX - 6, yOf(t) + 4, 10, undefined, 'end')); });
    plotPaths.push([PX, plotTop, plotBottom, plotRight]);
    if (unit) plotRuns.push(T(unit, PX, top + 38, 12));
    if (!n) plotRuns.push(T('No points written', PX + W / 2, plotTop + 120, 14, undefined, 'middle'));
    items.push({b: [left, top, AXIS_W + W, plotBottom - top], runs: plotRuns, paths: plotPaths});
    if (limits) {
        const yX = yOf(st.xbar), yU = yOf(st.ucl), yL = yOf(st.lcl), ys = [Math.min(yU + 4, yX + 4 - 14), yX + 4, Math.max(yL + 4, yX + 4 + 14)], y0 = Math.min(yU, ys[0] - 10);
        items.push({b: [PX, y0, W + GUT, Math.max(yL, ys[2]) - y0 + 10], runs: [0, 1, 2].map(i => T(labels[i], plotRight + 8, ys[i], 11)), paths: [yU, yX, yL].map(y => [PX, y, plotRight])});
    }
    const joined = (pick, yFor) => { const found = []; let run = []; pts.forEach((p, i) => { if (pick(p) !== undefined) run.push(i); else { if (run.length) found.push(run); run = []; } }); if (run.length) found.push(run); return found.filter(r => r.length > 1).map(r => r.flatMap(i => [xOf(i), yFor(pick(pts[i]))])); };
    const vl = joined(p => p.ok ? p.value : undefined, yOf);
    if (vl.length) items.push({b: [PX, plotTop, W, H1], runs: [], paths: vl});
    const mrRuns = [T('Moving range', PX, mrTop + 14, 13, 700)], mrPaths = [];
    mr.ticks.forEach(t => { mrPaths.push([PX, yMr(t), plotRight]); mrRuns.push(T(tick(t), PX - 6, yMr(t) + 4, 10, undefined, 'end')); });
    mrPaths.push([PX, mrPlotTop, mrPlotBottom, plotRight]);
    items.push({b: [left, mrTop, AXIS_W + W, mrPlotBottom - mrTop], runs: mrRuns, paths: mrPaths});
    if (limits) items.push({b: [PX, yMr(st.mrbar) - 10, W + GUT, 20], runs: [T(labels[3], plotRight + 8, yMr(st.mrbar) + 4, 11)], paths: [[PX, yMr(st.mrbar), plotRight]]});
    const ml = joined(p => p.mr, yMr);
    if (ml.length) items.push({b: [PX, mrPlotTop, W, 120], runs: [], paths: ml});
    // Section 7: the points.
    pts.forEach((p, i) => {
        const x = xOf(i), runs = [], ell = [];
        if (p.ok) {
            const y = yOf(p.value);
            if (p.flag) { ell.push([x - 9, y - 9, 18, 18]); runs.push(T('outside', x, p.value > st.ucl ? y - 14 : y + 20, 11, 600, 'middle')); }
            ell.push([x - 4, y - 4, 8, 8]);
        }
        lines[i].forEach((t, k) => runs.push(T(t, x, plotBottom + 16 + 12 * k, 10, undefined, 'middle')));
        if (p.mr !== undefined) ell.push([x - 4, yMr(p.mr) - 4, 8, 8]);
        items.push({b: [PX + i * slot, plotTop, slot, mrPlotBottom - plotTop], runs, ell});
    });
    // Section 8: the baseline bracket and the caption.
    if (baseIdx.length) { const x1 = xOf(baseIdx[0]) - slot / 2 + 4, x2 = xOf(baseIdx.at(-1)) + slot / 2 - 4; items.push({b: [x1, bracketY - 5, x2 - x1, 24], runs: [T(`baseline (${baseIdx.length})`, (x1 + x2) / 2, bracketY + 13, 10, undefined, 'middle')], paths: [[x1, bracketY - 5, bracketY, x2, bracketY - 5]]}); }
    const caption = `${st.valid} point${st.valid === 1 ? '' : 's'}, ${st.base} in the baseline, ${st.flagged} outside the limits`, strip = [left, mrPlotBottom + 24, estimate(caption, 13) + 16, 28];
    items.push({b: strip, runs: [T(caption, strip[0] + 8, strip[1] + 19, 13, 600)], outline: true});
    // Section 9: the lists under the caption.
    const W2 = AXIS_W + W - 8, sections = [['Notes', pts.filter(p => p.note).flatMap(p => wrap(`${p.label ? p.label + ': ' : ''}${p.note}`, W2, 11))],
        ['Not plotted', [...pts.filter(p => !p.ok).flatMap(p => wrap(`${p.label || '(no label)'}: ${p.value === undefined ? 'no value' : String(p.value)}`, W2, 11)), ...(options.spc_baseline !== undefined && !(st.base || st.xbar !== undefined) ? [`spc_baseline was not used: ${options.spc_baseline}`] : [])]]].filter(s => s[1].length);
    if (sections.length) { const runs = []; let y = strip[1] + 52; for (const [title, ls] of sections) { runs.push(T(title, left, y, 12, 700)); y += 18; for (const l of ls) { runs.push(T(l, left, y, 11)); y += 14; } y += 8; } items.push({b: [left, strip[1] + 38, AXIS_W + W, y - strip[1] - 46], runs}); }
    return {items, st, yr, mr, AXIS_W, SLOT, GUT, W, slot, PX, plotTop, plotBottom, mrTop, mrPlotTop, mrPlotBottom, caption, labels, lines, bracketY, xOf, yOf, yMr};
}

export function compare(slug) {
    const m = model(slug), scene = load(slug), items = scene.items.slice(1), notes = cases.find(x => x.slug === slug).elements.filter(e => e.role === 'note').length;
    assert.equal(items.length, m.items.length + notes, `${slug}: item count`);
    m.items.forEach((e, k) => {
        const it = items[k], b = it.bounds;
        [b.x, b.y, b.width, b.height].forEach((v, q) => near(v, e.b[q], `${slug} item ${k} bounds ${q}`));
        const runs = it.primitives.filter(p => p.kind === 'text').flatMap(p => p.runs);
        assert.deepEqual(runs.map(r => r.text), e.runs.map(r => r.t), `${slug} item ${k} texts`);
        runs.forEach((r, q) => {
            near(r.x, e.runs[q].x, `${slug} item ${k} run ${q} x`); near(r.y, e.runs[q].y, `${slug} item ${k} run ${q} y`); near(r.style['font-size'], e.runs[q].size, `${slug} item ${k} run ${q} size`);
            if (e.runs[q].weight) near(r.style['font-weight'] ?? 400, e.runs[q].weight, `${slug} item ${k} run ${q} weight`);
            assert.equal(r.style['text-anchor'], e.runs[q].anchor, `${slug} item ${k} run ${q} anchor`);
        });
        const ell = it.primitives.filter(p => p.kind === 'ellipse'); assert.equal(ell.length, (e.ell ?? []).length, `${slug} item ${k} markers`);
        ell.forEach((p, q) => [p.bounds.x, p.bounds.y, p.bounds.width, p.bounds.height].forEach((v, r) => near(v, e.ell[q][r], `${slug} item ${k} marker ${q} ${r}`)));
        const got = it.primitives.filter(p => p.kind === 'path'), want = e.paths ?? [];
        assert.equal(got.length, want.length + (e.outline ? 1 : 0), `${slug} item ${k} strokes`);
        got.slice(0, want.length).forEach((p, q) => { const g = nums(p.d); assert.equal(g.length, want[q].length, `${slug} item ${k} stroke ${q} numbers`); g.forEach((v, r) => near(v, want[q][r], `${slug} item ${k} stroke ${q} number ${r}`)); });
    });
    return m;
}
const SLUGS = cases.filter(c => c.slug.startsWith('spc-') && c.slug !== 'spc-dark').map(c => c.slug);

test('every conformance case of the chapter is recomputed from the chapter: statistics, axes, positions, texts, markers and strokes', () => { assert.equal(SLUGS.length, 19); for (const slug of SLUGS) compare(slug); });
test('worked example 1, the full chart: X-bar, the moving ranges, MR-bar, the limits and the flags', () => {
    const m = compare('spc-full'), s = m.st;
    assert.equal(s.base, 12); assert.equal(s.valid, 20); assert.equal(s.flagged, 2);
    near(s.xbar, 10.066666666667, 'X-bar'); near(s.mrbar, 0.463636363636, 'MR-bar'); near(s.ucl, 11.299939393939, 'UCL'); near(s.lcl, 8.833393939394, 'LCL');
    assert.deepEqual(s.pts.filter(p => p.flag).map(p => p.label), ['14', '19']);
    assert.deepEqual(s.pts.slice(1, 12).map(p => Math.round(p.mr * 10) / 10), [.4, .7, .4, .4, .6, .3, .4, .5, .3, .6, .5]);
    assert.deepEqual(m.labels, ['UCL = 11.2999', 'X-bar = 10.0667', 'LCL = 8.8334', 'MR-bar = 0.4636']);
    assert.deepEqual([m.yr.lo, m.yr.hi, m.yr.step], [8, 12, 1]); assert.deepEqual(m.mr.ticks, [0, .5, 1, 1.5, 2]);
    assert.deepEqual([m.AXIS_W, m.SLOT, m.W, m.PX], [56, 44, 880, 76]); assert.equal(m.caption, '20 points, 12 in the baseline, 2 outside the limits');
    near(m.xOf(0), 98, 'first point x'); near(m.yOf(10.2), 240 + 126 - 26 - (10.2 - 8) / 4 * 188, 'y of 10.2'); assert.equal(m.plotTop, 126); assert.equal(m.plotBottom, 366);
});
test('worked example 2, the same data with no baseline option uses all 20 points and flags nothing', () => {
    const m = compare('spc-all-points'); assert.equal(m.st.base, 20); assert.equal(m.st.flagged, 0); assert.equal(m.st.ucl, 11.9); assert.equal(m.st.pts[13].value, 11.9, 'a value equal to UCL is not flagged: the test is strictly greater'); near(m.st.lcl, 8.26, 'LCL');
});
test('worked example 3, a point below the lower limit and the rounding of binary noise', () => {
    const b = compare('spc-below'); assert.deepEqual(b.st.pts.filter(p => p.flag).map(p => p.label), ['9']); assert.ok(b.st.pts[8].value < b.st.lcl);
    const e = compare('spc-equal'); assert.equal(e.st.mrbar, 0); assert.equal(e.st.ucl, e.st.xbar); assert.equal(e.st.flagged, 0);
    const d = compare('spc-equal-decimal'); assert.equal(d.st.xbar, 0.1); assert.equal(d.st.flagged, 0);
});
test('worked example 4, negative values, gaps, bad baselines, a single valid point and nothing at all', () => {
    const n = compare('spc-negative'); assert.ok(n.yr.lo < 0 && n.yr.hi > 0); assert.equal(n.st.flagged, 1); near(n.st.ucl, 0.3055, 'UCL'); assert.ok(n.st.pts[6].value < n.st.ucl);
    const g = compare('spc-gap'); assert.equal(g.st.valid, 6); assert.deepEqual(g.st.pts.filter(p => !p.ok).map(p => p.label), ['3', '5']); near(g.st.pts[5].mr, 1.5, 'the moving range spans the gap (9 to 10.5)');
    for (const slug of ['spc-baseline-one', 'spc-baseline-large']) { const b = compare(slug); assert.equal(b.st.xbar, undefined); assert.equal(b.st.base, 0); assert.equal(b.labels.length, 0); }
    const o = compare('spc-one-valid'); assert.equal(o.st.valid, 1); assert.equal(o.caption, '1 point, 0 in the baseline, 0 outside the limits');
    const e = compare('spc-empty'); assert.equal(e.caption, '0 points, 0 in the baseline, 0 outside the limits');
});
test('worked example 5, the labels show at most four decimals and no trailing zeros; long labels wrap and widen the slot; many points widen the plot', () => {
    assert.deepEqual(compare('spc-decimals').labels.slice(0, 3), ['UCL = 10.3194', 'X-bar = 10.0573', 'LCL = 9.7952']);
    assert.deepEqual(compare('spc-trimmed').labels, ['UCL = 5.66', 'X-bar = 3', 'LCL = 0.34', 'MR-bar = 1']);
    const l = compare('spc-long-labels'); assert.ok(l.SLOT > 200); assert.ok(l.lines.some(x => x.length > 1)); const many = compare('spc-many'); assert.equal(many.W, 2640); assert.equal(many.st.flagged, 2);
    assert.equal(compare('spc-duplicate').st.valid, 7); assert.equal(compare('spc-unit').yr.lo <= 3.1, true); compare('spc-stable'); compare('spc-notes');
});
test('the dark case has the same numbers as the full case', () => {
    const a = load('spc-full').items, b = load('spc-dark').items; assert.equal(a.length, b.length);
    a.slice(1).forEach((it, k) => { assert.deepEqual(it.bounds, b[k + 1].bounds); assert.deepEqual(it.primitives.filter(p => p.kind === 'text').flatMap(p => p.runs.map(r => [r.text, r.x, r.y])), b[k + 1].primitives.filter(p => p.kind === 'text').flatMap(p => p.runs.map(r => [r.text, r.x, r.y]))); });
});
