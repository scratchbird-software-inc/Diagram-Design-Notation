import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

// Recomputes the worked examples of standard/presentation/rendering-one-two-four-all.md. The model is written from the chapter, not from the code: it places the header band, the four
// stage columns (and the extra columns), sizes the cards, and lays out the links, the badges, the caption and the numbered list by the chapter's numbers, then compares them with the
// committed scenes. The scene lists, in this order: the columns, the links, the cards, the badges, the band (when there is a prompt or minutes), the caption, one line of the list for each
// link, and the notes.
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
const widest = (text, size) => Math.max(0, ...text.split(/\s+/).filter(Boolean).map(w => Math.ceil(estimate(w, size))));
// Section 3: the constants.
const COL_GAP = 16, COL_PAD = 12, CARD_MIN = 184, PAD = 10, STRIPE = 5, GAP_Y = 40, MIN_H = 56, MIN_COL = 120, TITLE = 13, TITLE_LINE = 17, SMALL = 11, SMALL_LINE = 14, NAME = 14, NAME_LINE = 17;
const BADGE_R = 9, BADGE_AT = 24, BADGE_STEP = 20, HEAD = 10, HEAD_HALF = 4, SHIFT = 6, LIST_LINE = 17, LIST_GAP = 6, LIST_INDENT = 28, LIST_SIZE = 13, LEFT = 32, TOP = 64, PROMPT = 16, PROMPT_LINE = 20, BAND_PAD = 8, BAND_GAP = 16;
const STRIPES = ['#3b82f6', '#f59e0b', '#8b5cf6', '#10b981'];
const WORDS = ['solo', 'pairs', 'fours', 'all'];
const roundedPath = (x, y, w, h, r) => `M${x + r},${y}H${x + w - r}Q${x + w},${y} ${x + w},${y + r}V${y + h - r}Q${x + w},${y + h} ${x + w - r},${y + h}H${x + r}Q${x},${y + h} ${x},${y + h - r}V${y + r}Q${x},${y} ${x + r},${y}Z`;
const cap = w => w.charAt(0).toUpperCase() + w.slice(1);
// `stages`: [{id, title, stage, note, members}] and `entries`: [{id, title, who, note}] in the order written; `links`: [from, to] in the order written; `opts`: {prompt, minutes}.
function model(stages, entries, links, opts) {
    const byId = new Map(entries.map(r => [r.id, r]));
    const taken = new Set(), fixed = new Map(), extras = [];
    for (const p of stages) {
        const mine = p.members.filter(k => byId.has(k) && !taken.has(k)); mine.forEach(k => taken.add(k));
        if (!WORDS.includes(p.stage)) extras.push({...p, role: 'unknown', members: mine}); else if (fixed.has(p.stage)) extras.push({...p, role: 'repeat', members: mine}); else fixed.set(p.stage, {...p, role: 'fixed', members: mine});
    }
    const columns = WORDS.map(w => fixed.get(w) ? {...fixed.get(w), word: w, written: true} : {id: null, title: '', note: '', word: w, stage: w, role: 'fixed', written: false, members: []});
    columns.push(...extras.map(e => ({...e, word: WORDS.includes(e.stage) ? e.stage : undefined, written: true})));
    const loose = entries.map(r => r.id).filter(k => !taken.has(k));
    if (loose.length) columns.push({id: null, title: '', note: '', role: 'loose', written: true, members: loose});
    const rank = new Map(); columns.forEach(c => c.members.forEach(k => rank.set(k, c.word ? WORDS.indexOf(c.word) : undefined)));
    // The width of a card (section 3): 184, or more for the widest word.
    const need = Math.max(...entries.flatMap(r => [widest(r.title, TITLE) + 2 * PAD + STRIPE, widest(r.who ?? '', SMALL) + 2 * PAD + STRIPE, widest(r.note ?? '', SMALL) + 2 * PAD + STRIPE]),
        ...columns.flatMap(c => [widest(c.title || (c.word ? cap(c.word) : ''), NAME), widest(c.note ?? '', SMALL)]));
    const CARD_W = Math.max(CARD_MIN, need), COL_W = CARD_W + 2 * COL_PAD, textW = CARD_W - 2 * PAD - STRIPE, n = columns.length, totalW = n * COL_W + (n - 1) * COL_GAP;
    // The band.
    const prompt = opts.prompt ?? '', minutes = opts.minutes ?? '';
    const bandW = Math.max(totalW, widest(prompt, PROMPT) + 2 * PAD, widest(minutes ? 'Minutes: ' + minutes : '', TITLE) + 2 * PAD), bandText = bandW - 2 * PAD;
    const promptLines = prompt ? wrap(prompt, bandText, PROMPT) : [], minutesLines = minutes ? wrap('Minutes: ' + minutes, bandText, TITLE) : [];
    const band = promptLines.length || minutesLines.length ? {w: bandW, h: BAND_PAD + (promptLines.length ? 16 + PROMPT_LINE * promptLines.length : 0) + (minutesLines.length ? 4 + TITLE_LINE * minutesLines.length : 0) + BAND_PAD, promptLines, minutesLines} : null;
    const colsTop = band ? TOP + band.h + BAND_GAP : TOP;
    const info = new Map(entries.map(r => {
        const whoLines = r.who ? wrap(r.who, textW, SMALL) : [], titleLines = wrap(r.title, textW, TITLE), noteLines = r.note ? wrap(r.note, textW, SMALL) : [];
        return [r.id, {...r, whoLines, titleLines, noteLines, h: Math.max(MIN_H, PAD + SMALL_LINE * whoLines.length + (whoLines.length ? 2 : 0) + TITLE_LINE * titleLines.length + (noteLines.length ? 4 + SMALL_LINE * noteLines.length : 0) + PAD)}];
    }));
    for (const c of columns) {
        c.heads = [];
        const add = (text, size, italic) => wrap(text, CARD_W, size).forEach(l => c.heads.push({text: l, size, italic}));
        add(c.role === 'loose' ? 'No stage' : c.title || (c.word ? cap(c.word) : '-'), NAME, false);
        if (c.note) add(c.note, SMALL, true);
        c.headH = c.heads.reduce((s, l) => s + (l.size === NAME ? NAME_LINE : SMALL_LINE), 0);
        c.inner = 12 + c.headH + 8 + c.members.reduce((s, k, j) => s + (j ? GAP_Y : 0) + info.get(k).h, 0) + 12;
    }
    const colH = Math.max(MIN_COL, ...columns.map(c => c.inner));
    const boxes = new Map();
    columns.forEach((c, i) => { c.x = LEFT + i * (COL_W + COL_GAP); let y = colsTop + 12 + c.headH + 8; for (const k of c.members) { boxes.set(k, {x: c.x + COL_PAD, y, w: CARD_W, h: info.get(k).h}); y += info.get(k).h + GAP_Y; } });
    const seen = new Set(), kept = [];
    for (const l of links) { if (!byId.has(l[0]) || !byId.has(l[1]) || l[0] === l[1] || seen.has(l[0] + '>' + l[1])) continue; seen.add(l[0] + '>' + l[1]); kept.push({from: l[0], to: l[1], number: kept.length + 1}); }
    const count = w => entries.filter(e => rank.get(e.id) === WORDS.indexOf(w)).length;
    const caption = `${count('solo')} solo notes, ${count('pairs')} pairs, ${count('fours')} fours, ${count('all')} shared (${kept.length} ${kept.length === 1 ? 'link' : 'links'})`;
    const listW = Math.max(totalW, ...kept.flatMap(k => [LIST_INDENT + widest(byId.get(k.from).title, LIST_SIZE), LIST_INDENT + widest(byId.get(k.to).title, LIST_SIZE)]));
    return {columns, info, boxes, band, colsTop, colH, totalW, CARD_W, COL_W, colsBottom: colsTop + colH, kept, seen, caption, listW, byId, rank};
}
const edgePoint = (b, tx, ty) => { const mx = b.x + b.w / 2, my = b.y + b.h / 2, dx = tx - mx, dy = ty - my, t = Math.min(dx ? b.w / 2 / Math.abs(dx) : Infinity, dy ? b.h / 2 / Math.abs(dy) : Infinity); return [r2(mx + dx * t), r2(my + dy * t)]; };
const textsOf = prims => prims.filter(q => q.kind === 'text').flatMap(q => q.runs);
function check(slug, stages, entries, links, opts, notes = 0) {
    const scene = load(slug), m = model(stages, entries, links, opts), items = scene.items.slice(1), {CARD_W, COL_W} = m;
    const n = m.columns.length, L = m.kept.length, R = entries.length, B = m.band ? 1 : 0;
    assert.equal(items.length, n + L + R + L + B + 1 + L + notes, slug + ' item count');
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
    entries.forEach((r, i) => {
        const b = m.boxes.get(r.id), c = m.info.get(r.id), prims = cardItems[i].primitives, tx = b.x + PAD + STRIPE, rk = m.rank.get(r.id);
        sameNums(prims[0].d, nums(roundedPath(b.x, b.y, CARD_W, b.h, 8)), slug + ' card ' + r.id);
        near(prims[1].bounds.x, b.x + 1, 'stripe x'); near(prims[1].bounds.y, b.y + 8, 'stripe y'); near(prims[1].bounds.width, STRIPE, 'stripe width'); near(prims[1].bounds.height, b.h - 16, 'stripe height');
        assert.equal(prims[1].paint.fill, rk === undefined ? '#94a3b8' : STRIPES[rk]);
        const words = textsOf(prims), want = []; let y = b.y + PAD;
        c.whoLines.forEach((l, k) => { if (l) want.push([l, tx, y + SMALL + SMALL_LINE * k, SMALL]); });
        y += SMALL_LINE * c.whoLines.length + (c.whoLines.length ? 2 : 0);
        c.titleLines.forEach((l, k) => { if (l) want.push([l, tx, y + TITLE + TITLE_LINE * k, TITLE]); });
        y += TITLE_LINE * c.titleLines.length;
        c.noteLines.forEach((l, k) => want.push([l, tx, y + 4 + SMALL + SMALL_LINE * k, SMALL]));
        assert.equal(words.length, want.length, slug + ' texts of ' + r.id);
        want.forEach((w, k) => { assert.equal(words[k].text, w[0]); near(words[k].x, w[1], w[0] + ' x'); near(words[k].y, w[2], w[0] + ' y'); assert.equal(words[k].style['font-size'], w[3]); });
    });
    // The links and the badges.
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
        for (let q = 0; q < 4; q++) dists.push(d0 + BADGE_STEP * q, l2 - d0 - BADGE_STEP * q);
        const clear = c => !badges.some(o => Math.hypot(o[0] - c[0], o[1] - c[1]) < 2 * BADGE_R + 2) && ![...m.boxes.values()].some(r => Math.hypot(c[0] - Math.min(Math.max(c[0], r.x), r.x + r.w), c[1] - Math.min(Math.max(c[1], r.y), r.y + r.h)) < BADGE_R + 2);
        const at = dists.filter(dist => dist > 0 && dist < l2).map(dist => [r2(p0[0] + d[0] * dist + sx), r2(p0[1] + d[1] * dist + sy)]).find(clear) ?? at0;
        badges.push(at);
        const bp = items[n + L + R + i].primitives;
        near(bp[0].bounds.x, r2(at[0] - BADGE_R), 'badge x'); near(bp[0].bounds.y, r2(at[1] - BADGE_R), 'badge y'); near(bp[0].bounds.width, 2 * BADGE_R, 'badge w');
        const t = bp[1].runs[0]; assert.equal(t.text, String(k.number)); near(t.x, at[0], 'badge text x'); near(t.y, at[1] + 4, 'badge text y'); assert.equal(t.style['text-anchor'], 'middle');
    });
    // Two badges never touch.
    for (let i = 0; i < badges.length; i++) for (let j = i + 1; j < badges.length; j++) assert.ok(Math.hypot(badges[i][0] - badges[j][0], badges[i][1] - badges[j][1]) >= 2 * BADGE_R, slug + ` badges ${i + 1} and ${j + 1} touch`);
    // The band.
    let at = n + L + R + L;
    if (m.band) {
        const prims = items[at++].primitives, band = m.band;
        sameNums(prims[0].d, nums(roundedPath(LEFT, TOP, band.w, band.h, 8)), slug + ' band'); if (!slug.endsWith('dark')) assert.equal(prims[0].paint.fill, '#eff6ff');
        const words = textsOf(prims), want = []; let y = TOP + BAND_PAD;
        if (band.promptLines.length) { want.push(['Prompt', y + SMALL, SMALL]); y += 16; band.promptLines.forEach((l, k) => { if (l) want.push([l, y + PROMPT + PROMPT_LINE * k, PROMPT]); }); y += PROMPT_LINE * band.promptLines.length; }
        band.minutesLines.forEach((l, k) => want.push([l, y + 4 + TITLE + TITLE_LINE * k, TITLE]));
        assert.equal(words.length, want.length, slug + ' band texts');
        want.forEach((w, k) => { assert.equal(words[k].text, w[0]); near(words[k].x, LEFT + PAD, w[0] + ' x'); near(words[k].y, w[1], w[0] + ' y'); assert.equal(words[k].style['font-size'], w[2]); });
    }
    // The caption and the list.
    const c = items[at++].primitives, top = m.colsBottom + 24;
    sameNums(c[0].d, nums(roundedPath(LEFT, top, r2(estimate(m.caption, 13) + 16), 28, 6)), 'caption box');
    assert.equal(c[1].runs[0].text, m.caption); near(c[1].runs[0].x, LEFT + 8, 'caption x'); near(c[1].runs[0].y, top + 19, 'caption y');
    let y = top + 28 + 20;
    for (const kk of m.kept) {
        const prims = items[at++].primitives, lines = wrap(`${m.byId.get(kk.from).title} to ${m.byId.get(kk.to).title}`, m.listW - LIST_INDENT, LIST_SIZE), words = textsOf(prims);
        assert.equal(words[0].text, kk.number + '.'); near(words[0].x, LEFT, 'number x'); near(words[0].y, y + 13, 'number y');
        assert.equal(words.length, 1 + lines.length, slug + ' list lines of ' + kk.number);
        lines.forEach((l, i) => { assert.equal(words[1 + i].text, l); near(words[1 + i].x, LEFT + LIST_INDENT, 'list x'); near(words[1 + i].y, y + 13 + LIST_LINE * i, 'list y'); assert.equal(words[1 + i].style['font-size'], LIST_SIZE); });
        y += LIST_LINE * lines.length + LIST_GAP;
    }
    return m;
}
const st = (id, title, stage, members, note) => ({id, title, stage, members, note});
const OPT = {prompt: 'What would make our waiting room less stressful for patients?', minutes: '1, 2, 4, 5'};
const FULL_STAGES = [st('st1', 'Solo', 'solo', ['s1', 's2', 's3', 's4'], 'Each person alone'), st('st2', 'Pairs', 'pairs', ['p1', 'p2'], 'Two people compare'), st('st3', 'Fours', 'fours', ['f1'], 'Two pairs join'), st('st4', 'All', 'all', ['a1', 'a2'], 'The whole group')];
const FULL_ENTRIES = [{id: 's1', title: 'Calmer music and softer light', who: 'Ana'}, {id: 's2', title: 'A clear sign that shows how long the wait is', who: 'Ben'}, {id: 's3', title: 'Water and magazines near the chairs', who: 'Cho'},
    {id: 's4', title: 'Tell people their place in the queue by text', who: 'Dee', note: 'Said it would also free the desk'}, {id: 'p1', title: 'Show the wait on a sign and text the queue place', who: 'Ana and Ben'}, {id: 'p2', title: 'Make the chairs and the corner more comfortable', who: 'Cho and Dee'},
    {id: 'f1', title: 'Tell people how long they will wait, and make the room more pleasant while they do', who: 'Ana, Ben, Cho and Dee', note: 'Both pairs agree on this'}, {id: 'a1', title: 'Try a wait sign and text messages first', who: 'Whole group', note: 'Start next month'}, {id: 'a2', title: 'Ask patients about the chairs before buying any', who: 'Whole group'}];
const FULL_LINKS = [['s1', 'p2'], ['s2', 'p1'], ['s3', 'p2'], ['s4', 'p1'], ['p1', 'f1'], ['p2', 'f1'], ['f1', 'a1'], ['f1', 'a2'], ['s3', 'a2']];
const FULL_CAPTION = '4 solo notes, 2 pairs, 1 fours, 2 shared (9 links)';
const TWO = [{id: 'a', title: 'Text them'}, {id: 'b', title: 'Card on the desk', who: 'Ana and Ben'}];

test('worked example 1: the full record: band, column heights, cards, links, badges, caption and the numbered list', () => {
    const m = check('ooo-full', FULL_STAGES, FULL_ENTRIES, FULL_LINKS, OPT);
    assert.equal(m.caption, FULL_CAPTION); assert.equal(m.CARD_W, 184); assert.equal(m.totalW, 4 * 208 + 3 * 16);
    assert.equal(m.band.h, 8 + 16 + 20 + 4 + 17 + 8); assert.equal(m.colsTop, 64 + m.band.h + 16);
    assert.equal(m.colH, Math.max(...m.columns.map(c => c.inner)));
});
test('worked example 2: a link may skip stages; stages not written are empty dashed columns labelled with their word', () => {
    const m = check('ooo-skip', [st('st1', 'Solo', 'solo', ['a']), st('st4', 'All', 'all', ['z'])], [{id: 'a', title: 'Text them', who: 'Ana'}, {id: 'z', title: 'Text them first', who: 'Whole group'}], [['a', 'z']], OPT);
    assert.deepEqual(m.columns.map(c => c.written), [true, false, false, true]); assert.equal(m.columns[1].heads[0].text, 'Pairs');
});
test('worked example 3: a stage not written, and stages written out of order, stand in the fixed order', () => {
    const m = check('ooo-missing-stage', [st('st1', 'Solo', 'solo', ['a']), st('st2', 'Pairs', 'pairs', ['b']), st('st4', 'All', 'all', ['z'])], [{id: 'a', title: 'Text them'}, {id: 'b', title: 'Card on the desk', who: 'Ana and Ben'}, {id: 'z', title: 'Both, text first', who: 'Whole group'}], [['a', 'b'], ['b', 'z']], OPT);
    assert.deepEqual(m.columns.map(c => c.written), [true, true, false, true]);
    const o = check('ooo-out-of-order', [st('st4', 'All', 'all', ['z']), st('st3', 'Fours', 'fours', ['f']), st('st2', 'Pairs', 'pairs', ['b']), st('st1', 'Solo', 'solo', ['a'])],
        [{id: 'z', title: 'Text them first', who: 'Whole group'}, {id: 'f', title: 'Text and card together', who: 'Ana, Ben, Cho and Dee'}, {id: 'b', title: 'Card on the desk', who: 'Ana and Ben'}, {id: 'a', title: 'Text them', who: 'Ana'}], [['f', 'z'], ['b', 'f'], ['a', 'b']], OPT);
    assert.deepEqual(o.columns.map(c => c.word), WORDS); assert.deepEqual(o.kept.map(k => k.number), [1, 2, 3]);
});
test('worked example 4: a stage written twice, an unknown stage word and an entry in no stage stand in dashed extra columns after the four', () => {
    const twice = check('ooo-stage-twice', [st('st1', 'Solo', 'solo', ['a']), st('st1b', 'More solo notes', 'solo', ['c']), st('st2', 'Pairs', 'pairs', ['b'])], [{id: 'a', title: 'Text them', who: 'Ana'}, {id: 'c', title: 'Phone call', who: 'Raj'}, {id: 'b', title: 'Card on the desk', who: 'Ana and Ben'}], [['a', 'b'], ['c', 'b']], OPT);
    assert.equal(twice.columns.length, 5); assert.equal(twice.columns[4].role, 'repeat'); assert.equal(twice.columns[4].heads[0].text, 'More solo notes');
    const unknown = check('ooo-unknown-stage', [st('st1', 'Solo', 'solo', ['a']), st('st5', 'Quartets', 'quartets', ['q'])], [{id: 'a', title: 'Text them', who: 'Ana'}, {id: 'q', title: 'Card on the desk', who: 'Ben and Cho'}], [], OPT);
    assert.equal(unknown.columns[4].role, 'unknown'); assert.ok(unknown.caption.startsWith('1 solo notes, 0 pairs'));
    const outside = check('ooo-outside', [st('st1', 'Solo', 'solo', ['a'])], [{id: 'a', title: 'Text them', who: 'Ana'}, {id: 'l', title: 'A thought nobody placed', who: 'Dee'}], [], OPT);
    assert.equal(outside.columns[4].role, 'loose'); assert.equal(outside.columns[4].heads[0].text, 'No stage');
    const noWord = check('ooo-no-stage-word', [st('st1', 'Solo', 'solo', ['a']), st('st9', 'Warm-up', undefined, ['w'])], [{id: 'a', title: 'Text them', who: 'Ana'}, {id: 'w', title: 'Introductions', who: 'Everyone'}], [], OPT);
    assert.equal(noWord.columns[4].heads[0].text, 'Warm-up');
});
test('worked example 5: links in a column, backward, repeated and to itself are drawn or left out as the chapter says', () => {
    const solo2 = [{id: 'a', title: 'Text them', who: 'Ana'}, {id: 'c', title: 'Phone call', who: 'Raj'}, {id: 'b', title: 'Card on the desk', who: 'Ana and Ben'}];
    const stages = [st('st1', 'Solo', 'solo', ['a', 'c']), st('st2', 'Pairs', 'pairs', ['b'])];
    const back = check('ooo-backward-link', stages, solo2, [['a', 'b'], ['b', 'c']], OPT); assert.equal(back.kept.length, 2);
    const same = check('ooo-same-stage-link', stages, solo2, [['a', 'b'], ['a', 'c']], OPT); assert.equal(same.kept.length, 2);
    const two = [st('st1', 'Solo', 'solo', ['a']), st('st2', 'Pairs', 'pairs', ['b'])];
    assert.equal(check('ooo-self-link', two, TWO, [['a', 'b'], ['a', 'a']], OPT).kept.length, 1);
    assert.equal(check('ooo-duplicate-link', two, TWO, [['a', 'b'], ['a', 'b']], OPT).kept.length, 1);
});
test('worked example 6: no prompt, a prompt with no minutes, no entry at all and an entry with no input are drawn as written', () => {
    const two = [st('st1', 'Solo', 'solo', ['a']), st('st2', 'Pairs', 'pairs', ['b'])];
    const noPrompt = check('ooo-no-prompt', two, TWO, [['a', 'b']], {minutes: OPT.minutes}); assert.deepEqual(noPrompt.band.promptLines, []);
    const only = check('ooo-prompt-only', two, TWO, [['a', 'b']], {prompt: OPT.prompt}); assert.deepEqual(only.band.minutesLines, []);
    const empty = check('ooo-empty', [st('st1', 'Solo', 'solo', []), st('st2', 'Pairs', 'pairs', [])], [], [], OPT); assert.equal(empty.caption, '0 solo notes, 0 pairs, 0 fours, 0 shared (0 links)'); assert.equal(empty.colH, 120);
    check('ooo-orphan', [st('st1', 'Solo', 'solo', ['a', 'c']), st('st2', 'Pairs', 'pairs', ['b', 'd'])], [{id: 'a', title: 'Text them', who: 'Ana'}, {id: 'c', title: 'Phone call', who: 'Raj'}, {id: 'b', title: 'Card on the desk', who: 'Ana and Ben'}, {id: 'd', title: 'Fridge magnet', who: 'Cho and Raj'}], [['a', 'b']], OPT);
});
test('worked example 7: a long word widens every card and column; long text wraps in the band, the cards and the list', () => {
    const w = check('ooo-long-word', [st('st1', 'Solo', 'solo', ['a']), st('st2', 'Pairs', 'pairs', ['b'])], [{id: 'a', title: 'Anticonstitutionnellement-comprehensive-registration', who: 'Ana'}, {id: 'b', title: 'Card', who: 'Supercalifragilisticexpialidocious'}], [['a', 'b']], OPT);
    assert.ok(w.CARD_W > 184);
    const long = check('ooo-long-text', [st('st1', 'Solo', 'solo', ['a']), st('st2', 'Pairs', 'pairs', ['b']), st('st4', 'All', 'all', ['z'])], [
        {id: 'a', title: 'Use the quiet back room for people who feel unwell or anxious, with a bell they can ring when they are ready to be seen by a nurse', who: 'Ana, who works the early shift and sees the room before it fills', note: 'Raised again after the first round of notes, with an example from last winter'},
        {id: 'b', title: 'Print the expected waiting time on the door of the consulting room and update it by hand every half hour during the morning clinic', who: 'Ben and Cho, from reception and the nursing team'},
        {id: 'z', title: 'Trial the quiet back room and the hand-written waiting time for one month, then ask patients at the desk how the wait felt and write down what they say', who: 'Whole group', note: 'Review at the next team meeting, with the notes from the desk'}], [['a', 'b'], ['b', 'z'], ['a', 'z']],
        {prompt: 'What one change would make the waiting room feel calmer and fairer for the patients who come in on a busy morning, and what would we need to try it?', minutes: 'One minute alone, two in pairs, four in fours and five minutes for the whole group, with a short break before the last stage'});
    assert.ok(long.band.promptLines.length > 1 && long.band.minutesLines.length > 1);
});
test('worked example 8: many entries in one stage; the night theme draws the same places', () => {
    const names = ['Text them', 'Card on the desk', 'Fridge magnet', 'Call them', 'Letter', 'Email', 'Home visit', 'Radio', 'Poster', 'Phone app'], who = ['Ana', 'Ben', 'Cho', 'Dee', 'Eli', 'Fay', 'Gus', 'Hal', 'Ivy', 'Jo'];
    const pairs = ['Text and card', 'Call and letter', 'Email and poster', 'Home visit and radio', 'App and magnet', 'Letter and email'], pw = ['Ana and Ben', 'Cho and Dee', 'Eli and Fay', 'Gus and Hal', 'Ivy and Jo', 'Ben and Cho'];
    const entries = [...names.map((t, k) => ({id: 'a' + (k + 1), title: t, who: who[k]})), ...pairs.map((t, k) => ({id: 'b' + (k + 1), title: t, who: pw[k]}))];
    const m = check('ooo-many', [st('st1', 'Solo', 'solo', names.map((_, k) => 'a' + (k + 1))), st('st2', 'Pairs', 'pairs', pairs.map((_, k) => 'b' + (k + 1)))], entries, names.map((_, k) => ['a' + (k + 1), 'b' + ((k * 2) % 6 + 1)]), OPT);
    assert.equal(m.caption, '10 solo notes, 6 pairs, 0 fours, 0 shared (10 links)');
    check('ooo-dark', FULL_STAGES, FULL_ENTRIES, FULL_LINKS, OPT);
});
