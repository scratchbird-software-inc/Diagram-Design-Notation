// Where a group's title goes (standard/presentation/group-titles.md): the side and alignment, the band line, the diagram type's default,
// and no title for a group with no name.
import test from 'node:test';
import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {sourceSet} from './fixtures.mjs';
const output = process.env.DDN_BUILD_ROOT ?? resolve('.work/builds/ddn');
const load = name => import(pathToFileURL(resolve(output, `ddn/packages/${name}/src/index.js`)));
const {createRuntime, createCompleteRuntimeOptions, verifyText} = await load('runtime');
const {projectSnapshot} = await load('presentation');
const {resolveProperties} = await load('defaults');

const FRAME = {x: 100, y: 100, width: 300, height: 200};
/** A view whose one group has the given title lines (already indented under the item) and name. */
const view = (profile, itemLines, {name = 'Group', viewLines = []} = {}) => `version ddn-next-1

view "V" as ${profile}
    with
${viewLines.map(l => '        ' + l).join('\n')}${viewLines.length ? '\n' : ''}        regions
            item
                id "g"
${name === null ? '' : `                name "${name}"\n`}${itemLines.map(l => '                ' + l).join('\n')}${itemLines.length ? '\n' : ''}                bounds
                    x ${FRAME.x}
                    y ${FRAME.y}
                    width ${FRAME.width}
                    height ${FRAME.height}
    element "a" as object : "A"
`;
async function title(text) {
    const runtime = createRuntime(createCompleteRuntimeOptions());
    try {
        const opened = await runtime.open(sourceSet(text));
        assert.ok(opened.snapshot, JSON.stringify(opened.diagnostics));
        const projection = projectSnapshot(opened.snapshot, {resolve: (target, context) => resolveProperties(opened.snapshot, target, context)});
        const frame = projection.items.find(i => i.layer === 'frames');
        assert.ok(frame, 'the group frame is drawn');
        const runs = frame.primitives.filter(p => p.kind === 'text').flatMap(p => p.runs);
        const b = frame.bounds;
        return {runs, run: runs[0], lines: frame.primitives.filter(p => p.kind === 'path' && /^M[-\d.]+,[-\d.]+L/.test(p.d)).map(p => p.d), b};
    } finally { runtime.destroy?.(); }
}
// The specification's formulas, written independently of the drawing code.
const expected = (side, align, b) => {
    const anchor = {start: 'start', center: 'middle', end: 'end'}[align];
    if (side === 'top' || side === 'bottom') return {x: {start: b.x + 9, center: b.x + b.width / 2, end: b.x + b.width - 9}[align], y: side === 'top' ? b.y + 20 : b.y + b.height - 8, anchor, rotate: undefined};
    const alongLeft = {start: b.y + b.height - 9, center: b.y + b.height / 2, end: b.y + 9}, alongRight = {start: b.y + 9, center: b.y + b.height / 2, end: b.y + b.height - 9};
    return side === 'left' ? {x: b.x + 20, y: alongLeft[align], anchor, rotate: -90} : {x: b.x + b.width - 20, y: alongRight[align], anchor, rotate: 90};
};

for (const side of ['top', 'left', 'right', 'bottom']) for (const align of ['start', 'center', 'end']) {
    test(`title.side ${side}, title.align ${align}: the title is placed, anchored and rotated as the standard says`, async () => {
        const {run, b} = await title(view('ddn@1', ['title', `    side "${side}"`, `    align "${align}"`]));
        const want = expected(side, align, b);
        assert.equal(run.text, 'Group');
        assert.deepEqual([run.x, run.y], [want.x, want.y]);
        assert.equal(run.style['text-anchor'], want.anchor);
        assert.equal(run.style.rotate, want.rotate);
    });
}

test('a band line is drawn on the inside edge of the band when the side is not top (or the role is a pool, lane or partition)', async () => {
    const left = await title(view('ddn@1', ['title', '    side "left"'])), b = left.b;
    assert.ok(left.lines.some(d => d === `M${b.x + 28},${b.y}L${b.x + 28},${b.y + b.height}`), left.lines.join('|'));
    const right = await title(view('ddn@1', ['title', '    side "right"']));
    assert.ok(right.lines.some(d => d === `M${right.b.x + right.b.width - 28},${right.b.y}L${right.b.x + right.b.width - 28},${right.b.y + right.b.height}`));
    const bottom = await title(view('ddn@1', ['title', '    side "bottom"']));
    assert.ok(bottom.lines.some(d => d === `M${bottom.b.x},${bottom.b.y + bottom.b.height - 28}L${bottom.b.x + bottom.b.width},${bottom.b.y + bottom.b.height - 28}`));
    assert.deepEqual((await title(view('ddn@1', []))).lines, [], 'a plain group with its title on top has no band line');
    assert.equal((await title(view('ddn@1', ['role "lane"']))).lines.length, 1, 'a lane has one');
});

test('the defaults: top and start in a plain diagram; left for BPMN pools and lanes by diagram type; a view-wide setting and a group of its own win in that order', async () => {
    const plain = await title(view('ddn@1', []));
    assert.deepEqual([plain.run.x, plain.run.style.rotate], [plain.b.x + 9, undefined]);
    const bpmn = await title(view('bpmn.process@1', []));
    assert.equal(bpmn.run.style.rotate, -90, 'declaring a BPMN view is enough');
    assert.equal(bpmn.run.x, bpmn.b.x + 20);
    const viewWide = await title(view('ddn@1', [], {viewLines: ['region.title.side "right"', 'region.title.align "end"']}));
    assert.equal(viewWide.run.style.rotate, 90);
    assert.equal(viewWide.run.y, viewWide.b.y + viewWide.b.height - 9);
    const own = await title(view('bpmn.process@1', ['title', '    side "top"'], {viewLines: ['region.title.side "right"']}));
    assert.equal(own.run.style.rotate, undefined, 'a group that says top is top, whatever the view and the type say');
});

test('a group with no name draws no title and no band line; an empty name too', async () => {
    for (const name of [null, '']) {
        const {runs, lines} = await title(view('ddn@1', ['title', '    side "left"'], {name}));
        assert.deepEqual([runs.length, lines.length], [0, 0], String(name));
    }
});

test('the verifier accepts the sides and alignments and rejects others, for a group and for the view-wide default', async () => {
    const ok = await verifyText(view('ddn@1', ['title', '    side "left"', '    align "center"'], {viewLines: ['region.title.side "right"', 'region.title.align "end"']}), {level: 'review'});
    assert.deepEqual(ok.diagnostics.filter(d => d.severity === 'error').map(d => d.message), []);
    const badItem = await verifyText(view('ddn@1', ['title', '    side "middle"']), {level: 'structural'});
    assert.ok(badItem.diagnostics.some(d => d.severity === 'error'));
    const badView = await verifyText(view('ddn@1', [], {viewLines: ['region.title.align "justify"']}), {level: 'structural'});
    assert.ok(badView.diagnostics.some(d => d.severity === 'error'));
});

// A title on the left or right is cut with an ellipsis to the room between its two 9 margins; one on the top or bottom is drawn in full.
const estimate = value => [...value].reduce((sum, char) => sum + (/[^\u0000-ɏ]/u.test(char) ? 1 : /[MW@#%]/.test(char) ? .9 : /[il.,' :;]/.test(char) ? .4 : .65) * 13, 0);
const LONG = 'A group title that is a good deal longer than the frame is high';
for (const side of ['left', 'right']) test(`a long title on the ${side} is cut with an ellipsis to the frame's height less 18`, async () => {
    const {run, b} = await title(view('ddn@1', ['title', `    side "${side}"`], {name: LONG}));
    const room = b.height - 18;
    assert.ok(run.text.endsWith('…') && run.text.length < LONG.length, run.text);
    assert.ok(estimate(run.text) <= room, `${estimate(run.text)} > ${room}`);
    // The rule of the standard, written again: the most characters that fit with the ellipsis, trailing spaces dropped.
    let want = '…';
    for (let k = LONG.length - 1; k >= 1; k--) { const candidate = LONG.slice(0, k).trimEnd() + '…'; if (estimate(candidate) <= room) { want = candidate; break; } }
    assert.equal(run.text, want);
});
test('a title that fits, and a title on the top or bottom however long, are drawn in full', async () => {
    assert.equal((await title(view('ddn@1', ['title', '    side "left"']))).run.text, 'Group');
    for (const side of ['top', 'bottom']) assert.equal((await title(view('ddn@1', ['title', `    side "${side}"`], {name: LONG}))).run.text, LONG);
});
