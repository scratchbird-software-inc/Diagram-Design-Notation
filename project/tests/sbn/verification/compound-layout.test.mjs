// Compound layered layout (drawing fix part 3): a grouped flow keeps its direction through the groups.
import test from 'node:test';
import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const output = process.env.SBN_BUILD_ROOT ?? resolve('.work/builds/sbn');
import {readFileSync} from 'node:fs';
const {graphLayout} = await import(pathToFileURL(resolve(output, 'sbn/packages/presentation/src/graph-layouts.js')));
const load = name => import(pathToFileURL(resolve(output, `sbn/packages/${name}/src/index.js`)));
const {createRuntime, createCompleteRuntimeOptions} = await load('runtime');
const {createCompletePresentationPack} = await load('presentation');
const {getProfile} = await load('profiles');
const context = {checkpoint: async () => {}};
/** Element boxes of one gallery view, keyed by element id, projected as the website does. */
async function viewBoxes(entry, id, profile) {
    const initial = JSON.parse(readFileSync(`website/${entry}.js`, 'utf8').replace(/^window\.SBN_SITE_INITIAL=/, '').replace(/;\s*$/, ''));
    const runtime = createRuntime(createCompleteRuntimeOptions());
    try {
        await runtime.open(initial.sources);
        const snapshot = runtime.snapshot(), definition = createCompletePresentationPack().registrations.projections.find(p => p.id === getProfile(profile).projection);
        const input = {snapshot, scope: {kind: 'view', target: {file: entry, id}}, resolvedProperties: {}, fontGeneration: 'f', styleGeneration: 's'};
        const requests = await definition.measure(input, context);
        const items = (await definition.project(input, {revision: snapshot.revision, versions: snapshot.versions, fingerprint: snapshot.semanticFingerprint, fontGeneration: 'f', coverage: snapshot.coverage, measurements: Object.fromEntries(requests.map(r => [r.id, {width: r.text.length * 9}]))}, context)).upsert;
        return new Map(items.filter(i => i.layer !== 'relations' && i.target?.id).map(i => [i.target.id, i.bounds]));
    } finally { runtime.destroy(); }
}
const node = (id, group) => ({id, group, bounds: {x: 0, y: 0, width: 100, height: 40}});
const link = (from, to) => ({from, to});
const within = (inner, outer) => inner.x >= outer.x && inner.y >= outer.y && inner.x + inner.width <= outer.x + outer.width && inner.y + inner.height <= outer.y + outer.height;
const hull = boxes => { const x = Math.min(...boxes.map(b => b.x)), y = Math.min(...boxes.map(b => b.y)); return {x, y, width: Math.max(...boxes.map(b => b.x + b.width)) - x, height: Math.max(...boxes.map(b => b.y + b.height)) - y}; };

test('a left-to-right flow with one group in the middle keeps its rank order', () => {
    const nodes = [node('a', 'outside'), node('b', 'lane'), node('c', 'lane'), node('d', 'outside')];
    const at = graphLayout(nodes, [link('a', 'b'), link('b', 'c'), link('c', 'd')], {algorithm: 'layered', direction: 'right', compound: true});
    const xs = ['a', 'b', 'c', 'd'].map(id => at.get(id).x);
    assert.deepEqual([...xs].sort((p, q) => p - q), xs, 'x order follows the flow: ' + xs);
    assert.ok(new Set(xs).size === 4, 'each step has its own rank');
});

test('group members sit in their own band, and non-members stay outside it', () => {
    const nodes = [node('a', 'outside'), node('b', 'lane'), node('c', 'lane'), node('d', 'outside'), node('e', 'outside')];
    const at = graphLayout(nodes, [link('a', 'b'), link('b', 'c'), link('c', 'd'), link('a', 'e')], {algorithm: 'layered', direction: 'right', compound: true});
    const lane = hull(['b', 'c'].map(id => at.get(id)));
    for (const id of ['a', 'd', 'e']) assert.ok(!within(at.get(id), {...lane, x: lane.x - 1, width: lane.width + 2, y: lane.y - 1, height: lane.height + 2}) && (at.get(id).y + 40 <= lane.y || at.get(id).y >= lane.y + lane.height), id + ' stays outside the lane band');
});

test('a loop through two groups is broken at its back edge, not held at one rank', () => {
    // a -> b -> c -> d -> b (loop b..d spans two groups); a -> b also from a second root r.
    const nodes = [node('a', 'outside'), node('b', 'lane'), node('c', 'outside'), node('d', 'lane'), node('r', 'lane')];
    const at = graphLayout(nodes, [link('a', 'b'), link('r', 'b'), link('b', 'c'), link('c', 'd'), link('d', 'b')], {algorithm: 'layered', direction: 'right', compound: true});
    assert.ok(at.get('a').x < at.get('b').x && at.get('b').x < at.get('c').x && at.get('c').x < at.get('d').x, JSON.stringify(Object.fromEntries(at)));
});

test('without groups the layered layout is unchanged by the compound setting', () => {
    const nodes = [node('a'), node('b'), node('c')], links = [link('a', 'b'), link('b', 'c'), link('c', 'a')];
    assert.deepEqual(graphLayout(nodes, links, {algorithm: 'layered', compound: true}), graphLayout(nodes, links, {algorithm: 'layered'}));
});

test('order fulfilment activity (two swimlanes): the flow runs left to right through both lanes', async () => {
    const boxes = await viewBoxes('examples/basics/45-activity-diagram.sbnd', 'fulfilment', 'uml.activity@1');
    const x = id => { const b = boxes.get('sbn.examples.activitydiagram::order.' + id); assert.ok(b, id + ' is drawn'); return b.x + b.width / 2; };
    for (const [from, to] of [['start', 'fork'], ['fork', 'pick_items'], ['fork', 'take_payment'], ['pick_items', 'join'], ['take_payment', 'join'], ['join', 'end']])
        assert.ok(x(from) < x(to), `${from} (${x(from)}) is left of ${to} (${x(to)})`);
});
