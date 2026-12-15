import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

// Recomputes the worked examples of standard/presentation/rendering-pdca.md. The model is written from the chapter, not from the code:
// it places the four stage boxes, the entries inside them, the chips and pills and the four arrows by the chapter's numbers and compares
// them with the committed scenes.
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
const W = 320, GAP_X = 80, GAP_Y = 70, PAD = 12, HEAD = 44, ENTRY_GAP = 8, EPAD = 10, LINE = 17, SMALL = 14, MIN_ENTRY = 36, MIN_ROW = 120, CHIP_H = 18, ROW_GAP = 6, left = 20, top = 64;
const ENTRY_W = W - 2 * PAD, LIMIT = ENTRY_W - 2 * EPAD;
const ORDER = ['plan', 'do', 'check', 'act'];
const chip = word => estimate(word, 11) + 12;
const figureText = e => {
    const parts = [e.target !== undefined ? 'Target ' + e.target : '', e.observed !== undefined ? (e.target !== undefined ? 'observed ' : 'Observed ') + e.observed : ''].filter(Boolean);
    return parts.length ? parts.join(', ') + (e.direction === 'lower' ? ' (lower is better)' : '') : '';
};
const verdict = e => e.target !== undefined && e.observed !== undefined ? ((e.direction === 'lower' ? e.observed <= e.target : e.observed >= e.target) ? 'met' : 'not met') : undefined;
// Sections 4 and 5: the places. `stages` is {stage: [{id, title, note, measure, target, observed, direction, decision}]} in the order written.
function model(stages, variant = 'pdca') {
    const placed = Object.fromEntries(ORDER.map(stage => [stage, (stages[stage] ?? []).map(e => {
        const titleLines = wrap(e.title, LIMIT, 13), noteLines = e.note ? wrap(e.note, LIMIT, 11) : [], measureLines = stage === 'check' && e.measure ? wrap(e.measure, LIMIT, 11) : [];
        const figures = stage === 'check' ? figureText(e) : '', mark = stage === 'check' ? verdict(e) : undefined, pill = stage === 'act' && e.decision ? e.decision : undefined;
        const figureLines = figures ? wrap(figures, LIMIT - (mark ? chip(mark) + 8 : 0), 11) : [];
        let c = EPAD + LINE * titleLines.length;
        if (noteLines.length) c += 4 + SMALL * noteLines.length;
        if (measureLines.length) c += 4 + SMALL * measureLines.length;
        if (figureLines.length) c += ROW_GAP + Math.max(CHIP_H, SMALL * figureLines.length + 4);
        if (pill) c += ROW_GAP + CHIP_H;
        return {...e, titleLines, noteLines, measureLines, figureLines, mark, pill, height: Math.max(MIN_ENTRY, c + EPAD)};
    })]));
    const natural = stage => HEAD + (placed[stage].length ? placed[stage].reduce((s, p) => s + p.height, 0) + ENTRY_GAP * (placed[stage].length - 1) : MIN_ENTRY) + PAD;
    const row1 = Math.max(MIN_ROW, natural('plan'), natural('do')), row2 = Math.max(MIN_ROW, natural('check'), natural('act'));
    const xL = left, xR = left + W + GAP_X, yTop = top, yBottom = top + row1 + GAP_Y;
    const spot = {plan: {x: xL, y: yTop, height: row1, n: 1}, do: {x: xR, y: yTop, height: row1, n: 2}, check: {x: xR, y: yBottom, height: row2, n: 3}, act: {x: xL, y: yBottom, height: row2, n: 4}};
    for (const stage of ORDER) { let y = spot[stage].y + HEAD; for (const p of placed[stage]) { p.bounds = {x: spot[stage].x + PAD, y, width: ENTRY_W, height: p.height}; y += p.height + ENTRY_GAP; } }
    return {placed, spot, row1, row2, xL, xR, yTop, yBottom, bottom: yBottom + row2, variant};
}
const TITLES = variant => ({plan: 'Plan', do: 'Do', check: variant === 'pdsa' ? 'Study' : 'Check', act: 'Act'});

function compare(slug, stages, variant = 'pdca', {unplaced = 0} = {}) {
    const scene = load(slug), m = model(stages, variant), marks = scene.items.filter(i => i.target === 'view' && i.layer === 'content'), titles = TITLES(variant);
    for (const stage of ORDER) {
        const s = m.spot[stage], box = scene.items.find(i => i.layer === 'content' && texts(i)[0]?.text === String(s.n) && i.bounds.x === s.x && i.bounds.y === s.y);
        assert.ok(box, `${slug} stage ${stage}`);
        same(box.bounds, {x: s.x, y: s.y, width: W, height: s.height}, `${slug} ${stage} box`);
        const t = texts(box); assert.equal(t.length, 2, `${slug} ${stage} texts`);
        near(t[0].x, s.x + 24, 'number x'); near(t[0].y, s.y + 27, 'number y'); assert.equal(t[0].size, 13); assert.equal(t[0].weight, 700); assert.equal(t[0].anchor, 'middle');
        assert.equal(t[1].text, titles[stage]); near(t[1].x, s.x + 46, 'title x'); near(t[1].y, s.y + 28, 'title y'); assert.equal(t[1].size, 16); assert.equal(t[1].weight, 600);
        const ring = box.primitives.find(p => p.kind === 'ellipse'); same(ring.bounds, {x: s.x + 12, y: s.y + 10, width: 24, height: 24}, 'number ring');
        if (!m.placed[stage].length) {
            const none = marks.find(i => texts(i)[0]?.text === 'None written' && i.bounds.x === s.x + PAD && i.bounds.y === s.y + HEAD);
            assert.ok(none, `${slug} none written in ${stage}`);
            same(none.bounds, {x: s.x + PAD, y: s.y + HEAD, width: ENTRY_W, height: MIN_ENTRY}, 'none box'); near(texts(none)[0].x, s.x + W / 2, 'none x'); near(texts(none)[0].y, s.y + HEAD + 23, 'none y');
            continue;
        }
        for (const e of m.placed[stage]) {
            const it = item(scene, e.id); assert.ok(it, e.id);
            same(it.bounds, e.bounds, `${slug} ${e.id} bounds`);
            const tx = texts(it), b = e.bounds, x0 = b.x + EPAD; let k = 0, c = b.y + EPAD;
            e.titleLines.forEach((l, i) => { assert.equal(tx[k].text, l); near(tx[k].x, x0, 'title x'); near(tx[k].y, c + 13 + LINE * i, 'title y'); assert.equal(tx[k].size, 13); k++; });
            c += LINE * e.titleLines.length;
            if (e.noteLines.length) { e.noteLines.forEach((l, i) => { assert.equal(tx[k].text, l); near(tx[k].y, c + 4 + 11 + SMALL * i, 'note y'); assert.equal(tx[k].size, 11); assert.equal(tx[k].opacity, 0.7); k++; }); c += 4 + SMALL * e.noteLines.length; }
            if (e.measureLines.length) { e.measureLines.forEach((l, i) => { assert.equal(tx[k].text, l); near(tx[k].y, c + 4 + 11 + SMALL * i, 'measure y'); assert.equal(tx[k].weight, 600); assert.equal(tx[k].opacity, 0.85); k++; }); c += 4 + SMALL * e.measureLines.length; }
            if (e.figureLines.length) {
                const fy = c + ROW_GAP, cw = e.mark ? chip(e.mark) : 0;
                if (e.mark) {
                    assert.equal(tx[k].text, e.mark); near(tx[k].x, x0 + cw / 2, 'chip x'); near(tx[k].y, fy + 13, 'chip y'); assert.equal(tx[k].weight, 700); assert.equal(tx[k].anchor, 'middle'); k++;
                    const pill = paths(it).find(p => /^M[\d.]+,[\d.]+H[\d.]+Q/.test(p.d) && Math.abs(+/^M([\d.]+),/.exec(p.d)[1] - (x0 + 9)) < 0.011 && Math.abs(+/^M[\d.]+,([\d.]+)H/.exec(p.d)[1] - fy) < 0.011); assert.ok(pill, 'chip outline'); assert.equal(pill.paint.stroke, e.mark === 'met' ? '#15803d' : '#b91c1c'); if (slug !== 'pdca-dark') assert.equal(pill.paint.fill, e.mark === 'met' ? '#dcfce7' : '#fef2f2');
                    outlineStart(pill.d, x0 + 9, fy, x0 + cw - 9, `${slug} ${e.id} chip outline`);
                }
                e.figureLines.forEach((l, i) => { assert.equal(tx[k].text, l); near(tx[k].x, x0 + (e.mark ? cw + 8 : 0), 'figure x'); near(tx[k].y, fy + 13 + SMALL * i, 'figure y'); assert.equal(tx[k].size, 11); assert.equal(tx[k].opacity, 0.85); k++; });
                c = fy + Math.max(CHIP_H, SMALL * e.figureLines.length + 4);
            }
            if (e.pill) {
                const fy = c + ROW_GAP, cw = chip(e.pill);
                assert.equal(tx[k].text, e.pill); near(tx[k].x, x0 + cw / 2, 'pill x'); near(tx[k].y, fy + 13, 'pill y'); assert.equal(tx[k].weight, 700); k++;
                const outline = paths(it).find(p => /^M[\d.]+,[\d.]+H[\d.]+Q/.test(p.d) && Math.abs(+/^M([\d.]+),/.exec(p.d)[1] - (x0 + 9)) < 0.011 && Math.abs(+/^M[\d.]+,([\d.]+)H/.exec(p.d)[1] - fy) < 0.011); assert.ok(outline, 'pill outline'); outlineStart(outline.d, x0 + 9, fy, x0 + cw - 9, `${slug} ${e.id} pill outline`);
                assert.equal(outline.paint['stroke-dasharray'], ['adopt', 'adapt', 'abandon'].includes(e.pill) ? undefined : '4 3');
                c = fy + CHIP_H;
            }
            assert.equal(tx.length, k, `${slug} ${e.id} text count`);
            assert.equal(Math.max(MIN_ENTRY, c + EPAD - b.y), e.height, `${slug} ${e.id} entry height`);
        }
    }
    // The four arrows: a line to the base of the head, and a filled triangle 10 long and 10 wide with its tip on the edge of the next box.
    const arrow = (suffix, a, z, dash) => {
        const dx0 = Math.sign(z[0] - a[0]), dy0 = Math.sign(z[1] - a[1]), stemD = `M${a[0]},${a[1]}L${z[0] - dx0 * 10},${z[1] - dy0 * 10}`;
        const it = marks.find(i => paths(i)[0]?.d === stemD);
        assert.ok(it, `${slug} arrow ${suffix}: ${stemD}`);
        const dx = Math.sign(z[0] - a[0]), dy = Math.sign(z[1] - a[1]), base = [z[0] - dx * 10, z[1] - dy * 10];
        const [stem, head] = paths(it);
        assert.equal(stem.d, `M${a[0]},${a[1]}L${base[0]},${base[1]}`, `${slug} ${suffix} stem`); assert.equal(stem.paint['stroke-dasharray'], dash, `${slug} ${suffix} dash`); assert.equal(stem.paint.stroke, '#64748b'); assert.equal(stem.paint['stroke-width'], 2);
        const wings = dx ? [[base[0], z[1] - 5], [base[0], z[1] + 5]] : [[z[0] - 5, base[1]], [z[0] + 5, base[1]]];
        assert.equal(head.d, `M${z[0]},${z[1]}L${wings[0][0]},${wings[0][1]}L${wings[1][0]},${wings[1][1]}Z`, `${slug} ${suffix} head`); assert.equal(head.paint.fill, '#64748b');
        return it;
    };
    arrow('plan-do', [m.xL + W, m.yTop + m.row1 / 2], [m.xR, m.yTop + m.row1 / 2]);
    arrow('do-check', [m.xR + W / 2, m.yTop + m.row1], [m.xR + W / 2, m.yBottom]);
    arrow('check-act', [m.xR, m.yBottom + m.row2 / 2], [m.xL + W, m.yBottom + m.row2 / 2]);
    const back = arrow('act-plan', [m.xL + W / 2, m.yBottom], [m.xL + W / 2, m.yTop + m.row1], '6 4');
    const caption = texts(back)[0]; assert.equal(caption.text, 'next cycle'); near(caption.x, m.xL + W / 2 + 10, 'caption x'); near(caption.y, m.yTop + m.row1 + GAP_Y / 2 + 4, 'caption y'); assert.equal(caption.size, 12); assert.equal(caption.opacity, 0.8);
    return m;
}

const base = () => ({
    plan: [{id: 'p1', title: 'Can a second check-in desk cut the morning wait?', note: 'Today the wait is about 12 minutes'}, {id: 'p2', title: 'We expect the wait to fall below 8 minutes'}],
    do: [{id: 'd1', title: 'Opened a second desk from 8 to 10 am', note: 'Two weeks, same two people'}, {id: 'd2', title: 'Front staff wrote down each wait'}],
    check: [{id: 'c1', title: 'Average wait in the morning', measure: 'Minutes from arrival to being seen', target: 8, observed: 6.5, direction: 'lower'}, {id: 'c2', title: 'Patients who rated the visit good', measure: 'Share of ratings', target: 90, observed: 84}],
    act: [{id: 'a1', title: 'Keep the second desk in the mornings', decision: 'adapt', note: 'Add a sign for the new desk'}]});
const single = (check, act = {id: 'a1', title: 'Keep two shifts', decision: 'adopt'}) => ({plan: [{id: 'p1', title: 'Raise the share of on-time orders'}], do: [{id: 'd1', title: 'Packed orders in two shifts'}], check: [check], act: [act]});

test('the worked example of the chapter: a complete loop with a met mark, a not met mark and a decision', () => {
    const m = compare('pdca-full', base());
    // The numbers the chapter quotes.
    assert.deepEqual(m.placed.plan.map(p => p.height), [72, 54]);
    assert.deepEqual(m.placed.do.map(p => p.height), [72, 37]);
    assert.deepEqual(m.placed.check.map(p => p.height), [93, 79]);
    assert.deepEqual(m.placed.act.map(p => p.height), [96]);
    assert.equal(m.row1, 190); assert.equal(m.row2, 236); assert.equal(m.row1, 44 + 72 + 8 + 54 + 12); assert.equal(m.row2, 44 + 93 + 8 + 79 + 12);
    assert.equal(m.yBottom, 324); assert.equal(m.bottom, 560);
});
test('the PDSA variant changes only the title of the third stage', () => { compare('pdca-pdsa', base(), 'pdsa'); });
test('a Check entry is met when observed reaches target (higher), not met when it falls short', () => {
    compare('pdca-met', single({id: 'c1', title: 'On-time orders', measure: 'Percent shipped the same day', target: 80, observed: 92}));
    compare('pdca-not-met', single({id: 'c1', title: 'On-time orders', measure: 'Percent shipped the same day', target: 80, observed: 64}, {id: 'a1', title: 'Go back to one shift', decision: 'abandon'}));
    assert.equal(model(single({id: 'c1', title: 'x', target: 80, observed: 80})).placed.check[0].mark, 'met');
});
test('with direction lower, at or below the target is met, equal is met', () => {
    const m = compare('pdca-lower', {plan: [{id: 'p1', title: 'Cut the waiting time'}], do: [{id: 'd1', title: 'Opened a second desk'}], check: [{id: 'c1', title: 'Average wait', measure: 'Minutes', target: 8, observed: 6.5, direction: 'lower'}, {id: 'c2', title: 'Longest wait', measure: 'Minutes', target: 20, observed: 20, direction: 'lower'}, {id: 'c3', title: 'Complaints', measure: 'In two weeks', target: 2, observed: 3, direction: 'lower'}], act: [{id: 'a1', title: 'Keep the second desk', decision: 'adapt'}]});
    assert.deepEqual(m.placed.check.map(p => p.mark), ['met', 'met', 'not met']);
});
test('a target alone or an observed value alone shows its number and no mark; a number that is not a number is not drawn', () => {
    compare('pdca-target-only', {plan: [{id: 'p1', title: 'Cut the waiting time'}], do: [{id: 'd1', title: 'Opened a second desk'}], check: [{id: 'c1', title: 'Average wait', measure: 'Minutes', target: 8, direction: 'lower'}, {id: 'c2', title: 'Patients seen', observed: 140}], act: [{id: 'a1', title: 'Count the patients again'}]});
    compare('pdca-error-number', {plan: [{id: 'p1', title: 'Cut the waiting time'}], do: [{id: 'd1', title: 'Opened a second desk'}], check: [{id: 'c1', title: 'Average wait', measure: 'Minutes', target: 8, direction: 'lower'}], act: [{id: 'a1', title: 'Measure again'}]});
});
test('an empty stage shows None written; a stage whose container names no stage is drawn the same', () => {
    const b = base(); compare('pdca-empty-stage', {...b, do: []});
    compare('pdca-no-stage', {...b, do: []});
});
test('two containers for one stage are drawn together in the one stage', () => {
    const b = base(); compare('pdca-duplicate-stage', {...b, plan: [...b.plan, {id: 'p3', title: 'Ask the front desk team what slows them down'}]});
});
test('an entry in no stage is listed under the picture; a note stands to the right', () => {
    compare('pdca-unplaced', base());
    const m = model(base()), loose = item(load('pdca-unplaced'), 'x1');
    assert.equal(loose.bounds.y, m.bottom + 28 - 14); assert.equal(texts(loose)[0].text, 'Loose entry (no stage)'); near(texts(loose)[0].y, m.bottom + 28, 'loose y');
    compare('pdca-note', base()); assert.equal(item(load('pdca-note'), 'n1').bounds.x, 20 + 2 * 320 + 80 + 24); assert.equal(item(load('pdca-note'), 'n1').bounds.y, 64);
});
test('the three decision words and an unknown one are pills', () => {
    const b = base(), acts = [{id: 'a1', title: 'Keep the second desk in the mornings', decision: 'adopt'}, {id: 'a2', title: 'Move the second desk to the afternoon', decision: 'adapt'}, {id: 'a3', title: 'Close the second desk', decision: 'abandon'}];
    compare('pdca-decisions', {...b, act: acts});
    compare('pdca-decision-unknown', {...b, act: [{id: 'a1', title: 'Keep the second desk in the mornings', decision: 'maybe'}]});
});
test('long titles, notes and measures wrap and the rows grow', () => {
    compare('pdca-long-titles', {
        plan: [{id: 'p1', title: 'Can a second check-in desk, staffed by the same two people, cut the morning wait for patients who arrive without an appointment?', note: 'Today the wait is about twelve minutes and the queue reaches the door'}],
        do: [{id: 'd1', title: 'Opened a second check-in desk between eight and ten in the morning for two weeks and wrote down every wait'}],
        check: [{id: 'c1', title: 'Average wait in the morning for patients who arrive without an appointment', measure: 'Minutes from arrival at the front door to being seen by a member of the clinic staff', target: 8, observed: 6.5, direction: 'lower'}],
        act: [{id: 'a1', title: 'Keep the second check-in desk open in the mornings and add a sign that says which desk to use', decision: 'adapt', note: 'Review again after the winter holidays'}]});
});
test('the dark case draws the same places and shapes as the light one; only colours follow the theme', () => { compare('pdca-dark', base()); });
test('the numbers quoted in the chapter, one by one', () => {
    const full = load('pdca-full'), p1 = item(full, 'p1'), c1 = item(full, 'c1');
    same(p1.bounds, {x: 32, y: 108, width: 296, height: 72}, 'first plan entry');
    assert.deepEqual(texts(p1).map(t => [t.text, t.x, t.y]), [['Can a second check-in desk cut the', 42, 131], ['morning wait?', 42, 148], ['Today the wait is about 12 minutes', 42, 167]]);
    assert.equal(estimate('Can a second check-in desk cut the', 13).toFixed(2), '272.55'); assert.equal(estimate('Can a second check-in desk cut the morning', 13).toFixed(2), '333.65');
    same(c1.bounds, {x: 432, y: 368, width: 296, height: 93}, 'first check entry');
    assert.equal(chip('met').toFixed(2), '41.45'); assert.equal(chip('not met').toFixed(2), '67.30'); assert.equal(chip('adapt').toFixed(2), '55.75');
    assert.deepEqual(texts(c1).map(t => t.text), ['Average wait in the morning', 'Minutes from arrival to being seen', 'met', 'Target 8, observed 6.5 (lower is', 'better)']);
    [[442, 391], [442, 410], [462.725, 432], [491.45, 432], [491.45, 446]].forEach(([x, y], i) => { near(texts(c1)[i].x, x, 'c1 x ' + i); near(texts(c1)[i].y, y, 'c1 y ' + i); });
    assert.equal(estimate('Target 8, observed 6.5 (lower is', 11).toFixed(2), '212.05'); assert.equal(estimate('Target 8, observed 6.5 (lower is better)', 11).toFixed(2), '266.50');
    outlineStart(paths(c1).find(p => p.paint.fill === '#dcfce7').d, 451, 419, 474.45, 'met chip');
});
