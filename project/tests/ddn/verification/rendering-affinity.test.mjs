import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';

// Recomputes the worked examples of standard/presentation/rendering-affinity.md. The model is written from the chapter, not from the code: it sorts the notes into blocks and numbers them
// (section 3), sizes the cards and the blocks (sections 4 and 5), stacks the grid and the caption (sections 5 and 6) and compares every item, text and outline with the committed scenes.
// The inputs are the conformance cases themselves (tooling/website/conformance-cases.mjs).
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
const widest = (text, size) => Math.max(0, ...words(text).map(w => estimate(w, size)));
const roundedPath = (x, y, w, h, r) => `M${x + r},${y}H${x + w - r}Q${x + w},${y} ${x + w},${y + r}V${y + h - r}Q${x + w},${y + h} ${x + w - r},${y + h}H${x + r}Q${x},${y + h} ${x},${y + h - r}V${y + r}Q${x},${y} ${x + r},${y}Z`;
const PAD = 12, CP = 10, GAP = 8, BGAP = 16, PER_ROW = 4, MIN_W = 200, TAG = 6, TAG_GAP = 4;
const t = s => (typeof s === 'string' ? s.trim() : '');
const plural = (n, a, b) => `${n} ${n === 1 ? a : b}`;
const names = s => { const seen = new Set(), out = []; for (const part of t(s).split(',')) { const n = part.trim(); if (n && !seen.has(n.toLowerCase())) { seen.add(n.toLowerCase()); out.push(n); } } return out; };

function model(slug) {
    const c = cases.find(x => x.slug === slug);
    const notes = c.elements.filter(e => e.role === 'object').map((e, k) => { const x = e.def.metadata.x_affinity; return {id: e.id, number: k + 1, text: t(e.title), contributor: t(x.contributor), pin: t(x.pin), also: names(x.also), members: (e.def.members ?? []).map(m => m.id.replace('conf::', ''))}; });
    const groups = c.elements.filter(e => e.role === 'container').map(e => ({id: e.id, heading: t(e.title), remark: t(e.def.metadata.x_affinity.note), members: e.def.members.map(m => m.id.replace('conf::', ''))}));
    const byId = new Map(notes.map(n => [n.id, n]));
    // Section 3: the blocks.
    const holder = new Map(); for (const g of groups) for (const m of g.members) if (byId.has(m) && !holder.has(m)) holder.set(m, g.id);
    const inNote = new Set(); for (const n of notes) for (const m of n.members) if (byId.has(m) && !holder.has(m)) inNote.add(m);
    const placed = new Set();
    const put = (id, list) => { if (placed.has(id) || !byId.has(id)) return; placed.add(id); list.push(byId.get(id)); for (const m of byId.get(id).members) if (byId.has(m) && !holder.has(m)) put(m, list); };
    const blocks = groups.map(g => { const list = []; for (const m of g.members) if (holder.get(m) === g.id) put(m, list); return {id: g.id, heading: g.heading, remark: g.remark, list, ungrouped: false, also: 0}; });
    const loose = []; for (const n of notes) if (!holder.has(n.id) && !inNote.has(n.id)) put(n.id, loose); for (const n of notes) put(n.id, loose);
    // The also names: the first group with the title; not the own group.
    const first = new Map(); blocks.forEach((b, i) => { const k = b.heading.toLowerCase(); if (k && !first.has(k)) first.set(k, i); });
    const count = (n, own) => { for (const name of n.also) { const at = first.get(name.toLowerCase()); if (at === undefined || (own !== undefined && blocks[own].heading.toLowerCase() === name.toLowerCase())) continue; blocks[at].also++; } };
    blocks.forEach((b, i) => b.list.forEach(n => count(n, i))); loose.forEach(n => count(n, undefined));
    if (loose.length) blocks.push({id: undefined, heading: 'Ungrouped', remark: '', list: loose, ungrouped: true, also: 0});
    const all = blocks.flatMap(b => b.list);
    // Section 4: the sizes.
    const from = n => `From: ${n.contributor}`, pinT = n => `Pin: ${n.pin}`, tagT = a => `also: ${a}`;
    let w = MIN_W;
    for (const n of all) for (const [s, size, extra] of [[n.text, 13, 0], ...(n.contributor ? [[from(n), 11, 0]] : []), ...(n.pin ? [[pinT(n), 11, 0]] : []), ...n.also.map(a => [tagT(a), 11, 2 * TAG])]) w = Math.max(w, Math.ceil(widest(s, size)) + 2 * CP + extra);
    let blockW = w + 2 * PAD;
    for (const b of blocks) blockW = Math.max(blockW, Math.ceil(widest(b.heading, 14)) + 2 * PAD, Math.ceil(widest(b.remark, 11)) + 2 * PAD);
    w = blockW - 2 * PAD;
    const layoutCard = n => {
        const tl = wrap(n.text, w - 2 * CP, 13), fl = n.contributor ? wrap(from(n), w - 2 * CP, 11) : [], pl = n.pin ? wrap(pinT(n), w - 2 * CP, 11) : [];
        const tags = n.also.map(a => { const lines = wrap(tagT(a), w - 2 * CP - 2 * TAG, 11); return {lines, w: Math.ceil(Math.max(...lines.map(l => estimate(l, 11)))) + 2 * TAG, h: 14 * lines.length + 6}; });
        const h = Math.max(48, CP + 16 + 17 * tl.length + (fl.length ? 4 + 14 * fl.length : 0) + (pl.length ? 4 + 14 * pl.length : 0) + (tags.length ? 4 + tags.reduce((s, g) => s + g.h, 0) + TAG_GAP * (tags.length - 1) : 0) + CP);
        return {n, tl, fl, pl, tags, h};
    };
    const laid = blocks.map(b => {
        const hl = b.heading ? wrap(b.heading, blockW - 2 * PAD, 14) : [], rl = b.remark ? wrap(b.remark, blockW - 2 * PAD, 11) : [];
        const top = CP + 18 * hl.length + 2 + 14 + 14 * rl.length + 8, cards = b.list.map(layoutCard);
        return {b, hl, rl, top, cards, h: top + cards.reduce((s, k) => s + k.h, 0) + GAP * Math.max(0, cards.length - 1) + PAD};
    });
    const text = (tx, x, y, size, weight, opacity) => ({t: tx, x, y, size, weight, opacity});
    const left = 32; let y = 64, bottom = 64;
    const blockItems = [], cardItems = [];
    for (let r = 0; r * PER_ROW < laid.length; r++) {
        const row = laid.slice(r * PER_ROW, (r + 1) * PER_ROW), h = Math.max(...row.map(k => k.h));
        row.forEach((k, ci) => {
            const x = left + ci * (blockW + BGAP), runs = [];
            k.hl.forEach((l, j) => l && runs.push(text(l, x + PAD, y + CP + 14 + 18 * j, 14, 600)));
            const countY = y + CP + 18 * k.hl.length + 2 + 11;
            runs.push(text(`${plural(k.b.list.length, 'note', 'notes')}${k.b.also > 0 ? ` (+${k.b.also} also)` : ''}`, x + PAD, countY, 11, undefined, .75));
            k.rl.forEach((l, j) => runs.push(text(l, x + PAD, countY + 14 * (j + 1), 11, undefined, .7)));
            blockItems.push({b: [x, y, blockW, h], runs, paths: [{fill: '#f8fafc', stroke: k.b.ungrouped ? '#64748b' : '#cbd5e1', sw: 1, r: 8, dash: k.b.ungrouped ? '4 3' : undefined}]});
            let cy = y + k.top;
            for (const card of k.cards) {
                const cx = x + PAD, cr = []; cr.push(text('#' + card.n.number, cx + CP, cy + CP + 11, 11, 700, .75));
                let c = cy + CP + 16;
                card.tl.forEach((l, j) => l && cr.push(text(l, cx + CP, c + 13 + 17 * j, 13)));
                c += 17 * card.tl.length;
                if (card.fl.length) { card.fl.forEach((l, j) => cr.push(text(l, cx + CP, c + 4 + 11 + 14 * j, 11, undefined, .7))); c += 4 + 14 * card.fl.length; }
                if (card.pl.length) { card.pl.forEach((l, j) => cr.push(text(l, cx + CP, c + 4 + 11 + 14 * j, 11, 600))); c += 4 + 14 * card.pl.length; }
                const tagBoxes = [];
                if (card.tags.length) { c += 4; for (const g of card.tags) { g.lines.forEach((l, j) => cr.push(text(l, cx + CP + TAG, c + 2 + 11 + 14 * j, 11))); tagBoxes.push([cx + CP, c, g.w, g.h]); c += g.h + TAG_GAP; } }
                cardItems.push({b: [cx, cy, w, card.h], runs: cr, pin: card.n.pin ? [cx + w - CP - 5, cy + CP] : undefined, tagBoxes, paths: [{fill: '#fffbeb', stroke: '#b45309', sw: 1.5, r: 6}]});
                cy += card.h + GAP;
            }
        });
        y += h + BGAP; bottom = y - BGAP;
    }
    const groupsN = groups.length, caption = `${plural(groupsN, 'group', 'groups')}, ${plural(all.length, 'note', 'notes')}, ${plural(all.filter(n => n.pin).length, 'pin', 'pins')}`;
    const items = [...blockItems, ...cardItems, {b: [left, bottom + 24, estimate(caption, 13) + 16, 28], runs: [text(caption, left + 8, bottom + 24 + 19, 13, 600)], paths: [{fill: '#f8fafc', stroke: '#94a3b8', sw: 1, r: 6}]}];
    return {w, blockW, blocks, laid, items, caption, numbers: all.map(n => n.number)};
}

function compare(slug) {
    const m = model(slug), scene = load(slug), items = scene.items.slice(1);
    assert.equal(items.length, m.items.length, `${slug}: item count`);
    m.items.forEach((e, n) => {
        const it = items[n], b = it.bounds;
        [b.x, b.y, b.width, b.height].forEach((v, k) => near(v, e.b[k], `${slug} item ${n} bounds ${k}`));
        const runs = it.primitives.filter(p => p.kind === 'text').flatMap(p => p.runs);
        assert.deepEqual(runs.map(r => r.text), e.runs.map(r => r.t), `${slug} item ${n} texts`);
        runs.forEach((r, k) => { near(r.x, e.runs[k].x, `${slug} item ${n} run ${k} x`); near(r.y, e.runs[k].y, `${slug} item ${n} run ${k} y`); near(r.style['font-size'], e.runs[k].size, `${slug} item ${n} run ${k} size`); if (e.runs[k].weight) near(r.style['font-weight'], e.runs[k].weight, 'weight'); if (e.runs[k].opacity) near(r.style.opacity, e.runs[k].opacity, 'opacity'); });
        const shapes = it.primitives.filter(p => p.kind === 'path' && /Q/.test(p.d)), shape = shapes[0], want = e.paths[0];
        { const got = shape.d.match(/-?\d+(?:\.\d+)?/g).map(Number), exp = roundedPath(e.b[0], e.b[1], e.b[2], e.b[3], want.r).match(/-?\d+(?:\.\d+)?/g).map(Number); assert.equal(got.length, exp.length); got.forEach((v, k) => near(v, exp[k], `${slug} item ${n} outline ${k}`)); }
        assert.equal(shape.paint.fill, want.fill); assert.equal(shape.paint.stroke, want.stroke); near(shape.paint['stroke-width'], want.sw, 'stroke width'); assert.equal(shape.paint['stroke-dasharray'], want.dash);
        if (e.tagBoxes) {
            assert.equal(shapes.length, 1 + e.tagBoxes.length, `${slug} item ${n} tags`);
            e.tagBoxes.forEach((tb, k) => { const got = shapes[1 + k].d.match(/-?\d+(?:\.\d+)?/g).map(Number), exp = roundedPath(tb[0], tb[1], tb[2], tb[3], 8).match(/-?\d+(?:\.\d+)?/g).map(Number); got.forEach((v, j) => near(v, exp[j], `${slug} item ${n} tag ${k} outline ${j}`)); assert.equal(shapes[1 + k].paint.fill, '#e0f2fe'); assert.equal(shapes[1 + k].paint.stroke, '#0369a1'); });
            const pin = it.primitives.find(p => p.kind === 'ellipse');
            assert.equal(!!pin, !!e.pin, `${slug} item ${n} pin mark`);
            if (pin) { near(pin.bounds.x, e.pin[0] - 4, 'pin x'); near(pin.bounds.y, e.pin[1], 'pin y'); near(pin.bounds.width, 8, 'pin w'); assert.equal(pin.paint.fill, '#be123c'); const needle = it.primitives.find(p => p.kind === 'path' && !/Q/.test(p.d)); assert.equal(needle.d, `M${e.pin[0]},${e.pin[1] + 8}L${e.pin[0]},${e.pin[1] + 14}`); }
        }
    });
    return m;
}
const SLUGS = cases.filter(c => c.slug.startsWith('affinity-') && c.slug !== 'affinity-dark').map(c => c.slug);

test('every conformance case of the chapter is recomputed from the chapter: items, texts, outlines, pins and tags', () => { assert.equal(SLUGS.length, 19); for (const slug of SLUGS) compare(slug); });
test('worked example 1, the smallest record: one block of two stacked cards, the numbers and the caption', () => {
    const m = compare('affinity-small');
    assert.deepEqual(m.items.slice(0, 3).map(i => i.b), [[32, 64, 224, 196], [44, 116, 200, 71], [44, 195, 200, 53]]); assert.equal(m.items[3].b[1], 284); near(m.items[3].b[2], 200.8, 'caption width');
    assert.deepEqual(m.numbers, [1, 2]); assert.equal(m.caption, '1 group, 2 notes, 0 pins');
});
test('worked example 2, the full record: three blocks of the same height, 240 apart; counts, tags and pins', () => {
    const m = compare('affinity-full');
    assert.equal(m.blockW, 224); assert.deepEqual(m.laid.map(k => k.b.also), [2, 2, 0]); assert.deepEqual(m.laid.map(k => k.b.list.length), [3, 3, 2]);
    assert.equal(m.items.filter(i => i.pin).length, 2); assert.equal(m.caption, '3 groups, 8 notes, 2 pins');
    assert.deepEqual([...new Set(m.items.slice(0, 3).map(i => i.b[3]))].length, 1); assert.deepEqual(m.items.slice(0, 3).map(i => i.b[0]), [32, 272, 512]);
});
test('worked example 3, the numbers follow the written order and the Ungrouped block comes last and is dashed', () => {
    const m = compare('affinity-ungrouped');
    assert.deepEqual(m.blocks.map(b => [b.heading, b.list.map(n => n.number).join('')]), [['Reminders', '23'], ['Ungrouped', '14']]);
    assert.equal(m.items[1].paths[0].dash, '4 3'); assert.equal(m.caption, '1 group, 4 notes, 1 pin');
});
test('worked example 4, also: a name matches ignoring capitals, counts once and an own group or an unknown name is not counted', () => {
    assert.deepEqual(compare('affinity-also-match').laid.map(k => k.b.also), [0, 1, 1]);
    assert.deepEqual(compare('affinity-also').laid.map(k => k.b.also), [0, 1]);
    assert.deepEqual(compare('affinity-also-own').laid.map(k => k.b.also), [0, 0]);
    assert.deepEqual(compare('affinity-also-unknown').laid.map(k => k.b.also), [0]);
});
test('worked example 5, many groups wrap after four; a long word widens every card and block', () => {
    const m = compare('affinity-many-groups'); const xs = m.items.slice(0, 6).map(i => i.b);
    assert.deepEqual(xs.slice(0, 4).map(b => b[0]), [32, 272, 512, 752]); assert.equal(xs[4][0], 32); assert.equal(xs[4][1], xs[0][1] + xs[0][3] + 16); assert.ok(xs.slice(0, 4).every(b => b[3] === xs[0][3]));
    const l = compare('affinity-long-word'); assert.ok(l.w > 200); assert.equal(l.blockW, l.w + 24);
});
test('nothing here ranks, scores or counts a vote: the derived values are the count lines and the caption only', () => { const m = model('affinity-full'); assert.equal(m.items.length, 3 + 8 + 1); });
