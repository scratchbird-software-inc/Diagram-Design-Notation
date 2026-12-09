import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

// Recomputes the worked examples of standard/presentation/rendering-sequence.md from the conformance scenes.
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..');
const dir = path.join(root, 'standard/conformance/scenes');
const load = slug => JSON.parse(readFileSync(path.join(dir, readdirSync(dir).find(f => f.endsWith(`-${slug}.scene.json`))), 'utf8'));
// The scene is after the view's shift (section 1). The first participant's box is (45, 60) before it.
const frame = scene => { const p1 = scene.items.find(i => i.target === 'conf::p1'); return {dx: p1.bounds.x - 45, dy: p1.bounds.y - 60}; };
const at = (scene, id, n = 0) => { const {dx, dy} = frame(scene); const b = scene.items.filter(i => i.target === 'conf::' + id)[n].bounds; return {x: b.x - dx, y: b.y - dy, width: b.width, height: b.height}; };

test('the shift is 4 down, and 2 right when a fragment reaches 18 from the left', () => {
    assert.deepEqual(frame(load('seq-two')), {dx: 0, dy: 4});
    assert.deepEqual(frame(load('seq-fragment-alt')), {dx: 2, dy: 4});
});

test('participants and messages are at fixed formulas', () => {
    const s = load('seq-two');
    assert.deepEqual(at(s, 'p1'), {x: 45, y: 60, width: 180, height: 225});
    assert.deepEqual(at(s, 'p2'), {x: 290, y: 60, width: 180, height: 225});
    assert.deepEqual(at(s, 'm1'), {x: 123, y: 158, width: 269, height: 49});
    const t = load('seq-three');
    assert.equal(at(t, 'p3').x, 535);
    assert.deepEqual([1, 2, 3, 4].map(n => at(t, 'm' + n).y), [158, 223, 288, 353]);
    assert.equal(at(t, 'p1').height, 210 + 65 * 4 - 60 + 10);
});

test('a created and a deleted lifeline', () => {
    const s = load('seq-create-delete');
    assert.deepEqual(at(s, 'p2'), {x: 290, y: 140, width: 180, height: 170});
    assert.equal(at(s, 'm1').width, 179);
});

test('a self message, a lost and a found message', () => {
    assert.equal(at(load('seq-self'), 'm2').width, 94);
    const s = load('seq-lost-found');
    assert.equal(at(s, 'm1').width, 134);
    assert.equal(at(s, 'm2').x, 258);
});

test('fragments', () => {
    const alt = load('seq-fragment-alt');
    assert.deepEqual(at(alt, 'm1', 1), {x: 18, y: 143, width: 727, height: 195});
    const nested = load('seq-fragment-nested');
    assert.deepEqual(at(nested, 'm1', 1), {x: 26, y: 208, width: 466, height: 65});
    assert.deepEqual(at(nested, 'm1', 2), {x: 18, y: 143, width: 482, height: 130});
});
