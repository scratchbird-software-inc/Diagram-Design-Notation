import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

// Recomputes the worked examples of standard/presentation/rendering-chen.md from the conformance scenes.
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..');
const dir = path.join(root, 'standard/conformance/scenes');
const load = slug => JSON.parse(readFileSync(path.join(dir, readdirSync(dir).find(f => f.endsWith(`-${slug}.scene.json`))), 'utf8'));
const item = (scene, id) => scene.items.find(i => i.target === 'conf::' + id);
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.0011, `${a} vs ${b}`);
const kinds = it => it.primitives.map(p => p.kind);

test('three attributes in a row under the entity', () => {
    const s = load('chen-entity'), e = item(s, 'e1'), [a1, a2, a3] = ['a1', 'a2', 'a3'].map(id => item(s, id));
    for (const a of [a1, a2, a3]) { assert.equal(a.bounds.width, 135); assert.equal(a.bounds.height, 48); near(a.bounds.y, e.bounds.y + e.bounds.height + 70); }
    near(a2.bounds.x - a1.bounds.x, 155); near(a3.bounds.x - a2.bounds.x, 155);
    near(a1.bounds.x - 10 + 465 / 2, e.bounds.x + e.bounds.width / 2);
});

test('key, derived, multivalued and partial-key attributes', () => {
    const s = load('chen-attribute-kinds');
    assert.equal(item(s, 'a1').primitives.find(p => p.kind === 'text').runs[0].style['text-decoration'], 'underline');
    assert.equal(item(s, 'a2').primitives.find(p => p.kind === 'ellipse').paint['stroke-dasharray'], '5 3');
    const multi = item(s, 'a3').primitives.filter(p => p.kind === 'ellipse');
    assert.equal(multi.length, 2);
    assert.deepEqual([multi[1].bounds.x - multi[0].bounds.x, multi[1].bounds.y - multi[0].bounds.y, multi[1].bounds.width, multi[1].bounds.height], [4, 4, 127, 40]);
    const partial = item(s, 'a4').primitives.filter(p => p.kind === 'path').at(-1);
    assert.equal(partial.paint['stroke-dasharray'], '4 3');
});

test('a composite attribute widens its row', () => {
    const s = load('chen-composite'), [a1, a2, a3, a4] = ['a1', 'a2', 'a3', 'a4'].map(id => item(s, id));
    near(a2.bounds.x - a1.bounds.x, 232.5);
    near(a3.bounds.y, a2.bounds.y + 48 + 70);
    near(a4.bounds.x - a3.bounds.x, 155);
    near(a3.bounds.x - 10 + 155, a2.bounds.x + 67.5);
});

test('a relationship is a diamond at the middle with cardinalities', () => {
    const s = load('chen-relationship'), r = item(s, 'r1'), e1 = item(s, 'e1'), e2 = item(s, 'e2');
    near(e2.bounds.x - e1.bounds.x, 600);
    const diamond = r.primitives.find(p => p.kind === 'path' && p.d.endsWith('Z'));
    assert.equal(diamond.d, 'M472,84.8L530,116.8L472,148.8L414,116.8Z');
    assert.deepEqual(r.primitives.filter(p => p.kind === 'text').map(p => p.runs[0].text), ['(0,many)', '(1,1)', 'places']);
});

test('identifying and weak draw a second outline', () => {
    const s = load('chen-identifying');
    assert.equal(item(s, 'r1').primitives.length, item(load('chen-relationship'), 'r1').primitives.length + 1);
    assert.equal(kinds(item(s, 'e2')).length, kinds(item(s, 'e1')).length + 1);
    assert.equal(item(load('chen-weak'), 'e1').primitives.length, item(load('chen-two-entities'), 'e1').primitives.length + 1);
});
