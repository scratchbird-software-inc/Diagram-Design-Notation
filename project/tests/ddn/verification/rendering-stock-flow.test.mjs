import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';

// Recomputes the cases of standard/presentation/rendering-stock-flow.md. The model is written from the chapter, not from the code or from the shared modules: it takes the authored data of a case (the conformance cases
// themselves), finds the layers by its own depth-first walk (section 5), sizes and places the boxes, the clouds and the gaps (sections 4 and 6), works out the ports, the straight pipes and the pipes that go round
// (section 7), the valve and the tag, runs its own RK4 for the result table and the plots (rules: The derived values; section 9), then looks for the item, the path, the text and the numbers of the model in the committed scene of the case.
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..');
const dir = path.join(root, 'standard/conformance/scenes');
const load = slug => JSON.parse(readFileSync(path.join(dir, readdirSync(dir).find(f => f.endsWith(`-${slug}.scene.json`))), 'utf8'));
const cases = (await import(pathToFileURL(path.join(root, 'tooling/website/conformance-cases.mjs')))).default;
const caseOf = slug => cases.find(c => c.slug === slug);
const estimate = (text, size) => [...text].reduce((sum, ch) => sum + (/[^\u0000-ɏ]/u.test(ch) ? 1 : /[MW@#%]/.test(ch) ? .9 : /[il.,' :;]/.test(ch) ? .4 : .65) * size, 0) + 8;
const words = text => text.split(/\s+/).filter(Boolean);
function wrap(text, limit, size) {
    const lines = []; let current = '';
    for (const word of words(text)) { if (current && estimate(current + ' ' + word, size) > limit) { lines.push(current); current = word; } else current = current ? current + ' ' + word : word; }
    if (current) lines.push(current);
    return lines.length ? lines : [''];
}
const widest = (text, size) => Math.max(0, ...words(text).map(w => Math.ceil(estimate(w, size))));
const whole = (text, size) => Math.ceil(estimate(text, size));
const r2 = v => Math.round(v * 100) / 100;
const num = x => String(Number(x.toPrecision(6)));
const prims = scene => scene.items.flatMap(i => i.primitives);
const texts = scene => prims(scene).filter(p => p.kind === 'text').flatMap(p => p.runs);
const paths = scene => prims(scene).filter(p => p.kind === 'path').map(p => p.d);
const unit = (a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };

// An independent RK4 for a model whose stocks are given as initial values and whose right-hand side is a plain function of the time and the stock values.
function rk4(f, y0, h, n) {
    const ys = [y0]; let y = y0;
    for (let k = 0; k < n; k++) { const t = k * h, a = f(t, y), b = f(t + h / 2, y.map((v, j) => v + h / 2 * a[j])), c = f(t + h / 2, y.map((v, j) => v + h / 2 * b[j])), d = f(t + h, y.map((v, j) => v + h * c[j])); y = y.map((v, j) => v + h / 6 * (a[j] + 2 * b[j] + 2 * c[j] + d[j])); ys.push(y); }
    return ys;
}
// The plot steps and the table steps, written from the rules.
function plotSteps(n) { let k = 1; while (Math.floor(n / k) + 1 + (n % k ? 1 : 0) > 200) k++; const s = []; for (let i = 0; i <= n; i += k) s.push(i); if (s.at(-1) !== n) s.push(n); return s; }
function tableSteps(n, every) { const s = []; for (let i = 0; i <= n; i += every) s.push(i); if (s.at(-1) !== n) s.push(n); return s; }

// The layout of the diagram (sections 4 to 7) for a case: the pipes' nodes (stocks and clouds) and the flows between them.
function layout(c) {
    const x = e => e.def.metadata.x_stock;
    const nodes = c.elements.filter(e => e.role === 'object' && ['stock', 'cloud'].includes(x(e).kind)).map(e => ({ id: e.id, title: e.title ?? '', ...x(e) }));
    const index = new Map(nodes.map((n, i) => [n.id, i]));
    const flows = c.relations.filter(r => index.has(r.from) && index.has(r.to)).map(r => ({ id: r.id, from: index.get(r.from), to: index.get(r.to), ...x(r) }));
    // sizes
    for (const n of nodes) {
        if (n.kind === 'cloud') { n.w = Math.max(56, widest(n.title, 11) + 8); n.tl = n.title ? wrap(n.title, n.w - 8, 11) : []; n.h = 45 + (n.tl.length ? 4 + 14 * n.tl.length : 0); continue; }
        const title = n.title || '(no name)', value = n.initial === undefined ? '' : `initial ${num(Number(n.initial))}${n.unit ? ' ' + n.unit : ''}`, symbol = n.symbol && n.symbol !== n.title ? `symbol ${n.symbol}` : '';
        n.w = Math.max(140, widest(title, 13) + 16, widest(value, 12) + 16, widest(symbol, 11) + 16);
        n.tl = wrap(title, n.w - 16, 13); n.vl = value ? wrap(value, n.w - 16, 12) : []; n.sl = symbol ? wrap(symbol, n.w - 16, 11) : [];
        n.h = Math.max(56, 16 + 17 * n.tl.length + 15 * n.vl.length + 14 * n.sl.length);
    }
    // layers: depth-first walk in the order written, the flows that close a cycle are set aside, then the longest path
    const state = nodes.map(() => 0), finish = [], back = new Set();
    const walk = v => { state[v] = 1; flows.forEach((f, i) => { if (f.from !== v) return; if (state[f.to] === 1) back.add(i); else if (state[f.to] === 0) walk(f.to); }); state[v] = 2; finish.push(v); };
    nodes.forEach((_, v) => { if (state[v] === 0) walk(v); });
    const layer = nodes.map(() => 0);
    [...finish].reverse().forEach(v => flows.forEach((f, i) => { if (f.from === v && !back.has(i)) layer[f.to] = Math.max(layer[f.to], layer[v] + 1); }));
    const columns = Math.max(0, ...layer) + 1, direct = flows.map(f => layer[f.to] === layer[f.from] + 1);
    // gaps and channels
    const uses = Array(columns + 1).fill(0), channel = new Map();
    flows.forEach((f, i) => { if (direct[i]) return; for (const [tag, g] of [['out', layer[f.from] + 1], ['in', layer[f.to]]]) { channel.set(i + tag, uses[g]); uses[g]++; } });
    const gap = uses.map((u, g) => (g === 0 || g === columns ? 24 : 64) + 18 * u);
    const colW = Array.from({ length: columns }, (_, c) => Math.max(0, ...nodes.filter((_n, k) => layer[k] === c).map(n => n.w)));
    const gapX = [], colX = []; let cursor = 32;
    for (let g = 0; g <= columns; g++) { gapX.push(cursor); cursor += gap[g]; if (g < columns) { colX.push(cursor); cursor += colW[g]; } }
    let bottom = 84;
    for (let col = 0; col < columns; col++) { let y = 84; nodes.forEach((n, k) => { if (layer[k] !== col) return; n.x = r2(colX[col] + (colW[col] - n.w) / 2); n.y = y; y += n.h + 28; }); bottom = Math.max(bottom, y - 28); }
    for (const n of nodes) n.shape = n.kind === 'cloud' ? { x: n.x + (n.w - 56) / 2, y: n.y, w: 56, h: 45 } : { x: n.x, y: n.y, w: n.w, h: n.h };
    const laneBase = bottom + 24;
    const port = (k, i, side) => { const list = flows.map((f, j) => [f, j]).filter(([f]) => (side === 'right' ? f.from : f.to) === k).map(([, j]) => j), s = nodes[k].shape, m = list.length, j = list.indexOf(i) + 1; return [r2(side === 'right' ? s.x + s.w : s.x), r2(s.y + s.h * j / (m + 1))]; };
    let lane = 0;
    const pipes = flows.map((f, i) => {
        const p0 = port(f.from, i, 'right'), p1 = port(f.to, i, 'left');
        let pts, valve, dir;
        if (direct[i]) { pts = [p0, p1]; valve = [r2((p0[0] + p1[0]) / 2), r2((p0[1] + p1[1]) / 2)]; dir = unit(p0, p1); }
        else {
            const xe = r2(gapX[layer[f.from] + 1] + 18 * (channel.get(i + 'out') + 1)), xn = r2(gapX[layer[f.to]] + 18 * (channel.get(i + 'in') + 1)), ly = laneBase + 28 * lane++;
            pts = [p0, [xe, p0[1]], [xe, ly], [xn, ly], [xn, p1[1]], p1]; valve = [r2((xe + xn) / 2), ly]; dir = unit([xe, ly], [xn, ly]);
        }
        const d = unit(pts.at(-2), pts.at(-1)), end = pts.at(-1);
        const inner = [...pts.slice(0, -1), [r2(end[0] - 9 * d[0]), r2(end[1] - 9 * d[1])]];
        return { ...f, pts, valve, dir, route: 'M' + inner.map(q => `${q[0]},${q[1]}`).join('L'), end, d };
    });
    return { nodes, flows, layer, columns, direct, gapX, colX, gap, bottom, laneBase, pipes };
}

test('the layers: a chain has one column each, a flow back and a flow that skips a column go round, the order of the nodes is the order written', () => {
    const m = layout(caseOf('stock-worked'));
    assert.deepEqual(m.layer, [0, 1, 2]); assert.deepEqual(m.direct, [true, true]); assert.equal(m.columns, 3);
    const l = layout(caseOf('stock-lanes'));
    assert.deepEqual(l.layer, [0, 1, 2]); assert.deepEqual(l.direct, [true, true, false, false]);
    const c = layout(caseOf('stock-columns'));
    // Rain, River, Lake, Town supply, Farm supply: the clouds are in column 0, the Lake in 1, the two supplies in 2
    assert.deepEqual(c.layer, [0, 0, 1, 2, 2]);
    const g = layout(caseOf('stock-grid'));
    // the ring s1..s8 with a flow back from s8 to s1 and a chord s2 to s5: the back flow is set aside, the chord stays between layers 1 and 4
    assert.deepEqual(g.layer.slice(0, 8), [1, 2, 3, 4, 5, 6, 7, 8]); assert.equal(g.direct[g.flows.findIndex(f => f.id === 'back')], false);
});
test('the worked example: caption, boxes, clouds, the two straight pipes with their valves and tags, and the arrowheads are where the chapter puts them', () => {
    const scene = load('stock-worked'), m = layout(caseOf('stock-worked')), runs = texts(scene), all = paths(scene);
    const caption = 'simulated, RK4, step 0.5, horizon 10, 20 steps';
    assert.ok(scene.items.some(i => i.bounds.x === 32 && i.bounds.y === 64 && i.bounds.width === whole(caption, 13) + 16 && i.bounds.height === 28));
    assert.ok(runs.some(r => r.text === caption && r.x === 40 && r.y === 51));
    // the columns: gap 0 is 24 wide, the gaps between the columns 64, so the columns start at 56, 176 and 380; the stock is 140 wide and 56 high
    assert.deepEqual(m.colX, [56, 176, 380]);
    const [src, pop, snk] = m.nodes;
    assert.deepEqual([src.x, src.y, src.w, src.h], [56, 84, 56, 45]); assert.deepEqual([pop.x, pop.y, pop.w, pop.h], [176, 84, 140, 63]); assert.deepEqual([snk.x, snk.y, snk.w, snk.h], [380, 84, 56, 45]);
    assert.ok(scene.items.some(i => i.bounds.x === 176 && i.bounds.y === 116 && i.bounds.width === 140 && i.bounds.height === 63), 'the stock');
    assert.ok(runs.some(r => r.text === 'Rabbits' && r.x === 246 && r.y === 84 + 8 + 12 && r.style['font-weight'] === 700 && r.style['text-anchor'] === 'middle'));
    assert.ok(runs.some(r => r.text === 'initial 100' && r.x === 246 && r.y === 84 + 8 + 17 + 12 - 1) && runs.some(r => r.text === 'rabbits' && r.x === 246 && r.y === 84 + 8 + 17 + 15 + 12 - 1));
    // the pipes: ports at the heights of the shapes (the cloud is 45 high, the stock 56)
    assert.deepEqual(m.pipes[0].pts, [[112, 106.5], [176, 115.5]]); assert.deepEqual(m.pipes[1].pts, [[316, 115.5], [380, 106.5]]);
    for (const p of m.pipes) {
        assert.ok(all.includes(p.route), 'route ' + p.route);
        const base = [r2(p.end[0] - 10 * p.d[0]), r2(p.end[1] - 10 * p.d[1])];
        assert.ok(all.includes(`M${p.end[0]},${p.end[1]}L${r2(base[0] - 5 * p.d[1])},${r2(base[1] + 5 * p.d[0])}L${r2(base[0] + 5 * p.d[1])},${r2(base[1] - 5 * p.d[0])}Z`), 'arrowhead');
        // the valve: two triangles that meet at the middle of the pipe
        const v = p.valve, n = [p.dir[1], -p.dir[0]], at = (s, t) => `${r2(v[0] + s * p.dir[0] + t * n[0])},${r2(v[1] + s * p.dir[1] + t * n[1])}`;
        assert.ok(all.includes(`M${v[0]},${v[1]}L${at(8, 6)}L${at(8, -6)}Z`), 'valve right'); assert.ok(all.includes(`M${v[0]},${v[1]}L${at(-8, 6)}L${at(-8, -6)}Z`), 'valve left');
    }
    assert.deepEqual(m.pipes.map(p => p.valve), [[144, 111], [348, 111]]);
    // the tags F1 and F2: 20 from the valve on the side that points up
    for (const [i, p] of m.pipes.entries()) {
        const nrm = [p.dir[1], -p.dir[0]], up = nrm[1] > 0 ? [-nrm[0], -nrm[1]] : nrm, tag = [r2(p.valve[0] + 20 * up[0]), r2(p.valve[1] + 20 * up[1])];
        assert.ok(runs.some(r => r.text === `F${i + 1}` && r.x === tag[0] && r.y === r2(tag[1] + 4)), 'tag F' + (i + 1));
        assert.ok(prims(scene).some(q => q.kind === 'ellipse' && q.bounds.x === tag[0] - 11 && q.bounds.y === tag[1] - 11 && q.bounds.width === 22), 'tag circle');
    }
});
test('pipes that go round: the lanes and the channels of the lanes case are where the chapter puts them', () => {
    const scene = load('stock-lanes'), m = layout(caseOf('stock-lanes')), all = paths(scene);
    assert.deepEqual(m.gap, [42, 82, 82, 42]); assert.deepEqual(m.colX, [74, 296, 518]); assert.equal(m.bottom, 140); assert.equal(m.laneBase, 164);
    // f3 (back, from C to A) and f4 (from A to C, skipping B): the lanes are 164 and 192, the channels 18 from the left of their gaps
    assert.equal(m.pipes[2].route, 'M658,112L676,112L676,164L50,164L50,112L65,112');
    assert.equal(m.pipes[3].route, 'M214,121.33L232,121.33L232,192L454,192L454,121.33L509,121.33');
    for (const p of m.pipes) assert.ok(all.includes(p.route), p.route);
    // the valves of the pipes that go round are in the middle of their lanes
    assert.deepEqual([m.pipes[2].valve, m.pipes[3].valve], [[363, 164], [343, 192]]);
});
test('the numbers: the result table of the worked case is an independent RK4, and the plot is drawn through its points', () => {
    const scene = load('stock-worked'), runs = texts(scene), b = .4, d = .1, K = 500;
    const ys = rk4((t, y) => [b * y[0] * (1 - y[0] / K) - d * y[0]], [100], .5, 20);
    const want = [[0, '0', '100'], [5, '2.5', '163.114'], [10, '5', '232.398'], [15, '7.5', '290.732'], [20, '10', '329.84']];
    want.forEach(([k, t, v]) => { assert.equal(num(ys[k][0]), v); assert.ok(runs.some(r => r.text === String(k) && r.style['text-anchor'] === undefined), 'step ' + k); assert.ok(runs.some(r => r.text === t), 'time ' + t); assert.ok(runs.some(r => r.text === v && r.style['text-anchor'] === 'end'), 'value ' + v); });
    // the plot: 21 points (at most 200 so every step); the area is 248 by 100; min and max of the plotted values
    const col = ys.map(y => y[0]), min = Math.min(...col), max = Math.max(...col);
    assert.ok(runs.some(r => r.text === `value ${num(min)} to ${num(max)}` && r.style['font-size'] === 11));
    assert.ok(runs.some(r => r.text === 'time 0 to 10'));
    const panel = scene.items.find(i => i.primitives.some(q => q.kind === 'text' && q.runs.some(r => r.text === 'time 0 to 10')));
    const area = panel.primitives.find(q => q.kind === 'rect' && q.bounds.width === 248 && q.bounds.height === 100).bounds;
    const line = 'M' + col.map((v, k) => `${r2(area.x + (k * .5) / 10 * 248)},${r2(area.y + 100 - (v - min) / (max - min) * 100)}`).join('L');
    assert.ok(paths(scene).includes(line), 'the line of the plot');
});
test('the plots keep to 200 points: 1000 steps give every 6th step and the last (168 points), 10000 steps every 51st and the last (198)', () => {
    const count = slug => { const scene = load(slug), p = paths(scene).filter(d => /^M[\d.]+,[\d.]+(L[\d.]+,[\d.]+){20,}$/.test(d)); return p.map(d => d.split('L').length); };
    assert.deepEqual(plotSteps(1000).length, 168); assert.equal(plotSteps(1000)[1], 6); assert.equal(plotSteps(10000)[1], 51); assert.equal(plotSteps(10000).length, 198);
    assert.ok(count('stock-plot-sampled').includes(168), String(count('stock-plot-sampled')));
    assert.ok(count('stock-steps-limit').includes(198), String(count('stock-steps-limit')));
    // the table: every 100th step of 1000 is 11 rows; the default of 10000 steps is every 1000th, 11 rows
    assert.deepEqual(tableSteps(1000, 100), [0, 100, 200, 300, 400, 500, 600, 700, 800, 900, 1000]); assert.equal(tableSteps(10000, 1000).length, 11);
});
test('nothing is simulated when anything is missing or wrong: no table and no plot, the reasons are written, the structure is still drawn', () => {
    for (const slug of ['stock-option-steps', 'stock-option-whole', 'stock-option-step', 'stock-option-missing', 'stock-option-rows', 'stock-option-every', 'stock-initial-missing', 'stock-initial-bad', 'stock-value-missing', 'stock-expression-missing', 'stock-expression-bad', 'stock-expression-unknown', 'stock-cycle', 'stock-simulation-zero', 'stock-simulation-ln', 'stock-simulation-overflow', 'stock-empty']) {
        const scene = load(slug), runs = texts(scene).map(r => r.text);
        assert.ok(runs.includes('not simulated'), slug + ': caption'); assert.ok(runs.includes('Not simulated'), slug + ': the heading of the reasons');
        assert.ok(!runs.includes('Results'), slug + ': no table'); assert.ok(!runs.some(t => /^time 0 to/.test(t)), slug + ': no plot');
    }
    const zero = texts(load('stock-simulation-zero')).map(r => r.text).join('\n');
    assert.match(zero, /step 3 of 5 at time 3/);
    assert.ok(texts(load('stock-option-steps')).some(r => /10001 steps are more than the limit of 10000/.test(r.text)));
});
test('every authored text is drawn: what is not drawn as an element is listed with the fields written on it', () => {
    const runs = slug => texts(load(slug)).map(r => r.text).join('\n');
    assert.match(runs('stock-kind-missing'), /No kind written: Mystery \(value 3\)/); assert.match(runs('stock-kind-unknown'), /Tank \(kind written: tank\)/);
    assert.match(runs('stock-flow-ends'), /Flow not drawn \(cloud to cloud\)/); assert.match(runs('stock-flow-ends'), /\(rate 1\)/);
    assert.match(runs('stock-kind-unused'), /formula 2 \(not used by a stock\)/); assert.match(runs('stock-kind-unused'), /value 4 \(not used by an auxiliary\)/);
    assert.match(runs('stock-outside'), /Written as an element, not read as a flow: Births/);
    // the long case: the long rate, name, unit and note are all drawn, and the long title word widens its box
    const long = runs('stock-long');
    for (const t of ['Extraordinarilylongdamnamewithoutspaces', 'millions of cubic metres', 'Thaw inflow']) assert.ok(long.includes(t), t);
    assert.match(long, /Measured at the gauge below the spillway/); assert.match(long, /The inflow grows through the spring/);
});
test('nothing overlaps in the large case and the other wide cases: the boxes and circles, and the blocks under the picture, are pairwise apart', () => {
    for (const slug of ['stock-grid', 'stock-long', 'stock-full', 'stock-notes-element', 'stock-lanes', 'stock-columns']) {
        const scene = load(slug), items = scene.items.slice(1);
        // an item is a box or a circle (its first primitive is a rounded box path or an ellipse and it holds the title) or a block of the picture; pipes are excluded (they cross by nature)
        const blocks = items.filter(i => i.primitives.length && !(i.primitives[0].kind === 'path' && i.primitives[0].paint.stroke === '#94a3b8'));
        for (let a = 0; a < blocks.length; a++) for (let b = a + 1; b < blocks.length; b++) {
            const p = blocks[a].bounds, q = blocks[b].bounds, apart = p.x + p.width <= q.x + 1e-6 || q.x + q.width <= p.x + 1e-6 || p.y + p.height <= q.y + 1e-6 || q.y + q.height <= p.y + 1e-6;
            assert.ok(apart, `${slug}: ${JSON.stringify(p)} and ${JSON.stringify(q)}`);
        }
    }
});
test('the caption names the method with the step, the horizon and the number of steps', () => {
    assert.ok(texts(load('stock-exponential')).some(r => r.text === 'simulated, RK4, step 0.1, horizon 10, 100 steps'));
    assert.ok(texts(load('stock-decay')).some(r => r.text === 'simulated, RK4, step 0.25, horizon 10, 40 steps'));
});
