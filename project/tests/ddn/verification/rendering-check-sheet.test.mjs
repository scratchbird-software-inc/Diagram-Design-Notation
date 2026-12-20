import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';

// Recomputes the worked examples of standard/presentation/rendering-check-sheet.md. The model is written from the chapter, not from the code: it reads the columns and the counts (section 3),
// sizes the columns, the rows and the band (sections 4 to 6), places the tally marks (section 7), stacks the picture and the caption (section 8) and compares every item, text, outline and
// stroke with the committed scenes. The inputs are the conformance cases themselves (tooling/website/conformance-cases.mjs).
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
const same = s => t(s).toLowerCase().replace(/\s+/g, ' ');
const plural = (n, a, b) => `${n} ${n === 1 ? a : b}`;
const LEFT = 32, TOP = 64, PAD = 12, CP = 8, GAP = 16, CELL = 6, FOOT = 32;
// Section 7: the tally of n (1 to 20) from its left end x0 and top y0.
export function tally(n, x0, y0) {
    const s = [], g = Math.floor(n / 5), r = n % 5;
    for (let i = 0; i < g; i++) { const o = x0 + 30 * i; for (let j = 0; j < 4; j++) s.push([o + 6 * j, y0, o + 6 * j, y0 + 16]); s.push([o - 3, y0 + 13, o + 21, y0 + 3]); }
    for (let j = 0; j < r; j++) s.push([x0 + 30 * g + 6 * j, y0, x0 + 30 * g + 6 * j, y0 + 16]);
    return s;
}
const tallyW = n => (n % 5 ? 30 * Math.floor(n / 5) + 6 * (n % 5 - 1) : 30 * (Math.floor(n / 5) - 1) + 21);
const content = n => n === undefined || n < 1 ? 0 : n <= 20 ? 3 + tallyW(n) + 6 + Math.ceil(estimate(String(n), 11)) : Math.ceil(estimate(String(n), 13));
function countsOf(text) {
    const counts = [], bad = [];
    if (t(text)) for (const raw of t(text).split(',')) {
        const part = raw.trim(), colon = part.lastIndexOf(':'), label = part.slice(0, colon).trim(), number = part.slice(colon + 1).trim();
        if (colon > 0 && label && /^[+-]?(\d+(\.\d*)?|\.\d+)([eE][+-]?\d+)?$/.test(number) && Number.isSafeInteger(Number(number)) && Number(number) >= 0) counts.push({label, value: Number(number), part}); else bad.push(part);
    }
    return {counts, bad};
}

export function model(slug) {
    const c = cases.find(x => x.slug === slug), options = c.view?.projection?.options ?? {};
    const rowsIn = c.elements.filter(e => e.role === 'object').map(e => { const x = e.def.metadata.x_check; return {title: t(e.title), group: t(x.group), note: t(x.note), parsed: countsOf(x.counts)}; });
    // Section 3: the columns, the cells, the sums.
    const written = t(options.check_columns).split(',').map(s => s.trim()).filter(Boolean), columns = [], repeated = [];
    if (written.length) { for (const l of written) if (!columns.some(k => same(k) === same(l))) columns.push(l); else repeated.push(l); } else for (const r of rowsIn) for (const k of r.parsed.counts) if (!columns.some(x => same(x) === same(k.label))) columns.push(k.label);
    const rows = rowsIn.map(r => {
        const cells = columns.map(() => undefined), off = [];
        for (const k of r.parsed.counts) { const at = columns.findIndex(x => same(x) === same(k.label)); if (at < 0) off.push(k.part); else cells[at] = (cells[at] ?? 0) + k.value; }
        const any = cells.filter(v => v !== undefined);
        return {...r, cells, off, total: any.length ? any.reduce((a, b) => a + b, 0) : undefined};
    });
    const colTotals = columns.map((_, k) => { const v = rows.map(r => r.cells[k]).filter(x => x !== undefined); return v.length ? v.reduce((a, b) => a + b, 0) : undefined; });
    const all = rows.map(r => r.total).filter(x => x !== undefined), grand = all.length ? all.reduce((a, b) => a + b, 0) : undefined;
    const show = v => v === undefined ? '' : String(v), grouped = rows.some(r => r.group !== '');
    // Section 4: the widths.
    let catW = Math.max(160, Math.ceil(estimate('Category', 11)) + 2 * CELL);
    for (const r of rows) catW = Math.max(catW, Math.ceil(widest(r.title, 13)) + 2 * CELL, Math.ceil(widest(r.note, 11)) + 2 * CELL);
    let groupW = 0; if (grouped) { groupW = Math.max(96, Math.ceil(estimate('Group', 11)) + 2 * CELL); for (const r of rows) groupW = Math.max(groupW, Math.ceil(widest(r.group, 13)) + 2 * CELL); }
    const colW = columns.map((l, k) => Math.max(56, Math.ceil(widest(l, 11)) + 2 * CELL, ...rows.map(r => content(r.cells[k]) + 2 * CELL), Math.ceil(estimate(show(colTotals[k]), 13)) + 2 * CELL));
    const totalW = Math.max(56, Math.ceil(estimate('Total', 11)) + 2 * CELL, ...[...rows.map(r => show(r.total)), show(grand)].map(s => Math.ceil(estimate(s, 13)) + 2 * CELL));
    const tableW = groupW + catW + colW.reduce((a, b) => a + b, 0) + totalW, bandW = Math.max(tableW, 360);
    const items = [], text = (s, x0, y0, size, weight, opacity, anchor) => ({t: s, x: x0, y: y0, size, weight, opacity, anchor});
    // Section 5: the band.
    const sheet = t(options.sheet), period = t(options.period), sl = sheet ? wrap(sheet, bandW - 2 * PAD, 16) : [], pl = period ? wrap('Period: ' + period, bandW - 2 * PAD, 13) : [];
    let y = TOP;
    if (sl.length || pl.length) {
        const h = CP + 20 * sl.length + (sl.length && pl.length ? 4 : 0) + 17 * pl.length + CP, runs = [], py = TOP + CP + 20 * sl.length + (sl.length ? 4 : 0);
        sl.forEach((l, j) => l && runs.push(text(l, LEFT + PAD, TOP + CP + 16 + 20 * j, 16, 700))); pl.forEach((l, j) => runs.push(text(l, LEFT + PAD, py + 13 + 17 * j, 13)));
        items.push({b: [LEFT, TOP, bandW, h], runs, paths: [{fill: '#eff6ff', stroke: '#1d4ed8', sw: 1.5, r: 8}]}); y = TOP + h + GAP;
    }
    // Section 6: the header row, the rows, the group cells, the Total row.
    const heads = columns.map((l, k) => wrap(l, colW[k] - 2 * CELL, 11)), headH = Math.max(30, 2 * CELL + 14 * Math.max(1, ...heads.map(h => h.length)));
    const xs = []; { let x = LEFT + groupW + catW; for (const w of colW) { xs.push(x); x += w; } } const totalX = LEFT + groupW + catW + colW.reduce((a, b) => a + b, 0);
    const hr = []; const hs = [];
    if (grouped) { hr.push(text('Group', LEFT + CELL, y + CELL + 11, 11, 700)); hs.push('#f1f5f9'); }
    hr.push(text('Category', LEFT + groupW + CELL, y + CELL + 11, 11, 700)); hs.push('#f1f5f9');
    heads.forEach((h, k) => { h.forEach((l, j) => l && hr.push(text(l, xs[k] + colW[k] / 2, y + CELL + 11 + 14 * j, 11, 700, undefined, 'middle'))); hs.push('#f1f5f9'); });
    hr.push(text('Total', totalX + totalW / 2, y + CELL + 11, 11, 700, undefined, 'middle')); hs.push('#f1f5f9');
    const headItem = {b: [LEFT, y, tableW, headH], runs: hr, shapes: hs};
    const lines = rows.map(r => ({title: wrap(r.title, catW - 2 * CELL, 13), note: r.note ? wrap(r.note, catW - 2 * CELL, 11) : []}));
    const heights = rows.map((_, i) => Math.max(32, 2 * CELL + 17 * lines[i].title.length + 14 * lines[i].note.length));
    const runs = [];
    if (grouped) rows.forEach((r, i) => { const last = runs.at(-1); if (last && same(rows[last.from].group) === same(r.group)) last.to = i; else runs.push({from: i, to: i, text: r.group, lines: r.group ? wrap(r.group, groupW - 2 * CELL, 13) : []}); });
    for (const g of runs) { const need = g.lines.length ? 2 * CELL + 17 * g.lines.length : 0; let have = 0; for (let i = g.from; i <= g.to; i++) have += heights[i]; if (have < need) heights[g.to] += need - have; }
    const rowItems = [], strokes = []; let ry = y + headH; const tops = [];
    rows.forEach((r, i) => {
        const h = heights[i], rr = [], st = []; tops.push(ry);
        lines[i].title.forEach((l, j) => l && rr.push(text(l, LEFT + groupW + CELL, ry + CELL + 13 + 17 * j, 13)));
        lines[i].note.forEach((l, j) => l && rr.push(text(l, LEFT + groupW + CELL, ry + CELL + 17 * lines[i].title.length + 11 + 14 * j, 11, undefined, .75)));
        columns.forEach((_, k) => {
            const n = r.cells[k]; if (n === undefined || n < 1) return;
            const start = xs[k] + (colW[k] - content(n)) / 2;
            if (n <= 20) { const x0 = start + 3; st.push(tally(n, x0, ry + (h - 16) / 2)); rr.push(text(String(n), x0 + tallyW(n) + 6, ry + h / 2 + 11 / 3, 11)); } else rr.push(text(String(n), xs[k] + colW[k] / 2, ry + h / 2 + 13 / 3, 13, undefined, undefined, 'middle'));
        });
        if (r.total !== undefined) rr.push(text(String(r.total), totalX + totalW / 2, ry + h / 2 + 13 / 3, 13, 700, undefined, 'middle'));
        rowItems.push({b: [LEFT, ry, tableW, h], runs: rr, shapes: ['#ffffff', ...columns.map(() => '#ffffff'), '#f1f5f9'], strokes: st}); ry += h;
    });
    const groupItems = runs.map(g => ({b: [LEFT, tops[g.from], groupW, tops[g.to] + heights[g.to] - tops[g.from]], runs: g.lines.map((l, j) => l && text(l, LEFT + CELL, tops[g.from] + CELL + 13 + 17 * j, 13, 600)).filter(Boolean), shapes: [g.text ? '#f1f5f9' : '#ffffff']}));
    const fr = [text('Total', LEFT + CELL, ry + FOOT / 2 + 13 / 3, 13, 600)];
    columns.forEach((_, k) => { if (colTotals[k] !== undefined) fr.push(text(String(colTotals[k]), xs[k] + colW[k] / 2, ry + FOOT / 2 + 13 / 3, 13, 700, undefined, 'middle')); });
    if (grand !== undefined) fr.push(text(String(grand), totalX + totalW / 2, ry + FOOT / 2 + 13 / 3, 13, 700, undefined, 'middle'));
    const totalItem = {b: [LEFT, ry, tableW, FOOT], runs: fr, shapes: ['#f1f5f9', ...columns.map(() => '#f1f5f9'), '#f1f5f9']};
    // Section 8: the parts not read, the caption.
    const tb = ry + FOOT, extra = [...(repeated.length ? wrap(`Column written twice, drawn once: ${repeated.join('; ')}`, tableW, 11) : []), ...rows.flatMap(r => [...(r.parsed.bad.length ? wrap(`Not read, ${r.title || '-'}: ${r.parsed.bad.join('; ')}`, tableW, 11) : []), ...(r.off.length ? wrap(`Not on the sheet, ${r.title || '-'}: ${r.off.join('; ')}`, tableW, 11) : [])])];
    const extraItems = extra.length ? [{b: [LEFT, tb + 8, tableW, 14 * extra.length], runs: extra.map((l, j) => text(l, LEFT, tb + 8 + 11 + 14 * j, 11, undefined, .8))}] : [], bottom = extra.length ? tb + 8 + 14 * extra.length : tb;
    const caption = `${plural(rows.length, 'category', 'categories')}, ${plural(columns.length, 'column', 'columns')}, ${plural(grand ?? 0, 'observation', 'observations')}`;
    const captionItem = {b: [LEFT, bottom + 24, estimate(caption, 13) + 16, 28], runs: [text(caption, LEFT + 8, bottom + 24 + 19, 13, 600)], paths: [{fill: '#f8fafc', stroke: '#94a3b8', sw: 1, r: 6}]};
    return {repeated, all: [...items, headItem, ...rowItems, ...groupItems, totalItem, ...extraItems, captionItem], columns, rows, colW, catW, groupW, totalW, tableW, bandW, heights, colTotals, grand, caption, tb, strokes};
}

export function compare(slug) {
    const m = model(slug), scene = load(slug), items = scene.items.slice(1);
    assert.equal(items.length, m.all.length, `${slug}: item count`);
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
        const shapes = it.primitives.filter(p => p.kind === 'path' && /Q/.test(p.d));
        if (e.strokes) {
            const got = it.primitives.filter(p => p.kind === 'path' && !/Q/.test(p.d));
            assert.equal(got.length, e.strokes.length, `${slug} item ${n} tallies`);
            got.forEach((p, k) => {
                const nums = p.d.match(/-?\d+(?:\.\d+)?/g).map(Number), want = e.strokes[k].flat();
                assert.equal(nums.length, want.length * 1, `${slug} tally ${k} numbers`); nums.forEach((v, q) => near(v, want[q], `${slug} item ${n} tally ${k} number ${q}`));
                assert.equal(p.paint.fill, 'none'); assert.equal(p.paint.stroke, '#1e293b'); near(p.paint['stroke-width'], 1.5, 'tally width');
            });
        }
        if (e.shapes) { assert.deepEqual(shapes.map(s => s.paint.fill), e.shapes, `${slug} item ${n} cells`); return; }
        const shape = shapes[0], want = e.paths?.[0]; if (!want) return;
        const got = shape.d.match(/-?\d+(?:\.\d+)?/g).map(Number), exp = roundedPath(e.b[0], e.b[1], e.b[2], e.b[3], want.r).match(/-?\d+(?:\.\d+)?/g).map(Number);
        assert.equal(got.length, exp.length); got.forEach((v, k) => near(v, exp[k], `${slug} item ${n} outline ${k}`));
        assert.equal(shape.paint.fill, want.fill); assert.equal(shape.paint.stroke, want.stroke); near(shape.paint['stroke-width'], want.sw, 'stroke width');
    });
    return m;
}
const SLUGS = cases.filter(c => c.slug.startsWith('check-') && c.slug !== 'check-dark' && c.slug !== 'check-empty').map(c => c.slug);

test('every conformance case of the chapter is recomputed from the chapter: items, texts, outlines, tallies, cells and sums', () => { assert.equal(SLUGS.length, 19); for (const slug of SLUGS) compare(slug); });
test('worked example 1, the full sheet: the widths, the band, the rows, the group cells, the sums, the caption and the first tally', () => {
    const m = compare('check-full');
    assert.deepEqual([m.groupW, m.catW, m.colW, m.totalW, m.tableW, m.bandW], [96, 160, [155, 73, 58, 125, 110], 56, 833, 833]);
    assert.deepEqual(m.all.slice(0, 2).map(i => i.b), [[32, 64, 833, 57], [32, 137, 833, 30]]);
    assert.deepEqual(m.heights, [32, 57, 32, 32, 32, 57]); assert.deepEqual(m.all.slice(2, 8).map(i => i.b[1]), [167, 199, 256, 288, 320, 352]);
    assert.deepEqual(m.all.slice(8, 11).map(i => i.b), [[32, 167, 96, 121], [32, 288, 96, 64], [32, 352, 96, 57]]); assert.equal(m.all[11].b[1], 409);
    assert.deepEqual(m.rows.map(r => r.total), [28, 43, 4, 18, 16, undefined]); assert.deepEqual(m.colTotals, [23, 14, 27, 22, 23]); assert.equal(m.grand, 109);
    assert.equal(m.caption, '6 categories, 5 columns, 109 observations'); assert.deepEqual(m.all.at(-1).b.map(v => Math.round(v * 100) / 100), [32, 465, 337.95, 28]);
    assert.deepEqual(tally(1, 356, 175), [[356, 175, 356, 191]]);
    const first = m.all[2].runs.find(r => r.t === '1'); near(first.x, 362, 'digit x'); near(first.y, 167 + 16 + 11 / 3, 'digit y');
});
test('worked example 2, every tally from 1 to 20: strokes, widths and contents', () => {
    for (let n = 1; n <= 20; n++) assert.equal(tally(n, 0, 0).length, n);
    assert.equal(tally(5, 0, 0).length, 5); assert.deepEqual(tally(5, 0, 0).at(-1), [-3, 13, 21, 3]); assert.equal(tally(20, 0, 0).length, 20);
    assert.deepEqual([1, 4, 5, 6, 10, 12, 20].map(tallyW), [0, 18, 21, 30, 51, 66, 111]); assert.deepEqual([1, 4, 5, 6, 12, 20].map(content), [25, 43, 46, 55, 98, 143]);
    const m = compare('check-tallies'); assert.deepEqual(m.colW, [134, 140, 146, 152, 155]); assert.deepEqual(m.rows.map(r => r.total), [15, 40, 65, 90]); assert.equal(m.grand, 210);
});
test('worked example 3, a blank template and columns read from the counts', () => {
    const b = compare('check-blank'); assert.equal(b.caption, '3 categories, 5 columns, 0 observations'); assert.ok(b.all.every(i => !i.strokes || i.strokes.length === 0));
    const i = compare('check-inferred'); assert.deepEqual(i.columns, ['Mon', 'Tue', 'Wed']); assert.deepEqual(i.rows.map(r => r.cells), [[3, 2, undefined], [1, undefined, 4], [undefined, 5, undefined]]);
});
test('worked example 4, counts that do not fit are left out of the sums and drawn under the table', () => {
    const o = compare('check-off-sheet'); assert.deepEqual(o.rows[0].off, ['Sat: 04']); assert.equal(o.grand, 5);
    const n = compare('check-not-parsed'); assert.deepEqual(n.rows[0].parsed.bad, ['five on Tuesday', 'Wed 4']);
    const f = compare('check-fraction'); assert.deepEqual([f.rows[0].parsed.bad, f.rows[1].parsed.bad], [['Mon:2.5'], ['Wed:-1']]); assert.equal(f.grand, 5);
});
test('worked example 5, repeats, zero, big numbers, groups, no columns', () => {
    const dc = compare('check-duplicate-column'); assert.deepEqual(dc.columns, ['Mon', 'Tue', 'Wed']); assert.deepEqual(dc.repeated, ['mon']); assert.ok(dc.all.some(i => i.runs.some(r => r.t === 'Column written twice, drawn once: mon'))); assert.deepEqual(compare('check-duplicate-in-row').rows[0].cells, [3, 4, undefined, undefined, undefined]);
    const z = compare('check-zero'); assert.deepEqual(z.rows.map(r => r.total), [3, 0, undefined]);
    const big = compare('check-over-20'); assert.equal(big.colW[2], Math.ceil(estimate('12345', 13)) + 12 > 56 ? Math.ceil(estimate('12345', 13)) + 12 : 56); assert.deepEqual(big.rows.map(r => r.total), [41, 12445]);
    const g = compare('check-groups'); assert.equal(g.groupW, 96); assert.equal(g.all.filter(i => i.shapes && i.shapes.length === 1).length, 4);
    const nc = compare('check-no-columns'); assert.deepEqual(nc.columns, []); assert.equal(nc.tableW, nc.catW + nc.totalW);
});
test('worked example 6, long text, a long word and many columns grow the table; nothing is sorted', () => {
    const l = compare('check-long-text'); assert.ok(l.bandW >= 360); const w = compare('check-long-word'); assert.ok(w.colW[0] > 56 && w.catW > 160 && w.groupW > 96);
    assert.equal(compare('check-many-columns').columns.length, 14); assert.deepEqual(compare('check-full').rows.map(r => r.title), ['Label jam', 'Film ran out', 'Belt slipped', 'Boxes arrived late', 'Long break', 'Something else']);
});
test('the empty sheet draws the band, the header row, the Total row and the caption, and its note stands beside the sheet', () => {
    const scene = load('check-empty'), items = scene.items.slice(1), texts = items.map(i => i.primitives.filter(p => p.kind === 'text').flatMap(p => p.runs.map(r => r.text)));
    assert.deepEqual(texts.slice(0, 4), [['Packing line stops', 'Period: week 12'], ['Category', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Total'], ['Total'], ['0 categories, 5 columns, 0 observations']]);
    const note = items.at(-1); near(note.primitives.find(p => p.kind === 'text').runs[0].x, note.bounds.x + 52, 'note text moved with its box');
});
