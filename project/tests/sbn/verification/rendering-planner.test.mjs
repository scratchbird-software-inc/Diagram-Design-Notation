import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';

// Recomputes the worked examples of standard/presentation/rendering-planner.md with the reference code.
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..');
const build = process.env.DDN_BUILD ?? path.join(root, '.work/builds/ddn');
const router = await import(pathToFileURL(path.join(build, 'ddn/packages/presentation/src/connector-router.js')));
const g = await import(pathToFileURL(path.join(build, 'ddn/packages/presentation/src/graph-common.js')));
const B = (x, y, width = 100, height = 50) => ({x, y, width, height});
const route = (boxes, connectors, options) => router.routeConnectors(boxes, connectors, options)?.map(r => r.points.map(p => p.map(v => Math.round(v * 100) / 100)));
const AB = {source: {box: 0}, target: {box: 1}};

test('a straight connector and an offset one', () => {
    assert.deepEqual(route([B(0, 0), B(300, 0)], [AB]), [[[100, 25], [300, 25]]]);
    assert.deepEqual(route([B(0, 0), B(300, 150)], [AB]), [[[100, 25], [200, 25], [200, 175], [300, 175]]]);
});

test('an obstacle in the way is passed over its grown edge', () => {
    assert.deepEqual(route([B(0, 0), B(300, 0), B(150, -10, 60, 70)], [AB]), [[[100, 25], [125, 25], [125, -40], [255, -40], [255, 25], [300, 25]]]);
});

test('connectors in one corridor are spread 16 apart, centred', () => {
    assert.deepEqual(route([B(0, 0), B(300, 0)], [AB, {source: {box: 1}, target: {box: 0}}]), [[[100, 17], [300, 17]], [[300, 33], [100, 33]]]);
    assert.deepEqual(route([B(0, 0), B(300, 0)], [AB, AB, AB]), [[[100, 9], [300, 9]], [[100, 25], [300, 25]], [[100, 41], [300, 41]]]);
});

test('a fixed end keeps its stub as its own segment', () => {
    assert.deepEqual(route([B(0, 0), B(300, 0)], [{source: {box: 0, point: [100, 10], side: 'east'}, target: {box: 1}}]), [[[100, 10], [114, 10], [114, 10], [200, 10], [200, 25], [300, 25]]]);
});

test('over the grid budget there is no plan', () => {
    assert.equal(router.routeConnectors([B(0, 0), B(300, 0)], [AB], {maxGrid: 4}), undefined);
});

test('connectors on one side of a diamond are spread by fractions', () => {
    const record = (id, role) => ({file: 'f', ref: {file: 'f', id}, record: {id, role, category: 'element'}});
    const node = (id, role, bounds, primitives = []) => { const definition = record(id, role); return {definition, item: {bounds, hitTargets: [{target: definition.ref, bounds}], primitives, transform: [1, 0, 0, 1, 0, 0]}}; };
    const D = {x: 200, y: 100, width: 88, height: 80};
    const diamond = [{kind: 'path', d: 'M244,100L288,140L244,180L200,140Z', paint: {fill: '#fff'}}];
    const nodes = [node('d', 'state.choice', D, diamond), node('a', 'state.state', B(200, 0, 100, 40)), node('b', 'state.state', B(200, 300, 100, 40))];
    const edge = (id, from, to) => ({definition: {file: 'f', ref: {file: 'f', id}, record: {id, role: 'transition', category: 'relation', endpoints: [{definition: {file: 'f', id: from}}, {definition: {file: 'f', id: to}}]}}, appearance: undefined, effective: {}, item: {primitives: []}});
    const plan = g.planRoutes([edge('e1', 'd', 'b'), edge('e2', 'b', 'd')], nodes, nodes.map(n => n.definition), 'uml.statemachine@1', {});
    const round = p => p.map(v => Math.round(v * 100) / 100);
    const byId = Object.fromEntries([...plan].map(([e, points]) => [e.definition.record.id, points]));
    assert.deepEqual(round(byId.e1[0]), [229.33, 166.67]);
    assert.deepEqual(round(byId.e2.at(-1)), [258.67, 166.67]);
});
