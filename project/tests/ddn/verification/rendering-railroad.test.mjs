import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';

// Recomputes the worked examples of standard/presentation/rendering-railroad.md.
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..');
const build = process.env.DDN_BUILD ?? path.join(root, '.work/builds/ddn');
const {parseRailroad} = await import(pathToFileURL(path.join(build, 'ddn/packages/profiles/src/railroad.js')));
const dir = path.join(root, 'standard/conformance/scenes');
const load = slug => JSON.parse(readFileSync(path.join(dir, readdirSync(dir).find(f => f.endsWith(`-${slug}.scene.json`))), 'utf8'));
const item = (scene, id) => scene.items.find(i => i.target === 'conf::' + id);
const paths = it => it.primitives.filter(p => p.kind === 'path').map(p => p.d);
const texts = it => it.primitives.filter(p => p.kind === 'text').map(p => [p.runs[0].text, p.runs[0].x, p.runs[0].y]);

test('the syntax text', () => {
    assert.deepEqual(parseRailroad("'+'"), {ok: true, node: {kind: 'terminal', text: '+'}});
    assert.deepEqual(parseRailroad('a b'), {ok: true, node: {kind: 'sequence', items: [{kind: 'rule', name: 'a'}, {kind: 'rule', name: 'b'}]}});
    assert.equal(parseRailroad('a | b').node.kind, 'choice');
    assert.equal(parseRailroad('a+').node.kind, 'oneOrMore');
    assert.equal(parseRailroad('(a)*').node.kind, 'zeroOrMore');
    assert.equal(parseRailroad('a?').node.kind, 'optional');
    assert.equal(parseRailroad('').node.kind, 'sequence');
    for (const [text, error] of [["'x", 'An unclosed quoted terminal'], ["''", 'An empty quoted terminal'], ['a $', 'Unexpected character "$"'], ['a |', undefined], ['(a', 'A ( is not closed'], ['| )', '")" is not expected here'], ['a )', '")" is not expected here'], ['*', '"*" cannot start an item']]) {
        const r = parseRailroad(text);
        if (error) assert.deepEqual([r.ok, r.error], [false, error], text);
    }
    assert.equal(parseRailroad('a |').ok, true);
});

test('a terminal', () => {
    const it = item(load('rr-terminal'), 'r1');
    assert.deepEqual(it.bounds, {x: 24, y: 64, width: 151.8, height: 36});
    assert.deepEqual(texts(it), [['plus', 24, 87], ['+', 139.9, 86]]);
    assert.deepEqual(paths(it).slice(0, 3), ['M104,74L104,90', 'M109,74L109,90', 'M109,82L124,82']);
});

test('a choice', () => {
    const it = item(load('rr-choice'), 'r1');
    assert.deepEqual(it.bounds, {x: 24, y: 64, width: 215.2, height: 108});
    assert.deepEqual(texts(it).map(t => t[2]), [87, 86, 122, 158]);
    assert.ok(paths(it).includes('M134,82L134,154'));
});

test('rules are stacked 28 apart and a syntax error is reported', () => {
    const s = load('rr-two-rules');
    assert.equal(item(s, 'r1').bounds.height, 96);
    assert.equal(item(s, 'r2').bounds.y, 188);
    const e = item(load('rr-error'), 'r1');
    assert.deepEqual(e.bounds, {x: 24, y: 64, width: 134, height: 32});
    assert.deepEqual(texts(e).at(-1), ['syntax error: A ( is not closed', 134, 96]);
});

test('a note stands to the right of the rules', () => {
    const s = load('rr-note');
    assert.deepEqual(item(s, 'n1').bounds, {x: 255.8, y: 64, width: 220, height: 80});
});
