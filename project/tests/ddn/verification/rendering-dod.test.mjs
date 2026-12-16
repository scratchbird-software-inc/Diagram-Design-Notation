import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

// Recomputes the worked examples of standard/presentation/rendering-dod.md. The model is written from the chapter, not from the code: it wraps the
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
const COL_W = 224, GAP = 24, PAD = 10, CPAD = 8, HEAD = 46, CARD_GAP = 8, MIN_CARD = 44, EMPTY = 40, BAND_GAP = 20, HEADER_H = 40, CARD_W = COL_W - 2 * CPAD, LEFT = 20, TOP = 64, W = 3 * COL_W + 2 * GAP, MARK = 14, MARK_ROOM = MARK + 8;
const HEADINGS = {scope: 'Scope', criterion: 'Criteria', evidence: 'Evidence', '': 'Unsorted'};
const KINDS = ['scope', 'criterion', 'evidence'], ALLOWED = [['evidence', 'criterion'], ['scope', 'criterion']];
const FILL = {scope: '#faf5ff', criterion: '#ffffff', evidence: '#eff6ff', '': '#ffffff'}, STROKE = {scope: '#7e22ce', criterion: '#94a3b8', evidence: '#1d4ed8', '': '#94a3b8'};
// `entries`: {id, kind, title, checked, source, note} in the order written; `links`: [from, to, connector id].
function model(entries, version, increment, links = []) {
    const es = entries.map(e => ({...e, kind: KINDS.includes(e.kind) ? e.kind : '', source: e.kind === 'evidence' ? e.source : undefined, checked: e.kind === 'criterion' && ['yes', 'no'].includes(e.checked) ? e.checked : ''}));
    const kinds = [...KINDS, ...es.some(e => !e.kind) ? [''] : []];
    const columns = kinds.map((k, index) => ({kind: k, heading: HEADINGS[k], x: LEFT + index * (COL_W + GAP), entries: es.filter(e => e.kind === k)}));
    for (const c of columns) for (const e of c.entries) {
        e.titleLines = wrap(e.title, CARD_W - 2 * PAD - (e.checked ? MARK_ROOM : 0), 14);
        const lines = [...e.source ? ['Source: ' + e.source] : [], ...e.note ? [e.note] : []];
        e.small = lines.flatMap(l => wrap(l, CARD_W - 2 * PAD, 11));
        e.h = Math.max(MIN_CARD, PAD + 18 * e.titleLines.length + (e.small.length ? 4 + 14 * e.small.length : 0) + PAD);
        e.x = c.x + CPAD;
    }
    const body = c => c.entries.length ? c.entries.reduce((n, e) => n + e.h + CARD_GAP, 0) : EMPTY;
    const colTop = TOP + HEADER_H + BAND_GAP, colH = HEAD + CARD_GAP + Math.max(...columns.map(body));
    for (const c of columns) { let y = colTop + HEAD + CARD_GAP; for (const e of c.entries) { e.y = y; y += e.h + CARD_GAP; } }
    const n = k => es.filter(e => e.kind === k).length, checkedN = es.filter(e => e.checked === 'yes').length;
    const caption = `${n('scope')} scope item${n('scope') === 1 ? '' : 's'}, ${n('criterion')} criteri${n('criterion') === 1 ? 'on' : 'a'} (${checkedN} checked), ${n('evidence')} evidence`;
    return {es, columns, colTop, colH, caption, version, increment, links, byId: new Map(es.map(e => [e.id, e]))};
}
function check(slug, entries, version, increment, links = []) {
    const scene = load(slug), m = model(entries, version, increment, links), texts = it => it.primitives.filter(p => p.kind === 'text').flatMap(p => p.runs);
    const views = scene.items.filter(i => i.target === 'view' && i.bounds.x >= LEFT);
    // The header band.
    const head = views[0], t = texts(head);
    sameNums(head.primitives[0].d, nums(roundedPath(LEFT, TOP, W, HEADER_H, 8)), slug + ' header');
    assert.equal(head.primitives[0].paint.stroke, '#1d4ed8'); assert.equal(head.primitives[0].paint['stroke-dasharray'], undefined);
    const want = [['Definition of Done' + (version ? ': ' + version : ''), 30, TOP + 25, 15]];
    if (increment) want.push([increment, LEFT + W - PAD, TOP + 25, 13]);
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
            assert.equal(prims[0].paint.stroke, STROKE[e.kind]); if (slug !== 'dod-dark') assert.equal(prims[0].paint.fill, FILL[e.kind]);
            assert.equal(prims[0].paint['stroke-dasharray'], e.kind ? undefined : '4 3');
            let marks = 0;
            if (e.checked) {
                const mx = e.x + CARD_W - PAD - MARK, my = e.y + PAD, r = prims[1];
                assert.equal(r.kind, 'rect'); assert.deepEqual([r.bounds.x, r.bounds.y, r.bounds.width, r.bounds.height], [mx, my, MARK, MARK]); marks = 1;
                if (e.checked === 'yes') { assert.equal(prims[2].kind, 'path'); sameNums(prims[2].d, [mx + 3, my + 7, mx + 6, my + 10, mx + 11, my + 4], slug + ' tick ' + e.id); marks = 2; }
            }
            const w = [];
            e.titleLines.forEach((l, j) => { if (l) w.push([l, e.x + PAD, e.y + PAD + 14 + 18 * j, 14]); });
            e.small.forEach((l, j) => w.push([l, e.x + PAD, e.y + PAD + 18 * e.titleLines.length + 4 + 11 + 14 * j, 11]));
            assert.equal(rt.length, w.length, slug + ' texts of ' + e.id);
            w.forEach((x, j) => { assert.equal(rt[j].text, x[0]); near(rt[j].x, x[1], x[0] + ' x'); near(rt[j].y, x[2], x[0] + ' y'); assert.equal(rt[j].style['font-size'], x[3]); });
            assert.equal(prims.length, 1 + marks + w.length, 'primitives of ' + e.id);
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
const S1 = e('s1', 'scope', 'Express checkout'), S2 = e('s2', 'scope', 'Refund by email', {note: 'Added late in the sprint'});
const C1 = e('c1', 'criterion', 'Automated tests pass', {checked: 'yes'}), C2 = e('c2', 'criterion', 'A second person reviewed the change', {checked: 'yes'}), C3 = e('c3', 'criterion', 'Help pages are updated', {checked: 'no'}), C4 = e('c4', 'criterion', 'Checked with a screen reader');
const E1 = e('e1', 'evidence', 'Test run 482 passed', {source: 'build server, run 482'}), E2 = e('e2', 'evidence', 'Review comments resolved', {source: 'pull request 311'});
const FULL = [S1, S2, C1, C2, C3, C4, E1, E2], VERSION = '3.2', INCREMENT = 'Release 12';
const LINKS = [['s1', 'c1', 'l1'], ['s2', 'c1', 'l2'], ['s1', 'c2', 'l3'], ['e1', 'c1', 'l4'], ['e2', 'c2', 'l5']];

test('worked example 1: a full sheet: header band, three columns, eight cards, ticks and caption', () => {
    const m = check('dod-full', FULL, VERSION, INCREMENT, LINKS);
    assert.equal(m.colTop, 124);
    assert.equal(m.caption, '2 scope items, 4 criteria (2 checked), 2 evidence');
});
test('worked example 2: links between facing edges; a tick for yes, an open box for no, no mark when nothing was written', () => {
    check('dod-checked-evidence', [C1, E1], VERSION, INCREMENT, [['e1', 'c1', 'l1']]);
    check('dod-unchecked', [C3, C4, C1, E1], VERSION, INCREMENT, [['e1', 'c1', 'l1']]);
    check('dod-scope-links', [S1, S2, C1, C2, E2], VERSION, INCREMENT, [['s1', 'c1', 'l1'], ['s1', 'c2', 'l2'], ['s2', 'c2', 'l3'], ['e2', 'c2', 'l4']]);
    check('dod-bad-link', [S1, C1, E1], VERSION, INCREMENT, [['s1', 'c1', 'l1'], ['e1', 'c1', 'l2'], ['c1', 'e1', 'l3'], ['c1', 's1', 'l4'], ['s1', 'e1', 'l5']]);
    check('dod-note', FULL, VERSION, INCREMENT, LINKS);
    const note = load('dod-note').items.find(i => i.target === 'conf::n1'); assert.ok(note, 'the note is drawn'); assert.deepEqual([note.bounds.x, note.bounds.y, note.bounds.width], [20 + W + 24, 64, 220]);
    check('dod-dark', FULL, VERSION, INCREMENT, LINKS);
});
test('worked example 3: a checked criterion with no evidence, and cards that carry a warning, are drawn like any other', () => {
    check('dod-checked-no-evidence', [S1, C1], VERSION, INCREMENT, [['s1', 'c1', 'l1']]);
    check('dod-bad-checked', [e('c1', 'criterion', 'Automated tests pass', {checked: 'maybe'}), e('e1', 'evidence', 'Test run 482 passed', {checked: 'yes'}), C4], VERSION, INCREMENT);
    check('dod-no-criteria', [S1, E1], VERSION, INCREMENT);
});
test('worked example 4: no version, an empty column, entries with no valid kind in the column Unsorted', () => {
    check('dod-no-version', [C1, E1], '', INCREMENT, [['e1', 'c1', 'l1']]);
    check('dod-empty-column', [S1, C2, C3], VERSION, INCREMENT, [['s1', 'c2', 'l1']]);
    const u = check('dod-no-kind', [S1, e('x1', 'nothing', 'Something nobody sorted yet'), C2], VERSION, INCREMENT, [['s1', 'c2', 'l1']]);
    assert.equal(u.columns.length, 4); assert.equal(u.columns[3].x, 20 + 3 * 248);
    check('dod-unknown-kind', [S1, e('x1', 'verdict', 'Ready to release'), C1], VERSION, INCREMENT, [['s1', 'c1', 'l1']]);
});
test('worked example 5: the source as written, long text wrapping (a marked criterion wraps earlier), many cards stacking', () => {
    check('dod-source', [C1, e('e1', 'evidence', 'Test run 482 passed', {source: 'https://builds.example.com/run/482'}), e('e2', 'evidence', 'Unit tests', {source: 'tests/checkout.test', note: 'Run on the build server'})], VERSION, INCREMENT, [['e1', 'c1', 'l1'], ['e2', 'c1', 'l2']]);
    const long = check('dod-long-titles', [e('s1', 'scope', 'A shopper who is not signed in can finish an order by giving only an email address and a delivery address'), e('c1', 'criterion', 'Every change that touches payment has been read by a second person who did not write it', {checked: 'yes', note: 'Applies to every release, not only to this one'}), e('c2', 'criterion', 'Short'),
        e('e1', 'evidence', 'The payment provider confirmed in writing that the address can be stored with the order', {source: 'Message from the payment provider to the shop owner on the third of March', note: 'Kept with the release notes'})], VERSION, INCREMENT, [['s1', 'c1', 'l1'], ['e1', 'c1', 'l2']]);
    assert.ok(long.es[1].titleLines.length > 1 && long.es[3].small.length > 3);
    const many = check('dod-many', [...Array.from({length: 6}, (_, i) => e('c' + (i + 1), 'criterion', 'Criterion ' + (i + 1), i % 3 === 0 ? {checked: 'yes'} : i % 3 === 1 ? {checked: 'no'} : {})), S1, E1], VERSION, INCREMENT, [['e1', 'c1', 'l1']]);
    const cs = many.columns[1].entries; assert.equal(cs[1].y - cs[0].y, cs[0].h + CARD_GAP);
});
