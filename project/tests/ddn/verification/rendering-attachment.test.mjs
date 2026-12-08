import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';

// Recomputes the worked examples of standard/presentation/rendering-attachment.md with the reference code.
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..');
const build = process.env.DDN_BUILD ?? path.join(root, '.work/builds/ddn');
const g = await import(pathToFileURL(path.join(build, 'ddn/packages/presentation/src/graph-common.js')));
const node = (id, b, prims = []) => ({definition: {ref: {file: 'f', id}, record: {role: 'object'}}, item: {bounds: b, hitTargets: [{target: {file: 'f', id}, bounds: b}], primitives: prims, transform: [1, 0, 0, 1, 0, 0]}});
const edge = (route = {}) => ({definition: {file: 'f', record: {endpoints: [{}, {}]}}, appearance: {record: {route}}});
const A = node('a', {x: 0, y: 0, width: 100, height: 50});
const at = (route, from, other, shaped = false) => g.endpoint(edge(route), 0, from, other, [], shaped).map(v => Math.round(v * 100) / 100);
const ellipse = node('e', {x: 0, y: 0, width: 100, height: 50}, [{kind: 'ellipse', bounds: {x: 0, y: 0, width: 100, height: 50}, paint: {}}]);
const diamond = node('d', {x: 0, y: 0, width: 100, height: 50}, [{kind: 'path', d: 'M0,0', paint: {}}]);
const far = node('o', {x: 300, y: 100, width: 100, height: 50});

test('automatic attachment picks the facing side and the centre of an unshaped box', () => {
    assert.deepEqual(at({}, A, node('b', {x: 300, y: 0, width: 100, height: 50})), [100, 25]);
    assert.deepEqual(at({}, A, node('c', {x: 0, y: 200, width: 100, height: 50})), [50, 50]);
    assert.deepEqual(at({}, A, node('d2', {x: -300, y: 20, width: 100, height: 50})), [0, 25]);
});

test('an authored side and fraction are used, and the fraction is held to 0 to 1', () => {
    assert.deepEqual(at({source_side: 'north', source_fraction: 0.25}, A, node('b', {x: 300, y: 0, width: 100, height: 50})), [25, 0]);
    assert.deepEqual(at({source_side: 'east', source_fraction: 1.4}, A, node('b', {x: 300, y: 0, width: 100, height: 50})), [100, 50]);
});

test('on an ellipse the point stays on the curve; a shaped non-ellipse keeps the centre when automatic', () => {
    assert.deepEqual(at({source_side: 'east', source_fraction: 0.75}, ellipse, far, true), [93.3, 37.5]);
    assert.deepEqual(at({}, ellipse, far, true), [93.3, 37.5]);
    assert.deepEqual(at({}, diamond, far, true), [100, 25]);
    assert.deepEqual(at({source_side: 'east', source_fraction: 0.75}, diamond, far, true), [100, 37.5]);
});
