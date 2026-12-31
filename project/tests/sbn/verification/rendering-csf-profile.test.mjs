import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';

// Recomputes the worked example and the other cases of standard/presentation/rendering-csf-profile.md. The model is written from the chapter, not from the code: it reads the steps, the lists and the links
// (sections 1 and 3), sizes the columns (section 4), the band and the head (section 5), the blocks of rows (section 6), the links with their lanes and badges (section 7) and the caption and the list
// (section 8), then looks for every rectangle and every text of the model in the committed scene of the case. The inputs are the conformance cases themselves (tooling/website/conformance-cases.mjs).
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
const same = s => s.trim().toLowerCase().replace(/\s+/g, ' ');
const items = v => { const a = typeof v === 'string' ? v.split(';').map(s => s.trim()) : []; while (a.length && !a[a.length - 1]) a.pop(); return a; };
const HEADS = ['Outcome', 'Current', 'Target', 'Gap', 'Evidence', 'Action'], BASE = [220, 120, 120, 96, 160, 160];
const levelsOf = v => typeof v === 'string' ? v.split(';').map(s => s.trim()).filter(Boolean) : [];
const clean = v => typeof v === 'string' ? v.trim() : '';

export function model(slug) {
    const c = cases.find(x => x.slug === slug), options = c.view?.projection?.options ?? {};
    const levels = levelsOf(options.csf_levels), names = levels.map(same), n = levels.length;
    const level = t => (n && t ? names.indexOf(same(t)) : -1);
    let previous = '';
    const rows = c.elements.filter(e => e.role === 'object').map(e => {
        const x = e.def?.metadata?.x_csf ?? {}, fn = clean(x.function), f = same(fn), current = clean(x.current), target = clean(x.target), cl = level(current), tl = level(target);
        const heading = f ? (f !== previous ? fn : null) : previous ? 'No function written' : null; previous = f;
        const gap = cl < 0 || tl < 0 ? '' : cl < tl ? 'below target' : cl > tl ? 'above target' : 'at target';
        return {title: e.title ?? '', outcome: clean(x.outcome), heading, category: clean(x.category), note: clean(x.note), evidence: clean(x.evidence), action: clean(x.action), current: cl >= 0 ? levels[cl] : current, target: tl >= 0 ? levels[tl] : target, cl, tl, gap};
    });
    const count = k => rows.filter(r => r.gap === k).length, unset = rows.filter(r => !r.gap).length;
    const parts = [[count('below target'), 'below target'], [count('at target'), 'at target'], [count('above target'), 'above target']].filter(p => p[0]).map(p => `${p[0]} ${p[1]}`);
    const caption = `${rows.length} ${rows.length === 1 ? 'outcome' : 'outcomes'}${parts.length ? ': ' + parts.join(', ') : ''}${unset ? ` (${unset} unset)` : ''}`;
    const profile = clean(options.csf_profile), note = clean(options.csf_note), left = 32, top = 64;
    const rects = [], texts = [], paths = [], text = (t, x, y, size) => texts.push({t, x, y, size});
    // Section 4: the columns.
    const stripW = n ? n * 10 + (n - 1) * 2 : 0, need = w => w + 12;
    const wholeW = t => Math.ceil(estimate(t, 12));
    const outW = Math.max(BASE[0], need(widest('Outcome', 11)), ...rows.flatMap(r => [widest(r.outcome, 13), widest(r.title, 12), widest(r.category ? 'Category: ' + r.category : '', 11), widest(r.note, 11)].map(need)));
    const stateW = Math.max(BASE[1], need(stripW), need(widest('Current', 11)), ...rows.flatMap(r => [widest(r.current, 12), widest(r.target, 12)].map(need)));
    const gapW = Math.max(BASE[3], need(widest('Gap', 11)), need(Math.max(wholeW('below target'), wholeW('at target'), wholeW('above target'))) + 12);
    const evW = Math.max(BASE[4], need(widest('Evidence', 11)), ...rows.map(r => need(widest(r.evidence, 12)))), actW = Math.max(BASE[5], need(widest('Action', 11)), ...rows.map(r => need(widest(r.action, 12))));
    const headingNeed = Math.max(0, ...rows.map(r => need(widest(r.heading ?? '', 13))));
    let colW = [outW, stateW, stateW, gapW, evW, actW]; const total = () => colW.reduce((a, b) => a + b, 0);
    if (total() < headingNeed) colW = [outW + headingNeed - total(), stateW, stateW, gapW, evW, actW];
    const tableW = total(), colX = colW.map((_, k) => left + colW.slice(0, k).reduce((a, b) => a + b, 0));
    // Section 5: the band.
    const chips = levels.map(name => { const lines = wrap(name, 200 - 16, 12); return {lines, width: Math.max(...lines.map(l => Math.ceil(estimate(l, 12)))) + 16, height: Math.max(24, 10 + 15 * lines.length)}; });
    const bandW = Math.max(tableW, 360, widest(profile, 16) + 24, widest(note, 13) + 24, ...chips.map(ch => ch.width + 24)), inner = bandW - 24;
    const profileLines = profile ? wrap(profile, inner, 16) : [], noteLines = note ? wrap(note, inner, 13) : [];
    const places = []; let cx = 0, cy = 0, lineH = 0, ladderH = 0;
    chips.forEach((ch, i) => {
        if (i === 0) places.push({x: 0, y: 0, ch, arrow: false});
        else if (cx + 18 + ch.width > inner) { cy += lineH + 6; cx = 0; lineH = 0; places.push({x: 0, y: cy, ch, arrow: false}); }
        else { cx += 18; places.push({x: cx, y: cy, ch, arrow: true}); }
        cx += ch.width; lineH = Math.max(lineH, ch.height); ladderH = cy + lineH;
    });
    let y = top, band;
    const blocks = [20 * profileLines.length, ladderH, 17 * noteLines.length].filter(h => h > 0);
    if (blocks.length) {
        const h = 8 + blocks.reduce((a, b) => a + b, 0) + 4 * (blocks.length - 1) + 8; band = {x: left, y: top, width: bandW, height: h};
        let by = top + 8; profileLines.forEach((l, j) => text(l, left + 12, by + 16 + 20 * j, 16)); by += profileLines.length ? 20 * profileLines.length + 4 : 0;
        for (const p of places) {
            const bx = left + 12 + p.x; rects.push({x: bx, y: by + p.y, width: p.ch.width, height: p.ch.height});
            p.ch.lines.forEach((l, j) => text(l, bx + 8, by + p.y + 5 + 12 + 15 * j, 12));
            if (p.arrow) { const ay = by + p.y + p.ch.height / 2; paths.push(`M${bx - 18 + 3},${ay}H${bx - 3}`, `M${bx - 2},${ay}L${bx - 7},${ay - 3}L${bx - 7},${ay + 3}Z`); }
        }
        by += ladderH ? ladderH + 4 : 0; noteLines.forEach((l, j) => text(l, left + 12, by + 13 + 17 * j, 13));
        y = top + h + 16;
    }
    // Section 6: the head, the heading rows and the rows; section 7: the ladder boxes.
    const headLines = HEADS.map((h, k) => wrap(h, colW[k] - 12, 11)), headH = Math.max(28, 12 + 14 * Math.max(...headLines.map(l => l.length)));
    HEADS.forEach((_, k) => { rects.push({x: colX[k], y, width: colW[k], height: headH}); headLines[k].forEach((l, j) => text(l, colX[k] + 6, y + 6 + 11 + 14 * j, 11)); });
    let ry = y + headH; const heights = [];
    for (const r of rows) {
        if (r.heading !== null) {
            const lines = wrap(r.heading, tableW - 12, 13), h = Math.max(28, 12 + 17 * lines.length);
            rects.push({x: left, y: ry, width: tableW, height: h}); lines.forEach((l, j) => text(l, left + 6, ry + 6 + 13 + 17 * j, 13)); ry += h;
        }
        const idL = r.outcome ? wrap(r.outcome, colW[0] - 12, 13) : [], tiL = r.title ? wrap(r.title, colW[0] - 12, 12) : [], caL = r.category ? wrap('Category: ' + r.category, colW[0] - 12, 11) : [], noL = r.note ? wrap(r.note, colW[0] - 12, 11) : [];
        const cuL = wrap(r.current, stateW - 12, 12), taL = wrap(r.target, stateW - 12, 12), gaL = r.gap ? wrap(r.gap, gapW - 12, 12) : [], evL = wrap(r.evidence, evW - 12, 12), acL = wrap(r.action, actW - 12, 12);
        const stateH = l => n ? 12 + 15 * l.length + (l.length ? 4 : 0) + 10 : 12 + 15 * l.length;
        const h = Math.max(28, 12 + 17 * idL.length + 15 * tiL.length + 14 * (caL.length + noL.length), stateH(cuL), stateH(taL), 12 + 15 * gaL.length, 12 + 15 * evL.length, 12 + 15 * acL.length);
        HEADS.forEach((_, k) => rects.push({x: colX[k], y: ry, width: colW[k], height: h}));
        let ty = ry + 6; idL.forEach((l, j) => text(l, colX[0] + 6, ty + 13 + 17 * j, 13)); ty += 17 * idL.length;
        tiL.forEach((l, j) => text(l, colX[0] + 6, ty + 12 + 15 * j, 12)); ty += 15 * tiL.length;
        [...caL, ...noL].forEach((l, j) => text(l, colX[0] + 6, ty + 11 + 14 * j, 11));
        [[1, cuL, r.cl], [2, taL, r.tl]].forEach(([k, lines, lv]) => {
            lines.forEach((l, j) => text(l, colX[k] + 6, ry + 6 + 12 + 15 * j, 12));
            const sy = ry + 6 + 15 * lines.length + (lines.length ? 4 : 0);
            for (let b = 0; b < n; b++) rects.push({x: colX[k] + 6 + 12 * b, y: sy, width: 10, height: 10, filled: b <= lv});
        });
        gaL.forEach((l, j) => text(l, colX[3] + 6, ry + 6 + 12 + 15 * j, 12)); evL.forEach((l, j) => text(l, colX[4] + 6, ry + 6 + 12 + 15 * j, 12)); acL.forEach((l, j) => text(l, colX[5] + 6, ry + 6 + 12 + 15 * j, 12));
        heights.push(h); ry += h;
    }
    // Section 8: the caption.
    const strip = {x: left, y: ry + 24, width: estimate(caption, 13) + 16, height: 28}; text(caption, strip.x + 8, strip.y + 19, 13);
    return {rows, levels, colW, tableW, band, rects, texts, paths, strip, caption, heights, headH, bandW};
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
const slugs = cases.filter(c => c.profile === 'csf.profile@1').map(c => c.slug);

test('the worked example (csf-worked): columns, band, ladder names, head, heading rows, rows, ladder boxes and caption follow the chapter', () => {
    const m = check('csf-worked');
    assert.equal(m.caption, '3 outcomes: 1 below target, 1 at target, 1 above target');
    assert.deepEqual(m.colW, [220, 120, 120, 123, 160, 160]);
    assert.equal(m.tableW, 903);
    assert.deepEqual(m.band, {x: 32, y: 64, width: 903, height: 65});
    assert.equal(m.headH, 28);
    assert.deepEqual(m.heights, [44, 44, 44]);
    assert.deepEqual(m.rows.map(r => r.gap), ['below target', 'at target', 'above target']);
    assert.deepEqual(m.rows.map(r => r.heading), ['Govern', null, 'Protect']);
    assert.deepEqual({...m.strip, width: Math.round(m.strip.width * 100) / 100}, {x: 32, y: 387, width: 443.25, height: 28});
});
test('the ladder boxes are filled up to and including the state and empty after it', () => {
    const s = flat('csf-worked'), boxes = s.rects.filter(r => near(r.width, 10) && near(r.height, 10));
    assert.equal(boxes.length, 3 * 2 * 3);
    assert.deepEqual(boxes.slice(0, 6).map(b => b.fill !== 'none'), [true, true, false, true, true, true]);
});
test('under the night theme the filled boxes keep a fill that the dark-surface mapping leaves alone, so filled and empty boxes differ', () => {
    const lightness = hex => { const c = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255).map(v => v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * c[0] + .7152 * c[1] + .0722 * c[2]; };
    const boxes = load('csf-dark').items.flatMap(it => it.primitives ?? []).filter(p => p.kind === 'path' && p.paint && /^M\d+(\.\d+)?,\d+(\.\d+)?H/.test(p.d) && (p.d.match(/Q/g) || []).length === 4 && (() => { const n = [...p.d.matchAll(/Q(-?[\d.]+),(-?[\d.]+)/g)].map(m => Number(m[1])); return Math.max(...n) - Math.min(...n) === 10; })());
    const filled = boxes.filter(p => p.paint.fill !== 'none');
    assert.ok(filled.length > 20 && boxes.length > filled.length);
    for (const p of filled) assert.ok(lightness(p.paint.fill) <= .85, p.paint.fill);
});
test('every conformance case of the profile is recomputed from the chapter and found in its scene', () => {
    assert.equal(slugs.length, 27);
    for (const slug of slugs) check(slug);
});
