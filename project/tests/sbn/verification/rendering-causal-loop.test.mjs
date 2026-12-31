import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

// Recomputes the worked example of standard/presentation/rendering-causal-loop.md (case causal-reinforcing) and the loop table of the dense case. The model is written from the chapter, not from the code: the circle (section 5),
// the boxes (4), the curves, arrowheads and signs (6, 8), the marker of the loop (10) and the table (11) are worked out here with the numbers of the chapter, then looked for in the committed scene of the case.
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..');
const dir = path.join(root, 'standard/conformance/scenes');
const load = slug => JSON.parse(readFileSync(path.join(dir, readdirSync(dir).find(f => f.endsWith(`-${slug}.scene.json`))), 'utf8'));
const r2 = v => Math.round(v * 100) / 100;
const prims = scene => scene.items.flatMap(i => i.primitives);
const texts = scene => prims(scene).filter(p => p.kind === 'text').flatMap(p => p.runs);
const unit = (a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
// Section 4 and 5: three variables, one line each, so 140 by 40; R = max(220, ceil((hypot(140, 40) + 40) / (2 sin(pi / 3)))); M = 80.
const W = 140, H = 40, M = 80, n = 3, R = Math.max(220, Math.ceil((Math.hypot(W, H) + 40) / (2 * Math.sin(Math.PI / n))));
const cx = M + R + W / 2, cy = M + R + H / 2;
const centres = [0, 1, 2].map(i => { const a = -Math.PI / 2 + 2 * Math.PI * i / n; return [r2(cx + R * Math.cos(a)), r2(cy + R * Math.sin(a))]; });
const names = ['Customers', 'Word of mouth', 'New customers'];
const edgePoint = (c, toward) => { const dx = toward[0] - c[0], dy = toward[1] - c[1], t = Math.min(dx ? W / 2 / Math.abs(dx) : Infinity, dy ? H / 2 / Math.abs(dy) : Infinity); return [r2(c[0] + dx * t), r2(c[1] + dy * t)]; };
function link(a, z) {
    const A = centres[a], Z = centres[z], d = Math.hypot(Z[0] - A[0], Z[1] - A[1]), u = [(Z[0] - A[0]) / d, (Z[1] - A[1]) / d], right = [-u[1], u[0]];
    const q = [r2((A[0] + Z[0]) / 2 + 0.2 * d * right[0]), r2((A[1] + Z[1]) / 2 + 0.2 * d * right[1])], p0 = edgePoint(A, q), p1 = edgePoint(Z, q), e = unit(q, p1);
    const base = [p1[0] - 10 * e[0], p1[1] - 10 * e[1]];
    const head = `M${p1[0]},${p1[1]}L${r2(base[0] - 4 * e[1])},${r2(base[1] + 4 * e[0])}L${r2(base[0] + 4 * e[1])},${r2(base[1] - 4 * e[0])}Z`;
    let nx = -e[1], ny = e[0]; if (nx * (p0[0] - p1[0]) + ny * (p0[1] - p1[1]) > 0) { nx = -nx; ny = -ny; }
    return { d: `M${p0[0]},${p0[1]}Q${q[0]},${q[1]} ${p1[0]},${p1[1]}`, head, sign: [r2(p1[0] - 26 * e[0] + 13 * nx), r2(p1[1] - 26 * e[1] + 13 * ny)] };
}
test('the circle: R is 220 and the three variables stand at the top and at the lower right and lower left', () => {
    assert.equal(R, 220);
    assert.deepEqual(centres, [[370, 100], [560.53, 430], [179.47, 430]]);
});
test('the worked example: boxes, curves, arrowheads, signs, the marker and the table are where the chapter puts them', () => {
    const scene = load('causal-reinforcing'), all = prims(scene), runs = texts(scene), paths = all.filter(p => p.kind === 'path').map(p => p.d);
    names.forEach((name, i) => {
        const item = scene.items.find(it => it.bounds.x === r2(centres[i][0] - 70) && it.bounds.y === centres[i][1] - 20 && it.bounds.width === 140 && it.bounds.height === 40);
        assert.ok(item, name + ' box');
        const t = item.primitives.find(p => p.kind === 'text').runs[0];
        assert.equal(t.text, name); assert.equal(t.x, centres[i][0]); assert.equal(t.y, centres[i][1] - 17 / 2 + 13 - 1); assert.equal(t.style['text-anchor'], 'middle');
    });
    // The three links: 0 to 1, 1 to 2 and 2 to 0, all positive.
    for (const [a, z] of [[0, 1], [1, 2], [2, 0]]) {
        const l = link(a, z);
        assert.ok(paths.includes(l.d), 'curve ' + l.d); assert.ok(paths.includes(l.head), 'head ' + l.head);
        assert.ok(runs.some(r => r.text === '+' && r.x === l.sign[0] && r.y === r2(l.sign[1] + 6) && r.style['font-size'] === 20), 'sign of ' + l.d);
    }
    // The marker: the loop 0, 1, 2 is the first reinforcing loop; its centre is the mean of the three centres, (370, 320); the polygon runs with the clock (area >= 0).
    const m = [r2((centres[0][0] + centres[1][0] + centres[2][0]) / 3), r2((centres[0][1] + centres[1][1] + centres[2][1]) / 3)];
    assert.deepEqual(m, [370, 320]);
    const area = [0, 1, 2].reduce((t, i) => t + centres[i][0] * centres[(i + 1) % 3][1] - centres[(i + 1) % 3][0] * centres[i][1], 0);
    assert.ok(area >= 0);
    const circle = all.find(p => p.kind === 'ellipse' && p.bounds.x === m[0] - 14 && p.bounds.y === m[1] - 14 && p.bounds.width === 28);
    assert.ok(circle); assert.equal(circle.paint.stroke, '#337DB7');
    const a0 = -50 * Math.PI / 180, a1 = a0 + 280 * Math.PI / 180, pt = a => [r2(m[0] + 20 * Math.cos(a)), r2(m[1] + 20 * Math.sin(a))], s0 = pt(a0), s1 = pt(a1);
    assert.ok(paths.includes(`M${s0[0]},${s0[1]}A20,20 0 1 1 ${s1[0]},${s1[1]}`));
    assert.ok(runs.some(r => r.text === 'R1' && r.x === m[0] && r.y === m[1] + 4));
    // The table: the lowest thing drawn is the box bottom 450 (the signs and the curves are above it), so the heading stands at 490 and the table at 516; the row is the path joined by to.
    assert.ok(scene.items.some(it => it.bounds.x === 32 && it.bounds.y === 490), 'heading');
    assert.ok(runs.some(r => r.text === 'Loops' && r.x === 32 && r.y === 504));
    const row = runs.filter(r => r.x === 102 && r.y > 544 && r.y < 600).map(r => r.text).join(' ');
    assert.equal(row, 'Customers to Word of mouth to New customers to Customers');
    assert.ok(runs.some(r => r.text === 'reinforcing') && runs.some(r => r.text === '0' && r.style['text-anchor'] === 'end'));
    assert.ok(runs.some(r => r.text === '3 variables, 3 links, 1 loop (1 reinforcing, 0 balancing)'));
});
test('the dense case: twenty loops, only the first twelve are marked, and the names follow the order of the chapter', () => {
    const runs = texts(load('causal-dense')), names = runs.map(r => r.text).filter(t => /^[RB]\d+$/.test(t));
    // Each of the first twelve names stands twice (marker and table row); the others once (table row only).
    const count = name => names.filter(t => t === name).length;
    for (const k of ['R1', 'B1', 'R2', 'B2', 'R3', 'R4', 'B3', 'R5', 'B4', 'R6']) assert.equal(count(k), 2, k);
    for (const k of ['R7', 'B5']) assert.equal(count(k), 2, k);
    for (const k of ['R8', 'B6', 'R9', 'R10', 'B7', 'R11', 'B8', 'R12']) assert.equal(count(k), 1, k);
    assert.ok(runs.some(r => r.text === '4 variables, 12 links, 20 loops (12 reinforcing, 8 balancing)'));
});
test('the limit case: 84 loops exist, 64 are listed, and the line and the caption say so', () => {
    const runs = texts(load('causal-limit'));
    assert.ok(runs.some(r => r.text === 'more loops exist than are listed (limit 64)'));
    assert.ok(runs.some(r => /^5 variables, 20 links, 64 loops listed \(\d+ reinforcing, \d+ balancing\)$/.test(r.text)));
    assert.equal(runs.filter(r => /^[RB]\d+$/.test(r.text)).length, 64 + 12);
});
test('no loops: the list says so, without a table', () => {
    const runs = texts(load('causal-no-loops'));
    assert.ok(runs.some(r => r.text === 'no loops')); assert.ok(!runs.some(r => r.text === 'Negative links'));
    assert.ok(runs.some(r => r.text === '3 variables, 2 links, 0 loops (0 reinforcing, 0 balancing)'));
});
