import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

// Recomputes the worked examples of standard/presentation/rendering-review.md. The model is written from the chapter, not from the code: it wraps the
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
// Constants (sections 3 to 5).
const COL_W = 224, GAP = 24, PAD = 10, CPAD = 8, HEAD = 46, CARD_GAP = 8, MIN_CARD = 44, EMPTY = 40, BAND_GAP = 20, CARD_W = COL_W - 2 * CPAD, LEFT = 20, TOP = 64, W = 4 * COL_W + 3 * GAP;
const HEADINGS = {evidence: 'Evidence', outcome: 'Outcomes', feedback: 'Feedback', change: 'Proposed backlog changes', '': 'Unsorted'};
const KINDS = ['evidence', 'outcome', 'feedback', 'change'], ALLOWED = [['evidence', 'outcome'], ['feedback', 'change']];
const FILL = {evidence: '#ffffff', outcome: '#eff6ff', feedback: '#fffbeb', '': '#ffffff'}, STROKE = {evidence: '#94a3b8', outcome: '#1d4ed8', feedback: '#b45309', '': '#94a3b8'};
const changeFill = s => s === 'accepted' ? '#f0fdf4' : s === 'declined' ? '#f8fafc' : '#faf5ff', changeStroke = s => s === 'accepted' ? '#15803d' : s === 'declined' ? '#64748b' : '#7e22ce';
// `entries`: {id, kind, title, source, note, status} in the order written; `links`: [from, to, connector id].
function model(entries, goal, sprint, links = []) {
    const es = entries.map(e => ({...e, kind: KINDS.includes(e.kind) ? e.kind : '', source: ['evidence', 'feedback'].includes(e.kind) ? e.source : undefined, status: e.kind === 'change' && ['proposed', 'accepted', 'declined'].includes(e.status) ? e.status : ''}));
    const goalLines = wrap(goal || 'No sprint goal written', W - 2 * PAD, 15), headerH = PAD + 15 + 19 * goalLines.length + PAD;
    const kinds = [...KINDS, ...es.some(e => !e.kind) ? [''] : []];
    const columns = kinds.map((k, index) => ({kind: k, heading: HEADINGS[k], x: LEFT + index * (COL_W + GAP), entries: es.filter(e => e.kind === k)}));
    for (const c of columns) for (const e of c.entries) {
        e.titleLines = wrap(e.title, CARD_W - 2 * PAD, 14);
        const lines = [...e.source ? ['Source: ' + e.source] : [], ...e.status ? ['Status: ' + e.status] : [], ...e.note ? [e.note] : []];
        e.small = lines.flatMap(l => wrap(l, CARD_W - 2 * PAD, 11));
        e.h = Math.max(MIN_CARD, PAD + 18 * e.titleLines.length + (e.small.length ? 4 + 14 * e.small.length : 0) + PAD);
        e.x = c.x + CPAD;
    }
    const body = c => c.entries.length ? c.entries.reduce((n, e) => n + e.h + CARD_GAP, 0) : EMPTY;
    const colTop = TOP + headerH + BAND_GAP, colH = HEAD + CARD_GAP + Math.max(...columns.map(body));
    for (const c of columns) { let y = colTop + HEAD + CARD_GAP; for (const e of c.entries) { e.y = y; y += e.h + CARD_GAP; } }
    const n = k => es.filter(e => e.kind === k).length, s = k => n(k) === 1 ? '' : 's';
    const caption = `${n('evidence')} evidence, ${n('outcome')} outcome${s('outcome')}, ${n('feedback')} feedback, ${n('change')} proposed change${s('change')}`;
    return {es, goalLines, headerH, columns, colTop, colH, caption, goal, sprint, links, byId: new Map(es.map(e => [e.id, e]))};
}
function check(slug, entries, goal, sprint, links = []) {
    const scene = load(slug), m = model(entries, goal, sprint, links), texts = it => it.primitives.filter(p => p.kind === 'text').flatMap(p => p.runs);
    const views = scene.items.filter(i => i.target === 'view' && i.bounds.x >= LEFT);
    // The header band.
    const head = views[0], t = texts(head);
    sameNums(head.primitives[0].d, nums(roundedPath(LEFT, TOP, W, m.headerH, 8)), slug + ' header');
    assert.equal(head.primitives[0].paint.stroke, '#1d4ed8'); assert.equal(head.primitives[0].paint['stroke-dasharray'], goal ? undefined : '4 3');
    const want = [['Sprint goal', 30, TOP + PAD + 11, 11]];
    if (sprint) want.push([sprint, LEFT + W - PAD, TOP + PAD + 12, 13]);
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
        near(bt[0].x, c.x + PAD, 'heading x'); near(bt[0].y, m.colTop + 21, 'heading y'); near(bt[1].x, c.x + PAD, 'count x'); near(bt[1].y, m.colTop + 39, 'count y');
        if (!c.entries.length) { near(bt[2].x, c.x + COL_W / 2, 'empty x'); near(bt[2].y, m.colTop + HEAD + CARD_GAP + 25, 'empty y'); }
        for (const e of c.entries) {
            const item = scene.items.find(x => x.target === 'conf::' + e.id), prims = item.primitives, rt = texts(item);
            assert.deepEqual([item.bounds.x, item.bounds.y, item.bounds.width, item.bounds.height], [e.x, e.y, CARD_W, e.h], slug + ' card ' + e.id);
            sameNums(prims[0].d, nums(roundedPath(e.x, e.y, CARD_W, e.h, 6)), slug + ' card box ' + e.id);
            assert.equal(prims[0].paint.stroke, e.kind === 'change' ? changeStroke(e.status) : STROKE[e.kind]); if (slug !== 'review-dark') assert.equal(prims[0].paint.fill, e.kind === 'change' ? changeFill(e.status) : FILL[e.kind]);
            assert.equal(prims[0].paint['stroke-dasharray'], e.kind ? undefined : '4 3');
            const w = [];
            e.titleLines.forEach((l, j) => { if (l) w.push([l, e.x + PAD, e.y + PAD + 14 + 18 * j, 14]); });
            e.small.forEach((l, j) => w.push([l, e.x + PAD, e.y + PAD + 18 * e.titleLines.length + 4 + 11 + 14 * j, 11]));
            assert.equal(rt.length, w.length, slug + ' texts of ' + e.id);
            w.forEach((x, j) => { assert.equal(rt[j].text, x[0]); near(rt[j].x, x[1], x[0] + ' x'); near(rt[j].y, x[2], x[0] + ' y'); assert.equal(rt[j].style['font-size'], x[3]); });
            assert.equal(prims.length, 1 + w.length, 'no mark on ' + e.id);
        }
    });
    // The links.
    for (const [from, to, id] of m.links) {
        const a = m.byId.get(from), z = m.byId.get(to), item = scene.items.find(x => x.target === 'conf::' + id), p = item.primitives[0];
        const sx = a.x > z.x ? a.x : a.x < z.x ? a.x + CARD_W : a.x + CARD_W / 2, ex = a.x > z.x ? z.x + CARD_W : a.x < z.x ? z.x : z.x + CARD_W / 2, sy = a.y + a.h / 2, ey = z.y + z.h / 2;
        sameNums(p.d, [sx, sy, ex, ey], slug + ' link ' + from + z.id);
        const allowed = ALLOWED.some(([f, t2]) => a.kind === f && z.kind === t2);
        assert.equal(p.paint.stroke, allowed ? '#64748b' : '#b91c1c'); assert.equal(p.paint['stroke-dasharray'], allowed ? undefined : '4 3');
    }
    // The caption.
    const strip = views.find(v => v.bounds.y === m.colTop + m.colH + 24), st = texts(strip);
    assert.deepEqual(st.map(x => x.text), [m.caption]); near(st[0].x, LEFT + 8, 'caption x'); near(st[0].y, strip.bounds.y + 19, 'caption y');
    near(strip.bounds.width, estimate(m.caption, 13) + 16, 'caption width'); assert.equal(strip.bounds.height, 28);
    return m;
}
const e = (id, kind, title, x = {}) => ({id, kind, title, ...x});
const FULL = [e('e1', 'evidence', 'Saved card paid in the demo', {source: 'Live demo'}), e('e2', 'evidence', 'Test report for the receipt email', {source: 'Support team'}),
    e('o1', 'outcome', 'A saved card can pay for an order', {note: 'Refunds are not part of this outcome'}), e('o2', 'outcome', 'Receipt email is sent after payment'),
    e('f1', 'feedback', 'The receipt wording is confusing', {source: 'Shop owner'}), e('f2', 'feedback', 'Customers want to delete a saved card', {source: 'Customer interview'}),
    e('c1', 'change', 'Rewrite the receipt wording', {status: 'accepted'}), e('c2', 'change', 'Add a screen to delete a saved card', {status: 'proposed', note: 'Needs sizing'}), e('c3', 'change', 'Support more card brands', {status: 'declined'})];
const GOAL = 'Customers can pay with a saved card', SPRINT = 'Sprint 7', SUPPORT = [['e1', 'o1', 's1'], ['e2', 'o2', 's2']];

test('worked example 1: a full review: header band, four columns, nine cards and caption', () => {
    const m = check('review-full', FULL, GOAL, SPRINT, SUPPORT);
    assert.equal(m.headerH, 54); assert.equal(m.colTop, 138);
    assert.equal(m.caption, '2 evidence, 2 outcomes, 2 feedback, 3 proposed changes');
    assert.equal(m.colH, HEAD + CARD_GAP + m.columns[3].entries.reduce((n, x) => n + x.h + CARD_GAP, 0));
});
test('worked example 2: links run between the facing edges of the cards', () => {
    check('review-link', FULL, GOAL, SPRINT, [...SUPPORT, ['f1', 'c1', 'l1'], ['f2', 'c2', 'l2'], ['f2', 'c3', 'l3']]);
    check('review-bad-link', [FULL[0], FULL[2], FULL[4], FULL[6]], GOAL, SPRINT, [['e1', 'o1', 's1'], ['c1', 'f1', 'l1'], ['o1', 'c1', 'l2']]);
    check('review-note', FULL, GOAL, SPRINT, SUPPORT);
    const note = load('review-note').items.find(i => i.target === 'conf::n1'); assert.ok(note, 'the note is drawn'); assert.deepEqual([note.bounds.x, note.bounds.y, note.bounds.width], [20 + W + 24, 64, 220]);
    check('review-dark', FULL, GOAL, SPRINT, [...SUPPORT, ['f1', 'c1', 'l1']]);
});
test('worked example 3: an empty column, no goal, entries with no valid kind in the column Unsorted', () => {
    check('review-empty-column', [FULL[0], FULL[2], FULL[6]], GOAL, SPRINT, [['e1', 'o1', 's1']]);
    check('review-no-goal', [FULL[0], FULL[2]], '', SPRINT, [['e1', 'o1', 's1']]);
    const u = check('review-no-kind', [FULL[0], e('x1', 'nothing', 'Something nobody sorted yet'), FULL[6]], GOAL, SPRINT);
    assert.equal(u.columns.length, 5); assert.equal(u.columns[4].x, 20 + 4 * 248);
    check('review-unknown-kind', [FULL[0], e('x1', 'demo', 'Shown at the end of the sprint'), FULL[4]], GOAL, SPRINT);
});
test('worked example 4: statuses that are not drawn, and an outcome with no evidence', () => {
    check('review-status-on-feedback', [e('f1', 'feedback', 'The receipt wording is confusing', {source: 'Shop owner', status: 'accepted'}), FULL[6]], GOAL, SPRINT);
    check('review-bad-status', [e('c1', 'change', 'Rewrite the receipt wording', {status: 'maybe'}), FULL[7], FULL[4]], GOAL, SPRINT);
    check('review-no-evidence', [FULL[0], FULL[2], FULL[3]], GOAL, SPRINT, [['e1', 'o1', 's1']]);
});
test('worked example 5: sources as written, long text wrapping, many cards stacking', () => {
    check('review-sources', [e('e1', 'evidence', 'Saved card paid in the demo', {source: 'Live demo, run by Dana and Sam', note: 'Shown on the staging shop'}), e('f1', 'feedback', 'The receipt wording is confusing', {source: 'Shop owner'}), e('f2', 'feedback', 'Checkout feels quick', {source: 'Three customers'})], GOAL, SPRINT);
    const long = check('review-long-titles', [e('e1', 'evidence', 'A shopper who is not signed in finished an order by giving only an email address and a delivery address', {source: 'Recorded demonstration to the shop owner and two customers', note: 'The payment provider asked for a written description of how the address is stored'}), e('o1', 'outcome', 'Short'), e('c1', 'change', 'Ask the payment provider whether a delivery address can be stored with the order instead of with the card', {status: 'proposed'})],
        'A shopper can check out as a guest and still receive every email about the order, in their own language and currency', SPRINT);
    assert.ok(long.goalLines.length > 1 && long.es[0].titleLines.length > 1 && long.es[0].small.length > 3);
    const many = check('review-many', [...Array.from({length: 6}, (_, i) => e('f' + (i + 1), 'feedback', 'Feedback item ' + (i + 1), {source: i % 2 ? 'Shop owner' : 'Customer'})), FULL[0], FULL[6]], GOAL, SPRINT);
    const fb = many.columns[2].entries; assert.equal(fb[1].y - fb[0].y, fb[0].h + CARD_GAP);
});
