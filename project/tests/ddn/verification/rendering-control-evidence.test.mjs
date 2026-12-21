import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

// Recomputes the worked examples of standard/presentation/rendering-control-evidence.md. The model is written from the chapter, not from the code: it sizes the cards, places the header band, the two
// columns, the lines, the badges, the caption and the numbered list by the chapter's numbers, then compares them with the committed scenes. The scene lists, in this order: the control cards, the
// evidence cards, the lines (one for each mapping drawn), the badges, the band (when something is written), the two column headings, the caption, one line of the list for each mapping, and the notes.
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
    return lines;
}
const widest = (text, size) => Math.max(0, ...text.split(/\s+/).filter(Boolean).map(w => Math.ceil(estimate(w, size))));
const whole = (text, size) => Math.ceil(estimate(text, size));
// Section 3: the constants.
const PAD = 10, STRIPE = 5, CARD_MIN = 260, GAP_X = 150, GAP_Y = 16, MIN_H = 48, TITLE = 13, TITLE_LINE = 17, TEXT = 12, LINE = 15, SMALL = 11, SMALL_LINE = 14, HEAD = 24, CHIP_H = 20, CHIP_GAP = 6;
const BADGE_R = 9, BADGE_AT = 24, BADGE_STEP = 20, HEAD_LEN = 10, HEAD_HALF = 4, LINK_STEP = 8, LIST_LINE = 17, LIST_GAP = 6, LIST_INDENT = 28, LIST_SIZE = 13, NAME = 16, NAME_LINE = 20, BAND_PAD = 8, BAND_GAP = 16, LEFT = 32, TOP = 64;
const DOT = {draft: '#64748b', 'in review': '#d97706', reviewed: '#16a34a', rejected: '#dc2626'}, GREY = '#94a3b8', REVIEWS = ['reviewed', 'in review', 'draft', 'rejected'];
const roundedPath = (x, y, w, h, r) => `M${x + r},${y}H${x + w - r}Q${x + w},${y} ${x + w},${y + r}V${y + h - r}Q${x + w},${y + h} ${x + w - r},${y + h}H${x + r}Q${x},${y + h} ${x},${y + h - r}V${y + r}Q${x},${y} ${x + r},${y}Z`;
const chipW = word => whole(word, SMALL) + 26;
const heading = x => [x.id, x.title].filter(Boolean).join(' ') || '-';
const fieldLines = (x, kind) => (kind === 'control' ? [['Version', x.version], ['Scope', x.scope], ['Owner', x.owner], ['Note', x.note]] : [['Version', x.version], ['Date', x.date], ['Source', x.source], ['Owner', x.owner], ['Note', x.note]]).filter(([, v]) => v).map(([l, v]) => `${l}: ${v}`);
// `controls` and `evidence`: [{key, title, id, version, scope, owner, review, date, source, note}] in the order written; `links`: [from, to, coverage] in the order written; `opts`: {cte_map, cte_scope, cte_note}.
function model(controls, evidence, links, opts) {
    const cards = new Map();
    for (const [list, kind] of [[controls, 'control'], [evidence, 'evidence']]) for (const x of list) cards.set(x.key, {...x, kind, head: heading(x), lines: fieldLines(x, kind), chip: kind === 'control' ? x.review ?? '' : ''});
    const need = Math.max(...[...cards.values()].flatMap(c => [widest(c.head, TITLE), ...c.lines.map(l => widest(l, TEXT)), c.chip ? chipW(c.chip) : 0]).map(w => w + 2 * PAD + STRIPE), widest('Controls', TITLE), widest('Evidence', TITLE));
    const CARD_W = Math.max(CARD_MIN, need), textW = CARD_W - 2 * PAD - STRIPE, totalW = 2 * CARD_W + GAP_X, xs = [LEFT, LEFT + CARD_W + GAP_X];
    for (const c of cards.values()) { c.headLines = wrap(c.head, textW, TITLE); c.fieldLines = c.lines.flatMap(l => wrap(l, textW, TEXT)); c.h = Math.max(MIN_H, PAD + TITLE_LINE * c.headLines.length + (c.fieldLines.length ? 4 + LINE * c.fieldLines.length : 0) + (c.chip ? CHIP_GAP + CHIP_H : 0) + PAD); }
    const mapName = (opts.cte_map ?? '').trim(), scope = (opts.cte_scope ?? '').trim(), note = (opts.cte_note ?? '').trim();
    const bandW = Math.max(totalW, widest(mapName, NAME) + 2 * PAD, widest(scope ? 'Scope: ' + scope : '', TITLE) + 2 * PAD, widest(note, SMALL) + 2 * PAD), bandText = bandW - 2 * PAD;
    const nameLines = mapName ? wrap(mapName, bandText, NAME) : [], scopeLines = scope ? wrap('Scope: ' + scope, bandText, TITLE) : [], noteLines = note ? wrap(note, bandText, SMALL) : [];
    const parts = [NAME_LINE * nameLines.length, TITLE_LINE * scopeLines.length, SMALL_LINE * noteLines.length].filter(h => h > 0);
    const band = parts.length ? {w: bandW, h: BAND_PAD + parts.reduce((a, b) => a + b, 0) + 4 * (parts.length - 1) + BAND_PAD, nameLines, scopeLines, noteLines} : null;
    const colsTop = band ? TOP + band.h + BAND_GAP : TOP;
    const boxes = new Map(); let colsBottom = colsTop + HEAD;
    [controls, evidence].forEach((list, c) => { let y = colsTop + HEAD; for (const x of list) { boxes.set(x.key, {x: xs[c], y, w: CARD_W, h: cards.get(x.key).h}); y += cards.get(x.key).h + GAP_Y; } colsBottom = Math.max(colsBottom, list.length ? y - GAP_Y : colsTop + HEAD); });
    // The mappings: from a control to an evidence item; anything else, a mapping to itself and a repeat are left out.
    const isC = new Set(controls.map(x => x.key)), isE = new Set(evidence.map(x => x.key)), seen = new Set(), kept = [];
    for (const [from, to, coverage] of links) { if (!isC.has(from) || !isE.has(to) || seen.has(from + '>' + to)) continue; seen.add(from + '>' + to); kept.push({from, to, coverage: coverage ?? '', number: kept.length + 1}); }
    const total = (k) => kept.filter(l => l.from === k || l.to === k).length, used = new Map();
    const spread = (b, n, i) => r2(b.y + b.h / 2 + (i - (n - 1) / 2) * (n > 1 ? Math.min(LINK_STEP, Math.floor((b.h - 16) / (n - 1))) : 0));
    for (const l of kept) { const a = boxes.get(l.from), z = boxes.get(l.to), ia = used.get(l.from) ?? 0, iz = used.get(l.to) ?? 0; used.set(l.from, ia + 1); used.set(l.to, iz + 1); l.p0 = [a.x + a.w, spread(a, total(l.from), ia)]; l.p1 = [z.x, spread(z, total(l.to), iz)]; }
    const counts = Object.fromEntries(REVIEWS.map(w => [w, controls.filter(x => x.review === w).length])), partsC = REVIEWS.filter(w => counts[w]).map(w => `${counts[w]} ${w}`);
    const c = controls.length, e = evidence.length, m = kept.length;
    const caption = `${c} ${c === 1 ? 'control' : 'controls'}, ${e} ${e === 1 ? 'evidence item' : 'evidence items'}, ${m} ${m === 1 ? 'mapping' : 'mappings'}${partsC.length ? '; ' + partsC.join(', ') : ''}`;
    const name = x => x.id || x.title, byKey = new Map([...controls, ...evidence].map(x => [x.key, x]));
    const list = kept.map(l => ({l, text: `${name(byKey.get(l.from))} evidenced by ${name(byKey.get(l.to))}` + (l.coverage ? ` (${l.coverage})` : '')}));
    const listW = Math.max(totalW, ...list.map(t => LIST_INDENT + widest(t.text, LIST_SIZE)));
    return {cards, CARD_W, textW, totalW, xs, band, colsTop, colsBottom, boxes, kept, caption, list, listW, byKey};
}
// The distance from a point to a line segment (section 8).
const toSegment = (c, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((c[0] - a[0]) * dx + (c[1] - a[1]) * dy) / (dx * dx + dy * dy))); return Math.hypot(c[0] - a[0] - t * dx, c[1] - a[1] - t * dy); };
const textsOf = prims => prims.filter(q => q.kind === 'text').flatMap(q => q.runs);
function check(slug, controls, evidence, links, opts, notes = 0) {
    const scene = load(slug), m = model(controls, evidence, links, opts), items = scene.items.slice(1), {CARD_W} = m, L = m.kept.length, N = controls.length + evidence.length, B = m.band ? 1 : 0;
    assert.equal(items.length, N + L + L + B + 2 + 1 + L + notes, slug + ' item count');
    // The cards: the controls, then the evidence.
    [...controls, ...evidence].forEach((x, i) => {
        const b = m.boxes.get(x.key), c = m.cards.get(x.key), prims = items[i].primitives, tx = b.x + PAD + STRIPE;
        sameNums(prims[0].d, nums(roundedPath(b.x, b.y, CARD_W, b.h, 8)), slug + ' card ' + x.key);
        near(prims[1].bounds.x, b.x + 1, 'stripe x'); near(prims[1].bounds.y, b.y + 8, 'stripe y'); near(prims[1].bounds.width, STRIPE, 'stripe width'); near(prims[1].bounds.height, b.h - 16, 'stripe height');
        assert.equal(prims[1].paint.fill, c.kind === 'control' ? '#3b82f6' : '#10b981');
        const words = textsOf(prims), want = []; let y = b.y + PAD;
        c.headLines.forEach((l, k) => want.push([l, tx, y + TITLE + TITLE_LINE * k, TITLE, 700])); y += TITLE_LINE * c.headLines.length;
        if (c.fieldLines.length) { c.fieldLines.forEach((l, k) => want.push([l, tx, y + 4 + TEXT + LINE * k, TEXT, undefined])); y += 4 + LINE * c.fieldLines.length; }
        if (c.chip) want.push([c.chip, tx + 18, y + CHIP_GAP + 14, SMALL, 700]);
        assert.equal(words.length, want.length, slug + ' texts of ' + x.key);
        want.forEach((w, k) => { assert.equal(words[k].text, w[0]); near(words[k].x, w[1], w[0] + ' x'); near(words[k].y, w[2], w[0] + ' y'); assert.equal(words[k].style['font-size'], w[3]); assert.equal(words[k].style['font-weight'], w[4]); });
        if (c.chip) {
            const cb = {x: tx, y: y + CHIP_GAP, w: chipW(c.chip), h: CHIP_H}, colour = DOT[c.chip] ?? GREY, shapes = prims.filter(q => q.kind === 'path').slice(1), dot = prims.find(q => q.kind === 'ellipse');
            sameNums(shapes[0].d, nums(roundedPath(cb.x, cb.y, cb.w, cb.h, 10)), 'chip'); assert.equal(shapes[0].paint.stroke, colour); assert.equal(shapes[0].paint.fill, slug.endsWith('dark') ? shapes[0].paint.fill : '#ffffff');
            near(dot.bounds.x, cb.x + 6, 'dot x'); near(dot.bounds.y, cb.y + 6, 'dot y'); near(dot.bounds.width, 8, 'dot size'); assert.equal(dot.paint.fill, colour);
        }
    });
    // The lines and the badges.
    const badges = [];
    m.kept.forEach((k, i) => {
        const [p0, p1] = [k.p0, k.p1], l2 = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]), d = [(p1[0] - p0[0]) / l2, (p1[1] - p0[1]) / l2], base = [p1[0] - HEAD_LEN * d[0], p1[1] - HEAD_LEN * d[1]], prims = items[N + i].primitives;
        sameNums(prims[0].d, [...p0, ...p1], slug + ' line ' + k.number);
        sameNums(prims[1].d, [...p1, r2(base[0] - HEAD_HALF * d[1]), r2(base[1] + HEAD_HALF * d[0]), r2(base[0] + HEAD_HALF * d[1]), r2(base[1] - HEAD_HALF * d[0])], slug + ' head ' + k.number);
        const d0 = Math.min(BADGE_AT, l2 / 2), at0 = [r2(p0[0] + d[0] * d0), r2(p0[1] + d[1] * d0)], dists = [];
        for (let q = 0; d0 + BADGE_STEP * q <= l2 - d0 - BADGE_STEP * q + 1e-9; q++) dists.push(d0 + BADGE_STEP * q, l2 - d0 - BADGE_STEP * q);
        const clear = c => !badges.some(o => Math.hypot(o[0] - c[0], o[1] - c[1]) < 2 * BADGE_R + 2) && ![...m.boxes.values()].some(r => Math.hypot(c[0] - Math.min(Math.max(c[0], r.x), r.x + r.w), c[1] - Math.min(Math.max(c[1], r.y), r.y + r.h)) < BADGE_R + 2) && !m.kept.some(o => o !== k && toSegment(c, o.p0, o.p1) < BADGE_R + 2);
        const at = dists.filter(dist => dist > 0 && dist < l2).map(dist => [r2(p0[0] + d[0] * dist), r2(p0[1] + d[1] * dist)]).find(clear) ?? at0;
        badges.push(at);
        const bp = items[N + L + i].primitives;
        near(bp[0].bounds.x, r2(at[0] - BADGE_R), 'badge x'); near(bp[0].bounds.y, r2(at[1] - BADGE_R), 'badge y'); near(bp[0].bounds.width, 2 * BADGE_R, 'badge w');
        const t = bp[1].runs[0]; assert.equal(t.text, String(k.number)); near(t.x, at[0], 'badge text x'); near(t.y, at[1] + 4, 'badge text y'); assert.equal(t.style['text-anchor'], 'middle');
    });
    for (let i = 0; i < badges.length; i++) for (let j = i + 1; j < badges.length; j++) assert.ok(Math.hypot(badges[i][0] - badges[j][0], badges[i][1] - badges[j][1]) >= 2 * BADGE_R, slug + ` badges ${i + 1} and ${j + 1} touch`);
    // The band, the two column headings, the caption and the list.
    let at = N + L + L;
    if (m.band) {
        const prims = items[at++].primitives, band = m.band;
        sameNums(prims[0].d, nums(roundedPath(LEFT, TOP, band.w, band.h, 8)), slug + ' band'); if (!slug.endsWith('dark')) assert.equal(prims[0].paint.fill, '#eff6ff');
        const words = textsOf(prims), want = []; let y = TOP + BAND_PAD;
        band.nameLines.forEach((l, k) => want.push([l, y + NAME + NAME_LINE * k, NAME])); y += band.nameLines.length ? NAME_LINE * band.nameLines.length + 4 : 0;
        band.scopeLines.forEach((l, k) => want.push([l, y + TITLE + TITLE_LINE * k, TITLE])); y += band.scopeLines.length ? TITLE_LINE * band.scopeLines.length + 4 : 0;
        band.noteLines.forEach((l, k) => want.push([l, y + SMALL + SMALL_LINE * k, SMALL]));
        assert.equal(words.length, want.length, slug + ' band texts');
        want.forEach((w, k) => { assert.equal(words[k].text, w[0]); near(words[k].x, LEFT + PAD, w[0] + ' x'); near(words[k].y, w[1], w[0] + ' y'); assert.equal(words[k].style['font-size'], w[2]); });
    }
    ['Controls', 'Evidence'].forEach((name, c) => { const r = textsOf(items[at++].primitives)[0]; assert.equal(r.text, name); near(r.x, m.xs[c], name + ' x'); near(r.y, m.colsTop + 16, name + ' y'); assert.equal(r.style['font-size'], TITLE); assert.equal(r.style['font-weight'], 700); });
    const cp = items[at++].primitives, top = m.colsBottom + 24;
    sameNums(cp[0].d, nums(roundedPath(LEFT, top, r2(estimate(m.caption, 13) + 16), 28, 6)), 'caption box');
    assert.equal(cp[1].runs[0].text, m.caption); near(cp[1].runs[0].x, LEFT + 8, 'caption x'); near(cp[1].runs[0].y, top + 19, 'caption y');
    let y = top + 28 + 20;
    for (const {l, text} of m.list) {
        const prims = items[at++].primitives, lines = wrap(text, m.listW - LIST_INDENT, LIST_SIZE), words = textsOf(prims);
        assert.equal(words[0].text, l.number + '.'); near(words[0].x, LEFT, 'number x'); near(words[0].y, y + 13, 'number y');
        assert.equal(words.length, 1 + lines.length, slug + ' list lines of ' + l.number);
        lines.forEach((t, i) => { assert.equal(words[1 + i].text, t); near(words[1 + i].x, LEFT + LIST_INDENT, 'list x'); near(words[1 + i].y, y + 13 + LIST_LINE * i, 'list y'); assert.equal(words[1 + i].style['font-size'], LIST_SIZE); });
        y += LIST_LINE * lines.length + LIST_GAP;
    }
    return m;
}
const C = (key, title, x = {}) => ({key, title, ...x}), E = C;
const OPT = {cte_map: 'Customer portal: access controls', cte_scope: 'Customer portal, January to March', cte_note: "The mapping is the team's own reading. Nobody outside the team has checked it."};
const CTL = [C('c1', 'Accounts are removed when a person leaves the company.', {id: 'AC-2', version: '3', scope: 'All staff accounts', owner: 'IT service desk', review: 'reviewed'}), C('c2', 'Administrators sign in with a second factor.', {id: 'AC-7', version: '2', scope: 'Production only', owner: 'Security lead', review: 'in review'}),
    C('c3', 'Access rights are reviewed every quarter.', {id: 'AC-6', version: '1', owner: 'Team leaders', review: 'draft'}), C('c4', 'Shared accounts are not allowed.', {id: 'AC-5', owner: 'Security lead', review: 'rejected', note: 'Sent back: the build robot needs one.'}),
    C('c5', 'Passwords are at least twelve characters long.', {id: 'IA-5', version: '4', scope: 'Customer accounts', owner: 'Product owner', review: 'reviewed'}), C('c6', 'Failed sign-ins are logged and checked.', {id: 'AU-2', owner: 'Security lead', note: 'No review yet.'})];
const EVD = [E('e1', 'Leaver checklist export', {id: 'EV-01', version: '2', date: '2026-03-31', source: 'HR system, report 14', owner: 'HR'}), E('e2', 'Identity provider log sample', {id: 'EV-02', date: '2026-03-30', source: 'Log archive, folder auth', owner: 'IT service desk'}),
    E('e3', 'Second factor policy', {id: 'EV-03', version: '5', source: 'Policy wiki', owner: 'Security lead'}), E('e4', 'Quarterly access review sheet', {id: 'EV-04', date: '2026-01-15', source: 'Shared drive, audit'}), E('e5', 'Staging sign-in screenshot', {id: 'EV-05', source: 'Shared drive, audit'}),
    E('e6', 'Build robot exception note', {id: 'EV-06', date: '2026-02-10', source: 'Ticket SEC-118', owner: 'Security lead'}), E('e7', 'Password rules screenshot', {id: 'EV-07', date: '2026-03-02', source: 'Sign-up page', owner: 'Product owner'})];
const LNK = [['c1', 'e1'], ['c1', 'e2', 'sample of 20 leavers'], ['c2', 'e3'], ['c2', 'e5', 'partial: staging only'], ['c3', 'e4'], ['c3', 'e2'], ['c4', 'e6', 'explains the one exception'], ['c5', 'e7'], ['c6', 'e2', 'last 30 days only']];

test('worked example 1: the worked map: the sizes of the cards, the band, the lines with their ends, the badges, the caption and the list', () => {
    const m = check('cte-worked', [C('a', 'Sign-in is protected', {id: 'AC-1', version: '2', scope: 'Web', owner: 'IT', review: 'draft', note: 'Draft'}), C('b', 'Backups are tested', {id: 'BK-1'})],
        [E('x', 'Policy', {id: 'EV-1', version: '3', date: 'May', source: 'Wiki', owner: 'Ana'}), E('y', 'Restore log', {id: 'EV-2'})], [['a', 'x'], ['b', 'y', 'monthly'], ['a', 'y']], {cte_map: 'Demo', cte_scope: 'Web shop'});
    assert.equal(m.CARD_W, 260); assert.equal(m.band.h, 8 + 20 + 4 + 17 + 8); assert.equal(m.colsTop, 64 + 57 + 16); assert.equal(m.cards.get('a').h, 127); assert.equal(m.cards.get('x').h, 101);
    assert.equal(m.caption, '2 controls, 2 evidence items, 3 mappings; 1 draft');
});
test('worked example 2: the full map: nine mappings, shared evidence, a control with two evidence items, the review chips and the caption', () => {
    const m = check('cte-full', CTL, EVD, LNK, OPT);
    assert.equal(m.caption, '6 controls, 7 evidence items, 9 mappings; 2 reviewed, 1 in review, 1 draft, 1 rejected'); assert.equal(m.CARD_W, 260);
});
test('worked example 3: a control with no id and an evidence item with only a title or only an id are named in the list by the id, else the title', () => {
    const m = check('cte-no-id', [C('c1', 'Accounts are removed when a person leaves the company.', {owner: 'IT service desk', review: 'reviewed'}), C('c2', 'Access rights are reviewed every quarter.', {id: 'AC-6', review: 'draft'})],
        [E('e1', 'Leaver checklist export', {id: 'EV-01'}), E('e2', 'Quarterly access review sheet', {id: 'EV-04'})], [['c1', 'e1', 'all leavers'], ['c2', 'e2']], OPT);
    assert.equal(m.list[0].text, 'Accounts are removed when a person leaves the company. evidenced by EV-01 (all leavers)');
    const t = check('cte-title-only', [C('c1', 'Accounts are removed when a person leaves the company.', {id: 'AC-2', review: 'reviewed'})], [E('e1', 'Leaver checklist export'), E('e2', '', {id: 'EV-02'})], [['c1', 'e1'], ['c1', 'e2']], OPT);
    assert.deepEqual(t.list.map(x => x.text.split(' evidenced by ')[1]), ['Leaver checklist export', 'EV-02']);
});
test('worked example 4: warnings and review words: a control with no evidence, evidence with no control, a reviewed control with no evidence, an unknown review word and none are drawn like the others', () => {
    check('cte-unmapped', CTL.slice(0, 3), EVD.slice(0, 2), [['c1', 'e1'], ['c2', 'e2']], OPT);
    check('cte-unused', CTL.slice(0, 2), EVD.slice(0, 3), [['c1', 'e1'], ['c2', 'e2']], OPT);
    check('cte-reviewed-bare', [C('c1', 'Accounts are removed when a person leaves the company.', {id: 'AC-2', review: 'reviewed'}), C('c2', 'Access rights are reviewed every quarter.', {id: 'AC-6', review: 'draft'}), C('c3', 'Administrators sign in with a second factor.', {id: 'AC-7', review: 'reviewed'})], [E('e1', 'Second factor policy', {id: 'EV-03'})], [['c3', 'e1']], OPT);
    const u = check('cte-review-unknown', [C('c1', 'Accounts are removed when a person leaves the company.', {id: 'AC-2', review: 'Reviewed'}), C('c2', 'Access rights are reviewed every quarter.', {id: 'AC-6', review: 'approved'}), C('c3', 'Administrators sign in with a second factor.', {id: 'AC-7', review: 'in review'})], [E('e1', 'Identity provider log sample', {id: 'EV-02'})], [['c1', 'e1'], ['c2', 'e1'], ['c3', 'e1']], OPT);
    assert.equal(u.caption, '3 controls, 1 evidence item, 3 mappings; 1 in review');
    const n = check('cte-review-missing', [C('c1', 'Accounts are removed when a person leaves the company.', {id: 'AC-2', owner: 'IT service desk'}), C('c2', 'Access rights are reviewed every quarter.', {id: 'AC-6'})], [E('e1', 'Identity provider log sample', {id: 'EV-02'})], [['c1', 'e1'], ['c2', 'e1']], OPT);
    assert.equal(n.caption, '2 controls, 1 evidence item, 2 mappings');
});
test('worked example 5: mappings that are not control to evidence, and a mapping repeated, are not drawn or counted', () => {
    assert.equal(check('cte-link-reverse', CTL.slice(0, 2), EVD.slice(0, 2), [['c1', 'e1'], ['e2', 'c2']], OPT).kept.length, 1);
    assert.equal(check('cte-link-controls', CTL.slice(0, 2), EVD.slice(0, 1), [['c1', 'e1'], ['c1', 'c2']], OPT).kept.length, 1);
    assert.equal(check('cte-link-evidence', CTL.slice(0, 1), EVD.slice(0, 2), [['c1', 'e1'], ['e1', 'e2']], OPT).kept.length, 1);
    assert.equal(check('cte-link-self', CTL.slice(0, 1), EVD.slice(0, 1), [['c1', 'e1'], ['c1', 'c1']], OPT).kept.length, 1);
    assert.equal(check('cte-duplicate-link', CTL.slice(0, 1), EVD.slice(0, 2), [['c1', 'e1'], ['c1', 'e1', 'second time'], ['c1', 'e2']], OPT).kept.length, 2);
});
test('worked example 6: the band without a name, a map with no control, notes and the other cases', () => {
    const nm = check('cte-no-map', CTL.slice(0, 1), EVD.slice(0, 1), [['c1', 'e1']], {cte_scope: OPT.cte_scope, cte_note: OPT.cte_note}); assert.deepEqual(nm.band.nameLines, []);
    const nc = check('cte-no-controls', [], EVD.slice(0, 2), [], OPT); assert.equal(nc.caption, '0 controls, 2 evidence items, 0 mappings');
    check('cte-kind-unknown', [C('c1', 'Accounts are removed when a person leaves the company.', {id: 'AC-2', review: 'draft'}), C('c2', 'Access rights are reviewed every quarter.', {id: 'AC-6', review: 'draft'})], [E('e1', 'Identity provider log sample', {id: 'EV-02'})], [['c1', 'e1'], ['c2', 'e1']], OPT);
    check('cte-duplicate-ids', [C('c1', 'Accounts are removed when a person leaves the company.', {id: 'AC-2'}), C('c2', 'Accounts of contractors are removed too.', {id: ' ac-2 '})], [E('e1', 'Leaver checklist export', {id: 'EV-01'}), E('e2', 'Contractor leaver list', {id: 'ev-01'})], [['c1', 'e1'], ['c2', 'e2']], OPT);
    check('cte-note-element', CTL.slice(0, 2), EVD.slice(0, 2), [['c1', 'e1'], ['c2', 'e2']], OPT, 1);
});
test('worked example 7: fan-out and fan-in: the line ends are spread around the middle of the edge and the badges move along the lines', () => {
    const ctl = [C('c1', 'Every release is checked before it goes live.', {id: 'CH-1', review: 'reviewed', owner: 'Release manager'}), C('c2', 'Changes are approved by a second person.', {id: 'CH-2', review: 'in review'}), C('c3', 'Emergency changes are written up afterwards.', {id: 'CH-3', review: 'draft'}), C('c4', 'Test results are kept for a year.', {id: 'CH-4'})];
    const evd = [E('e1', 'Release checklist', {id: 'EV-11'}), E('e2', 'Approval log', {id: 'EV-12'}), E('e3', 'Test report', {id: 'EV-13'}), E('e4', 'Emergency change form', {id: 'EV-14'}), E('e5', 'Archive listing', {id: 'EV-15'})];
    const m = check('cte-fan', ctl, evd, [['c1', 'e1'], ['c1', 'e2'], ['c1', 'e3'], ['c1', 'e4'], ['c1', 'e5', 'checked for two releases'], ['c2', 'e2'], ['c3', 'e2'], ['c4', 'e2', 'only for 2026']], OPT);
    const ends = m.kept.filter(l => l.from === 'c1').map(l => l.p0[1]); near(ends[1] - ends[0], 8, 'step'); near(ends[0] + ends[4], 2 * (m.boxes.get('c1').y + m.boxes.get('c1').h / 2), 'centred');
});
test('worked example 8: long text and a long word; many cards; the night theme draws the same places', () => {
    const LONG = 'The whole text is long on purpose so that it wraps at spaces inside the card and the card grows to hold every word of it';
    const long = check('cte-long-text', [C('c1', 'Accounts of everybody who has left the company, including contractors and people on long leave, are removed within five working days of the last day and the removal is written down', {id: 'AC-2.1.7', version: LONG, scope: LONG, owner: LONG, review: 'in review', note: LONG})],
        [E('e1', 'Export of the leaver checklist from the staff system, with the names of the people who ticked each line and the day they ticked it', {id: 'EV-2026-03-0014', version: LONG, date: 'the last working day of March, at about five in the afternoon', source: LONG, owner: LONG, note: LONG})],
        [['c1', 'e1', 'A coverage text that is long on purpose: it covers the accounts of staff and contractors in the main office and in two shops, but not the accounts of the suppliers, which are kept by another team']],
        {cte_map: 'The access controls of the customer portal and of the shop terminals, with the evidence that the team holds for each one', cte_scope: 'The customer portal, the shop terminals and the back office, from January to the end of March, in production and in the test system', cte_note: "The mapping is the team's own reading and was not checked by anyone outside it. This note is long on purpose so that it wraps inside the band."});
    assert.ok(long.band.nameLines.length > 1 && long.band.scopeLines.length > 1 && long.list[0].text.length > 150);
    const word = check('cte-long-word', [C('c1', 'Antidisestablishmentarianism-and-other-long-words-are-not-split-anywhere-at-all', {id: 'AC-0000000000000000000', owner: 'Supercalifragilisticexpialidocious-office', review: 'draft'})], [E('e1', 'Short', {id: 'EV-1', source: 'https://example.invalid/a/very/long/path/that/has/no/spaces/at/all/in/it/anywhere'})],
        [['c1', 'e1', 'one-very-long-coverage-word-without-any-space-in-it-at-all-so-that-it-widens-the-list']], OPT);
    assert.ok(word.CARD_W > 260);
    const ctl = Array.from({length: 10}, (_, i) => C('c' + (i + 1), 'Control statement ' + (i + 1), {id: 'CT-' + (i + 1), owner: i % 2 ? 'Owner ' + (i % 4) : undefined, review: ['reviewed', 'in review', 'draft', 'rejected', undefined][i % 5]}));
    const evd = Array.from({length: 12}, (_, i) => E('e' + (i + 1), 'Evidence item ' + (i + 1), {id: 'EV-' + (i + 1), source: i % 3 ? 'Folder ' + (i % 5) : undefined}));
    const links = [[1, 1], [1, 5], [2, 2], [2, 9], [3, 3], [3, 12], [4, 4], [4, 1], [5, 6], [5, 10], [6, 7], [7, 8], [8, 11], [9, 12], [9, 2], [10, 3], [10, 9]].map(([c, e], i) => ['c' + c, 'e' + e, i % 4 === 0 ? 'coverage ' + (i + 1) : undefined]);
    const many = check('cte-many', ctl, evd, links, OPT); assert.equal(many.caption, '10 controls, 12 evidence items, 17 mappings; 2 reviewed, 2 in review, 2 draft, 2 rejected');
    check('cte-dark', CTL, EVD, LNK, OPT);
});
