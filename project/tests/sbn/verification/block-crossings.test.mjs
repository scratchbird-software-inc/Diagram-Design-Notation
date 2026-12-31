// Drawing fix item 4a: block diagrams order the connector slots on each side, and the lanes in each gap, for the
// fewest crossings. Owner's example: Orders → Message bus and Orders → Orders DB crossed below Orders.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const output = process.env.SBN_BUILD_ROOT ?? resolve('.work/builds/sbn');
const load = name => import(pathToFileURL(resolve(output, `sbn/packages/${name}/src/index.js`)));
const {createRuntime, createCompleteRuntimeOptions} = await load('runtime');
const {createCompletePresentationPack} = await load('presentation');
const {getProfile} = await load('profiles');
const source = text => ({entry: 'main.sbnd', files: [{id: 'main.sbnd', text, revision: '1', encoding: 'utf-8', writable: true}]});
async function scene(text, view) {
    const runtime = createRuntime(createCompleteRuntimeOptions());
    try {
        await runtime.open(source(text));
        const snapshot = runtime.snapshot(), definition = createCompletePresentationPack().registrations.projections.find(p => p.id === getProfile('block.grid@1').projection);
        const input = {snapshot, scope: {kind: 'view', target: {file: 'main.sbnd', id: view}}, resolvedProperties: {}, fontGeneration: 'f', styleGeneration: 's'};
        const requests = await definition.measure(input, {checkpoint: async () => {}});
        return (await definition.project(input, {revision: snapshot.revision, versions: snapshot.versions, fingerprint: snapshot.semanticFingerprint, fontGeneration: 'f', coverage: snapshot.coverage, measurements: Object.fromEntries(requests.map(r => [r.id, {width: r.text.length * 9}]))}, {checkpoint: async () => {}})).upsert;
    } finally { runtime.destroy(); }
}
const route = item => [...(item.primitives.find(p => p.kind === 'path')?.d ?? '').matchAll(/[ML]([-\d.]+),([-\d.]+)/g)].map(m => [+m[1], +m[2]]);
const turn = (p, q, r) => Math.sign((q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]));
const cross = (a, b, c, d) => turn(a, b, c) * turn(a, b, d) < 0 && turn(c, d, a) * turn(c, d, b) < 0;
const crossings = (r1, r2) => r1.slice(1).reduce((n, b, i) => n + r2.slice(1).filter((d, k) => cross(r1[i], b, r2[k], d)).length, 0);

test('the owner\'s example: the two connectors leaving the bottom of Orders do not cross', async () => {
    const items = await scene(readFileSync('website/examples/basics/122-block-grid.sbnd', 'utf8'), 'overview');
    const relations = items.filter(i => i.layer === 'relations' && route(i).length > 1);
    const byTarget = name => relations.find(i => (i.accessible?.label ?? '').includes(name) || JSON.stringify(i.primitives).includes(name));
    const bus = relations.find(i => JSON.stringify(i.primitives).includes('order events'));
    assert.ok(bus, 'the order events connector is drawn');
    let total = 0;
    for (let a = 0; a < relations.length; a++) for (let b = a + 1; b < relations.length; b++) total += crossings(route(relations[a]), route(relations[b]));
    assert.equal(total, 0, 'no two connectors in the example cross');
});

test('two connectors leaving the same side of a block are ordered so they do not cross', async () => {
    const text = `view grid as block.grid@1
    with
        id grid
        layout
            columns 3
    element A as object
    element B as object
    element C as object
    element D as object
    element E as object
    element F as object
    connect A to F : far
    connect A to D : near
`;
    const relations = (await scene(text, 'grid')).filter(i => i.layer === 'relations' && route(i).length > 1);
    assert.equal(relations.length, 2);
    assert.equal(crossings(route(relations[0]), route(relations[1])), 0);
});
