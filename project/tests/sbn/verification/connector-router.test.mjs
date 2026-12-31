// Connector router (owner decision 2026-12-05): the owner's flagged gallery views, as measurable checks.
// Each check failed on main before the router (373f866e).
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
const context = {checkpoint: async () => {}};

/** Project one gallery view as the website does, using the example's offline payload. */
async function view(entry, id, profile) {
    const initial = JSON.parse(readFileSync(`website/${entry}.js`, 'utf8').replace(/^window\.SBN_SITE_INITIAL=/, '').replace(/;\s*$/, ''));
    const runtime = createRuntime(createCompleteRuntimeOptions());
    try {
        await runtime.open(initial.sources);
        const snapshot = runtime.snapshot(), definition = createCompletePresentationPack().registrations.projections.find(p => p.id === getProfile(profile).projection);
        const input = {snapshot, scope: {kind: 'view', target: {file: entry, id}}, resolvedProperties: {}, fontGeneration: 'f', styleGeneration: 's'};
        const requests = await definition.measure(input, context);
        const items = (await definition.project(input, {revision: snapshot.revision, versions: snapshot.versions, fingerprint: snapshot.semanticFingerprint, fontGeneration: 'f', coverage: snapshot.coverage, measurements: Object.fromEntries(requests.map(r => [r.id, {width: r.text.length * 9}]))}, context)).upsert;
        const connectors = items.filter(i => i.layer === 'relations').map(i => ({item: i, text: JSON.stringify(i.primitives), route: points(i)})).filter(c => c.route.length > 1);
        const boxes = items.filter(i => i.layer !== 'relations' && i.target && i.bounds.width > 20 && i.bounds.height > 20 && !/view|frame/i.test(i.layer));
        return {connectors, boxes};
    } finally { runtime.destroy(); }
}
/** The connector's drawn polyline: the first path, with crossing-gap moves joined up. */
function points(item) {
    const d = item.primitives.find(p => p.kind === 'path')?.d ?? '';
    return [...d.matchAll(/[MLQ]\s*([-\d.]+)[ ,]([-\d.]+)/g)].map(m => [+m[1], +m[2]]);
}
const segments = route => route.slice(1).map((b, i) => [route[i], b]);
const turn = (p, q, r) => Math.sign((q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]));
const cross = ([a, b], [c, d]) => turn(a, b, c) * turn(a, b, d) < 0 && turn(c, d, a) * turn(c, d, b) < 0;
const crossings = (r1, r2) => segments(r1).reduce((n, s) => n + segments(r2).filter(t => cross(s, t)).length, 0);
const horizontal = ([a, b]) => Math.abs(a[1] - b[1]) < .5 && Math.abs(a[0] - b[0]) > .5, vertical = ([a, b]) => Math.abs(a[0] - b[0]) < .5 && Math.abs(a[1] - b[1]) > .5;
/** Gap between two parallel segments whose spans overlap by more than 4 px; Infinity when they do not run side by side. */
function parallelGap(s, t) {
    const span = (u, v) => Math.min(Math.max(u[0], u[1]), Math.max(v[0], v[1])) - Math.max(Math.min(u[0], u[1]), Math.min(v[0], v[1]));
    if (horizontal(s) && horizontal(t) && span([s[0][0], s[1][0]], [t[0][0], t[1][0]]) > 4) return Math.abs(s[0][1] - t[0][1]);
    if (vertical(s) && vertical(t) && span([s[0][1], s[1][1]], [t[0][1], t[1][1]]) > 4) return Math.abs(s[0][0] - t[0][0]);
    return Infinity;
}
const minimumGap = (a, b) => Math.min(...segments(a).flatMap(s => segments(b).map(t => parallelGap(s, t))));
/** Does a segment pass through or within `margin` of a box (not counting the box an end attaches to)? */
function grazes([a, b], box, margin) {
    const r = {x: box.x - margin, y: box.y - margin, width: box.width + margin * 2, height: box.height + margin * 2};
    for (let t = .05; t < 1; t += .05) { const p = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; if (p[0] > r.x && p[0] < r.x + r.width && p[1] > r.y && p[1] < r.y + r.height) return true; }
    return false;
}
const ownBox = (route, box) => [route[0], route.at(-1)].some(p => p[0] >= box.x - 14 && p[0] <= box.x + box.width + 14 && p[1] >= box.y - 14 && p[1] <= box.y + box.height + 14);
const named = (connectors, text) => connectors.find(c => c.text.includes(`"${text}"`));
const allPairs = list => list.flatMap((a, i) => list.slice(i + 1).map(b => [a, b]));

test('pump block definition: the water connector crosses no other connector', async () => {
    const {connectors} = await view('examples/basics/85-sysml-blocks.sbnd', 'bdd', 'sysml.bdd@2');
    const water = named(connectors, 'water');
    assert.ok(water, 'water is drawn');
    for (const other of connectors.filter(c => c !== water)) assert.equal(crossings(water.route, other.route), 0, 'water crosses ' + (other.item.target?.id ?? '?'));
});

test('pump station internals: connectors running side by side keep at least 12 px apart', async () => {
    const {connectors} = await view('examples/basics/85-sysml-blocks.sbnd', 'ibd', 'sysml.ibd@2');
    for (const [a, b] of allPairs(connectors)) assert.ok(minimumGap(a.route, b.route) >= 12, `${a.item.target?.id} and ${b.item.target?.id} run ${minimumGap(a.route, b.route).toFixed(1)} px apart`);
});

test('declared class / interface view: arrowheads at a box are apart, and no line grazes a box it does not join', async () => {
    const {connectors, boxes} = await view('examples/projections/views.sbnd', 'structure', 'uml.structure@1');
    const ends = connectors.map(c => c.route.at(-1));
    for (const [a, b] of allPairs(ends)) if (Math.abs(a[0] - b[0]) < 1 || Math.abs(a[1] - b[1]) < 1) assert.ok(Math.hypot(a[0] - b[0], a[1] - b[1]) >= 14, `arrowheads ${a} and ${b} are too close`);
    for (const c of connectors) for (const box of boxes) if (!ownBox(c.route, box.bounds)) assert.ok(!segments(c.route).some(s => grazes(s, box.bounds, 3)), `${c.item.target?.id} grazes ${box.target?.id}`);
});

test('UML component ports and assembly: no line runs through a box, and connectors meeting at a port do not overlap', async () => {
    const {connectors, boxes} = await view('examples/basics/79-uml-composite.sbnd', 'components', 'uml.composite@1');
    for (const c of connectors) for (const box of boxes) if (!ownBox(c.route, box.bounds)) assert.ok(!segments(c.route).some(s => grazes(s, box.bounds, 0)), `${c.item.target?.id} runs through ${box.target?.id}`);
    for (const [a, b] of allPairs(connectors)) assert.ok(minimumGap(a.route, b.route) >= 8, `${a.item.target?.id} and ${b.item.target?.id} overlap`);
});

test('block-grid and crow\'s-foot ERD stay free of crossings', async () => {
    for (const [entry, id, profile] of [['examples/basics/122-block-grid.sbnd', 'overview', 'block.grid@1'], ['examples/basics/37-crows-foot-erd.sbnd', 'erd', 'erd.crowfoot@1']]) {
        const {connectors} = await view(entry, id, profile);
        for (const [a, b] of allPairs(connectors)) assert.equal(crossings(a.route, b.route), 0, `${entry}: ${a.item.target?.id} crosses ${b.item.target?.id}`);
    }
});
