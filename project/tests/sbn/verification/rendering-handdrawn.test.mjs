import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

// Recomputes standard/presentation/rendering-handdrawn.md. The model below is written from the chapter and shares no code with the
// reference implementation: it takes the scene a view draws WITHOUT the hand-drawn look and applies the rules of the chapter to it,
// and the result must equal the scene the reference code draws WITH the look (the conformance cases whose names begin `hand-`).
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..');
const dir = path.join(root, 'standard/conformance/scenes');
const load = slug => JSON.parse(readFileSync(path.join(dir, readdirSync(dir).find(f => f.endsWith(`-${slug}.scene.json`))), 'utf8'));
const KAPPA = 0.5522847498;

// Section 2: the generator (mulberry32) and the unit number.
function raw(seed) {
    let a = seed >>> 0;
    return () => {
        a = (a + 0x6D2B79F5) | 0;
        let t = Math.imul(a ^ (a >>> 15), 1 | a);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return (t ^ (t >>> 14)) >>> 0;
    };
}
const generator = seed => { const next = raw(seed); return () => (next() >>> 21) / 1024 - 1; };
// Section 3: the seed of one primitive.
const primitiveSeed = (viewSeed, itemIndex, primitiveIndex) => (viewSeed + Math.imul(itemIndex + 1, 0x9E3779B1) + Math.imul(primitiveIndex + 1, 0x85EBCA6B)) >>> 0;
// Section 9: rounding, half up, no trailing zeros.
const round = v => { const r = Math.floor(v * 100 + 0.5) / 100; return r === 0 ? 0 : r; };

// Section 5: the shapes as subpaths. A subpath is {start, segments, closed}; a segment is {t: 'L'|'C'|'A', p, c1, c2, arc}.
function rectPath(b, paint) {
    const {x, y, width: w, height: h} = b;
    let rx = Number(paint.rx ?? paint.ry ?? 0), ry = Number(paint.ry ?? paint.rx ?? 0);
    rx = Math.min(rx, w / 2); ry = Math.min(ry, h / 2);
    if (!(rx > 0 && ry > 0)) return [{start: [x, y], closed: true, segments: [{t: 'L', p: [x + w, y]}, {t: 'L', p: [x + w, y + h]}, {t: 'L', p: [x, y + h]}, {t: 'L', p: [x, y]}]}];
    const K = KAPPA;
    return [{start: [x + rx, y], closed: true, segments: [
        {t: 'L', p: [x + w - rx, y]}, {t: 'C', c1: [x + w - rx + K * rx, y], c2: [x + w, y + ry - K * ry], p: [x + w, y + ry]},
        {t: 'L', p: [x + w, y + h - ry]}, {t: 'C', c1: [x + w, y + h - ry + K * ry], c2: [x + w - rx + K * rx, y + h], p: [x + w - rx, y + h]},
        {t: 'L', p: [x + rx, y + h]}, {t: 'C', c1: [x + rx - K * rx, y + h], c2: [x, y + h - ry + K * ry], p: [x, y + h - ry]},
        {t: 'L', p: [x, y + ry]}, {t: 'C', c1: [x, y + ry - K * ry], c2: [x + rx - K * rx, y], p: [x + rx, y]},
    ]}];
}
function ellipsePath(b) {
    const cx = b.x + b.width / 2, cy = b.y + b.height / 2, rx = b.width / 2, ry = b.height / 2, K = KAPPA;
    return [{start: [cx + rx, cy], closed: true, segments: [
        {t: 'C', c1: [cx + rx, cy + ry * K], c2: [cx + rx * K, cy + ry], p: [cx, cy + ry]},
        {t: 'C', c1: [cx - rx * K, cy + ry], c2: [cx - rx, cy + ry * K], p: [cx - rx, cy]},
        {t: 'C', c1: [cx - rx, cy - ry * K], c2: [cx - rx * K, cy - ry], p: [cx, cy - ry]},
        {t: 'C', c1: [cx + rx * K, cy - ry], c2: [cx + rx, cy - ry * K], p: [cx + rx, cy]},
    ]}];
}
// Section 4: a path string as absolute subpaths; undefined when it holds a command the chapter does not list.
function parsePath(d) {
    const tokens = d.match(/[A-Za-z]|[-+]?(?:\d*\.\d+|\d+\.?\d*)(?:[eE][-+]?\d+)?/g) ?? [];
    const out = []; let sub, cur = [0, 0], first = [0, 0], command = '', previous = '', lastControl, i = 0;
    const num = () => Number(tokens[i++]);
    const begin = () => { if (!sub) { sub = {start: [...cur], segments: [], closed: false}; out.push(sub); } };
    while (i < tokens.length) {
        if (/[A-Za-z]/.test(tokens[i])) command = tokens[i++];
        else if (command === 'M') command = 'L'; else if (command === 'm') command = 'l';
        const rel = command === command.toLowerCase(), C = command.toUpperCase(), ox = rel ? cur[0] : 0, oy = rel ? cur[1] : 0;
        if (C === 'Z') { if (sub) { if (!same(cur, first)) sub.segments.push({t: 'L', p: [...first]}); sub.closed = true; } cur = [...first]; sub = undefined; previous = 'Z'; continue; }
        if (C === 'M') { cur = [ox + num(), oy + num()]; first = [...cur]; sub = {start: [...cur], segments: [], closed: false}; out.push(sub); }
        else if (C === 'L') { begin(); cur = [ox + num(), oy + num()]; sub.segments.push({t: 'L', p: [...cur]}); }
        else if (C === 'H') { begin(); cur = [ox + num(), cur[1]]; sub.segments.push({t: 'L', p: [...cur]}); }
        else if (C === 'V') { begin(); cur = [cur[0], oy + num()]; sub.segments.push({t: 'L', p: [...cur]}); }
        else if (C === 'C' || C === 'S' || C === 'Q') {
            begin();
            let c1, c2, p;
            if (C === 'Q') {
                const q = [ox + num(), oy + num()]; p = [ox + num(), oy + num()];
                c1 = [cur[0] + 2 / 3 * (q[0] - cur[0]), cur[1] + 2 / 3 * (q[1] - cur[1])]; c2 = [p[0] + 2 / 3 * (q[0] - p[0]), p[1] + 2 / 3 * (q[1] - p[1])];
            } else {
                c1 = C === 'C' ? [ox + num(), oy + num()] : (previous === 'C' || previous === 'S') ? [2 * cur[0] - lastControl[0], 2 * cur[1] - lastControl[1]] : [...cur];
                c2 = [ox + num(), oy + num()]; p = [ox + num(), oy + num()];
            }
            sub.segments.push({t: 'C', c1, c2, p}); lastControl = c2; cur = p;
        }
        else if (C === 'A') { begin(); const arc = [num(), num(), num(), num(), num()]; cur = [ox + num(), oy + num()]; sub.segments.push({t: 'A', arc, p: [...cur]}); }
        else return undefined;
        previous = C;
    }
    return out.filter(s => s.segments.length);
}

const same = (a, b) => a[0] === b[0] && a[1] === b[1];
const dist = (a, b) => Math.sqrt((b[0] - a[0]) * (b[0] - a[0]) + (b[1] - a[1]) * (b[1] - a[1]));

/** Sections 6 to 8: one pass of the drawing over absolute subpaths with a seed; returns the path text. */
function pass(subpaths, seed, A, overshootLine) {
    const next = generator(seed);
    const pair = () => [next(), next()];
    if (overshootLine) {
        const s = subpaths[0], seg = s.segments[0], P = s.start, Q = seg.p, c = dist(P, Q);
        const o0 = (next() + 1) / 2 * A, o1 = (next() + 1) / 2 * A, t = [(Q[0] - P[0]) / c, (Q[1] - P[1]) / c];
        subpaths = [{start: [P[0] - t[0] * o0, P[1] - t[1] * o0], segments: [{t: 'L', p: [Q[0] + t[0] * o1, Q[1] + t[1] * o1]}]}];
    }
    let text = '';
    const n = v => String(round(v)), pt = p => n(p[0]) + ',' + n(p[1]);
    for (const s of subpaths) {
        // vertices: 0 is the start; a segment that ends on the start ends on vertex 0
        const ends = [], points = [s.start]; let count = 1;
        for (const seg of s.segments) { if (same(seg.p, s.start)) ends.push(0); else { ends.push(count++); points.push(seg.p); } }
        const chord = Array(count).fill(Infinity);
        s.segments.forEach((seg, k) => { const from = k ? ends[k - 1] : 0, c = dist(k ? s.segments[k - 1].p : s.start, seg.p); if (c > 0) { chord[from] = Math.min(chord[from], c); chord[ends[k]] = Math.min(chord[ends[k]], c); } });
        // draws, in order: start vertex; then for each segment its end vertex (unless on the start) and its own numbers
        const offset = Array(count), draws = [];
        const va = v => Math.min(0.6 * A, chord[v] / 4);
        const vertex = v => { const u = pair(); offset[v] = [u[0] * va(v), u[1] * va(v)]; };
        vertex(0);
        s.segments.forEach((seg, k) => {
            if (ends[k] !== 0) vertex(ends[k]);
            draws.push(seg.t === 'L' ? pair() : seg.t === 'C' ? [...pair(), ...pair()] : []);
        });
        const at = (p, v) => [p[0] + offset[v][0], p[1] + offset[v][1]];
        const start = at(s.start, 0); text += 'M' + pt(start);
        s.segments.forEach((seg, k) => {
            const from = k ? ends[k - 1] : 0, P0 = k ? s.segments[k - 1].p : s.start, P = at(P0, from), Q = at(seg.p, ends[k]), c = dist(P0, seg.p);
            if (seg.t === 'L') {
                if (c === 0) { text += 'L' + pt(Q); return; }
                const bow = Math.min(0.8 * A, c / 5), nx = -(seg.p[1] - P0[1]) / c, ny = (seg.p[0] - P0[0]) / c, [b1, b2] = draws[k];
                const c1 = [P[0] + (Q[0] - P[0]) / 3 + nx * b1 * bow, P[1] + (Q[1] - P[1]) / 3 + ny * b1 * bow];
                const c2 = [P[0] + 2 * (Q[0] - P[0]) / 3 + nx * b2 * bow, P[1] + 2 * (Q[1] - P[1]) / 3 + ny * b2 * bow];
                text += 'C' + pt(c1) + ' ' + pt(c2) + ' ' + pt(Q);
            } else if (seg.t === 'C') {
                const ca = c > 0 ? Math.min(0.6 * A, c / 4) : 0, [u1x, u1y, u2x, u2y] = draws[k];
                const c1 = [seg.c1[0] + offset[from][0] + u1x * ca, seg.c1[1] + offset[from][1] + u1y * ca];
                const c2 = [seg.c2[0] + offset[ends[k]][0] + u2x * ca, seg.c2[1] + offset[ends[k]][1] + u2y * ca];
                text += 'C' + pt(c1) + ' ' + pt(c2) + ' ' + pt(Q);
            } else text += 'A' + seg.arc[0] + ',' + seg.arc[1] + ' ' + seg.arc[2] + ' ' + seg.arc[3] + ',' + seg.arc[4] + ' ' + pt(Q);
        });
        if (s.closed) text += 'Z';
    }
    return text;
}

/** Section 1 and 3 to 9: one primitive, its index in its item, its item's index in the view, and the settings. Returns the primitives it becomes. */
function sketch(primitive, {layer, itemIndex, primitiveIndex, seed = 42, roughness = 1}) {
    if (layer === 'views' || primitive.kind === 'text' || primitive.kind === 'image' || !primitive.paint || primitive.paint['sbn-decoration'] !== undefined) return [primitive];
    const paint = primitive.paint, stroked = paint.stroke !== undefined && paint.stroke !== 'none' && paint['stroke-width'] !== 0;
    const filled = paint.fill !== undefined && paint.fill !== 'none';
    const R = Math.max(0, Math.min(3, Number(roughness)));
    if ((!stroked && !filled) || !(R > 0)) return [primitive];
    let subpaths = primitive.kind === 'rect' ? rectPath(primitive.bounds, paint) : primitive.kind === 'ellipse' ? ellipsePath(primitive.bounds) : parsePath(primitive.d);
    if (!subpaths?.length) return [primitive];
    const xs = [], ys = [];
    for (const s of subpaths) for (const p of [s.start, ...s.segments.flatMap(g => [g.c1, g.c2, g.p].filter(Boolean))]) { xs.push(p[0]); ys.push(p[1]); }
    const A = R * Math.min(2.5, Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)) / 50);
    const line = layer !== 'relations' && subpaths.length === 1 && subpaths[0].segments.length === 1 && subpaths[0].segments[0].t === 'L' && !same(subpaths[0].start, subpaths[0].segments[0].p) && !subpaths[0].closed && primitive.kind === 'path';
    const base = primitiveSeed(seed, itemIndex, primitiveIndex);
    const {rx, ry, ...rest} = paint;
    const common = {...rest, 'stroke-linejoin': 'round', ...(rest['stroke-dasharray'] === undefined ? {'stroke-linecap': 'round'} : {})};
    const out = [{kind: 'path', d: pass(subpaths, base, A, line), paint: common}];
    if (stroked) out.push({kind: 'path', d: pass(subpaths, (base ^ 0xA5A5A5A5) >>> 0, A, line), paint: {...common, fill: 'none'}});
    return out;
}

/** The whole scene: items of one view numbered in the order of the scene. */
function sketchScene(scene, settings = {}) {
    const counter = new Map();
    return {...scene, items: scene.items.map(item => {
        const index = counter.get(item.view) ?? 0; counter.set(item.view, index + 1);
        return {...item, primitives: item.primitives.flatMap((p, j) => sketch(p, {layer: item.layer, itemIndex: index, primitiveIndex: j, ...settings}))};
    })};
}

const rect = {kind: 'rect', bounds: {x: 0, y: 0, width: 150, height: 70}, paint: {fill: '#ffffff', stroke: '#475569', 'stroke-width': 1.2}};
const line = {kind: 'path', d: 'M0,0H100', paint: {fill: 'none', stroke: '#475569', 'stroke-width': 1.5}};
const ellipse = {kind: 'ellipse', bounds: {x: 0, y: 0, width: 120, height: 60}, paint: {fill: '#ffffff', stroke: '#475569', 'stroke-width': 1.2}};

test('the generator: the test vector of section 3 and the seeds of section 4', () => {
    const next = raw(42), r = [next(), next(), next(), next()];
    assert.deepEqual(r, [2581720956, 1925393290, 3661312704, 2876485805]);
    assert.deepEqual(r.map(v => (v >>> 21) / 1024 - 1), [0.2021484375, -0.103515625, 0.7041015625, 0.3388671875]);
    assert.equal(primitiveSeed(42, 0, 0), 606291014);
    assert.equal(primitiveSeed(42, 1, 0), 3260726775);
    assert.equal(primitiveSeed(42, 2, 3), 4065695465);
    assert.equal((primitiveSeed(42, 1, 0) ^ 0xA5A5A5A5) >>> 0, 1744771154);
    const unit = generator(3260726775), u = Array.from({length: 8}, unit);
    assert.deepEqual(u, [-0.6396484375, 0.19140625, -0.04296875, 0.6416015625, -0.8779296875, 0.451171875, 0.373046875, 0.0224609375]);
});

test('worked example: a rectangle 150 by 70 (item 1, primitive 0, seed 42, roughness 1)', () => {
    const [first, second] = sketch(rect, {layer: 'content', itemIndex: 1, primitiveIndex: 0});
    assert.equal(first.d, WORKED.rect[0]); assert.equal(second.d, WORKED.rect[1]);
    assert.equal(first.paint.fill, '#ffffff'); assert.equal(second.paint.fill, 'none');
});

test('worked example: a line of length 100 (item 1, primitive 0, seed 42, roughness 1)', () => {
    const [first, second] = sketch(line, {layer: 'content', itemIndex: 1, primitiveIndex: 0});
    assert.equal(first.d, WORKED.line[0]); assert.equal(second.d, WORKED.line[1]);
});

test('worked example: an ellipse 120 by 60 (item 1, primitive 0, seed 42, roughness 1)', () => {
    const [first, second] = sketch(ellipse, {layer: 'content', itemIndex: 1, primitiveIndex: 0});
    assert.equal(first.d, WORKED.ellipse[0]); assert.equal(second.d, WORKED.ellipse[1]);
});

test('what stays: text, images, the paper of the view, a decoration, roughness 0', () => {
    const text = {kind: 'text', runs: []};
    assert.deepEqual(sketch(text, {layer: 'content', itemIndex: 0, primitiveIndex: 0}), [text]);
    assert.deepEqual(sketch(rect, {layer: 'views', itemIndex: 0, primitiveIndex: 0}), [rect]);
    assert.deepEqual(sketch(rect, {layer: 'content', itemIndex: 0, primitiveIndex: 0, roughness: 0}), [rect]);
    const decoration = {...rect, paint: {...rect.paint, 'sbn-decoration': 'shadow'}};
    assert.deepEqual(sketch(decoration, {layer: 'content', itemIndex: 0, primitiveIndex: 0}), [decoration]);
});

test('relative commands, smooth curves and quadratics become absolute', () => {
    const a = parsePath('M10,10h20v30l-20,0z'), b = parsePath('M10,10H30V40L10,40Z');
    assert.deepEqual(a, b);
    const q = parsePath('M0,0Q30,0 30,30')[0].segments[0];
    assert.deepEqual([q.c1, q.c2, q.p].flat().map(round), [20, 0, 30, 10, 30, 30]);
});

// Section 11: the plain scene of a case has three decimals, so two numbers that differ by 0.011 or less are equal.
const closePaths = (a, b, what) => {
    assert.equal(a.replace(/[-+]?\d*\.?\d+/g, '#'), b.replace(/[-+]?\d*\.?\d+/g, '#'), `${what}: letters`);
    const x = a.match(/[-+]?\d*\.?\d+/g).map(Number), y = b.match(/[-+]?\d*\.?\d+/g).map(Number);
    x.forEach((v, k) => assert.ok(Math.abs(v - y[k]) <= 0.0111, `${what}: ${v} is not ${y[k]} in ${a}`));
};
// The cases: each `hand-*` scene must equal the model applied to its twin without the look.
const handCases = readdirSync(dir).filter(f => /^\d+-hand-/.test(f)).map(f => f.replace(/^\d+-/, '').replace(/\.scene\.json$/, ''));
test('the conformance cases exist', () => assert.ok(handCases.length >= 10, `${handCases.length} hand- cases`));
for (const slug of handCases) {
    const twin = 'handplain-' + slug.replace(/^hand-/, '');
    test(`the scene of ${slug} is the model applied to ${twin}`, () => {
        const text = readFileSync(path.join(root, 'standard/conformance/sbn', readdirSync(path.join(root, 'standard/conformance/sbn')).find(f => f.endsWith(`-${slug}.sbnd`))), 'utf8');
        const seed = /^\s+seed (\d+)$/m.exec(text)?.[1], roughness = /^\s+roughness ([\d.]+)$/m.exec(text)?.[1];
        const plain = load(twin), drawn = load(slug), expected = sketchScene(plain, {...(seed ? {seed: Number(seed)} : {}), ...(roughness ? {roughness: Number(roughness)} : {})});
        assert.equal(drawn.items.length, expected.items.length);
        drawn.items.forEach((item, i) => {
            const want = expected.items[i];
            assert.deepEqual(item.bounds, want.bounds); assert.deepEqual(item.transform, want.transform);
            assert.equal(item.primitives.length, want.primitives.length, `item ${i} primitives`);
            item.primitives.forEach((p, j) => {
                const w = want.primitives[j];
                assert.equal(p.kind, w.kind, `item ${i} primitive ${j}`);
                if (p.kind === 'path') closePaths(p.d, w.d, `item ${i} primitive ${j}`); else assert.deepEqual(p, w, `item ${i} primitive ${j}`);
                if (p.paint) assert.deepEqual(p.paint, w.paint, `item ${i} primitive ${j} paint`);
            });
        });
    });
}

// Section 10 of the chapter.
const WORKED = {
    rect: ['M-0.96,0.29C49.34,-1.24 99.64,1.64 149.94,0.96C148.56,23.99 151.52,47.01 150.56,70.03C100.17,69.33 49.77,69.73 -0.62,70.18C-0.41,46.88 0.96,23.58 -0.96,0.29Z',
        'M-0.67,0.17C49.88,-1.3 100.44,-1.25 150.99,0.98C150.41,24.26 152.11,47.54 150.95,70.81C100.83,71.93 50.7,72.42 0.57,71.04C0.51,47.42 1.02,23.79 -0.67,0.17Z'],
    line: ['M-0.41,0.77C33.1,1.29 66.62,0.65 100.14,0.54', 'M0.24,0.79C33.51,1.15 66.79,0.34 100.07,-1.18'],
    ellipse: ['M119.08,30.28C117.81,47.49 93.61,60.96 59.94,60.92C26.21,61.1 1.68,46.02 1.14,29.16C1.59,12.28 26,2.25 60.23,1.3C91.99,2.19 120.46,13.61 119.08,30.28Z',
        'M119.36,30.16C118.1,45.31 95,61.73 60.95,60.95C28.36,61.95 -0.34,44.7 0.41,29.17C-0.09,11.47 26.18,0.54 60.25,0.92C92.31,1.86 120.29,12.96 119.36,30.16Z'],
};
