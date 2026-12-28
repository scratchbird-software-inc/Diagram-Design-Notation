import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';

// Recomputes the worked example and other cases of standard/presentation/rendering-wardley-map.md. The model is written from the chapter, not from the code or from the shared module: it reads the numbers as whole thousandths
// (section 3), works out the levels by repeated relaxation over the dependencies that do not close a loop (section 4), the places (section 5), the plot and the strip of needs (section 6), the circles, their labels, the lines and the
// arrows (sections 7 and 8), the rule lines and the table (sections 9 and 10) and the lists (section 11), then looks for every box, text and line of the model in the committed scene of the case.
// The inputs are the conformance cases themselves (tooling/website/conformance-cases.mjs).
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
    return lines.length ? lines : [''];
}
const whole = (text, size) => Math.ceil(estimate(text, size));
const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
const BANDS = ['Genesis', 'Custom', 'Product', 'Commodity'];
const BAND_NOTE = "Bands are drawn at quarters; the position is the author's.";
const HEIGHT_RULE = 'Height is the visibility the author wrote. Without one it is worked out from the dependencies: needs are at the top, and a component at level k of L levels (its longest chain of dependencies from a need) is at height 1 - k / (L + 1).';
const AXIS_TEXT = "Evolution (the author's number from 0 to 1)";
const COLUMNS = ['Element', 'Kind', 'Evolution', 'Height', 'Moves to'], WIDTHS = [336, 96, 100, 220, 160];
// Section 3: a number is a digit 0 or 1, optionally a point and one to three digits, and at most 1; whole thousandths.
const thousandths = v => { const s = typeof v === 'number' ? String(v) : typeof v === 'string' ? v.trim() : ''; const m = /^([01])(?:\.(\d{1,3}))?$/.exec(s); if (!m) return undefined; const t = BigInt(m[1]) * 1000n + BigInt((m[2] ?? '').padEnd(3, '0')); return t <= 1000n ? Number(t) : undefined; };
const shown = t => t >= 1000 ? '1' : t <= 0 ? '0' : '0.' + String(t).padStart(3, '0').replace(/0+$/, '');
const given = v => (typeof v === 'number' ? String(v) : typeof v === 'string' ? v.trim() : '') !== '';
// Section 5: the height of level k of L levels, 1 - k / (L + 1), rounded to a thousandth with a half going up (exact fractions).
const depthHeight = (k, L) => { const num = 1000 * (L + 1 - k), den = L + 1, w = Math.floor(num / den), rest = num - w * den; return 2 * rest >= den ? w + 1 : w; };
export function model(slug) {
    const c = cases.find(x => x.slug === slug), dark = c.view?.style?.theme === 'night';
    const X = e => e?.def?.metadata?.x_wardley ?? {};
    const insideSomething = new Set(c.elements.filter(e => e.role === 'object').flatMap(e => (e.def?.members ?? []).map(m => m.id.replace('conf::', ''))));
    void insideSomething;
    // The items read: needs first (up to 12) and components (up to 60), in the order written.
    const read = [], dropped = new Set(); let nn = 0, nc = 0;
    for (const e of c.elements.filter(e => e.role === 'object')) {
        const kind = typeof X(e).kind === 'string' ? X(e).kind.trim() : '';
        if (kind !== 'need' && kind !== 'component') continue;
        if (kind === 'need' ? nn >= 12 : nc >= 60) { dropped.add(e.id); continue; }
        if (kind === 'need') nn++; else nc++;
        read.push({e, kind, title: (e.title ?? '').trim() || '(no title)'});
    }
    const items = [...read.filter(i => i.kind === 'need'), ...read.filter(i => i.kind === 'component')], index = new Map(items.map((i, k) => [i.e.id, k]));
    // Section 3 again: the evolution and the written visibility of each item.
    for (const it of items) { const x = X(it.e); it.evo = given(x.evolution) ? thousandths(x.evolution) : undefined; it.evoText = !given(x.evolution) ? 'not written' : it.evo === undefined ? `not read: ${String(x.evolution).trim()}` : shown(it.evo); it.written = it.kind === 'component' && given(x.visibility) ? thousandths(x.visibility) : undefined; }
    // The links: a dependency joins a need or component to a component (not itself, not twice); a movement is from a component to itself with a target that reads, once for each component.
    const deps = [], moves = [], seen = new Set(), moved = new Set(); const reach = items.map((_, i) => items.map((_, j) => i === j)); const used = [];
    const linkNote = [];
    for (const r of c.relations ?? []) {
        const kind = typeof X(r).kind === 'string' ? X(r).kind.trim() : '';
        const a = index.get(r.from), b = index.get(r.to);
        if (kind === 'dependency') {
            if (a === undefined || b === undefined || items[b].kind === 'need' || a === b || seen.has(a + '/' + b)) continue;
            seen.add(a + '/' + b); const cycle = reach[b][a]; if (!cycle) { used.push([a, b]); for (let i = 0; i < items.length; i++) if (reach[i][a]) for (let j = 0; j < items.length; j++) if (reach[b][j]) reach[i][j] = true; }
            deps.push({a, b, cycle}); if (typeof X(r).note === 'string' && X(r).note.trim()) linkNote.push(`Dependency ${items[a].title} to ${items[b].title}: ${X(r).note.trim()}`);
        } else if (kind === 'movement') {
            if (a === undefined || a !== b || items[a].kind !== 'component' || !given(X(r).target)) continue;
            const t = thousandths(X(r).target); if (t === undefined || moved.has(a)) continue; moved.add(a); moves.push({a, t});
            if (typeof X(r).note === 'string' && X(r).note.trim()) linkNote.push(`Movement of ${items[a].title}: ${X(r).note.trim()}`);
        }
    }
    // Section 4: the levels by relaxation.
    const level = items.map(i => i.kind === 'need' ? 0 : 1);
    for (let again = true; again;) { again = false; for (const [a, b] of used) if (level[a] + 1 > level[b]) { level[b] = level[a] + 1; again = true; } }
    const L = Math.max(0, ...items.filter(i => i.kind === 'component').map(i => level[index.get(i.e.id)]));
    items.forEach((it, k) => { it.level = k < nn ? 0 : level[k]; it.height = it.kind === 'need' ? 1000 : it.written ?? depthHeight(level[k], L); it.heightText = it.kind === 'need' ? 'top' : it.written !== undefined ? `${shown(it.written)} (written)` : `${shown(it.height)} (level ${level[k]} of ${L})`; });
    const caption = `${plural(nn, 'need', 'needs')}, ${plural(nc, 'component', 'components')}, ${plural(deps.length, 'dependency', 'dependencies')}, ${plural(moves.length, 'movement', 'movements')}`;
    // Sections 5 and 6: the geometry.
    const left = 32, top = 64, plotX = left + 72, bandTop = top + 44, plotTop = bandTop + 24, wide = 912;
    const px = t => plotX + Math.floor((t * 840 + 500) / 1000);
    const needs = items.filter(i => i.kind === 'need'), comps = items.filter(i => i.kind === 'component');
    for (const n of needs) { n.lines = wrap(n.title, 116, 12); n.h = Math.max(28, 12 + 15 * n.lines.length); }
    const needBand = 20 + Math.max(28, ...needs.map(n => n.h)), compTop = plotTop + needBand, plotBottom = compTop + 440 + 24;
    const py = h => compTop + Math.floor(((1000 - h) * 440 + 500) / 1000);
    for (const n of needs) if (n.evo !== undefined) { n.cx = Math.min(plotX + 840 - 64, Math.max(plotX + 64, px(n.evo))); n.box = {x: n.cx - 64, y: plotTop + 10, width: 128, height: n.h}; n.anchor = [n.cx, n.box.y + n.h]; n.centre = [n.cx, n.box.y + n.h / 2]; }
    for (const cp of comps) if (cp.evo !== undefined) {
        const cx = px(cp.evo), cy = py(cp.height), lines = wrap(cp.title, 130, 12), width = Math.max(...lines.map(l => whole(l, 12))), onLeft = cx + 10 + width > plotX + 840, tx = onLeft ? cx - 10 : cx + 10, top0 = cy - 6 - 15 * lines.length, lx = onLeft ? tx - width : tx;
        const x0 = Math.min(cx - 6, lx), x1 = Math.max(cx + 6, lx + width), y0 = Math.min(cy - 6, top0), y1 = Math.max(cy + 6, top0 + 15 * lines.length);
        Object.assign(cp, {cx, cy, lines, width, onLeft, tx, top0, box: {x: x0, y: y0, width: x1 - x0, height: y1 - y0}, centre: [cx, cy], anchor: [cx, cy]});
    }
    // Sections 7 and 8: lines and arrows.
    const r2 = v => Math.round(v * 100) / 100, unit = (a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
    const lines = [];
    for (const d of deps) { const A = items[d.a], B = items[d.b]; if (A.evo === undefined || B.evo === undefined) continue; const start = A.kind === 'need' ? A.anchor : A.centre, dir = unit(start, B.centre); lines.push({d, p0: A.kind === 'need' ? start : [r2(A.centre[0] + dir[0] * 6), r2(A.centre[1] + dir[1] * 6)], p1: [r2(B.centre[0] - dir[0] * 6), r2(B.centre[1] - dir[1] * 6)]}); }
    const arrows = [];
    for (const m of moves) { const A = items[m.a]; if (A.evo === undefined || m.t === A.evo) continue; const tx = px(m.t), dir = tx > A.cx ? 1 : -1; arrows.push({m, A, tx, dir, cy: A.cy, long: Math.abs(tx - A.cx) > 6}); }
    // Sections 9 and 10: the rule lines, the table.
    let y = plotBottom + 32 + 16; const ruleLines = [...wrap(BAND_NOTE, wide, 11), ...wrap(HEIGHT_RULE, wide, 11)], rules = {y, h: 14 * ruleLines.length, lines: ruleLines}; y += rules.h + 16;
    const heading = {y, w: whole('Elements', 15) + 4}; y += 26;
    const t0 = y, table = items.length ? {y: t0, head: y, rows: []} : undefined;
    if (table) { y += 28; for (const it of items) { const mv = moves.find(m => items[m.a] === it), cells = [it.title, it.kind === 'need' ? 'Need' : 'Component', it.evoText, it.heightText, mv ? `to ${shown(mv.t)}` : ''], ls = cells.map((t, k) => wrap(t, WIDTHS[k] - 12, 12)), h = Math.max(28, 12 + 15 * Math.max(...ls.map(l => l.length))); table.rows.push({y, h, cells, ls}); y += h; } table.bottom = y; }
    else y += 24;
    y += 16;
    // Section 11: the lists.
    const sections = [];
    const addSection = (title, lns) => { if (!lns.length) return; const wrapped = lns.map(l => wrap(l, wide - 24, 11)), h = 15 + 6 + wrapped.reduce((a, w) => a + 14 * w.length + 2, 0); sections.push({title, y, h, wrapped}); y += h + 16; };
    addSection('Dependencies', deps.map(d => `${items[d.a].title} needs ${items[d.b].title}${d.cycle ? ' (closes a loop: not used for the heights)' : ''}`));
    addSection('Notes', [...needs.filter(n => typeof X(n.e).note === 'string' && X(n.e).note.trim()).map(n => `Need ${n.title}: ${X(n.e).note.trim()}`), ...comps.filter(n => typeof X(n.e).note === 'string' && X(n.e).note.trim()).map(n => `Component ${n.title}: ${X(n.e).note.trim()}`), ...linkNote]);
    return {caption, items, needs, comps, nn, nc, deps, moves, L, plotX, bandTop, plotTop, compTop, plotBottom, needBand, lines, arrows, rules, heading, table, sections, dark, left, top, wide, dropped};
}
const near = (a, b, e = .6) => Math.abs(a - b) < e;
const items = scene => scene.items.slice(1);
const textsOf = item => item.primitives.filter(p => p.kind === 'text').flatMap(p => p.runs);
const find = (scene, x, y, w, h, pred = () => true) => items(scene).find(i => near(i.bounds.x, x) && near(i.bounds.y, y) && near(i.bounds.width, w) && near(i.bounds.height, h) && pred(i));
const hasText = (item, text, x, y, anchor) => textsOf(item).some(r => r.text === text && near(r.x, x) && near(r.y, y) && (anchor === undefined || (r.style['text-anchor'] ?? 'start') === anchor));
const numbers = d => (d.match(/-?\d+\.?\d*/g) ?? []).map(Number);
const hasPath = (scene, pred) => items(scene).some(i => i.primitives.some(p => p.kind === 'path' && pred(p, numbers(p.d))));
function checkCase(slug) {
    const m = model(slug), scene = load(slug);
    assert.ok(items(scene).some(i => textsOf(i).some(r => r.text === m.caption)), `${slug}: caption ${m.caption}`);
    // the band headings and the plot
    BANDS.forEach((name, k) => { const item = find(scene, m.plotX + 210 * k, m.bandTop, 210, 24); assert.ok(item && hasText(item, name, m.plotX + 210 * k + 105, m.bandTop + 16, 'middle'), `${slug}: band ${name}`); });
    const plot = find(scene, m.plotX, m.plotTop, 840, m.plotBottom - m.plotTop); assert.ok(plot, `${slug}: plot`);
    assert.equal(plot.primitives.filter(p => p.kind === 'rect').length, 4, `${slug}: four bands`);
    plot.primitives.filter(p => p.kind === 'rect').forEach((p, k) => assert.ok(near(p.bounds.x, m.plotX + 210 * k) && near(p.bounds.width, 210) && near(p.bounds.y, m.plotTop), `${slug}: band ${k} stands at quarter ${k}`));
    // the axes
    const ax = find(scene, m.plotX - 20, m.plotBottom + 4, 880, 34); assert.ok(ax, `${slug}: x axis`);
    [0, 0.25, 0.5, 0.75, 1].forEach((t, k) => assert.ok(hasText(ax, String(t), m.plotX + 210 * k, m.plotBottom + 16, 'middle'), `${slug}: tick ${t}`));
    assert.ok(hasText(ax, AXIS_TEXT, m.plotX + 420, m.plotBottom + 32, 'middle'), `${slug}: axis words`);
    const ay = find(scene, 32, m.bandTop, 68, m.compTop + 448 - m.bandTop); assert.ok(ay, `${slug}: y axis`);
    assert.ok(hasText(ay, 'Height', 32, m.bandTop + 16) && hasText(ay, '1', m.plotX - 8, m.compTop + 4, 'end') && hasText(ay, '0.5', m.plotX - 8, m.compTop + 224, 'end') && hasText(ay, '0', m.plotX - 8, m.compTop + 444, 'end'), `${slug}: height ticks`);
    // the rule lines
    const rl = find(scene, 32, m.rules.y, 912, m.rules.h); assert.ok(rl, `${slug}: rules`);
    m.rules.lines.forEach((l, k) => assert.ok(hasText(rl, l, 32, m.rules.y + 11 + 14 * k), `${slug}: rule line ${k}`));
    assert.ok(textsOf(rl).map(r => r.text).join(' ').includes(BAND_NOTE), `${slug}: the bands are drawn at quarters and the position is the author's`);
    // the needs
    for (const n of m.needs) {
        if (n.evo === undefined) continue;
        const item = find(scene, n.box.x, n.box.y, 128, n.h); assert.ok(item, `${slug}: need ${n.title}`);
        n.lines.forEach((l, k) => assert.ok(hasText(item, l, n.cx, n.box.y + 6 + 12 + 15 * k, 'middle'), `${slug}: need text ${l}`));
        assert.equal(item.primitives.find(p => p.kind === 'path' || p.kind === 'rect').paint.fill, m.dark ? '#0a243c' : '#c8e0f2', `${slug}: need fill`);
    }
    // the components
    for (const cp of m.comps) {
        if (cp.evo === undefined) continue;
        const item = find(scene, cp.box.x, cp.box.y, cp.box.width, cp.box.height); assert.ok(item, `${slug}: component ${cp.title}`);
        const dot = item.primitives.find(p => p.kind === 'ellipse'); assert.ok(dot && near(dot.bounds.x, cp.cx - 6) && near(dot.bounds.y, cp.cy - 6) && near(dot.bounds.width, 12), `${slug}: circle of ${cp.title} at ${cp.cx},${cp.cy}`);
        cp.lines.forEach((l, k) => assert.ok(hasText(item, l, cp.tx, cp.top0 + 12 + 15 * k - 2, cp.onLeft ? 'end' : 'start'), `${slug}: label ${l}`));
    }
    // the dependencies and the movements
    for (const l of m.lines) assert.ok(hasPath(scene, (p, n) => n.length === 4 && /^M[^L]+L[^L]+$/.test(p.d) && near(n[0], l.p0[0], .02) && near(n[1], l.p0[1], .02) && near(n[2], l.p1[0], .02) && near(n[3], l.p1[1], .02) && ((p.paint['stroke-dasharray'] === '4 3') === l.d.cycle)), `${slug}: dependency line ${l.p0} to ${l.p1}`);
    for (const a of m.arrows) {
        if (a.long) assert.ok(hasPath(scene, (p, n) => n.length === 4 && near(n[0], a.A.cx + a.dir * 6, .02) && near(n[1], a.cy, .02) && near(n[2], a.tx - a.dir * 2, .02) && near(n[3], a.cy, .02) && p.paint['stroke-dasharray'] === '4 3'), `${slug}: movement line of ${a.A.title}`);
        assert.ok(hasPath(scene, (p, n) => /Z$/.test(p.d) && n.length === 6 && near(n[0], a.tx, .02) && near(n[1], a.cy, .02) && near(n[2], a.tx - a.dir * 8, .02) && near(n[3], a.cy - 4, .02) && near(n[4], a.tx - a.dir * 8, .02) && near(n[5], a.cy + 4, .02)), `${slug}: arrowhead of ${a.A.title}`);
    }
    // the table
    const hd = items(scene).find(i => textsOf(i).some(r => r.text === 'Elements' && near(r.x, 32) && near(r.y, m.heading.y + 14))); assert.ok(hd, `${slug}: heading Elements`);
    if (m.table) {
        const tb = find(scene, 32, m.table.y, 912, m.table.bottom - m.table.y); assert.ok(tb, `${slug}: table`);
        let x = 32; COLUMNS.forEach((h, k) => { assert.ok(hasText(tb, h, x + 6, m.table.y + 14 + 11 / 3), `${slug}: column ${h}`); x += WIDTHS[k]; });
        for (const row of m.table.rows) { let cx = 32; row.cells.forEach((_, k) => { row.ls[k].forEach((l, j) => { if (l) assert.ok(hasText(tb, l, cx + 6, row.y + 6 + 12 + 15 * j - 1), `${slug}: cell ${l}`); }); cx += WIDTHS[k]; }); }
    } else assert.ok(items(scene).some(i => textsOf(i).some(r => r.text === 'no needs or components')), `${slug}: no needs or components`);
    // the lists
    for (const s of m.sections) {
        const item = items(scene).find(i => textsOf(i).some(r => r.text === s.title && near(r.x, 32) && near(r.y, s.y + 15))); assert.ok(item, `${slug}: list ${s.title}`);
        near(item.bounds.height, s.h) || assert.fail(`${slug}: list ${s.title} height ${item.bounds.height} against ${s.h}`);
        let yy = s.y + 15 + 6; for (const w of s.wrapped) { w.forEach((t, k) => assert.ok(hasText(item, t, 44, yy + 11 + 14 * k), `${slug}: ${s.title} line ${t}`)); yy += 14 * w.length + 2; }
    }
}
test('the worked example of the chapter: heights 0.667 and 0.333, Cup at x = 776', () => {
    const m = model('wardley-worked');
    assert.equal(m.caption, '1 need, 3 components, 3 dependencies, 0 movements'); assert.equal(m.L, 2);
    const by = Object.fromEntries(m.comps.map(c => [c.title, c]));
    assert.deepEqual([by.Cup.height, by.Tea.height, by.Kettle.height], [667, 667, 333]); assert.equal(by.Cup.cx, 776); assert.equal(by.Tea.cx, 104 + 168); assert.equal(by.Kettle.cx, 104 + 756);
    assert.equal(m.compTop, 132 + 20 + 28); assert.equal(by.Cup.cy, 180 + Math.floor((333 * 440 + 500) / 1000)); assert.equal(by.Kettle.cy, 180 + Math.floor((667 * 440 + 500) / 1000));
    assert.ok(by.Kettle.onLeft === false && by.Cup.onLeft === false);
    checkCase('wardley-worked');
});
test('the depth rule: 1 - k / (L + 1), a half rounded up', () => {
    assert.deepEqual(model('wardley-depth').comps.map(c => c.height), [800, 600, 400, 200]);
    assert.deepEqual(model('wardley-depth-rounding').comps.map(c => c.height), [857, 714, 571, 429, 286, 143]);
    assert.deepEqual(model('wardley-longest').comps.map(c => [c.title, c.level]), [['Middle', 1], ['Deeper', 2], ['Shared', 3]]);
    assert.deepEqual(model('wardley-no-need-reaches').comps.map(c => [c.title, c.level]), [['Served', 1], ['Orphan', 1], ['Child', 2]]);
    for (const slug of ['wardley-depth', 'wardley-depth-rounding', 'wardley-longest', 'wardley-no-need-reaches', 'wardley-mixed', 'wardley-written-visibility']) checkCase(slug);
});
test('written visibility and worked-out heights share one axis, and a loop of dependencies is left out of the levels', () => {
    const w = model('wardley-written-visibility'); assert.deepEqual(w.comps.map(c => c.height), [1000, 500, 100, 0]);
    const mixed = model('wardley-mixed'); assert.deepEqual(mixed.comps.map(c => c.height), [400, 667, 333]);
    const cyc = model('wardley-cycle'); assert.deepEqual(cyc.comps.map(c => c.level), [1, 2, 3]); assert.deepEqual(cyc.deps.map(d => d.cycle), [false, false, false, true]);
    checkCase('wardley-cycle');
});
test('the full map: a caption of the counts, the dependency lines, the movement arrows, the table and the lists', () => {
    const m = model('wardley-full');
    assert.equal(m.caption, '2 needs, 7 components, 7 dependencies, 2 movements'); assert.equal(m.lines.length, 7); assert.equal(m.arrows.length, 2);
    checkCase('wardley-full');
});
test('evolution and visibility are exact: the quarters, decimals as text, positions at the edges and a label that would pass the edge', () => {
    const e = model('wardley-evolution-edges'); assert.deepEqual(e.comps.map(c => c.cx), [104, 104 + 210, 104 + 420, 104 + 630, 104 + 840]); assert.ok(e.comps[4].onLeft && !e.comps[0].onLeft);
    const d = model('wardley-decimals'); assert.deepEqual(d.items.map(i => i.evoText), ['0.5', '0.123', '0.5', '0.5', '1']);
    assert.deepEqual(d.comps.map(c => c.cx), [104 + 103, 104 + 420, 104 + 420, 104 + 840]);
    for (const slug of ['wardley-evolution-edges', 'wardley-decimals', 'wardley-needs', 'wardley-need-wrap']) checkCase(slug);
    const n = model('wardley-needs'); assert.deepEqual(n.needs.map(x => x.cx), [104 + 64, 104 + 210, 104 + 420, 104 + 840 - 64]);
});
test('movements: forward, backward, short, the same target, twice, and the ones that are not read', () => {
    const m = model('wardley-movement'); assert.deepEqual(m.arrows.map(a => [a.A.title, a.dir, a.tx]), [['Forward', 1, 104 + 504], ['Backward', -1, 104 + 420], ['Short', 1, 104 + 437]]);
    assert.equal(model('wardley-movement-same').arrows.length, 1); assert.equal(model('wardley-movement-twice').moves.length, 1);
    assert.equal(model('wardley-movement-bad').moves.length, 0);
    for (const slug of ['wardley-movement', 'wardley-movement-same', 'wardley-movement-twice', 'wardley-movement-bad']) checkCase(slug);
});
test('what is not read or not drawn: missing or wrong numbers, kinds, links, repeats, limits, empty and minimal maps', () => {
    assert.equal(model('wardley-limit-needs').nn, 12); assert.equal(model('wardley-limit-components').nc, 60); assert.equal(model('wardley-limit-components').dropped.size, 1);
    assert.equal(model('wardley-evolution-bad').items.filter(i => i.evo === undefined).length, 5);
    assert.equal(model('wardley-dependency-bad').deps.length, 1); assert.equal(model('wardley-dependency-repeat').deps.length, 1);
    assert.equal(model('wardley-empty').caption, '0 needs, 0 components, 0 dependencies, 0 movements');
    for (const slug of ['wardley-evolution-missing', 'wardley-evolution-bad', 'wardley-visibility-bad', 'wardley-kind', 'wardley-outside', 'wardley-title', 'wardley-alone', 'wardley-same-place', 'wardley-dependency-bad', 'wardley-dependency-repeat', 'wardley-limit-needs', 'wardley-limit-components', 'wardley-empty', 'wardley-minimal', 'wardley-long', 'wardley-notes', 'wardley-notes-element', 'wardley-grid', 'wardley-dark']) checkCase(slug);
});
test('the text under the picture says what is not drawn and why', () => {
    const lines = slug => items(load(slug)).filter(i => textsOf(i).some(r => r.text === 'Not drawn')).flatMap(textsOf).map(r => r.text).join('\n');
    assert.match(lines('wardley-evolution-missing'), /no evolution written, so it has no place on the map/);
    assert.match(lines('wardley-evolution-bad'), /evolution 1\.5 is not read/); assert.match(lines('wardley-evolution-bad'), /evolution half is not read/);
    assert.match(lines('wardley-kind'), /no kind written, so it is not read/); assert.match(lines('wardley-kind'), /kind service is not read/);
    assert.match(lines('wardley-dependency-bad'), /it ends at a need/); assert.match(lines('wardley-dependency-repeat'), /written twice/);
    assert.match(lines('wardley-movement-twice'), /written twice, the first is drawn/); assert.match(lines('wardley-movement-bad'), /target soon is not read/);
    assert.match(lines('wardley-limit-needs'), /over the limit of 12 needs/); assert.match(lines('wardley-limit-components'), /over the limit of 60 components/);
});
test('no recommendation, no stage and no judgement is drawn', () => {
    for (const slug of ['wardley-full', 'wardley-movement', 'wardley-evolution-edges', 'wardley-grid']) {
        const drawn = items(load(slug)).flatMap(textsOf).map(r => r.text).join('\n').replace(BAND_NOTE, '');
        for (const word of ['recommend', 'should', 'mature', 'maturity', 'gap', 'behind', 'ahead', 'best', 'winner', 'stage']) assert.ok(!new RegExp(`\\b${word}\\b`, 'i').test(drawn), `${slug}: no drawn text says ${word}`);
        // the only band words are the four headings, once each in the headings
        for (const band of BANDS) assert.equal(items(load(slug)).flatMap(textsOf).filter(r => r.text === band).length, 1, `${slug}: ${band} stands once`);
    }
});
test('the dark theme keeps the plot readable and the large case has no overlapping labels or boxes', () => {
    const d = load('wardley-dark'), light = load('wardley-full');
    const fill = scene => find(scene, 104, 132, 840, model('wardley-full').plotBottom - 132).primitives[0].paint.fill;
    assert.notEqual(fill(d), fill(light), 'the bands are repaired for the dark page');
    const m = model('wardley-grid');
    const boxes = [...m.needs.map(n => n.box), ...m.comps.map(c => c.box)];
    assert.ok(boxes.length === 46);
    for (let a = 0; a < boxes.length; a++) for (let b = a + 1; b < boxes.length; b++) { const p = boxes[a], q = boxes[b]; assert.ok(p.x + p.width <= q.x + .01 || q.x + q.width <= p.x + .01 || p.y + p.height <= q.y + .01 || q.y + q.height <= p.y + .01, `${a} overlaps ${b}`); }
});
