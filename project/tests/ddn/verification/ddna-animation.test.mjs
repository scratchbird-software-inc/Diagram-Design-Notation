// Item 1.18 step 3: DDNA animations and DDN's own connector motion.
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
const build = process.env.DDN_BUILD_ROOT || path.resolve('.work/builds/ddn');
const mod = rel => import(pathToFileURL(path.join(build, 'ddn/packages', rel)));
const {decodeSources} = await mod('language/src/index.js');
const {createNativePack} = await mod('profiles/src/index.js');
const {createVerifier} = await mod('verifier/src/index.js');
const {plansOf, applyStep, hiddenAt, highlightColor} = await mod('viewer/src/animation.js');
const {pathLength} = await mod('viewer/src/motion.js');
const {motionPaint} = await mod('presentation/src/motion.js');
const versions = {api: '1.0', language: 'ddn-next-1', defaults: 'ddn-next-1', packs: {'ddn-native': '1.0.0'}};
const file = (id, text) => ({id, text, revision: 'r1', encoding: 'utf-8', writable: true});
const site = id => file(id, readFileSync('website/' + id, 'utf8'));
const example = {entry: 'examples/basics/128-ddna-animation.ddn', files: [site('examples/basics/128-ddna-animation.ddn'), site('examples/basics/128-ddna-animation.ddna')]};
const codes = result => result.diagnostics.map(d => d.code);
const main = 'version ddn-next-1\ninclude "a.ddna"\n\nview Shop as ddn@1\n    element A as service\n    element B as service\n    element C as service\n    connect A to B as flow named AB\n';
const decode = ddna => decodeSources({entry: 'main.ddn', files: [file('main.ddn', main), file('a.ddna', 'version ddna-next-1\n\n' + ddna)]});
const snapshotOf = result => ({normalized: result.normalized});

test('the DDNA example decodes and verifies clean', async () => {
    const result = decodeSources(example);
    assert.deepEqual(result.diagnostics, []);
    const [animation] = result.normalized.files[1].document.animations;
    assert.equal(animation.name, 'Place an order');
    assert.deepEqual(animation.view, {file: 'examples/basics/128-ddna-animation.ddn', name: 'Checkout', id: 'checkout'});
    assert.equal(animation.duration, 1200);
    assert.deepEqual(animation.steps.map(s => [s.caption, s.actions.map(a => a.effect + ' ' + a.target.name)]), [
        ['The customer browses', ['show Storefront', 'highlight Storefront']],
        ['The cart is filled', ['show Cart service', 'flow Add to cart', 'highlight Cart service']],
        ['Payment', ['show Payment gateway', 'flow Pay', 'dim Storefront']],
        ['The order is recorded', ['show Orders', 'flow Record', 'highlight Orders']]]);
    const verifier = createVerifier({versions, packs: [createNativePack()]});
    const report = await verifier.verifySources(example, {scope: {kind: 'workarea'}, level: 'review', purpose: 'design'});
    assert.deepEqual(report.diagnostics.filter(d => d.severity === 'error'), []);
});

test('DDNA names resolve in the including DDN file; mistakes are reported', () => {
    assert.ok(codes(decode('animation x\n    view Shop\n    step\n        show Nowhere\n')).includes('reference.unresolved'));
    assert.ok(codes(decode('animation x\n    view A\n    step\n        show A\n')).includes('ddna.view'));
    assert.ok(codes(decode('animation x\n    step\n        show A\n')).includes('ddna.view'));
    assert.ok(codes(decode('animation x\n    view Shop\n    step\n        flow A\n')).includes('ddna.flow'));
    assert.ok(codes(decode('animation x\n    view Shop\n    duration soon\n')).includes('ddna.duration'));
    assert.ok(codes(decode('animation x\n    view Shop\n    step\n        spin A\n')).includes('ddna.statement'));
    assert.ok(codes(decode('animation x\n    view Shop\nanimation x\n    view Shop\n')).includes('ddna.duplicate'));
    const durations = decode('animation x\n    view Shop\n    duration 1.5s\n    step\n        duration 250\n        show A\n').normalized.files[1].document.animations[0];
    assert.deepEqual([durations.duration, durations.steps[0].duration], [1500, 250]);
});

test('a target the view does not show is a warning', () => {
    const other = 'version ddn-next-1\ninclude "a.ddna"\n\nview Shop as ddn@1\n    element A as service\nview Other as ddn@1\n    element Z as service\n';
    const result = decodeSources({entry: 'main.ddn', files: [file('main.ddn', other), file('a.ddna', 'version ddna-next-1\nanimation x\n    view Shop\n    step\n        highlight Z\n')]});
    assert.deepEqual(result.diagnostics.map(d => [d.code, d.severity]), [['ddna.not-shown', 'warning']]);
});

const item = (id, layer = 'content') => ({occurrence: 'o:' + id, target: {file: 'main.ddn', id}, view: {file: 'main.ddn', id: 'shop'}, layer, bounds: {x: 0, y: 0, width: 10, height: 10}, transform: [1, 0, 0, 1, 0, 0],
    primitives: layer === 'relations' ? [{kind: 'path', d: 'M0,0L10,0', paint: {fill: 'none', stroke: '#000'}}] : [{kind: 'rect', bounds: {x: 0, y: 0, width: 10, height: 10}, paint: {fill: '#fff'}}],
    hitTargets: [], accessible: {role: 'img', label: id}, evidence: 'current'});
const ref = id => ({file: 'main.ddn', id});
const plan = {name: 'p', view: ref('shop'), ends: new Map([['main.ddn\0ab', ['main.ddn\0a', 'main.ddn\0b']]]), steps: [
    {duration: 1000, actions: [{effect: 'show', target: ref('a')}, {effect: 'highlight', target: ref('a')}]},
    {duration: 1000, actions: [{effect: 'show', target: ref('b')}, {effect: 'flow', target: ref('ab')}, {effect: 'dim', target: ref('a')}]},
    {duration: 1000, actions: [{effect: 'hide', target: ref('a')}]}]};
const scene = [item('a'), item('b'), item('c'), item('ab', 'relations')];
const ids = items => items.map(i => i.occurrence);

test('step 0 is the drawing unchanged; shown targets build up; a connector hides with its ends', () => {
    assert.deepEqual(applyStep(scene, plan, 0), scene);
    assert.deepEqual([...hiddenAt(plan, 1)].sort(), ['main.ddn\0b']);
    assert.deepEqual(ids(applyStep(scene, plan, 1)), ['o:a', 'ddna-highlight:o:a', 'o:c'], 'b is first shown at step 2; ab hides with b; a is highlighted');
    assert.deepEqual(ids(applyStep(scene, plan, 3)), ['o:b', 'o:c'], 'hide lasts; ab hides with a');
});

test('highlight, dim and flow apply only during their own step', () => {
    const two = applyStep(scene, plan, 2);
    assert.equal(two.find(i => i.occurrence === 'o:a').primitives[0].paint.opacity, 0.25);
    assert.equal(two.find(i => i.occurrence === 'o:ab').primitives[0].paint['ddn-motion'].kind, 'flow');
    assert.ok(!two.some(i => i.occurrence.startsWith('ddna-highlight:')));
    const highlight = applyStep(scene, plan, 1).find(i => i.occurrence === 'ddna-highlight:o:a');
    assert.equal(highlight.primitives[0].paint.stroke, highlightColor);
    assert.equal(highlight.primitives[0].paint['ddn-decoration'], 'attachment', 'outlines are not hit targets');
    assert.deepEqual(applyStep(scene, plan, 3).find(i => i.occurrence === 'o:b').primitives, scene[1].primitives);
});

test('a view\'s own animation trace plays as one animation (example 71)', () => {
    const result = decodeSources({entry: 'examples/basics/71-flow-traces.ddn', files: [site('examples/basics/71-flow-traces.ddn')]});
    const plans = plansOf(snapshotOf(result));
    assert.deepEqual(plans.map(p => [p.name, p.view.id, p.steps.length]), [['Purchase path', 'traces', 3]]);
    assert.deepEqual(plans[0].steps.map(s => s.actions.map(a => a.effect)), [['highlight'], ['highlight', 'flow'], ['highlight', 'flow']]);
    assert.equal(plans[0].steps[1].actions[1].color, '#B91C1C', 'the trace marker colour is kept');
});

test('connector motion: codex defaults and path length', () => {
    assert.deepEqual(motionPaint({motion: 'flow'}, '#123456'), {kind: 'flow', marker: 'circle', size: 8, rate: 1, speed: 60, color: '#123456', pulse: '#244cb4'});
    assert.equal(motionPaint({motion: 'none'}, '#000'), undefined);
    assert.equal(motionPaint({}, '#000'), undefined);
    assert.equal(pathLength('M0,0L30,40'), 50);
    assert.equal(pathLength('M0,0H10V10h-10z'), 40);
    assert.ok(Math.abs(pathLength('M0,0C0,0 100,0 100,0') - 100) < 0.5);
});
