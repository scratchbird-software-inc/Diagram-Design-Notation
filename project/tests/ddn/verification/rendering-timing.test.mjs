import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

// Recomputes the worked examples of standard/presentation/rendering-timing.md from the conformance scenes.
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..');
const dir = path.join(root, 'standard/conformance/scenes');
const load = slug => JSON.parse(readFileSync(path.join(dir, readdirSync(dir).find(f => f.endsWith(`-${slug}.scene.json`))), 'utf8'));
const item = (scene, id) => scene.items.find(i => i.target === 'conf::' + id);
const texts = it => it.primitives.filter(p => p.kind === 'text').map(p => ({text: p.runs[0].text, x: p.runs[0].x, y: p.runs[0].y}));
const paths = it => it.primitives.filter(p => p.kind === 'path').map(p => p.d);
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.0011, `${a} vs ${b}`);

test('bands are stacked 165 apart and 900 wide', () => {
    const s = load('timing-two');
    assert.deepEqual(item(s, 's1').bounds, {x: 25, y: 65, width: 900, height: 145});
    assert.deepEqual(item(s, 's2').bounds, {x: 25, y: 230, width: 900, height: 145});
});

test('the waveform and the state names of the first example', () => {
    const it = item(load('timing-two'), 's1');
    assert.ok(paths(it).includes('M170,97H510.909V132H920V167H920'));
    assert.ok(paths(it).includes('M170,183L920,183'));
    const names = texts(it).filter(t => t.x === 160);
    assert.deepEqual(names.map(t => [t.text, t.y]), [['red', 101], ['green', 136], ['amber', 171]]);
});

test('one state sits at the top; the axis starts below zero when a time is negative', () => {
    assert.equal(texts(item(load('timing-one-state'), 's1')).find(t => t.text === 'idle' && t.x === 160).y, 101);
    const n = item(load('timing-negative'), 's1');
    assert.ok(texts(n).some(t => t.text === '0' && t.x === 545));
});

test('a duration, a slew and a time constraint', () => {
    const d = item(load('timing-duration-slew'), 's1');
    const dur = texts(d).find(t => t.text === '{3..5}'), slew = texts(d).find(t => t.text === '2ns');
    near(dur.x, 170 + 20 / 60 * 750 + 10); assert.equal(dur.y, 144);
    near(slew.x, 170 + 750 + 10); assert.equal(slew.y, 117);
    assert.deepEqual(texts(item(load('timing-constraint'), 's1')).find(t => t.text === '{0..40}'), {text: '{0..40}', x: 170, y: 220});
});

test('a message at a time is a vertical line', () => {
    const s = load('timing-message');
    assert.deepEqual(item(s, 'r1').bounds, {x: 530, y: 100, width: 31, height: 195});
    assert.ok(paths(item(s, 'r1')).includes('M545,115L545,280'));
});

test('invalid states draw only the title and a notice', () => {
    const it = item(load('timing-invalid'), 's1');
    assert.deepEqual(texts(it).map(t => t.text), ['Bad', 'Incomplete timing states']);
    assert.deepEqual(paths(it), []);
});

test('a duration span is a line with end ticks and a label', () => {
    const it = item(load('timing-span'), 's1');
    assert.ok(paths(it).includes('M170,77L920,77'));
    assert.ok(paths(it).includes('M170,73L170,81') && paths(it).includes('M920,73L920,81'));
    assert.deepEqual(texts(it).find(t => t.text === 'cycle'), {text: 'cycle', x: 545, y: 70});
});
