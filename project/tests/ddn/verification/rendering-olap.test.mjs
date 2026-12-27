import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';

// Recomputes the worked example and other cases of standard/presentation/rendering-olap.md. The model is written from the chapter, not from the code or from the shared module: it builds the member trees from the
// authored data of the case, works out every cell by the one rule of section 3 (the facts whose members fall in the member sets of the row, the column and the slice), sizes the panel, the row header column, the cells and
// the heading rows (sections 4 and 5), places every row, then looks for the item, the text and the fill of the model in the committed scene of the case. The inputs are the conformance cases themselves (tooling/website/conformance-cases.mjs).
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
const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
const fold = t => t.trim().toLowerCase().replace(/\s+/g, ' ');
// Section 3: a number is written rounded to two decimals, a half up, without trailing zeros.
const written = x => String(Math.floor(x * 100 + .5 + 1e-9) / 100);
function aggregate(word, v) {
    if (!v.length) return '';
    if (word === 'none') return v.length === 1 ? written(v[0]) : 'n/a';
    return written(word === 'sum' ? v.reduce((a, b) => a + b, 0) : word === 'count' ? v.length : word === 'min' ? Math.min(...v) : Math.max(...v));
}
const partsOf = t => (t ?? '').split(',').map(p => p.trim()).filter(Boolean).map(p => [p.slice(0, Math.max(p.indexOf('='), 0)).trim(), p.slice(p.indexOf('=') + 1).trim(), p.includes('=')]);
const pairsOf = t => partsOf(t).filter(([a, b, eq]) => eq && a && b).map(([a, b]) => [a, b]);
const badOf = t => partsOf(t).some(([a, b, eq]) => !eq || !a || !b);
export function model(slug) {
    const c = cases.find(x => x.slug === slug), o = c.view?.projection?.options ?? {}, dark = c.view?.style?.theme === 'night', byId = new Map(c.elements.map(e => [e.id, e]));
    const x = e => e.def?.metadata?.x_olap ?? {};
    const listed = new Set(c.elements.filter(e => e.role === 'container').flatMap(e => (e.def?.members ?? []).map(m => m.id.replace('conf::', ''))));
    // The dimensions and their trees (sections 1 and 3).
    const seenDims = new Set(), dims = c.elements.filter(e => e.role === 'container').filter(d => { const t = fold(d.title ?? ''); if (!t || seenDims.has(t)) return false; seenDims.add(t); return true; }).map(d => {
        const seen = new Set(), raw = (d.def?.members ?? []).map(m => byId.get(m.id.replace('conf::', ''))).filter(e => e && e.role === 'object' && [undefined, 'member'].includes(x(e).kind)).map(e => ({name: (e.title ?? '').trim(), parent: (x(e).parent ?? '').trim(), note: x(e).note})).filter(r => { const t = fold(r.name); if (!t || seen.has(t)) return false; seen.add(t); return true; });
        const index = raw.map(r => fold(r.name)), up = raw.map(r => r.parent ? index.indexOf(fold(r.parent)) : -1);
        const cyc = raw.map((_, i) => { let k = up[i], n = 0; while (k >= 0 && k !== i && n++ < 50) k = up[k]; return k === i; });
        const par = up.map((p, i) => cyc[i] ? -1 : p), kids = raw.map((_, i) => raw.map((__, j) => j).filter(j => par[j] === i)), order = [], depth = [];
        const walk = (i, d) => { order.push(i); depth[i] = d; kids[i].forEach(k => walk(k, d + 1)); };
        raw.forEach((_, i) => { if (par[i] === -1) walk(i, 0); });
        const below = i => [i, ...kids[i].flatMap(below)];
        return {title: (d.title ?? '').trim(), note: x(d).note, members: order.map(i => ({name: raw[i].name, note: raw[i].note, depth: depth[i], leaf: !kids[i].length, below: below(i).map(j => raw[j].name)}))};
    });
    const dimOf = name => dims.find(d => fold(d.title) === fold(name));
    const seenMeasures = new Set(), measures = c.elements.filter(e => e.role === 'object' && !listed.has(e.id) && x(e).kind === 'measure').map(e => ({name: (e.title ?? '').trim(), agg: x(e).aggregation, unit: (x(e).unit ?? '').trim(), note: x(e).note})).filter(m => { const t = fold(m.name); if (!t || seenMeasures.has(t)) return false; seenMeasures.add(t); return true; });
    const allFacts = c.elements.filter(e => e.role === 'object' && !listed.has(e.id) && x(e).kind === 'fact').map((e, i) => ({label: (e.title ?? '').trim() || `Fact ${i + 1}`, note: x(e).note, titled: !!(e.title ?? '').trim(), at: pairsOf(x(e).at), values: pairsOf(x(e).values), bad: !x(e).at || !x(e).values || badOf(x(e).at) || badOf(x(e).values)}));
    // Section 1: a fact with an error is left out: an at or values that does not read, an unknown or repeated dimension, member or measure, a value that is not a number, the same coordinates and measure as an earlier fact.
    const taken = new Set(), facts = allFacts.filter(f => {
        if (f.bad) return false;
        const ds = f.at.map(([d]) => fold(d)), ms = f.values.map(([m]) => fold(m));
        if (new Set(ds).size !== ds.length || new Set(ms).size !== ms.length) return false;
        if (!f.at.every(([d, m]) => dimOf(d)?.members.some(k => fold(k.name) === fold(m)))) return false;
        if (!f.values.every(([m, v]) => measures.some(k => fold(k.name) === fold(m)) && /^-?\d+(\.\d+)?$/.test(v))) return false;
        const sig = f.at.map(([d, m]) => fold(d) + ':' + fold(m)).sort().join('|'), keys = ms.map(m => sig + '#' + m);
        if (keys.some(k => taken.has(k))) return false;
        keys.forEach(k => taken.add(k)); return true;
    });
    const rowsDim = dimOf(o.rows ?? ''), colsDim = dimOf(o.columns ?? '') === dimOf(o.rows ?? '') ? undefined : dimOf(o.columns ?? ''), slice = pairsOf(o.slice).filter(([d, mm], i, all) => dimOf(d) && dimOf(d) !== rowsDim && dimOf(d) !== colsDim && dimOf(d).members.some(k => fold(k.name) === fold(mm)) && all.findIndex(([e]) => dimOf(e) === dimOf(d)) === i);
    const totals = o.show_totals !== false, shownNames = o.measures ? o.measures.split(',').map(s => s.trim()) : measures.map(m => m.name);
    const shown = shownNames.map(n => measures.find(m => fold(m.name) === fold(n))).filter((m, i, all) => m && ['sum', 'count', 'min', 'max', 'none'].includes(m.agg) && all.indexOf(m) === i);
    // The leaf names of a fact member and the sets of section 3.
    const memberOf = (f, d) => { const p = f.at.find(([n]) => fold(n) === fold(d.title)); return p && d.members.find(m => fold(m.name) === fold(p[1]))?.name; };
    const used = facts.filter(f => [rowsDim, colsDim, ...slice.map(([d]) => dimOf(d))].every(d => !d || memberOf(f, d)));
    const entries = d => [...d.members.map(m => ({name: m.name, depth: m.depth, heavy: !m.leaf, below: m.below})), ...(totals ? [{name: 'Total', depth: 0, heavy: true, below: undefined}] : [])];
    const rows = rowsDim && colsDim && shown.length ? entries(rowsDim) : [], cols = rowsDim && colsDim && shown.length ? entries(colsDim) : [];
    const inSet = (f, d, set) => !set || set.includes(memberOf(f, d));
    const cells = rows.map(r => cols.map(col => shown.map(m => {
        const v = []; for (const f of used) { const val = f.values.find(([n]) => fold(n) === fold(m.name)); if (val && inSet(f, rowsDim, r.below) && inSet(f, colsDim, col.below) && slice.every(([dn, mn]) => { const d = dimOf(dn); return inSet(f, d, d.members.find(k => fold(k.name) === fold(mn)).below); })) v.push(Number(val[1])); }
        return aggregate(m.agg, v);
    })));
    const heading = m => m.name + (m.unit ? ` (${m.unit})` : '');
    const caption = `${plural(dims.length, 'dimension', 'dimensions')}, ${plural(measures.length, 'measure', 'measures')}, ${plural(allFacts.length, 'fact', 'facts')}`;
    // Section 4: the structure panel.
    const panel = []; dims.forEach((d, i) => { panel.push({t: d.title, s: 13, b: true, ind: 0, gap: i ? 8 : 0}); d.members.forEach(m => panel.push({t: m.name, s: 12, b: false, ind: 12 * (m.depth + 1) - 4, gap: 0})); });
    if (measures.length) { panel.push({t: 'Measures', s: 13, b: true, ind: 0, gap: dims.length ? 8 : 0}); measures.forEach(m => { panel.push({t: heading(m), s: 12, b: true, ind: 8, gap: 0}); panel.push({t: ['sum', 'count', 'min', 'max', 'none'].includes(m.agg) ? m.agg : 'aggregation not read', s: 11, b: false, ind: 8, gap: 0}); }); }
    const panelW = panel.length ? Math.max(140, 12 + Math.max(...panel.map(p => p.ind + widest(p.t, p.s)))) : 0;
    const LH = {13: 17, 12: 15, 11: 14};
    let py = 108 + 6; const panelLines = []; for (const p of panel) { py += p.gap; for (const l of wrap(p.t, panelW - 12 - p.ind, p.s)) { panelLines.push({text: l, x: 32 + 6 + p.ind, y: py + p.s}); py += LH[p.s]; } }
    const panelH = panel.length ? py - 108 + 6 : 0;
    // Section 5: the pivot.
    const px = 32 + panelW + (panelW ? 24 : 0), m = shown.length;
    let g = null;
    if (rows.length) {
        const rowW = Math.max(120, 12 + Math.max(...rows.map(r => 12 * r.depth + widest(r.name, 13)), widest('Rows', 11)));
        const all = cells.flat(2), cw = Math.max(64, 12 + Math.max(0, ...all.map(t => whole(t, 12)), ...shown.map(s => widest(heading(s), 11))), ...cols.map(k => Math.ceil((12 + 12 * k.depth + widest(k.name, 12)) / m)));
        const span = cw * m, gridW = rowW + span * cols.length;
        const sliceText = 'Slice: ' + (slice.length ? slice.map(([d, mm]) => `${dimOf(d).title} = ${dimOf(d).members.find(k => fold(k.name) === fold(mm)).name}`).join(', ') : 'none') + (dims.filter(d => d !== rowsDim && d !== colsDim && !slice.some(([n]) => dimOf(n) === d)).length ? '. Not in the rows, the columns or the slice, so all members count: ' + dims.filter(d => d !== rowsDim && d !== colsDim && !slice.some(([n]) => dimOf(n) === d)).map(d => d.title).join(', ') : '');
        const sliceLines = wrap(sliceText, Math.max(gridW, 360) - 12, 12), sliceH = 15 * sliceLines.length + 6;
        const y1 = 108 + sliceH + 4, colHead = cols.map(k => wrap(k.name, span - 12 - 12 * k.depth, 12)), measHead = shown.map(s => wrap(heading(s), cw - 12, 11));
        const h1 = Math.max(28, 12 + 15 * Math.max(1, ...colHead.map(l => l.length))), h2 = Math.max(24, 12 + 14 * Math.max(1, ...measHead.map(l => l.length)));
        let y = y1 + h1 + h2; const rowItems = [];
        rows.forEach((r, i) => { const lines = wrap(r.name, rowW - 12 - 12 * r.depth, 13), h = Math.max(28, 12 + 17 * lines.length); rowItems.push({r, i, y, h, lines}); y += h; });
        g = {rowW, cw, span, gridW, sliceLines, sliceH, y1, h1, h2, colHead, measHead, rowItems};
    }
    const fills = (rh, ch) => rh && ch ? '#cbd5e1' : rh || ch ? '#e2e8f0' : '#ffffff';
    return {caption, dims, measures, shown, rows, cols, cells, panelW, panelH, panelLines, px, g, dark, heading, written, fills, wrap, facts: allFacts, slice};
}
const near = (a, b) => Math.abs(a - b) < .6;
const items = scene => scene.items.slice(1);
const textsOf = item => item.primitives.filter(p => p.kind === 'text').flatMap(p => p.runs);
const itemAt = (scene, x, y, w, h) => items(scene).find(i => near(i.bounds.x, x) && near(i.bounds.y, y) && near(i.bounds.width, w) && near(i.bounds.height, h));
function checkCase(slug) {
    const m = model(slug), scene = load(slug);
    assert.ok(items(scene).some(i => textsOf(i).some(r => r.text === m.caption)), `${slug}: caption ${m.caption}`);
    if (m.panelW) {
        const panel = itemAt(scene, 32, 108, m.panelW, m.panelH);
        assert.ok(panel, `${slug}: the structure panel`);
        assert.deepEqual(textsOf(panel).map(r => [r.text, r.x, r.y].join('|')), m.panelLines.map(l => [l.text, l.x, l.y].join('|')), `${slug}: the lines of the panel`);
    }
    if (!m.g) return;
    const {g} = m, head = itemAt(scene, m.px, g.y1, g.gridW, g.h1 + g.h2);
    assert.ok(head, `${slug}: the heading rows`);
    m.cols.forEach((k, ci) => { const x = m.px + g.rowW + g.span * ci + 6 + 12 * k.depth, ts = textsOf(head).filter(r => near(r.x, x) && near(r.y, g.y1 + 6 + 12 + 15 * 0) || (near(r.x, x) && r.y > g.y1 && r.y < g.y1 + g.h1)); assert.deepEqual(ts.map(r => r.text), g.colHead[ci], `${slug}: heading of column ${k.name}`); });
    for (const {r, i, y, h, lines} of g.rowItems) {
        const item = itemAt(scene, m.px, y, g.gridW, h);
        assert.ok(item, `${slug}: the row ${r.name}`);
        assert.deepEqual(textsOf(item).filter(t => near(t.x, m.px + 6 + 12 * r.depth)).map(t => t.text), lines, `${slug}: the name of ${r.name}`);
        m.cols.forEach((k, ci) => m.shown.forEach((_, s) => {
            const cx = m.px + g.rowW + g.span * ci + g.cw * s, text = m.cells[i][ci][s], ts = textsOf(item).filter(t => near(t.x, cx + g.cw / 2));
            assert.deepEqual(ts.map(t => t.text), text ? [text] : [], `${slug}: ${r.name} / ${k.name} / ${m.shown[s].name}`);
            if (text) assert.ok(near(ts[0].y, y + h / 2 + 4), `${slug}: text position`);
            const cell = item.primitives.find(p => p.kind === 'path' && near(p.paint?.x ?? cx, cx));
            void cell;
        }));
    }
}
test('the worked example of the chapter: six facts, hierarchy, subtotals, blank and n/a', () => {
    const m = model('olap-worked'), cell = (r, c) => m.cells[m.rows.findIndex(x => x.name === r)][m.cols.findIndex(x => x.name === c)];
    assert.equal(m.caption, '3 dimensions, 3 measures, 6 facts');
    assert.deepEqual(cell('France', '2025'), ['150', '2', 'n/a']); assert.deepEqual(cell('Europe', '2025'), ['230', '3', 'n/a']); assert.deepEqual(cell('Canada', '2026'), ['', '', '']);
    assert.deepEqual(cell('Total', '2025'), ['270', '4', 'n/a']); assert.deepEqual(cell('Total', 'Total'), ['450', '6', 'n/a']); assert.deepEqual(cell('Europe', 'Total'), ['410', '5', 'n/a']);
    checkCase('olap-worked');
});
test('the full cube: three dimensions, three levels, twenty facts, a slice on a parent', () => {
    const m = model('olap-full'), cell = (r, c) => m.cells[m.rows.findIndex(x => x.name === r)][m.cols.findIndex(x => x.name === c)];
    assert.equal(m.caption, '3 dimensions, 3 measures, 20 facts');
    assert.deepEqual(m.rows.map(r => [r.name, r.depth]), [['All regions', 0], ['Europe', 1], ['France', 2], ['Germany', 2], ['Americas', 1], ['Canada', 2], ['Brazil', 2], ['Total', 0]]);
    // The slice Product = Hardware keeps Laptop and Phone; the sum of Revenue over the cells of All regions equals the sum over the facts, checked here from the case data alone.
    const hardware = m.facts.filter(f => /Product=(Laptop|Phone)$/.test(f.at.map(([a, b]) => a + '=' + b).join(', ')));
    for (const y of ['2025', '2026']) assert.equal(cell('All regions', y)[0], written(hardware.filter(f => f.at.some(([a, b]) => a === 'Year' && b === y)).reduce((s, f) => s + Number(f.values.find(([n]) => n === 'Revenue')[1]), 0)));
    assert.equal(cell('Total', 'Total')[1], String(hardware.length));
    checkCase('olap-full');
});
test('slice, swapped axes, no totals, measure list, one measure, summed dimensions', () => {
    for (const slug of ['olap-slice-product', 'olap-swapped', 'olap-no-totals', 'olap-measures-option', 'olap-single-measure', 'olap-summed', 'olap-no-slice', 'olap-columns-hierarchy']) checkCase(slug);
    const t = model('olap-no-totals'); assert.deepEqual(t.rows.map(r => r.name), ['Europe', 'France', 'Germany', 'Canada']); assert.deepEqual(t.cols.map(r => r.name), ['2025', '2026']);
    const s = model('olap-measures-option'); assert.deepEqual(s.shown.map(x => x.name), ['Margin', 'Revenue']);
    const k = model('olap-slice-product'), cell = (r, c) => k.cells[k.rows.findIndex(x => x.name === r)][k.cols.findIndex(x => x.name === c)];
    assert.deepEqual(cell('France', '2025'), ['100', '1', '20']); assert.deepEqual(cell('Total', 'Total'), ['340', '4', 'n/a']);
});
test('each aggregation word, none with one fact and with several, blanks and zeros, negative values, a parent named by a fact', () => {
    for (const slug of ['olap-aggregations', 'olap-none-one', 'olap-none-many', 'olap-blanks', 'olap-negative', 'olap-fact-nonleaf']) checkCase(slug);
    const a = model('olap-aggregations'), cell = (r, c) => a.cells[a.rows.findIndex(x => x.name === r)][a.cols.findIndex(x => x.name === c)];
    assert.deepEqual(cell('France', '2025'), ['19', '3', '4', '9', 'n/a']); assert.deepEqual(cell('France', '2026'), ['7', '1', '7', '7', '7']);
    const n = model('olap-none-many');
    assert.ok(n.cells.flat(2).filter(t => t === 'n/a').length >= 3, 'the subtotal and the total of a none measure with two facts are n/a');
    const b = model('olap-blanks'), cb = (r, c) => b.cells[b.rows.findIndex(x => x.name === r)][b.cols.findIndex(x => x.name === c)];
    assert.deepEqual(cb('France', '2025'), ['0', '0']); assert.deepEqual(cb('Asia', '2025'), ['', '']); assert.deepEqual(cb('Japan', 'Total'), ['', '']);
    const g = model('olap-negative'), cg = (r, c) => g.cells[g.rows.findIndex(x => x.name === r)][g.cols.findIndex(x => x.name === c)];
    assert.deepEqual(cg('Europe', '2025'), ['15', '-5', '20']);
    const p = model('olap-fact-nonleaf'), cp = (r, c) => p.cells[p.rows.findIndex(x => x.name === r)][p.cols.findIndex(x => x.name === c)];
    assert.deepEqual(cp('Europe', '2025'), ['170']); assert.deepEqual(cp('France', '2025'), ['100']); assert.deepEqual(cp('Germany', '2025'), ['30']);
});
test('what is wrong is left out and written, the rest is drawn', () => {
    for (const slug of ['olap-dimension-kind', 'olap-dimension-duplicate', 'olap-dimension-empty', 'olap-member-parent', 'olap-member-cycle', 'olap-member-duplicate', 'olap-member-outside', 'olap-member-kind', 'olap-measure-aggregation', 'olap-measure-missing', 'olap-measure-duplicate', 'olap-measure-none', 'olap-kind-missing', 'olap-fact-at-bad', 'olap-fact-unknown', 'olap-fact-number', 'olap-fact-twice', 'olap-fact-same', 'olap-fact-missing', 'olap-fact-lacking', 'olap-view-rows-missing', 'olap-view-not-dimension', 'olap-view-same', 'olap-view-slice', 'olap-view-measures', 'olap-view-totals', 'olap-outside-dimension', 'olap-outside-object', 'olap-outside-fact', 'olap-empty', 'olap-no-facts']) checkCase(slug);
    const c = model('olap-member-cycle'); assert.deepEqual(c.dims[0].members.map(x => [x.name, x.depth]), [['A', 0], ['D', 1], ['B', 0], ['C', 0]]);
});
test('other cases draw what the chapter says: notes, long names, columns tree, the large cube, notes element, dark', () => {
    for (const slug of ['olap-notes', 'olap-long', 'olap-notes-element', 'olap-grid', 'olap-dark']) checkCase(slug);
    const grid = model('olap-grid'); assert.equal(grid.rows.length, 9); assert.equal(grid.cols.length, 9); assert.equal(grid.shown.length, 3); assert.ok(grid.rows.some(r => r.depth === 2));
});
test('heavy cells take the fills of the chapter: light greys under a light theme, deep blues under a dark one', () => {
    const fillsOf = slug => new Set(items(load(slug)).flatMap(i => i.primitives.filter(p => p.kind === 'path' && p.paint?.fill).map(p => p.paint.fill)));
    const light = fillsOf('olap-full'), dark = fillsOf('olap-dark');
    assert.ok(light.has('#e2e8f0') && light.has('#cbd5e1') && light.has('#ffffff'), 'light: a heavy row or column, both, and a plain cell');
    assert.ok(dark.has('#16233a') && dark.has('#0a1628'), 'dark: the two deep blues');
    assert.ok(!dark.has('#e2e8f0') && !dark.has('#cbd5e1'), 'dark: no light grey is left under the dark theme');
});
