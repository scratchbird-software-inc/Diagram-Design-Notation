import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import {resolve, join} from 'node:path';
import {pathToFileURL} from 'node:url';

// A viewer opens and closes the groups of a gantt chart without writing the file (rendering-grid.md, 14.10): the session state is a `viewState` option of the
// projection. The drawing with a state must equal the drawing of a file that declares the same groups collapsed, and a group row offers a hit target to toggle it.
const output = process.env.SBN_BUILD_ROOT ?? resolve('.work/builds/sbn');
const load = name => import(pathToFileURL(resolve(output, `sbn/packages/${name}/src/index.js`)));
const {createRuntime, createCompleteRuntimeOptions} = await load('runtime');
const {projectSnapshot, refKey} = await load('presentation');
const set = resolve('standard/conformance/sbn'), caseText = slug => readFileSync(join(set, readdirSync(set).find(f => f.endsWith(`-${slug}.sbnd`))), 'utf8');
const KEY = 'projection.options.session';
async function project(slug, session) {
    const runtime = createRuntime(createCompleteRuntimeOptions());
    try {
        const opened = await runtime.open({entry: 'main.sbnd', files: [{id: 'main.sbnd', text: caseText(slug), revision: '1', encoding: 'utf-8', writable: true}]});
        assert.ok(opened.snapshot);
        const snapshot = runtime.snapshot(), document = snapshot.normalized.files[0].document, view = snapshot.normalized.files[0].document.views[0];
        const state = session ? {[refKey({file: 'main.sbnd', id: view.id})]: {[KEY]: session}} : undefined;
        return projectSnapshot(snapshot, {resolve: target => ({values: [...(document.definitions ?? []), ...(document.views ?? [])].find(r => r.id === target.id) ?? {}, properties: [], diagnostics: []}), ...state ? {viewState: state} : {}});
    } finally { runtime.destroy(); }
}
const rows = p => p.items.filter(i => /^conf::t\d+$/.test(i.target.id));
const geometry = items => JSON.stringify(items.map(i => [i.target.id, i.bounds, i.primitives]));
const firstDifference = (a, b) => { const x = JSON.parse(a), y = JSON.parse(b); for (let i = 0; i < Math.max(x.length, y.length); i++) if (JSON.stringify(x[i]) !== JSON.stringify(y[i])) return JSON.stringify([x[i], y[i]]).slice(0, 600); return 'none'; };
const toggles = p => rows(p).flatMap(i => i.hitTargets.filter(h => h.id.includes(':toggle:')).map(h => ({row: i.target.id, id: h.id.split(':toggle:')[1], bounds: h.bounds, rowBounds: i.bounds})));

test('closing a group in the session draws what a file that declares it collapsed draws, and opening it back draws the whole', async () => {
    const whole = await project('gantt-release'), declared = await project('gantt-collapsed');
    assert.equal(rows(whole).length, 8); assert.equal(rows(declared).length, 5);
    const a = geometry(rows(await project('gantt-release', {closed: ['g2']}))), b = geometry(rows(declared));
    assert.equal(a === b ? 'same' : firstDifference(a, b), 'same');
    assert.equal(geometry(rows(await project('gantt-collapsed', {open: ['g2']}))), geometry(rows(whole)));
    // Nothing chosen: nothing changes. Closing what is closed, or opening what is open, changes nothing either.
    assert.equal(geometry(rows(await project('gantt-release', {closed: [], open: []}))), geometry(rows(whole)));
    assert.equal(geometry(rows(await project('gantt-collapsed', {closed: ['g2']}))), geometry(rows(declared)));
    assert.equal(geometry(rows(await project('gantt-release', {open: ['g1']}))), geometry(rows(whole)));
    // A group in both lists is open: the person opened it after closing it.
    assert.equal(geometry(rows(await project('gantt-release', {closed: ['g2'], open: ['g2']}))), geometry(rows(whole)));
});
test('a group row offers a hit target on its marker, saying whether it is open; a task and a chart without markers offer none', async () => {
    const whole = toggles(await project('gantt-release'));
    assert.deepEqual(whole.map(t => [t.row, t.id]), [['conf::t1', 'open:g1'], ['conf::t5', 'open:g2']]);
    for (const t of whole) {
        assert.ok(t.bounds.x > 32 && t.bounds.x < 60, 'on the marker, in the first column');
        assert.equal(t.bounds.height, 32, 'one row high');
        assert.equal(t.bounds.width, 16);
    }
    assert.deepEqual(toggles(await project('gantt-collapsed')).map(t => [t.row, t.id]), [['conf::t1', 'open:g1'], ['conf::t5', 'closed:g2']]);
    assert.deepEqual(toggles(await project('gantt-marker-none')), []);
    assert.deepEqual(toggles(await project('gantt-default')), [], 'no tree, no groups');
});
