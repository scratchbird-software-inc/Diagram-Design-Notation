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
const diamond = node('d', {x: 0, y: 0, width: 100, height: 50}, [{kind: 'path', d: 'M50,0L100,25L50,50L0,25Z', paint: {fill: '#fff'}}]);
// A note: a body and a separate fold sub-path (the fold must not join the body).
const note = node('t', {x: 0, y: 0, width: 100, height: 50}, [{kind: 'path', d: 'M0,0H84L100,16V50H0Z M84,0V16H100', paint: {fill: '#fff'}}]);
const noOutline = node('n', {x: 0, y: 0, width: 100, height: 50}, [{kind: 'path', d: 'M0,0H100', paint: {fill: 'none'}}]);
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

test('on an ellipse the point stays on the curve; any other shape is followed along its outline', () => {
    assert.deepEqual(at({source_side: 'east', source_fraction: 0.75}, ellipse, far, true), [93.3, 37.5]);
    assert.deepEqual(at({}, ellipse, far, true), [93.3, 37.5]);
    // A diamond: the line at the fraction meets its edge, not the box (owner decision 2026-12-08: follow the outline). An automatic point stays at the middle of the side, on the outline.
    assert.deepEqual(at({source_side: 'east', source_fraction: 0.75}, diamond, far, true), [75, 37.5]);
    assert.deepEqual(at({source_side: 'east', source_fraction: 0.5}, diamond, far, true), [100, 25]);
    assert.deepEqual(at({}, diamond, far, true), [100, 25]);
    assert.deepEqual(at({source_side: 'north', source_fraction: 0.25}, diamond, far, true), [25, 12.5]);
    // A shaped element that draws no outline keeps the central anchor when automatic, and the box side otherwise.
    assert.deepEqual(at({}, noOutline, far, true), [100, 25]);
    assert.deepEqual(at({source_side: 'east', source_fraction: 0.75}, noOutline, far, true), [100, 37.5]);
});

test('a path with several sub-paths: each is its own outline', () => {
    assert.deepEqual(at({source_side: 'west', source_fraction: 0.5}, note, far, true), [0, 25]);
    assert.deepEqual(at({source_side: 'east', source_fraction: 0.5}, note, far, true), [100, 25]);
    assert.deepEqual(at({source_side: 'east', source_fraction: 0.1}, note, far, true), [89, 5]);
});
