// Connector router core on small synthetic layouts.
import test from 'node:test';
import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const output = process.env.DDN_BUILD_ROOT ?? resolve('.work/builds/ddn');
const {routeConnectors} = await import(pathToFileURL(resolve(output, 'ddn/packages/presentation/src/connector-router.js')));
const box = (x, y, width = 100, height = 60) => ({x, y, width, height});
const segments = route => route.slice(1).map((b, i) => [route[i], b]);
const turn = (p, q, r) => Math.sign((q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]));
const cross = ([a, b], [c, d]) => turn(a, b, c) * turn(a, b, d) < 0 && turn(c, d, a) * turn(c, d, b) < 0;
const crossings = (r1, r2) => segments(r1).reduce((n, s) => n + segments(r2).filter(t => cross(s, t)).length, 0);
const orthogonal = route => segments(route).every(([a, b]) => Math.abs(a[0] - b[0]) < .01 || Math.abs(a[1] - b[1]) < .01);
const throughBox = (route, b) => segments(route).some(([p, q]) => { for (let t = .05; t < 1; t += .05) { const x = p[0] + (q[0] - p[0]) * t, y = p[1] + (q[1] - p[1]) * t; if (x > b.x + .5 && x < b.x + b.width - .5 && y > b.y + .5 && y < b.y + b.height - .5) return true; } return false; });
function parallelGap(s, t) {
    const span = (u, v) => Math.min(Math.max(...u), Math.max(...v)) - Math.max(Math.min(...u), Math.min(...v));
    const h = ([a, b]) => Math.abs(a[1] - b[1]) < .5, v = ([a, b]) => Math.abs(a[0] - b[0]) < .5;
    if (h(s) && h(t) && span([s[0][0], s[1][0]], [t[0][0], t[1][0]]) > 4) return Math.abs(s[0][1] - t[0][1]);
    if (v(s) && v(t) && span([s[0][1], s[1][1]], [t[0][1], t[1][1]]) > 4) return Math.abs(s[0][0] - t[0][0]);
    return Infinity;
}

test('one connector between side-by-side boxes is a straight line from side to side', () => {
    const [r] = routeConnectors([box(0, 0), box(300, 0)], [{source: {box: 0}, target: {box: 1}}]);
    assert.deepEqual(r.points, [[100, 30], [300, 30]]);
    assert.equal(r.sourceSide, 'east'); assert.equal(r.targetSide, 'west');
});

test('a connector goes around a box in its way, orthogonally', () => {
    const boxes = [box(0, 0), box(200, 0), box(400, 0)];
    const [r] = routeConnectors(boxes, [{source: {box: 0}, target: {box: 2}}]);
    assert.ok(orthogonal(r.points));
    assert.ok(!throughBox(r.points, boxes[1]), JSON.stringify(r.points));
});

test('three connectors leaving one side are spread apart and do not cross', () => {
    const boxes = [box(200, 0, 200, 60), box(0, 300), box(250, 300), box(500, 300)];
    const routes = routeConnectors(boxes, [1, 2, 3].map(k => ({source: {box: 0}, target: {box: k}})));
    const starts = routes.map(r => r.source[0]);
    assert.equal(new Set(starts.map(Math.round)).size, 3, 'each has its own start: ' + starts);
    for (let a = 0; a < 3; a++) for (let b = a + 1; b < 3; b++) {
        assert.equal(crossings(routes[a].points, routes[b].points), 0);
        assert.ok(Math.min(...segments(routes[a].points).flatMap(s => segments(routes[b].points).map(t => parallelGap(s, t)))) >= 10);
    }
});

test('a connector takes the way around rather than cross another (the owner\'s water case)', () => {
    // Top: A (left) and P (right). Bottom row: R, F, L. P links to F and L downward; A's link to R must not cut them.
    const boxes = [box(0, 0), box(500, 0), box(0, 300), box(250, 300), box(500, 300)];
    const routes = routeConnectors(boxes, [
        {source: {box: 1}, target: {box: 3}}, {source: {box: 1}, target: {box: 4}},
        {source: {box: 1, point: [600, 30], side: 'east'}, target: {box: 2, point: [0, 330], side: 'west'}},
    ]);
    for (const other of routes.slice(0, 2)) assert.equal(crossings(routes[2].points, other.points), 0, JSON.stringify(routes[2].points));
    assert.deepEqual(routes[2].source, [600, 30], 'a fixed end stays put');
    assert.deepEqual(routes[2].target, [0, 330]);
});

test('routing is deterministic and bounded', () => {
    const boxes = [box(0, 0), box(300, 0), box(0, 200), box(300, 200)], cs = [{source: {box: 0}, target: {box: 3}}, {source: {box: 1}, target: {box: 2}}];
    assert.deepEqual(routeConnectors(boxes, cs), routeConnectors(boxes, cs));
    assert.equal(routeConnectors(boxes, cs, {maxGrid: 4}), undefined, 'over the grid budget, the caller falls back');
});

// Pinned routes for a dense layout (6 boxes, 20 connectors, about seven line ends on each box), taken from the router
// before side ordering and channel nudging compared candidate arrangements by the crossings of the moved lines only.
// That change must not alter any route: any difference here means a router change, not a speed change.
import {readFileSync} from 'node:fs';
test('a dense layout routes exactly as pinned (candidate arrangements are compared by the moved lines only)', () => {
    const golden = JSON.parse(readFileSync(new URL('./connector-router-dense.golden.json', import.meta.url), 'utf8'));
    assert.deepEqual(routeConnectors(golden.boxes, golden.conns), golden.routes);
});

// A larger pinned layout (16 boxes, 36 connectors) from the router before the path search looked only at the routed
// segments near each grid step. That change must not alter any route either.
test('a larger dense layout routes exactly as pinned (the path search tests only nearby routed segments)', () => {
    const golden = JSON.parse(readFileSync(new URL('./connector-router-dense2.golden.json', import.meta.url), 'utf8'));
    assert.deepEqual(routeConnectors(golden.boxes, golden.conns), golden.routes);
});
