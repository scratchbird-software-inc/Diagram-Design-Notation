import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';

// Recomputes the worked example and the other cases of standard/presentation/rendering-validation-plan.md. The model is written from the chapter, not from the code: it reads the changes (sections 1 and 3), sizes the columns (section 4), the band (section 5), the head and the rows (section 6), the criteria boxes, the ticks, the approval records, the chips and the outcome (section 7) and the caption (section 8), then looks for every rectangle and every text of the model in the committed scene of the case. The inputs are the conformance cases themselves (tooling/website/conformance-cases.mjs).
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
const same = s => s.trim().toLowerCase();
const items = v => typeof v === 'string' ? v.split(';').map(s => s.trim()).filter(Boolean) : [];
const HEADS = ['No.', 'Scenario', 'Stakeholders', 'Acceptance criteria', 'Observed', 'Result'], BASE = [44, 220, 150, 240, 200, 120];
const clean = v => typeof v === 'string' ? v.trim() : '';
const RESULTS = ['not run', 'passed', 'failed', 'inconclusive'];

export function model(slug) {
    const c = cases.find(x => x.slug === slug), options = c.view?.projection?.options ?? {};
    const objs = c.elements.filter(e => e.role === 'object'), kindOf = e => clean(e.def?.metadata?.x_val?.kind);
    const stakes = objs.filter(e => kindOf(e) === 'stakeholder').map(e => ({title: e.title ?? '', concern: clean(e.def?.metadata?.x_val?.concern)}));
    const others = objs.filter(e => !['stakeholder', 'scenario'].includes(kindOf(e))).map(e => ({title: e.title ?? '', kind: kindOf(e)}));
    const rows = objs.filter(e => kindOf(e) === 'scenario').map((e, i) => {
        const x = e.def?.metadata?.x_val ?? {}, met = items(x.met).map(same), wanted = items(x.criteria).map(same);
        const criteria = items(x.criteria).map(t => ({text: t, on: met.includes(same(t))})), extras = items(x.met).filter(t => !wanted.includes(same(t)));
        const who = items(x.stakeholders).map(t => stakes.find(s => same(s.title) === same(t))?.title ?? t);
        return {number: i + 1, title: e.title ?? '', id: clean(x.id), who, criteria, extras, p: criteria.filter(a => a.on).length, observed: clean(x.observed), result: clean(x.result), note: clean(x.note)};
    });
    const counts = RESULTS.map(s => rows.filter(r => r.result === s).length);
    const parts = RESULTS.map((s, k) => counts[k] ? `${s} ${counts[k]}` : '').filter(Boolean);
    const caption = `${rows.length} ${rows.length === 1 ? 'scenario' : 'scenarios'}${parts.length ? ': ' + parts.join(', ') : ''}; ${stakes.length} ${stakes.length === 1 ? 'stakeholder' : 'stakeholders'}`;
    const plan = clean(options.val_plan), use = clean(options.val_use), note = clean(options.val_note), left = 32, top = 64;
    const rects = [], texts = [], paths = [], text = (t, x, y, size) => texts.push({t, x, y, size});
    const crit = r => [...r.criteria, ...r.extras.map(t => ({text: t + ' (not in criteria)', on: true}))];
    const need = w => w + 12, whole = (t, s) => Math.ceil(estimate(t, s)), chipW = word => whole(word, 11) + 26;
    // Section 4: the columns.
    const col = (k, ...ws) => Math.max(BASE[k], need(widest(HEADS[k], 11)), ...ws.map(need));
    const colW = [
        col(0, whole(String(rows.length), 13)),
        col(1, ...rows.flatMap(r => [widest(r.id, 13), widest(r.title, 12), widest(r.note, 11)])),
        col(2, ...rows.flatMap(r => r.who.map(w => widest(w, 12)))),
        col(3, ...rows.flatMap(r => crit(r).map(a => 16 + widest(a.text, 12))), ...rows.filter(r => r.criteria.length).map(r => whole(`${r.p} of ${r.criteria.length}`, 11))),
        col(4, ...rows.map(r => widest(r.observed, 12))),
        col(5, ...rows.filter(r => r.result).map(r => chipW(r.result))),
    ];
    const tableW = colW.reduce((a, b) => a + b, 0), colX = colW.map((_, k) => left + colW.slice(0, k).reduce((a, b) => a + b, 0));
    // Section 5: the chips and the band.
    const chips = stakes.map(s => { const t = wrap(s.title, 184, 12), i = wrap(s.concern, 184, 11); return {s, t, i, width: Math.max(0, ...t.map(l => whole(l, 12)), ...i.map(l => whole(l, 11))) + 16, height: Math.max(28, 16 + 15 * t.length + (i.length ? 2 + 14 * i.length : 0))}; });
    const bandW = Math.max(tableW, 360, widest(plan, 16) + 24, widest(use, 13) + 24, widest(note, 11) + 24, ...chips.map(c => c.width)), inner = bandW - 24;
    const planL = plan ? wrap(plan, inner, 16) : [], useL = use ? wrap(use, inner, 13) : [], noteL = note ? wrap(note, inner, 11) : [];
    let y = top, band;
    const blocks = [20 * planL.length, useL.length ? 14 + 17 * useL.length : 0, 14 * noteL.length].filter(h => h > 0);
    if (blocks.length) {
        const h = 8 + blocks.reduce((a, b) => a + b, 0) + 4 * (blocks.length - 1) + 8; band = {x: left, y: top, width: bandW, height: h};
        let by = top + 8; planL.forEach((l, j) => text(l, left + 12, by + 16 + 20 * j, 16)); by += planL.length ? 20 * planL.length + 4 : 0;
        if (useL.length) { text('Intended use', left + 12, by + 11, 11); by += 14; useL.forEach((l, j) => text(l, left + 12, by + 13 + 17 * j, 13)); by += 17 * useL.length + 4; }
        noteL.forEach((l, j) => text(l, left + 12, by + 11 + 14 * j, 11));
        y = top + h + 16;
    }
    if (chips.length) {
        text('Stakeholders', left, y + 11, 11);
        let cx = 0, cy = y + 14 + 4, lineH = 0;
        for (const c of chips) {
            if (cx > 0 && cx + 8 + c.width > bandW) { cy += lineH + 8; cx = 0; lineH = 0; } else if (cx > 0) cx += 8;
            rects.push({x: left + cx, y: cy, width: c.width, height: c.height});
            c.t.forEach((l, j) => text(l, left + cx + 8, cy + 8 + 12 + 15 * j, 12));
            c.i.forEach((l, j) => text(l, left + cx + 8, cy + 8 + 15 * c.t.length + 2 + 11 + 14 * j, 11));
            cx += c.width; lineH = Math.max(lineH, c.height);
        }
        y = cy + lineH + 16;
    }
    // Section 6: the head and the rows; section 7: the criteria boxes, the ticks and the result chips.
    const headLines = HEADS.map((h, k) => wrap(h, colW[k] - 12, 11)), headH = Math.max(28, 12 + 14 * Math.max(...headLines.map(l => l.length)));
    HEADS.forEach((_, k) => { rects.push({x: colX[k], y, width: colW[k], height: headH}); headLines[k].forEach((l, j) => text(l, colX[k] + 6, y + 6 + 11 + 14 * j, 11)); });
    let ry = y + headH; const heights = [];
    for (const r of rows) {
        const w = k => colW[k] - 12, idL = r.id ? wrap(r.id, w(1), 13) : [], tiL = wrap(r.title, w(1), 12), noL = wrap(r.note, w(1), 11);
        const crL = crit(r).map(a => ({on: a.on, lines: wrap(a.text, w(3) - 16, 12)})), crN = crL.reduce((s, a) => s + a.lines.length, 0), tally = r.criteria.length ? `${r.p} of ${r.criteria.length}` : '';
        const whL = r.who.map(a => wrap(a, w(2), 12)), whN = whL.reduce((s, l) => s + l.length, 0), obL = wrap(r.observed, w(4), 12);
        const h = Math.max(28, 12 + 17 * idL.length + 15 * tiL.length + 14 * noL.length, 12 + 15 * whN, 12 + 15 * crN + (tally ? 4 + 14 : 0), 12 + 15 * obL.length, 12 + (r.result ? 20 : 0));
        HEADS.forEach((_, k) => rects.push({x: colX[k], y: ry, width: colW[k], height: h}));
        text(String(r.number), colX[0] + 6, ry + 6 + 13, 13);
        let ty = ry + 6; idL.forEach((l, j) => text(l, colX[1] + 6, ty + 13 + 17 * j, 13)); ty += 17 * idL.length;
        tiL.forEach((l, j) => text(l, colX[1] + 6, ty + 12 + 15 * j, 12)); ty += 15 * tiL.length;
        noL.forEach((l, j) => text(l, colX[1] + 6, ty + 11 + 14 * j, 11));
        let wi = 0; whL.forEach(lines => lines.forEach(l => { text(l, colX[2] + 6, ry + 6 + 12 + 15 * wi, 12); wi++; }));
        let ii = 0;
        for (const a of crL) {
            const lt = ry + 6 + 15 * ii, bx = colX[3] + 6, by = lt + 3;
            rects.push({x: bx, y: by, width: 10, height: 10, filled: a.on});
            if (a.on) paths.push('M' + [[bx + 1.2, by + 5.2], [bx + 2.4, by + 4], [bx + 4.2, by + 5.8], [bx + 7.6, by + 1.8], [bx + 8.8, by + 3], [bx + 4.2, by + 8.2]].map(q => q.join(',')).join('L') + 'Z');
            a.lines.forEach((l, j) => text(l, bx + 16, lt + 12 + 15 * j, 12)); ii += a.lines.length;
        }
        if (tally) text(tally, colX[3] + 6, ry + 6 + 15 * crN + 4 + 11, 11);
        obL.forEach((l, j) => text(l, colX[4] + 6, ry + 6 + 12 + 15 * j, 12));
        if (r.result) { const x = colX[5] + 6, yy = ry + 6; rects.push({x, y: yy, width: chipW(r.result), height: 20}, {x: x + 6, y: yy + 6, width: 8, height: 8}); text(r.result, x + 18, yy + 14, 11); }
        heights.push(h); ry += h;
    }
    // The elements whose kind is missing or unknown, then section 8: the caption.
    let endY = ry;
    if (others.length) {
        text('Kind missing or unknown', left, endY + 16 + 11, 11); endY += 16 + 14 + 4;
        for (const o of others) { const lines = wrap(o.title + (o.kind ? ` (kind written: ${o.kind})` : ' (no kind written)'), Math.max(tableW, bandW) - 24, 12); lines.forEach((l, j) => text(l, left + 12, endY + 2 + 12 + 15 * j, 12)); endY += 4 + 15 * lines.length; }
    }
    const strip = {x: left, y: endY + 24, width: estimate(caption, 13) + 16, height: 28}; text(caption, strip.x + 8, strip.y + 19, 13);
    return {rows, stakes, colW, tableW, band, rects, texts, paths, strip, caption, heights, headH, bandW, chips};
}
function flat(slug) {
    const scene = load(slug), rects = [], texts = [], paths = [];
    for (const it of scene.items) for (const p of it.primitives ?? []) {
        if (p.kind === 'rect') rects.push(p.bounds); else if (p.kind === 'ellipse') rects.push(p.bounds); else if (p.kind === 'path') { const q = [...p.d.matchAll(/Q(-?[\d.]+),(-?[\d.]+)/g)].map(m => [Number(m[1]), Number(m[2])]); if (q.length === 4) { const xs = q.map(a => a[0]), ys = q.map(a => a[1]); rects.push({x: Math.min(...xs), y: Math.min(...ys), width: Math.max(...xs) - Math.min(...xs), height: Math.max(...ys) - Math.min(...ys), fill: p.paint?.fill}); } else paths.push(p.d); }
        else if (p.kind === 'text') for (const r of p.runs) texts.push({t: r.text, x: r.x, y: r.y, size: r.style?.['font-size']});
    }
    return {rects, texts, paths};
}
const near = (a, b) => Math.abs(a - b) < 0.011;
function check(slug) {
    const m = model(slug), s = flat(slug), all = [...m.rects, m.strip, ...(m.band ? [m.band] : [])];
    for (const r of all) assert.ok(s.rects.some(q => near(q.x, r.x) && near(q.y, r.y) && near(q.width, r.width) && near(q.height, r.height) && (r.filled === undefined || (q.fill !== 'none') === r.filled)), `${slug}: rectangle ${JSON.stringify(r)}`);
    for (const t of m.texts) assert.ok(s.texts.some(q => q.t === t.t && near(q.x, t.x) && near(q.y, t.y)), `${slug}: text ${JSON.stringify(t)}`);
    for (const d of m.paths) assert.ok(s.paths.includes(d), `${slug}: path ${d}`);
    return m;
}
const slugs = cases.filter(c => c.profile === 'val.plan@1').map(c => c.slug);

test('the worked example (val-worked): columns, band, chips, head, rows, boxes, ticks, result chips and caption follow the chapter', () => {
    const m = check('val-worked');
    assert.equal(m.caption, '2 scenarios: passed 1, failed 1; 2 stakeholders');
    assert.deepEqual(m.rows.map(r => `${r.p} of ${r.criteria.length}`), ['2 of 2', '1 of 2']);
    assert.deepEqual(m.colW, [44, 220, 150, 240, 200, 120]);
    assert.equal(m.tableW, 974);
    assert.deepEqual(m.band, {x: 32, y: 64, width: 974, height: 71});
    assert.deepEqual(m.chips.map(c => [c.width, c.height]), [[63, 47], [95, 31]]);
    assert.equal(m.headH, 28);
    assert.deepEqual(m.heights, [60, 60]);
    assert.deepEqual({...m.strip, width: Math.round(m.strip.width * 100) / 100}, {x: 32, y: 404, width: 375.65, height: 28});
    const s = flat('val-worked');
    assert.ok(s.paths.includes('M453.2,274.2L454.4,273L456.2,274.8L459.6,270.8L460.8,272L456.2,277.2Z'));
    for (const r of [{x: 32, y: 169, width: 63, height: 47}, {x: 103, y: 169, width: 95, height: 31}, {x: 892, y: 266, width: 77, height: 20}, {x: 898, y: 272, width: 8, height: 8}, {x: 892, y: 326, width: 72, height: 20}])
        assert.ok(s.rects.some(q => near(q.x, r.x) && near(q.y, r.y) && near(q.width, r.width) && near(q.height, r.height)), JSON.stringify(r));
    for (const [t, x, y] of [['Intended use', 44, 107], ['Stakeholders', 32, 162], ['2 of 2', 452, 311], ['1 of 2', 452, 371], ['passed', 910, 280]])
        assert.ok(s.texts.some(q => q.t === t && near(q.x, x) && near(q.y, y)), t);
});
test('the criteria boxes are filled with a tick when a met item matches and empty otherwise', () => {
    const s = flat('val-worked'), boxes = s.rects.filter(r => near(r.width, 10) && near(r.height, 10));
    assert.equal(boxes.length, 4);
    assert.deepEqual(boxes.map(b => b.fill !== 'none'), [true, true, true, false]);
    assert.equal(s.paths.filter(d => /^M[\d.]+,[\d.]+(L[\d.]+,[\d.]+){5}Z$/.test(d)).length, 3);
});
test('under the night theme the filled boxes keep a fill that the dark-surface mapping leaves alone and the tick is a filled shape with no outline in the surface colour', () => {
    const lightness = hex => { const c = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255).map(v => v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * c[0] + .7152 * c[1] + .0722 * c[2]; };
    const prims = load('val-dark').items.flatMap(it => it.primitives ?? []);
    const boxes = prims.filter(p => p.kind === 'path' && p.paint && (p.d.match(/Q/g) || []).length === 4 && (() => { const n = [...p.d.matchAll(/Q(-?[\d.]+),(-?[\d.]+)/g)].map(m => Number(m[1])); return Math.max(...n) - Math.min(...n) === 10; })());
    const filled = boxes.filter(p => p.paint.fill !== 'none');
    assert.ok(filled.length >= 8 && boxes.length > filled.length);
    for (const p of filled) assert.ok(lightness(p.paint.fill) <= .85, p.paint.fill);
    const ticks = prims.filter(p => p.kind === 'path' && /^M[\d.]+,[\d.]+(L[\d.]+,[\d.]+){5}Z$/.test(p.d));
    assert.ok(ticks.length >= 8);
    for (const t of ticks) { assert.equal(t.paint.stroke, 'none'); assert.ok(lightness(t.paint.fill) < .6, t.paint.fill); }
});
test('every conformance case of the profile is recomputed from the chapter and found in its scene', () => {
    assert.equal(slugs.length, 24);
    for (const slug of slugs) check(slug);
});
