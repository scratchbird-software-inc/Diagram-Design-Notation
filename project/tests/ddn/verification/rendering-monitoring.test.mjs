import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';

// Recomputes the worked example and the other cases of standard/presentation/rendering-monitoring.md. The model is written from the chapter, not from the code or from the shared module: it works out the state, the
// freshness word, the gauge range (with the nice maximum), the position of every number on its bar and the caption (section 3), sizes the columns (section 4), the band (section 5), the heads and the rows (sections 6 to 8),
// places the gauge labels (section 7) and the caption (section 9), then looks for every rectangle, every text, every tick, marker and chip of the model in the committed scene of the case. The inputs are the conformance cases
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
const SH = ['Source', 'Value', 'Gauge', 'Age', 'Note'], SB = [190, 100, 240, 110, 180], EH = ['Time', 'Severity', 'Source', 'Event'], EB = [130, 112, 170, 360];
const COLOUR = {ok: '#16a34a', warning: '#d97706', critical: '#dc2626', fresh: '#16a34a', stale: '#d97706', info: '#3b82f6'};

export function model(slug) {
    const c = cases.find(x => x.slug === slug), options = c.view?.projection?.options ?? {};
    const board = clean(options.mon_board), asof = clean(options.mon_asof), note = clean(options.mon_note), staleN = fin(options.mon_stale), stale = staleN !== undefined && staleN > 0 ? staleN : undefined;
    const objects = c.elements.filter(e => e.role === 'object').map(e => ({title: e.title ?? '', x: e.def?.metadata?.x_mon ?? {}}));
    const sourcesIn = objects.filter(o => !clean(o.x.kind) || clean(o.x.kind) === 'source'), eventsIn = objects.filter(o => clean(o.x.kind) === 'event'), others = objects.filter(o => clean(o.x.kind) && !['source', 'event'].includes(clean(o.x.kind)));
    // Section 3: states, freshness, ranges, positions.
    const sources = sourcesIn.map(o => {
        const x = o.x, value = fin(x.value), age = fin(x.age), warn = fin(x.warn), crit = fin(x.crit), badWord = clean(x.bad), below = badWord === 'below', badOk = !badWord || badWord === 'above' || badWord === 'below';
        const hit = (t, v) => below ? r12(v) <= r12(t) : r12(v) >= r12(t);
        const state = value === undefined || !badOk || (warn === undefined && crit === undefined) ? '' : crit !== undefined && hit(crit, value) ? 'critical' : warn !== undefined && hit(warn, value) ? 'warning' : 'ok';
        const fresh = stale === undefined || age === undefined || age < 0 ? '' : r12(age) > r12(stale) ? 'stale' : 'fresh';
        const min = fin(x.min) ?? 0, max = fin(x.max) ?? niceMax(r12(Math.max(0, ...[value, warn, crit].filter(v => v !== undefined))));
        const range = r12(min) < r12(max) ? {min, max} : undefined;
        const pos = v => Math.min(1, Math.max(0, (r12(v) - r12(min)) / (r12(max) - r12(min))));
        const off = value === undefined || !range ? '' : r12(value) < r12(min) ? 'low' : r12(value) > r12(max) ? 'high' : '';
        const scale = [x.value, x.warn, x.crit, x.min, x.max].some(v => v !== undefined && v !== null);
        const ageText = age !== undefined ? show(age) + ' min' : x.age !== undefined && x.age !== null ? String(x.age) : '';
        const valueText = [value !== undefined ? show(value) : x.value !== undefined && x.value !== null ? String(x.value) : '', clean(x.unit)].filter(Boolean).join(' ');
        return {title: clean(o.title), observed: clean(x.observed), note: clean(x.note), value, warn, crit, state, fresh, range, pos, off, scale, ageText, valueText};
    });
    const events = eventsIn.map(o => ({title: clean(o.title), time: clean(o.x.time), source: clean(o.x.source), severity: clean(o.x.severity), note: clean(o.x.note)}));
    const count = f => sources.filter(f).length, cnt = {ok: count(s => s.state === 'ok'), warning: count(s => s.state === 'warning'), critical: count(s => s.state === 'critical'), stale: count(s => s.fresh === 'stale')};
    const stateParts = Object.entries(cnt).filter(([, k]) => k > 0).map(([w, k]) => `${k} ${w}`);
    const caption = [sources.length || !events.length ? `${sources.length} ${sources.length === 1 ? 'source' : 'sources'}${stateParts.length ? ': ' + stateParts.join(', ') : ''}` : '', events.length ? `${events.length} ${events.length === 1 ? 'event' : 'events'}` : ''].filter(Boolean).join('; ');
    const left = 32, top = 64, rects = [], texts = [], paths = [], boxes = [], text = (t, x, y, size) => texts.push({t, x, y, size});
    const chipW = w => whole(w, 11) + 26, chip = (x, y, w) => { rects.push({x, y, width: chipW(w), height: 20}); texts.push({t: w, x: x + 18, y: y + 14, size: 11}); boxes.push({x: x + 6, y: y + 6, width: 8, height: 8, fill: COLOUR[w] ?? '#94a3b8'}); };
    // Section 7: the labels under a gauge.
    const labelsOf = s => {
        const items = s.range ? [{t: show(s.range.min), v: s.range.min, at: 'start'}, {t: show(s.range.max), v: s.range.max, at: 'end'}] : [{t: 'no scale', v: 0, at: 'start'}];
        for (const [word, v, colour] of [['warn', s.warn, '#d97706'], ['crit', s.crit, '#dc2626']]) if (v !== undefined) {
            const out = s.range && (r12(v) < r12(s.range.min) ? 'low' : r12(v) > r12(s.range.max) ? 'high' : '');
            items.push({t: `${word} ${show(v)}${out ? ' (off scale)' : ''}`, v, at: !s.range || out === 'low' ? 'start' : out === 'high' ? 'end' : 'tick', colour: s.range && !out ? colour : undefined});
        }
        return items;
    };
    const place = (s, barW) => {
        const placed = [];
        for (const it of labelsOf(s)) {
            const w = whole(it.t, 11), x0 = it.at === 'start' ? 0 : it.at === 'end' ? barW - w : Math.min(Math.max(s.pos(it.v) * barW - w / 2, 0), barW - w);
            let row = 0; while (placed.some(q => q.row === row && x0 < q.x1 + 6 && x0 + w > q.x0 - 6)) row++;
            placed.push({...it, x0, x1: x0 + w, row});
        }
        return placed;
    };
    // Section 4: the columns.
    const need = w => w + 12, col = (base, heads, k, ...ws) => Math.max(base[k], need(widest(heads[k], 11)), ...ws.map(need));
    const sW = [
        col(SB, SH, 0, ...sources.flatMap(s => [widest(s.title, 12), widest(s.observed, 11)])),
        col(SB, SH, 1, ...sources.map(s => widest(s.valueText, 12))),
        col(SB, SH, 2, ...sources.flatMap(s => [s.state ? chipW(s.state) : 0, ...(s.scale ? labelsOf(s).map(l => whole(l.t, 11)) : [])])),
        col(SB, SH, 3, ...sources.flatMap(s => [widest(s.ageText, 12), s.fresh ? chipW(s.fresh) : 0])),
        col(SB, SH, 4, ...sources.map(s => widest(s.note, 12))),
    ];
    const eW = [
        col(EB, EH, 0, ...events.map(e => widest(e.time, 12))), col(EB, EH, 1, ...events.filter(e => e.severity).map(e => chipW(e.severity))),
        col(EB, EH, 2, ...events.map(e => widest(e.source, 12))), col(EB, EH, 3, ...events.flatMap(e => [widest(e.title, 12), widest(e.note, 11)])),
    ];
    const sum = a => a.reduce((x, y) => x + y, 0), sX = sW.map((_, k) => left + sum(sW.slice(0, k))), eX = eW.map((_, k) => left + sum(eW.slice(0, k))), sT = sum(sW), eT = sum(eW);
    // Section 5: the band.
    const asofText = asof ? 'As of ' + asof : '', staleText = stale !== undefined ? `Stale after ${show(stale)} min` : '';
    const bandW = Math.max(sT, eT, 360, widest(board, 16) + 24, widest(asofText, 13) + 24, widest(staleText, 13) + 24, widest(note, 13) + 24), inner = bandW - 24, wide = Math.max(bandW, sT, eT);
    const boardLines = board ? wrap(board, inner, 16) : [], infoLines = [asofText, staleText, note].filter(Boolean).flatMap(t => wrap(t, inner, 13));
    let y = top, band;
    const blocks = [20 * boardLines.length, 17 * infoLines.length].filter(h => h > 0);
    if (blocks.length) {
        const h = 8 + sum(blocks) + 4 * (blocks.length - 1) + 8; band = {x: left, y: top, width: bandW, height: h};
        let by = top + 8; boardLines.forEach((l, j) => text(l, left + 12, by + 16 + 20 * j, 16)); by += boardLines.length ? 20 * boardLines.length + 4 : 0;
        infoLines.forEach((l, j) => text(l, left + 12, by + 13 + 17 * j, 13)); y = top + h + 16;
    }
    // Section 6: headings and heads.
    const heading = (t, empty) => { text(t, left, y + 15, 15); if (empty) text('none written', left + 12, y + 15 + 9 + 14, 12); y += 15 + 9 + (empty ? 22 : 0); };
    const head = (heads, widths, xs) => {
        const lines = heads.map((h, k) => wrap(h, widths[k] - 12, 11)), h = Math.max(28, 12 + 14 * Math.max(...lines.map(l => l.length)));
        heads.forEach((_, k) => { rects.push({x: xs[k], y, width: widths[k], height: h}); lines[k].forEach((l, j) => text(l, xs[k] + 6, y + 6 + 11 + 14 * j, 11)); }); y += h;
    };
    const heights = [], notFound = [];
    heading('Sources', !sources.length);
    if (sources.length) {
        head(SH, sW, sX);
        for (const s of sources) {
            const w = k => sW[k] - 12, titleL = wrap(s.title, w(0), 12), obsL = wrap(s.observed, w(0), 11), valL = wrap(s.valueText, w(1), 12), ageL = wrap(s.ageText, w(3), 12), noteL = wrap(s.note, w(4), 12);
            const barW = w(2), labels = s.scale ? place(s, barW) : [], rowsN = labels.length ? Math.max(...labels.map(l => l.row)) + 1 : 0, gaugeTop = 6 + (s.state ? 24 : 0);
            const gaugeH = s.scale ? gaugeTop + 14 + 10 + 5 + 14 * rowsN + 6 : 0, ageH = 12 + 15 * ageL.length + (s.fresh ? 24 : 0);
            const h = Math.max(28, 12 + 15 * titleL.length + 14 * obsL.length, 12 + 15 * valL.length, gaugeH, ageH, 12 + 15 * noteL.length), ry = y;
            SH.forEach((_, k) => rects.push({x: sX[k], y: ry, width: sW[k], height: h}));
            titleL.forEach((l, j) => text(l, sX[0] + 6, ry + 6 + 12 + 15 * j, 12)); obsL.forEach((l, j) => text(l, sX[0] + 6, ry + 6 + 15 * titleL.length + 11 + 14 * j, 11));
            valL.forEach((l, j) => text(l, sX[1] + 6, ry + 6 + 12 + 15 * j, 12));
            if (s.state) chip(sX[2] + 6, ry + 6, s.state);
            if (s.scale) {
                const barY = ry + gaugeTop + 14, bx = sX[2] + 6, at = v => bx + s.pos(v) * barW;
                rects.push({x: bx, y: barY, width: barW, height: 10});
                if (s.range) {
                    if (s.value !== undefined && s.pos(s.value) > 0) rects.push({x: bx, y: barY, width: at(s.value) - bx, height: 10, filled: true});
                    for (const l of labels) if (l.colour) boxes.push({x: at(l.v) - 1, y: barY - 3, width: 2, height: 16, fill: l.colour});
                    if (s.value !== undefined) {
                        const mx = at(s.value), n2 = v => +v.toFixed(3); paths.push(`M${n2(mx)},${n2(barY - 1)}L${n2(mx - 5)},${n2(barY - 9)}L${n2(mx + 5)},${n2(barY - 9)}Z`);
                        if (s.off) text('off scale', s.off === 'high' ? mx - 8 - whole('off scale', 11) : mx + 8, barY - 3, 11);
                    }
                }
                labels.forEach(l => text(l.t, bx + l.x0, barY + 10 + 5 + 11 + 14 * l.row, 11));
            }
            ageL.forEach((l, j) => text(l, sX[3] + 6, ry + 6 + 12 + 15 * j, 12)); if (s.fresh) chip(sX[3] + 6, ry + 6 + 15 * ageL.length + 4, s.fresh);
            noteL.forEach((l, j) => text(l, sX[4] + 6, ry + 6 + 12 + 15 * j, 12));
            heights.push(h); y += h;
        }
    }
    y += 16; heading('Events', !events.length);
    if (events.length) {
        head(EH, eW, eX);
        for (const e of events) {
            const w = k => eW[k] - 12, timeL = wrap(e.time, w(0), 12), srcL = wrap(e.source, w(2), 12), titleL = wrap(e.title, w(3), 12), noteL = wrap(e.note, w(3), 11);
            const h = Math.max(28, 12 + 15 * timeL.length, e.severity ? 32 : 0, 12 + 15 * srcL.length, 12 + 15 * titleL.length + 14 * noteL.length), ry = y;
            EH.forEach((_, k) => rects.push({x: eX[k], y: ry, width: eW[k], height: h}));
            timeL.forEach((l, j) => text(l, eX[0] + 6, ry + 6 + 12 + 15 * j, 12)); if (e.severity) chip(eX[1] + 6, ry + 6, e.severity);
            srcL.forEach((l, j) => text(l, eX[2] + 6, ry + 6 + 12 + 15 * j, 12)); titleL.forEach((l, j) => text(l, eX[3] + 6, ry + 6 + 12 + 15 * j, 12));
            noteL.forEach((l, j) => text(l, eX[3] + 6, ry + 6 + 15 * titleL.length + 11 + 14 * j, 11));
            y += h;
        }
    }
    if (others.length) { y += 16; heading('Kind not understood', false); for (const o of others) { const ls = wrap(`${clean(o.title)} (kind written: ${clean(o.x.kind)})`, wide - 24, 12); ls.forEach((l, j) => text(l, left + 12, y + 2 + 12 + 15 * j, 12)); y += 4 + 15 * ls.length; } }
    // Section 9: the caption.
    const strip = {x: left, y: y + 24, width: estimate(caption, 13) + 16, height: 28}; text(caption, strip.x + 8, strip.y + 19, 13);
    return {sources, events, sW, eW, sT, eT, bandW, band, rects, texts, paths, boxes, strip, caption, heights, notFound};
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
const slugs = cases.filter(c => c.profile === 'mon.board@1').map(c => c.slug);

test('the worked example (mon-worked): states, freshness words, ranges, positions, columns, band, heads, rows, gauge labels, chips and caption follow the chapter', () => {
    const m = check('mon-worked');
    assert.deepEqual(m.sources.map(s => [s.state, s.fresh, s.range.min, s.range.max]), [['ok', 'fresh', 0, 100], ['warning', 'stale', 0, 25]]);
    assert.deepEqual(m.sources.map(s => s.pos(s.value)), [0.42, 0.72]);
    assert.equal(m.caption, '2 sources: 1 ok, 1 warning, 1 stale; 1 event');
    assert.deepEqual(m.sW, [190, 100, 240, 110, 180]);
    assert.deepEqual(m.eW, [130, 112, 170, 360]);
    assert.equal(m.bandW, 820);
    assert.deepEqual(m.band, {x: 32, y: 64, width: 820, height: 8 + 20 + 17 * 2 + 4 + 8});
    assert.deepEqual(m.heights, [93, 93]);
});
test('the nice maximum, the state at a threshold, the 12-digit rounding and the freshness limit follow the rules, written again here', () => {
    assert.deepEqual([0, 1, 5, 7, 10, 42, 85, 90, 94, 100, 101, 1240, 2500, 0.35, 1.25].map(niceMax), [1, 1, 5, 8, 10, 50, 100, 100, 100, 100, 150, 1500, 2500, 0.4, 1.5]);
    const m = model('mon-on-threshold');
    assert.deepEqual(m.sources.map(s => s.state), ['warning', 'critical', 'warning', 'critical']);
    assert.deepEqual(model('mon-float-noise').sources.map(s => [s.state, s.fresh]), [['warning', 'fresh'], ['critical', 'fresh'], ['ok', 'fresh']]);
    assert.deepEqual(model('mon-off-scale').sources.map(s => s.off), ['high', 'low', '']);
    assert.deepEqual(model('mon-no-stale').sources.map(s => s.fresh), ['', '']);
    assert.deepEqual(model('mon-stale-zero').sources.map(s => s.fresh), ['']);
});
test('the state chips are white with a coloured outline and dot (so that they read on a light and on a dark surface); the ticks and the dots are filled shapes with no outline', () => {
    for (const slug of ['mon-full', 'mon-dark']) {
        const prims = load(slug).items.flatMap(it => it.primitives ?? []);
        const dots = prims.filter(p => p.kind === 'ellipse' && p.bounds.width === 8), ticks = prims.filter(p => p.kind === 'rect' && p.bounds.width === 2 && p.bounds.height === 16);
        assert.ok(dots.length >= 16 && ticks.length >= 10, slug);
        for (const t of ticks) { assert.equal(t.paint.stroke, 'none'); assert.ok(['#d97706', '#dc2626'].includes(t.paint.fill)); }
        const chips = prims.filter(p => p.kind === 'path' && /Q/.test(p.d) && p.paint['stroke-width'] === 1.5 && p.paint.stroke !== '#1d4ed8' && p.paint.stroke !== '#94a3b8' && /^M[\d.]+,[\d.]+H/.test(p.d));
        assert.ok(chips.length >= 16, slug);
    }
});
test('under the night theme the bar, its filled part and the markers keep a fill that the dark-surface mapping leaves alone', () => {
    const lightness = hex => { const c = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255).map(v => v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * c[0] + .7152 * c[1] + .0722 * c[2]; };
    const prims = load('mon-dark').items.flatMap(it => it.primitives ?? []);
    const markers = prims.filter(p => p.kind === 'path' && /^M[\d.]+,[\d.]+L[\d.]+,[\d.]+L[\d.]+,[\d.]+Z$/.test(p.d));
    assert.ok(markers.length >= 8);
    for (const p of markers) { assert.equal(p.paint.stroke, 'none'); assert.ok(lightness(p.paint.fill) <= .85, p.paint.fill); }
});
test('every conformance case of the profile is recomputed from the chapter and found in its scene', () => {
    assert.equal(slugs.length, 31);
    for (const slug of slugs) check(slug);
});
