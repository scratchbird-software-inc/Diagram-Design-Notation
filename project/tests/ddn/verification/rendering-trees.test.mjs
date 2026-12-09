import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

// Recomputes the worked examples of standard/presentation/rendering-trees.md from the conformance scenes.
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..');
const dir = path.join(root, 'standard/conformance/scenes');
const load = slug => JSON.parse(readFileSync(path.join(dir, readdirSync(dir).find(f => f.endsWith(`-${slug}.scene.json`))), 'utf8'));
const item = (scene, id, layer = 'content') => scene.items.findLast(i => i.target === 'conf::' + id && i.layer === layer);
const at = (scene, id) => [item(scene, id).bounds.x, item(scene, id).bounds.y];
const route = (scene, id) => item(scene, id, 'relations').primitives.find(p => p.kind === 'path').d;
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.1, `${a} vs ${b}`);

test('an organisation chart grows to the right with 64 between cards', () => {
    const s = load('tree-org');
    assert.deepEqual(at(s, 'a'), [32, 200]);
    assert.deepEqual(['b', 'c', 'd'].map(id => at(s, id)), [[344, 64], [344, 200], [344, 336]]);
    assert.equal(route(s, 'r1'), 'M156,200L156,172L468,172L468,136');
    const deep = load('tree-org-deep');
    assert.deepEqual([at(deep, 'd')[0], at(deep, 'b')[0]], [656, 344]);
    assert.deepEqual(at(load('tree-org-right'), 'b'), [344, 64]);
});

test('a work breakdown grows down, a tree event is 140 square', () => {
    const s = load('tree-wbs');
    assert.deepEqual(at(s, 'a'), [344, 64]);
    assert.deepEqual(['b', 'c', 'd'].map(id => at(s, id)[1]), [200, 200, 200]);
    assert.deepEqual([item(load('tree-fault'), 'e1').bounds.width, item(load('tree-fault'), 'e1').bounds.height], [140, 140]);
    assert.equal(item(load('tree-family'), 'u').bounds.width, 110);
});

test('a person has a dates compartment', () => {
    const texts = item(load('tree-family'), 'a').primitives.filter(p => p.kind === 'text').map(p => p.runs[0].text);
    assert.ok(texts.includes('1948 – 2019'), texts.join('|'));
});

test('an event model slice', () => {
    const s = load('em-slice');
    assert.deepEqual(['s', 'c', 'e'].map(id => item(s, id).bounds.y), [100, 204, 290]);
    // column 1 begins after column 0 (as wide as the event, 192.1) and the gap of 64
    near(item(s, 'v').bounds.x, item(s, 'e').bounds.x + 192.1 + 64);
    assert.equal(item(s, 'v').bounds.y, 204);
    assert.equal(route(s, 'r3'), 'M431.25,316L445.25,316L445.25,230L495.25,230');
    assert.equal(route(s, 'r1'), 'M335.225,170L335.225,204');
});

test('a forward arrow over a blocked row goes through the channel', () => {
    assert.equal(route(load('em-skip'), 'r3'), 'M369.2,135L383.2,135L383.2,70L577.2,70L577.2,135L627.2,135');
});

test('an automation is 36 wider and a note stands to the right', () => {
    assert.equal(item(load('em-automation'), 'a1').bounds.width, 168.9);
    const s = load('em-note');
    assert.deepEqual([item(s, 'n').bounds.width, item(s, 'n').bounds.height], [220, 60]);
    near(item(s, 'n').bounds.x, 419.2);
});
