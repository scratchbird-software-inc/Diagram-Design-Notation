import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

// Recomputes the worked examples of standard/presentation/rendering-fishbone.md from the conformance scenes (primitives are before the shift).
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..');
const dir = path.join(root, 'standard/conformance/scenes');
const load = slug => JSON.parse(readFileSync(path.join(dir, readdirSync(dir).find(f => f.endsWith(`-${slug}.scene.json`))), 'utf8'));
const items = (scene, id) => scene.items.filter(i => i.target === 'conf::' + id);
const paths = it => it.primitives.filter(p => p.kind === 'path').map(p => p.d);
const bone = (scene, id) => paths(items(scene, id).find(i => i.layer === 'relations'))[0];
const text = (scene, id) => items(scene, id).find(i => i.layer === 'content').primitives.find(p => p.kind === 'text').runs[0];

test('one category above the spine', () => {
    const s = load('fish-one-category');
    assert.equal(bone(s, 'ef'), 'M40,360L482,360');
    assert.equal(bone(s, 'b0'), 'M260,100L390,360');
    assert.equal(bone(s, 'b1'), 'M40,186.667L303.333,186.667');
    assert.equal(bone(s, 'b2'), 'M40,273.333L346.667,273.333');
    assert.deepEqual([text(s, 'c1').x, text(s, 'c1').y], [260, 72]);
    assert.deepEqual([text(s, 'k1').x, text(s, 'k1').y], [40, 178.667]);
    assert.equal(items(s, 'ef').find(i => i.layer === 'content').primitives[0].bounds.x, 482);
});

test('a category below the spine', () => {
    const s = load('fish-two-categories');
    assert.equal(bone(s, 'b9'), 'M260,620L390,360');
    assert.deepEqual([text(s, 'c2').x, text(s, 'c2').y], [260, 654]);
});

test('a cause with causes of its own', () => {
    const s = load('fish-nested');
    assert.equal(bone(s, 'b1'), 'M40,165L344.8,165');
    assert.equal(bone(s, 'b2'), 'M68,230L199.3,230L231.8,165');
    assert.equal(bone(s, 'b3'), 'M68,295L199.3,295L264.3,165');
    assert.equal(items(s, 'ef').find(i => i.layer === 'content').primitives[0].bounds.x, 534.3);
});

test('a bone below the spine counts its rows in reverse', () => {
    const s = load('fish-nested-below');
    const ys = ['b1', 'b2', 'b3'].map(id => Number(bone(s, id).match(/^M[\d.]+,([\d.]+)/)[1]));
    assert.deepEqual(ys, [ys[0], ys[0] - 65, ys[0] - 130].map(v => Math.round(v * 1000) / 1000));
});

test('a caption is drawn only when it is made visible', () => {
    const s = load('fish-caption');
    const b = items(s, 'b1').find(i => i.layer === 'relations');
    assert.deepEqual(b.primitives.filter(p => p.kind === 'text').map(p => p.runs[0].text), ['often']);
    assert.equal(items(load('fish-one-category'), 'b1').find(i => i.layer === 'relations').primitives.filter(p => p.kind === 'text').length, 0);
});

test('no categories and no effect', () => {
    assert.equal(bone(load('fish-no-category'), 'ef'), 'M40,360L88,360');
    assert.equal(load('fish-no-effect').items.some(i => i.layer === 'relations'), false);
});
