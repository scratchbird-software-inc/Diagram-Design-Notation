import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

// Recomputes the worked examples of standard/presentation/rendering-double-diamond.md. The model is written from the chapter, not from the code: it places the four phase columns
// (and the extra columns), sizes the cards, lays out the strip, the cards, the arrows, the badges, the caption and the numbered list by the chapter's numbers and compares them
// with the committed scenes. Primitives are compared in the picture's own coordinates. The scene lists, in this order: the columns, the arrows, the cards, the badges, the strip,
// the caption, one line of the list for each arrow with a reason, and the notes.
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..');
const dir = path.join(root, 'standard/conformance/scenes');
const load = slug => JSON.parse(readFileSync(path.join(dir, readdirSync(dir).find(f => f.endsWith(`-${slug}.scene.json`))), 'utf8'));
const near = (a, b, what) => assert.ok(Math.abs(a - b) < 0.011, `${what}: ${a} vs ${b}`);
const nums = d => d.match(/-?\d+(?:\.\d+)?/g).map(Number);
const sameNums = (d, expected, what) => { const got = nums(d); assert.equal(got.length, expected.length, `${what}: ${d}`); got.forEach((v, i) => near(v, expected[i], `${what} #${i}`)); };
const r2 = v => Math.round(v * 100) / 100;

// Section 2: the label estimate and wrapping.
const estimate = (text, size) => [...text].reduce((sum, ch) => sum + (/[^\u0000-ɏ]/u.test(ch) ? 1 : /[MW@#%]/.test(ch) ? .9 : /[il.,' :;]/.test(ch) ? .4 : .65) * size, 0) + 8;
function wrap(text, limit, size) {
    const lines = []; let current = '';
    for (const word of text.split(/\s+/).filter(Boolean)) { if (current && estimate(current + ' ' + word, size) > limit) { lines.push(current); current = word; } else current = current ? current + ' ' + word : word; }
    if (current) lines.push(current);
    return lines.length ? lines : [''];
}
// Section 3: the constants.
const COL_W = 208, COL_GAP = 16, COL_PAD = 12, CARD_W = 184, PAD = 10, STRIPE = 5, GAP_Y = 40, MIN_H = 56, MIN_COL = 120, TITLE = 13, TITLE_LINE = 17, SMALL = 11, SMALL_LINE = 14, NAME = 14, NAME_LINE = 17;
const DIAMOND_H = 36, STRIP_GAP = 12, BADGE_R = 9, BADGE_AT = 24, BADGE_STEP = 20, HEAD = 10, HEAD_HALF = 4, SHIFT = 6, LIST_LINE = 17, LIST_GAP = 6, LIST_INDENT = 28, LIST_SIZE = 13, LEFT = 32, STRIP_TOP = 64;
const STRIPES = {research: '#3b82f6', problem: '#f59e0b', concept: '#8b5cf6', evidence: '#10b981'};
const WORDS = ['discover', 'define', 'develop', 'deliver'];
const roundedPath = (x, y, w, h, r) => `M${x + r},${y}H${x + w - r}Q${x + w},${y} ${x + w},${y + r}V${y + h - r}Q${x + w},${y + h} ${x + w - r},${y + h}H${x + r}Q${x},${y + h} ${x},${y + h - r}V${y + r}Q${x},${y} ${x + r},${y}Z`;
const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
const cap = w => w.charAt(0).toUpperCase() + w.slice(1);
// `phases`: [{id, title, phase, note, members}] and `records`: [{id, title, kind, round, source, note}] in the order written; `links`: [from, to, why] in the order written.
function model(phases, records, links) {
    const byId = new Map(records.map(r => [r.id, r]));
    const taken = new Set(), fixed = new Map(), extras = [];
    for (const p of phases) {
        const mine = p.members.filter(k => byId.has(k) && !taken.has(k)); mine.forEach(k => taken.add(k));
        if (!WORDS.includes(p.phase)) extras.push({...p, role: 'unknown', members: mine}); else if (fixed.has(p.phase)) extras.push({...p, role: 'repeat', members: mine}); else fixed.set(p.phase, {...p, role: 'fixed', members: mine});
    }
    const columns = WORDS.map(w => fixed.get(w) ? {...fixed.get(w), word: w, written: true} : {id: null, title: '', note: '', word: w, role: 'fixed', written: false, members: []});
    columns.push(...extras.map(e => ({...e, written: true})));
    const loose = records.map(r => r.id).filter(k => !taken.has(k));
    if (loose.length) columns.push({id: null, title: '', note: '', role: 'loose', written: true, members: loose});
    const info = new Map(records.map(r => {
        const titleLines = wrap(r.title, CARD_W - 2 * PAD - STRIPE, TITLE), details = [r.round ? 'Round: ' + r.round : '', r.source ? 'Source: ' + r.source : '', r.note ?? ''].filter(Boolean).flatMap(d => wrap(d, CARD_W - 2 * PAD - STRIPE, SMALL));
        const head = r.kind ? SMALL_LINE + 2 : 0;
        return [r.id, {...r, titleLines, details, head, h: Math.max(MIN_H, PAD + head + TITLE_LINE * titleLines.length + (details.length ? 4 + SMALL_LINE * details.length : 0) + PAD)}];
    }));
    const names = columns.slice(0, 4).map(c => wrap(c.title || cap(c.word), COL_W - 32, NAME));
    const stripH = DIAMOND_H + 8 + NAME_LINE * Math.max(...names.map(l => l.length)) + 6, colsTop = STRIP_TOP + stripH + STRIP_GAP;
    for (const c of columns) {
        c.heads = [];
        const add = (text, size, weight, italic) => wrap(text, CARD_W, size).forEach(l => c.heads.push({text: l, size, weight, italic}));
        if (c.role === 'fixed') { if (!c.written) add(c.word, NAME, 600, false); else if (c.note) add(c.note, SMALL, 400, true); }
        else { add(c.role === 'loose' ? 'No phase' : c.title || '-', NAME, 600, false); if (c.note) add(c.note, SMALL, 400, true); }
        c.headH = c.heads.reduce((s, l) => s + (l.size === NAME ? NAME_LINE : SMALL_LINE), 0);
        c.inner = 12 + (c.headH ? c.headH + 8 : 0) + c.members.reduce((s, k, j) => s + (j ? GAP_Y : 0) + info.get(k).h, 0) + 12;
    }
    const colH = Math.max(MIN_COL, ...columns.map(c => c.inner)), n = columns.length, totalW = n * COL_W + (n - 1) * COL_GAP;
    const boxes = new Map();
    columns.forEach((c, i) => { c.x = LEFT + i * (COL_W + COL_GAP); let y = colsTop + 12 + (c.headH ? c.headH + 8 : 0); for (const k of c.members) { boxes.set(k, {x: c.x + COL_PAD, y, w: CARD_W, h: info.get(k).h}); y += info.get(k).h + GAP_Y; } });
    const seen = new Set(), kept = [];
    for (const l of links) { if (!byId.has(l[0]) || !byId.has(l[1]) || l[0] === l[1] || seen.has(l[0] + '>' + l[1])) continue; seen.add(l[0] + '>' + l[1]); kept.push({from: l[0], to: l[1], why: l[2] ?? '', number: kept.length + 1}); }
    return {columns, info, boxes, names, stripH, colsTop, colH, totalW, colsBottom: colsTop + colH, kept, seen, records: records.length, rounds: new Set(records.map(r => r.round).filter(Boolean)).size};
}
const edgePoint = (b, tx, ty) => { const mx = b.x + b.w / 2, my = b.y + b.h / 2, dx = tx - mx, dy = ty - my, t = Math.min(dx ? b.w / 2 / Math.abs(dx) : Infinity, dy ? b.h / 2 / Math.abs(dy) : Infinity); return [r2(mx + dx * t), r2(my + dy * t)]; };
const textsOf = prims => prims.filter(q => q.kind === 'text').flatMap(q => q.runs);
function check(slug, phases, records, links, caption, notes = 0) {
    const scene = load(slug), m = model(phases, records, links), items = scene.items.slice(1);
    const n = m.columns.length, L = m.kept.length, R = records.length, listed = m.kept.filter(k => k.why);
    assert.equal(items.length, n + L + R + L + 1 + 1 + listed.length + notes, slug + ' item count');
    // The columns.
    m.columns.forEach((c, i) => {
        const prims = items[i].primitives, dashed = !(c.role === 'fixed' && c.written);
        sameNums(prims[0].d, nums(roundedPath(c.x, m.colsTop, COL_W, m.colH, 6)), slug + ' column ' + i);
        assert.equal(prims[0].paint['stroke-dasharray'], dashed ? '6 4' : undefined, slug + ' dash ' + i);
        const words = textsOf(prims); assert.equal(words.length, c.heads.length, slug + ' header lines of column ' + i);
        let y = m.colsTop + 12;
        c.heads.forEach((h, k) => { assert.equal(words[k].text, h.text); near(words[k].x, c.x + COL_PAD, h.text + ' x'); near(words[k].y, y + h.size, h.text + ' y'); assert.equal(words[k].style['font-size'], h.size); y += h.size === NAME ? NAME_LINE : SMALL_LINE; });
    });
    // The cards.
    const cardItems = items.slice(n + L, n + L + R);
    records.forEach((r, i) => {
        const b = m.boxes.get(r.id), c = m.info.get(r.id), prims = cardItems[i].primitives, tx = b.x + PAD + STRIPE;
        sameNums(prims[0].d, nums(roundedPath(b.x, b.y, CARD_W, b.h, 8)), slug + ' card ' + r.id);
        near(prims[1].bounds.x, b.x + 1, 'stripe x'); near(prims[1].bounds.y, b.y + 8, 'stripe y'); near(prims[1].bounds.width, STRIPE, 'stripe width'); near(prims[1].bounds.height, b.h - 16, 'stripe height');
        assert.equal(prims[1].paint.fill, STRIPES[r.kind] ?? '#94a3b8');
        const words = textsOf(prims), want = []; let y = b.y + PAD;
        if (r.kind) { want.push([cap(r.kind), tx, y + SMALL, SMALL]); y += SMALL_LINE + 2; }
        c.titleLines.forEach((l, k) => { if (l) want.push([l, tx, y + TITLE + TITLE_LINE * k, TITLE]); });
        y += TITLE_LINE * c.titleLines.length;
        c.details.forEach((l, k) => want.push([l, tx, y + 4 + SMALL + SMALL_LINE * k, SMALL]));
        assert.equal(words.length, want.length, slug + ' texts of ' + r.id);
        want.forEach((w, k) => { assert.equal(words[k].text, w[0]); near(words[k].x, w[1], w[0] + ' x'); near(words[k].y, w[2], w[0] + ' y'); assert.equal(words[k].style['font-size'], w[3]); });
    });
    // The arrows and the badges.
    const badges = [];
    m.kept.forEach((k, i) => {
        const a = m.boxes.get(k.from), z = m.boxes.get(k.to), ca = [a.x + CARD_W / 2, a.y + a.h / 2], cz = [z.x + CARD_W / 2, z.y + z.h / 2], len = Math.hypot(cz[0] - ca[0], cz[1] - ca[1]), ux = (cz[0] - ca[0]) / len, uy = (cz[1] - ca[1]) / len;
        const opposite = m.seen.has(k.to + '>' + k.from), sx = opposite ? -SHIFT * uy : 0, sy = opposite ? SHIFT * ux : 0;
        const e0 = edgePoint(a, ...cz), e1 = edgePoint(z, ...ca), p0 = [r2(e0[0] + sx), r2(e0[1] + sy)], p1 = [r2(e1[0] + sx), r2(e1[1] + sy)];
        const l2 = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]), d = [(p1[0] - p0[0]) / l2, (p1[1] - p0[1]) / l2], base = [p1[0] - HEAD * d[0], p1[1] - HEAD * d[1]];
        const prims = items[n + i].primitives;
        sameNums(prims[0].d, [...p0, ...p1], slug + ' line ' + k.number);
        sameNums(prims[1].d, [...p1, r2(base[0] - HEAD_HALF * d[1]), r2(base[1] + HEAD_HALF * d[0]), r2(base[0] + HEAD_HALF * d[1]), r2(base[1] - HEAD_HALF * d[0])], slug + ' head ' + k.number);
        assert.equal(prims[1].paint.fill, '#64748b');
        const d0 = Math.min(BADGE_AT, l2 / 2), at0 = [r2(p0[0] + d[0] * d0 + sx), r2(p0[1] + d[1] * d0 + sy)], dists = [];
        for (let k = 0; k < 4; k++) dists.push(d0 + BADGE_STEP * k, l2 - d0 - BADGE_STEP * k);
        const clear = c => !badges.some(o => Math.hypot(o[0] - c[0], o[1] - c[1]) < 2 * BADGE_R + 2) && ![...m.boxes.values()].some(r => Math.hypot(c[0] - Math.min(Math.max(c[0], r.x), r.x + r.w), c[1] - Math.min(Math.max(c[1], r.y), r.y + r.h)) < BADGE_R + 2);
        const at = dists.filter(dist => dist > 0 && dist < l2).map(dist => [r2(p0[0] + d[0] * dist + sx), r2(p0[1] + d[1] * dist + sy)]).find(clear) ?? at0;
        badges.push(at);
        const bp = items[n + L + R + i].primitives;
        near(bp[0].bounds.x, r2(at[0] - BADGE_R), 'badge x'); near(bp[0].bounds.y, r2(at[1] - BADGE_R), 'badge y'); near(bp[0].bounds.width, 2 * BADGE_R, 'badge w');
        const t = bp[1].runs[0]; assert.equal(t.text, String(k.number)); near(t.x, at[0], 'badge text x'); near(t.y, at[1] + 4, 'badge text y'); assert.equal(t.style['text-anchor'], 'middle');
    });
    // Two badges never touch.
    for (let i = 0; i < badges.length; i++) for (let j = i + 1; j < badges.length; j++) assert.ok(Math.hypot(badges[i][0] - badges[j][0], badges[i][1] - badges[j][1]) >= 2 * BADGE_R, slug + ` badges ${i + 1} and ${j + 1} touch`);
    // The strip.
    let at = n + L + R + L;
    const strip = items[at++].primitives, dMid = STRIP_TOP + DIAMOND_H / 2;
    const diamond = i => { const x0 = LEFT + i * (COL_W + COL_GAP), x1 = LEFT + (i + 1) * (COL_W + COL_GAP) + COL_W; return [x0, dMid, r2((x0 + x1) / 2), STRIP_TOP, x1, dMid, r2((x0 + x1) / 2), STRIP_TOP + DIAMOND_H]; };
    sameNums(strip[0].d, diamond(0), slug + ' diamond 1'); sameNums(strip[1].d, diamond(2), slug + ' diamond 2');
    const names = textsOf(strip); let k = 0;
    m.names.forEach((lines, i) => lines.forEach((l, j) => { const w = names[k++]; assert.equal(w.text, l); near(w.x, LEFT + i * (COL_W + COL_GAP) + COL_W / 2, l + ' x'); near(w.y, STRIP_TOP + DIAMOND_H + 8 + NAME + NAME_LINE * j, l + ' y'); assert.equal(w.style['text-anchor'], 'middle'); }));
    assert.equal(names.length, k);
    // The caption and the list.
    const c = items[at++].primitives, top = m.colsBottom + 24;
    sameNums(c[0].d, nums(roundedPath(LEFT, top, r2(estimate(caption, 13) + 16), 28, 6)), 'caption box');
    assert.equal(c[1].runs[0].text, caption); near(c[1].runs[0].x, LEFT + 8, 'caption x'); near(c[1].runs[0].y, top + 19, 'caption y');
    let y = top + 28 + 20;
    for (const kk of listed) {
        const prims = items[at++].primitives, lines = wrap(kk.why, m.totalW - LIST_INDENT, LIST_SIZE), words = textsOf(prims);
        assert.equal(words[0].text, kk.number + '.'); near(words[0].x, LEFT, 'number x'); near(words[0].y, y + 13, 'number y');
        assert.equal(words.length, 1 + lines.length, slug + ' list lines of ' + kk.number);
        lines.forEach((l, i) => { assert.equal(words[1 + i].text, l); near(words[1 + i].x, LEFT + LIST_INDENT, 'list x'); near(words[1 + i].y, y + 13 + LIST_LINE * i, 'list y'); assert.equal(words[1 + i].style['font-size'], LIST_SIZE); });
        y += LIST_LINE * lines.length + LIST_GAP;
    }
    return m;
}
const ph = (id, title, phase, members, note) => ({id, title, phase, members, note});
const FULL_PHASES = [ph('p1', 'Discover', 'discover', ['r1', 'r2']), ph('p2', 'Define', 'define', ['r3', 'r4']), ph('p3', 'Develop', 'develop', ['r5', 'r6']), ph('p4', 'Deliver', 'deliver', ['r7'])];
const FULL_RECORDS = [{id: 'r1', title: 'Customers say they forget their cards', kind: 'research', source: 'Ten street interviews'}, {id: 'r2', title: 'Half the stamps are never used', kind: 'research', source: 'Till records for March'},
    {id: 'r3', title: 'Regulars want a reward that needs no card', kind: 'problem', round: '1'}, {id: 'r4', title: 'The reward must be easy to explain at the till', kind: 'problem', round: '2', note: 'Added after the first test'},
    {id: 'r5', title: 'Phone number as the card', kind: 'concept', round: '1'}, {id: 'r6', title: 'Every tenth coffee is free', kind: 'concept', round: '2'}, {id: 'r7', title: 'Two-week trial in the Main Street shop', kind: 'evidence', round: '2', note: 'Sales of coffee rose by a tenth'}];
const FULL_LINKS = [['r1', 'r3', 'Forgotten cards showed what regulars need'], ['r2', 'r3', 'Unused stamps show the card is a burden'], ['r3', 'r5', 'A phone number is always with the customer'],
    ['r5', 'r4', 'Staff found the phone idea hard to explain, so we went back and sharpened the problem'], ['r4', 'r6', 'A free coffee is easy to say at the till'], ['r6', 'r7', 'We tested it for two weeks']];
const FULL_CAPTION = '7 records, 6 arrows, 2 rounds';

test('worked example 1: four phases: card heights, column height, strip, arrows, badges, caption and the numbered list', () => {
    const m = check('dd-full', FULL_PHASES, FULL_RECORDS, FULL_LINKS, FULL_CAPTION);
    assert.equal(m.stripH, 36 + 8 + 17 + 6); assert.equal(m.colsTop, 64 + 67 + 12); assert.equal(m.totalW, 4 * 208 + 3 * 16);
    assert.deepEqual([...m.boxes.values()].slice(0, 3).map(b => [b.x, b.y]), [[44, 155], [44, 297], [268, 155]]);
    assert.deepEqual([1, 2, 3, 4, 5, 6, 7].map(i => m.info.get('r' + i).h), [102, 102, 105, 133, 88, 88, 133]);
    assert.equal(m.colH, Math.max(...m.columns.map(c => c.inner)));
});
test('worked example 2: the smallest record: one phase, one record, three empty dashed columns labelled with their phase word', () => {
    const m = check('dd-small', [ph('p1', 'Discover', 'discover', ['r1'])], [{id: 'r1', title: 'Customers say they forget their cards', kind: 'research'}], [], '1 record, 0 arrows, 0 rounds');
    assert.deepEqual(m.columns.map(c => c.written), [true, false, false, false]); assert.equal(m.columns[1].heads[0].text, 'define');
});
test('worked example 3: an arrow that goes back to an earlier phase is drawn like any other', () => {
    check('dd-iteration', [ph('p1', 'Discover', 'discover', ['a']), ph('p2', 'Define', 'define', ['b']), ph('p3', 'Develop', 'develop', ['c'])], [{id: 'a', title: 'Customers forget their cards', kind: 'research'}, {id: 'b', title: 'Regulars want a card-free reward', kind: 'problem', round: '1'}, {id: 'c', title: 'Phone number as the card', kind: 'concept', round: '1'}],
        [['a', 'b', 'The interviews named the problem'], ['b', 'c', 'A phone number is always with the customer'], ['c', 'b', 'Staff found the idea hard to explain, so we went back to the problem']], '3 records, 3 arrows, 1 round');
});
test('worked example 4: an arrow that skips a phase', () => {
    check('dd-skip', [ph('p1', 'Discover', 'discover', ['a']), ph('p2', 'Define', 'define', ['b']), ph('p3', 'Develop', 'develop', ['c'])], [{id: 'a', title: 'Customers forget their cards', kind: 'research'}, {id: 'b', title: 'Regulars want a card-free reward', kind: 'problem'}, {id: 'c', title: 'Every tenth coffee is free', kind: 'concept'}],
        [['a', 'b', 'The interviews named the problem'], ['a', 'c', 'One customer suggested the idea straight away']], '3 records, 2 arrows, 0 rounds');
});
test('worked example 5: a phase that is not written is an empty dashed column in the fixed place; phases written out of order stand in the fixed order', () => {
    const m = check('dd-missing-phase', [ph('p1', 'Discover', 'discover', ['a']), ph('p2', 'Define', 'define', ['b']), ph('p4', 'Deliver', 'deliver', ['c'])], [{id: 'a', title: 'Customers forget their cards', kind: 'research'}, {id: 'b', title: 'Regulars want a card-free reward', kind: 'problem'}, {id: 'c', title: 'Trial in the Main Street shop', kind: 'evidence'}],
        [['a', 'b', 'The interviews named the problem'], ['b', 'c', 'We went straight to a trial']], '3 records, 2 arrows, 0 rounds');
    assert.deepEqual(m.columns.map(c => c.written), [true, true, false, true]);
    const o = check('dd-out-of-order', [ph('p4', 'Deliver', 'deliver', ['d']), ph('p1', 'Discover', 'discover', ['a']), ph('p3', 'Develop', 'develop', ['c']), ph('p2', 'Define', 'define', ['b'])],
        [{id: 'd', title: 'Trial in the Main Street shop', kind: 'evidence'}, {id: 'a', title: 'Customers forget their cards', kind: 'research'}, {id: 'c', title: 'Every tenth coffee is free', kind: 'concept'}, {id: 'b', title: 'Regulars want a card-free reward', kind: 'problem'}],
        [['c', 'd', 'We tested it for two weeks'], ['a', 'b', 'The interviews named the problem'], ['b', 'c', 'A free coffee is easy to say at the till']], '4 records, 3 arrows, 0 rounds');
    assert.deepEqual(o.columns.map(c => c.word), WORDS); assert.deepEqual(o.kept.map(k => k.number), [1, 2, 3]);
});
test('worked example 6: a phase written twice, an unknown phase word and a record in no phase stand in dashed extra columns after the four', () => {
    const twice = check('dd-phase-twice', [ph('p1', 'Discover', 'discover', ['a']), ph('p1b', 'More discovery', 'discover', ['b'])], [{id: 'a', title: 'Customers forget their cards', kind: 'research'}, {id: 'b', title: 'Staff say the same', kind: 'research'}], [['a', 'b', 'The staff confirmed it']], '2 records, 1 arrow, 0 rounds');
    assert.equal(twice.columns.length, 5); assert.equal(twice.columns[4].role, 'repeat'); assert.equal(twice.columns[4].heads[0].text, 'More discovery');
    const unknown = check('dd-unknown-phase', [ph('p1', 'Explore', 'explore', ['a'])], [{id: 'a', title: 'Customers forget their cards', kind: 'research'}], [], '1 record, 0 arrows, 0 rounds');
    assert.deepEqual(unknown.columns.map(c => c.written), [false, false, false, false, true]);
    const outside = check('dd-outside', [ph('p1', 'Discover', 'discover', ['a'])], [{id: 'a', title: 'Customers forget their cards', kind: 'research'}, {id: 'b', title: 'A thought nobody placed', kind: 'concept'}], [['a', 'b', 'It came up in the interviews']], '2 records, 1 arrow, 0 rounds');
    assert.equal(outside.columns[4].role, 'loose'); assert.equal(outside.columns[4].heads[0].text, 'No phase');
});
test('worked example 7: rounds are shown as written and counted as different non-empty texts', () => {
    const m = check('dd-rounds', [ph('p1', 'Define', 'define', ['a', 'b', 'c', 'd'])], [{id: 'a', title: 'First problem', kind: 'problem', round: '1'}, {id: 'b', title: 'Second problem', kind: 'problem', round: '1'}, {id: 'c', title: 'Third problem', kind: 'problem', round: 'round 2'}, {id: 'd', title: 'Fourth problem', kind: 'problem'}],
        [['a', 'b', 'The first led to the second'], ['b', 'c', 'The second led to the third'], ['c', 'd', 'The third led to the fourth']], '4 records, 3 arrows, 2 rounds');
    assert.equal(m.rounds, 2);
});
test('the warnings and errors draw the picture as written: no why, self, duplicate, no evidence, orphan, unknown kind, no kind', () => {
    const two = [{id: 'a', title: 'Customers forget their cards', kind: 'research'}, {id: 'b', title: 'Regulars want a card-free reward', kind: 'problem'}];
    const nowhy = check('dd-no-why', [ph('p1', 'Discover', 'discover', ['a']), ph('p2', 'Define', 'define', ['b'])], two, [['a', 'b']], '2 records, 1 arrow, 0 rounds');
    assert.equal(nowhy.kept.filter(k => k.why).length, 0);
    const self = check('dd-self', [ph('p1', 'Discover', 'discover', ['a', 'b'])], [{id: 'a', title: 'Customers forget their cards', kind: 'research'}, {id: 'b', title: 'Half the stamps are never used', kind: 'research'}], [['a', 'b', 'Both came from the interviews'], ['a', 'a', 'It led to itself']], '2 records, 1 arrow, 0 rounds');
    assert.equal(self.kept.length, 1);
    const dup = check('dd-duplicate', [ph('p1', 'Discover', 'discover', ['a']), ph('p2', 'Define', 'define', ['b'])], two, [['a', 'b', 'The interviews named the problem'], ['a', 'b', 'The same thing said again']], '2 records, 1 arrow, 0 rounds');
    assert.equal(dup.kept.length, 1);
    check('dd-no-evidence', [ph('p1', 'Develop', 'develop', ['a']), ph('p2', 'Deliver', 'deliver', ['b'])], [{id: 'a', title: 'Every tenth coffee is free', kind: 'concept'}, {id: 'b', title: 'Launch in all shops', kind: 'concept'}], [['a', 'b', 'We went ahead']], '2 records, 1 arrow, 0 rounds');
    check('dd-orphan', [ph('p1', 'Discover', 'discover', ['a', 'b', 'c'])], [{id: 'a', title: 'Customers forget their cards', kind: 'research'}, {id: 'b', title: 'Half the stamps are never used', kind: 'research'}, {id: 'c', title: 'A rumour about the competition', kind: 'research'}], [['a', 'b', 'Both came from the interviews']], '3 records, 1 arrow, 0 rounds');
    const unknown = check('dd-unknown-kind', [ph('p1', 'Discover', 'discover', ['a', 'b'])], [{id: 'a', title: 'Customers forget their cards', kind: 'research'}, {id: 'b', title: 'Half the stamps are never used', kind: 'rumour'}], [['a', 'b', 'Both came from the interviews']], '2 records, 1 arrow, 0 rounds');
    assert.equal(STRIPES.rumour, undefined); assert.ok(unknown.info.get('b').head > 0);
    const none = check('dd-no-kind', [ph('p1', 'Discover', 'discover', ['a', 'b'])], [{id: 'a', title: 'Customers forget their cards', kind: 'research'}, {id: 'b', title: 'Half the stamps are never used'}], [['a', 'b', 'Both came from the interviews']], '2 records, 1 arrow, 0 rounds');
    assert.equal(none.info.get('b').head, 0);
});
test('worked example 8: two arrows between the same two records run side by side, 12 apart', () => {
    const m = check('dd-opposite', [ph('p1', 'Define', 'define', ['a']), ph('p2', 'Develop', 'develop', ['b'])], [{id: 'a', title: 'Regulars want a card-free reward', kind: 'problem'}, {id: 'b', title: 'Every tenth coffee is free', kind: 'concept'}],
        [['a', 'b', 'The problem led to the idea'], ['b', 'a', 'The idea changed how we framed the problem']], '2 records, 2 arrows, 0 rounds');
    const scene = load('dd-opposite'), one = nums(scene.items[1 + m.columns.length].primitives[0].d), two = nums(scene.items[2 + m.columns.length].primitives[0].d);
    near(Math.abs(one[1] - two[1]), 12, 'two arrows 12 apart');
});
test('worked example 9: badges that would touch are moved 20 along their arrow', () => {
    check('dd-crowded', [ph('p1', 'Discover', 'discover', ['a']), ph('p2', 'Define', 'define', ['b', 'c', 'd', 'e'])], [{id: 'a', title: 'A long interview with the owner', kind: 'research'}, {id: 'b', title: 'First finding', kind: 'problem'}, {id: 'c', title: 'Second finding', kind: 'problem'}, {id: 'd', title: 'Third finding', kind: 'problem'}, {id: 'e', title: 'Fourth finding', kind: 'problem'}],
        [['a', 'b', 'The owner raised it first'], ['a', 'c', 'The owner raised it second'], ['a', 'd', 'The owner raised it third'], ['a', 'e', 'The owner raised it last']], '5 records, 4 arrows, 0 rounds');
});
test('long text wraps and the numbered list grows; a note stands to the right; the night theme draws the same places', () => {
    const m = check('dd-long-text', [ph('p1', 'Discover and listen to everyone in the northern region', 'discover', ['a', 'b'], 'Run in March by the whole regional sales team'), ph('p2', 'Define', 'define', ['c'])],
        [{id: 'a', title: 'Become the first choice for small shops in the whole of the northern region by the end of the year', kind: 'research', source: 'Forty interviews with shop owners across the whole of the northern region', round: 'The first round of interviews in the spring', note: 'Agreed with the board in November'}, {id: 'b', title: 'Short', kind: 'research'}, {id: 'c', title: 'A very long word: internationalisation of the invoicing system', kind: 'problem'}],
        [['a', 'c', 'The interviews with the shop owners across the whole of the northern region showed again and again that the invoicing system was the first thing they wanted changed, ahead of price and delivery times, and that no other topic came close.'], ['b', 'c', 'Short reason']], '3 records, 2 arrows, 1 round');
    assert.ok(m.names[0].length > 1); assert.ok(m.info.get('a').h > 150);
    check('dd-dark', FULL_PHASES, FULL_RECORDS, FULL_LINKS, FULL_CAPTION);
    check('dd-note', FULL_PHASES, FULL_RECORDS, FULL_LINKS, FULL_CAPTION, 1);
});
