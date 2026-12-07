// A group frame drawn around pinned elements: the frame is a drawing of its own and must not inherit the clip of the element it
// is anchored to (a pinned element's clip is its own box, which hid the frame).
import test from 'node:test';
import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {sourceSet} from './fixtures.mjs';
const output = process.env.DDN_BUILD_ROOT ?? resolve('.work/builds/ddn');
const load = name => import(pathToFileURL(resolve(output, `ddn/packages/${name}/src/index.js`)));
const {createRuntime, createCompleteRuntimeOptions} = await load('runtime');
const {projectSnapshot} = await load('presentation');
const {resolveProperties} = await load('defaults');

const source = (pinned) => `version ddn-next-1

view "Groups" as ddn@1
    with
${pinned ? '        layout\n            algorithm "manual"\n            routing "orthogonal"\n' : ''}        regions
            item
                id "Backend group"
                name "Backend"
                bounds
                    x 20
                    y 20
                    width 300
                    height 200
                members
                    item
                        id "API"
                    item
                        id "Database"
    element "API" as object
        with
            id "API"
${pinned ? '            position\n                x 50\n                y 60\n            size\n                width 150\n                height 60\n            pinned true\n' : ''}    element "Database" as object
        with
            id "Database"
${pinned ? '            position\n                x 180\n                y 140\n            size\n                width 150\n                height 60\n            pinned true\n' : ''}    element "Browser" as object
${pinned ? '        with\n            position\n                x 60\n                y 300\n            size\n                width 150\n                height 60\n            pinned true\n' : ''}    connect "Browser" to "API" as depends
`;

async function frames(text) {
    const runtime = createRuntime(createCompleteRuntimeOptions());
    try {
        const opened = await runtime.open(sourceSet(text));
        assert.ok(opened.snapshot, JSON.stringify(opened.diagnostics));
        const projection = projectSnapshot(opened.snapshot, {resolve: (target, context) => resolveProperties(opened.snapshot, target, context)});
        return projection.items.filter(item => /:region:/.test(item.occurrence));
    } finally { runtime.destroy?.(); }
}

test('a group of pinned elements still shows its frame: the frame carries no clip of the element it is anchored to', async () => {
    const [frame, ...more] = await frames(source(true));
    assert.ok(frame, 'the frame is drawn');
    assert.equal(more.length, 0);
    assert.equal(frame.clip, undefined, 'a frame is not clipped to a pinned element');
    assert.ok(frame.bounds.width >= 300 && frame.bounds.height >= 200, JSON.stringify(frame.bounds));
});

test('a group of automatically placed elements still shows its frame (unchanged)', async () => {
    const [frame] = await frames(source(false));
    assert.ok(frame);
    assert.equal(frame.clip, undefined);
});
