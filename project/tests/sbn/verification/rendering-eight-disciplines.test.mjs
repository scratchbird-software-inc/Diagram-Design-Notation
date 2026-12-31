import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

// Recomputes the worked examples of standard/presentation/rendering-eight-disciplines.md. The model is written from the chapter, not from the code:
// it places the summary strip, the eight panels, the entries inside them, the badges and the marks by the chapter's numbers and compares them with
// the committed scenes.
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..');
const dir = path.join(root, 'standard/conformance/scenes');
const load = slug => JSON.parse(readFileSync(path.join(dir, readdirSync(dir).find(f => f.endsWith(`-${slug}.scene.json`))), 'utf8'));
const item = (scene, id) => scene.items.find(i => i.target === 'conf::' + id);
const texts = it => it.primitives.filter(p => p.kind === 'text').flatMap(p => p.runs.map(r => ({text: r.text, x: r.x, y: r.y, size: r.style['font-size'], weight: r.style['font-weight'], anchor: r.style['text-anchor'], opacity: r.style.opacity})));
const paths = it => it.primitives.filter(p => p.kind === 'path');
const near = (a, b, what) => assert.ok(Math.abs(a - b) < 0.011, `${what}: ${a} vs ${b}`);
const outlineStart = (d, x1, y, x2, what) => { const m = /^M([\d.]+),([\d.]+)H([\d.]+)/.exec(d); assert.ok(m, what + ' ' + d); near(+m[1], x1, what + ' x1'); near(+m[2], y, what + ' y'); near(+m[3], x2, what + ' x2'); };
const same = (a, b, what) => { assert.deepEqual(Object.keys(a).sort(), Object.keys(b).sort(), what); for (const k of Object.keys(b)) near(a[k], b[k], `${what} ${k}`); };

// Section 2: the label estimate and wrapping.
const estimate = (text, size) => [...text].reduce((sum, ch) => sum + (/[^\u0000-ɏ]/u.test(ch) ? 1 : /[MW@#%]/.test(ch) ? .9 : /[il.,' :;]/.test(ch) ? .4 : .65) * size, 0) + 8;
function wrap(text, limit, size) {
    const lines = []; let current = '';
    for (const word of text.split(/\s+/).filter(Boolean)) { if (current && estimate(current + ' ' + word, size) > limit) { lines.push(current); current = word; } else current = current ? current + ' ' + word : word; }
    if (current) lines.push(current);
    return lines.length ? lines : [''];
}
// Section 3: the constants.
const W = 270, GX = 16, GY = 16, PAD = 10, HEAD = 60, COUNT_H = 22, NUM_W = 36, NUM_H = 24, MARK_R = 9, STRIP_H = 32, STRIP_GAP = 12, MIN_PANEL = 120;
const ENTRY_GAP = 8, EPAD = 10, LINE = 17, SMALL = 14, MIN_ENTRY = 36, BADGE_H = 16, CAUSE_R = 6;
const ENTRY_W = W - 2 * PAD, LIMIT = ENTRY_W - 2 * EPAD, STEP = W + GX, left = 20, top = 64, rowTop = top + STRIP_H + STRIP_GAP;
const ORDER = ['d1', 'd2', 'd3', 'd4', 'd5', 'd6', 'd7', 'd8'];
const NAMES = {d1: 'Team', d2: 'Problem', d3: 'Containment', d4: 'Causes', d5: 'Corrective actions', d6: 'Fix and validate', d7: 'Prevention', d8: 'Closure'};
const DESCRIPTIONS = {d1: 'Who is on the team', d2: 'What went wrong', d3: 'How customers stay protected', d4: 'Why it happened', d5: 'What will fix the causes', d6: 'Proof that the fix works', d7: 'How it will not come back', d8: 'Review and close'};
const badge = word => estimate(word, 10) + 10;
// Sections 3 to 5: the places. `panels` is {discipline: [{id, title, kind, note, owner, verified}]} in the order written; `status` is {discipline: 'open'|'active'|'done'}.
function model(panels, status = {}) {
    const causes = (panels.d4 ?? []).filter(e => e.kind === 'cause'), verifiedCauses = causes.filter(e => e.verified === 'yes').length;
    const head = d => HEAD + (d === 'd4' && causes.length ? COUNT_H : 0);
    const placed = Object.fromEntries(ORDER.map(d => [d, (panels[d] ?? []).map(e => {
        const titleLines = wrap(e.title, LIMIT, 13), noteLines = e.note ? wrap(e.note, LIMIT, 11) : [], ownerLines = e.owner ? wrap('Owner: ' + e.owner, LIMIT, 11) : [];
        let c = EPAD;
        if (e.kind) c += BADGE_H + 4;
        c += LINE * titleLines.length;
        if (noteLines.length) c += 4 + SMALL * noteLines.length;
        if (ownerLines.length) c += 4 + SMALL * ownerLines.length;
        return {...e, titleLines, noteLines, ownerLines, badge: e.kind ? badge(e.kind) : 0, height: Math.max(MIN_ENTRY, c + EPAD)};
    })]));
    const natural = d => head(d) + (placed[d].length ? placed[d].reduce((s, p) => s + p.height, 0) + ENTRY_GAP * (placed[d].length - 1) : MIN_ENTRY) + PAD;
    const rowH = [0, 1].map(r => Math.max(MIN_PANEL, ...ORDER.slice(r * 4, r * 4 + 4).map(natural)));
    const spot = Object.fromEntries(ORDER.map((d, i) => [d, {x: left + (i % 4) * STEP, y: rowTop + (i < 4 ? 0 : rowH[0] + GY), h: rowH[i < 4 ? 0 : 1], n: i + 1, head: head(d)}]));
    for (const d of ORDER) { let y = spot[d].y + spot[d].head; for (const p of placed[d]) { p.bounds = {x: spot[d].x + PAD, y, width: ENTRY_W, height: p.height}; y += p.height + ENTRY_GAP; } }
    const done = ORDER.filter(d => status[d] === 'done').length;
    return {placed, spot, rowH, causes: causes.length, verifiedCauses, done, bottom: rowTop + rowH[0] + GY + rowH[1]};
}

function compare(slug, panels, status = {}) {
    const scene = load(slug), m = model(panels, status), marks = scene.items.filter(i => i.target === 'view' && i.layer === 'content');
    const strip = scene.items.find(i => texts(i)[0]?.text.endsWith('disciplines done'));
    assert.ok(strip, `${slug} strip`);
    same(strip.bounds, {x: left, y: top, width: 4 * W + 3 * GX, height: STRIP_H}, `${slug} strip bounds`);
    assert.equal(texts(strip)[0].text, `${m.done} of 8 disciplines done`); near(texts(strip)[0].x, left + 12, 'strip x'); near(texts(strip)[0].y, top + 21, 'strip y'); assert.equal(texts(strip)[0].size, 14); assert.equal(texts(strip)[0].weight, 600);
    for (const d of ORDER) {
        const s = m.spot[d], panel = scene.items.find(i => i.layer === 'content' && texts(i)[0]?.text === 'D' + s.n && i.bounds.x === s.x && i.bounds.width === W);
        assert.ok(panel, `${slug} panel ${d}`);
        same(panel.bounds, {x: s.x, y: s.y, width: W, height: s.h}, `${slug} ${d} bounds`);
        const t = texts(panel), st = status[d] ?? 'open';
        assert.equal(t[0].text, 'D' + s.n); near(t[0].x, s.x + PAD + NUM_W / 2, 'number x'); near(t[0].y, s.y + PAD + 17, 'number y'); assert.equal(t[0].size, 14); assert.equal(t[0].weight, 700); assert.equal(t[0].anchor, 'middle');
        assert.equal(t[1].text, NAMES[d]); near(t[1].x, s.x + PAD + NUM_W + 8, 'name x'); near(t[1].y, s.y + PAD + 17, 'name y'); assert.equal(t[1].size, 15); assert.equal(t[1].weight, 600);
        assert.equal(t[2].text, DESCRIPTIONS[d]); near(t[2].x, s.x + PAD, 'description x'); near(t[2].y, s.y + PAD + 40, 'description y'); assert.equal(t[2].size, 11); assert.equal(t[2].opacity, 0.7);
        assert.ok(estimate(DESCRIPTIONS[d], 11) <= W - 2 * PAD, 'description fits on one line');
        assert.ok(estimate(NAMES[d], 15) <= W - 2 * PAD - NUM_W - 8 - 2 * MARK_R - 8, 'name fits beside the marker');
        if (d === 'd4' && m.causes) { assert.equal(t.length, 4); assert.equal(t[3].text, `${m.verifiedCauses} of ${m.causes} ${m.causes === 1 ? 'cause' : 'causes'} verified`); near(t[3].x, s.x + PAD, 'count x'); near(t[3].y, s.y + HEAD + 14, 'count y'); assert.equal(t[3].size, 12); assert.equal(t[3].weight, 600); assert.equal(t[3].opacity, 0.9); } else assert.equal(t.length, 3, `${slug} ${d} texts`);
        const [shape, numberBox, ...more] = paths(panel);
        outlineStart(shape.d, s.x + 8, s.y, s.x + W - 8, `${slug} ${d} outline`); outlineStart(numberBox.d, s.x + PAD + 6, s.y + PAD, s.x + PAD + NUM_W - 6, `${slug} ${d} number box`);
        const cx = s.x + W - PAD - MARK_R, cy = s.y + PAD + 12, ring = panel.primitives.find(p => p.kind === 'ellipse');
        same(ring.bounds, {x: cx - MARK_R, y: cy - MARK_R, width: 2 * MARK_R, height: 2 * MARK_R}, `${slug} ${d} marker`);
        if (!slug.endsWith('dark')) { assert.equal(ring.paint.fill, st === 'done' ? '#15803d' : '#ffffff'); assert.equal(ring.paint.stroke, st === 'done' ? '#15803d' : '#64748b'); } assert.equal(ring.paint['stroke-width'], 2);
        const half = more.filter(p => p.d.includes('A')).map(p => p.d), ticks = more.filter(p => !p.d.includes('A')).map(p => p.d);
        assert.deepEqual(half, st === 'active' ? [`M${cx},${cy - MARK_R}A${MARK_R},${MARK_R} 0 0,0 ${cx},${cy + MARK_R}Z`] : [], `${slug} ${d} half`);
        assert.deepEqual(ticks, st === 'done' ? [`M${cx - 5},${cy}L${cx - 1.5},${cy + 4}`, `M${cx - 1.5},${cy + 4}L${cx + 5},${cy - 4}`] : [], `${slug} ${d} tick`);
        if (!m.placed[d].length) {
            const none = marks.find(i => texts(i)[0]?.text === 'None written' && i.bounds.x === s.x + PAD && i.bounds.y === s.y + s.head);
            assert.ok(none, `${slug} none written in ${d}`);
            same(none.bounds, {x: s.x + PAD, y: s.y + s.head, width: ENTRY_W, height: MIN_ENTRY}, 'none box'); near(texts(none)[0].x, s.x + W / 2, 'none x'); near(texts(none)[0].y, s.y + s.head + 23, 'none y');
            continue;
        }
        for (const e of m.placed[d]) {
            const it = item(scene, e.id); assert.ok(it, e.id);
            same(it.bounds, e.bounds, `${slug} ${e.id} bounds`);
            const tx = texts(it), b = e.bounds, x0 = b.x + EPAD; let k = 0, c = b.y + EPAD;
            if (e.kind) {
                assert.equal(tx[k].text, e.kind); near(tx[k].x, x0 + e.badge / 2, 'badge x'); near(tx[k].y, c + 12, 'badge y'); assert.equal(tx[k].size, 10); assert.equal(tx[k].weight, 700); assert.equal(tx[k].anchor, 'middle'); k++;
                const outline = paths(it).find(p => /^M[\d.]+,[\d.]+H[\d.]+Q/.test(p.d) && Math.abs(+/^M([\d.]+),/.exec(p.d)[1] - (x0 + 8)) < 0.011 && Math.abs(+/^M[\d.]+,([\d.]+)H/.exec(p.d)[1] - c) < 0.011); assert.ok(outline, `${slug} ${e.id} badge outline`);
                outlineStart(outline.d, x0 + 8, c, x0 + e.badge - 8, `${slug} ${e.id} badge outline`);
                const ring = it.primitives.find(p => p.kind === 'ellipse');
                if (e.kind === 'cause') {
                    const yes = e.verified === 'yes', mx = x0 + LIMIT - CAUSE_R, my = c + 8;
                    assert.ok(ring, `${slug} ${e.id} cause mark`); same(ring.bounds, {x: mx - CAUSE_R, y: my - CAUSE_R, width: 2 * CAUSE_R, height: 2 * CAUSE_R}, 'cause mark');
                    if (!slug.endsWith('dark')) { assert.equal(ring.paint.fill, yes ? '#15803d' : '#ffffff'); assert.equal(ring.paint.stroke, yes ? '#15803d' : '#64748b'); } assert.equal(ring.paint['stroke-width'], 1.5);
                    assert.deepEqual(paths(it).filter(p => p.paint.stroke === '#ffffff' || p.paint['stroke-width'] === 1.8).map(p => p.d), yes ? [`M${mx - 3},${my}L${mx - 1},${my + 2.5}`, `M${mx - 1},${my + 2.5}L${mx + 3},${my - 2.5}`] : [], `${slug} ${e.id} cause tick`);
                    assert.equal(tx[k].text, yes ? 'verified' : 'not verified'); near(tx[k].x, mx - CAUSE_R - 4, 'verified x'); near(tx[k].y, c + 12, 'verified y'); assert.equal(tx[k].size, 10); assert.equal(tx[k].weight, 600); assert.equal(tx[k].anchor, 'end'); assert.equal(tx[k].opacity, 0.8); k++;
                } else assert.ok(!ring, `${slug} ${e.id} no cause mark`);
                c += BADGE_H + 4;
            }
            e.titleLines.forEach((l, i) => { assert.equal(tx[k].text, l); near(tx[k].x, x0, 'title x'); near(tx[k].y, c + 13 + LINE * i, 'title y'); assert.equal(tx[k].size, 13); k++; });
            c += LINE * e.titleLines.length;
            if (e.noteLines.length) { e.noteLines.forEach((l, i) => { assert.equal(tx[k].text, l); near(tx[k].x, x0, 'note x'); near(tx[k].y, c + 4 + 11 + SMALL * i, 'note y'); assert.equal(tx[k].size, 11); assert.equal(tx[k].opacity, 0.7); k++; }); c += 4 + SMALL * e.noteLines.length; }
            if (e.ownerLines.length) { e.ownerLines.forEach((l, i) => { assert.equal(tx[k].text, l); near(tx[k].x, x0, 'owner x'); near(tx[k].y, c + 4 + 11 + SMALL * i, 'owner y'); assert.equal(tx[k].size, 11); assert.equal(tx[k].weight, 600); assert.equal(tx[k].opacity, 0.85); k++; }); c += 4 + SMALL * e.ownerLines.length; }
            assert.equal(tx.length, k, `${slug} ${e.id} text count`);
            assert.equal(Math.max(MIN_ENTRY, c + EPAD - b.y), e.height, `${slug} ${e.id} entry height`);
        }
    }
    return m;
}

const base = () => ({
    d1: [{id: 'm1', title: 'Dana Reyes, quality lead', kind: 'member', owner: 'Dana'}, {id: 'm2', title: 'Omar Haddad, line supervisor', kind: 'member'}],
    d2: [{id: 'f1', title: 'Housings cracked at the side screw', kind: 'fact', note: '14 of 600 units in one week'}],
    d3: [{id: 'c1', title: 'Sort the stock in the warehouse', kind: 'containment', owner: 'Omar'}],
    d4: [{id: 'k1', title: 'Screw torque set too high', kind: 'cause', verified: 'yes', note: 'Tested at three settings'}, {id: 'k2', title: 'Mould temperature drifts', kind: 'cause', verified: 'no'}],
    d5: [{id: 'a1', title: 'Lower the torque limit', kind: 'action', owner: 'Dana'}],
    d6: [], d7: [{id: 'p1', title: 'Add a torque check to the work sheet', kind: 'prevention'}], d8: []});
const baseStatus = () => ({d1: 'done', d2: 'done', d3: 'done', d4: 'active', d5: 'active'});

test('the worked example of the chapter: strip, two rows of four panels, three done, two active, a verified and an unverified cause', () => {
    const m = compare('eightd-full', base(), baseStatus());
    assert.deepEqual(m.placed.d1.map(p => p.height), [75, 57]); assert.deepEqual(m.placed.d2.map(p => p.height), [92]); assert.deepEqual(m.placed.d3.map(p => p.height), [92]);
    assert.deepEqual(m.placed.d4.map(p => p.height), [75, 57]); assert.deepEqual(m.placed.d5.map(p => p.height), [75]); assert.deepEqual(m.placed.d7.map(p => p.height), [74]);
    assert.deepEqual(m.rowH, [232, 145]); assert.equal(m.rowH[0], 82 + 75 + 8 + 57 + 10); assert.equal(m.rowH[1], 60 + 75 + 10); assert.equal(m.bottom, 501); assert.equal(m.done, 3); assert.equal(m.verifiedCauses, 1); assert.equal(m.causes, 2);
});
test('the three statuses are an outlined circle, a half-filled circle and a filled circle with a tick', () => {
    compare('eightd-status', {d1: [{id: 'm1', title: 'Dana Reyes, quality lead', kind: 'member'}], d2: [{id: 'f1', title: 'Housings cracked at the side screw', kind: 'fact'}], d3: [{id: 'c1', title: 'Sort the stock', kind: 'containment'}], d4: [{id: 'k1', title: 'Screw torque set too high', kind: 'cause'}], d5: [], d6: [], d7: [], d8: []}, {d1: 'done', d2: 'active', d3: 'open'});
});
test('the seven kinds are word badges; an entry with no kind has none; notes and owners are drawn under the title', () => {
    compare('eightd-kinds', {d1: [{id: 'e1', title: 'Dana Reyes', kind: 'member', owner: 'Dana'}, {id: 'e2', title: 'Housings cracked', kind: 'fact', note: 'Two weeks of reports'}, {id: 'e3', title: 'Sort the stock', kind: 'containment'}, {id: 'e4', title: 'Torque too high', kind: 'cause', verified: 'yes'},
        {id: 'e5', title: 'Lower the limit', kind: 'action'}, {id: 'e6', title: 'Test a hundred units', kind: 'validation'}, {id: 'e7', title: 'Add a torque check', kind: 'prevention'}, {id: 'e8', title: 'A thought with no kind'}], d2: [], d3: [], d4: [], d5: [], d6: [], d7: [], d8: []});
});
test('D4 counts the verified causes; the mark is read on causes only', () => {
    const m = compare('eightd-causes', {d1: [{id: 'm1', title: 'Dana Reyes', kind: 'member', verified: 'yes'}], d2: [], d3: [], d4: [{id: 'k1', title: 'Screw torque set too high', kind: 'cause', verified: 'yes'}, {id: 'k2', title: 'Mould temperature drifts', kind: 'cause', verified: 'no'}, {id: 'k3', title: 'Operators skip the torque check', kind: 'cause'}, {id: 'k4', title: 'Supplier changed the resin', kind: 'cause', verified: 'yes', note: 'Lot numbers match'}], d5: [], d6: [], d7: [], d8: []}, {d1: 'done', d4: 'active'});
    assert.equal(m.verifiedCauses, 2); assert.equal(m.causes, 4);
});
test('warnings do not change the drawing: actions with no verified cause, D6 done with no validation, a later discipline done early, D1 with no member', () => {
    const b = base(); b.d4[0] = {...b.d4[0], verified: 'no'}; compare('eightd-cause-warning', b, baseStatus());
    const v = base(); v.d6 = [{id: 'v1', title: 'Torque limit lowered on line 2', kind: 'action'}]; compare('eightd-validation', v, {...baseStatus(), d4: 'done', d5: 'done', d6: 'done'});
    compare('eightd-order', base(), {...baseStatus(), d2: 'active'});
    const n = base(); n.d1 = n.d1.map(e => ({...e, kind: 'fact'})); compare('eightd-no-member', n, baseStatus());
});
test('an active discipline with no entries shows None written; a container with no discipline leaves its panel empty', () => {
    compare('eightd-empty-active', {...base(), d3: []}, {...baseStatus(), d3: 'active'});
    const n = base(), a1 = n.d5; n.d5 = []; const m = compare('eightd-no-discipline', n, {...baseStatus(), d5: 'open'});
    const loose = item(load('eightd-no-discipline'), 'a1'); assert.equal(texts(loose)[0].text, 'Lower the torque limit (no discipline)'); assert.equal(loose.bounds.y, m.bottom + 28 - 14); near(texts(loose)[0].y, m.bottom + 28, 'loose y'); assert.ok(a1.length);
});
test('two containers for one discipline are drawn together in the one panel', () => {
    const b = base(); b.d4 = [...b.d4, {id: 'k3', title: 'Operators skip the torque check', kind: 'cause'}]; compare('eightd-duplicate', b, baseStatus());
});
test('an unknown discipline is listed under the picture; an entry in no discipline is listed too; a note stands to the right', () => {
    const m = compare('eightd-unknown', base(), baseStatus()), s = load('eightd-unknown');
    assert.equal(texts(item(s, 'x9'))[0].text, 'An extra step (no discipline)'); near(texts(item(s, 'x9'))[0].y, m.bottom + 28, 'x9 y');
    const w = m.bottom + 28 + 22; assert.ok(s.items.some(i => texts(i)[0]?.text === 'd9 (not a discipline)' && Math.abs(texts(i)[0].y - w) < 0.011));
    const u = compare('eightd-unplaced', base(), baseStatus()), loose = item(load('eightd-unplaced'), 'x1');
    assert.equal(loose.bounds.y, u.bottom + 28 - 14); assert.equal(texts(loose)[0].text, 'Loose entry (no discipline)');
    compare('eightd-note', base(), baseStatus()); assert.equal(item(load('eightd-note'), 'n1').bounds.x, 20 + 4 * 270 + 3 * 16 + 24); assert.equal(item(load('eightd-note'), 'n1').bounds.y, 64);
});
test('long titles, notes and owners wrap and both rows grow to the tallest panel in them', () => {
    const m = compare('eightd-long-titles', {
        d1: [{id: 'm1', title: 'Dana Reyes, quality lead for the whole plant, with Omar Haddad from the night shift', kind: 'member', owner: 'Dana Reyes, ext. 4410, plant quality office'}],
        d2: [{id: 'f1', title: 'Housings cracked at the side screw during final assembly on the second line, mostly on the night shift', kind: 'fact', note: 'Fourteen of six hundred units in one week, all from the same mould'}], d3: [],
        d4: [{id: 'k1', title: 'Screw torque set too high after the tool was changed last month', kind: 'cause', verified: 'yes', note: 'Tested at three settings with fifty units at each setting'}], d5: [{id: 'a1', title: 'Lower the torque limit on every tool in the plant and check it each shift', kind: 'action'}], d6: [], d7: [], d8: []},
        {d1: 'done', d2: 'done', d4: 'active'});
    assert.ok(m.rowH[0] > 200); assert.ok(m.rowH[1] > 120);
});
test('the dark case draws the same places and shapes as the light one; only colours follow the theme', () => { compare('eightd-dark', base(), baseStatus()); });
test('the numbers quoted in the chapter, one by one', () => {
    const full = load('eightd-full'), m1 = item(full, 'm1'), f1 = item(full, 'f1'), k1 = item(full, 'k1'), k2 = item(full, 'k2');
    same(full.items.find(i => texts(i)[0]?.text === '3 of 8 disciplines done').bounds, {x: 20, y: 64, width: 1128, height: 32}, 'strip');
    assert.deepEqual([texts(full.items.find(i => texts(i)[0]?.text === '3 of 8 disciplines done'))[0].x, texts(full.items.find(i => texts(i)[0]?.text === '3 of 8 disciplines done'))[0].y], [32, 85]);
    same(m1.bounds, {x: 30, y: 168, width: 250, height: 75}, 'first member');
    assert.deepEqual(texts(m1).map(t => [t.text, t.x, t.y]), [['member', 68.5, 190], ['Dana Reyes, quality lead', 40, 211], ['Owner: Dana', 40, 230]]);
    assert.equal(badge('member').toFixed(2), '57.00'); assert.equal(estimate('Dana Reyes, quality lead', 13).toFixed(2), '188.05');
    same(f1.bounds, {x: 316, y: 168, width: 250, height: 92}, 'fact entry'); assert.equal(estimate('Housings cracked at the side', 13).toFixed(2), '225.10'); assert.equal(estimate('Housings cracked at the side screw', 13).toFixed(2), '272.55');
    assert.equal(estimate('How customers stay protected', 11).toFixed(2), '199.95');
    assert.deepEqual(texts(k1).map(t => [t.text, t.x, t.y]), [['cause', 923.25, 212], ['verified', 1112, 212], ['Screw torque set too high', 898, 233], ['Tested at three settings', 898, 252]]);
    same(k1.bounds, {x: 888, y: 190, width: 250, height: 75}, 'verified cause'); same(k2.bounds, {x: 888, y: 273, width: 250, height: 57}, 'unverified cause'); assert.equal(texts(k2)[1].text, 'not verified');
    const d4 = full.items.find(i => texts(i)[0]?.text === 'D4'); assert.equal(d4.bounds.y, 108); assert.deepEqual([texts(d4)[3].text, texts(d4)[3].x, texts(d4)[3].y], ['1 of 2 causes verified', 888, 182]);
    assert.equal(full.items.find(i => texts(i)[0]?.text === 'D5').bounds.y, 356); assert.equal(full.items.find(i => texts(i)[0]?.text === 'D5').bounds.height, 145);
    assert.equal(model(base(), baseStatus()).bottom, 501);
    const empty = load('eightd-empty-active').items.find(i => texts(i)[0]?.text === 'None written'); same(empty.bounds, {x: 602, y: 168, width: 250, height: 36}, 'none box'); assert.deepEqual([texts(empty)[0].x, texts(empty)[0].y], [727, 191]);
    const n = base(); n.d5 = []; assert.equal(model(n, baseStatus()).bottom, 500);
});
