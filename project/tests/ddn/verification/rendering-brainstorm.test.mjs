import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';

// Recomputes the worked examples of standard/presentation/rendering-brainstorm.md. The model is written from the chapter, not from the code: it sorts the ideas into blocks (section 3),
// sizes the cards (section 4), stacks the header, the blocks and the caption (section 5) and compares every item, text and outline with the committed scenes. The inputs are the
// conformance cases themselves (tooling/website/conformance-cases.mjs).
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..');
const dir = path.join(root, 'standard/conformance/scenes');
const load = slug => JSON.parse(readFileSync(path.join(dir, readdirSync(dir).find(f => f.endsWith(`-${slug}.scene.json`))), 'utf8'));
const cases = (await import(pathToFileURL(path.join(root, 'tooling/website/conformance-cases.mjs')))).default;
const near = (a, b, what) => assert.ok(Math.abs(a - b) < 0.011, `${what}: ${a} vs ${b}`);

// Section 2: the label estimate and wrapping.
const estimate = (text, size) => [...text].reduce((sum, ch) => sum + (/[^\u0000-ɏ]/u.test(ch) ? 1 : /[MW@#%]/.test(ch) ? .9 : /[il.,' :;]/.test(ch) ? .4 : .65) * size, 0) + 8;
const words = text => text.split(/\s+/).filter(Boolean);
function wrap(text, limit, size) {
    const lines = []; let current = '';
    for (const word of words(text)) { if (current && estimate(current + ' ' + word, size) > limit) { lines.push(current); current = word; } else current = current ? current + ' ' + word : word; }
    if (current) lines.push(current);
    return lines.length ? lines : [''];
};
const roundedPath = (x, y, w, h, r) => `M${x + r},${y}H${x + w - r}Q${x + w},${y} ${x + w},${y + r}V${y + h - r}Q${x + w},${y + h} ${x + w - r},${y + h}H${x + r}Q${x},${y + h} ${x},${y + h - r}V${y + r}Q${x},${y} ${x + r},${y}Z`;
const PAD = 12, CP = 10, GAP = 12, PER_ROW = 4, MIN_W = 200;

function model(slug) {
    const c = cases.find(x => x.slug === slug);
    const prompt = (c.view.projection.options.prompt ?? '').trim();
    const ideas = c.elements.filter(e => e.role === 'object').map(e => { const x = e.def.metadata.x_brain; const t = s => (typeof s === 'string' ? s.trim() : ''); return {id: e.id, text: (e.title ?? '').trim(), contributor: t(x.contributor), note: t(x.note), status: t(x.status), round: t(x.round), members: (e.def.members ?? []).map(m => m.id.replace('conf::', ''))}; });
    const rounds = c.elements.filter(e => e.role === 'container').map(e => ({id: e.id, heading: (e.title ?? '').trim(), members: e.def.members.map(m => m.id.replace('conf::', ''))}));
    const byId = new Map(ideas.map(i => [i.id, i]));
    // Section 3: the blocks.
    const holder = new Map(); for (const r of rounds) for (const m of r.members) if (byId.has(m) && !holder.has(m)) holder.set(m, r.id);
    const inIdea = new Set(); for (const i of ideas) for (const m of i.members) if (byId.has(m) && !holder.has(m)) inIdea.add(m);
    const placed = new Set();
    const put = (id, list) => { if (placed.has(id) || !byId.has(id)) return; placed.add(id); list.push(byId.get(id)); for (const m of byId.get(id).members) if (byId.has(m) && !holder.has(m)) put(m, list); };
    const plain = [], byText = new Map(), blocks = [];
    for (const i of ideas) if (!holder.has(i.id) && !inIdea.has(i.id)) { if (i.round) { if (!byText.has(i.round)) byText.set(i.round, []); put(i.id, byText.get(i.round)); } else put(i.id, plain); }
    const roundBlocks = rounds.map(r => { const list = []; for (const m of r.members) if (holder.get(m) === r.id) put(m, list); return {heading: r.heading, list, round: r.id}; });
    for (const i of ideas) put(i.id, plain);
    if (plain.length) blocks.push({heading: '', list: plain, round: undefined});
    for (const [t, list] of byText) blocks.push({heading: t, list, round: undefined});
    blocks.push(...roundBlocks);
    const all = blocks.flatMap(b => b.list);
    // Section 4: the sizes.
    const details = i => [i.contributor ? `From: ${i.contributor}` : '', i.note].filter(Boolean);
    let w = MIN_W;
    for (const i of all) for (const [t, s] of [[i.text, 13], [i.status, 11], ...details(i).map(d => [d, 11])]) w = Math.max(w, Math.ceil(Math.max(0, ...words(t).map(x => estimate(x, s)))) + 2 * CP);
    let blockW = PER_ROW * w + (PER_ROW - 1) * GAP + 2 * PAD;
    for (const [t, s] of [[prompt, 16], ...blocks.map(b => [b.heading, 14])]) blockW = Math.max(blockW, Math.ceil(Math.max(0, ...words(t).map(x => estimate(x, s)))) + 2 * PAD);
    const out = {prompt, w, blockW, blocks, items: [], caption: ''}, blockItems = [], cardItems = [];
    const left = 32; let y = 64;
    const text = (t, x, yy, size, weight, opacity) => ({t, x, y: yy, size, weight, opacity});
    if (prompt) {
        const lines = wrap(prompt, blockW - 2 * PAD, 16), h = CP + 16 + 20 * lines.length + CP;
        out.items.push({b: [left, y, blockW, h], runs: [text('Prompt', left + PAD, y + CP + 11, 11, 600, .75), ...lines.map((l, j) => text(l, left + PAD, y + CP + 16 + 16 + 20 * j, 16, 700))].filter(r => r.t), paths: [{fill: '#eff6ff', stroke: '#1d4ed8', sw: 1.5, r: 8}]});
        y += h + 16;
    }
    let bottom = prompt ? y - 16 : y;
    for (const block of blocks) {
        const heads = block.heading ? wrap(block.heading, blockW - 2 * PAD, 14) : [], headH = heads.length ? CP + 18 * heads.length + 6 : 0, cardsTop = y + (heads.length ? headH + 4 : PAD);
        const cards = block.list.map(i => { const tl = wrap(i.text, w - 2 * CP, 13), sm = details(i).flatMap(d => wrap(d, w - 2 * CP, 11)); return {i, tl, sm, h: Math.max(48, CP + (i.status ? 16 : 0) + 17 * tl.length + (sm.length ? 4 + 14 * sm.length : 0) + CP)}; });
        const placedCards = []; let top = cardsTop;
        for (let r = 0; r * PER_ROW < cards.length; r++) { const row = cards.slice(r * PER_ROW, (r + 1) * PER_ROW), h = Math.max(...row.map(k => k.h)); row.forEach((k, ci) => placedCards.push({k, x: left + PAD + ci * (w + GAP), y: top, h})); top += h + GAP; }
        const blockBottom = (cards.length ? top - GAP : cardsTop - 4) + PAD;
        blockItems.push({b: [left, y, blockW, blockBottom - y], runs: heads.map((l, j) => text(l, left + PAD, y + CP + 14 + 18 * j, 14, 600)).filter(r => r.t), paths: [{fill: '#f8fafc', stroke: '#cbd5e1', sw: 1, r: 8}]});
        for (const {k, x, y: cy, h} of placedCards) {
            const runs = []; let c = cy + CP;
            if (k.i.status) { runs.push(text(k.i.status, x + CP, c + 11, 11, 600, .75)); c += 16; }
            k.tl.forEach((l, j) => l && runs.push(text(l, x + CP, c + 13 + 17 * j, 13)));
            c += 17 * k.tl.length;
            k.sm.forEach((l, j) => runs.push(text(l, x + CP, c + 4 + 11 + 14 * j, 11, undefined, .7)));
            const parked = k.i.status === 'parked';
            cardItems.push({b: [x, cy, w, h], runs, paths: [{fill: parked ? '#f8fafc' : '#fffbeb', stroke: parked ? '#64748b' : '#b45309', sw: 1.5, r: 6, dash: parked ? '4 3' : undefined}]});
        }
        y = blockBottom + 16; bottom = blockBottom;
    }
    const rounds_ = blocks.filter(b => b.heading || b.round).length, plural = (n, a, b) => `${n} ${n === 1 ? a : b}`;
    out.caption = `${plural(all.length, 'idea', 'ideas')} in ${plural(rounds_, 'round', 'rounds')} (${all.filter(i => i.status === 'parked').length} parked)`;
    out.items.push(...blockItems, ...cardItems, {b: [left, bottom + 24, estimate(out.caption, 13) + 16, 28], runs: [text(out.caption, left + 8, bottom + 24 + 19, 13, 600)], paths: [{fill: '#f8fafc', stroke: '#94a3b8', sw: 1, r: 6}]});
    return out;
}

function compare(slug) {
    const m = model(slug), scene = load(slug), items = scene.items.slice(1);
    assert.equal(items.length, m.items.length, `${slug}: item count`);
    m.items.forEach((e, n) => {
        const it = items[n], b = it.bounds;
        [b.x, b.y, b.width, b.height].forEach((v, k) => near(v, e.b[k], `${slug} item ${n} bounds ${k}`));
        const runs = it.primitives.filter(p => p.kind === 'text').flatMap(p => p.runs);
        assert.deepEqual(runs.map(r => r.text), e.runs.map(r => r.t), `${slug} item ${n} texts`);
        runs.forEach((r, k) => { near(r.x, e.runs[k].x, `${slug} item ${n} run ${k} x`); near(r.y, e.runs[k].y, `${slug} item ${n} run ${k} y`); near(r.style['font-size'], e.runs[k].size, `${slug} item ${n} run ${k} size`); if (e.runs[k].weight) near(r.style['font-weight'], e.runs[k].weight, `weight`); if (e.runs[k].opacity) near(r.style.opacity, e.runs[k].opacity, 'opacity'); });
        const shape = it.primitives.find(p => p.kind === 'path'), want = e.paths[0];
        { const got = shape.d.match(/-?\d+(?:\.\d+)?/g).map(Number), exp = roundedPath(e.b[0], e.b[1], e.b[2], e.b[3], want.r).match(/-?\d+(?:\.\d+)?/g).map(Number); assert.equal(got.length, exp.length); got.forEach((v, k) => near(v, exp[k], `${slug} item ${n} outline ${k}`)); }
        assert.equal(shape.paint.fill, want.fill); assert.equal(shape.paint.stroke, want.stroke); near(shape.paint['stroke-width'], want.sw, 'stroke width'); assert.equal(shape.paint['stroke-dasharray'], want.dash);
    });
    return m;
}
const SLUGS = ['brain-full', 'brain-small', 'brain-rounds-only', 'brain-round-text', 'brain-round-text-ignored', 'brain-anonymous', 'brain-details', 'brain-unknown-status', 'brain-unknown-kind', 'brain-no-prompt', 'brain-no-ideas', 'brain-empty-round', 'brain-duplicate', 'brain-round-in-round', 'brain-idea-in-idea', 'brain-long-idea', 'brain-long-prompt', 'brain-long-word', 'brain-many-ideas'];

test('every conformance case of the chapter is recomputed from the chapter: items, texts and outlines', () => { for (const slug of SLUGS) compare(slug); });
test('worked example 1, the smallest record: the header, one unlabelled block of two cards and the caption', () => {
    const m = compare('brain-small');
    assert.deepEqual(m.items.slice(0, 4).map(i => i.b), [[32, 64, 860, 56], [32, 136, 860, 79], [44, 148, 200, 55], [256, 148, 200, 55]]);
    near(m.items[4].b[2], 251.5, 'caption width');
    assert.equal(m.caption, '2 ideas in 0 rounds (0 parked)');
});
test('worked example 2, the full record: two cards of the first row are 212 apart; a parked card is dashed', () => {
    const m = compare('brain-full');
    assert.equal(m.blockW, 860);
    assert.equal(m.items.filter(i => i.paths[0].dash).length, 2);
    assert.equal(m.caption, '9 ideas in 2 rounds (2 parked)');
});
test('worked example 3, the blocks: round text and the container rounds', () => {
    const t = model('brain-round-text'); assert.deepEqual(t.blocks.map(b => [b.heading, b.list.map(i => i.id).join('')]), [['', 'b'], ['Warm-up', 'ad'], ['Second go', 'c']]); assert.equal(t.caption, '4 ideas in 2 rounds (0 parked)');
    const g = model('brain-round-text-ignored'); assert.deepEqual(g.blocks.map(b => [b.heading, b.list.map(i => i.id).join('')]), [['Some other round', 'b'], ['Round one', 'a']]);
});
test('worked example 4, many ideas wrap four to a row; a long word widens every card and the blocks', () => {
    const m = compare('brain-many-ideas'); const xs = m.items.filter(i => i.b[2] === 200).map(i => i.b[0]);
    assert.equal(xs.length, 13); assert.deepEqual([...new Set(xs)], [44, 256, 468, 680]);
    const l = compare('brain-long-word'); assert.ok(l.w > 200); assert.equal(l.blockW, 4 * l.w + 3 * 12 + 24);
});
test('nothing here ranks, groups or judges: the model has only the caption as a derived value', () => { assert.equal(model('brain-full').items.length, 1 + 3 + 9 + 1); });
