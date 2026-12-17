import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

// Recomputes the worked examples of standard/presentation/rendering-strategy-map.md. The model is written from the chapter, not from the code: it sizes the
// objective boxes and the bands, places them, then draws the bands, boxes, arrows, hypothesis texts, the fixed note and the caption by the chapter's numbers and
// compares them with the committed scenes. Primitives are compared in the picture's own coordinates.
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
const W = 184, GAP_X = 48, GAP_Y = 48, PAD = 10, BAND_PAD = 16, LABEL_W = 148, BAND_GAP = 40, MIN_BAND = 72, MIN_H = 56, TITLE = 13, TITLE_LINE = 17, SMALL = 11, SMALL_LINE = 14, PER_ROW = 4;
const HEAD = 10, HEAD_HALF = 4, SHIFT = 6, PILL_H = 18, PILL_MAX = 240, LEFT = 32, NOTE_TOP = 64, FIRST_TOP = NOTE_TOP + 20 + 16;
const NOTE_TEXT = "Arrows show the author's hypotheses, not proven causes";
// A segment meets a rectangle grown by `grow` (Liang-Barsky clipping).
function meets(p, q, r, grow) {
    const x0 = r.x - grow, x1 = r.x + r.w + grow, y0 = r.y - grow, y1 = r.y + r.h + grow, dx = q[0] - p[0], dy = q[1] - p[1];
    let t0 = 0, t1 = 1;
    for (const [pp, qq] of [[-dx, p[0] - x0], [dx, x1 - p[0]], [-dy, p[1] - y0], [dy, y1 - p[1]]]) {
        if (pp === 0) { if (qq < 0) return false; continue; }
        const s = qq / pp;
        if (pp < 0) { if (s > t1) return false; if (s > t0) t0 = s; } else { if (s < t0) return false; if (s < t1) t1 = s; }
    }
    return true;
}
const roundedPath = (x, y, w, h, r) => `M${x + r},${y}H${x + w - r}Q${x + w},${y} ${x + w},${y + r}V${y + h - r}Q${x + w},${y + h} ${x + w - r},${y + h}H${x + r}Q${x},${y + h} ${x},${y + h - r}V${y + r}Q${x},${y} ${x + r},${y}Z`;
const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
const hit = (a, b, grow) => a.x < b.x + b.w + grow && b.x < a.x + a.w + grow && a.y < b.y + b.h + grow && b.y < a.y + a.h + grow;
// `bands`: [{id, title, members}] and `objects`: [{id, title, owner, note}] in the order written; `links`: [from, to, hypothesis, strength] in the order written.
function model(bands, objects, links) {
    const info = new Map(objects.map(o => {
        const titleLines = wrap(o.title, W - 2 * PAD, TITLE), details = [o.owner ? 'Owner: ' + o.owner : '', o.note ?? ''].filter(Boolean).flatMap(d => wrap(d, W - 2 * PAD, SMALL));
        return [o.id, {...o, titleLines, details, h: Math.max(MIN_H, PAD + TITLE_LINE * titleLines.length + (details.length ? 4 + SMALL_LINE * details.length : 0) + PAD)}];
    }));
    const held = new Set(), groups = bands.map(b => ({...b, keys: b.members.filter(k => info.has(k) && !held.has(k) && held.add(k))}));
    const loose = objects.map(o => o.id).filter(k => !held.has(k));
    if (loose.length) groups.push({id: null, title: 'No perspective', keys: loose, loose: true});
    const cols = Math.min(PER_ROW, Math.max(1, ...groups.map(g => g.keys.length)));
    const bandW = LABEL_W + BAND_PAD + cols * W + (cols - 1) * GAP_X + BAND_PAD, firstX = LEFT + LABEL_W + BAND_PAD;
    const boxes = new Map(), labels = [];
    let top = FIRST_TOP;
    for (const g of groups) {
        g.labelLines = wrap(g.title, LABEL_W - 24, 14);
        const rows = []; for (let i = 0; i < g.keys.length; i += PER_ROW) rows.push(g.keys.slice(i, i + PER_ROW));
        const rowH = rows.map(r => Math.max(...r.map(k => info.get(k).h)));
        g.top = top; g.height = Math.max(MIN_BAND, 24 + 18 * g.labelLines.length, 2 * BAND_PAD + rowH.reduce((s, h) => s + h, 0) + GAP_Y * Math.max(0, rows.length - 1));
        let y = top + BAND_PAD;
        rows.forEach((r, ri) => { r.forEach((k, ci) => boxes.set(k, {x: firstX + ci * (W + GAP_X), y, w: W, h: rowH[ri]})); y += rowH[ri] + GAP_Y; });
        g.labelLines.forEach((l, i) => labels.push({x: LEFT + 12, y: top + 10 + 18 * i, w: estimate(l, 14), h: 18}));
        top += g.height + BAND_GAP;
    }
    const bottom = top - BAND_GAP;
    const seen = new Set(), kept = [];
    for (const l of links) { if (!info.has(l[0]) || !info.has(l[1]) || l[0] === l[1] || seen.has(l[0] + '>' + l[1])) continue; seen.add(l[0] + '>' + l[1]); kept.push(l); }
    return {info, groups, boxes, labels, bandW, bottom, kept, seen, objects: objects.length};
}
const edgePoint = (b, tx, ty) => { const mx = b.x + b.w / 2, my = b.y + b.h / 2, dx = tx - mx, dy = ty - my, t = Math.min(dx ? b.w / 2 / Math.abs(dx) : Infinity, dy ? b.h / 2 / Math.abs(dy) : Infinity); return [r2(mx + dx * t), r2(my + dy * t)]; };
function check(slug, bands, objects, links, caption) {
    const scene = load(slug), m = model(bands, objects, links);
    // The bands.
    for (const g of m.groups) {
        if (g.loose) continue;
        const prims = item(scene, g.id).primitives;
        sameNums(prims[0].d, nums(roundedPath(LEFT, g.top, m.bandW, g.height, 6)), slug + ' band ' + g.id);
        sameNums(prims[1].d, [LEFT + LABEL_W, g.top, LEFT + LABEL_W, g.top + g.height], slug + ' label rule ' + g.id);
        const words = prims.filter(q => q.kind === 'text').flatMap(q => q.runs);
        assert.equal(words.length, g.labelLines.length, slug + ' label lines of ' + g.id);
        g.labelLines.forEach((l, i) => { assert.equal(words[i].text, l); near(words[i].x, LEFT + 12, l + ' x'); near(words[i].y, g.top + 24 + 18 * i, l + ' y'); assert.equal(words[i].style['font-size'], 14); });
    }
    // The boxes.
    for (const o of objects) {
        const b = m.boxes.get(o.id), i = m.info.get(o.id), prims = item(scene, o.id).primitives;
        sameNums(prims[0].d, nums(roundedPath(b.x, b.y, W, b.h, 8)), slug + ' box ' + o.id);
        const words = prims.filter(q => q.kind === 'text').flatMap(q => q.runs), want = [];
        i.titleLines.forEach((l, k) => { if (l) want.push([l, b.x + PAD, b.y + PAD + TITLE + TITLE_LINE * k, TITLE]); });
        const c = b.y + PAD + TITLE_LINE * i.titleLines.length;
        i.details.forEach((l, k) => want.push([l, b.x + PAD, c + 4 + SMALL + SMALL_LINE * k, SMALL]));
        assert.equal(words.length, want.length, slug + ' texts of ' + o.id);
        want.forEach((w, k) => { assert.equal(words[k].text, w[0]); near(words[k].x, w[1], w[0] + ' x'); near(words[k].y, w[2], w[0] + ' y'); assert.equal(words[k].style['font-size'], w[3]); });
    }
    // The arrows and the texts on them. First every arrow (they are all needed to decide where a text may stand), then the texts in the order written.
    const arrows = [];
    for (const [from, to, hyp, strength] of m.kept) {
        const a = m.boxes.get(from), z = m.boxes.get(to), ca = [a.x + W / 2, a.y + a.h / 2], cz = [z.x + W / 2, z.y + z.h / 2], len = Math.hypot(cz[0] - ca[0], cz[1] - ca[1]), ux = (cz[0] - ca[0]) / len, uy = (cz[1] - ca[1]) / len;
        const opposite = m.seen.has(to + '>' + from), sx = opposite ? -SHIFT * uy : 0, sy = opposite ? SHIFT * ux : 0;
        const e0 = edgePoint(a, ...cz), e1 = edgePoint(z, ...ca), p0 = [r2(e0[0] + sx), r2(e0[1] + sy)], p1 = [r2(e1[0] + sx), r2(e1[1] + sy)];
        arrows.push({from, to, hyp, strength, p0, p1, head: {x: p1[0] - HEAD, y: p1[1] - HEAD, w: 2 * HEAD, h: 2 * HEAD}});
    }
    const pills = [];
    for (const k of arrows) {
        const id = 'l' + (links.findIndex(l => l[0] === k.from && l[1] === k.to) + 1), prims = item(scene, id).primitives, {p0, p1} = k;
        const l = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]), d = [(p1[0] - p0[0]) / l, (p1[1] - p0[1]) / l], base = [p1[0] - HEAD * d[0], p1[1] - HEAD * d[1]];
        sameNums(prims[0].d, [...p0, ...p1], slug + ' line ' + id);
        sameNums(prims[1].d, [...p1, r2(base[0] - HEAD_HALF * d[1]), r2(base[1] + HEAD_HALF * d[0]), r2(base[0] + HEAD_HALF * d[1]), r2(base[1] - HEAD_HALF * d[0])], slug + ' head ' + id);
        assert.equal(prims[1].paint.fill, '#64748b');
        const text = [k.hyp ?? '', k.strength ? `(${k.strength})` : ''].filter(Boolean).join(' ');
        let drawn = false;
        if (text) {
            const tw = estimate(text, SMALL), mid = [r2((p0[0] + p1[0]) / 2), r2((p0[1] + p1[1]) / 2)], pill = {x: r2(mid[0] - (tw + 10) / 2), y: r2(mid[1] - PILL_H / 2), w: r2(tw + 10), h: PILL_H};
            const blocked = [...m.boxes.values(), ...m.labels, ...pills, ...arrows.map(o => o.head)].some(o => hit(pill, o, 4)) || arrows.some(o => o !== k && meets(o.p0, o.p1, pill, 4));
            if (tw <= PILL_MAX && !blocked) {
                drawn = true; pills.push(pill);
                sameNums(prims[2].d, nums(roundedPath(pill.x, pill.y, pill.w, PILL_H, 4)), slug + ' pill ' + id);
                const t = prims[3].runs[0]; assert.equal(t.text, text); near(t.x, mid[0], 'text x'); near(t.y, mid[1] + 4, 'text y'); assert.equal(t.style['text-anchor'], 'middle');
            }
        }
        assert.equal(prims.length, drawn ? 4 : 2, slug + ' primitives of ' + id);
    }
    const cap = scene.items.at(-1).primitives, note = scene.items.at(-2).primitives;
    assert.equal(note[0].runs[0].text, NOTE_TEXT); near(note[0].runs[0].x, LEFT, 'note x'); near(note[0].runs[0].y, NOTE_TOP + 15, 'note y'); assert.equal(note[0].runs[0].style['font-size'], 13);
    sameNums(cap[0].d, nums(roundedPath(LEFT, m.bottom + 24, r2(estimate(caption, 13) + 16), 28, 6)), 'caption box');
    assert.equal(cap[1].runs[0].text, caption); near(cap[1].runs[0].x, LEFT + 8, 'caption x'); near(cap[1].runs[0].y, m.bottom + 24 + 19, 'caption y');
    return m;
}
const band = (id, title, members) => ({id, title, members});
const FULL_BANDS = [band('p1', 'Money', ['o1', 'o2']), band('p2', 'Customers', ['o3', 'o4']), band('p3', 'Daily work', ['o5', 'o6']), band('p4', 'Team', ['o7'])];
const FULL_OBJECTS = [{id: 'o1', title: 'Grow shop revenue', owner: 'Maria'}, {id: 'o2', title: 'Keep waste low', owner: 'Tom'}, {id: 'o3', title: 'More repeat customers', note: 'Measured by the loyalty card'}, {id: 'o4', title: 'Be known in the street'},
    {id: 'o5', title: 'Bake to order', owner: 'Sam'}, {id: 'o6', title: 'Serve in under two minutes'}, {id: 'o7', title: 'Train every baker on the new oven', owner: 'Priya'}];
const FULL_LINKS = [['o3', 'o1', 'Regulars spend more', 'strong'], ['o4', 'o3', 'People who know us come back'], ['o5', 'o3', 'Fresh bread draws regulars', 'medium'], ['o5', 'o2', 'Less is left over'], ['o6', 'o4', 'Queues put people off'], ['o7', 'o5', 'The new oven needs skill'], ['o7', 'o6', 'Trained bakers work faster']];

test('worked example 1: four perspectives: box heights, band heights, columns, arrows, the texts that fit, the note and the caption', () => {
    const m = check('smap-full', FULL_BANDS, FULL_OBJECTS, FULL_LINKS, '4 perspectives, 7 objectives, 7 hypotheses');
    assert.deepEqual(m.groups.map(g => [g.top, g.height]), [[100, 88], [228, 118], [386, 88], [514, 104]]);
    assert.equal(m.bandW, 148 + 16 + 2 * 184 + 48 + 16);
    assert.deepEqual([m.boxes.get('o1').x, m.boxes.get('o1').y, m.boxes.get('o2').x], [196, 116, 428]);
});
test('worked example 2: one perspective, one objective, no hypothesis', () => {
    const m = check('smap-small', [band('p1', 'Money', ['o1'])], [{id: 'o1', title: 'Grow shop revenue'}], [], '1 perspective, 1 objective, 0 hypotheses');
    assert.equal(m.groups[0].height, 88);
});
test('worked example 3: six objectives wrap to a second row after four; every band is as wide as the widest', () => {
    const titles = ['More repeat customers', 'Be known in the street', 'Happy regulars', 'Fewer complaints', 'A loyalty card', 'A friendly welcome'];
    const m = check('smap-wrap', [band('p1', 'Customers', ['a', 'b', 'c', 'd', 'e', 'f']), band('p2', 'Team', ['g'])], [...'abcdef'.split('').map((k, i) => ({id: k, title: titles[i]})), {id: 'g', title: 'Train every baker'}],
        [['g', 'e', 'Training helps'], ['e', 'a', 'Cards bring people back'], ['f', 'c', 'Kind words']], '2 perspectives, 7 objectives, 3 hypotheses');
    assert.equal(m.bandW, 148 + 16 + 4 * 184 + 3 * 48 + 16);
    assert.equal(m.boxes.get('e').x, m.boxes.get('a').x); assert.ok(m.boxes.get('e').y > m.boxes.get('a').y + 56);
});
test('worked example 4: arrows up, down and sideways', () => {
    check('smap-directions', [band('p1', 'Money', ['a']), band('p2', 'Daily work', ['b', 'c'])], [{id: 'a', title: 'Grow shop revenue'}, {id: 'b', title: 'Bake to order'}, {id: 'c', title: 'Serve in two minutes'}],
        [['b', 'a', 'Fresh bread sells'], ['a', 'c', 'More money pays for a second till'], ['b', 'c', 'A calm kitchen is quicker']], '2 perspectives, 3 objectives, 3 hypotheses');
});
test('worked example 5: hypothesis texts: belief and strength, strength alone, too long, no room', () => {
    check('smap-text', [band('p1', 'Money', ['a', 'b']), band('p2', 'Daily work', ['c', 'd'])], [{id: 'a', title: 'Grow shop revenue'}, {id: 'b', title: 'Keep waste low'}, {id: 'c', title: 'Bake to order'}, {id: 'd', title: 'Serve in two minutes'}],
        [['c', 'a', 'Fresh bread sells', 'strong'], ['d', 'b', '', 'weak'], ['c', 'b', 'Baking only what has been ordered means that very little is left over at the end of the day'], ['c', 'd', 'Calm kitchen']], '2 perspectives, 4 objectives, 4 hypotheses');
});
test('worked example 6: two hypotheses between the same two objectives run side by side, 6 apart', () => {
    const m = check('smap-opposite', [band('p1', 'Money', ['a']), band('p2', 'Customers', ['b'])], [{id: 'a', title: 'Grow shop revenue'}, {id: 'b', title: 'More repeat customers'}], [['b', 'a', 'Regulars spend more'], ['a', 'b', 'A bigger shop draws people']], '2 perspectives, 2 objectives, 2 hypotheses');
    const one = item(load('smap-opposite'), 'l1').primitives[0].d, two = item(load('smap-opposite'), 'l2').primitives[0].d;
    near(Math.abs(nums(one)[0] - nums(two)[0]), 12, 'two arrows 12 apart');
    assert.equal(m.seen.size, 2);
});
test('worked example 7: an objective in no perspective stands in a dashed band marked No perspective', () => {
    const scene = load('smap-outside'), m = check('smap-outside', [band('p1', 'Money', ['a'])], [{id: 'a', title: 'Grow shop revenue'}, {id: 'b', title: 'Open a second shop'}], [['b', 'a', 'More shops, more sales']], '1 perspective, 2 objectives, 1 hypothesis');
    const loose = m.groups.at(-1); assert.ok(loose.loose); assert.equal(loose.labelLines.join(' '), 'No perspective');
    assert.ok(scene.items.some(i => i.primitives.some(p => p.paint && p.paint['stroke-dasharray'] === '6 4')), 'the loose band is dashed');
});
test('the warnings and errors draw the picture as written: self, duplicate, empty, orphan, unknown and wrong kinds, no kind, no hypothesis', () => {
    const two = [{id: 'a', title: 'Grow shop revenue'}, {id: 'b', title: 'Keep waste low'}];
    check('smap-self', [band('p1', 'Money', ['a', 'b'])], two, [['b', 'a', 'Savings pay for growth'], ['a', 'a', 'Growth causes growth']], '1 perspective, 2 objectives, 1 hypothesis');
    check('smap-duplicate', [band('p1', 'Money', ['a', 'b'])], two, [['b', 'a', 'Savings pay for growth'], ['b', 'a', 'Saving money helps us grow']], '1 perspective, 2 objectives, 1 hypothesis');
    const empty = check('smap-empty', [band('p1', 'Money', ['a', 'b']), band('p2', 'Customers', [])], two, [['b', 'a', 'Savings pay for growth']], '2 perspectives, 2 objectives, 1 hypothesis');
    assert.equal(empty.groups[1].height, 72);
    check('smap-orphan', [band('p1', 'Money', ['a', 'b', 'c'])], [...two, {id: 'c', title: 'Win a local award'}], [['b', 'a', 'Savings pay for growth']], '1 perspective, 3 objectives, 1 hypothesis');
    check('smap-unknown-kind', [band('p1', 'Money', ['a', 'b'])], two, [['b', 'a', 'Savings pay for growth']], '1 perspective, 2 objectives, 1 hypothesis');
    check('smap-wrong-kind', [band('p1', 'Money', ['a', 'b'])], two, [['b', 'a', 'Savings pay for growth']], '1 perspective, 2 objectives, 1 hypothesis');
    check('smap-no-kind', [band('p1', 'Money', ['a', 'b'])], two, [['b', 'a', 'Savings pay for growth']], '1 perspective, 2 objectives, 1 hypothesis');
    check('smap-no-hypothesis', [band('p1', 'Money', ['a']), band('p2', 'Daily work', ['b'])], [{id: 'a', title: 'Grow shop revenue'}, {id: 'b', title: 'Bake to order'}], [['b', 'a']], '2 perspectives, 2 objectives, 1 hypothesis');
});
test('long titles, owners and notes wrap; the night theme and a note beside the map draw the same places', () => {
    const m = check('smap-long-titles', [band('p1', 'Money and the long-term health of the whole business', ['a', 'b']), band('p2', 'Customers', ['c'])],
        [{id: 'a', title: 'Become the first choice for small shops in the whole of the northern region by the end of the year', owner: 'Maria and the whole regional sales team', note: 'Agreed with the board in November'}, {id: 'b', title: 'Short'}, {id: 'c', title: 'A very long word: internationalisation of the invoicing system'}],
        [['c', 'a', 'More orders'], ['c', 'b', 'Fewer returns']], '2 perspectives, 3 objectives, 2 hypotheses');
    assert.ok(m.groups[0].labelLines.length > 2); assert.ok(m.info.get('a').h > 100);
    check('smap-dark', FULL_BANDS, FULL_OBJECTS, FULL_LINKS, '4 perspectives, 7 objectives, 7 hypotheses');
    assert.ok(item(load('smap-note'), 'n1'), 'the note is drawn');
});
