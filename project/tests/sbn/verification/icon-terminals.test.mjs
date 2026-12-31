import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import path from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..');
const build = process.env.DDN_BUILD ?? path.join(root, '.work/builds/ddn');
const {symbolTerminals, symbolTerminal, standaloneChoice} = await import(pathToFileURL(path.join(build, 'ddn/packages/presentation/src/symbol-presentation.js')));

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

test('a terminal named by the connector is used, and an unknown name falls back to the nearest', () => {
    const gate = entry('gate-and'), right = {item: {bounds: {x: 400, y: 60, width: 40, height: 40}, hitTargets: []}, definition: {ref: {file: 'f', id: 'o2'}}};
    assert.deepEqual(symbolTerminal(gate, right, '', 0.5, 'in2'), [102, 80]);   // the named input, though the output is nearer
    assert.deepEqual(symbolTerminal(gate, right, '', 0.5, 'nope'), [146, 74]);  // no such terminal: the nearest
    assert.deepEqual(symbolTerminal(gate, right, 'west', 0.5, 'out'), [146, 74]); // a name wins over a side
});

test('route.source_terminal and route.target_terminal are registered: a source that uses them verifies', async () => {
    const {createRuntime, createCompleteRuntimeOptions} = await import(pathToFileURL(path.join(build, 'ddn/packages/runtime/src/index.js')));
    const {sourceSet} = await import(pathToFileURL(path.join(root, 'project/tests/ddn/profiles/fixtures.mjs')));
    const text = `version ddn-next-1

element A as object
element B as object
connect A to B as assoc
    with
        id "wire"

view "V" as "ddn@1"
    use A
    use B
    use "wire"
        with
            route
                source_terminal out
                target_terminal in2
`;
    const runtime = createRuntime(createCompleteRuntimeOptions());
    const opened = await runtime.open(sourceSet(text));
    assert.ok(opened.snapshot, JSON.stringify(opened.diagnostics));
    assert.deepEqual(opened.diagnostics.filter(d => d.severity === 'error'), []);
    const routes = opened.snapshot.normalized.files[0].document.appearances.map(a => a.route).filter(Boolean);
    assert.deepEqual(routes.map(r => [r.source_terminal, r.target_terminal]), [['out', 'in2']]);
});

const keyed = key => ({standalone: {iconKey: key}, definition: {ref: {file: 'f', id: 'e'}}, item: {bounds: {x: 0, y: 0, width: 48, height: 48}, hitTargets: []}});

test('icons of the other packs have terminals, found by library and name (48 pixels: 2 per grid unit)', () => {
    const at = (key, id) => { const t = symbolTerminals(keyed(key)).find(x => x.id === id); return [...t.point, t.side]; };
    assert.deepEqual(at('pid-common@1:pump-centrifugal', 'suction'), [22, 5, 'north']);
    assert.deepEqual(at('pid-common@1:pump-centrifugal', 'discharge'), [43, 26, 'east']);
    assert.deepEqual(at('pid-common@1:valve-gate', 'in'), [8, 24, 'west']);
    assert.deepEqual(at('pid-common@1:valve-gate', 'out'), [40, 24, 'east']);
    assert.deepEqual(at('pid-common@1:vessel-vertical', 'bottom'), [24, 43.6, 'south']);
    assert.deepEqual(at('network-generic@1:load-balancer', 'out2'), [41.6, 37, 'east']);
    // An icon with no entry has no terminals, whatever its pack.
    assert.deepEqual(symbolTerminals(keyed('network-generic@1:router')), []);
    assert.deepEqual(symbolTerminals(keyed('presentation-devices@1:server')), []);
});

test('a standalone element drawn as a pack icon carries the icon key', () => {
    const choice = standaloneChoice({background: {image: 'asset'}}, {record: {metadata: {x_icon: {library: 'pid-common@1', icon: 'pump-centrifugal'}}}, file: 'f', ref: {file: 'f', id: 'e'}, owner: 'definition'});
    assert.equal(choice.iconKey, 'pid-common@1:pump-centrifugal');
    assert.equal(choice.electricalIcon, undefined);
    const electrical = standaloneChoice({background: {image: 'asset'}}, {record: {metadata: {x_icon: {library: 'electrical-common@1', icon: 'resistor'}}}, file: 'f', ref: {file: 'f', id: 'e'}, owner: 'definition'});
    assert.deepEqual([electrical.electricalIcon, electrical.iconKey], ['resistor', 'electrical-common@1:resistor']);
});

test('a diode and an LED name their terminals anode and cathode, the anode on the west where the triangle starts', () => {
    for (const icon of ['diode', 'led']) {
        const found = symbolTerminals(entry(icon));
        assert.deepEqual(found.map(t => [t.id, t.side]), [['anode', 'west'], ['cathode', 'east']], icon);
        const other = {item: {bounds: {x: 400, y: 60, width: 40, height: 40}, hitTargets: []}, definition: {ref: {file: 'f', id: 'o'}}};
        assert.deepEqual(symbolTerminal(entry(icon), other, '', 0.5, 'anode'), [102, 74], icon);
        assert.deepEqual(symbolTerminal(entry(icon), other, '', 0.5, 'cathode'), [146, 74], icon);
    }
    // a, b stay for the parts that are not polarised
    assert.deepEqual(symbolTerminals(entry('resistor')).map(t => t.id), ['a', 'b']);
});
