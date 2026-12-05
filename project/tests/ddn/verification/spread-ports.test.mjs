// Drawing fix item 4b: connectors sharing a side of a plain box are spread along it, ordered by where each is heading.
import test from 'node:test';
import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const output = process.env.DDN_BUILD_ROOT ?? resolve('.work/builds/ddn');
const load = name => import(pathToFileURL(resolve(output, `ddn/packages/${name}/src/index.js`)));
const {createRuntime, createCompleteRuntimeOptions} = await load('runtime');
const {createCompletePresentationPack} = await load('presentation');
const {getProfile} = await load('profiles');
const source = text => ({entry: 'main.ddn', files: [{id: 'main.ddn', text, revision: '1', encoding: 'utf-8', writable: true}]});
async function scene(text, profile, view) {
    const runtime = createRuntime(createCompleteRuntimeOptions());
    try {
        await runtime.open(source(text));
        const snapshot = runtime.snapshot(), definition = createCompletePresentationPack().registrations.projections.find(p => p.id === getProfile(profile).projection);
        const input = {snapshot, scope: {kind: 'view', target: {file: 'main.ddn', id: view}}, resolvedProperties: {}, fontGeneration: 'f', styleGeneration: 's'};
        const requests = await definition.measure(input, {checkpoint: async () => {}});
        return (await definition.project(input, {revision: snapshot.revision, versions: snapshot.versions, fingerprint: snapshot.semanticFingerprint, fontGeneration: 'f', coverage: snapshot.coverage, measurements: Object.fromEntries(requests.map(r => [r.id, {width: r.text.length * 9}]))}, {checkpoint: async () => {}})).upsert;
    } finally { runtime.destroy(); }
}
const route = item => [...(item.primitives.find(p => p.kind === 'path')?.d ?? '').matchAll(/[MLQ]([-\d.]+),([-\d.]+)/g)].map(m => [+m[1], +m[2]]);
const turn = (p, q, r) => Math.sign((q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]));
const cross = (a, b, c, d) => turn(a, b, c) * turn(a, b, d) < 0 && turn(c, d, a) * turn(c, d, b) < 0;
const crossings = (r1, r2) => r1.slice(1).reduce((n, b, i) => n + r2.slice(1).filter((d, k) => cross(r1[i], b, r2[k], d)).length, 0);

test('connectors meeting one side of a box get their own points and do not cross (crow\'s-foot gallery example)', async () => {
    const {readFileSync} = await import('node:fs');
    const text = readFileSync('website/examples/basics/37-crows-foot-erd.ddn', 'utf8').replace(/^version[^\n]*\n/, m => m);
    const items = await scene(text, 'erd.crowfoot@1', 'erd');
    const relations = items.filter(i => i.layer === 'relations' && route(i).length > 1);
    const purchase = items.find(i => i.layer !== 'relations' && JSON.stringify(i.primitives ?? []).includes('"Purchase"'));
    assert.ok(purchase, 'Purchase is drawn');
    const b = purchase.bounds, onTop = p => Math.abs(p[1] - b.y) < 2 && p[0] >= b.x - 1 && p[0] <= b.x + b.width + 1;
    const ends = relations.flatMap(r => { const pts = route(r); return [pts[0], pts.at(-1)]; }).filter(onTop);
    assert.ok(ends.length >= 3, 'three connectors meet the top of Purchase');
    assert.equal(new Set(ends.map(p => Math.round(p[0]))).size, ends.length, 'each has its own point');
    for (let a = 0; a < relations.length; a++) for (let c = a + 1; c < relations.length; c++) assert.equal(crossings(route(relations[a]), route(relations[c])), 0);
});
