import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

// Recomputes the worked examples of standard/presentation/rendering-force-field.md. The model is written from the chapter, not from the code:
// it places the centre box, the two panels, the force boxes, the badges and the arrows by the chapter's numbers and compares them with the committed scenes.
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
const PW = 280, GAP = 80, CW = 200, PAD = 10, HEAD = 54, FW = PW - 2 * PAD, FGAP = 12, MIN_FORCE = 44, LINE = 17, SMALL = 14, BADGE_H = 16, EPAD = 10, MIN_H = 120;
const LIMIT = FW - 2 * EPAD, CLIMIT = CW - 2 * PAD, TOTAL_W = 2 * PW + 2 * GAP + CW, left = 20, top = 64, cx = left + PW + GAP, rightX = cx + CW + GAP;
const WEIGHTS = {1: 1.5, 2: 2.5, 3: 4, 4: 5.5, 5: 7};
const NAMES = {driving: 'Driving forces', restraining: 'Restraining forces'};
const count = n => `${n} ${n === 1 ? 'force' : 'forces'}`;
const valid = s => Number.isInteger(s) && s >= 1 && s <= 5 ? s : undefined;
// Sections 3 to 6: the places. `driving` and `restraining` are lists of {id, title, score, note, evidence} in the order written.
function model(sides, options) {
    const placed = Object.fromEntries(['driving', 'restraining'].map(s => [s, (sides[s] ?? []).map(f => {
        const score = valid(f.score), titleLines = wrap(f.title, LIMIT, 13), noteLines = f.note ? wrap(f.note, LIMIT, 11) : [], evidenceLines = f.evidence ? wrap('Evidence: ' + f.evidence, LIMIT, 11) : [];
        let c = EPAD;
        if (score) c += BADGE_H + 4;
        c += LINE * titleLines.length;
        if (noteLines.length) c += 4 + SMALL * noteLines.length;
        if (evidenceLines.length) c += 4 + SMALL * evidenceLines.length;
        return {...f, score, titleLines, noteLines, evidenceLines, badge: score ? estimate(`${score}/5`, 10) + 10 : 0, height: Math.max(MIN_FORCE, c + EPAD)};
    })]));
    const need = s => HEAD + (placed[s].length ? placed[s].reduce((sum, p) => sum + p.height, 0) + FGAP * (placed[s].length - 1) : MIN_FORCE) + PAD;
    const change = options.change ?? '', changeLines = wrap(change || 'No change written', CLIMIT, 15), goalLines = options.goal ? wrap('Goal: ' + options.goal, CLIMIT, 12) : [];
    const contentH = 20 + 20 * changeLines.length + (goalLines.length ? 8 + 15 * goalLines.length : 0);
    const H = Math.max(need('driving'), need('restraining'), contentH + 2 * PAD, MIN_H);
    for (const s of ['driving', 'restraining']) { let y = top + HEAD; for (const p of placed[s]) { p.bounds = {x: (s === 'driving' ? left : rightX) + PAD, y, width: FW, height: p.height}; y += p.height + FGAP; } }
    return {placed, H, bottom: top + H, change, changeLines, goalLines, contentH, need};
}

function compare(slug, sides, options) {
    const scene = load(slug), m = model(sides, options), marks = scene.items.filter(i => i.target === 'view' && i.layer === 'content');
    // The centre box.
    const centre = marks.find(i => i.bounds.x === cx && i.bounds.width === CW && texts(i)[0]?.text === 'Change being considered');
    assert.ok(centre, `${slug} centre box`); same(centre.bounds, {x: cx, y: top, width: CW, height: m.H}, `${slug} centre bounds`);
    const t = texts(centre), y0 = top + (m.H - m.contentH) / 2, mid = cx + CW / 2;
    assert.equal(t[0].text, 'Change being considered'); near(t[0].x, mid, 'caption x'); near(t[0].y, y0 + 11, 'caption y'); assert.equal(t[0].size, 11); assert.equal(t[0].opacity, 0.7); assert.equal(t[0].anchor, 'middle');
    m.changeLines.forEach((l, k) => { assert.equal(t[1 + k].text, l); near(t[1 + k].x, mid, 'change x'); near(t[1 + k].y, y0 + 35 + 20 * k, 'change y'); assert.equal(t[1 + k].size, 15); assert.equal(t[1 + k].weight, 700); assert.equal(t[1 + k].anchor, 'middle'); });
    const gy = y0 + 20 + 20 * m.changeLines.length + 8;
    m.goalLines.forEach((l, k) => { const g = t[1 + m.changeLines.length + k]; assert.equal(g.text, l); near(g.x, mid, 'goal x'); near(g.y, gy + 12 + 15 * k, 'goal y'); assert.equal(g.size, 12); assert.equal(g.weight, 600); assert.equal(g.opacity, 0.85); });
    assert.equal(t.length, 1 + m.changeLines.length + m.goalLines.length, `${slug} centre text count`);
    // The panels.
    for (const [side, px, id] of [['driving', left, 's1'], ['restraining', rightX, 's2']]) {
        const named = item(scene, id), panel = named && named.bounds.x === px && named.bounds.width === PW ? named : marks.find(i => i.bounds.x === px && i.bounds.width === PW);
        assert.ok(panel, `${slug} ${side} panel`); same(panel.bounds, {x: px, y: top, width: PW, height: m.H}, `${slug} ${side} panel bounds`);
        const pt = texts(panel); assert.equal(pt[0].text, NAMES[side]); near(pt[0].x, px + PAD, 'heading x'); near(pt[0].y, top + PAD + 17, 'heading y'); assert.equal(pt[0].size, 15); assert.equal(pt[0].weight, 600);
        assert.equal(pt[1].text, count(m.placed[side].length)); near(pt[1].x, px + PAD, 'count x'); near(pt[1].y, top + PAD + 34, 'count y'); assert.equal(pt[1].size, 12); assert.equal(pt[1].opacity, 0.8);
        outlineStart(paths(panel)[0].d, px + 8, top, px + PW - 8, `${slug} ${side} outline`);
        if (!m.placed[side].length) {
            const none = marks.find(i => texts(i)[0]?.text === 'None written' && i.bounds.x === px + PAD);
            assert.ok(none, `${slug} none written ${side}`); same(none.bounds, {x: px + PAD, y: top + HEAD, width: FW, height: MIN_FORCE}, 'none box'); near(texts(none)[0].x, px + PW / 2, 'none x'); near(texts(none)[0].y, top + HEAD + 27, 'none y');
            continue;
        }
        m.placed[side].forEach((f, i) => {
            const it = item(scene, f.id); assert.ok(it, f.id); same(it.bounds, f.bounds, `${slug} ${f.id} bounds`);
            const tx = texts(it), b = f.bounds, x0 = b.x + EPAD; let k = 0, c = b.y + EPAD;
            if (f.score) {
                assert.equal(tx[k].text, `${f.score}/5`); near(tx[k].x, x0 + f.badge / 2, 'badge x'); near(tx[k].y, c + 12, 'badge y'); assert.equal(tx[k].size, 10); assert.equal(tx[k].weight, 700); assert.equal(tx[k].anchor, 'middle'); k++;
                const outline = paths(it).find(p => /^M[\d.]+,[\d.]+H[\d.]+Q/.test(p.d) && Math.abs(+/^M([\d.]+),/.exec(p.d)[1] - (x0 + 8)) < 0.011 && Math.abs(+/^M[\d.]+,([\d.]+)H/.exec(p.d)[1] - c) < 0.011); assert.ok(outline, `${slug} ${f.id} badge outline`);
                outlineStart(outline.d, x0 + 8, c, x0 + f.badge - 8, `${slug} ${f.id} badge outline`);
                c += BADGE_H + 4;
            } else assert.ok(!tx.some(r => /^\d\/5$/.test(r.text)), `${slug} ${f.id} has no badge`);
            f.titleLines.forEach((l, j) => { assert.equal(tx[k].text, l); near(tx[k].x, x0, 'title x'); near(tx[k].y, c + 13 + LINE * j, 'title y'); assert.equal(tx[k].size, 13); k++; });
            c += LINE * f.titleLines.length;
            if (f.noteLines.length) { f.noteLines.forEach((l, j) => { assert.equal(tx[k].text, l); near(tx[k].x, x0, 'note x'); near(tx[k].y, c + 4 + 11 + SMALL * j, 'note y'); assert.equal(tx[k].size, 11); assert.equal(tx[k].opacity, 0.7); k++; }); c += 4 + SMALL * f.noteLines.length; }
            if (f.evidenceLines.length) { f.evidenceLines.forEach((l, j) => { assert.equal(tx[k].text, l); near(tx[k].x, x0, 'evidence x'); near(tx[k].y, c + 4 + 11 + SMALL * j, 'evidence y'); assert.equal(tx[k].size, 11); assert.equal(tx[k].weight, 600); assert.equal(tx[k].opacity, 0.85); k++; }); c += 4 + SMALL * f.evidenceLines.length; }
            assert.equal(tx.length, k, `${slug} ${f.id} text count`);
            assert.equal(Math.max(MIN_FORCE, c + EPAD - b.y), f.height, `${slug} ${f.id} height`);
            // The arrow: horizontal, at the middle of the force box, into the centre box, with the weight of the score.
            const w = WEIGHTS[f.score ?? 1], hl = 6 + 2 * w, hh = 3 + w, y = b.y + b.height / 2, dir = side === 'driving' ? 1 : -1, sx = side === 'driving' ? b.x + b.width : b.x, ex = side === 'driving' ? cx : cx + CW;
            const arrow = marks.find(a => a.bounds.height === 2 * hh && Math.abs(a.bounds.y - (y - hh)) < 0.011 && Math.abs(a.bounds.x - Math.min(sx, ex)) < 0.011);
            assert.ok(arrow, `${slug} ${f.id} arrow`); same(arrow.bounds, {x: Math.min(sx, ex), y: y - hh, width: Math.abs(ex - sx), height: 2 * hh}, `${slug} ${f.id} arrow bounds`);
            const [shaft, head] = paths(arrow); assert.equal(shaft.d, `M${sx},${y}L${ex - dir * hl},${y}`, `${slug} ${f.id} shaft`); assert.equal(shaft.paint['stroke-width'], w, `${slug} ${f.id} weight`);
            assert.equal(head.d, `M${ex},${y}L${ex - dir * hl},${y - hh}L${ex - dir * hl},${y + hh}Z`, `${slug} ${f.id} head`);
        });
    }
    return m;
}

const base = () => ({
    driving: [{id: 'd1', title: 'Many shoppers come to town on Sundays', score: 4, evidence: 'Footfall count, last six Sundays', note: 'Market day brings visitors'}, {id: 'd2', title: 'The shop across the road already opens', score: 3, evidence: 'Seen on their window sign'}, {id: 'd3', title: 'Regular customers keep asking for it', score: 5, evidence: 'Eleven requests in the suggestion box'}],
    restraining: [{id: 'r1', title: 'Staff want their Sundays free', score: 4, evidence: 'Survey of the team in October'}, {id: 'r2', title: 'Opening costs extra in wages', score: 2, evidence: 'Rota drawn up by the manager', note: 'More than on a weekday'}]});
const OPTIONS = {change: 'Open the shop on Sundays', goal: 'Raise monthly sales by one tenth'};

test('the worked example of the chapter: centre box, two panels, five forces and five arrows', () => {
    const m = compare('force-full', base(), OPTIONS);
    assert.deepEqual(m.placed.driving.map(p => p.height), [124, 92, 106]); assert.deepEqual(m.placed.restraining.map(p => p.height), [89, 107]);
    assert.deepEqual([m.need('driving'), m.need('restraining'), m.contentH, m.H], [410, 272, 98, 410]);
});
test('the five line weights: scores 1 to 5 are drawn with the fixed table; a force with no score has the weight of score 1 and no badge', () => {
    const sides = {driving: [1, 2, 3, 4, 5].map(n => ({id: 'd' + n, title: 'Force scored ' + n, score: n, evidence: 'Written down'})), restraining: [{id: 'r1', title: 'A force with no score', evidence: 'Written down'}]};
    const m = compare('force-weights', sides, {change: 'Open the shop on Sundays'});
    assert.deepEqual(m.placed.driving.map(p => WEIGHTS[p.score]), [1.5, 2.5, 4, 5.5, 7]); assert.equal(m.placed.restraining[0].score, undefined);
});
test('forces with no scores: thin arrows, no badges; mixed scored and unscored forces draw as written', () => {
    compare('force-unscored', {driving: [{id: 'd1', title: 'Many shoppers come to town', evidence: 'Footfall count'}, {id: 'd2', title: 'A rival already opens', evidence: 'Window sign'}], restraining: [{id: 'r1', title: 'Staff want Sundays free', evidence: 'Survey'}, {id: 'r2', title: 'Extra wages', evidence: 'Rota'}]}, OPTIONS);
    const s = base(); delete s.driving[1].score; compare('force-mixed', s, OPTIONS);
});
test('an uneven count: three driving forces and one restraining force; the centre box and both panels take the height of the taller stack', () => {
    const s = base(); s.restraining = [s.restraining[0]]; const m = compare('force-uneven', s, OPTIONS);
    assert.equal(m.H, m.need('driving')); assert.ok(m.need('restraining') < m.H);
});
test('warnings and errors do not change the drawing: no evidence, a score of 6, a score of 2.5, no change, an empty side', () => {
    const e = base(); delete e.driving[1].evidence; compare('force-no-evidence', e, OPTIONS);
    const six = base(); six.driving[2].score = 6; const m6 = compare('force-score-six', six, OPTIONS); assert.equal(m6.placed.driving[2].score, undefined);
    const dec = base(); dec.restraining[1].score = 2.5; const md = compare('force-score-decimal', dec, OPTIONS); assert.equal(md.placed.restraining[1].score, undefined);
    const none = compare('force-no-change', base(), {}); assert.deepEqual(none.changeLines, ['No change written']);
    const empty = base(); empty.restraining = []; const me = compare('force-empty', {driving: empty.driving.slice(0, 2), restraining: []}, OPTIONS); assert.equal(me.placed.restraining.length, 0);
});
test('a container with no side leaves its side empty and is listed under the picture; a second container for a side is drawn together; an unknown side and a force in no side are listed', () => {
    const s = base(); const noSide = {driving: s.driving, restraining: []};
    const m = compare('force-no-side', noSide, OPTIONS), scene = load('force-no-side');
    assert.equal(texts(item(scene, 'r1'))[0].text, 'Staff want their Sundays free (no side)'); near(texts(item(scene, 'r1'))[0].y, m.bottom + 28, 'r1 y');
    assert.ok(scene.items.some(i => texts(i)[0]?.text === 'Side (no side set)' && Math.abs(texts(i)[0].y - (m.bottom + 28 + 22 * 2)) < 0.011));
    const dup = base(); dup.driving.push({id: 'd4', title: 'Online orders ask for Sunday delivery', score: 2, evidence: 'Orders page'}); compare('force-duplicate-side', dup, OPTIONS);
    assert.ok(load('force-duplicate-side').items.some(i => texts(i)[0]?.text === 'driving (a second driving)'));
    const mu = compare('force-unknown-side', base(), OPTIONS); assert.ok(load('force-unknown-side').items.some(i => texts(i)[0]?.text === 'against (not a side)' && Math.abs(texts(i)[0].y - (mu.bottom + 28 + 22)) < 0.011));
    const mp = compare('force-unplaced', base(), OPTIONS), loose = item(load('force-unplaced'), 'x1');
    assert.equal(loose.bounds.y, mp.bottom + 28 - 14); assert.equal(texts(loose)[0].text, 'Loose force (no side)');
});
test('the goal is drawn under the change; long titles, notes and evidence wrap; a note stands to the right', () => {
    const g = compare('force-goal', base(), {change: 'Open the shop on Sundays', goal: 'Raise monthly sales by one tenth without losing any of the weekday regulars'}); assert.ok(g.goalLines.length >= 3);
    const l = compare('force-long-titles', {driving: [{id: 'd1', title: 'Customers in the north and east of the town have asked for Sunday opening every week since the market moved to Sundays in September', score: 4, note: 'From the suggestion box kept by the counter staff since the first of September', evidence: 'The suggestion box log, kept by the shop manager and checked by the owner each Monday morning'}], restraining: [{id: 'r1', title: 'Staff', score: 2, evidence: 'Survey'}]}, {change: 'Open the shop on Sundays throughout the whole of the winter season and the spring holidays'});
    assert.ok(l.placed.driving[0].titleLines.length >= 3); assert.equal(l.H, l.need('driving'));
    compare('force-note', base(), OPTIONS); const n = item(load('force-note'), 'n1'); assert.equal(n.bounds.x, 20 + TOTAL_W + 24); assert.equal(n.bounds.y, 64);
});
test('the dark case draws the same places and shapes as the light one; only colours follow the theme', () => { compare('force-dark', base(), OPTIONS); });
test('the numbers quoted in the chapter, one by one', () => {
    const full = load('force-full'), m = model(base(), OPTIONS);
    const d1 = item(full, 'd1'), d3 = item(full, 'd3'), r2 = item(full, 'r2'), centre = full.items.find(i => texts(i)[0]?.text === 'Change being considered');
    same(centre.bounds, {x: 380, y: 64, width: 200, height: 410}, 'centre box');
    assert.deepEqual(texts(centre).map(t => [t.text, t.x, t.y]), [['Change being considered', 480, 231], ['Open the shop on', 480, 255], ['Sundays', 480, 275], ['Goal: Raise monthly sales', 480, 300], ['by one tenth', 480, 315]]);
    assert.equal(estimate('Open the shop on', 15).toFixed(2), '152.75'); assert.equal(estimate('Open the shop on Sundays', 15).toFixed(2), '227.00'); assert.equal(estimate('Goal: Raise monthly sales', 12).toFixed(2), '179.00'); assert.equal(estimate('Goal: Raise monthly sales by', 12).toFixed(2), '199.40');
    same(item(full, 's1').bounds, {x: 20, y: 64, width: 280, height: 410}, 'driving panel'); same(item(full, 's2').bounds, {x: 660, y: 64, width: 280, height: 410}, 'restraining panel');
    assert.deepEqual(texts(item(full, 's1')).map(t => [t.text, t.x, t.y]), [['Driving forces', 30, 91], ['3 forces', 30, 108]]); assert.deepEqual(texts(item(full, 's2')).map(t => [t.text, t.x, t.y]), [['Restraining forces', 670, 91], ['2 forces', 670, 108]]);
    same(d1.bounds, {x: 30, y: 118, width: 260, height: 124}, 'first driving force');
    assert.equal(estimate('Many shoppers come to town', 13).toFixed(2), '217.95'); assert.equal(estimate('Many shoppers come to town on', 13).toFixed(2), '240.05');
    assert.equal(estimate('Evidence: Footfall count, last six', 11).toFixed(2), '220.85'); assert.equal(estimate('Evidence: Footfall count, last six Sundays', 11).toFixed(2), '275.30'); assert.equal(estimate('4/5', 10) + 10, 37.5);
    assert.deepEqual(texts(d1).map(t => [t.text, t.x, t.y]), [['4/5', 58.75, 140], ['Many shoppers come to town', 40, 161], ['on Sundays', 40, 178], ['Market day brings visitors', 40, 197], ['Evidence: Footfall count, last six', 40, 215], ['Sundays', 40, 229]]);
    same(item(full, 'd2').bounds, {x: 30, y: 254, width: 260, height: 92}, 'second driving force'); same(d3.bounds, {x: 30, y: 358, width: 260, height: 106}, 'third driving force'); same(item(full, 'r1').bounds, {x: 670, y: 118, width: 260, height: 89}, 'first restraining force'); same(r2.bounds, {x: 670, y: 219, width: 260, height: 107}, 'second restraining force');
    const arrow = (x, y, h) => full.items.find(i => i.target === 'view' && i.bounds.x === x && Math.abs(i.bounds.y - y) < 0.011 && i.bounds.height === h);
    assert.deepEqual(paths(arrow(290, 171.5, 17)).map(p => p.d), ['M290,180L363,180', 'M380,180L363,171.5L363,188.5Z']); assert.equal(paths(arrow(290, 171.5, 17))[0].paint['stroke-width'], 5.5);
    assert.deepEqual(paths(arrow(290, 401, 20)).map(p => p.d), ['M290,411L360,411', 'M380,411L360,401L360,421Z']); assert.equal(paths(arrow(290, 401, 20))[0].paint['stroke-width'], 7);
    assert.deepEqual(paths(arrow(580, 267, 11)).map(p => p.d), ['M670,272.5L591,272.5', 'M580,272.5L591,267L591,278Z']); assert.equal(paths(arrow(580, 267, 11))[0].paint['stroke-width'], 2.5);
    assert.equal(model(base(), OPTIONS).H, 410); assert.equal(model({driving: [], restraining: []}, {}).H, 120);
});
