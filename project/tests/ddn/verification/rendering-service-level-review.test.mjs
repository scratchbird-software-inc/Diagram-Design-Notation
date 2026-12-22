import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';

// Recomputes the worked example and the other cases of standard/presentation/rendering-service-level-review.md. The model is written from the chapter, not from the code or from the shared module: it works out the observation (typed in or
// good / total x 100), the result, the margin, the gauge range (with the nice maximum), the position of every number on its bar and the caption (section 3), sizes the columns (section 4), the band (section 5), the head and the rows (sections 6 and 7),
// places the gauge labels (section 7) and the caption (section 8), then looks for every rectangle, every text, every tick, marker and chip of the model in the committed scene of the case. The inputs are the conformance cases
// themselves (tooling/website/conformance-cases.mjs).
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..');
const dir = path.join(root, 'standard/conformance/scenes');
const load = slug => JSON.parse(readFileSync(path.join(dir, readdirSync(dir).find(f => f.endsWith(`-${slug}.scene.json`))), 'utf8'));
const cases = (await import(pathToFileURL(path.join(root, 'tooling/website/conformance-cases.mjs')))).default;
const estimate = (text, size) => [...text].reduce((sum, ch) => sum + (/[^\u0000-ɏ]/u.test(ch) ? 1 : /[MW@#%]/.test(ch) ? .9 : /[il.,' :;]/.test(ch) ? .4 : .65) * size, 0) + 8;
const words = text => text.split(/\s+/).filter(Boolean);
function wrap(text, limit, size) {
    const lines = []; let current = '';
    for (const word of words(text)) { if (current && estimate(current + ' ' + word, size) > limit) { lines.push(current); current = word; } else current = current ? current + ' ' + word : word; }
    if (current) lines.push(current);
    return lines;
}
const widest = (text, size) => Math.max(0, ...words(text).map(w => Math.ceil(estimate(w, size))));
const whole = (text, size) => Math.ceil(estimate(text, size));
const same = s => s.trim().toLowerCase();
const clean = v => typeof v === 'string' ? v.trim() : typeof v === 'number' && Number.isFinite(v) ? String(v) : '';
const fin = v => typeof v === 'number' && Number.isFinite(v) ? v : undefined;
const r12 = v => Number(v.toPrecision(12));
const show = v => String(Number(v.toFixed(4)) || 0);
// Section 3: the nice maximum (the step is the smallest of 1, 2, 5 times a power of ten with at most 5 steps reaching the number).
function niceMax(largest) {
    let step = 1;
    if (largest > 0) { const start = Math.floor(Math.log10(largest)) - 1; outer: for (let e = start; e <= start + 3; e++) for (const m of [1, 2, 5]) { const s = r12(m * 10 ** e); if (Math.ceil(r12(largest / s)) <= 5) { step = s; break outer; } } }
    return r12(step * Math.max(1, Math.ceil(r12(largest / step))));
}
const HEADS = ['No.', 'Objective', 'Window', 'Target', 'Observed', 'Gauge', 'Result', 'Margin', 'Note'], BASE = [44, 210, 120, 110, 140, 240, 100, 90, 180];
const COLOUR = {met: '#16a34a', missed: '#dc2626'}, TICK = '#8b5cf6';
const COMPUTED = 'computed from good / total';
// Section 3: a margin is drawn with an explicit sign: "0" when the two numbers are equal at 12 significant digits, otherwise + or - and the absolute value shown.
const signed = m => m === 0 ? '0' : (m < 0 ? '-' : '+') + show(Math.abs(m));

export function model(slug) {
    const c = cases.find(x => x.slug === slug), options = c.view?.projection?.options ?? {};
    const review = clean(options.slr_review), agreement = clean(options.slr_agreement), note = clean(options.slr_note);
    const objects = c.elements.filter(e => e.role === 'object').map(e => ({title: e.title ?? '', x: e.def?.metadata?.x_slr ?? {}}));
    const given = v => v !== undefined && v !== null;
    // Section 3: observation, result, margin, range, positions.
    const rows = objects.map((o, i) => {
        const x = o.x, target = fin(x.target), observedN = fin(x.observed), goodN = fin(x.good), totalN = fin(x.total), goal = clean(x.goal), goalKnown = goal === 'atleast' || goal === 'atmost';
        let usable = true;
        if (given(x.observed) && observedN === undefined) usable = false; if (given(x.good) && goodN === undefined) usable = false; if (given(x.total) && totalN === undefined) usable = false;
        if (goodN !== undefined && goodN < 0) usable = false; if (totalN !== undefined && totalN <= 0) usable = false;
        if (given(x.observed) && (given(x.good) || given(x.total))) usable = false; if (given(x.good) !== given(x.total)) usable = false;
        if (goodN !== undefined && totalN !== undefined && goodN > totalN) usable = false;
        const computed = usable && observedN === undefined && goodN !== undefined && totalN !== undefined;
        const observation = !usable ? undefined : computed ? r12(r12(goodN) / r12(totalN) * 100) : observedN;
        const unit = clean(x.unit) || (computed ? '%' : '');
        const result = target === undefined || !goalKnown || observation === undefined ? '' : (goal === 'atleast' ? r12(observation) >= r12(target) : r12(observation) <= r12(target)) ? 'met' : 'missed';
        const margin = target === undefined || observation === undefined ? undefined : r12(r12(observation) - r12(target));
        const min = fin(x.min) ?? 0, max = fin(x.max) ?? niceMax(r12(Math.max(0, ...[target, observation].filter(v => v !== undefined))));
        const range = r12(min) < r12(max) ? {min, max} : undefined;
        const pos = v => Math.min(1, Math.max(0, (r12(v) - r12(min)) / (r12(max) - r12(min))));
        const off = observation === undefined || !range ? '' : r12(observation) < r12(min) ? 'low' : r12(observation) > r12(max) ? 'high' : '';
        const scale = [x.target, x.observed, x.good, x.min, x.max].some(given);
        const withUnit = s => [s, unit].filter(Boolean).join(' ');
        const targetText = target !== undefined ? [goal === 'atleast' ? '>=' : goal === 'atmost' ? '<=' : goal, withUnit(show(target))].filter(Boolean).join(' ') : given(x.target) ? String(x.target) : '';
        const observedText = observation !== undefined ? withUnit(show(observation)) : given(x.observed) ? String(x.observed) : '';
        return {number: i + 1, id: clean(x.id), title: clean(o.title), service: clean(x.service) ? 'Service: ' + clean(x.service) : '', measure: clean(x.measure) ? 'Measure: ' + clean(x.measure) : '', window: clean(x.window), note: clean(x.note),
            target, observation, result, margin, range, pos, off, scale, computed, goodText: computed ? 'good ' + show(goodN) : observation === undefined && given(x.good) ? 'good ' + String(x.good) : '', totalText: computed ? 'total ' + show(totalN) : observation === undefined && given(x.total) ? 'total ' + String(x.total) : '', targetText, observedText, marginText: margin === undefined ? '' : withUnit(signed(margin))};
    });
    const met = rows.filter(r => r.result === 'met').length, missed = rows.filter(r => r.result === 'missed').length;
    const caption = `${rows.length} ${rows.length === 1 ? 'objective' : 'objectives'}${met || missed ? ': ' + [met ? `${met} met` : '', missed ? `${missed} missed` : ''].filter(Boolean).join(', ') : ''}`;
    const left = 32, top = 64, rects = [], texts = [], paths = [], boxes = [], text = (t, x, y, size) => texts.push({t, x, y, size});
    const chipW = w => whole(w, 11) + 26, chip = (x, y, w) => { rects.push({x, y, width: chipW(w), height: 20}); texts.push({t: w, x: x + 18, y: y + 14, size: 11}); boxes.push({x: x + 6, y: y + 6, width: 8, height: 8, fill: COLOUR[w]}); };
    // Section 7: the labels under a gauge.
    const labelsOf = r => {
        const items = r.range ? [{t: show(r.range.min), v: r.range.min, at: 'start'}, {t: show(r.range.max), v: r.range.max, at: 'end'}] : [{t: 'no scale', v: 0, at: 'start'}];
        if (r.target !== undefined) {
            const out = r.range && (r12(r.target) < r12(r.range.min) ? 'low' : r12(r.target) > r12(r.range.max) ? 'high' : '');
            items.push({t: `target ${show(r.target)}${out ? ' (off scale)' : ''}`, v: r.target, at: !r.range || out === 'low' ? 'start' : out === 'high' ? 'end' : 'tick', tick: !!r.range && !out});
        }
        return items;
    };
    const place = (r, barW) => {
        const placed = [];
        for (const it of labelsOf(r)) {
            const w = whole(it.t, 11), x0 = it.at === 'start' ? 0 : it.at === 'end' ? barW - w : Math.min(Math.max(r.pos(it.v) * barW - w / 2, 0), barW - w);
            let row = 0; while (placed.some(q => q.row === row && x0 < q.x1 + 6 && x0 + w > q.x0 - 6)) row++;
            placed.push({...it, x0, x1: x0 + w, row});
        }
        return placed;
    };
    // Section 4: the columns.
    const need = w => w + 12, col = (k, ...ws) => Math.max(BASE[k], need(widest(HEADS[k], 11)), ...ws.map(need));
    const W = [
        col(0, whole(String(rows.length), 13)),
        col(1, ...rows.flatMap(r => [widest(r.id, 13), widest(r.title, 12), widest(r.service, 11), widest(r.measure, 11)])),
        col(2, ...rows.map(r => widest(r.window, 12))),
        col(3, ...rows.map(r => widest(r.targetText, 12))),
        col(4, ...rows.flatMap(r => [widest(r.observedText, 12), r.computed ? whole(COMPUTED, 11) : 0, widest(r.goodText, 11), widest(r.totalText, 11)])),
        col(5, ...rows.flatMap(r => r.scale ? labelsOf(r).map(l => whole(l.t, 11)) : [])),
        col(6, ...rows.filter(r => r.result).map(r => chipW(r.result))),
        col(7, ...rows.map(r => widest(r.marginText, 12))),
        col(8, ...rows.map(r => widest(r.note, 12))),
    ];
    const sum = a => a.reduce((x, y) => x + y, 0), X = W.map((_, k) => left + sum(W.slice(0, k))), T = sum(W);
    // Section 5: the band.
    const agreementText = agreement ? 'Agreement: ' + agreement : '';
    const bandW = Math.max(T, 360, widest(review, 16) + 24, widest(agreementText, 13) + 24, widest(note, 13) + 24), inner = bandW - 24;
    const reviewLines = review ? wrap(review, inner, 16) : [], infoLines = [agreementText, note].filter(Boolean).flatMap(t => wrap(t, inner, 13));
    let y = top, band;
    const blocks = [20 * reviewLines.length, 17 * infoLines.length].filter(h => h > 0);
    if (blocks.length) {
        const h = 8 + sum(blocks) + 4 * (blocks.length - 1) + 8; band = {x: left, y: top, width: bandW, height: h};
        let by = top + 8; reviewLines.forEach((l, j) => text(l, left + 12, by + 16 + 20 * j, 16)); by += reviewLines.length ? 20 * reviewLines.length + 4 : 0;
        infoLines.forEach((l, j) => text(l, left + 12, by + 13 + 17 * j, 13)); y = top + h + 16;
    }
    // Section 6: the head.
    const lines = HEADS.map((h, k) => wrap(h, W[k] - 12, 11)), hh = Math.max(28, 12 + 14 * Math.max(...lines.map(l => l.length)));
    HEADS.forEach((_, k) => { rects.push({x: X[k], y, width: W[k], height: hh}); lines[k].forEach((l, j) => text(l, X[k] + 6, y + 6 + 11 + 14 * j, 11)); }); y += hh;
    // Section 7: the rows.
    const heights = [];
    for (const r of rows) {
        const w = k => W[k] - 12, idL = r.id ? wrap(r.id, w(1), 13) : [], titleL = wrap(r.title, w(1), 12), svcL = wrap(r.service, w(1), 11), msrL = wrap(r.measure, w(1), 11);
        const winL = wrap(r.window, w(2), 12), tgtL = wrap(r.targetText, w(3), 12), obsL = wrap(r.observedText, w(4), 12), marL = wrap(r.marginText, w(7), 12), noteL = wrap(r.note, w(8), 12);
        const compL = [...(r.computed ? wrap(COMPUTED, w(4), 11) : []), ...wrap(r.goodText, w(4), 11), ...wrap(r.totalText, w(4), 11)];
        const barW = w(5), labels = r.scale ? place(r, barW) : [], rowsN = labels.length ? Math.max(...labels.map(l => l.row)) + 1 : 0, gaugeH = r.scale ? 6 + 14 + 10 + 5 + 14 * rowsN + 6 : 0;
        const h = Math.max(28, 12 + 17 * idL.length + 15 * titleL.length + 14 * (svcL.length + msrL.length), 12 + 15 * winL.length, 12 + 15 * tgtL.length, 12 + 15 * obsL.length + 14 * compL.length, gaugeH, 12 + (r.result ? 20 : 0), 12 + 15 * marL.length, 12 + 15 * noteL.length), ry = y;
        HEADS.forEach((_, k) => rects.push({x: X[k], y: ry, width: W[k], height: h}));
        text(String(r.number), X[0] + 6, ry + 6 + 13, 13);
        let ty = ry + 6; idL.forEach((l, j) => text(l, X[1] + 6, ty + 13 + 17 * j, 13)); ty += 17 * idL.length; titleL.forEach((l, j) => text(l, X[1] + 6, ty + 12 + 15 * j, 12)); ty += 15 * titleL.length;
        [...svcL, ...msrL].forEach((l, j) => text(l, X[1] + 6, ty + 11 + 14 * j, 11));
        winL.forEach((l, j) => text(l, X[2] + 6, ry + 6 + 12 + 15 * j, 12)); tgtL.forEach((l, j) => text(l, X[3] + 6, ry + 6 + 12 + 15 * j, 12)); obsL.forEach((l, j) => text(l, X[4] + 6, ry + 6 + 12 + 15 * j, 12));
        compL.forEach((l, j) => text(l, X[4] + 6, ry + 6 + 15 * obsL.length + 11 + 14 * j, 11));
        if (r.scale) {
            const barY = ry + 6 + 14, bx = X[5] + 6, at = v => bx + r.pos(v) * barW;
            rects.push({x: bx, y: barY, width: barW, height: 10});
            if (r.range) {
                if (r.observation !== undefined && r.pos(r.observation) > 0) rects.push({x: bx, y: barY, width: at(r.observation) - bx, height: 10, filled: true});
                for (const l of labels) if (l.tick) boxes.push({x: at(l.v) - 1, y: barY - 3, width: 2, height: 16, fill: TICK});
                if (r.observation !== undefined) {
                    const mx = at(r.observation), n2 = v => +v.toFixed(3); paths.push(`M${n2(mx)},${n2(barY - 1)}L${n2(mx - 5)},${n2(barY - 9)}L${n2(mx + 5)},${n2(barY - 9)}Z`);
                    if (r.off) text('off scale', r.off === 'high' ? mx - 8 - whole('off scale', 11) : mx + 8, barY - 3, 11);
                }
            }
            labels.forEach(l => text(l.t, bx + l.x0, barY + 10 + 5 + 11 + 14 * l.row, 11));
        }
        if (r.result) chip(X[6] + 6, ry + 6, r.result);
        marL.forEach((l, j) => text(l, X[7] + 6, ry + 6 + 12 + 15 * j, 12)); noteL.forEach((l, j) => text(l, X[8] + 6, ry + 6 + 12 + 15 * j, 12));
        heights.push(h); y += h;
    }
    // Section 8: the caption.
    const strip = {x: left, y: y + 24, width: estimate(caption, 13) + 16, height: 28}; text(caption, strip.x + 8, strip.y + 19, 13);
    return {rows, W, T, bandW, band, rects, texts, paths, boxes, strip, caption, heights, hh, left};
}
function flat(slug) {
    const scene = load(slug), rects = [], texts = [], paths = [], boxes = [];
    for (const it of scene.items) for (const p of it.primitives ?? []) {
        if (p.kind === 'rect') boxes.push({...p.bounds, fill: p.paint.fill});
        else if (p.kind === 'ellipse') boxes.push({...p.bounds, fill: p.paint.fill});
        else if (p.kind === 'path') { const q = [...p.d.matchAll(/Q(-?[\d.]+),(-?[\d.]+)/g)].map(m => [Number(m[1]), Number(m[2])]); if (q.length === 4) { const xs = q.map(a => a[0]), ys = q.map(a => a[1]); rects.push({x: Math.min(...xs), y: Math.min(...ys), width: Math.max(...xs) - Math.min(...xs), height: Math.max(...ys) - Math.min(...ys), fill: p.paint.fill}); } else paths.push(p.d); }
        else if (p.kind === 'text') for (const r of p.runs) texts.push({t: r.text, x: r.x, y: r.y, size: r.style?.['font-size']});
    }
    return {rects, texts, paths, boxes};
}
const near = (a, b) => Math.abs(a - b) < 0.011;
function check(slug) {
    const m = model(slug), s = flat(slug), all = [...m.rects, m.strip, ...(m.band ? [m.band] : [])];
    for (const r of all) assert.ok(s.rects.some(q => near(q.x, r.x) && near(q.y, r.y) && near(q.width, r.width) && near(q.height, r.height) && (r.filled === undefined || (q.fill !== 'none' && q.fill !== '#ffffff') === r.filled)), `${slug}: rectangle ${JSON.stringify(r)}`);
    for (const b of m.boxes) assert.ok(s.boxes.some(q => near(q.x, b.x) && near(q.y, b.y) && near(q.width, b.width) && near(q.height, b.height) && q.fill === b.fill) || s.rects.some(q => near(q.x, b.x) && near(q.y, b.y) && near(q.width, b.width) && near(q.height, b.height)), `${slug}: tick or dot ${JSON.stringify(b)}`);
    for (const t of m.texts) assert.ok(s.texts.some(q => q.t === t.t && near(q.x, t.x) && near(q.y, t.y)), `${slug}: text ${JSON.stringify(t)}`);
    for (const d of m.paths) assert.ok(s.paths.includes(d), `${slug}: marker ${d}`);
    return m;
}
const slugs = cases.filter(c => c.profile === 'slr.review@1').map(c => c.slug);

test('the worked example (slr-worked): observations, results, margins, ranges, positions, columns, band, head, rows, gauge labels, chips and caption follow the chapter', () => {
    const m = check('slr-worked');
    assert.deepEqual(m.rows.map(r => [r.observation, r.result, r.margin, r.range.min, r.range.max]), [[742, 'met', -58, 0, 800], [0.62, 'missed', 0.12, 0, 0.8], [99.9490740741, 'met', 0.0490740741, 99, 100]]);
    assert.deepEqual(m.rows.map(r => r.marginText), ['-58 ms', '+0.12 %', '+0.0491 %']);
    assert.deepEqual(m.rows.map(r => show(r.pos(r.observation))), ['0.9275', '0.775', '0.9491']);
    assert.equal(m.caption, '3 objectives: 2 met, 1 missed');
});
test('the nice maximum, the comparison at the target, the 12-digit rounding, the signed margin and the computed percentage follow the rules, written again here', () => {
    assert.deepEqual([0, 1, 5, 7, 10, 42, 85, 90, 99.95, 100, 101, 1240, 0.62, 800, 30].map(niceMax), [1, 1, 5, 8, 10, 50, 100, 100, 100, 100, 150, 1500, 0.8, 800, 30]);
    const noise = model('slr-float-noise').rows;
    assert.deepEqual(noise.map(r => [r.result, r.margin]), [['met', 0], ['met', 0], ['met', 0]]);
    assert.equal(noise[2].observation, 33.3333333333);
    const rounding = model('slr-display-rounding').rows;
    assert.deepEqual(rounding.map(r => [r.observedText, r.targetText, r.result, r.marginText]), [['66.6667 %', '>= 66.6667 %', 'missed', '-0 %'], ['1.2346 s', '<= 1.5 s', 'met', '-0.2654 s'], ['12.3 s', '<= 12.3 s', 'met', '0 s']]);
    assert.deepEqual(model('slr-off-scale').rows.map(r => r.off), ['high', 'low', '', '']);
    assert.deepEqual(model('slr-computed-unit').rows.map(r => r.observedText), ['93 %', '93 pct', '93']);
    assert.deepEqual(signedCases(), ['+0.05', '-58', '0', '+0', '-0', '+1.2346']);
});
function signedCases() { return [0.05, -58, 0, 0.00001, -0.00004, 1.23456789].map(signed); }
test('the observation is missing when any of its numbers is wrong, and there is then no result and no margin', () => {
    for (const slug of ['slr-observed-and-good', 'slr-only-good', 'slr-total-zero', 'slr-good-over-total', 'slr-good-negative']) for (const r of model(slug).rows) assert.deepEqual([r.observation, r.result, r.margin], [undefined, '', undefined], slug);
    assert.deepEqual(model('slr-no-observation').rows.map(r => r.result), ['met', '']);
    assert.deepEqual(model('slr-no-goal').rows.map(r => [r.result, r.margin]), [['', 0.05]]);
});
test('the result chips are white with a coloured outline and dot, the target tick is a filled shape with no outline, and the markers keep a fill under the night theme', () => {
    const lightness = hex => { const c = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255).map(v => v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * c[0] + .7152 * c[1] + .0722 * c[2]; };
    for (const slug of ['slr-full', 'slr-dark']) {
        const prims = load(slug).items.flatMap(it => it.primitives ?? []);
        const dots = prims.filter(p => p.kind === 'ellipse' && p.bounds.width === 8), ticks = prims.filter(p => p.kind === 'rect' && p.bounds.width === 2 && p.bounds.height === 16);
        assert.equal(dots.length, 8, slug); assert.ok(ticks.length >= 7, slug);
        for (const t of ticks) { assert.equal(t.paint.stroke, 'none'); assert.equal(t.paint.fill, TICK); }
        const markers = prims.filter(p => p.kind === 'path' && /^M[\d.]+,[\d.]+L[\d.]+,[\d.]+L[\d.]+,[\d.]+Z$/.test(p.d));
        assert.equal(markers.length, 8, slug);
        for (const p of markers) { assert.equal(p.paint.stroke, 'none'); assert.ok(slug === 'slr-full' || lightness(p.paint.fill) <= .85, p.paint.fill); }
    }
});
test('every conformance case of the profile is recomputed from the chapter and found in its scene', () => {
    assert.equal(slugs.length, 26);
    for (const slug of slugs) check(slug);
});
