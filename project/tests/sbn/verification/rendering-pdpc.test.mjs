import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

// Recomputes the worked examples of standard/presentation/rendering-pdpc.md. The model is written from the chapter, not from the code: it sizes the
// boxes, places the top row, stacks the columns, then draws boxes, marks, links, sequence arrows and the caption by the chapter's numbers and compares
// them with the committed scenes. Primitives are compared in the picture's own coordinates (the view may move the whole picture by a transform).
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..');
const dir = path.join(root, 'standard/conformance/scenes');
const load = slug => JSON.parse(readFileSync(path.join(dir, readdirSync(dir).find(f => f.endsWith(`-${slug}.scene.json`))), 'utf8'));
const item = (scene, id) => scene.items.find(i => i.target === 'conf::' + id);
const near = (a, b, what) => assert.ok(Math.abs(a - b) < 0.011, `${what}: ${a} vs ${b}`);
const nums = d => d.match(/-?\d+(?:\.\d+)?/g).map(Number);
const sameNums = (d, expected, what) => { const got = nums(d); assert.equal(got.length, expected.length, `${what}: ${d}`); got.forEach((v, i) => near(v, expected[i], `${what} #${i}`)); };

// Section 2: the label estimate and wrapping.
const estimate = (text, size) => [...text].reduce((sum, ch) => sum + (/[^\u0000-ɏ]/u.test(ch) ? 1 : /[MW@#%]/.test(ch) ? .9 : /[il.,' :;]/.test(ch) ? .4 : .65) * size, 0) + 8;
function wrap(text, limit, size) {
    const lines = []; let current = '';
    for (const word of text.split(/\s+/).filter(Boolean)) { if (current && estimate(current + ' ' + word, size) > limit) { lines.push(current); current = word; } else current = current ? current + ' ' + word : word; }
    if (current) lines.push(current);
    return lines.length ? lines : [''];
}
// Section 3: the table of kinds.
const PAD = 10, NOTE = 11, NOTE_LINE = 14;
const KINDS = {objective: {W: 300, size: 15, line: 19, min: 52, indent: 0, mark: 0}, step: {W: 232, size: 14, line: 18, min: 56, indent: 0, mark: 0}, failure: {W: 208, size: 13, line: 17, min: 40, indent: 24, mark: 0}, countermeasure: {W: 184, size: 12, line: 15, min: 34, indent: 48, mark: 26}};
const PARENT = {failure: 'step', countermeasure: 'failure'};
const roundedPath = (x, y, w, h, r) => `M${x + r},${y}H${x + w - r}Q${x + w},${y} ${x + w},${y + r}V${y + h - r}Q${x + w},${y + h} ${x + w - r},${y + h}H${x + r}Q${x},${y + h} ${x},${y + h - r}V${y + r}Q${x},${y} ${x + r},${y}Z`;
// `nodes`: {id, kind, title, note, feasible} in the order written; `links`: [from, to] in the order written.
function model(nodes, links) {
    const placed = nodes.map(n => {
        const k = KINDS[n.kind], limit = k.W - 2 * PAD - k.mark, titleLines = wrap(n.title, limit, k.size), noteLines = n.note ? wrap(n.note, limit, NOTE) : [];
        const count = n.kind === 'step' ? links.filter(([a, b]) => a === n.id && nodes.find(m => m.id === b)?.kind === 'failure').filter((l, i, all) => all.findIndex(m => m[1] === l[1]) === i).length : 0;
        return {...n, titleLines, noteLines, count, w: k.W, h: Math.max(k.min, PAD + k.line * titleLines.length + (noteLines.length ? 4 + NOTE_LINE * noteLines.length : 0) + (n.kind === 'step' ? 4 + NOTE_LINE : 0) + PAD)};
    });
    const byId = new Map(placed.map(p => [p.id, p])), objective = placed.find(p => p.kind === 'objective'), steps = placed.filter(p => p.kind === 'step');
    // Section 4: the top row.
    const top = 64, n = steps.length;
    if (objective) { objective.x = steps.length ? 32 + 280 * (n - 1) / 2 - 34 : 32 - 34; objective.y = top; }
    const rowTop = objective ? top + objective.h + 56 : top, rowHeight = n ? Math.max(...steps.map(s => s.h)) : 0;
    steps.forEach((s, i) => { s.x = 32 + 280 * i; s.y = rowTop; });
    // Section 6: the stacks.
    const parentOf = (p, kind) => links.filter(([, b]) => b === p.id).map(([a]) => byId.get(a)).find(q => q?.kind === kind);
    const under = (q, kind) => placed.filter(p => p.kind === kind && parentOf(p, PARENT[kind]) === q);
    const stack = (list, x, y0) => { let y = y0; for (const p of list) { p.x = x + KINDS[p.kind].indent; p.y = y; y += p.h + 14; } };
    for (const s of steps) stack(under(s, 'failure').flatMap(f => [f, ...under(f, 'countermeasure')]), s.x, rowTop + rowHeight + 28);
    const loose = placed.filter(p => p.x === undefined && (p.kind === 'objective' || (p.kind === 'failure' && !parentOf(p, 'step')) || (p.kind === 'countermeasure' && !parentOf(p, 'failure'))));
    stack(loose.flatMap(p => p.kind === 'failure' ? [p, ...under(p, 'countermeasure')] : [p]), steps.length ? Math.max(...steps.map(s => s.x + s.w)) + 48 : 32, steps.length ? rowTop : top);
    return {placed, byId, steps, objective, rowTop, links};
}
function check(slug, nodes, links, caption) {
    const scene = load(slug), m = model(nodes, links);
    for (const p of m.placed) {
        const prims = item(scene, p.id).primitives, k = KINDS[p.kind];
        const stroke = {objective: '#1d4ed8', step: '#64748b', failure: '#b91c1c', countermeasure: '#15803d'}[p.kind];
        sameNums(prims[0].d, nums(roundedPath(p.x, p.y, p.w, p.h, 8)), slug + ' box ' + p.id);
        assert.equal(prims[0].paint.stroke, stroke);
        const want = [], words = prims.filter(q => q.kind === 'text').flatMap(q => q.runs);
        p.titleLines.forEach((l, i) => { if (l) want.push([l, p.x + PAD, p.y + PAD + k.size + k.line * i, k.size]); });
        let c = p.y + PAD + k.line * p.titleLines.length;
        p.noteLines.forEach((l, i) => want.push([l, p.x + PAD, c + 4 + NOTE + NOTE_LINE * i, NOTE]));
        if (p.noteLines.length) c += 4 + NOTE_LINE * p.noteLines.length;
        if (p.kind === 'step') want.push([`Failures listed: ${p.count}`, p.x + PAD, c + 4 + NOTE, NOTE]);
        assert.equal(words.length, want.length, slug + ' texts of ' + p.id);
        want.forEach((w, i) => { assert.equal(words[i].text, w[0]); near(words[i].x, w[1], w[0] + ' x'); near(words[i].y, w[2], w[0] + ' y'); assert.equal(words[i].style['font-size'], w[3]); });
        const marks = prims.slice(1).filter(q => q.kind !== 'text'), mx = p.x + 184 - PAD - 9, my = p.y + PAD + 9;
        if (p.kind === 'countermeasure' && p.feasible === 'yes') { assert.equal(marks.length, 1); assert.equal(marks[0].kind, 'ellipse'); near(marks[0].bounds.x, mx - 8, 'circle x'); near(marks[0].bounds.y, my - 8, 'circle y'); assert.equal(marks[0].bounds.width, 16); assert.equal(marks[0].paint.fill, 'none'); }
        else if (p.kind === 'countermeasure' && p.feasible === 'no') { assert.equal(marks.length, 2); sameNums(marks[0].d, [mx - 6, my - 6, mx + 6, my + 6], 'cross 1'); sameNums(marks[1].d, [mx - 6, my + 6, mx + 6, my - 6], 'cross 2'); }
        else assert.equal(marks.length, 0, 'no mark on ' + p.id);
    }
    // Section 7: the links.
    m.links.forEach(([a, z], i) => {
        const A = m.byId.get(a), Z = m.byId.get(z), prims = item(scene, 'l' + (i + 1)).primitives;
        if (A.kind === 'objective' && Z.kind === 'step') { const sy = A.y + A.h; sameNums(prims[0].d, [A.x + A.w / 2, sy, sy + 28, Z.x + Z.w / 2, Z.y], slug + ' bar ' + (i + 1)); }
        else if ((A.kind === 'step' && Z.kind === 'failure') || (A.kind === 'failure' && Z.kind === 'countermeasure')) sameNums(prims[0].d, [A.x + 12, A.y + A.h, Z.y + Z.h / 2, Z.x], slug + ' rail ' + (i + 1));
        else { sameNums(prims[0].d, [A.x + A.w / 2, A.y + A.h, Z.x + Z.w / 2, Z.y], slug + ' dashed ' + (i + 1)); assert.equal(prims[0].paint['stroke-dasharray'], '4 3'); assert.equal(prims[0].paint.stroke, '#b91c1c'); }
    });
    // The sequence arrows, in the order of the items after the links.
    const arrows = scene.items.filter(i => i.layer !== undefined && i.primitives.length === 2 && i.primitives[1].d && i.primitives[1].d.endsWith('Z') && !i.target.toString().startsWith('conf::'));
    m.steps.slice(1).forEach((s, i) => {
        const a = m.steps[i], y = m.rowTop + 28, x0 = a.x + a.w, x1 = s.x, prims = arrows[i].primitives;
        sameNums(prims[0].d, [x0, y, x1 - 8, y], slug + ' arrow line'); sameNums(prims[1].d, [x1, y, x1 - 8, y - 4, x1 - 8, y + 4], slug + ' arrow head'); assert.equal(prims[1].paint.fill, '#64748b');
    });
    assert.equal(arrows.length, Math.max(0, m.steps.length - 1));
    const left = Math.min(...m.placed.map(p => p.x)), bottom = Math.max(...m.placed.map(p => p.y + p.h)), cap = scene.items.find(i => i.primitives.some(q => q.kind === 'text' && q.runs[0].text === caption)).primitives;
    sameNums(cap[0].d, nums(roundedPath(left, bottom + 24, Math.round((estimate(caption, 13) + 16) * 100) / 100, 28, 6)), 'caption box');
    assert.equal(cap[1].runs[0].text, caption); near(cap[1].runs[0].x, left + 8, 'caption x'); near(cap[1].runs[0].y, bottom + 24 + 19, 'caption y');
    return m;
}
const n = (id, kind, title, x = {}) => ({id, kind, title, ...x});
const TOP = [n('o', 'objective', 'Open the new warehouse on 1 March'), n('s1', 'step', 'Sign the lease'), n('s2', 'step', 'Fit out the racking'), n('s3', 'step', 'Move the stock over a weekend')];
const TOP_LINKS = [['o', 's1'], ['o', 's2'], ['o', 's3']];
const BASE = [...TOP, n('f1', 'failure', 'The landlord signs late'), n('c1', 'countermeasure', 'Pay the deposit before the final papers', {feasible: 'yes'}), n('f2', 'failure', 'The racking arrives two weeks late'),
    n('c2', 'countermeasure', 'Order from a second supplier now', {feasible: 'yes', note: 'Costs about 8% more'}), n('c3', 'countermeasure', 'Rent loose racking for the first month', {feasible: 'no', note: 'No supplier has enough in stock'}),
    n('f3', 'failure', 'Rain on moving day'), n('c4', 'countermeasure', 'Book a covered loading bay'), n('f4', 'failure', 'Too few people to carry the stock'), n('c5', 'countermeasure', 'Ask a temp agency for six extra workers', {feasible: 'yes'})];
const BASE_LINKS = [...TOP_LINKS, ['s1', 'f1'], ['f1', 'c1'], ['s2', 'f2'], ['f2', 'c2'], ['f2', 'c3'], ['s3', 'f3'], ['f3', 'c4'], ['s3', 'f4'], ['f4', 'c5']];
const CAP3 = '3 steps, 4 possible failures, 5 countermeasures';

test('worked example 1: the smallest chart: the objective wraps to two lines, one step, the link and the caption', () => {
    const m = check('pdpc-small', [TOP[0], TOP[1]], [['o', 's1']], '1 step, 0 possible failures, 0 countermeasures');
    assert.deepEqual([m.objective.x, m.objective.y, m.objective.h], [-2, 64, 58]);
    assert.deepEqual([m.steps[0].x, m.steps[0].y, m.steps[0].h, m.rowTop], [32, 178, 56, 178]);
});
test('worked example 2: three steps: positions, heights, stacks, rails, marks, sequence arrows and the caption', () => {
    const m = check('pdpc-three-steps', BASE, BASE_LINKS, CAP3);
    assert.deepEqual([m.objective.x, m.objective.y], [278, 64]);
    assert.deepEqual(m.steps.map(s => [s.x, s.h]), [[32, 56], [312, 56], [592, 74]]);
    const at = id => m.byId.get(id);
    assert.deepEqual([at('f1').x, at('f1').y, at('f1').h, at('c1').x, at('c1').y, at('c1').h], [56, 280, 40, 80, 334, 65]);
    assert.deepEqual([at('f2').h, at('c2').y, at('c2').h, at('c3').y], [54, 348, 97, 459]);
});
test('worked example 3: the three feasible marks', () => {
    check('pdpc-feasible', [TOP[0], TOP[1], n('f1', 'failure', 'The landlord signs late'), n('c1', 'countermeasure', 'Pay the deposit early', {feasible: 'yes'}), n('c2', 'countermeasure', 'Change the landlord', {feasible: 'no'}), n('c3', 'countermeasure', 'Ask the bank for a letter')],
        [['o', 's1'], ['s1', 'f1'], ['f1', 'c1'], ['f1', 'c2'], ['f1', 'c3']], '1 step, 1 possible failure, 3 countermeasures');
});
test('worked example 4 and 5: a step with no failure, a failure with no countermeasure', () => {
    check('pdpc-no-failures', [...TOP, n('f1', 'failure', 'The landlord signs late'), n('c1', 'countermeasure', 'Pay the deposit early', {feasible: 'yes'})], [...TOP_LINKS, ['s1', 'f1'], ['f1', 'c1']], '3 steps, 1 possible failure, 1 countermeasure');
    check('pdpc-uncovered', [...TOP, n('f1', 'failure', 'The landlord signs late'), n('f2', 'failure', 'The racking arrives two weeks late'), n('c2', 'countermeasure', 'Order from a second supplier now')], [...TOP_LINKS, ['s1', 'f1'], ['s2', 'f2'], ['f2', 'c2']], '3 steps, 2 possible failures, 1 countermeasure');
});
test('worked example 6: the errors are drawn as written: the extra column, the two parents, the dashed links', () => {
    const m = check('pdpc-straight', [...TOP, n('f1', 'failure', 'The landlord signs late'), n('c1', 'countermeasure', 'Pay the deposit early')], [...TOP_LINKS, ['s1', 'f1'], ['s2', 'c1']], '3 steps, 1 possible failure, 1 countermeasure');
    assert.equal(m.byId.get('c1').x, 592 + 232 + 48 + 48);
    check('pdpc-two-parents', [...TOP, n('f1', 'failure', 'The supplier changes the price'), n('c1', 'countermeasure', 'Agree a fixed price in writing')], [...TOP_LINKS, ['s1', 'f1'], ['s2', 'f1'], ['f1', 'c1']], '3 steps, 1 possible failure, 1 countermeasure');
    check('pdpc-cycle', [TOP[0], TOP[1], TOP[2], n('f1', 'failure', 'The landlord signs late')], [['o', 's1'], ['s1', 's2'], ['s2', 's1'], ['s1', 'f1']], '2 steps, 1 possible failure, 0 countermeasures');
    check('pdpc-two-objectives', [...TOP.slice(0, 2), n('o2', 'objective', 'Keep the old warehouse open'), n('s9', 'step', 'Keep the old lease')], [['o', 's1'], ['o2', 's9']], '2 steps, 0 possible failures, 0 countermeasures');
});
test('worked example 7: no objective, marks not read, an orphan', () => {
    check('pdpc-no-objective', TOP.slice(1), [], '3 steps, 0 possible failures, 0 countermeasures');
    check('pdpc-feasible-warning', [TOP[0], n('s1', 'step', 'Sign the lease', {feasible: 'yes'}), n('f1', 'failure', 'The landlord signs late'), n('c1', 'countermeasure', 'Pay the deposit early', {feasible: 'maybe'})], [['o', 's1'], ['s1', 'f1'], ['f1', 'c1']], '1 step, 1 possible failure, 1 countermeasure');
    check('pdpc-orphan', [...TOP, n('f1', 'failure', 'The landlord signs late'), n('c1', 'countermeasure', 'Pay the deposit early'), n('f9', 'failure', 'The van breaks down'), n('c9', 'countermeasure', 'Hire a second van')], [...TOP_LINKS, ['s1', 'f1'], ['f1', 'c1'], ['f9', 'c9']], '3 steps, 2 possible failures, 2 countermeasures');
});
test('worked example 8: long text, a note and the night theme', () => {
    const m = check('pdpc-long-titles', [n('o', 'objective', 'Open the new regional warehouse in the north of the city on the first of March with all the stock moved', {note: 'Agreed by the board in November'}), n('s1', 'step', 'Sign the lease for the building and the car park behind it', {note: 'Legal has the draft'}), n('s2', 'step', 'Fit out'),
        n('f1', 'failure', 'The landlord signs the papers more than two weeks after the date we agreed with the bank', {note: 'Happened with the last site'}), n('c1', 'countermeasure', 'Pay the deposit before the final papers are ready and ask the bank for a letter', {feasible: 'yes', note: 'Needs the finance director to approve'}), n('f2', 'failure', 'Short')],
        [['o', 's1'], ['o', 's2'], ['s1', 'f1'], ['f1', 'c1'], ['s1', 'f2']], '2 steps, 2 possible failures, 1 countermeasure');
    assert.ok(m.objective.titleLines.length > 2 && m.steps[0].h > 56);
    check('pdpc-dark', BASE, BASE_LINKS, CAP3);
    assert.ok(item(load('pdpc-note'), 'n1'), 'the note is drawn');
    check('pdpc-note', BASE, BASE_LINKS, CAP3);
});
