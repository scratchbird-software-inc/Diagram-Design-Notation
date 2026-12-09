import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';

// Recomputes the worked examples of standard/presentation/rendering-route-geometry.md with the reference code.
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..');
const build = process.env.DDN_BUILD ?? path.join(root, '.work/builds/ddn');
const g = await import(pathToFileURL(path.join(build, 'ddn/packages/presentation/src/graph-common.js')));
const tidy = d => d.replace(/-?\d+\.\d+/g, m => String(Math.round(Number(m) * 1000) / 1000));

test('orthogonal routes choose by blocked segments, then length, then the order of the candidates', () => {
    assert.deepEqual(g.orthogonalRoute([0, 0], [100, 60], []), [[0, 0], [100, 0], [100, 60]]);
    assert.deepEqual(g.orthogonalRoute([0, 0], [100, 0], [{x: 40, y: -10, width: 20, height: 20}]), [[0, 0], [0, -28], [100, -28], [100, 0]]);
});

test('rounded corners shrink to half of the shorter leg', () => {
    assert.equal(g.roundedRoute([[0, 0], [100, 0], [100, 100]], 10), 'M0,0L90,0Q100,0 100,10L100,100');
    assert.equal(g.roundedRoute([[0, 0], [100, 0], [100, 8]], 10), 'M0,0L96,0Q100,0 100,4L100,8');
    assert.equal(g.roundedRoute([[0, 0]], 10), '');
    assert.equal(g.roundedPoints([[0, 0], [100, 0], [100, 100]], 10).length, 11);
    assert.equal(g.cubicPoints([0, 0], [0, 50], [100, 50], [100, 100]).length, 33);
});

test('cleaning removes repeats and straight-through points but keeps a fold-back', () => {
    assert.deepEqual(g.cleanRoute([[0, 0], [0, 0], [50, 0], [100, 0], [100, 50], [100, 50]]), [[0, 0], [100, 0], [100, 50]]);
    assert.deepEqual(g.cleanRoute([[0, 0], [100, 0], [50, 0]]), [[0, 0], [100, 0], [50, 0]]);
});

test('route and box intersection', () => {
    const box = {x: 40, y: -10, width: 20, height: 20};
    assert.equal(g.routeIntersects([[0, 0], [100, 0]], box), true);
    assert.equal(g.routeIntersects([[0, 30], [100, 30]], box), false);
});

test('crossings: gap, bridge and square bridge, and a crossing near an end does not count', () => {
    const line = [[0, 0], [100, 0]], prior = [[[50, -20], [50, 20]]];
    assert.equal(tidy(g.crossingRoute(line, prior, 'gap')), 'M0,0L44,0M56,0L100,0');
    assert.equal(tidy(g.crossingRoute(line, prior, 'none')), 'M0,0L44,0M56,0L100,0');
    assert.equal(tidy(g.crossingRoute(line, prior, 'bridge')), 'M0,0L44,0Q50,9 56,0L100,0');
    assert.equal(tidy(g.crossingRoute(line, prior, 'square_bridge')), 'M0,0L44,0L44,9L56,9L56,0L100,0');
    assert.equal(g.crossingRoute(line, [[[5, -20], [5, 20]]], 'gap'), 'M0,0L100,0');
});

// The route of one connector (section 6), from portRoute and portDirection of graph-common.
test('the route of a single connector', async () => {
    const {pathToFileURL: toUrl} = await import('node:url');
    const nodePath = (await import('node:path'));
    const root = nodePath.resolve(nodePath.dirname((await import('node:url')).fileURLToPath(import.meta.url)), '../../../..');
    const build = process.env.DDN_BUILD ?? nodePath.join(root, '.work/builds/ddn');
    const g = await import(toUrl(nodePath.join(build, 'ddn/packages/presentation/src/graph-common.js')));
    const node = (id, b) => ({definition: {ref: {file: 'f', id}, record: {role: 'object'}}, item: {bounds: b, hitTargets: [], primitives: [], transform: [1, 0, 0, 1, 0, 0]}});
    const B = (x, y, w = 100, h = 50) => ({x, y, width: w, height: h});
    const run = (from, to, a, b, sd, td, obstacles = [], parallel = 0, prior = []) => g.portRoute(a, b, from, to, sd, td, obstacles, 28, 16, 0, parallel, prior).map(p => p.map(v => Math.round(v * 100) / 100));
    const A = node('a', B(0, 0)), Bn = node('b', B(300, 0));
    assert.deepEqual(run(A, Bn, [100, 25], [300, 25], [1, 0], [-1, 0]), [[100, 25], [300, 25]]);
    assert.deepEqual(run(A, node('b', B(300, 150)), [100, 25], [300, 175], [1, 0], [-1, 0]), [[100, 25], [272, 25], [272, 175], [300, 175]]);
    assert.deepEqual(run(A, Bn, [100, 25], [300, 25], [1, 0], [-1, 0], [B(150, -10, 60, 70)]), [[100, 25], [128, 25], [128, -34], [272, -34], [272, 25], [300, 25]]);
    const P = node('p', B(150, 0));
    assert.deepEqual(run(P, node('c1', B(0, 150)), [200, 50], [50, 150], [0, 1], [0, -1]), [[200, 50], [200, 78], [50, 78], [50, 150]]);
    assert.deepEqual(run(P, node('c2', B(300, 150)), [200, 50], [350, 150], [0, 1], [0, -1]), [[200, 50], [200, 78], [350, 78], [350, 150]]);
    assert.deepEqual(run(A, Bn, [100, 25], [300, 25], [1, 0], [-1, 0], [], 1, [[[100, 25], [300, 25]]]), [[100, 25], [128, 25], [128, 73], [272, 73], [272, 25], [300, 25]]);
    assert.deepEqual(g.portDirection({appearance: {record: {route: {source_side: 'north'}}}}, 0, A, [50, 50]), [0, -1]);
    assert.deepEqual(g.portDirection({appearance: {record: {}}}, 0, A, [100, 10]), [1, 0]);
});
