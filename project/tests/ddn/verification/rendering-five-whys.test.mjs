import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

// Recomputes the worked examples of standard/presentation/rendering-five-whys.md. The model is written from the chapter, not from the code: it sizes
// the nodes, places them with the tree layout, then draws the marks, the connectors and the caption by the chapter's numbers and compares them with
// the committed scenes.
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..');
const dir = path.join(root, 'standard/conformance/scenes');
const load = slug => JSON.parse(readFileSync(path.join(dir, readdirSync(dir).find(f => f.endsWith(`-${slug}.scene.json`))), 'utf8'));
const item = (scene, id) => scene.items.find(i => i.target === 'conf::' + id);
const texts = it => it.primitives.filter(p => p.kind === 'text').flatMap(p => p.runs.map(r => ({text: r.text, x: r.x, y: r.y, size: r.style['font-size'], weight: r.style['font-weight'], anchor: r.style['text-anchor'], opacity: r.style.opacity, decoration: r.style['text-decoration']})));
const near = (a, b, what) => assert.ok(Math.abs(a - b) < 0.011, `${what}: ${a} vs ${b}`);
const same = (a, b, what) => { assert.deepEqual(Object.keys(a).sort(), Object.keys(b).sort(), what); for (const k of Object.keys(b)) near(a[k], b[k], `${what} ${k}`); };

// Section 2: the label estimate and wrapping.
const estimate = (text, size) => [...text].reduce((sum, ch) => sum + (/[^\u0000-ɏ]/u.test(ch) ? 1 : /[MW@#%]/.test(ch) ? .9 : /[il.,' :;]/.test(ch) ? .4 : .65) * size, 0) + 8;
function wrap(text, limit, size) {
    const lines = []; let current = '';
    for (const word of text.split(/\s+/).filter(Boolean)) { if (current && estimate(current + ' ' + word, size) > limit) { lines.push(current); current = word; } else current = current ? current + ' ' + word : word; }
    if (current) lines.push(current);
    return lines.length ? lines : [''];
};
// Section 3: the constants.
const PAD = 10, GAP = 56, ROW_GAP = 16, LINE_NOTE = 14;
const KINDS = {problem: {W: 250, size: 14, line: 18, minH: 52, icon: 24, right: 0}, why: {W: 250, size: 13, line: 17, minH: 52, icon: 24, right: 26}, evidence: {W: 190, size: 12, line: 15, minH: 34, icon: 18, right: 0}, action: {W: 220, size: 13, line: 17, minH: 44, icon: 18, right: 0}};
// Sections 3 and 4: sizes, then the tree layout. `nodes` are {id, kind, status, title, note, owner} in the order written, `links` are [parent, child].
function model(nodes, links) {
    const placed = nodes.map(n => {
        const k = KINDS[n.kind], limit = k.W - PAD - k.icon - 8 - PAD - k.right;
        const titleLines = wrap(n.title, limit, k.size), noteLines = n.note ? wrap(n.note, limit, 11) : [], ownerLines = n.kind === 'action' && n.owner ? wrap('Owner: ' + n.owner, limit, 11) : [];
        const c = PAD + k.line * titleLines.length + (noteLines.length ? 4 + LINE_NOTE * noteLines.length : 0) + (ownerLines.length ? 4 + LINE_NOTE * ownerLines.length : 0) + PAD;
        return {...n, ...k, titleLines, noteLines, ownerLines, w: k.W, h: Math.max(k.minH, c)};
    });
    const idx = new Map(placed.map((p, i) => [p.id, i])), out = placed.map(() => []), inn = placed.map(() => []);
    for (const [a, b] of links) { const i = idx.get(a), j = idx.get(b); if (i !== undefined && j !== undefined && i !== j && !out[i].includes(j)) { out[i].push(j); inn[j].push(i); } }
    const maxW = Math.max(...placed.map(p => p.w)), maxH = Math.max(...placed.map(p => p.h)), stepX = maxW + GAP, stepY = maxH + ROW_GAP;
    const roots = placed.map((_, i) => i).filter(i => !inn[i].length); if (!roots.length) roots.push(0);
    const depth = new Map(), parent = new Map();
    for (const r of [...roots, ...placed.map((_, i) => i)]) { if (depth.has(r)) continue; depth.set(r, 0); const q = [r]; for (let a = 0; a < q.length; a++) for (const c of out[q[a]]) if (!depth.has(c)) { parent.set(c, q[a]); depth.set(c, depth.get(q[a]) + 1); q.push(c); } }
    const kids = placed.map(() => []); for (const [c, p] of parent) kids[p].push(c);
    const breadth = new Map(); let leaf = 0;
    const walk = i => { if (kids[i].length) { kids[i].forEach(walk); breadth.set(i, (breadth.get(kids[i][0]) + breadth.get(kids[i].at(-1))) / 2); } else breadth.set(i, leaf++); };
    placed.map((_, i) => i).filter(i => !parent.has(i)).forEach(walk);
    const cx = i => depth.get(i) * stepX + (maxW - placed[i].w) / 2, cy = i => breadth.get(i) * stepY + (maxH - placed[i].h) / 2;
    const minX = Math.min(...placed.map((_, i) => cx(i))), minY = Math.min(...placed.map((_, i) => cy(i)));
    placed.forEach((p, i) => { p.x = cx(i) - (minX - 32) - (maxW - p.w) / 2; p.y = cy(i) - (minY - 64); });
    // Levels: the whys on the way from the problem.
    const level = new Map(), seen = new Set(), q = [];
    placed.forEach((p, i) => { if (p.kind === 'problem') { seen.add(i); level.set(i, 0); q.push(i); } });
    for (let a = 0; a < q.length; a++) for (const c of out[q[a]]) if (!seen.has(c)) { seen.add(c); level.set(c, level.get(q[a]) + (placed[c].kind === 'why' ? 1 : 0)); q.push(c); }
    placed.forEach((p, i) => { p.level = p.kind === 'why' ? level.get(i) ?? 0 : 0; p.status = p.kind === 'why' ? p.status ?? 'proposed' : ''; });
    const whys = placed.filter(p => p.kind === 'why');
    return {placed, links: links.filter(([a, b]) => idx.has(a) && idx.has(b) && a !== b).map(([a, b]) => [placed[idx.get(a)], placed[idx.get(b)]]), deepest: Math.max(0, ...whys.map(p => p.level)), supported: whys.filter(p => p.status === 'supported').length, rejected: whys.filter(p => p.status === 'rejected').length, maxW, maxH};
}
const GREEN = '#15803d', RED = '#b91c1c', SLATE = '#64748b';
// `shifted`: a link that goes back reaches left of the tree and the view moves the whole picture right by a transform on each item (the chapter leaves the amount open): the bounds are then the model's plus one common amount, the primitives are not moved.
function compare(slug, nodes, links, notes = [], shifted = false) {
    const scene = load(slug), m = model(nodes, links), dark = slug.endsWith('dark'); m.dx = 0;
    if (shifted) { const dx = item(scene, nodes[0].id).bounds.x - m.placed[0].x; assert.ok(dx > 0 && dx <= 32, 'shift ' + dx); m.dx = dx; }
    for (const p of m.placed) {
        const it = item(scene, p.id); assert.ok(it, `${slug} ${p.id}`);
        same(it.bounds, {x: p.x + m.dx, y: p.y, width: p.w, height: p.h}, `${slug} ${p.id} bounds`);
        const tx = texts(it), icx = p.x + PAD + p.icon / 2, icy = p.y + PAD + (p.kind === 'evidence' || p.kind === 'action' ? 9 : 11), tX = p.x + PAD + p.icon + 8; let k = 0;
        const outline = it.primitives.find(q => q.kind === 'path'); assert.match(outline.d, new RegExp(`^M${p.x + 8},${p.y}H${p.x + p.w - 8}Q`.replace(/\./g, '\\.')), `${slug} ${p.id} outline`);
        if (p.kind === 'problem') { assert.equal(tx[k].text, '?'); near(tx[k].x, icx, 'question x'); near(tx[k].y, icy + 5, 'question y'); assert.equal(tx[k].size, 15); assert.equal(tx[k].weight, 700); k++; if (!dark) assert.equal(outline.paint['stroke-width'], 2.5); }
        if (p.kind === 'why') {
            assert.equal(tx[k].text, p.level ? String(p.level) : '–', `${slug} ${p.id} level`); near(tx[k].x, icx, 'level x'); near(tx[k].y, icy + 4.5, 'level y'); assert.equal(tx[k].size, 12); assert.equal(tx[k].weight, 700); assert.equal(tx[k].anchor, 'middle'); k++;
            const rings = it.primitives.filter(q => q.kind === 'ellipse'), badge = rings[0], mark = rings[1], mx = p.x + p.w - PAD - 9, my = p.y + PAD + 11;
            same(badge.bounds, {x: icx - 11, y: icy - 11, width: 22, height: 22}, `${slug} ${p.id} badge`);
            same(mark.bounds, {x: mx - 9, y: my - 9, width: 18, height: 18}, `${slug} ${p.id} mark`);
            if (!dark) { assert.equal(mark.paint.fill, p.status === 'supported' ? GREEN : '#ffffff'); assert.equal(mark.paint.stroke, p.status === 'supported' ? GREEN : p.status === 'rejected' ? RED : SLATE); assert.equal(outline.paint.stroke, p.status === 'supported' ? GREEN : p.status === 'rejected' ? RED : SLATE); }
            const strokes = it.primitives.filter(q => q.kind === 'path').slice(1).map(q => q.d);
            assert.deepEqual(strokes, p.status === 'supported' ? [`M${mx - 5},${my}L${mx - 1.5},${my + 4}`, `M${mx - 1.5},${my + 4}L${mx + 5},${my - 4}`] : p.status === 'rejected' ? [`M${mx - 4},${my - 4}L${mx + 4},${my + 4}`, `M${mx - 4},${my + 4}L${mx + 4},${my - 4}`] : [], `${slug} ${p.id} status strokes`);
        }
        if (p.kind === 'evidence') { const x0 = icx - 6, y0 = icy - 8; assert.ok(it.primitives.some(q => q.kind === 'path' && q.d === `M${x0},${y0}H${x0 + 8}L${x0 + 12},${y0 + 4}V${y0 + 15}H${x0}Z`), `${slug} ${p.id} document mark`); }
        if (p.kind === 'action') assert.ok(it.primitives.some(q => q.kind === 'path' && q.d === `M${icx - 8},${icy}L${icx + 4},${icy}`), `${slug} ${p.id} arrow shaft`);
        let c = p.y + PAD;
        p.titleLines.forEach((l, i) => { assert.equal(tx[k].text, l); near(tx[k].x, tX, 'title x'); near(tx[k].y, c + p.size + p.line * i, 'title y'); assert.equal(tx[k].size, p.size); assert.equal(tx[k].weight, p.kind === 'problem' ? 700 : 400); assert.equal(tx[k].decoration, p.status === 'rejected' ? 'line-through' : undefined, 'strike'); assert.equal(tx[k].opacity, p.status === 'rejected' ? 0.75 : undefined); k++; });
        c += p.line * p.titleLines.length;
        if (p.noteLines.length) { p.noteLines.forEach((l, i) => { assert.equal(tx[k].text, l); near(tx[k].x, tX, 'note x'); near(tx[k].y, c + 4 + 11 + LINE_NOTE * i, 'note y'); assert.equal(tx[k].size, 11); assert.equal(tx[k].opacity, 0.7); k++; }); c += 4 + LINE_NOTE * p.noteLines.length; }
        if (p.ownerLines.length) { p.ownerLines.forEach((l, i) => { assert.equal(tx[k].text, l); near(tx[k].x, tX, 'owner x'); near(tx[k].y, c + 4 + 11 + LINE_NOTE * i, 'owner y'); assert.equal(tx[k].size, 11); assert.equal(tx[k].weight, 600); assert.equal(tx[k].opacity, 0.85); k++; }); c += 4 + LINE_NOTE * p.ownerLines.length; }
        assert.equal(tx.length, k, `${slug} ${p.id} text count`); assert.equal(Math.max(p.minH, c + PAD - p.y), p.h, `${slug} ${p.id} height`);
    }
    // Section 6: the connectors.
    links.forEach(([a, b], i) => {
        const pa = m.placed.find(p => p.id === a), pb = m.placed.find(p => p.id === b), it = scene.items.find(q => q.layer === 'relations' && q.primitives.some(r => r.kind === 'path' && r.d.startsWith(`M${pa.x + pa.w},${pa.y + pa.h / 2}H${pb.x - GAP / 2}V${pb.y + pb.h / 2}H${pb.x}`)));
        assert.ok(it, `${slug} link ${a} to ${b}`);
    });
    // Section 7: the caption.
    const text = `Deepest level: ${m.deepest} · ${m.supported} supported · ${m.rejected} rejected`, cap = scene.items.find(i => texts(i)[0]?.text === text); assert.ok(cap, `${slug} caption ${text}`);
    const left = Math.min(...m.placed.map(p => p.x)), right = Math.max(...m.placed.map(p => p.x + p.w)), top = Math.min(...m.placed.map(p => p.y)), bottom = Math.max(...m.placed.map(p => p.y + p.h));
    same(cap.bounds, {x: left + m.dx, y: bottom + 24, width: estimate(text, 13) + 16, height: 28}, `${slug} caption bounds`); near(texts(cap)[0].x, left + 8, 'caption x'); near(texts(cap)[0].y, bottom + 24 + 19, 'caption y'); assert.equal(texts(cap)[0].size, 13); assert.equal(texts(cap)[0].weight, 600);
    // Section 8: notes.
    notes.forEach((n, i) => { const it = item(scene, n); same(it.bounds, {x: right + 24, y: top + i * 80, width: 220, height: 60}, `${slug} note`); });
    return m;
}
const N = (id, kind, title, o = {}) => ({id, kind, title, ...o});
const CHAIN = [N('p', 'problem', 'Trucks leave the yard late'), N('w1', 'why', 'Loading takes too long'), N('w2', 'why', 'Orders are picked in the wrong order'), N('w3', 'why', 'The pick sheet lists items by product code'), N('w4', 'why', 'Nobody has looked at the sheet since the move')];
const CHAIN_L = [['p', 'w1'], ['w1', 'w2'], ['w2', 'w3'], ['w3', 'w4']];
const BRANCH = [N('p', 'problem', 'Trucks leave the yard late'), N('a', 'why', 'Loading takes too long'), N('b', 'why', 'Drivers arrive after the slot'), N('c', 'why', 'Bad weather slows the trucks'), N('a1', 'why', 'Orders are picked in the wrong order'), N('a2', 'why', 'Only one dock door is open'), N('b1', 'why', 'The slot list is sent too late')];
const BRANCH_L = [['p', 'a'], ['p', 'b'], ['p', 'c'], ['a', 'a1'], ['a', 'a2'], ['b', 'b1']];

test('a single chain: the problem and four whys, levels 1 to 4, the caption says 4, the cell is as tall as the tallest node and every node is centred in it', () => {
    const m = compare('whys-chain', CHAIN, CHAIN_L);
    assert.deepEqual(m.placed.map(p => p.h), [56, 54, 54, 71, 71]); assert.equal(m.maxH, 71); assert.deepEqual(m.placed.map(p => p.x), [32, 338, 644, 950, 1256]);
    assert.deepEqual(m.placed.map(p => p.y), [71.5, 72.5, 72.5, 64, 64]); assert.equal(m.deepest, 4);
});
test('competing explanations: the problem has three answers, a has two; each parent is centred on the first and last of its children', () => {
    const m = compare('whys-branch', BRANCH, BRANCH_L);
    const at = id => m.placed.find(p => p.id === id);
    near(at('a').y + at('a').h / 2, (at('a1').y + at('a1').h / 2 + at('a2').y + at('a2').h / 2) / 2, 'a centred');
    near(at('p').y + at('p').h / 2, (at('a').y + at('a').h / 2 + at('c').y + at('c').h / 2) / 2, 'problem centred');
    assert.equal(m.deepest, 2);
});
test('the three statuses and evidence', () => {
    const m = compare('whys-status', [N('p', 'problem', 'Trucks leave the yard late'), N('a', 'why', 'Loading takes too long', {status: 'supported'}), N('b', 'why', 'Drivers arrive after the slot', {status: 'proposed'}), N('c', 'why', 'Bad weather slows the trucks', {status: 'rejected'}), N('e', 'evidence', 'Dock log for the week')], [['p', 'a'], ['p', 'b'], ['p', 'c'], ['a', 'e']]);
    assert.equal(m.supported, 1); assert.equal(m.rejected, 1);
});
test('evidence is narrower and has a document mark; an action has an arrow mark, its owner; notes are drawn under any title', () => {
    const m = compare('whys-kinds', [N('p', 'problem', 'Trucks leave the yard late', {note: 'Eleven late departures last week'}), N('a', 'why', 'Orders are picked in the wrong order', {status: 'supported', note: 'Seen on three shifts'}), N('e', 'evidence', 'Time study of 40 picks', {note: 'Walking took 38 percent of the time'}), N('x', 'action', 'Sort the pick sheet by aisle', {owner: 'Omar', note: 'Start on the night shift'})], [['p', 'a'], ['a', 'e'], ['a', 'x']]);
    assert.deepEqual(m.placed.map(p => p.w), [250, 250, 190, 220]);
});
test('seven levels: the caption says 7 and the deepest node is the last', () => {
    const names = ['The address was copied from an old order', 'The order was copied to save time', 'The form has no search', 'The search was removed in an update', 'The update was not tested with real data', 'There is no test data set', 'Nobody owns the test data'];
    const m = compare('whys-deep', [N('p', 'problem', 'The report was sent to the wrong customer'), ...names.map((t, i) => N('w' + (i + 1), 'why', t))], [['p', 'w1'], ...[1, 2, 3, 4, 5, 6].map(i => ['w' + i, 'w' + (i + 1)])]);
    assert.equal(m.deepest, 7);
});
test('warnings and errors do not change the drawing rules: the same places and marks', () => {
    compare('whys-no-evidence', [N('p', 'problem', 'Trucks leave the yard late'), N('a', 'why', 'Loading takes too long', {status: 'supported'})], [['p', 'a']]);
    compare('whys-action-warning', [N('p', 'problem', 'Trucks leave the yard late'), N('a', 'why', 'Loading takes too long'), N('x', 'action', 'Open a second dock door', {owner: 'Omar'})], [['p', 'a'], ['a', 'x']]);
    compare('whys-status-warning', [N('p', 'problem', 'Trucks leave the yard late'), N('a', 'why', 'Loading takes too long', {status: 'supported'}), N('e', 'evidence', 'Dock log for the week')], [['p', 'a'], ['a', 'e']]);
});
test('two problems start two trees one under the other; a cycle has dashes for levels; a node with two parents is under the first that reached it; a node with no parent is a tree of its own; no problem gives dashes', () => {
    const two = compare('whys-two-problems', [N('p', 'problem', 'Trucks leave the yard late'), N('q', 'problem', 'Pickers work overtime'), N('a', 'why', 'Loading takes too long'), N('b', 'why', 'Shifts start late')], [['p', 'a'], ['q', 'b']]);
    assert.ok(two.placed.find(p => p.id === 'q').y > two.placed.find(p => p.id === 'p').y);
    const cyc = compare('whys-cycle', [N('p', 'problem', 'Trucks leave the yard late'), N('a', 'why', 'Loading takes too long'), N('b', 'why', 'Orders are picked in the wrong order'), N('c', 'why', 'The sheet is out of date')], [['p', 'a'], ['b', 'c'], ['c', 'b']], [], true);
    assert.deepEqual(cyc.placed.map(p => p.level), [0, 1, 0, 0]);
    compare('whys-two-parents', [N('p', 'problem', 'Trucks leave the yard late'), N('a', 'why', 'Loading takes too long'), N('b', 'why', 'Drivers arrive after the slot'), N('c', 'why', 'The slot list is wrong')], [['p', 'a'], ['p', 'b'], ['a', 'c'], ['b', 'c']]);
    compare('whys-no-parent', [...CHAIN.slice(0, 3), N('s', 'why', 'The dock door sticks')], [['p', 'w1'], ['w1', 'w2']]);
    const none = compare('whys-no-problem', [N('a', 'why', 'Loading takes too long'), N('b', 'why', 'Orders are picked in the wrong order')], [['a', 'b']]);
    assert.deepEqual(none.placed.map(p => p.level), [0, 0]); assert.equal(none.deepest, 0);
});
test('long titles, notes and owners wrap at their limits and the cell grows with the tallest node', () => {
    const m = compare('whys-long-titles', [N('p', 'problem', 'Trucks leave the yard more than fifteen minutes late on most days of the week', {note: 'Eleven late departures last week, nine of them on the night shift'}), N('a', 'why', 'Loading takes too long because the pick sheet sends the pickers back and forth across the whole warehouse', {status: 'supported', note: 'Confirmed with the shift leads and the dock supervisor'}), N('e', 'evidence', 'Time study of forty picks on the second shift with a stopwatch'), N('x', 'action', 'Sort the pick sheet by aisle and check it again after one month', {owner: 'Omar Haddad, night shift supervisor, ext. 4410'})], [['p', 'a'], ['a', 'e'], ['a', 'x']]);
    assert.ok(m.maxH > 100);
});
test('a note stands 24 right of the tree; the night theme keeps the places', () => {
    compare('whys-note', [...CHAIN], CHAIN_L, ['n1']);
    compare('whys-dark', BRANCH, BRANCH_L);
});
