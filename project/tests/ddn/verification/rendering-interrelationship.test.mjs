import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

// Recomputes the worked examples of standard/presentation/rendering-interrelationship.md. The model is written from the chapter, not from the code: it
// sizes the boxes, puts them on the circle, then draws the boxes, badges, arrows, labels and caption by the chapter's numbers and compares them with the
// committed scenes. Primitives are compared in the picture's own coordinates (the view may move the whole picture by a transform on each item).
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..');
const dir = path.join(root, 'standard/conformance/scenes');
const load = slug => JSON.parse(readFileSync(path.join(dir, readdirSync(dir).find(f => f.endsWith(`-${slug}.scene.json`))), 'utf8'));
const item = (scene, id) => scene.items.find(i => i.target === 'conf::' + id);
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
const W = 168, PAD = 10, TITLE = 13, TITLE_LINE = 17, NOTE = 11, NOTE_LINE = 14, BADGE_W = 52, BADGE_H = 18, MIN_H = 64, OFFSET = 64, HEAD = 10, HEAD_HALF = 4, LABEL_H = 18;
const roundedPath = (x, y, w, h, r) => `M${x + r},${y}H${x + w - r}Q${x + w},${y} ${x + w},${y + r}V${y + h - r}Q${x + w},${y + h} ${x + w - r},${y + h}H${x + r}Q${x},${y + h} ${x},${y + h - r}V${y + r}Q${x},${y} ${x + r},${y}Z`;
// `issues`: {id, title, note}; `links`: [from, to, label] in the order written.
function model(issues, links) {
    const placed = issues.map(s => {
        const titleLines = wrap(s.title, W - 2 * PAD, TITLE), noteLines = s.note ? wrap(s.note, W - 2 * PAD, NOTE) : [];
        return {...s, titleLines, noteLines, h: Math.max(MIN_H, PAD + TITLE_LINE * titleLines.length + (noteLines.length ? 4 + NOTE_LINE * noteLines.length : 0) + 8 + BADGE_H + PAD), out: 0, inn: 0};
    });
    const n = placed.length, maxH = Math.max(...placed.map(p => p.h)), R = n < 2 ? 0 : Math.max(120, Math.ceil((Math.hypot(W, maxH) + 40) / (2 * Math.sin(Math.PI / n))));
    const cx = R + W / 2, cy = R + maxH / 2;
    placed.forEach((p, i) => { const a = -Math.PI / 2 + 2 * Math.PI * i / n; p.cx = r2(cx + R * Math.cos(a)); p.cy = r2(cy + R * Math.sin(a)); p.x = r2(p.cx - W / 2); p.y = r2(p.cy - p.h / 2); });
    const byId = new Map(placed.map(p => [p.id, p])), seen = new Set(), kept = [];
    for (const [a, b, label] of links) { if (!byId.has(a) || !byId.has(b) || a === b || seen.has(a + '>' + b)) continue; seen.add(a + '>' + b); kept.push([byId.get(a), byId.get(b), label ?? '']); byId.get(a).out++; byId.get(b).inn++; }
    return {placed, kept, seen, n, R};
}
const edgePoint = (b, tx, ty) => { const mx = b.x + W / 2, my = b.y + b.h / 2, dx = tx - mx, dy = ty - my, t = Math.min(dx ? W / 2 / Math.abs(dx) : Infinity, dy ? b.h / 2 / Math.abs(dy) : Infinity); return [r2(mx + dx * t), r2(my + dy * t)]; };
function check(slug, issues, links, caption) {
    const scene = load(slug), m = model(issues, links);
    for (const p of m.placed) {
        const prims = item(scene, p.id).primitives;
        sameNums(prims[0].d, nums(roundedPath(p.x, p.y, W, p.h, 8)), slug + ' box ' + p.id);
        const words = prims.filter(q => q.kind === 'text').flatMap(q => q.runs);
        const want = [];
        p.titleLines.forEach((l, i) => { if (l) want.push([l, p.x + PAD, p.y + PAD + TITLE + TITLE_LINE * i, TITLE]); });
        const c = p.y + PAD + TITLE_LINE * p.titleLines.length;
        p.noteLines.forEach((l, i) => want.push([l, p.x + PAD, c + 4 + NOTE + NOTE_LINE * i, NOTE]));
        const by = p.y + p.h - PAD - BADGE_H;
        want.push([`out ${p.out}`, p.x + PAD + BADGE_W / 2, by + 13, NOTE], [`in ${p.inn}`, p.x + W - PAD - BADGE_W / 2, by + 13, NOTE]);
        assert.equal(words.length, want.length, slug + ' texts of ' + p.id);
        want.forEach((w, i) => { assert.equal(words[i].text, w[0]); near(words[i].x, w[1], w[0] + ' x'); near(words[i].y, w[2], w[0] + ' y'); assert.equal(words[i].style['font-size'], w[3]); });
        const badges = prims.filter(q => q.kind === 'path').slice(1);
        sameNums(badges[0].d, nums(roundedPath(p.x + PAD, by, BADGE_W, BADGE_H, 9)), 'out badge');
        sameNums(badges[1].d, nums(roundedPath(p.x + W - PAD - BADGE_W, by, BADGE_W, BADGE_H, 9)), 'in badge');
        assert.equal(words.at(-2).style['text-anchor'], 'middle');
    }
    m.kept.forEach(([a, z, label], k) => {
        const id = 'l' + (links.findIndex(l => l[0] === a.id && l[1] === z.id) + 1), prims = item(scene, id).primitives;
        const ca = [a.x + W / 2, a.y + a.h / 2], cz = [z.x + W / 2, z.y + z.h / 2], len = Math.hypot(cz[0] - ca[0], cz[1] - ca[1]), ux = (cz[0] - ca[0]) / len, uy = (cz[1] - ca[1]) / len;
        let p0, p1, mid, q, d;
        if (m.seen.has(z.id + '>' + a.id)) {
            q = [r2((ca[0] + cz[0]) / 2 - OFFSET * uy), r2((ca[1] + cz[1]) / 2 + OFFSET * ux)];
            p0 = edgePoint(a, ...q); p1 = edgePoint(z, ...q); mid = [r2(p0[0] / 4 + q[0] / 2 + p1[0] / 4), r2(p0[1] / 4 + q[1] / 2 + p1[1] / 4)];
            const l = Math.hypot(p1[0] - q[0], p1[1] - q[1]); d = [(p1[0] - q[0]) / l, (p1[1] - q[1]) / l];
            assert.ok(prims[0].d.includes('Q'), 'an arc');
        } else {
            p0 = edgePoint(a, ...cz); p1 = edgePoint(z, ...ca); mid = [r2((p0[0] + p1[0]) / 2), r2((p0[1] + p1[1]) / 2)];
            const l = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]); d = [(p1[0] - p0[0]) / l, (p1[1] - p0[1]) / l];
            assert.ok(!prims[0].d.includes('Q'), 'a straight line');
        }
        sameNums(prims[0].d, q ? [...p0, ...q, ...p1] : [...p0, ...p1], slug + ' line ' + id);
        const base = [p1[0] - HEAD * d[0], p1[1] - HEAD * d[1]];
        sameNums(prims[1].d, [...p1, r2(base[0] - HEAD_HALF * d[1]), r2(base[1] + HEAD_HALF * d[0]), r2(base[0] + HEAD_HALF * d[1]), r2(base[1] - HEAD_HALF * d[0])], slug + ' head ' + id);
        assert.equal(prims[1].paint.fill, '#64748b');
        if (label) {
            const tw = estimate(label, NOTE);
            sameNums(prims[2].d, nums(roundedPath(r2(mid[0] - (tw + 10) / 2), r2(mid[1] - LABEL_H / 2), r2(tw + 10), LABEL_H, 4)), 'label pill');
            const t = prims[3].runs[0]; assert.equal(t.text, label); near(t.x, mid[0], 'label x'); near(t.y, mid[1] + 4, 'label y'); assert.equal(t.style['text-anchor'], 'middle');
        } else assert.equal(prims.length, 2);
    });
    const left = Math.min(...m.placed.map(p => p.x)), bottom = Math.max(...m.placed.map(p => p.y + p.h)), cap = scene.items.at(-1).primitives;
    sameNums(cap[0].d, nums(roundedPath(left, bottom + 24, r2(estimate(caption, 13) + 16), 28, 6)), 'caption box');
    assert.equal(cap[1].runs[0].text, caption); near(cap[1].runs[0].x, left + 8, 'caption x'); near(cap[1].runs[0].y, bottom + 24 + 19, 'caption y');
    return m;
}
const FIVE = [{id: 'a', title: 'Late deliveries'}, {id: 'b', title: 'Staff turnover'}, {id: 'c', title: 'Rushed packing'}, {id: 'd', title: 'Unclear schedules'}, {id: 'e', title: 'Customer complaints'}];
const FIVE_LINKS = [['b', 'd'], ['b', 'c'], ['d', 'c'], ['d', 'a'], ['c', 'e'], ['a', 'e'], ['b', 'a']];

test('worked example 1: five issues: heights, radius 193, centres, badges, straight arrows and the caption', () => {
    const m = check('irel-five', FIVE, FIVE_LINKS, '5 issues, 7 influences');
    assert.deepEqual(m.placed.map(p => p.h), [64, 64, 64, 64, 80]);
    assert.equal(m.R, 193);
    assert.deepEqual([m.placed[0].x, m.placed[0].y], [193, 8]);
    assert.deepEqual(m.placed.map(p => [p.out, p.inn]), [[1, 2], [3, 0], [1, 2], [2, 1], [0, 2]]);
});
test('worked example 2: two issues: radius 120, one above the other', () => {
    const m = check('irel-two', [{id: 'a', title: 'Staff turnover'}, {id: 'b', title: 'Rushed packing'}], [['a', 'b']], '2 issues, 1 influence');
    assert.equal(m.R, 120); assert.deepEqual([m.placed[0].x, m.placed[0].y, m.placed[1].x, m.placed[1].y], [120, 0, 120, 240]);
});
test('worked example 3: twelve issues: the radius grows with the number of issues', () => {
    const issues = Array.from({length: 12}, (_, i) => ({id: 'i' + (i + 1), title: 'Issue ' + (i + 1)})), links = issues.map((_, i) => ['i' + (i + 1), 'i' + ((i + 1) % 12 + 1)]);
    const m = check('irel-twelve', issues, links, '12 issues, 12 influences');
    assert.equal(m.R, Math.ceil((Math.hypot(168, 64) + 40) / (2 * Math.sin(Math.PI / 12))));
});
test('worked example 4: two opposite influences are two arcs, each with its label', () => {
    check('irel-opposite', [{id: 'a', title: 'Staff turnover'}, {id: 'b', title: 'Rushed packing'}, {id: 'c', title: 'Late deliveries'}], [['a', 'b', 'slower work'], ['b', 'a', 'stress'], ['b', 'c']], '3 issues, 3 influences');
});
test('worked example 5: labels on straight arrows sit at the middle of the line', () => {
    check('irel-label', FIVE, [['b', 'd', 'plans change'], ['d', 'c'], ['c', 'e', 'damaged parcels'], ['a', 'e']], '5 issues, 4 influences');
});
test('worked example 6: long titles and notes wrap and the radius follows the tallest box', () => {
    const m = check('irel-long-titles', [{id: 'a', title: 'Customers in the north and east of the town wait far too long for a reply to a simple question', note: 'Taken from the complaints log kept by the counter staff since September'}, {id: 'b', title: 'Staff turnover'}, {id: 'c', title: 'A very long word: internationalisation of the invoicing system'}, {id: 'd', title: 'Short'}], [['b', 'a'], ['c', 'a'], ['d', 'b']], '4 issues, 3 influences');
    assert.ok(m.placed[0].h > 100);
});
test('the warnings draw the picture as written: orphan, self, duplicate, thirteen, one', () => {
    check('irel-orphan', [...FIVE.slice(0, 4), {id: 'e', title: 'Parking is full'}], [['b', 'd'], ['b', 'c'], ['d', 'c'], ['d', 'a']], '5 issues, 4 influences');
    check('irel-self', FIVE, [...FIVE_LINKS, ['c', 'c']], '5 issues, 7 influences');
    check('irel-duplicate', FIVE, [...FIVE_LINKS, ['b', 'd']], '5 issues, 7 influences');
    const t = Array.from({length: 13}, (_, i) => ({id: 'i' + (i + 1), title: 'Issue ' + (i + 1)}));
    check('irel-thirteen', t, t.map((_, i) => ['i' + (i + 1), 'i' + ((i + 1) % 13 + 1)]), '13 issues, 13 influences');
    const one = check('irel-one', [{id: 'a', title: 'Late deliveries'}], [], '1 issue, 0 influences');
    assert.equal(one.R, 0);
});
test('a note on an issue is drawn under its title; the night theme draws the same places', () => {
    check('irel-issue-note', [{id: 'a', title: 'Staff turnover', note: 'Eight leavers this year'}, {id: 'b', title: 'Rushed packing'}, {id: 'c', title: 'Late deliveries'}], [['a', 'b'], ['b', 'c']], '3 issues, 2 influences');
    check('irel-dark', FIVE, FIVE_LINKS, '5 issues, 7 influences');
    const n = item(load('irel-note'), 'n1'); assert.ok(n, 'the note is drawn');
});
