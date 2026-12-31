// The group controls of a gantt chart. The first drawing waits for the control code to load, so several drawings of one
// item can be waiting together and then call `controls` for the same element: the element must end with one set.
import test from 'node:test';
import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const output = process.env.DDN_BUILD_ROOT ?? resolve('.work/builds/ddn');
const {controls} = await import(pathToFileURL(resolve(output, 'ddn/packages/viewer/src/group-toggle.js')));

// The few parts of the DOM that `controls` touches.
function element(name) {
    const e = {name, attributes: {}, children: [], parent: null,
        setAttribute(k, v) { e.attributes[k] = String(v); }, getAttribute(k) { return k in e.attributes ? e.attributes[k] : null; },
        append(c) { c.parent = e; e.children.push(c); }, remove() { if (e.parent) e.parent.children = e.parent.children.filter(c => c !== e); e.parent = null; },
        querySelectorAll(selector) { assert.equal(selector, '[data-ddn-toggle]'); return e.children.filter(c => 'data-ddn-toggle' in c.attributes); }};
    return e;
}
const svg = () => { const s = element('svg'); s.ownerDocument = {createElementNS: (_, name) => element(name)}; s.addEventListener = () => {}; return s; };
const scene = {view: {file: 'f', id: 'v'}, accessible: {label: 'Ledger'}, hitTargets: [{id: 'x:toggle:open:g1', bounds: {x: 0, y: 0, width: 10, height: 10}}, {id: 'x:toggle:closed:g2', bounds: {x: 0, y: 20, width: 10, height: 10}}]};

test('drawing the same item again replaces its group controls instead of adding to them', () => {
    const s = svg(), item = element('g');
    for (let draw = 0; draw < 3; draw++) controls(s, item, scene, {}, () => {});
    assert.equal(item.querySelectorAll('[data-ddn-toggle]').length, 2);
    assert.deepEqual(item.children.map(c => c.getAttribute('data-ddn-toggle')), ['g1', 'g2']);
    assert.deepEqual(item.children.map(c => c.getAttribute('aria-expanded')), ['true', 'false']);
});

test('controls of other children of the item are left alone', () => {
    const s = svg(), item = element('g'), other = element('rect'); item.append(other);
    controls(s, item, scene, {}, () => {}); controls(s, item, scene, {}, () => {});
    assert.ok(item.children.includes(other)); assert.equal(item.children.length, 3);
});
