import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';

// Recomputes the worked examples of standard/presentation/rendering-labels.md with the reference code.
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..');
const build = process.env.DDN_BUILD ?? path.join(root, '.work/builds/ddn');
const g = await import(pathToFileURL(path.join(build, 'ddn/packages/presentation/src/graph-common.js')));
const round = value => JSON.parse(JSON.stringify(value, (key, v) => typeof v === 'number' ? Math.round(v * 100) / 100 : v));
const title = {x: -500, y: -500, width: 10, height: 10};
const place = (points, obstacles = [], reserved = [], avoid = {}) => { const r = g.placeGraphLabel('Order', points, [title, ...obstacles], reserved, 12, true, avoid); return round({x: r.bounds.x, y: r.bounds.y, width: r.bounds.width, height: r.bounds.height, leader: !!r.leader}); };
const text = (role, record) => g.edgeLabel({definition: {file: 'f', record: {role, ...record}}});

test('label width is the fixed estimate', () => {
    assert.deepEqual(round(g.graphLabelBounds('Order', 0, 0, 12)), {x: -4, y: -15, width: 47, height: 20});
    assert.deepEqual(round(g.graphLabelBounds('日本', 0, 0, 12)), {x: -4, y: -15, width: 32, height: 20});
    assert.deepEqual(round(g.graphLabelBounds('M. W', 0, 0, 12, 'middle')), {x: -23.6, y: -15, width: 39.2, height: 20});
});

test('a label goes beside the middle of its line, on the free side', () => {
    assert.deepEqual(place([[0, 100], [200, 100]]), {x: 76.5, y: 72, width: 47, height: 20, leader: false});
    assert.deepEqual(place([[0, 100], [200, 100]], [{x: 0, y: 40, width: 200, height: 50}]), {x: 76.5, y: 108, width: 47, height: 20, leader: false});
    assert.deepEqual(place([[100, 0], [100, 200]]), {x: 45, y: 90, width: 47, height: 20, leader: false});
});

test('a trunk is avoided and a reserved label is respected', () => {
    assert.deepEqual(place([[0, 0], [0, 100], [200, 100]], [], [], {start: true}), {x: 26.5, y: 72, width: 47, height: 20, leader: false});
    assert.deepEqual(place([[0, 100], [200, 100]], [], [{x: 60, y: 76, width: 80, height: 20}]), {x: 76.5, y: 108, width: 47, height: 20, leader: false});
});

test('with no room beside the line the label sits on it, if the line is long enough', () => {
    const around = [{x: 0, y: 20, width: 200, height: 60}, {x: 0, y: 120, width: 200, height: 60}];
    assert.deepEqual(place([[0, 100], [200, 100]], around), {x: 76.5, y: 90, width: 47, height: 20, leader: false});
    const wide = [{x: -100, y: 20, width: 300, height: 60}, {x: -100, y: 120, width: 300, height: 60}];
    assert.equal(place([[0, 100], [40, 100]], wide).leader, true);
});

test('the text of a connector follows its role', () => {
    assert.equal(text('state.transition', {metadata: {x_transition: {event: 'play', guard: 'ready', effect: 'go'}}}), 'play [ready] / go');
    assert.equal(text('uml.include', {title: 'Includes evidence'}), '«include» Includes evidence');
    assert.equal(text('uml.message', {title: 'ping', metadata: {x_message: {seq: 2, time: '1s'}}}), '2: ping {1s}');
    assert.equal(text('petri.arc', {title: 'Arc', metadata: {x_petri: {weight: 2}}}), 'Arc 2');
});
