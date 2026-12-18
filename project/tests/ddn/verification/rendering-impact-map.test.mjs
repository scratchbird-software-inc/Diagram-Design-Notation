import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';

// Recomputes the worked examples of standard/presentation/rendering-impact-map.md. The model is written from the chapter, not from the code: it finds the tree parent of each node,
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
const KINDS = ['goal', 'actor', 'impact', 'deliverable'];
const PARENTS = {goal: [], actor: ['goal'], impact: ['actor'], deliverable: ['impact']};
const STYLE = {
    goal: {size: 15, line: 19, min: 56, weight: 700, stroke: '#1d4ed8', fill: '#eff6ff', width: 2.5}, actor: {size: 14, line: 18, min: 52, weight: 600, stroke: '#6d28d9', fill: '#f5f3ff', width: 1.5},
    impact: {size: 14, line: 18, min: 52, weight: 600, stroke: '#0f766e', fill: '#f0fdfa', width: 1.5}, deliverable: {size: 14, line: 18, min: 52, weight: 600, stroke: '#b45309', fill: '#fffbeb', width: 1.5},
    plain: {size: 14, line: 18, min: 52, weight: 600, stroke: '#64748b', fill: '#ffffff', width: 1.5}};
const LEVELS = ['Goal', 'Who', 'How', 'What'];
const PAD = 10, MIN_W = 232, GAP = 24, LEVEL = 48, MARGIN = 56;

function model(slug) {
    const c = cases.find(x => x.slug === slug);
    // Section 1: the nodes in the order written and the links.
    const nodes = c.elements.filter(e => e.role === 'object').map(e => { const x = e.def.metadata.x_impact; return {id: e.id, title: e.title, ...x, written: x.kind, kind: KINDS.includes(x.kind) ? x.kind : ''}; });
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
        const details = [n.owner ? `Owner: ${n.owner}` : '', n.measure ? `Measure: ${n.measure}` : '', n.status ? `Status: ${n.status}` : '', n.evidence ? `Evidence: ${n.evidence}` : '', n.note ?? ''].filter(Boolean);
        const widest = Math.max(0, ...words(n.title).map(w => estimate(w, s.size)), ...details.flatMap(d => words(d).map(w => estimate(w, 11))));
        n.w = Math.max(MIN_W, Math.ceil(widest) + 2 * PAD); const limit = n.w - 2 * PAD;
        n.s = s; n.titleLines = wrap(n.title, limit, s.size); n.detailLines = details.flatMap(d => wrap(d, limit, 11)); n.head = n.kind ? 16 : 0;
        n.h = Math.max(s.min, PAD + (n.head ? n.head + 2 : 0) + s.line * n.titleLines.length + (n.detailLines.length ? 4 + 14 * n.detailLines.length : 0) + PAD);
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
    for (const n of nodes) { n.x = 32 + MARGIN + breadth.get(n.id) * (cell + GAP) + (cell - n.w) / 2; n.y = rowTop[n.depth]; }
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
        if (n.head) { want.push([['Goal', 'Actor', 'Impact', 'Deliverable'][KINDS.indexOf(n.kind)], n.x + PAD, c + 11, 11]); c += n.head + 2; }
        n.titleLines.forEach((l, i) => { if (l) want.push([l, n.x + PAD, c + s.size + s.line * i, s.size]); });
        c += s.line * n.titleLines.length;
        n.detailLines.forEach((l, i) => want.push([l, n.x + PAD, c + 4 + 11 + 14 * i, 11]));
        const runs = prims.filter(q => q.kind === 'text').flatMap(q => q.runs);
        assert.equal(runs.length, want.length, slug + ' texts of ' + n.id);
        want.forEach((w, i) => { assert.equal(runs[i].text, w[0]); near(runs[i].x, w[1], w[0] + ' x'); near(runs[i].y, w[2], w[0] + ' y'); assert.equal(runs[i].style['font-size'], w[3]); });
        assert.equal(prims.filter(q => q.kind !== 'text').length, 1, 'only the card and the texts on ' + n.id);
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
    // Section 7: the words in the margin, at x = 0 and level with the top of each row plus 22.
    const margin = scene.items.find(i => i.primitives.some(q => q.kind === 'text' && q.runs[0].text === 'Goal' && q.runs[0].x < 32)).primitives.filter(q => q.kind === 'text').map(q => q.runs[0]);
    assert.deepEqual(margin.map(q => q.text), LEVELS.slice(0, m.rowTop.length));
    margin.forEach((q, r) => { near(q.x, 0, 'margin x'); near(q.y, m.rowTop[r] + PAD + 12, 'margin y'); assert.equal(q.style['font-size'], 12); assert.equal(q.style['font-weight'], 700); });
    return m;
}
const CAP = (a, i, d, s) => `${a} actor${a === 1 ? '' : 's'}, ${i} impact${i === 1 ? '' : 's'}, ${d} deliverable${d === 1 ? '' : 's'} (${s} shipped)`;

test('worked example 1: the smallest map: a goal, an actor and an impact, the links, the margin words and the caption', () => {
    const m = check('impact-small', CAP(1, 1, 0, 0)), g = m.byId.get('g'), a = m.byId.get('a1'), i = m.byId.get('i1');
    assert.deepEqual([g, a, i].map(n => [n.x, n.y, n.w, n.h]), [[88, 64, 232, 122], [88, 234, 232, 56], [88, 338, 232, 74]]); assert.deepEqual(m.rowTop, [64, 234, 338]);
});
test('worked example 2: the full map: breadth, rows as tall as the tallest card, statuses, evidence and the caption', () => {
    const m = check('impact-full', CAP(3, 4, 5, 2)), at = id => m.byId.get(id);
    assert.deepEqual(m.rowTop, [64, 234, 356, 478]);
    assert.deepEqual(['g', 'a1', 'a2', 'a3', 'i1', 'i2', 'd1', 'd5', 'd2', 'd3', 'd4'].map(id => [at(id).x, at(id).y, at(id).h]), [[760, 64, 122], [408, 234, 56], [856, 234, 74], [1112, 234, 56], [216, 356, 74], [600, 356, 74], [88, 478, 102], [344, 478, 120], [600, 478, 74], [856, 478, 88], [1112, 478, 88]]);
    assert.deepEqual(['d1', 'd2', 'd3', 'd4', 'd5'].map(id => at(id).status ?? ''), ['shipped', 'building', 'planned', 'idea', 'shipped']);
});
test('worked example 3: warnings change no place: a shipped deliverable with and without evidence, an unknown status, a status on an actor, a goal with no measure, empty actors and impacts', () => {
    check('impact-shipped', CAP(1, 1, 2, 2)); check('impact-unknown-status', CAP(1, 1, 1, 0)); check('impact-status-on-actor', CAP(1, 1, 1, 0)); check('impact-no-measure', CAP(1, 0, 0, 0)); check('impact-empty', CAP(2, 1, 0, 0));
});
test('worked example 4: no goal, two goals, an unknown kind: the nodes are drawn, each map on its own', () => {
    const n = check('impact-no-goal', CAP(2, 0, 0, 0)); assert.deepEqual(n.nodes.map(x => x.x), [88, 344]);
    const t = check('impact-two-goals', CAP(2, 0, 0, 0)); assert.equal(t.rowTop.length, 2);
    const k = check('impact-unknown-kind', CAP(0, 0, 0, 0)); assert.equal(k.byId.get('a1').head, 0);
});
test('worked example 5: errors drawn as written: a wrong parent, a second parent and a circle are dashed red lines; an orphan is a map of its own', () => {
    const w = check('impact-wrong-parent', CAP(1, 0, 1, 0)); assert.equal(w.parentOf.has('d1'), false);
    const p = check('impact-two-parents', CAP(1, 2, 1, 0)); assert.equal(p.parentOf.get('d1'), 'i1');
    const c = check('impact-cycle', CAP(1, 1, 0, 0)); assert.equal(c.parentOf.get('a1'), 'g');
    const o = check('impact-orphan', CAP(1, 1, 1, 0)); assert.equal(o.parentOf.has('i1'), false);
});
test('worked example 6: long text wraps and grows, a long word widens its card, eight siblings spread, a note and the night theme', () => {
    const l = check('impact-long-text', CAP(1, 1, 1, 1)); assert.ok(l.byId.get('g').titleLines.length >= 4);
    const w = check('impact-long-word', CAP(1, 0, 0, 0)); assert.ok(w.byId.get('a1').w > 232);
    const s = check('impact-many-siblings', CAP(8, 0, 0, 0)); assert.equal(s.byId.get('a8').x - s.byId.get('a1').x, 7 * 256);
    check('impact-dark', CAP(3, 4, 5, 2));
});
