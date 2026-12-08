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
