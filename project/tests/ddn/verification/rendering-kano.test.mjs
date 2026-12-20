import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';

// Recomputes the worked examples of standard/presentation/rendering-kano.md. The model is written from the chapter, not from the code: it reads the table, the features and the responses (section 3),
// sizes the table, the name column, the bar area and the info column (section 4), draws the heading, the grid and the key (section 5), the panels and the bars (sections 6 and 7), stacks the lines under
// the panels and the caption (section 8) and compares every item, text, outline and bar segment with the committed scenes. The inputs are the conformance cases themselves (tooling/website/conformance-cases.mjs).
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
const ANSWERS = ['like', 'expect', 'neutral', 'tolerate', 'dislike'], CATS = ['attractive', 'one-dimensional', 'must-be', 'indifferent', 'reverse', 'questionable'];
const TINT = ['#dcfce7', '#eff6ff', '#fef2f2', '#f1f5f9', '#fef3c7', '#f5f3ff'], STRONG = ['#15803d', '#1d4ed8', '#b91c1c', '#64748b', '#a16207', '#7e22ce'];
const LEFT = 32, TOP = 64, PAD = 8, CELL = 6, COL_GAP = 16, BLOCK = 16, NAME_MIN = 180, BAR_W = 360, BAR_H = 24, MIN_SEG = 24, HEAD_H = 40, ROW_H = 28, MIN_COL = 64, SWATCH = 12, INFO_MIN = 96;
const plural = (n, a, b) => `${n} ${n === 1 ? a : b}`;

export function model(slug) {
    const c = cases.find(x => x.slug === slug), options = c.view?.projection?.options ?? {};
    const x_ = e => e.def?.metadata?.x_kano ?? {};
    const objects = c.elements.filter(e => e.role === 'object'), containers = c.elements.filter(e => e.role === 'container');
    // Section 3: the table.
    const cells = new Map(), badParts = [], twice = [];
    for (const raw of t(options.kano_table).split(',')) {
        const part = raw.trim(); if (!part) continue;
        const eq = part.lastIndexOf('='), pair = part.slice(0, eq).split('/').map(w => w.trim()), cat = part.slice(eq + 1).trim();
        if (eq <= 0 || pair.length !== 2 || !ANSWERS.includes(pair[0]) || !ANSWERS.includes(pair[1]) || !CATS.includes(cat)) { badParts.push(part); continue; }
        const k = pair.join('/'); if (!cells.has(k)) cells.set(k, cat); else if (cells.get(k) !== cat) twice.push(part);
    }
    const written = t(options.kano_table) !== '';
    // The features and the responses.
    const isResponse = o => { const k = t(x_(o).kind); return k === '' || k === 'response'; };
    const other = objects.filter(o => !isResponse(o)), responseObjs = objects.filter(isResponse), byId = new Map(responseObjs.map(o => [o.id, o]));
    const held = new Set(), nested = new Set();
    for (const o of objects) for (const m of o.def?.members ?? []) nested.add(m.id.replace('conf::', ''));
    const features = containers.map(f => {
        const rs = (f.def?.members ?? []).map(m => m.id.replace('conf::', '')).filter(id => byId.has(id) && !held.has(id)); rs.forEach(id => held.add(id));
        const responses = rs.map(id => byId.get(id)).map(o => { const fn = t(x_(o).functional), d = t(x_(o).dysfunctional), ok = ANSWERS.includes(fn) && ANSWERS.includes(d); return {title: t(o.title), who: t(x_(o).who), note: t(x_(o).note), f: fn, d, cat: ok ? cells.get(fn + '/' + d) : undefined}; });
        const counts = CATS.map(k => responses.filter(r => r.cat === k).length), top = Math.max(...counts), win = counts.filter(n => n === top).length;
        const mode = !responses.length ? 'no responses' : top === 0 ? 'most common: none' : win === 1 ? 'most common: ' + CATS[counts.indexOf(top)] : 'most common: tie';
        const kind = t(x_(f).kind);
        return {title: t(f.title ?? f.id), note: t(x_(f).note), badKind: kind && kind !== 'feature' ? kind : '', responses, counts, mode, id: f.id};
    });
    const outside = responseObjs.filter(o => !held.has(o.id)).map(o => ({title: t(o.title), who: t(x_(o).who), note: t(x_(o).note), f: t(x_(o).functional), d: t(x_(o).dysfunctional)}));
    // Section 4: the sizes.
    const rowHeadW = Math.ceil(Math.max(estimate('Dysfunctional', 11), ...ANSWERS.map(a => estimate(a, 11)))) + 2 * CELL;
    const colW = Math.max(MIN_COL, Math.ceil(Math.max(...CATS.map(k => estimate(k, 11)), ...ANSWERS.map(a => estimate(a, 11)))) + 2 * CELL);
    const tableW = rowHeadW + 5 * colW, maxN = Math.max(0, ...features.map(f => f.responses.length)), unit = maxN ? BAR_W / maxN : 0;
    const segsOf = f => { let x = 0; return f.counts.flatMap((n, i) => { if (!n) return []; const w = Math.max(MIN_SEG, Math.ceil(estimate(String(n), 11)) + 8, n * unit), s = {i, n, x, w}; x += w; return [s]; }); };
    const segs = features.map(segsOf), barLen = segs.map(s => s.reduce((a, b) => a + b.w, 0)), barArea = Math.max(BAR_W, ...barLen);
    const nameW = Math.max(NAME_MIN, Math.ceil(Math.max(0, ...features.map(f => Math.max(widest(f.title, 13), widest(f.note, 11), widest(f.badKind ? 'Kind not read: ' + f.badKind : '', 11))))));
    const countText = n => plural(n, 'response', 'responses'), classified = f => f.counts.reduce((a, b) => a + b, 0);
    const info = f => [countText(f.responses.length), f.mode, ...(f.responses.length - classified(f) ? [`not classified: ${f.responses.length - classified(f)}`] : [])];
    const infoW = Math.max(INFO_MIN, Math.ceil(Math.max(0, ...features.flatMap(f => info(f).map((l, j) => estimate(l, j === 2 ? 11 : 13))))));
    const panelW = PAD + nameW + COL_GAP + barArea + COL_GAP + infoW + PAD, contentW = Math.max(tableW, panelW), limit = Math.max(contentW, 360);
    const text = (s, x, y, size, weight, opacity, anchor) => ({t: s, x, y, size, weight, opacity, anchor});
    const all = [], left = LEFT, top = TOP;
    if (!c.elements.length || !(objects.length || containers.length || c.elements.length)) return {all, features};
    // Section 5: the heading, the grid and the key.
    const titleLines = wrap('Classification table', limit, 13);
    const explain = wrap(written ? 'Rows: the functional answer (how it feels if the feature is present). Columns: the dysfunctional answer (how it feels if the feature is absent).' : 'No kano_table is written, so no cell is filled. Rows: the functional answer. Columns: the dysfunctional answer.', limit, 11);
    const headH = 17 * titleLines.length + 14 * explain.length;
    all.push({b: [left, top, limit, headH], runs: [...titleLines.map((l, j) => text(l, left, top + 13 + 17 * j, 13, 700)), ...explain.map((l, j) => text(l, left, top + 17 * titleLines.length + 11 + 14 * j, 11, undefined, .8))], shapes: [], rects: []});
    const gridTop = top + headH + 8, gruns = [text('Dysfunctional', left + rowHeadW - CELL, gridTop + CELL + 11, 11, 700, undefined, 'end'), text('Functional', left + CELL, gridTop + HEAD_H - CELL - 2, 11, 700)], gfill = ['#f1f5f9'], writtenCells = [];
    ANSWERS.forEach((a, k) => { gfill.push('#f1f5f9'); gruns.push(text(a, left + rowHeadW + k * colW + colW / 2, gridTop + HEAD_H / 2 + 11 / 3, 11, 700, undefined, 'middle')); });
    ANSWERS.forEach((f, r) => {
        const y = gridTop + HEAD_H + r * ROW_H; gfill.push('#f1f5f9'); gruns.push(text(f, left + CELL, y + ROW_H / 2 + 11 / 3, 11, 700));
        ANSWERS.forEach((d, k) => { const cat = cells.get(f + '/' + d); gfill.push(cat ? TINT[CATS.indexOf(cat)] : '#ffffff'); if (cat) { gruns.push(text(cat, left + rowHeadW + k * colW + colW / 2, y + ROW_H / 2 + 11 / 3, 11, undefined, undefined, 'middle')); writtenCells.push(`${f}/${d} ${cat}`); } });
    });
    all.push({b: [left, gridTop, tableW, HEAD_H + 5 * ROW_H], runs: gruns, shapes: gfill, rects: []});
    const keyTop = gridTop + HEAD_H + 5 * ROW_H + BLOCK, kruns = [], krects = [];
    let kx = left + estimate('Bar colours, in this order:', 11) + 8, ky = keyTop;
    kruns.push(text('Bar colours, in this order:', left, ky + 11, 11, undefined, .8));
    CATS.forEach((k, i) => { const w = SWATCH + 4 + estimate(k, 11); if (kx + w > left + limit && kx > left) { kx = left; ky += 14 + 4; } krects.push({b: [kx, ky + 11 - SWATCH + 2, SWATCH, SWATCH], fill: TINT[i], stroke: STRONG[i], sw: 2}); kruns.push(text(k, kx + SWATCH + 4, ky + 11, 11)); kx += w + 14; });
    const keyLines = wrap(`Each bar counts the responses of a feature in these categories, left to right; a category with no response is left out of the bar. A segment is at least ${MIN_SEG} wide. All bars use one scale: the feature with the most responses is ${BAR_W} wide.`, limit, 11), noteTop = ky + 14 + 6;
    keyLines.forEach((l, j) => kruns.push(text(l, left, noteTop + 11 + 14 * j, 11, undefined, .8)));
    const keyH = noteTop + 14 * keyLines.length - keyTop;
    all.push({b: [left, keyTop, limit, keyH], runs: kruns, shapes: [], rects: krects, lines: 0});
    // Sections 6 and 7: the panels, then the bars.
    let y = keyTop + keyH + BLOCK, bottom = y - BLOCK; const bars = [];
    features.forEach((f, k) => {
        const nameLines = f.title ? wrap(f.title, nameW, 13) : [], noteLines = f.note ? wrap(f.note, nameW, 11) : [], kindLines = f.badKind ? wrap('Kind not read: ' + f.badKind, nameW, 11) : [];
        const leftH = 17 * nameLines.length + (noteLines.length || kindLines.length ? 4 : 0) + 14 * (noteLines.length + kindLines.length);
        const countsText = f.counts.map((n, i) => `${CATS[i]} ${n}`).join(', '), countLines = wrap(countsText, barArea, 11), midH = BAR_H + 6 + 14 * countLines.length, inf = info(f), rightH = 17 * Math.min(2, inf.length) + (inf.length > 2 ? 14 : 0);
        const topH = Math.max(leftH, midH, rightH, BAR_H);
        const list = f.responses.flatMap(r => { const ls = []; if (r.cat === undefined) ls.push(...wrap(`Not classified, ${r.who || r.title || 'a response'}: ${r.f || '-'}/${r.d || '-'}`, panelW - 2 * PAD, 11)); const s = [r.title, [r.who, r.note].filter(Boolean).join(': ')].filter(Boolean).join(' - '); if (s) ls.push(...wrap(s, panelW - 2 * PAD, 11)); return ls; });
        const panelH = PAD + topH + (list.length ? 8 + 14 * list.length : 0) + PAD, barX = left + PAD + nameW + COL_GAP, infoX = barX + barArea + COL_GAP, ty = y + PAD, runs = [];
        nameLines.forEach((l, j) => l && runs.push(text(l, left + PAD, ty + 13 + 17 * j, 13, 700)));
        [...noteLines, ...kindLines].forEach((l, j) => l && runs.push(text(l, left + PAD, ty + 17 * nameLines.length + 4 + 11 + 14 * j, 11, undefined, .8)));
        countLines.forEach((l, j) => runs.push(text(l, barX, ty + BAR_H + 6 + 11 + 14 * j, 11)));
        inf.forEach((l, j) => runs.push(j < 2 ? text(l, infoX, ty + 13 + 17 * j, 13, j === 0 ? 700 : undefined) : text(l, infoX, ty + 34 + 11, 11, undefined, .8)));
        list.forEach((l, j) => runs.push(text(l, left + PAD, ty + topH + 8 + 11 + 14 * j, 11, undefined, .8)));
        all.push({b: [left, y, panelW, panelH], runs, shapes: ['#f8fafc'], rects: [], panel: true});
        bars.push({b: [barX, ty, Math.max(1, barLen[k]), BAR_H], runs: segs[k].map(s => text(String(s.n), barX + s.x + s.w / 2, ty + BAR_H / 2 + 11 / 3, 11, 700, undefined, 'middle')), shapes: [], rects: segs[k].map(s => ({b: [barX + s.x, ty, s.w, BAR_H], fill: TINT[s.i], stroke: STRONG[s.i], sw: 2})), lines: 1});
        y += panelH + BLOCK; bottom = y - BLOCK;
    });
    all.push(...bars);
    // Section 8: what has no place in the picture, and the caption.
    const dash = s => s || '-', extra = [];
    for (const p of badParts) extra.push(...wrap(`Table part not read: ${p}`, limit, 11));
    for (const p of twice) extra.push(...wrap(`Table cell written twice, not used: ${p}`, limit, 11));
    for (const r of outside) extra.push(...wrap(`Outside every feature, ${[r.title, [r.who, r.note].filter(Boolean).join(': ')].filter(Boolean).join(' - ') || '-'}: ${dash(r.f)}/${dash(r.d)}`, limit, 11));
    for (const o of other) extra.push(...wrap(`Not a response, ${dash(t(o.title))}: kind ${t(x_(o).kind)}`, limit, 11));
    if (extra.length) { const ey = bottom + BLOCK; all.push({b: [left, ey, limit, 14 * extra.length], runs: extra.map((l, j) => text(l, left, ey + 11 + 14 * j, 11, undefined, .8)), shapes: [], rects: []}); bottom = ey + 14 * extra.length; }
    const caption = `${plural(features.length, 'feature', 'features')}, ${plural(features.reduce((a, f) => a + f.responses.length, 0), 'response', 'responses')}`;
    all.push({b: [left, bottom + 24, estimate(caption, 13) + 16, 28], runs: [text(caption, left + 8, bottom + 24 + 19, 13, 600)], shapes: ['#f8fafc'], rects: [], caption: true});
    return {all, features, extra, caption, rowHeadW, colW, tableW, nameW, barArea, infoW, panelW, segs, barLen, unit, writtenCells, limit, outside, cells, badParts, twice, other};
}

export function compare(slug) {
    const m = model(slug), scene = load(slug), items = scene.items.slice(1);
    // Items from the elements of the view that are not drawn by the model (notes) come after the model's items.
    assert.ok(items.length >= m.all.length, `${slug}: item count ${items.length} vs ${m.all.length}`);
    const comparePanels = (list) => list;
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
        const rounded = it.primitives.filter(p => p.kind === 'path' && /Q/.test(p.d)), rects = it.primitives.filter(p => p.kind === 'rect');
        assert.deepEqual(rounded.map(s => s.paint.fill), e.shapes, `${slug} item ${n} outlines`);
        if (e.panel || e.caption) { const r = e.panel ? 8 : 6, exp = roundedPath(e.b[0], e.b[1], e.b[2], e.b[3], r).match(/-?\d+(?:\.\d+)?/g).map(Number); rounded[0].d.match(/-?\d+(?:\.\d+)?/g).map(Number).forEach((v, k) => near(v, exp[k], `${slug} item ${n} outline ${k}`)); }
        assert.equal(rects.length, e.rects.length, `${slug} item ${n} rectangles`);
        rects.forEach((p, k) => { const w = e.rects[k]; [p.bounds.x, p.bounds.y, p.bounds.width, p.bounds.height].forEach((v, q) => near(v, w.b[q], `${slug} item ${n} rect ${k} number ${q}`)); assert.equal(p.paint.fill, w.fill); assert.equal(p.paint.stroke, w.stroke); near(p.paint['stroke-width'], w.sw, `${slug} item ${n} rect ${k} width`); });
        if (e.lines !== undefined && e.lines === 1) assert.equal(it.primitives.filter(p => p.kind === 'path').length, 1, `${slug} item ${n} start rule`);
    });
    return {...m, noteCount: items.length - m.all.length};
}
const SLUGS = cases.filter(c => c.slug.startsWith('kano-') && c.slug !== 'kano-dark' && c.slug !== 'kano-no-features').map(c => c.slug);

test('every conformance case of the chapter is recomputed from the chapter: items, texts, outlines and bar segments', () => { assert.equal(SLUGS.length, 23); for (const slug of SLUGS) compare(slug); });
test('worked example 1, the full record: the table sizes, the lookups, the counts, the bar arithmetic and the caption', () => {
    const m = compare('kano-full');
    assert.deepEqual([m.rowHeadW, m.colW, m.tableW, m.nameW, m.barArea, m.infoW, m.panelW], [108, 120, 708, 180, 366, 195, 789]);
    assert.equal(m.unit, 18, 'the 20 responses of the largest feature are 360 wide, so 18 each');
    assert.deepEqual(m.features.map(f => f.counts), [[4, 3, 2, 1, 1, 1], [1, 2, 9, 2, 0, 1], [3, 1, 0, 11, 3, 2], [4, 2, 0, 1, 1, 0]]);
    assert.deepEqual(m.features.map(f => f.mode), ['most common: attractive', 'most common: must-be', 'most common: indifferent', 'most common: attractive']);
    assert.deepEqual(m.segs[0].map(s => [s.n, s.x, s.w]), [[4, 0, 72], [3, 72, 54], [2, 126, 36], [1, 162, 24], [1, 186, 24], [1, 210, 24]]);
    assert.deepEqual(m.segs[1].map(s => [s.n, s.x, s.w]), [[1, 0, 24], [2, 24, 36], [9, 60, 162], [2, 222, 36], [1, 258, 24]]);
    assert.deepEqual(m.barLen, [234, 282, 366, 156]);
    assert.equal(m.writtenCells.length, 25); assert.equal(m.caption, '4 features, 55 responses');
});
test('worked example 2, a tie, no responses, and nothing classified have their own words', () => {
    assert.deepEqual(compare('kano-tie').features.map(f => f.mode), ['most common: tie', 'most common: tie']);
    assert.deepEqual(compare('kano-no-responses').features.map(f => f.mode), ['most common: attractive', 'no responses']);
    assert.deepEqual(compare('kano-mode-none').features.map(f => f.mode), ['most common: none']);
    assert.equal(compare('kano-one').caption, '1 feature, 1 response');
});
test('worked example 3, the shared scale and the minimum segment: 120 responses are 360 wide, 3 each, so one response of a small feature is 24 wide, not 3', () => {
    const m = compare('kano-large-count');
    assert.equal(m.unit, 3); assert.deepEqual(m.segs[0].map(s => s.w), [180, 90, 60, 31]); assert.deepEqual(m.segs[1].map(s => s.w), [24, 24, 24]); assert.deepEqual(m.segs[2].map(s => s.w), [24]);
    assert.equal(m.barArea, 361);
});
test('worked example 4, a table cell, an answer and a table part that cannot be used are drawn as written', () => {
    assert.equal(compare('kano-cell-missing').writtenCells.length, 24);
    assert.deepEqual(compare('kano-table-unparsable').badParts, ['like dislike one-dimensional', 'like=attractive', 'like/neutral/expect=attractive']);
    assert.deepEqual(compare('kano-table-twice').twice, ['like/dislike=must-be']);
    assert.equal(compare('kano-table-unknown-answer').badParts.length, 2);
    assert.equal(compare('kano-outside').outside.length, 1);
    assert.equal(compare('kano-no-table').writtenCells.length, 0);
    assert.equal(compare('kano-notes').noteCount, 1);
});
test('the night theme draws the same scene: the outline colours stay and no fill is a strong colour', () => {
    const a = load('kano-full'), b = load('kano-dark'); assert.equal(a.items.length, b.items.length);
    for (const it of b.items.slice(1)) for (const p of it.primitives) if (p.kind === 'rect') assert.ok(!STRONG.includes(p.paint.fill), 'a pale fill, mapped by the theme');
});
