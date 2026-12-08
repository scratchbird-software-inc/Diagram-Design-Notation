import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import path from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..');
const build = process.env.DDN_BUILD ?? path.join(root, '.work/builds/ddn');
const {symbolTerminals, symbolTerminal} = await import(pathToFileURL(path.join(build, 'ddn/packages/presentation/src/symbol-presentation.js')));

test('the generated terminal table is current with the data file', () => {
    const result = spawnSync(process.execPath, [path.join(root, 'tooling/website/build-icon-terminals.mjs'), '--check'], {encoding: 'utf8'});
    assert.equal(result.status, 0, result.stderr);
});

// The terminals that were written into the viewer before they became data (the same numbers, on the 24-unit grid).
const before = {
    ground: [[12, 4, 'north']],
    'gate-and': [[1, 9, 'west'], [1, 15, 'west'], [23, 12, 'east']],
    'gate-xor': [[1, 9, 'west'], [1, 15, 'west'], [23, 12, 'east']],
    'op-amp': [[1, 9, 'west'], [1, 15, 'west'], [23, 12, 'east']],
    'switch-no': [[1, 18, 'west'], [23, 18, 'east']],
    'transistor-npn': [[1, 12, 'west'], [18, 1, 'north'], [18, 23, 'south']],
    ...Object.fromEntries(['battery', 'fuse', 'resistor', 'capacitor', 'inductor', 'diode', 'led'].map(name => [name, [[1, 12, 'west'], [23, 12, 'east']]])),
};
const entry = icon => ({standalone: {electricalIcon: icon}, definition: {ref: {file: 'f', id: 'e'}}, item: {bounds: {x: 100, y: 50, width: 48, height: 48}, hitTargets: [{target: {file: 'f', id: 'e'}, bounds: {x: 100, y: 50, width: 48, height: 48}}]}});

test('moving the terminals into data did not move any terminal', () => {
    for (const [icon, list] of Object.entries(before)) {
        const found = symbolTerminals(entry(icon));
        assert.deepEqual(found.map(t => [t.point[0], t.point[1], t.side]), list.map(([x, y, side]) => [100 + 48 * x / 24, 50 + 48 * y / 24, side]), icon);
        assert.equal(new Set(found.map(t => t.id)).size, found.length, `${icon}: terminal ids are unique`);
    }
    assert.deepEqual(symbolTerminals(entry('no-such-icon')), []);
    assert.deepEqual(symbolTerminals({standalone: undefined, definition: {ref: {file: 'f', id: 'e'}}, item: {bounds: {x: 0, y: 0, width: 1, height: 1}, hitTargets: []}}), []);
});

test('the terminal nearest the other element is chosen, and a side limits the choice', () => {
    const gate = entry('gate-and'), left = {item: {bounds: {x: -300, y: 60, width: 40, height: 40}, hitTargets: []}, definition: {ref: {file: 'f', id: 'o'}}}, right = {item: {bounds: {x: 400, y: 60, width: 40, height: 40}, hitTargets: []}, definition: {ref: {file: 'f', id: 'o2'}}};
    assert.deepEqual(symbolTerminal(gate, right), [146, 74]);   // the output, on the east
    assert.deepEqual(symbolTerminal(gate, left), [102, 80]);    // of the two inputs, the one nearer the other element's height
    assert.deepEqual(symbolTerminal(gate, right, 'west', 0.1), [102, 68]);  // a named side limits the choice to its terminals
});
