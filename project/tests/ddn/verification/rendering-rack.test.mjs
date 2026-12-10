import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

// Recomputes the worked examples of standard/presentation/rendering-rack.md from the conformance scenes (final bounds).
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..');
const dir = path.join(root, 'standard/conformance/scenes');
const load = slug => JSON.parse(readFileSync(path.join(dir, readdirSync(dir).find(f => f.endsWith(`-${slug}.scene.json`))), 'utf8'));
const box = (scene, id, layer = 'content') => { const b = scene.items.find(i => i.target === 'conf::' + id && i.layer === layer).bounds; return [b.x, b.y, b.width, b.height]; };

test('a rack is 300 by 560 and its group frame is 30, 40, 30 larger', () => {
    const s = load('rack-empty');
    assert.deepEqual(box(s, 'rk'), [50, 104, 300, 560]);
    assert.deepEqual(box(s, 'rk', 'frames'), [20, 64, 360, 630]);
});
test('the scale has a line for every unit', () => {
    const s = load('rack-empty');
    const rack = s.items.find(i => i.target === 'conf::rk' && i.layer === 'content');
    const lines = rack.primitives.filter(p => p.kind === 'path' && p.paint.stroke === '#cbd5e1');
    assert.equal(lines.length, 4);
    assert.deepEqual(lines.map(p => p.d.match(/^M[\d.]+,([\d.]+)/)[1]), ['491.5', '359', '226.5', '94']);
    assert.deepEqual(rack.primitives.filter(p => p.kind === 'text').map(p => p.runs[0].text), ['1', '2', '3', '4', 'Rack A']);
});
test('a rack without units has 42', () => {
    const rack = load('rack-default').items.find(i => i.target === 'conf::rk' && i.layer === 'content');
    assert.equal(rack.primitives.filter(p => p.kind === 'path' && p.paint.stroke === '#cbd5e1').length, 42);
});
test('devices fill their unit', () => {
    const s = load('rack-two');
    assert.deepEqual(box(s, 's1'), [82, 531.5, 255, 132.5]);
    assert.deepEqual(box(s, 's2'), [82, 266.5, 255, 132.5]);
    assert.deepEqual(box(load('rack-top'), 's1'), [82, 134, 255, 132.5]);
});
test('a tall rack has thin units', () => {
    const b = box(load('rack-big'), 's1');
    assert.deepEqual([b[0], b[2]], [82, 255]);
    assert.ok(Math.abs(b[1] - 411.619) < 0.001 && Math.abs(b[3] - 12.619) < 0.001);
});
test('a device with no unit is an ordinary card below the rack', () => {
    const s = load('rack-no-unit');
    assert.deepEqual(box(s, 's1'), [76, 728, 248, 72]);
    assert.deepEqual(box(s, 'rk', 'frames'), [20, 64, 360, 766]);
});
test('a unit above the rack is drawn above it', () => {
    const s = load('rack-over');
    assert.deepEqual(box(s, 's1').slice(1, 2)[0] < box(s, 'rk')[1], true);
    assert.equal(box(s, 'rk')[1] - box(s, 's1')[1], 235);
});
