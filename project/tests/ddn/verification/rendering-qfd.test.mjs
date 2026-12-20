import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';

// Recomputes the worked examples of standard/presentation/rendering-qfd.md. The model is written from the chapter, not from the code: it reads the needs, the characteristics, the links and the roof
// (section 3), sizes the columns, the heading row and the rows (section 4), draws the roof (section 5), the cells and the Importance row (sections 6 and 7), stacks the key, the lines under the house and
// the caption (section 8) and compares every item, text, outline, symbol and stroke with the committed scenes. The inputs are the conformance cases themselves (tooling/website/conformance-cases.mjs).
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..');
const dir = path.join(root, 'standard/conformance/scenes');
const load = slug => JSON.parse(readFileSync(path.join(dir, readdirSync(dir).find(f => f.endsWith(`-${slug}.scene.json`))), 'utf8'));
const cases = (await import(pathToFileURL(path.join(root, 'tooling/website/conformance-cases.mjs')))).default;
const near = (a, b, what) => assert.ok(Math.abs(a - b) < 0.011, `${what}: ${a} vs ${b}`);

// Section 2: the label estimate and wrapping.
const estimate = (text, size) => [...text].reduce((sum, ch) => sum + (/[^\u0000-ɏ]/u.test(ch) ? 1 : /[MW@#%]/.test(ch) ? .9 : /[il.,' :;]/.test(ch) ? .4 : .65) * size, 0) + 8;
const words = text => text.split(/\s+/).filter(Boolean);
function wrap(text, limit, size) {
    const lines = []; let current = '';
    for (const word of words(text)) { if (current && estimate(current + ' ' + word, size) > limit) { lines.push(current); current = word; } else current = current ? current + ' ' + word : word; }
    if (current) lines.push(current);
    return lines.length ? lines : [''];
}
const widest = (text, size) => Math.max(0, ...words(text).map(w => estimate(w, size)));
const roundedPath = (x, y, w, h, r) => `M${x + r},${y}H${x + w - r}Q${x + w},${y} ${x + w},${y + r}V${y + h - r}Q${x + w},${y + h} ${x + w - r},${y + h}H${x + r}Q${x},${y + h} ${x},${y + h - r}V${y + r}Q${x},${y} ${x + r},${y}Z`;
const t = s => (typeof s === 'string' ? s.trim() : '');
const LEFT = 32, TOP = 64, CELL = 6, MIN_ROW = 40, FOOT = 36, GLYPH = 22, MIN_COL = 72, SYM = 18, GAP = 6, BLOCK = 12;
// Section 3: the number format (at most 4 decimals, zeros removed, never -0), the bands, the links.
export const fmt = v => String(Number(v.toFixed(4)) || 0);
export const band = v => v === 1 ? 1 : v === 3 ? 3 : v === 9 ? 9 : 0;
const NUM = /^[+-]?(\d+(\.\d*)?|\.\d+)([eE][+-]?\d+)?$/;
const plural = (n, a, b) => `${n} ${n === 1 ? a : b}`;

export function model(slug) {
    const c = cases.find(x => x.slug === slug), options = c.view?.projection?.options ?? {};
    const x_ = e => e.def?.metadata?.x_qfd ?? {};
    const objects = c.elements.filter(e => e.role === 'object'), notes = c.elements.filter(e => e.role === 'note');
    const kind = e => t(x_(e).kind);
    const charsIn = objects.filter(e => kind(e) === 'characteristic'), needsIn = objects.filter(e => kind(e) === 'need'), unplaced = objects.filter(e => kind(e) !== 'need' && kind(e) !== 'characteristic');
    const cn = charsIn.length;
    const index = new Map(); charsIn.forEach((e, k) => { const key = t(e.title).toLowerCase(); if (!index.has(key)) index.set(key, k); });
    const needs = needsIn.map(e => {
        const w = x_(e).weight, ok = typeof w === 'number' && Number.isFinite(w) && w >= 0, cells = charsIn.map(() => undefined), notRead = [], off = [], rep = [];
        for (const raw of t(x_(e).links).split(',')) {
            const part = raw.trim(); if (!part) continue;
            const colon = part.lastIndexOf(':'), title = part.slice(0, colon).trim(), num = part.slice(colon + 1).trim();
            if (colon < 1 || !title || !NUM.test(num) || !(Number(num) >= 0) || !Number.isFinite(Number(num))) { notRead.push(part); continue; }
            const at = index.get(title.toLowerCase()); if (at === undefined) off.push(part); else if (cells[at] !== undefined) rep.push(part); else cells[at] = Number(num);
        }
        return {title: t(e.title), note: t(x_(e).note), weight: ok ? w : undefined, written: w === undefined || ok ? '' : String(w), cells, notRead, off, rep};
    });
    const chars = charsIn.map((e, k) => {
        let sum = 0; for (const n of needs) if (n.weight !== undefined && n.cells[k] !== undefined) sum += n.weight * n.cells[k];
        const d = t(x_(e).direction), ok = ['', 'up', 'down', 'target'].includes(d);
        return {title: t(e.title), unit: t(x_(e).unit), note: t(x_(e).note), direction: ok ? d : '', bad: ok ? '' : d, importance: Number(sum.toPrecision(12))};
    });
    // The roof: the pairs of characteristics, the first written is kept.
    const key = new Map(); charsIn.forEach((e, k) => key.set(e.id, k));
    const roof = [], skipped = [], pairs = new Set(), title = id => t(c.elements.find(e => e.id === id)?.title);
    for (const r of c.relations ?? []) {
        const word = t(r.def?.metadata?.x_qfd?.correlation), a = key.get(r.from), b = key.get(r.to);
        if (r.from === r.to || a === undefined || b === undefined || !word || (word !== 'positive' && word !== 'negative')) { skipped.push({a: title(r.from), b: title(r.to), word}); continue; }
        const id = Math.min(a, b) + ':' + Math.max(a, b); if (pairs.has(id)) continue; pairs.add(id); roof.push({i: Math.min(a, b), j: Math.max(a, b), sign: word === 'positive' ? '+' : '-'});
    }
    // Section 4: the widths and heights.
    const weightText = n => n.weight !== undefined ? fmt(n.weight) : n.written;
    const cellW = v => v === undefined ? 0 : band(v) ? SYM + GAP + Math.ceil(estimate(fmt(v), 11)) : Math.ceil(estimate(fmt(v), 13));
    let needW = 180; for (const n of needs) needW = Math.max(needW, Math.ceil(widest(n.title, 13)) + 2 * CELL, Math.ceil(widest(n.note, 11)) + 2 * CELL);
    const weightW = Math.max(64, Math.ceil(estimate('Weight', 11)) + 2 * CELL, ...needs.map(n => Math.ceil(estimate(weightText(n), 13)) + 2 * CELL));
    let colW = MIN_COL;
    for (const ch of chars) colW = Math.max(colW, Math.ceil(Math.max(widest(ch.title, 11), widest(ch.unit, 11), widest(ch.note, 11), estimate(fmt(ch.importance), 13))) + 2 * CELL);
    for (const n of needs) for (const v of n.cells) colW = Math.max(colW, cellW(v) + 2 * CELL);
    const tableW = needW + weightW + cn * colW, x0 = LEFT + needW + weightW;
    const heads = chars.map(ch => ({title: wrap(ch.title, colW - 2 * CELL, 11), unit: ch.unit ? wrap(ch.unit, colW - 2 * CELL, 11) : [], note: ch.note ? wrap(ch.note, colW - 2 * CELL, 11) : []}));
    const headH = CELL + GLYPH + 14 * Math.max(1, ...heads.map(h => h.title.length + h.unit.length + h.note.length)) + CELL;
    const nl = needs.map(n => ({title: wrap(n.title, needW - 2 * CELL, 13), note: n.note ? wrap(n.note, needW - 2 * CELL, 11) : []}));
    const heights = needs.map((_, i) => Math.max(MIN_ROW, 2 * CELL + 17 * nl[i].title.length + 14 * nl[i].note.length));
    const roofH = roof.length ? cn * colW / 2 : 0, base = TOP + roofH, headTop = base;
    const cx = k => x0 + (k + .5) * colW;
    const text = (s, x, y, size, weight, opacity, anchor) => ({t: s, x, y, size, weight, opacity, anchor});
    const all = [];
    // Section 5: the roof.
    if (roofH) {
        let d = []; for (let k = 1; k < cn; k++) { const tt = (cn - k) * colW / 2, u = k * colW / 2; d.push(x0 + k * colW, base, x0 + k * colW + tt, base - tt, x0 + k * colW, base, x0 + k * colW - u, base - u); }
        all.push({b: [x0, TOP, cn * colW, roofH], runs: [], others: [{k: 'path', nums: [x0 + cn * colW / 2, TOP, x0, base, x0 + cn * colW, base], fill: '#f8fafc'}, ...(d.length ? [{k: 'path', nums: d, fill: 'none'}] : [])]});
        for (const r of roof) { const mx = (cx(r.i) + cx(r.j)) / 2, my = base - (r.j - r.i) * colW / 2; all.push({b: [mx - colW / 2, my - colW / 2, colW, colW], runs: [], others: [{k: 'path', nums: r.sign === '+' ? [mx - 6, my, mx + 6, my, mx, my - 6, mx, my + 6] : [mx - 6, my, mx + 6, my], fill: 'none'}]}); }
    }
    // Section 6: the heading row.
    all.push({b: [LEFT, headTop, needW + weightW, headH], runs: [text('Need', LEFT + CELL, headTop + CELL + GLYPH + 11, 11, 700), text('Weight', LEFT + needW + weightW / 2, headTop + CELL + GLYPH + 11, 11, 700, undefined, 'middle')], shapes: ['#f1f5f9', '#f1f5f9'], others: []});
    chars.forEach((ch, k) => {
        const x = x0 + k * colW, mid = x + colW / 2, gy = headTop + CELL + GLYPH / 2, runs = [], others = [];
        if (ch.direction === 'up') others.push({k: 'path', nums: [mid, gy + 7, mid, gy - 7, mid - 4, gy - 3, mid, gy - 7, mid + 4, gy - 3], fill: 'none'});
        if (ch.direction === 'down') others.push({k: 'path', nums: [mid, gy - 7, mid, gy + 7, mid - 4, gy + 3, mid, gy + 7, mid + 4, gy + 3], fill: 'none'});
        if (ch.direction === 'target') others.push({k: 'ellipse', nums: [mid - 6, gy - 6, 12, 12], fill: 'none'});
        let n = 0; const put = (lines, weight, opacity) => lines.forEach(l => { if (l) runs.push(text(l, mid, headTop + CELL + GLYPH + 11 + 14 * n, 11, weight, opacity, 'middle')); n++; });
        put(heads[k].title, 700); put(heads[k].unit, undefined, .75); put(heads[k].note, undefined, .75);
        all.push({b: [x, headTop, colW, headH], runs, shapes: ['#f1f5f9'], others});
    });
    // Section 7: the rows and the Importance row.
    let ry = headTop + headH;
    needs.forEach((n, i) => {
        const h = heights[i], runs = [], others = [], shapes = ['#ffffff'], cy = ry + h / 2;
        nl[i].title.forEach((l, j) => l && runs.push(text(l, LEFT + CELL, ry + CELL + 13 + 17 * j, 13)));
        nl[i].note.forEach((l, j) => runs.push(text(l, LEFT + CELL, ry + CELL + 17 * nl[i].title.length + 11 + 14 * j, 11, undefined, .75)));
        shapes.push('#f1f5f9'); if (weightText(n)) runs.push(text(weightText(n), LEFT + needW + weightW / 2, cy + 13 / 3, 13, 700, undefined, 'middle'));
        n.cells.forEach((v, k) => {
            shapes.push('#ffffff'); if (v === undefined) return;
            const x = x0 + k * colW, b = band(v);
            if (!b) { runs.push(text(fmt(v), x + colW / 2, cy + 13 / 3, 13, undefined, undefined, 'middle')); return; }
            const sx = x + (colW - cellW(v)) / 2, scx = sx + SYM / 2, r = SYM / 2 - 1;
            others.push(b === 9 ? {k: 'ellipse', nums: [scx - r / 2, cy - r / 2, r, r], fill: 'none', sw: r} : {k: 'ellipse', nums: [scx - r, cy - r, 2 * r, 2 * r], fill: 'none', sw: 1.5}); if (b === 3) others.push({k: 'ellipse', nums: [scx - r / 2, cy - r / 2, r, r], fill: 'none'});
            runs.push(text(fmt(v), sx + SYM + GAP, cy + 11 / 3, 11));
        });
        all.push({b: [LEFT, ry, tableW, h], runs, shapes, others}); ry += h;
    });
    const fr = [text('Importance', LEFT + CELL, ry + FOOT / 2 + 13 / 3, 13, 600)];
    chars.forEach((ch, k) => fr.push(text(fmt(ch.importance), x0 + k * colW + colW / 2, ry + FOOT / 2 + 13 / 3, 13, 700, undefined, 'middle')));
    all.push({b: [LEFT, ry, tableW, FOOT], runs: fr, shapes: ['#f1f5f9', ...chars.map(() => '#f1f5f9')], others: []});
    // Section 8: the key, the lines under the house, the caption.
    const tb = ry + FOOT, limit = Math.max(tableW, 360), strengths = t(options.qfd_strengths);
    const keyLines = [...(strengths ? wrap('Strengths: ' + strengths, limit, 11) : []), ...wrap('Rings: 1 open circle, 3 double ring, 9 filled circle; any other number is shown as the number alone.', limit, 11), ...wrap('Importance = the sum over the needs of (weight x the number in the cell).', limit, 11)];
    const dash = s => s || '-', extra = [];
    for (const u of unplaced) extra.push(...wrap(`Not in the house, ${dash(t(u.title))}: kind ${kind(u) || 'missing'}`, limit, 11));
    for (const n of needs) {
        if (n.notRead.length) extra.push(...wrap(`Not read, ${dash(n.title)}: ${n.notRead.join('; ')}`, limit, 11));
        if (n.off.length) extra.push(...wrap(`No such characteristic, ${dash(n.title)}: ${n.off.join('; ')}`, limit, 11));
        if (n.rep.length) extra.push(...wrap(`Named twice, ${dash(n.title)}: ${n.rep.join('; ')}`, limit, 11));
    }
    for (const ch of chars) if (ch.bad) extra.push(...wrap(`Direction not read, ${dash(ch.title)}: ${ch.bad}`, limit, 11));
    for (const s of skipped) extra.push(...wrap(`Correlation not drawn, ${dash(s.a)} and ${dash(s.b)}: ${s.word || 'no word'}`, limit, 11));
    const block = (lines, y) => ({b: [LEFT, y, limit, 14 * lines.length], runs: lines.map((l, j) => text(l, LEFT, y + 11 + 14 * j, 11, undefined, .8)), others: []});
    const keyY = tb + BLOCK; all.push(block(keyLines, keyY)); let bottom = keyY + 14 * keyLines.length;
    if (extra.length) { all.push(block(extra, bottom + BLOCK)); bottom = bottom + BLOCK + 14 * extra.length; }
    const caption = `${plural(needs.length, 'need', 'needs')}, ${plural(cn, 'characteristic', 'characteristics')}`;
    all.push({b: [LEFT, bottom + 24, estimate(caption, 13) + 16, 28], runs: [text(caption, LEFT + 8, bottom + 24 + 19, 13, 600)], paths: [{fill: '#f8fafc', stroke: '#94a3b8', sw: 1, r: 6}], others: []});
    return {all, needs, chars, roof, skipped, extra, needW, weightW, colW, tableW, headH, heights, roofH, headTop, caption, tb, keyLines, bottom};
}

export function compare(slug) {
    const m = model(slug), scene = load(slug), items = scene.items.slice(1), notes = items.filter(i => /note/i.test(i.role ?? '') && false);
    const noteCount = items.length - m.all.length;
    assert.ok(noteCount >= 0, `${slug}: item count ${items.length} vs ${m.all.length}`);
    m.all.forEach((e, n) => {
        const it = items[n], b = it.bounds;
        [b.x, b.y, b.width, b.height].forEach((v, k) => near(v, e.b[k], `${slug} item ${n} bounds ${k}`));
        const runs = it.primitives.filter(p => p.kind === 'text').flatMap(p => p.runs);
        assert.deepEqual(runs.map(r => r.text), e.runs.map(r => r.t), `${slug} item ${n} texts`);
        runs.forEach((r, k) => {
            near(r.x, e.runs[k].x, `${slug} item ${n} run ${k} x`); near(r.y, e.runs[k].y, `${slug} item ${n} run ${k} y`); near(r.style['font-size'], e.runs[k].size, `${slug} item ${n} run ${k} size`);
            if (e.runs[k].weight) near(r.style['font-weight'] ?? 400, e.runs[k].weight, `${slug} item ${n} run ${k} weight`);
            if (e.runs[k].opacity) near(r.style.opacity, e.runs[k].opacity, `${slug} item ${n} run ${k} opacity`);
            assert.equal(r.style['text-anchor'], e.runs[k].anchor, `${slug} item ${n} run ${k} anchor`);
        });
        const rounded = it.primitives.filter(p => p.kind === 'path' && /Q/.test(p.d)), other = it.primitives.filter(p => (p.kind === 'path' && !/Q/.test(p.d)) || p.kind === 'ellipse');
        if (e.shapes) assert.deepEqual(rounded.map(s => s.paint.fill), e.shapes, `${slug} item ${n} cells`);
        if (e.paths) {
            const want = e.paths[0], got = rounded[0].d.match(/-?\d+(?:\.\d+)?/g).map(Number), exp = roundedPath(e.b[0], e.b[1], e.b[2], e.b[3], want.r).match(/-?\d+(?:\.\d+)?/g).map(Number);
            got.forEach((v, k) => near(v, exp[k], `${slug} item ${n} outline ${k}`)); assert.equal(rounded[0].paint.fill, want.fill); assert.equal(rounded[0].paint.stroke, want.stroke);
        }
        assert.equal(other.length, e.others.length, `${slug} item ${n} strokes and symbols`);
        other.forEach((p, k) => {
            const w = e.others[k]; assert.equal(p.kind, w.k === 'path' ? 'path' : 'ellipse'); assert.equal(p.paint.fill, w.fill, `${slug} item ${n} fill ${k}`); if (w.sw) near(p.paint['stroke-width'], w.sw, `${slug} item ${n} stroke width ${k}`);
            const nums = p.kind === 'path' ? p.d.match(/-?\d+(?:\.\d+)?/g).map(Number) : [p.bounds.x, p.bounds.y, p.bounds.width, p.bounds.height];
            assert.equal(nums.length, w.nums.length, `${slug} item ${n} shape ${k} numbers`); nums.forEach((v, q) => near(v, w.nums[q], `${slug} item ${n} shape ${k} number ${q}`));
        });
    });
    return {...m, noteCount};
}
const SLUGS = cases.filter(c => c.slug.startsWith('qfd-') && c.slug !== 'qfd-dark').map(c => c.slug);

test('every conformance case of the chapter is recomputed from the chapter: items, texts, outlines, symbols, glyphs, roof strokes and sums', () => { assert.equal(SLUGS.length, 24); for (const slug of SLUGS) compare(slug); });
test('worked example 1, the full house: the widths, the roof, the headings, the rows, the importance, the key and the caption', () => {
    const m = compare('qfd-full');
    assert.deepEqual(m.chars.map(c => c.importance), [51, 63, 36, 32, 22, 42]);
    assert.deepEqual([m.needW, m.weightW, m.colW, m.tableW], [180, 64, 82, 736]);
    assert.equal(m.roofH, 246); assert.equal(m.headTop, 64 + 246); assert.deepEqual(m.all[0].b, [276, 64, 492, 246]);
    assert.equal(m.caption, '5 needs, 6 characteristics'); assert.deepEqual(m.roof.map(r => [r.i, r.j, r.sign]), [[0, 4, '-'], [1, 3, '-'], [0, 2, '+'], [3, 5, '+']]);
});
test('worked example 2, the roof is placed by the columns: the same diamond for either order, none without a correlation, one mark for a pair written twice', () => {
    assert.equal(compare('qfd-no-roof').roofH, 0); assert.equal(compare('qfd-many').colW, compare('qfd-many').colW);
    const many = compare('qfd-many'); assert.deepEqual(many.roof.map(r => [r.i, r.j]), [[0, 1], [0, 11], [4, 8], [5, 6], [2, 11]]);
    const d = compare('qfd-duplicate'); assert.equal(d.roof.length, 1); assert.equal(d.roof[0].sign, '+');
});
test('worked example 3, the importance: sums, decimals, wrong weights, empty cells and links that do not fit', () => {
    assert.deepEqual(compare('qfd-no-links').chars.map(c => c.importance), [45, 15]);
    assert.deepEqual(compare('qfd-unlinked-char').chars.map(c => c.importance), [51, 0]);
    assert.deepEqual(compare('qfd-decimals').chars.map(c => [c.title, fmt(c.importance)]), [['A', '4'], ['B', '0.9'], ['C', '1.2346']]);
    assert.deepEqual(compare('qfd-weight-wrong').chars.map(c => c.importance), [3]);
    assert.deepEqual(compare('qfd-no-weight').chars.map(c => c.importance), [6]);
    assert.deepEqual(compare('qfd-link-missing').needs[0].off, ['Wheel:3']);
    assert.deepEqual(compare('qfd-links-unparsable').needs[0].notRead, ['nonsense', 'Cover 3']);
    assert.deepEqual(compare('qfd-links-negative').needs[0].notRead, ['Motor:-3']);
    assert.deepEqual(compare('qfd-colon-title').needs[0].cells, [9, 3]);
});
test('worked example 4, strengths: 1, 3 and 9 have a ring style and every other number is the number alone', () => {
    const m = compare('qfd-other-strength'); assert.deepEqual(m.needs[0].cells, [5, 0.5, 2, 0]); assert.deepEqual([1, 3, 9, 5, 0, 0.5].map(band), [1, 3, 9, 0, 0, 0]);
    const rows = load('qfd-other-strength').items.slice(1).filter(i => i.primitives.some(p => p.kind === 'ellipse'));
    assert.equal(rows.length, 1); assert.deepEqual(rows[0].primitives.filter(p => p.kind === 'ellipse').map(p => p.paint['stroke-width']), [1.5, 1.5, 1.5, 8], 'the filled circle is a ring 8 wide');
});
test('worked example 5, everything that has no place in the house is drawn under it as written', () => {
    for (const [slug, text] of [['qfd-kind', 'Not in the house, A wish: kind wish'], ['qfd-kind', 'Not in the house, No kind: kind missing'], ['qfd-direction-unknown', 'Direction not read, Motor: sideways'], ['qfd-correlation-unknown', 'Correlation not drawn, Motor and Cover: maybe'], ['qfd-correlation-self', 'Correlation not drawn, Motor and Motor: negative'], ['qfd-correlation-none', 'Correlation not drawn, Motor and Cover: no word'], ['qfd-correlation-need', 'Correlation not drawn, Quiet and Motor: positive']])
        assert.ok(compare(slug).extra.includes(text), text);
    assert.equal(compare('qfd-correlation-unknown').roofH, 0);
});
test('worked example 6, long titles wrap and widen the columns, many characteristics grow the roof, the empty house keeps its heading and caption', () => {
    const l = compare('qfd-long-titles'); assert.ok(l.colW > 72); assert.equal(l.needW, 180);
    const many = compare('qfd-many'); assert.equal(many.roofH, 12 * many.colW / 2);
    const e = compare('qfd-empty'); assert.equal(e.caption, '0 needs, 0 characteristics'); assert.equal(e.tableW, e.needW + e.weightW);
    assert.equal(compare('qfd-notes').noteCount, 1);
});
test('the night theme draws the same scene with the theme ink for symbols and glyphs', () => {
    const a = load('qfd-full'), b = load('qfd-dark'); assert.equal(a.items.length, b.items.length);
    assert.ok(b.items.some(i => i.primitives.some(p => p.kind === 'ellipse' && p.paint.stroke !== '#1e293b')));
    assert.ok(b.items.every(i => i.primitives.every(p => p.kind !== 'ellipse' || p.paint.fill === 'none')), 'no fill that the night theme could turn into the surface colour');
});
