import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';

// Recomputes the worked examples of standard/presentation/rendering-experiment.md. The model is written from the chapter, not from the code: it finds the tree parent of each node,
// sizes the cards, places them with the tree layout of rendering-layout.md section 5 and the rows of the chapter, draws cards, tags, texts, links and the caption by the chapter's numbers
// and compares them with the committed scenes. The inputs are the conformance cases themselves (tooling/website/conformance-cases.mjs).
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..');
const dir = path.join(root, 'standard/conformance/scenes');
const load = slug => JSON.parse(readFileSync(path.join(dir, readdirSync(dir).find(f => f.endsWith(`-${slug}.scene.json`))), 'utf8'));
const cases = (await import(pathToFileURL(path.join(root, 'tooling/website/conformance-cases.mjs')))).default;
const item = (scene, id) => scene.items.find(i => i.target === 'conf::' + id);
const near = (a, b, what) => assert.ok(Math.abs(a - b) < 0.011, `${what}: ${a} vs ${b}`);
const nums = d => d.match(/-?\d+(?:\.\d+)?/g).map(Number);
const sameNums = (d, expected, what) => { const got = nums(d); assert.equal(got.length, expected.length, `${what}: ${d}`); got.forEach((v, i) => near(v, expected[i], `${what} #${i}`)); };

// Section 2: the label estimate and wrapping.
const estimate = (text, size) => [...text].reduce((sum, ch) => sum + (/[^\u0000-ɏ]/u.test(ch) ? 1 : /[MW@#%]/.test(ch) ? .9 : /[il.,' :;]/.test(ch) ? .4 : .65) * size, 0) + 8;
const words = text => text.split(/\s+/).filter(Boolean);
function wrap(text, limit, size) {
    const lines = []; let current = '';
    for (const word of words(text)) { if (current && estimate(current + ' ' + word, size) > limit) { lines.push(current); current = word; } else current = current ? current + ' ' + word : word; }
    if (current) lines.push(current);
    return lines.length ? lines : [''];
}
const roundedPath = (x, y, w, h, r) => `M${x + r},${y}H${x + w - r}Q${x + w},${y} ${x + w},${y + r}V${y + h - r}Q${x + w},${y + h} ${x + w - r},${y + h}H${x + r}Q${x},${y + h} ${x},${y + h - r}V${y + r}Q${x},${y} ${x + r},${y}Z`;
const KINDS = ['hypothesis', 'experiment', 'criterion', 'observation'];
const PARENTS = {hypothesis: [], experiment: ['hypothesis'], criterion: ['experiment'], observation: ['experiment']};
const STYLE = {
    hypothesis: {size: 15, line: 19, min: 56, weight: 700, stroke: '#1d4ed8', fill: '#eff6ff', width: 2.5}, experiment: {size: 14, line: 18, min: 52, weight: 600, stroke: '#6d28d9', fill: '#f5f3ff', width: 1.5},
    criterion: {size: 14, line: 18, min: 52, weight: 600, stroke: '#0f766e', fill: '#f0fdfa', width: 1.5}, observation: {size: 14, line: 18, min: 52, weight: 600, stroke: '#b45309', fill: '#fffbeb', width: 1.5},
    plain: {size: 14, line: 18, min: 52, weight: 600, stroke: '#64748b', fill: '#ffffff', width: 1.5}};
const BADGE = {accept: ['#dcfce7', '#15803d'], reject: ['#fee2e2', '#b91c1c'], inconclusive: ['#f1f5f9', '#64748b']};
const NAMES = ['Hypothesis', 'Experiment', 'Criterion', 'Observation'];
const PAD = 10, MIN_W = 232, GAP = 24, LEVEL = 48, BP = 6, BL = 14;

function model(slug) {
    const c = cases.find(x => x.slug === slug);
    // Section 1: the nodes in the order written and the links.
    const nodes = c.elements.filter(e => e.role === 'object').map(e => { const x = e.def.metadata.x_exp; return {id: e.id, title: e.title, ...x, kind: KINDS.includes(x.kind) ? x.kind : ''}; });
    const byId = new Map(nodes.map(n => [n.id, n]));
    const links = c.relations.filter(r => byId.has(r.from) && byId.has(r.to));
    // Section 3: the tree parent: the first linked node of an allowed kind, unless the chain of tree parents of that node leads back.
    const parentOf = new Map();
    const chain = (from, target) => { let at = from; const seen = new Set(); while (at !== undefined && !seen.has(at)) { if (at === target) return true; seen.add(at); at = parentOf.get(at); } return false; };
    for (const n of nodes) {
        if (!n.kind) continue;
        const from = links.filter(l => l.to === n.id).map(l => l.from).filter((f, i, a) => a.indexOf(f) === i);
        const p = from.find(f => byId.get(f).kind && PARENTS[n.kind].includes(byId.get(f).kind) && !chain(f, n.id));
        if (p !== undefined) parentOf.set(n.id, p);
    }
    const depth = id => { let d = 0, at = parentOf.get(id); while (at !== undefined) { d++; at = parentOf.get(at); } return d; };
    // Section 4: the cards.
    for (const n of nodes) {
        const s = STYLE[n.kind || 'plain'];
        const details = [n.owner ? `Owner: ${n.owner}` : '', n.method ? `Method: ${n.method}` : '', n.status ? `Status: ${n.status}` : '', n.date ? `Date: ${n.date}` : '', n.source ? `Source: ${n.source}` : '', n.reason ? `Reason: ${n.reason}` : '', n.note ?? ''].filter(Boolean);
        const badge = n.decision ? `Decision: ${n.decision}` : '';
        const widest = Math.max(0, ...words(n.title).map(w => estimate(w, s.size)), ...details.flatMap(d => words(d).map(w => estimate(w, 11))), ...words(badge).map(w => estimate(w, 11) + 2 * BP));
        n.w = Math.max(MIN_W, Math.ceil(widest) + 2 * PAD); const limit = n.w - 2 * PAD;
        n.s = s; n.titleLines = wrap(n.title, limit, s.size); n.badgeLines = badge ? wrap(badge, limit - 2 * BP, 11) : []; n.detailLines = details.flatMap(d => wrap(d, limit, 11)); n.head = n.kind ? 16 : 0;
        n.badgeH = n.badgeLines.length ? 2 * BP + BL * n.badgeLines.length : 0;
        n.h = Math.max(s.min, PAD + (n.head ? n.head + 2 : 0) + s.line * n.titleLines.length + (n.badgeH ? 4 + n.badgeH : 0) + (n.detailLines.length ? 4 + 14 * n.detailLines.length : 0) + PAD);
        n.depth = depth(n.id);
    }
    // Section 5: the places across: the tree layout of the standard over the tree links, cell = the widest card, gap 24.
    const cell = Math.max(...nodes.map(n => n.w));
    const treeLinks = []; for (const l of links) if (parentOf.get(l.to) === l.from && !treeLinks.some(t => t.from === l.from && t.to === l.to)) treeLinks.push({from: l.from, to: l.to});
    const kids = id => treeLinks.filter(t => t.from === id).map(t => t.to);
    let next = 0; const breadth = new Map();
    const walk = id => { const k = kids(id); if (!k.length) { breadth.set(id, next++); return; } k.forEach(walk); breadth.set(id, (breadth.get(k[0]) + breadth.get(k.at(-1))) / 2); };
    nodes.filter(n => !parentOf.has(n.id)).forEach(n => walk(n.id));
    const rows = Math.max(...nodes.map(n => n.depth)) + 1, rowHeight = Array.from({length: rows}, (_, r) => Math.max(0, ...nodes.filter(n => n.depth === r).map(n => n.h)));
    const rowTop = []; rowHeight.forEach((h, r) => rowTop.push(r ? rowTop[r - 1] + rowHeight[r - 1] + LEVEL : 64));
    for (const n of nodes) { n.x = 32 + breadth.get(n.id) * (cell + GAP) + (cell - n.w) / 2; n.y = rowTop[n.depth]; }
    return {c, nodes, byId, links, parentOf, rowTop, rowHeight, cell};
}
function check(slug, caption) {
    const scene = load(slug), m = model(slug);
    for (const n of m.nodes) {
        const prims = item(scene, n.id).primitives, s = n.s;
        sameNums(prims[0].d, nums(roundedPath(n.x, n.y, n.w, n.h, 8)), slug + ' card ' + n.id);
        assert.equal(prims[0].paint.stroke, s.stroke); assert.equal(prims[0].paint['stroke-width'], s.width);
        assert.equal(prims[0].paint['stroke-dasharray'], undefined, 'dash of ' + n.id);
        if (!slug.endsWith('-dark')) assert.equal(prims[0].paint.fill, s.fill); else assert.notEqual(prims[0].paint.fill, s.fill);
        const want = []; let c = n.y + PAD;
        if (n.head) { want.push([NAMES[KINDS.indexOf(n.kind)], n.x + PAD, c + 11, 11, 600]); c += n.head + 2; }
        n.titleLines.forEach((l, i) => { if (l) want.push([l, n.x + PAD, c + s.size + s.line * i, s.size, s.weight]); });
        c += s.line * n.titleLines.length;
        if (n.badgeLines.length) {
            // Section 4: the badge: a rounded rectangle (radius 6, 1 wide) at (x + 10, c + 4) as wide as its widest line plus 12 (at most the space inside the card), 12 + 14 per line high.
            const bw = Math.min(n.w - 2 * PAD, Math.ceil(Math.max(...n.badgeLines.map(l => estimate(l, 11)))) + 2 * BP), bx = n.x + PAD, by = c + 4;
            const shape = prims.filter(q => q.kind !== 'text')[1]; sameNums(shape.d, nums(roundedPath(bx, by, bw, n.badgeH, 6)), slug + ' badge ' + n.id);
            const [fill, stroke] = BADGE[n.decision] ?? ['#ffffff', '#64748b'];
            assert.equal(shape.paint['stroke-width'], 1);
            if (!slug.endsWith('-dark')) { assert.equal(shape.paint.fill, fill); assert.equal(shape.paint.stroke, stroke); }
            n.badgeLines.forEach((l, i) => want.push([l, bx + BP, by + BP + 11 + BL * i, 11, 700]));
            c += 4 + n.badgeH;
        }
        n.detailLines.forEach((l, i) => want.push([l, n.x + PAD, c + 4 + 11 + 14 * i, 11]));
        const runs = prims.filter(q => q.kind === 'text').flatMap(q => q.runs);
        assert.equal(runs.length, want.length, slug + ' texts of ' + n.id);
        want.forEach((w, i) => { assert.equal(runs[i].text, w[0]); near(runs[i].x, w[1], w[0] + ' x'); near(runs[i].y, w[2], w[0] + ' y'); assert.equal(runs[i].style['font-size'], w[3]); if (w[4]) assert.equal(runs[i].style['font-weight'], w[4]); });
        assert.equal(prims.filter(q => q.kind !== 'text').length, n.badgeLines.length ? 2 : 1, 'only the card, the badge and the texts on ' + n.id);
    }
    // Section 6: the links.
    m.c.relations.forEach(l => {
        const A = m.byId.get(l.from), Z = m.byId.get(l.to); if (!A || !Z) return;
        const prims = item(scene, l.id).primitives;
        if (m.parentOf.get(Z.id) === A.id) sameNums(prims[0].d, [A.x + A.w / 2, A.y + A.h, m.rowTop[A.depth] + m.rowHeight[A.depth] + LEVEL / 2, Z.x + Z.w / 2, Z.y], slug + ' link ' + l.id);
        else { sameNums(prims[0].d, [A.x + A.w / 2, A.y + A.h, Z.x + Z.w / 2, Z.y], slug + ' dashed ' + l.id); assert.equal(prims[0].paint['stroke-dasharray'], '4 3'); assert.equal(prims[0].paint.stroke, '#b91c1c'); }
    });
    // Section 7: the caption.
    const left = Math.min(...m.nodes.map(n => n.x)), bottom = Math.max(...m.nodes.map(n => n.y + n.h));
    const cap = scene.items.find(i => i.primitives.some(q => q.kind === 'text' && q.runs[0].text === caption)).primitives;
    sameNums(cap[0].d, nums(roundedPath(left, bottom + 24, Math.round((estimate(caption, 13) + 16) * 100) / 100, 28, 6)), 'caption box');
    near(cap[1].runs[0].x, left + 8, 'caption x'); near(cap[1].runs[0].y, bottom + 24 + 19, 'caption y');
    return m;
}
const n1 = (n, one, many) => `${n} ${n === 1 ? one : many}`;
const CAP = (h, e, c, o) => `${n1(h, 'hypothesis', 'hypotheses')}, ${n1(e, 'experiment', 'experiments')}, ${n1(c, 'criterion', 'criteria')}, ${n1(o, 'observation', 'observations')}`;

test('worked example 1: the smallest record: a hypothesis, an experiment and a criterion, the links and the caption', () => {
    const m = check('exp-small', CAP(1, 1, 1, 0)), h = m.byId.get('h'), e = m.byId.get('e'), c = m.byId.get('c');
    assert.deepEqual([h, e, c].map(n => [n.x, n.y, n.w, n.h]), [[32, 64, 232, 76], [32, 188, 232, 74], [32, 310, 232, 74]]); assert.deepEqual(m.rowTop, [64, 188, 310]);
});
test('worked example 2: the full record: two trees side by side, a badge and reasons, statuses, methods, dates and sources, and the caption', () => {
    const m = check('exp-full', CAP(2, 3, 3, 3)), at = id => m.byId.get(id);
    assert.deepEqual(['h1', 'h2', 'e1', 'e2', 'e3', 'c1', 'o1', 'c2', 'o2', 'c3', 'o3'].map(id => [at(id).x, at(id).y, at(id).h]), [[416, 64, 152], [1184, 64, 152], [160, 264, 116], [672, 264, 120], [1184, 264, 120], [32, 432, 74], [288, 432, 106], [544, 432, 74], [800, 432, 106], [1056, 432, 74], [1312, 432, 88]]);
    assert.deepEqual(m.rowTop, [64, 264, 432]);
});
test('worked example 3: a decision is a badge with the word as written; warnings and errors change no place', () => {
    check('exp-inconclusive', CAP(1, 1, 1, 1)); check('exp-no-decision', CAP(1, 1, 1, 0)); check('exp-no-observation', CAP(1, 1, 1, 0)); check('exp-no-reason', CAP(1, 1, 1, 1));
    const b = check('exp-bad-decision', CAP(1, 1, 1, 1)); assert.deepEqual(b.byId.get('h').badgeLines, ['Decision: probably']);
    check('exp-decision-on-experiment', CAP(1, 1, 1, 0)); check('exp-no-criterion', CAP(1, 1, 0, 1)); check('exp-no-experiment', CAP(1, 0, 0, 0)); check('exp-status-on-hypothesis', CAP(1, 1, 1, 0)); check('exp-unknown-status', CAP(1, 1, 1, 0));
});
test('worked example 4: an unknown kind and an orphan: the nodes are drawn, each tree on its own', () => {
    const k = check('exp-unknown-kind', CAP(1, 0, 0, 0)); assert.equal(k.byId.get('x1').head, 0);
    const o = check('exp-orphan', CAP(1, 1, 1, 1)); assert.equal(o.parentOf.has('e'), false);
});
test('worked example 5: errors drawn as written: a wrong parent, a second parent and a circle are dashed red lines', () => {
    const w = check('exp-wrong-parent', CAP(1, 0, 0, 1)); assert.equal(w.parentOf.has('o'), false);
    const p = check('exp-two-parents', CAP(1, 2, 1, 1)); assert.equal(p.parentOf.get('o'), 'e');
    const c = check('exp-cycle', CAP(1, 2, 0, 0)); assert.equal(c.parentOf.get('e'), 'h');
});
test('worked example 6: observation details, long text, a long word, eight siblings, a note and the night theme', () => {
    check('exp-observation-details', CAP(1, 1, 1, 2));
    const l = check('exp-long-text', CAP(1, 1, 1, 1)); assert.ok(l.byId.get('h').titleLines.length >= 5);
    const w = check('exp-long-word', CAP(1, 1, 0, 0)); assert.ok(w.byId.get('e').w > 232);
    const s = check('exp-many-siblings', CAP(1, 8, 0, 0)); assert.equal(s.byId.get('e8').x - s.byId.get('e1').x, 7 * 256);
    check('exp-note', CAP(1, 1, 1, 1)); check('exp-dark', CAP(2, 3, 3, 3));
});
