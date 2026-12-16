import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

// Recomputes the worked examples of standard/presentation/rendering-backlog.md. The model is written from the chapter, not from the code: it wraps the
// texts, sizes the header band, the headings and the rows, places them, then compares every box, text, badge and mark with the committed scenes.
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..');
const dir = path.join(root, 'standard/conformance/scenes');
const load = slug => JSON.parse(readFileSync(path.join(dir, readdirSync(dir).find(f => f.endsWith(`-${slug}.scene.json`))), 'utf8'));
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
const roundedPath = (x, y, w, h, r) => `M${x + r},${y}H${x + w - r}Q${x + w},${y} ${x + w},${y + r}V${y + h - r}Q${x + w},${y + h} ${x + w - r},${y + h}H${x + r}Q${x},${y + h} ${x},${y + h - r}V${y + r}Q${x},${y} ${x + r},${y}Z`;
// Section 3 and following: the constants.
const W = 720, PAD = 10, LEFT = 20, TOP = 64, GROUP_GAP = 20, ROW_GAP = 6, TL = 360, HEAD_LIMIT = 580, BADGE_MAX = 240;
// `items`: {id, title, size, ready, sprint, owner, note, evidence} in the order written.
function model(items, goal, sprintGoal) {
    const ranked = items.map((it, i) => ({...it, rank: i + 1}));
    const sprints = []; for (const it of ranked) if (it.sprint && !sprints.includes(it.sprint)) sprints.push(it.sprint);
    const groups = sprints.map(s => ({heading: s, items: ranked.filter(i => i.sprint === s)}));
    if (ranked.some(i => !i.sprint)) groups.push({heading: 'Backlog', items: ranked.filter(i => !i.sprint)});
    const goalLines = wrap(goal || 'No product goal written', W - 2 * PAD, 15), sprintLines = sprintGoal ? wrap(sprintGoal, W - 2 * PAD, 14) : [];
    const headerH = PAD + 15 + 19 * goalLines.length + (sprintLines.length ? 6 + 15 + 18 * sprintLines.length : 0) + PAD;
    let y = TOP + headerH + GROUP_GAP;
    const header = {goalLines, sprintLines, h: headerH};
    if (!ranked.length) { header.noneY = y; y += 40; }
    for (const g of groups) {
        g.nameLines = wrap(g.heading, HEAD_LIMIT, 13); g.h = 28 + 17 * (g.nameLines.length - 1); g.y = y; y += g.h + ROW_GAP;
        for (const it of g.items) {
            it.titleLines = wrap(it.title, TL, 14);
            it.small = [...it.owner ? wrap('Owner: ' + it.owner, TL, 11) : [], ...it.note ? wrap(it.note, TL, 11) : [], ...it.evidence ? wrap('Evidence: ' + it.evidence, TL, 11) : []];
            it.h = Math.max(40, PAD + 18 * it.titleLines.length + (it.small.length ? 4 + 14 * it.small.length : 0) + PAD); it.y = y; y += it.h + ROW_GAP;
        }
        y += GROUP_GAP - ROW_GAP;
    }
    return {header, groups, items: ranked};
}
function check(slug, items, goal, sprintGoal, opts = {}) {
    const scene = load(slug), m = model(items, goal, sprintGoal), texts = it => it.primitives.filter(p => p.kind === 'text').flatMap(p => p.runs);
    const bands = scene.items.filter(i => i.bounds.x === LEFT && i.target === 'view');
    // The header band.
    const head = bands[0], t = texts(head);
    sameNums(head.primitives[0].d, nums(roundedPath(LEFT, TOP, W, m.header.h, 8)), slug + ' header');
    assert.equal(head.primitives[0].paint.stroke, '#1d4ed8'); assert.equal(head.primitives[0].paint['stroke-dasharray'], goal ? undefined : '4 3');
    const want = [['Product goal', 30, TOP + PAD + 11, 11]]; let c = TOP + PAD + 15;
    m.header.goalLines.forEach((l, i) => want.push([l, 30, c + 15 + 19 * i, 15])); c += 19 * m.header.goalLines.length;
    if (m.header.sprintLines.length) { c += 6; want.push(['Sprint goal', 30, c + 11, 11]); c += 15; m.header.sprintLines.forEach((l, i) => want.push([l, 30, c + 14 + 18 * i, 14])); }
    assert.equal(t.length, want.length, slug + ' header texts');
    want.forEach((w, i) => { assert.equal(t[i].text, w[0]); near(t[i].x, w[1], w[0] + ' x'); near(t[i].y, w[2], w[0] + ' y'); assert.equal(t[i].style['font-size'], w[3]); });
    if (!m.items.length) { const none = bands[1]; sameNums(none.primitives[0].d, nums(roundedPath(LEFT, m.header.noneY, W, 40, 6)), slug + ' none'); assert.equal(texts(none)[0].text, 'No items written'); near(texts(none)[0].y, m.header.noneY + 25, 'none y'); }
    // The group headings and the rows.
    m.groups.forEach((g, gi) => {
        const band = bands[1 + gi], bt = texts(band);
        assert.deepEqual([band.bounds.y, band.bounds.height], [g.y, g.h], slug + ' heading ' + g.heading);
        g.nameLines.forEach((l, i) => { assert.equal(bt[i].text, l); near(bt[i].x, 30, 'name x'); near(bt[i].y, g.y + 19 + 17 * i, 'name y'); });
        const count = `${g.items.length} item${g.items.length === 1 ? '' : 's'}`, last = bt[g.nameLines.length];
        assert.equal(last.text, count); near(last.x, 20 + W - PAD, 'count x'); near(last.y, g.y + 19, 'count y'); assert.equal(last.style['text-anchor'], 'end');
        for (const it of g.items) {
            const prims = scene.items.find(i => i.target === 'conf::' + it.id).primitives, rt = prims.filter(p => p.kind === 'text').flatMap(p => p.runs);
            sameNums(prims[0].d, nums(roundedPath(LEFT, it.y, W, it.h, 6)), slug + ' row ' + it.id);
            const w = [[String(it.rank), LEFT + 22, it.y + 24, 13]];
            it.titleLines.forEach((l, i) => { if (l) w.push([l, LEFT + 44, it.y + PAD + 14 + 18 * i, 14]); });
            it.small.forEach((l, i) => w.push([l, LEFT + 44, it.y + PAD + 18 * it.titleLines.length + 4 + 11 + 14 * i, 11]));
            let shown = it.size || '';
            if (shown) {
                while (shown.length > 1 && estimate(shown, 12) > BADGE_MAX) shown = shown.slice(0, -2) + '…';
                const bw = Math.max(32, estimate(shown, 12)), bx = LEFT + W - 46 - bw;
                sameNums(prims.find(p => p.kind === 'path' && p.paint.stroke === '#94a3b8' && p !== prims[0]).d, nums(roundedPath(bx, it.y + PAD, Math.round(bw * 100) / 100, 20, 10)), slug + ' badge ' + it.id);
                w.push([shown, bx + bw / 2, it.y + PAD + 14, 12]);
            }
            assert.equal(rt.length, w.length, slug + ' texts of ' + it.id);
            w.forEach((x, i) => { assert.equal(rt[i].text, x[0]); near(rt[i].x, x[1], x[0] + ' x'); near(rt[i].y, x[2], x[0] + ' y'); assert.equal(rt[i].style['font-size'], x[3]); });
            const mx = LEFT + W - 26, my = it.y + 20, tick = prims.filter(p => p.kind === 'path' && p.paint.stroke === '#15803d'), ring = prims.filter(p => p.kind === 'ellipse');
            if (it.ready === 'yes') { assert.equal(tick.length, 1); sameNums(tick[0].d, [mx - 6, my, mx - 2, my + 4, mx + 6, my - 5], 'tick'); assert.equal(ring.length, 0); }
            else if (it.ready === 'no') { assert.equal(tick.length, 0); assert.equal(ring.length, 1); near(ring[0].bounds.x, mx - 8, 'ring x'); near(ring[0].bounds.y, my - 8, 'ring y'); assert.equal(ring[0].bounds.width, 16); assert.equal(ring[0].paint.stroke, '#64748b'); }
            else { assert.equal(tick.length + ring.length, 0, 'no mark on ' + it.id); }
        }
    });
    return m;
}
const it = (id, title, x = {}) => ({id, title, ...x});
const FIVE = [it('i1', 'Pay with a saved card', {size: '5', ready: 'yes'}), it('i2', 'Email a receipt after payment', {size: '2', ready: 'yes'}), it('i3', 'Track a parcel from the order page', {size: '8', ready: 'no'}), it('i4', 'Search the shop by colour', {size: '3', ready: 'yes'}), it('i5', 'Keep a wish list', {size: '13'})];
const GOAL = 'Shoppers can find, buy and track an order without help';

test('worked example 1: a plain backlog: header band, five rows with ranks, badges and marks, one Backlog heading', () => {
    const m = check('backlog-plain', FIVE, GOAL);
    assert.deepEqual(m.groups.map(g => [g.heading, g.y, g.h]), [['Backlog', 138, 28]]);
    assert.deepEqual(m.items.map(i => [i.y, i.h]), [[172, 40], [218, 40], [264, 40], [310, 40], [356, 40]]);
    assert.equal(m.header.h, 54);
});
test('worked example 2: the sprint group, the sprint goal, the Backlog group and the ranks that run on', () => {
    const items = [{...FIVE[0], sprint: 'Sprint 12'}, {...FIVE[1], sprint: 'Sprint 12'}, ...FIVE.slice(2)];
    const m = check('backlog-sprint', items, GOAL, 'Customers can pay with a saved card');
    assert.deepEqual(m.groups.map(g => [g.heading, g.y, g.items.map(i => i.rank)]), [['Sprint 12', 177, [1, 2]], ['Backlog', 317, [3, 4, 5]]]);
    assert.equal(m.header.h, 93);
    check('backlog-dark', [{...items[0], owner: 'Dana', note: 'Card details stay with the payment provider'}, items[1], ...items.slice(2)], GOAL, 'Customers can pay with a saved card');
});
test('worked example 3: two sprints in the order first written, and the rank is the written position', () => {
    const s12 = 'Sprint 12', s13 = 'Sprint 13';
    check('backlog-two-sprints', [it('i1', 'Pay with a saved card', {size: '5', ready: 'yes', sprint: s12}), it('i2', 'Email a receipt after payment', {size: '2', ready: 'yes', sprint: s12}), it('i3', 'Track a parcel from the order page', {size: '8', ready: 'yes', sprint: s13}), it('i4', 'Search the shop by colour', {size: '3', ready: 'yes', sprint: s13}), it('i5', 'Show stock on the product page', {size: '3', ready: 'yes', sprint: s13}), it('i6', 'Keep a wish list', {size: '13'})], GOAL);
    const m = check('backlog-rank-order', [it('i1', 'Keep a wish list', {size: '13'}), it('i2', 'Pay with a saved card', {size: '5', ready: 'yes', sprint: s12}), it('i3', 'Search the shop by colour', {size: '3'}), it('i4', 'Email a receipt after payment', {size: '2', ready: 'yes', sprint: s12})], GOAL);
    assert.deepEqual(m.groups.map(g => g.items.map(i => i.rank)), [[2, 4], [1, 3]]);
});
test('worked example 4: sizes as written, ready marks, the long size cut with an ellipsis', () => {
    const m = check('backlog-scales', [it('i1', 'Pay with a saved card', {size: '5'}), it('i2', 'Email a receipt', {size: 'S'}), it('i3', 'Track a parcel', {size: 'XL'}), it('i4', 'Search by colour', {size: '3 to 5 points'}), it('i5', 'Keep a wish list', {size: 'Needs a spike before anyone can say how big this really is'}), it('i6', 'Print a label')], GOAL);
    assert.ok(m.items[4].size.length > 40);
    check('backlog-ready', [it('i1', 'Ready to start', {ready: 'yes'}), it('i2', 'Not ready yet', {ready: 'no'}), it('i3', 'No judgement written')], GOAL);
    check('backlog-bad-ready', [it('i1', 'Pay with a saved card', {ready: 'maybe'}), it('i2', 'Email a receipt', {ready: 'yes'})].map(i => i.ready === 'maybe' ? {...i, ready: ''} : i), GOAL);
});
test('worked example 5: the warnings draw the same picture; no goal, no items', () => {
    check('backlog-not-ready-selected', [it('i1', 'Pay with a saved card', {size: '5', ready: 'yes', sprint: 'Sprint 12'}), it('i2', 'Track a parcel', {size: '8', ready: 'no', sprint: 'Sprint 12'}), it('i3', 'Search the shop by colour', {size: '3', sprint: 'Sprint 12'})], GOAL);
    check('backlog-no-goal', FIVE.slice(0, 2), '');
    check('backlog-empty', [], GOAL);
    check('backlog-duplicate', [it('i1', 'Email a receipt', {size: '2'}), it('i2', 'Search the shop by colour', {size: '3'}), it('i3', 'Email a receipt', {size: '3'})], GOAL);
});
test('worked example 6: owner, note and evidence lines; long text, a long sprint name and a note', () => {
    const m = check('backlog-details', [it('i1', 'Pay with a saved card', {size: '5', ready: 'yes', owner: 'Dana', note: 'Card details stay with the payment provider', evidence: 'Support tickets 410 to 436'}), it('i2', 'Track a parcel from the order page', {size: '8', ready: 'no', note: "Waiting for the courier's data feed", evidence: 'Courier call, 3 March'}), it('i3', 'Email a receipt', {owner: 'Sam'})], GOAL);
    assert.deepEqual(m.items.map(i => i.small.length), [3, 2, 1]);
    const long = check('backlog-long-titles', [it('i1', 'Let a shopper who is not signed in finish an order by giving only an email address and a delivery address', {size: '8', ready: 'yes', sprint: 'The third sprint of the spring release, after the audit of the payment pages', owner: 'Dana Whitfield-Okafor', note: 'The payment provider asked for a written description of how the address is stored', evidence: 'Notes of the call with the provider, kept in the shared folder for the release'}), it('i2', 'Short')],
        'Shoppers in every region can find what they want, pay in their own currency and follow the order to their door without calling anyone', 'A shopper can check out as a guest and still receive every email about the order');
    assert.ok(long.groups[0].nameLines.length > 1 && long.items[0].titleLines.length > 1 && long.header.goalLines.length > 1);
    check('backlog-note', FIVE, GOAL);
    const note = load('backlog-note').items.find(i => i.target === 'conf::n1'); assert.ok(note, 'the note is drawn'); assert.deepEqual([note.bounds.x, note.bounds.y, note.bounds.width], [20 + W + 24, 64, 220]);
});
