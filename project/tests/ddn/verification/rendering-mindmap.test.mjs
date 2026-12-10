import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

// Recomputes the worked examples of standard/presentation/rendering-mindmap.md from the conformance scenes (cards: the final bounds;
// branches: the path, which is drawn in final coordinates when the view's shift is zero).
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..');
const dir = path.join(root, 'standard/conformance/scenes');
const load = slug => JSON.parse(readFileSync(path.join(dir, readdirSync(dir).find(f => f.endsWith(`-${slug}.scene.json`))), 'utf8'));
const item = (scene, id, layer) => scene.items.find(i => i.target === 'conf::' + id && i.layer === layer);
const at = (scene, id) => { const b = item(scene, id, 'content').bounds; return [b.x, b.y]; };
const size = (scene, id) => { const b = item(scene, id, 'content').bounds; return [b.width, b.height]; };
const branch = (scene, id) => item(scene, id, 'relations').primitives.find(p => p.kind === 'path');

test('a topic is a card of 248 by 100', () => {
    assert.deepEqual(size(load('mm-root-only'), 'r'), [248, 100]);
});
test('one branch', () => {
    const s = load('mm-one-branch');
    assert.deepEqual([at(s, 'r'), at(s, 'a')], [[32, 64], [344, 64]]);
    assert.equal(branch(s, 'q1').d, 'M280,114C312,114 312,114 344,114');
});
test('two branches: right, then left', () => {
    const s = load('mm-two-branches');
    assert.deepEqual([at(s, 'r'), at(s, 'a'), at(s, 'b')], [[344, 64], [656, 64], [32, 64]]);
    assert.equal(branch(s, 'q1').d, 'M592,114C624,114 624,114 656,114');
    assert.equal(branch(s, 'q2').d, 'M344,114C312,114 312,114 280,114');
});
test('four branches share the edge of the root', () => {
    const s = load('mm-four-branches');
    assert.deepEqual([at(s, 'r'), at(s, 'a'), at(s, 'c')], [[344, 146], [656, 64], [656, 228]]);
    assert.equal(branch(s, 'q1').d, 'M592,179.333C624,179.333 624,114 656,114');
    assert.equal(branch(s, 'q3').d, 'M592,212.667C624,212.667 624,278 656,278');
});
test('sub-topics go to the side of their branch', () => {
    const s = load('mm-deep');
    assert.deepEqual([at(s, 'a'), at(s, 'a1'), at(s, 'a2'), at(s, 'b'), at(s, 'b1')], [[968, 146], [1280, 64], [1280, 228], [344, 146], [32, 146]]);
});
test('an authored side', () => {
    const s = load('mm-side-west');
    assert.deepEqual([at(s, 'r'), at(s, 'a'), at(s, 'b')], [[344, 146], [32, 64], [32, 228]]);
});
test('direction left reverses the alternation', () => {
    const s = load('mm-left');
    assert.deepEqual([at(s, 'a'), at(s, 'b')], [[32, 64], [656, 64]]);
});
test('three sub-topics share the right edge', () => {
    const s = load('mm-three-right');
    assert.deepEqual(['q2', 'q3', 'q4'].map(id => branch(s, id).d.match(/^M592,([\d.]+)/)[1]), ['253', '278', '303']);
});
test('own colour, width and dash', () => {
    const p = branch(load('mm-style'), 'q1');
    assert.deepEqual([p.paint.stroke, p.paint['stroke-width'], p.paint['stroke-dasharray']], ['#b91c1c', 4, '6 4']);
});
test('the defaults of the role assoc, and no caption on a branch', () => {
    const it = item(load('mm-title'), 'q1', 'relations');
    assert.deepEqual(it.primitives.map(p => p.kind), ['path']);
    assert.deepEqual([it.primitives[0].paint.stroke, it.primitives[0].paint['stroke-width']], ['#334155', 2]);
});
test('context is stacked below the map', () => {
    const s = load('mm-context');
    assert.deepEqual(at(s, 'x'), [32, 442]);
    assert.ok(branch(s, 'q9').d.endsWith('156,442'));
});
test('a context relation keeps its caption', () => {
    const it = item(load('mm-context-label'), 'q9', 'relations');
    assert.deepEqual(it.primitives.filter(p => p.kind === 'text').map(p => p.runs[0].text), ['billed by']);
});
test('a cycle has no outward side', () => {
    const s = load('mm-cycle');
    assert.equal(branch(s, 'q1').d, 'M280,97.333C312,97.333 312,114 344,114');
    assert.equal(branch(s, 'q3').d, 'M656,130.667C468,130.667 468,130.667 280,130.667');
});
test('a pinned topic keeps its place', () => {
    const s = load('mm-pinned');
    assert.deepEqual(at(s, 'a'), [600, 300]);
    assert.equal(branch(s, 'q1').d, 'M592,114C616,114 576,330 600,330');
});
