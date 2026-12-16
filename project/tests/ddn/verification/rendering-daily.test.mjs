import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

// Recomputes the worked examples of standard/presentation/rendering-daily.md. The model is written from the chapter, not from the code: it wraps the
// texts, sizes the header band, the cards and the columns, places them, then compares every box, text, mark, link and caption with the committed scenes.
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
// Constants (sections 3 to 6).
const COL_W = 240, GAP = 24, PAD = 10, CPAD = 8, HEAD = 32, CARD_GAP = 8, MIN_CARD = 44, MARK_W = 22, EMPTY = 40, BAND_GAP = 20, CARD_W = COL_W - 2 * CPAD, LEFT = 20, TOP = 64, W = 3 * COL_W + 2 * GAP;
const HEADINGS = {work: 'Work in progress', impediment: 'Impediments', update: 'Updates', '': 'Unsorted'};
const KINDS = ['work', 'impediment', 'update'];
// `entries`: {id, kind, title, state, owner, note, raised, status} in the order written; `links`: [from, to].
function model(entries, goal, day, links = []) {
    const es = entries.map(e => ({...e, kind: KINDS.includes(e.kind) ? e.kind : '', status: e.kind === 'impediment' && ['open', 'resolved'].includes(e.status) ? e.status : ''}));
    const goalLines = wrap(goal || 'No sprint goal written', W - 2 * PAD, 15), headerH = PAD + 15 + 19 * goalLines.length + PAD;
    const kinds = [...KINDS, ...es.some(e => !e.kind) ? [''] : []];
    const columns = kinds.map((k, index) => ({kind: k, heading: HEADINGS[k], x: LEFT + index * (COL_W + GAP), entries: es.filter(e => e.kind === k)}));
    for (const c of columns) for (const e of c.entries) {
        e.titleLines = wrap(e.title, CARD_W - 2 * PAD - (e.kind === 'impediment' ? MARK_W : 0), 14);
        const word = e.status === 'open' ? 'Open' : e.status === 'resolved' ? 'Resolved' : '';
        const lines = [...e.kind === 'work' && e.state ? ['State: ' + e.state] : [], ...e.kind === 'impediment' ? [[word, e.raised ? (word ? 'raised ' : 'Raised ') + e.raised : ''].filter(Boolean).join(', ')].filter(Boolean) : [], ...e.owner ? ['Owner: ' + e.owner] : [], ...e.note ? [e.note] : []];
        e.small = lines.flatMap(l => wrap(l, CARD_W - 2 * PAD, 11));
        e.h = Math.max(MIN_CARD, PAD + 18 * e.titleLines.length + (e.small.length ? 4 + 14 * e.small.length : 0) + PAD);
        e.x = c.x + CPAD;
    }
    const body = c => c.entries.length ? c.entries.reduce((n, e) => n + e.h + CARD_GAP, 0) : EMPTY;
    const colTop = TOP + headerH + BAND_GAP, colH = HEAD + CARD_GAP + Math.max(...columns.map(body));
    for (const c of columns) { let y = colTop + HEAD + CARD_GAP; for (const e of c.entries) { e.y = y; y += e.h + CARD_GAP; } }
    const work = es.filter(e => e.kind === 'work').length, imp = es.filter(e => e.kind === 'impediment'), updates = es.filter(e => e.kind === 'update').length;
    const open = imp.filter(e => e.status === 'open').length, s = n => n === 1 ? '' : 's';
    const caption = `${work} work item${s(work)}, ${imp.length} impediment${s(imp.length)} (${open} open), ${updates} update${s(updates)}`;
    return {es, goalLines, headerH, columns, colTop, colH, caption, goal, day, links, byId: new Map(es.map(e => [e.id, e]))};
}
function check(slug, entries, goal, day, links = []) {
    const scene = load(slug), m = model(entries, goal, day, links), texts = it => it.primitives.filter(p => p.kind === 'text').flatMap(p => p.runs);
    const views = scene.items.filter(i => i.target === 'view' && i.bounds.x >= LEFT);
    // The header band.
    const head = views[0], t = texts(head);
    sameNums(head.primitives[0].d, nums(roundedPath(LEFT, TOP, W, m.headerH, 8)), slug + ' header');
    assert.equal(head.primitives[0].paint.stroke, '#1d4ed8'); assert.equal(head.primitives[0].paint['stroke-dasharray'], goal ? undefined : '4 3');
    const want = [['Sprint goal', 30, TOP + PAD + 11, 11]];
    if (day) want.push([day, LEFT + W - PAD, TOP + PAD + 12, 13]);
    m.goalLines.forEach((l, i) => want.push([l, 30, TOP + PAD + 30 + 19 * i, 15]));
    assert.equal(t.length, want.length, slug + ' header texts');
    want.forEach((w, i) => { assert.equal(t[i].text, w[0]); near(t[i].x, w[1], w[0] + ' x'); near(t[i].y, w[2], w[0] + ' y'); assert.equal(t[i].style['font-size'], w[3]); });
    // The columns.
    m.columns.forEach((c, i) => {
        const band = views[1 + i], bt = texts(band);
        assert.deepEqual([band.bounds.x, band.bounds.y, band.bounds.width, band.bounds.height], [c.x, m.colTop, COL_W, m.colH], slug + ' column ' + c.heading);
        sameNums(band.primitives[0].d, nums(roundedPath(c.x, m.colTop, COL_W, m.colH, 8)), slug + ' column box');
        assert.equal(band.primitives[0].paint['stroke-dasharray'], c.kind ? undefined : '4 3');
        const count = c.entries.length === 1 ? '1 entry' : `${c.entries.length} entries`;
        assert.deepEqual(bt.map(x => x.text), c.entries.length ? [c.heading, count] : [c.heading, count, 'No entries written']);
        near(bt[0].x, c.x + PAD, 'heading x'); near(bt[0].y, m.colTop + 21, 'heading y'); near(bt[1].x, c.x + COL_W - PAD, 'count x'); near(bt[1].y, m.colTop + 21, 'count y'); assert.equal(bt[1].style['text-anchor'], 'end');
        if (!c.entries.length) { near(bt[2].x, c.x + COL_W / 2, 'empty x'); near(bt[2].y, m.colTop + HEAD + CARD_GAP + 25, 'empty y'); }
        for (const e of c.entries) {
            const item = scene.items.find(x => x.target === 'conf::' + e.id), prims = item.primitives, rt = texts(item);
            assert.deepEqual([item.bounds.x, item.bounds.y, item.bounds.width, item.bounds.height], [e.x, e.y, CARD_W, e.h], slug + ' card ' + e.id);
            sameNums(prims[0].d, nums(roundedPath(e.x, e.y, CARD_W, e.h, 6)), slug + ' card box ' + e.id);
            const resolved = e.status === 'resolved', stroke = e.kind === 'impediment' ? (resolved ? '#15803d' : '#b91c1c') : e.kind === 'update' ? '#1d4ed8' : '#94a3b8';
            assert.equal(prims[0].paint.stroke, stroke); assert.equal(prims[0].paint['stroke-dasharray'], e.kind ? undefined : '4 3');
            const w = [];
            e.titleLines.forEach((l, j) => { if (l) w.push([l, e.x + PAD, e.y + PAD + 14 + 18 * j, 14]); });
            e.small.forEach((l, j) => w.push([l, e.x + PAD, e.y + PAD + 18 * e.titleLines.length + 4 + 11 + 14 * j, 11]));
            assert.equal(rt.length, w.length, slug + ' texts of ' + e.id);
            w.forEach((x, j) => { assert.equal(rt[j].text, x[0]); near(rt[j].x, x[1], x[0] + ' x'); near(rt[j].y, x[2], x[0] + ' y'); assert.equal(rt[j].style['font-size'], x[3]); });
            const mx = e.x + CARD_W - PAD - 6, my = e.y + PAD + 8, ring = prims.filter(p => p.kind === 'ellipse'), tick = prims.filter(p => p.kind === 'path' && p.paint['stroke-width'] === 2);
            if (e.status === 'open') { assert.equal(ring.length, 1); assert.deepEqual([ring[0].bounds.x, ring[0].bounds.y, ring[0].bounds.width, ring[0].bounds.height], [mx - 6, my - 6, 12, 12]); assert.equal(ring[0].paint.fill, '#b91c1c'); assert.equal(tick.length, 0); }
            else if (resolved) { assert.equal(tick.length, 1); sameNums(tick[0].d, [mx - 6, my, mx - 2, my + 4, mx + 6, my - 5], 'tick'); assert.equal(ring.length, 0); }
            else assert.equal(ring.length + tick.length, 0, 'no mark on ' + e.id);
        }
    });
    // The links.
    for (const [from, to] of m.links) {
        const a = m.byId.get(from), z = m.byId.get(to), item = scene.items.find(x => x.target === 'conf::l' + (m.links.findIndex(l => l[0] === from && l[1] === to) + 1)), p = item.primitives[0];
        const sx = a.x > z.x ? a.x : a.x < z.x ? a.x + CARD_W : a.x + CARD_W / 2, ex = a.x > z.x ? z.x + CARD_W : a.x < z.x ? z.x : z.x + CARD_W / 2, sy = a.y + a.h / 2, ey = z.y + z.h / 2;
        sameNums(p.d, [sx, sy, ex, ey], slug + ' link ' + from + z.id);
        const allowed = a.kind === 'impediment' && z.kind === 'work';
        assert.equal(p.paint.stroke, allowed ? '#64748b' : '#b91c1c'); assert.equal(p.paint['stroke-dasharray'], allowed ? undefined : '4 3');
    }
    // The caption.
    const strip = views.find(v => v.bounds.y === m.colTop + m.colH + 24), st = texts(strip);
    assert.deepEqual(st.map(x => x.text), [m.caption]); near(st[0].x, LEFT + 8, 'caption x'); near(st[0].y, strip.bounds.y + 19, 'caption y');
    near(strip.bounds.width, estimate(m.caption, 13) + 16, 'caption width'); assert.equal(strip.bounds.height, 28);
    return m;
}
const e = (id, kind, title, x = {}) => ({id, kind, title, ...x});
const FULL = [e('w1', 'work', 'Saved card form', {state: 'in progress', owner: 'Dana'}), e('w2', 'work', 'Receipt email', {state: 'waiting for review', owner: 'Sam', note: 'Wording is with support'}), e('w3', 'work', 'Refund screen', {state: 'not started'}),
    e('i1', 'impediment', 'Payment sandbox is down', {status: 'open', raised: 'Day 3', owner: 'Dana'}), e('i2', 'impediment', 'Test licence expired', {status: 'resolved', raised: 'Day 2'}),
    e('u1', 'update', 'Plan changed to a smaller first step', {note: 'Agreed with the product owner'}), e('u2', 'update', 'Support will test the receipt wording', {owner: 'Sam'})];
const GOAL = 'Customers can pay with a saved card', DAY = 'Day 4 of 10';

test('worked example 1: a full board: header band, three columns, seven cards, marks and caption', () => {
    const m = check('daily-full', FULL, GOAL, DAY);
    assert.equal(m.headerH, 54); assert.equal(m.colTop, 138); assert.equal(m.colH, 274);
    assert.deepEqual(m.es.map(x => [x.x, x.y, x.h]), [[28, 178, 70], [28, 256, 84], [28, 348, 56], [292, 178, 88], [292, 274, 56], [556, 178, 74], [556, 260, 74]]);
    assert.equal(m.caption, '3 work items, 2 impediments (1 open), 2 updates');
});
test('worked example 2: links run between the facing edges of the cards', () => {
    check('daily-link', FULL, GOAL, DAY, [['i1', 'w1'], ['i2', 'w2'], ['i1', 'w3']]);
    check('daily-bad-link', [FULL[0], FULL[3], FULL[5]], GOAL, DAY, [['w1', 'i1'], ['i1', 'u1']]);
    check('daily-note', FULL, GOAL, DAY, [['i1', 'w1']]);
    const note = load('daily-note').items.find(i => i.target === 'conf::n1'); assert.ok(note, 'the note is drawn'); assert.deepEqual([note.bounds.x, note.bounds.y, note.bounds.width], [20 + W + 24, 64, 220]);
    check('daily-dark', FULL, GOAL, DAY, [['i1', 'w1']]);
});
test('worked example 3: an empty column, no goal, entries with no valid kind in the column Unsorted', () => {
    const m = check('daily-empty-column', [FULL[0], FULL[1], FULL[5]], GOAL, DAY);
    assert.equal(m.colH, HEAD + CARD_GAP + 70 + 8 + 84 + 8);
    check('daily-no-goal', [FULL[0], FULL[3]], '', 'Day 1 of 10');
    const u = check('daily-no-kind', [FULL[0], e('x1', 'nothing', 'Something nobody sorted yet'), FULL[5]], GOAL, DAY);
    assert.equal(u.columns.length, 4); assert.equal(u.columns[3].x, 20 + 3 * 264);
    check('daily-unknown-kind', [FULL[0], e('x1', 'standup', 'Said at the stand-up'), FULL[5]], GOAL, DAY);
});
test('worked example 4: statuses that draw no mark, and the open impediment with no date', () => {
    check('daily-status-on-work', [e('w1', 'work', 'Saved card form', {state: 'in progress', status: 'open'}), FULL[3]], GOAL, DAY);
    check('daily-bad-status', [e('i1', 'impediment', 'Payment sandbox is down', {status: 'stuck', raised: 'Day 3'}), FULL[4], FULL[0]], GOAL, DAY);
    check('daily-stale', [e('i1', 'impediment', 'Payment sandbox is down', {status: 'open'}), e('i2', 'impediment', 'Test licence expired', {status: 'open', raised: 'Day 2'}), FULL[0]], GOAL, DAY);
});
test('worked example 5: owners as written, long text wrapping, many cards stacking', () => {
    check('daily-owners', [e('w1', 'work', 'Saved card form', {state: 'in progress', owner: 'Dana and Sam', note: 'Pairing until Thursday'}), e('w2', 'work', 'Receipt email', {owner: 'Sam'}), e('u1', 'update', 'Support will test the receipt wording', {owner: 'Priya'})], GOAL, DAY);
    const long = check('daily-long-titles', [e('w1', 'work', 'Let a shopper who is not signed in finish an order by giving only an email address and a delivery address', {state: 'in progress, but the address form is not finished', owner: 'Dana Whitfield-Okafor', note: 'The payment provider asked for a written description of how the address is stored'}), e('w2', 'work', 'Short'), e('i1', 'impediment', 'The staging server has been unavailable since the certificate was renewed on Monday', {status: 'open', raised: 'Day 3 of 10, found at the morning check'})],
        'A shopper can check out as a guest and still receive every email about the order, in their own language and currency', DAY);
    assert.ok(long.goalLines.length > 1 && long.es[0].titleLines.length > 1 && long.es[0].small.length > 3);
    const many = check('daily-many', [...Array.from({length: 6}, (_, i) => e('w' + (i + 1), 'work', 'Work item ' + (i + 1), {state: i % 2 ? 'in progress' : 'not started'})), FULL[3], FULL[5]], GOAL, DAY);
    assert.equal(many.es[1].y - many.es[0].y, many.es[0].h + CARD_GAP);
});
