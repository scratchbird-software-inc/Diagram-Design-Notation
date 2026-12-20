import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';

// Recomputes the worked example and the other cases of standard/presentation/rendering-spaghetti.md. The model is written from the chapter, not from the code: it reads the alternatives and their order
// (section 3), places the boxes and the plan (section 4), draws the steps with their offsets, cuts and arrowheads (section 5), sizes the legend and the table (section 6) and stacks the text and the caption
// (section 7), then compares every place, step, table cell and the caption with the committed scenes. The inputs are the conformance cases themselves (tooling/website/conformance-cases.mjs).
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..');
const dir = path.join(root, 'standard/conformance/scenes');
const load = slug => JSON.parse(readFileSync(path.join(dir, readdirSync(dir).find(f => f.endsWith(`-${slug}.scene.json`))), 'utf8'));
const cases = (await import(pathToFileURL(path.join(root, 'tooling/website/conformance-cases.mjs')))).default;
const near = (a, b, what) => assert.ok(Math.abs(a - b) < 0.011, `${what}: ${a} vs ${b}`);
const estimate = (text, size) => [...text].reduce((sum, ch) => sum + (/[^\u0000-ɏ]/u.test(ch) ? 1 : /[MW@#%]/.test(ch) ? .9 : /[il.,' :;]/.test(ch) ? .4 : .65) * size, 0) + 8;
const words = text => text.split(/\s+/).filter(Boolean);
function wrap(text, limit, size) {
    const lines = []; let current = '';
    for (const word of words(text)) { if (current && estimate(current + ' ' + word, size) > limit) { lines.push(current); current = word; } else current = current ? current + ' ' + word : word; }
    if (current) lines.push(current);
    return lines.length ? lines : [''];
};
const widest = (text, size) => Math.max(0, ...words(text).map(w => estimate(w, size)));
const COLOURS = ['#337DB7', '#34976E', '#AC6538', '#8259B1', '#967421', '#347D8E'], DASHES = [undefined, '8 5', '2 4', '10 4 2 4', '16 6', '10 4 2 4 2 4'];
const same = s => s.trim().toLowerCase().replace(/\s+/g, ' ');
const number = n => String(Math.round(n * 100) / 100);
const nums = d => d.match(/-?\d+(\.\d+)?/g).map(Number);

export function model(slug) {
    const c = cases.find(x => x.slug === slug), options = c.view?.projection?.options ?? {};
    const x_ = e => e.def?.metadata?.x_spag ?? {};
    // Section 1 and 3: the places, the steps, the alternatives.
    const objects = c.elements.filter(e => e.role === 'object'), isPlace = e => !x_(e).kind || x_(e).kind === 'place';
    const placeEls = objects.filter(isPlace), other = objects.filter(e => !isPlace(e));
    const spec = e => { const p = e.app?.position, z = e.app?.size, placed = typeof p?.x === 'number' && typeof p?.y === 'number'; return {id: e.id, title: (e.title ?? '').trim(), placed, x: placed ? p.x : 0, y: placed ? p.y : 0, w: z?.width > 0 ? z.width : 140, h: z?.height > 0 ? z.height : 56}; };
    const places = placeEls.map(spec), byId = new Map(places.map(p => [p.id, p]));
    const rawScale = options.spag_scale, scaleNum = typeof rawScale === 'number' ? rawScale : /^[+-]?(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?$/.test((rawScale ?? '').trim?.() ?? '') ? Number(rawScale) : NaN;
    const scale = Number.isFinite(scaleNum) && scaleNum > 0 ? scaleNum : undefined, unit = (options.spag_unit ?? '').trim();
    const steps = [], unread = [];
    c.relations.forEach((r, written) => {
        const k = r.def?.metadata?.x_spag ?? {}, a = byId.get(r.from), b = byId.get(r.to), title = id => (c.elements.find(e => e.id === id)?.title ?? '').trim();
        if (k.kind && k.kind !== 'step') { unread.push(`Step not read (kind ${k.kind}): ${title(r.from) || '-'} to ${title(r.to) || '-'}`); return; }
        if (!a || !b) { unread.push(`Step not read (an end is not a place): ${title(r.from) || '-'} to ${title(r.to) || '-'}`); return; }
        if (a === b) { unread.push(`Step not read (from a place to itself): ${a.title || '-'} to ${b.title || '-'}`); return; }
        steps.push({id: r.id, a, b, written, name: (k.path ?? '').trim(), order: Number.isInteger(k.order) ? k.order : undefined, note: (k.note ?? '').trim()});
    });
    const groups = new Map();
    for (const s of steps) { const g = groups.get(same(s.name)) ?? {name: s.name, items: []}; g.items.push(s); groups.set(same(s.name), g); }
    const alts = [...groups.values()].map(g => {
        const sorted = g.items.map((s, i) => ({s, key: s.order ?? i + 1, i})).sort((p, q) => p.key - q.key || p.i - q.i).map((x, i) => ({...x.s, n: i + 1}));
        const measured = sorted.filter(s => s.a.placed && s.b.placed), units = measured.reduce((t, s) => t + Math.hypot(s.a.x + s.a.w / 2 - s.b.x - s.b.w / 2, s.a.y + s.a.h / 2 - s.b.y - s.b.h / 2), 0);
        const miss = sorted.length - measured.length;
        let length = !measured.length ? 'not measured' : scale ? number(units * scale) + (unit ? ' ' + unit : '') : number(units) + ' drawing units (uncalibrated)';
        if (measured.length && miss) length += ` (${miss} ${miss === 1 ? 'step' : 'steps'} not measured)`;
        return {name: g.name, steps: sorted, places: new Set(sorted.flatMap(s => [s.a.id, s.b.id])).size, length};
    });
    // Section 4: the places and the plan.
    const placed = places.filter(p => p.placed), baseLeft = placed.length ? Math.min(...placed.map(p => p.x)) : 0, baseBottom = placed.length ? Math.max(...placed.map(p => p.y + p.h)) : 0;
    let fx = baseLeft; const at = new Map();
    for (const p of places) { if (p.placed) at.set(p.id, {x: p.x, y: p.y}); else { at.set(p.id, {x: fx, y: baseBottom + 40}); fx += p.w + 24; } }
    const drawn = new Map(places.map(p => {
        const a = at.get(p.id), cx = a.x + p.w / 2, cy = a.y + p.h / 2, w = Math.max(p.w, Math.ceil(widest(p.title, 12)) + 16), lines = p.title ? wrap(p.title, w - 16, 12) : [], h = Math.max(p.h, 16 + 15 * lines.length);
        return [p.id, {cx, cy, box: {x: cx - w / 2, y: cy - h / 2, width: w, height: h}, lines}];
    }));
    const boxes = [...drawn.values()].map(d => d.box);
    const minX = boxes.length ? Math.min(...boxes.map(b => b.x)) : 0, minY = boxes.length ? Math.min(...boxes.map(b => b.y)) : 0, maxX = boxes.length ? Math.max(...boxes.map(b => b.x + b.width)) : 0, maxY = boxes.length ? Math.max(...boxes.map(b => b.y + b.height)) : 0;
    const planW = Math.max(360, maxX - minX + 32), planH = Math.max(boxes.length ? 200 : 120, maxY - minY + 32);
    const lengthTexts = alts.map(a => a.length), altName = n => n || '(unnamed)';
    const nameW = Math.max(120, Math.ceil(Math.max(widest('Alternative', 11), ...alts.map(a => widest(altName(a.name), 12)))) + 12, Math.min(260, Math.ceil(Math.max(0, ...alts.map(a => estimate(altName(a.name), 12)))) + 12));
    const numW = (head, vals) => Math.max(56, Math.ceil(Math.max(estimate(head, 11), ...vals.map(v => estimate(v, 12)))) + 12);
    const colW = [nameW, numW('Steps', alts.map(a => String(a.steps.length))), numW('Places', alts.map(a => String(a.places))), numW('Length', lengthTexts)], tableW = colW.reduce((a, b) => a + b, 0);
    const limit = Math.max(Math.max(planW, tableW), 360), left = 32;
    let top = 64; const noteLines = (options.spag_note ?? '').trim() ? wrap(options.spag_note.trim(), limit, 12) : [];
    if (noteLines.length) top += 15 * noteLines.length + 8;
    const dx = left - (minX - 16), dy = top - (minY - 16);
    const shown = new Map(places.map(p => { const d = drawn.get(p.id); return [p.id, {cx: d.cx + dx, cy: d.cy + dy, box: {x: d.box.x + dx, y: d.box.y + dy, width: d.box.width, height: d.box.height}, lines: d.lines}]; }));
    // Section 5: the steps.
    const order = new Map(places.map((p, i) => [p.id, i])), pairKey = s => [order.get(s.a.id), order.get(s.b.id)].sort((x, y) => x - y).join('/');
    const flat = alts.flatMap((a, ai) => a.steps.map(s => ({...s, ai, alt: a}))), pairs = new Map();
    for (const s of flat.slice().sort((p, q) => p.written - q.written)) pairs.set(pairKey(s), [...(pairs.get(pairKey(s)) ?? []), s]);
    const through = (p, d, r) => { let lo = -Infinity, hi = Infinity; for (const [o, v, a, b] of [[p[0], d[0], r.x, r.x + r.width], [p[1], d[1], r.y, r.y + r.height]]) { if (Math.abs(v) < 1e-9) { if (o < a || o > b) return undefined; } else { const t1 = (a - o) / v, t2 = (b - o) / v; lo = Math.max(lo, Math.min(t1, t2)); hi = Math.min(hi, Math.max(t1, t2)); } } return lo <= hi ? [lo, hi] : undefined; };
    const drawnSteps = [], same_ = [];
    for (const s of flat) {
        const A = shown.get(s.a.id), B = shown.get(s.b.id), group = pairs.get(pairKey(s)), k = group.findIndex(g => g.id === s.id), m = group.length;
        const f = order.get(s.a.id) < order.get(s.b.id) ? A : B, sc = f === A ? B : A, span = Math.hypot(sc.cx - f.cx, sc.cy - f.cy);
        if (span === 0) { same_.push(`Step ${s.n} of ${altName(s.alt.name)} joins two places at the same position and is not drawn: ${s.a.title || '-'} to ${s.b.title || '-'}`); continue; }
        const nx = -(sc.cy - f.cy) / span, ny = (sc.cx - f.cx) / span, off = (k - (m - 1) / 2) * 20;
        const p0 = [A.cx + nx * off, A.cy + ny * off], p1 = [B.cx + nx * off, B.cy + ny * off], len = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]), d = [(p1[0] - p0[0]) / len, (p1[1] - p0[1]) / len];
        const grown = r => ({x: r.x - Math.abs(off), y: r.y - Math.abs(off), width: r.width + 2 * Math.abs(off), height: r.height + 2 * Math.abs(off)});
        const lv = through(p0, d, A.box) ?? through(p0, d, grown(A.box)), en = through(p0, d, B.box) ?? through(p0, d, grown(B.box));
        let t0 = lv ? Math.max(0, lv[1]) : 0, t1 = en ? Math.min(len, en[0]) : len;
        if (t1 - t0 < 20) { t0 = 0; t1 = len; }
        const tip = [p0[0] + d[0] * t1, p0[1] + d[1] * t1], base = [tip[0] - d[0] * 10, tip[1] - d[1] * 10], start = [p0[0] + d[0] * t0, p0[1] + d[1] * t0];
        drawnSteps.push({id: s.id, n: s.n, start, base, tip, c1: [base[0] - d[1] * 4, base[1] + d[0] * 4], c2: [base[0] + d[1] * 4, base[1] - d[0] * 4], mid: [(start[0] + tip[0]) / 2, (start[1] + tip[1]) / 2], colour: COLOURS[s.ai % 6], dash: DASHES[s.ai % 6]});
    }
    return {places, shown, alts, drawnSteps, planBox: {x: left, y: top, width: planW, height: planH}, colW, tableW, limit, lengthTexts, unread, same_, other, caption: `${places.length === 1 ? '1 place' : places.length + ' places'}, ${alts.length === 1 ? '1 alternative' : alts.length + ' alternatives'}, ${steps.length === 1 ? '1 step' : steps.length + ' steps'}`, noteLines, altName};
}

const textsOf = item => item.primitives.filter(p => p.kind === 'text').flatMap(p => p.runs);
function verifyCase(slug) {
    const m = model(slug), scene = load(slug), items = scene.items.slice(1), byTarget = new Map(items.map(i => [i.target.id ?? i.target, i]));
    const item = id => items.find(i => i.target?.id === 'conf::' + id || i.target === 'conf::' + id);
    // The places: box, centre and title lines.
    for (const p of m.places) {
        const it = item(p.id), s = m.shown.get(p.id);
        near(it.bounds.x, s.box.x, slug + ' ' + p.id + ' x'); near(it.bounds.y, s.box.y, slug + ' ' + p.id + ' y'); near(it.bounds.width, s.box.width, slug + ' w'); near(it.bounds.height, s.box.height, slug + ' h');
        const runs = textsOf(it); assert.deepEqual(runs.map(r => r.text), s.lines.filter(Boolean), slug + ' ' + p.id + ' lines');
        const first = s.cy - 15 * s.lines.length / 2 + 12 - 1; runs.forEach((r, j) => { near(r.x, s.cx, 'text x'); near(r.y, first + 15 * j, 'text y'); });
    }
    // The steps: line, arrowhead, circle, number, style.
    for (const st of m.drawnSteps) {
        const it = item(st.id), [line, head, ring, label] = it.primitives;
        const l = nums(line.d); [l[0], l[1], l[2], l[3]].forEach((v, i) => near(v, [st.start[0], st.start[1], st.base[0], st.base[1]][i], slug + ' ' + st.id + ' line'));
        const h = nums(head.d); [st.tip, st.c1, st.c2].flat().forEach((v, i) => near(h[i], v, slug + ' ' + st.id + ' head'));
        near(ring.bounds.x + 9, st.mid[0], 'ring x'); near(ring.bounds.y + 9, st.mid[1], 'ring y');
        assert.equal(label.runs[0].text, String(st.n)); near(label.runs[0].y, st.mid[1] + 3.5, 'number y');
        assert.equal(line.paint.stroke, st.colour); assert.equal(line.paint['stroke-dasharray'], st.dash); assert.equal(head.paint.fill, st.colour);
    }
    // The plan.
    const plan = items.find(i => i.primitives.length === 1 && i.bounds.width === m.planBox.width && i.bounds.height === m.planBox.height && i.bounds.x === 32);
    assert.ok(plan, slug + ' plan'); near(plan.bounds.y, m.planBox.y, 'plan y');
    // The table: header, rows, texts.
    const alltext = items.flatMap(textsOf).map(r => r.text);
    if (m.alts.length) {
        const table = items.find(i => textsOf(i)[0]?.text === 'Alternative');
        near(table.bounds.width, m.tableW, slug + ' table width');
        const tx = textsOf(table).map(r => r.text);
        m.alts.forEach((a, i) => { assert.ok(tx.includes(String(a.steps.length)), 'steps'); assert.ok(tx.includes(String(a.places)), 'places'); assert.ok(tx.includes(m.lengthTexts[i]), `${slug} length ${m.lengthTexts[i]}`); for (const l of wrap(m.altName(a.name), m.colW[0] - 12, 12)) assert.ok(tx.includes(l), 'name'); });
    }
    for (const u of m.unread) assert.ok(alltext.some(t => u.startsWith(t) || t.startsWith(u.slice(0, 20))), slug + ' ' + u);
    for (const o of m.other) assert.ok(alltext.some(t => t.includes(`Not a place, ${o.title || '-'}: kind ${o.x_spag?.kind ?? ''}`.slice(0, 14))), slug + ' other');
    // The caption.
    const cap = items.find(i => textsOf(i)[0]?.text === m.caption); assert.ok(cap, slug + ' caption ' + m.caption);
    near(cap.bounds.width, estimate(m.caption, 13) + 16, 'caption width'); near(cap.bounds.height, 28, 'caption height');
    return m;
}

test('spag-full: the places, the steps with their offsets and cuts, the table and the caption follow the chapter', () => {
    const m = verifyCase('spag-full');
    assert.equal(m.caption, '6 places, 2 alternatives, 11 steps');
    assert.deepEqual(m.lengthTexts, ['124.43 m', '53.47 m']);
    assert.deepEqual(m.alts.map(a => [a.steps.length, a.places]), [[7, 6], [4, 5]]);
    // The worked example of the chapter: the plan is 772 by 348 at (32, 87); Goods in is the box at (48, 363).
    assert.deepEqual([m.planBox.x, m.planBox.y, m.planBox.width, m.planBox.height], [32, 87, 772, 348]);
    const gi = m.shown.get('gi').box; assert.deepEqual([gi.x, gi.y, gi.width, gi.height], [48, 363, 140, 56]);
    const first = m.drawnSteps.find(s => s.id === 'c1'), proposed = m.drawnSteps.find(s => s.id === 'p1');
    near(Math.hypot(first.start[0] - proposed.start[0], first.start[1] - proposed.start[1]) > 0 ? 1 : 0, 1, 'offset');
});
test('spag-uncalibrated, scale cases and the unit: the lengths are in drawing units marked uncalibrated unless a usable scale is written', () => {
    assert.deepEqual(verifyCase('spag-uncalibrated').lengthTexts, ['2488.68 drawing units (uncalibrated)', '1069.49 drawing units (uncalibrated)']);
    for (const slug of ['spag-unit-no-scale', 'spag-scale-zero', 'spag-scale-negative', 'spag-scale-text']) assert.ok(verifyCase(slug).lengthTexts.every(t => t.endsWith('drawing units (uncalibrated)')), slug);
    assert.deepEqual(verifyCase('spag-scale-no-unit').lengthTexts, ['124.43', '53.47']);
    assert.deepEqual(verifyCase('spag-scale-as-text').lengthTexts, ['124.43 m', '53.47 m']);
});
test('spag-same-pair: four steps between two places are drawn 20 apart; the lines that miss a box are cut by the grown box', () => {
    const m = verifyCase('spag-same-pair');
    assert.equal(m.drawnSteps.length, 4);
    const ys = m.drawnSteps.map(s => s.start[1]).sort((a, b) => a - b);
    near(ys[1] - ys[0], 20, 'gap'); near(ys[2] - ys[1], 20, 'gap'); near(ys[3] - ys[2], 20, 'gap');
});
test('spag-no-position and spag-same-position: places with no position stand in a row and are not measured; two places at one centre draw no step', () => {
    const m = verifyCase('spag-no-position');
    assert.deepEqual(m.lengthTexts, ['19 m (2 steps not measured)', 'not measured']);
    const row = m.shown.get('c').box, row2 = m.shown.get('d').box; near(row2.x, row.x + row.width + 24, 'row gap'); assert.equal(row.y, row2.y);
    const same_ = verifyCase('spag-same-position');
    assert.equal(same_.same_.length, 1);
});
test('the other cases: kinds, orders, duplicates, long names, many places, four and seven alternatives, sizes, notes, empty and dark', () => {
    for (const slug of ['spag-kind-unknown', 'spag-order-fraction', 'spag-step-to-note', 'spag-step-self', 'spag-order-twice', 'spag-broken-path', 'spag-duplicate-places', 'spag-step-twice', 'spag-single-step', 'spag-unnamed', 'spag-no-steps', 'spag-long-names', 'spag-many-places', 'spag-four-alternatives', 'spag-seven-alternatives', 'spag-sizes', 'spag-notes', 'spag-dark']) verifyCase(slug);
    const seven = model('spag-seven-alternatives'); assert.equal(seven.drawnSteps[6].colour, seven.drawnSteps[0].colour); assert.equal(seven.drawnSteps[6].dash, seven.drawnSteps[0].dash);
    assert.equal(verifyCase('spag-order-fraction').alts[0].steps.map(s => s.id).join(), 's1,s2,s3');
    assert.equal(model('spag-unnamed').alts[0].name, ''); assert.equal(model('spag-unnamed').altName(''), '(unnamed)');
});
