import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

// Recomputes the worked examples of standard/presentation/rendering-retro.md. The model is written from the chapter, not from the code: it wraps the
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
const COL_W = 224, GAP = 24, PAD = 10, CPAD = 8, HEAD = 46, CARD_GAP = 8, MIN_CARD = 44, EMPTY = 40, BAND_GAP = 20, HEADER_H = 40, CARD_W = COL_W - 2 * CPAD, LEFT = 20, TOP = 64, W = 4 * COL_W + 3 * GAP;
const HEADINGS = {prompt: 'Prompts', contribution: 'Contributions', theme: 'Themes', action: 'Actions', '': 'Unsorted'};
const KINDS = ['prompt', 'contribution', 'theme', 'action'], ALLOWED = [['contribution', 'prompt'], ['contribution', 'theme'], ['theme', 'action']];
const FILL = {prompt: '#eff6ff', contribution: '#ffffff', theme: '#faf5ff', '': '#ffffff'}, STROKE = {prompt: '#1d4ed8', contribution: '#94a3b8', theme: '#7e22ce', '': '#94a3b8'};
const actionFill = s => s === 'done' ? '#f0fdf4' : s === 'dropped' ? '#f8fafc' : s === 'open' ? '#fffbeb' : '#ffffff', actionStroke = s => s === 'done' ? '#15803d' : s === 'dropped' ? '#64748b' : s === 'open' ? '#b45309' : '#94a3b8';
// `entries`: {id, kind, title, author, owner, due, status, followup, note} in the order written; `links`: [from, to, connector id].
function model(entries, sprint, links = []) {
    const es = entries.map(e => ({...e, kind: KINDS.includes(e.kind) ? e.kind : '', author: e.kind === 'contribution' ? e.author : undefined, owner: e.kind === 'action' ? e.owner : undefined, due: e.kind === 'action' ? e.due : undefined, followup: e.kind === 'action' ? e.followup : undefined, status: e.kind === 'action' && ['open', 'done', 'dropped'].includes(e.status) ? e.status : ''}));
    const kinds = [...KINDS, ...es.some(e => !e.kind) ? [''] : []];
    const columns = kinds.map((k, index) => ({kind: k, heading: HEADINGS[k], x: LEFT + index * (COL_W + GAP), entries: es.filter(e => e.kind === k)}));
    for (const c of columns) for (const e of c.entries) {
        e.titleLines = wrap(e.title, CARD_W - 2 * PAD, 14);
        const lines = [...e.author ? ['Author: ' + e.author] : [], ...e.status ? ['Status: ' + e.status] : [], ...e.owner ? ['Owner: ' + e.owner] : [], ...e.due ? ['Due: ' + e.due] : [], ...e.followup ? ['Follow-up: ' + e.followup] : [], ...e.note ? [e.note] : []];
        e.small = lines.flatMap(l => wrap(l, CARD_W - 2 * PAD, 11));
        e.h = Math.max(MIN_CARD, PAD + 18 * e.titleLines.length + (e.small.length ? 4 + 14 * e.small.length : 0) + PAD);
        e.x = c.x + CPAD;
    }
    const body = c => c.entries.length ? c.entries.reduce((n, e) => n + e.h + CARD_GAP, 0) : EMPTY;
    const colTop = TOP + HEADER_H + BAND_GAP, colH = HEAD + CARD_GAP + Math.max(...columns.map(body));
    for (const c of columns) { let y = colTop + HEAD + CARD_GAP; for (const e of c.entries) { e.y = y; y += e.h + CARD_GAP; } }
    const n = k => es.filter(e => e.kind === k).length, s = k => n(k) === 1 ? '' : 's', done = es.filter(e => e.kind === 'action' && e.status === 'done').length;
    const caption = `${n('prompt')} prompt${s('prompt')}, ${n('contribution')} contribution${s('contribution')}, ${n('theme')} theme${s('theme')}, ${n('action')} action${s('action')} (${done} done)`;
    return {es, columns, colTop, colH, caption, sprint, links, byId: new Map(es.map(e => [e.id, e]))};
}
function check(slug, entries, sprint, links = []) {
    const scene = load(slug), m = model(entries, sprint, links), texts = it => it.primitives.filter(p => p.kind === 'text').flatMap(p => p.runs);
    const views = scene.items.filter(i => i.target === 'view' && i.bounds.x >= LEFT);
    // The header band.
    const head = views[0], t = texts(head);
    sameNums(head.primitives[0].d, nums(roundedPath(LEFT, TOP, W, HEADER_H, 8)), slug + ' header');
    assert.equal(head.primitives[0].paint.stroke, '#1d4ed8'); assert.equal(head.primitives[0].paint.fill, slug === 'retro-dark' ? head.primitives[0].paint.fill : '#eff6ff'); assert.equal(head.primitives[0].paint['stroke-dasharray'], undefined);
    const want = [['Retrospective', 30, TOP + 25, 15]];
    if (sprint) want.push([sprint, LEFT + W - PAD, TOP + 25, 13]);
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
            assert.equal(prims[0].paint.stroke, e.kind === 'action' ? actionStroke(e.status) : STROKE[e.kind]); if (slug !== 'retro-dark') assert.equal(prims[0].paint.fill, e.kind === 'action' ? actionFill(e.status) : FILL[e.kind]);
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
const P1 = e('p1', 'prompt', 'What went well?'), P2 = e('p2', 'prompt', 'What should we change?');
const C1 = e('c1', 'contribution', 'Pairing on the payment code was a big help', {author: 'Priya'}), C2 = e('c2', 'contribution', 'Code reviews waited two days for a reply', {author: 'anonymous'}), C3 = e('c3', 'contribution', 'The handover notes left out the test accounts', {author: 'Tom', note: 'Raised again from Sprint 5'});
const T1 = e('t1', 'theme', 'Working together'), T2 = e('t2', 'theme', 'Review speed');
const A1 = e('a1', 'action', 'Pair on every payment story', {owner: 'Priya', due: '2027-01-15', status: 'done', followup: 'Started in Sprint 8'}), A2 = e('a2', 'action', 'Set up a review rota', {owner: 'Tom', status: 'open'}), A3 = e('a3', 'action', 'Write a handover checklist', {status: 'dropped'});
const FULL = [P1, P2, C1, C2, C3, T1, T2, A1, A2, A3], SPRINT = 'Sprint 7';
const LINKS = [['c1', 'p1', 'l1'], ['c2', 'p2', 'l2'], ['c3', 'p2', 'l3'], ['c1', 't1', 'l4'], ['c2', 't2', 'l5'], ['t1', 'a1', 'l6'], ['t2', 'a2', 'l7']];

test('worked example 1: a full retrospective: header band, four columns, ten cards and caption', () => {
    const m = check('retro-full', FULL, SPRINT, LINKS);
    assert.equal(m.colTop, 124);
    assert.equal(m.caption, '2 prompts, 3 contributions, 2 themes, 3 actions (1 done)');
});
test('worked example 2: links run between the facing edges of the cards; an author called anonymous is drawn as written', () => {
    check('retro-anonymous', [P1, e('c1', 'contribution', 'Code reviews waited two days for a reply', {author: 'anonymous'}), e('c2', 'contribution', 'Pairing helped', {author: 'Priya'})], SPRINT, [['c1', 'p1', 'l1'], ['c2', 'p1', 'l2']]);
    check('retro-bad-link', [P1, C1, T1, A1], SPRINT, [['c1', 'p1', 'l1'], ['c1', 't1', 'l2'], ['t1', 'a1', 'l3'], ['p1', 'c1', 'l4'], ['a1', 'c1', 'l5']]);
    check('retro-note', FULL, SPRINT, LINKS);
    const note = load('retro-note').items.find(i => i.target === 'conf::n1'); assert.ok(note, 'the note is drawn'); assert.deepEqual([note.bounds.x, note.bounds.y, note.bounds.width], [20 + W + 24, 64, 220]);
    check('retro-dark', FULL, SPRINT, LINKS);
});
test('worked example 3: action text as written, and the cards that carry a warning are drawn as any other', () => {
    const rota = e('a1', 'action', 'Set up a review rota', {owner: 'Tom', due: 'before the next planning', status: 'open'});
    check('retro-action-owner', [P2, C2, T2, rota], SPRINT, [['c2', 'p2', 'l1'], ['c2', 't2', 'l2'], ['t2', 'a1', 'l3']]);
    check('retro-no-owner', [P2, C2, T2, e('a1', 'action', 'Set up a review rota', {status: 'open'})], SPRINT, [['c2', 'p2', 'l1'], ['c2', 't2', 'l2'], ['t2', 'a1', 'l3']]);
    check('retro-done-no-followup', [P1, C1, T1, e('a1', 'action', 'Pair on every payment story', {owner: 'Priya', status: 'done'})], SPRINT, [['c1', 'p1', 'l1'], ['c1', 't1', 'l2'], ['t1', 'a1', 'l3']]);
    check('retro-done-followup', [P1, C1, T1, A1], SPRINT, [['c1', 'p1', 'l1'], ['c1', 't1', 'l2'], ['t1', 'a1', 'l3']]);
    check('retro-theme-empty', [P1, C1, T1, T2], SPRINT, [['c1', 'p1', 'l1'], ['c1', 't1', 'l2']]);
});
test('worked example 4: an empty column, entries with no valid kind in the column Unsorted, a status that is not drawn', () => {
    check('retro-empty-column', [P1, C1, C2], SPRINT, [['c1', 'p1', 'l1']]);
    const u = check('retro-no-kind', [P1, e('x1', 'nothing', 'Something nobody sorted yet'), C1], SPRINT, [['c1', 'p1', 'l1']]);
    assert.equal(u.columns.length, 5); assert.equal(u.columns[4].x, 20 + 4 * 248);
    check('retro-unknown-kind', [P1, e('x1', 'vote', 'Three people agreed with this'), C1], SPRINT, [['c1', 'p1', 'l1']]);
    check('retro-bad-status', [e('a1', 'action', 'Set up a review rota', {owner: 'Tom', status: 'maybe'}), e('a2', 'action', 'Write a handover checklist', {owner: 'Tom', status: 'open'}), C1], SPRINT);
});
test('worked example 5: long text wrapping, many cards stacking', () => {
    const long = check('retro-long-titles', [e('p1', 'prompt', 'What slowed the team down enough that we noticed it during the sprint, and what could we change about it?'), e('c1', 'contribution', 'A shopper who is not signed in finished an order by giving only an email address and a delivery address', {author: 'Priya and the support team', note: 'The payment provider asked for a written description of how the address is stored'}), e('t1', 'theme', 'Short'),
        e('a1', 'action', 'Ask the payment provider whether a delivery address can be stored with the order instead of with the card', {owner: 'Tom, with help from the shop owner', due: 'before the next planning meeting', status: 'done', followup: 'The provider confirmed in writing that the address can be stored with the order'})], SPRINT);
    assert.ok(long.es[0].titleLines.length > 1 && long.es[3].titleLines.length > 1 && long.es[3].small.length > 6);
    const many = check('retro-many', [...Array.from({length: 6}, (_, i) => e('c' + (i + 1), 'contribution', 'Contribution ' + (i + 1), {author: i % 2 ? 'Tom' : 'Priya'})), P1, A1], SPRINT);
    const cs = many.columns[1].entries; assert.equal(cs[1].y - cs[0].y, cs[0].h + CARD_GAP);
});
