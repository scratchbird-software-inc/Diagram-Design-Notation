// Drawing fix item, part 2: a branch label sits beside its own branch, not on the trunk it shares with a sibling.
import test from 'node:test';
import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const output = process.env.SBN_BUILD_ROOT ?? resolve('.work/builds/sbn');
const load = name => import(pathToFileURL(resolve(output, `sbn/packages/${name}/src/index.js`)));
const {createRuntime, createCompleteRuntimeOptions} = await load('runtime');
const {createCompletePresentationPack} = await load('presentation');
const {getProfile} = await load('profiles');
const source = text => ({entry: 'main.sbnd', files: [{id: 'main.sbnd', text, revision: '1', encoding: 'utf-8', writable: true}]});
async function scene(text, profile, view) {
    const runtime = createRuntime(createCompleteRuntimeOptions());
    try {
        await runtime.open(source(text));
        const snapshot = runtime.snapshot(), definition = createCompletePresentationPack().registrations.projections.find(p => p.id === getProfile(profile).projection);
        const input = {snapshot, scope: {kind: 'view', target: {file: 'main.sbnd', id: view}}, resolvedProperties: {}, fontGeneration: 'f', styleGeneration: 's'};
        const requests = await definition.measure(input, {checkpoint: async () => {}});
        return (await definition.project(input, {revision: snapshot.revision, versions: snapshot.versions, fingerprint: snapshot.semanticFingerprint, fontGeneration: 'f', coverage: snapshot.coverage, measurements: Object.fromEntries(requests.map(r => [r.id, {width: r.text.length * 9}]))}, {checkpoint: async () => {}})).upsert;
    } finally { runtime.destroy(); }
}
const route = item => [...(item.primitives.find(p => p.kind === 'path')?.d ?? '').matchAll(/[ML]([-\d.]+),([-\d.]+)/g)].map(m => [+m[1], +m[2]]);
const run = (item, text) => item.primitives.filter(p => p.kind === 'text').flatMap(p => p.runs).find(r => r.text === text);
const distance = (p, points) => Math.min(...points.slice(1).map((b, i) => {
    const a = points[i], dx = b[0] - a[0], dy = b[1] - a[1], l = dx * dx + dy * dy, t = l ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l)) : 0;
    return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy);
}));

test('yes and no labels sit beside their own branches when the branches share a trunk', async () => {
    const text = `view Checkout as flow.documented@2
    with
        id Checkout
    element A as flow.start : Start
    element C as flow.decision : In stock?
    element D as flow.io : Enter card
    element E as flow.storage : Orders DB
    element H as flow.end : End
    connect A to C as flow.next
    connect C to D as flow.next : yes
    connect C to E as flow.next : no
    connect D to H as flow.next
    connect E to H as flow.next
`;
    const items = await scene(text, 'flow.documented@2', 'Checkout');
    const yes = items.find(i => run(i, 'yes')), no = items.find(i => run(i, 'no'));
    assert.ok(yes && no);
    const own = (item, label) => { const r = run(item, label); return [r.x, r.y]; };
    // Compare against each branch's own part: its route after the first segment, which is the shared trunk.
    const branch = item => route(item).slice(1);
    for (const [item, other, label] of [[yes, no, 'yes'], [no, yes, 'no']])
        assert.ok(distance(own(item, label), branch(item)) < distance(own(item, label), branch(other)), `"${label}" is nearer its own branch than the other`);
});
