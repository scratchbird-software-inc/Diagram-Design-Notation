import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

// Recomputes the worked examples of standard/presentation/rendering-dmaic.md. The model is written from the chapter, not from the code:
// it places the five chevrons, the columns, the entries inside them, the badges and the gate markers by the chapter's numbers and compares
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
const COL = 220, GAP = 96, CHEV_H = 56, TIP = 20, COL_GAP = 10, PAD = 8, ENTRY_GAP = 8, EPAD = 10, LINE = 17, SMALL = 14, MIN_ENTRY = 36, MIN_COL = 120, BADGE_H = 16, ROW_GAP = 6, GATE_R = 11, left = 20, top = 64;
const ENTRY_W = COL - 2 * PAD, LIMIT = ENTRY_W - 2 * EPAD, GATE_LIMIT = GAP - 8, colTop = top + CHEV_H + COL_GAP, STEP = COL + GAP;
const ORDER = ['define', 'measure', 'analyze', 'improve', 'control'];
const TITLES = {define: 'Define', measure: 'Measure', analyze: 'Analyze', improve: 'Improve', control: 'Control'};
const badge = word => estimate(word, 10) + 10;
// The text of a measure entry, from section 4. Numbers are written as the shortest decimal (String).
const figureText = e => {
    if (e.kind !== 'measure') return '';
    const text = e.baseline !== undefined && e.target !== undefined ? `${e.baseline} -> ${e.target}` : e.baseline !== undefined ? `Baseline ${e.baseline}` : e.target !== undefined ? `Target ${e.target}` : '';
    return text && e.unit ? `${text} ${e.unit}` : text;
};
// Sections 3 to 5: the places. `phases` is {phase: [{id, title, kind, note, baseline, target, unit}]} in the order written; `gates` is {phase: {gate, note}} for the first four.
function model(phases, gates = {}) {
    const placed = Object.fromEntries(ORDER.map(phase => [phase, (phases[phase] ?? []).map(e => {
        const titleLines = wrap(e.title, LIMIT, 13), noteLines = e.note ? wrap(e.note, LIMIT, 11) : [], figures = figureText(e), figureLines = figures ? wrap(figures, LIMIT, 12) : [];
        let c = EPAD;
        if (e.kind) c += BADGE_H + 4;
        c += LINE * titleLines.length;
        if (noteLines.length) c += 4 + SMALL * noteLines.length;
        if (figureLines.length) c += ROW_GAP + SMALL * figureLines.length + 4;
        return {...e, titleLines, noteLines, figureLines, badge: e.kind ? badge(e.kind) : 0, height: Math.max(MIN_ENTRY, c + EPAD)};
    })]));
    const natural = phase => PAD + (placed[phase].length ? placed[phase].reduce((s, p) => s + p.height, 0) + ENTRY_GAP * (placed[phase].length - 1) : MIN_ENTRY) + PAD;
    const colH = Math.max(MIN_COL, ...ORDER.map(natural));
    const spot = Object.fromEntries(ORDER.map((phase, i) => [phase, {x: left + i * STEP, n: i + 1}]));
    for (const phase of ORDER) { let y = colTop + PAD; for (const p of placed[phase]) { p.bounds = {x: spot[phase].x + PAD, y, width: ENTRY_W, height: p.height}; y += p.height + ENTRY_GAP; } }
    let bottom = colTop + colH;
    const gateList = ORDER.slice(0, 4).map((phase, i) => {
        const g = gates[phase] ?? {gate: 'open', note: ''}, cx = spot[phase].x + COL + GAP / 2, my = top + CHEV_H / 2, noteLines = g.note ? wrap(g.note, GATE_LIMIT, 11) : [];
        const gateBottom = noteLines.length ? my + 41 + SMALL * (noteLines.length - 1) + 4 : my + 30;
        bottom = Math.max(bottom, gateBottom);
        return {phase, passed: g.gate === 'passed', cx, my, noteLines, gateBottom, bounds: {x: spot[phase].x + COL, y: top, width: GAP, height: gateBottom - top}};
    });
    return {placed, spot, colH, gates: gateList, bottom};
}

function compare(slug, phases, gates = {}) {
    const scene = load(slug), m = model(phases, gates), marks = scene.items.filter(i => i.target === 'view' && i.layer === 'content');
    for (const phase of ORDER) {
        const s = m.spot[phase], x = s.x, chevron = scene.items.find(i => i.layer === 'content' && texts(i)[0]?.text === TITLES[phase] && i.bounds.x === x && i.bounds.y === top);
        assert.ok(chevron, `${slug} phase ${phase}`);
        same(chevron.bounds, {x, y: top, width: COL, height: colTop + m.colH - top}, `${slug} ${phase} bounds`);
        const t = texts(chevron); assert.equal(t.length, 1, `${slug} ${phase} texts`);
        near(t[0].x, x + (COL - TIP) / 2, 'title x'); near(t[0].y, top + CHEV_H / 2 + 6, 'title y'); assert.equal(t[0].size, 16); assert.equal(t[0].weight, 600); assert.equal(t[0].anchor, 'middle');
        const [shape, column] = paths(chevron);
        assert.equal(shape.d, `M${x},${top}L${x + COL - TIP},${top}L${x + COL},${top + CHEV_H / 2}L${x + COL - TIP},${top + CHEV_H}L${x},${top + CHEV_H}Z`, `${slug} ${phase} chevron`);
        outlineStart(column.d, x + 8, colTop, x + COL - 8, `${slug} ${phase} column`);
        if (!m.placed[phase].length) {
            const none = marks.find(i => texts(i)[0]?.text === 'None written' && i.bounds.x === x + PAD && i.bounds.y === colTop + PAD);
            assert.ok(none, `${slug} none written in ${phase}`);
            same(none.bounds, {x: x + PAD, y: colTop + PAD, width: ENTRY_W, height: MIN_ENTRY}, 'none box'); near(texts(none)[0].x, x + COL / 2, 'none x'); near(texts(none)[0].y, colTop + PAD + 23, 'none y');
            continue;
        }
        for (const e of m.placed[phase]) {
            const it = item(scene, e.id); assert.ok(it, e.id);
            same(it.bounds, e.bounds, `${slug} ${e.id} bounds`);
            const tx = texts(it), b = e.bounds, x0 = b.x + EPAD; let k = 0, c = b.y + EPAD;
            if (e.kind) {
                assert.equal(tx[k].text, e.kind); near(tx[k].x, x0 + e.badge / 2, 'badge x'); near(tx[k].y, c + 12, 'badge y'); assert.equal(tx[k].size, 10); assert.equal(tx[k].weight, 700); assert.equal(tx[k].anchor, 'middle'); k++;
                const outline = paths(it).find(p => /^M[\d.]+,[\d.]+H[\d.]+Q/.test(p.d) && Math.abs(+/^M([\d.]+),/.exec(p.d)[1] - (x0 + 8)) < 0.011 && Math.abs(+/^M[\d.]+,([\d.]+)H/.exec(p.d)[1] - c) < 0.011); assert.ok(outline, `${slug} ${e.id} badge outline`);
                outlineStart(outline.d, x0 + 8, c, x0 + e.badge - 8, `${slug} ${e.id} badge outline`);
                const ring = it.primitives.find(p => p.kind === 'ellipse');
                if (e.kind === 'evidence') { assert.ok(ring, `${slug} ${e.id} evidence mark`); same(ring.bounds, {x: x0 + e.badge + 6, y: c + 1, width: 10, height: 10}, 'evidence ring'); assert.ok(paths(it).some(p => p.d === `M${x0 + e.badge + 6 + 8.5},${c + 9.5}L${x0 + e.badge + 6 + 13},${c + 14}`), 'evidence handle'); } else assert.ok(!ring, `${slug} ${e.id} no evidence mark`);
                c += BADGE_H + 4;
            }
            e.titleLines.forEach((l, i) => { assert.equal(tx[k].text, l); near(tx[k].x, x0, 'title x'); near(tx[k].y, c + 13 + LINE * i, 'title y'); assert.equal(tx[k].size, 13); k++; });
            c += LINE * e.titleLines.length;
            if (e.noteLines.length) { e.noteLines.forEach((l, i) => { assert.equal(tx[k].text, l); near(tx[k].x, x0, 'note x'); near(tx[k].y, c + 4 + 11 + SMALL * i, 'note y'); assert.equal(tx[k].size, 11); assert.equal(tx[k].opacity, 0.7); k++; }); c += 4 + SMALL * e.noteLines.length; }
            if (e.figureLines.length) {
                const fy = c + ROW_GAP;
                e.figureLines.forEach((l, i) => { assert.equal(tx[k].text, l); near(tx[k].x, x0, 'figure x'); near(tx[k].y, fy + 13 + SMALL * i, 'figure y'); assert.equal(tx[k].size, 12); assert.equal(tx[k].weight, 600); assert.equal(tx[k].opacity, 0.9); k++; });
                c = fy + SMALL * e.figureLines.length + 4;
            }
            assert.equal(tx.length, k, `${slug} ${e.id} text count`);
            assert.equal(Math.max(MIN_ENTRY, c + EPAD - b.y), e.height, `${slug} ${e.id} entry height`);
        }
    }
    // The four gates, in the gap after each of the first four phases.
    for (const g of m.gates) {
        const it = marks.find(i => texts(i)[0]?.text === (g.passed ? 'passed' : 'open') && Math.abs(i.bounds.x - (g.cx - GAP / 2)) < 0.011);
        assert.ok(it, `${slug} gate after ${g.phase}`);
        same(it.bounds, g.bounds, `${slug} gate ${g.phase} bounds`);
        const ring = it.primitives.find(p => p.kind === 'ellipse'); same(ring.bounds, {x: g.cx - GATE_R, y: g.my - GATE_R, width: 2 * GATE_R, height: 2 * GATE_R}, `${slug} gate ${g.phase} circle`);
        if (slug !== 'dmaic-dark') { assert.equal(ring.paint.fill, g.passed ? '#15803d' : '#ffffff'); assert.equal(ring.paint.stroke, g.passed ? '#15803d' : '#64748b'); } assert.equal(ring.paint['stroke-width'], 2);
        const ticks = paths(it).map(p => p.d);
        assert.deepEqual(ticks, g.passed ? [`M${g.cx - 5},${g.my}L${g.cx - 1.5},${g.my + 4}`, `M${g.cx - 1.5},${g.my + 4}L${g.cx + 5},${g.my - 4}`] : [], `${slug} gate ${g.phase} tick`);
        const tx = texts(it); assert.equal(tx.length, 1 + g.noteLines.length, `${slug} gate ${g.phase} texts`);
        near(tx[0].x, g.cx, 'word x'); near(tx[0].y, g.my + 26, 'word y'); assert.equal(tx[0].size, 11); assert.equal(tx[0].weight, 700); assert.equal(tx[0].anchor, 'middle');
        g.noteLines.forEach((l, i) => { assert.equal(tx[1 + i].text, l); near(tx[1 + i].x, g.cx, 'gate note x'); near(tx[1 + i].y, g.my + 41 + SMALL * i, 'gate note y'); assert.equal(tx[1 + i].size, 11); assert.equal(tx[1 + i].opacity, 0.8); assert.equal(tx[1 + i].anchor, 'middle'); });
    }
    assert.equal(marks.filter(i => texts(i)[0]?.text === 'passed' || texts(i)[0]?.text === 'open').length, 4, `${slug} gates`);
    return m;
}

const base = () => ({
    define: [{id: 'd1', title: 'Project charter', kind: 'artifact', note: 'Goal: cut late deliveries by a third'}, {id: 'd2', title: 'Customer complaints', kind: 'evidence', note: 'Late arrivals are the top complaint'}],
    measure: [{id: 'm1', title: 'Average delay per delivery', kind: 'measure', baseline: 12.5, target: 8, unit: 'min'}, {id: 'm2', title: 'Two weeks of delivery logs', kind: 'evidence'}],
    analyze: [{id: 'a1', title: 'Delays grouped by loading dock', kind: 'analysis'}, {id: 'a2', title: 'Dock 3 holds most late loads', kind: 'evidence', note: 'Only one person loads it'}],
    improve: [{id: 'i1', title: 'Add a second loader at dock 3', kind: 'action'}, {id: 'i2', title: 'Delay during the pilot', kind: 'measure', baseline: 12.5, target: 8, unit: 'min'}],
    control: [{id: 'c1', title: 'Check late deliveries every week', kind: 'action'}, {id: 'c2', title: 'Control plan', kind: 'artifact'}]});
const baseGates = () => ({define: {gate: 'passed', note: 'Sponsor reviewed, 4 March'}, measure: {gate: 'passed', note: 'Data checked, 18 March'}, analyze: {gate: 'passed', note: 'Findings reviewed, 1 April'}});

test('the worked example of the chapter: five chevrons, three passed gates and one open gate, kinds, measures and evidence marks', () => {
    const m = compare('dmaic-full', base(), baseGates());
    assert.deepEqual(m.placed.define.map(p => p.height), [89, 89]);
    assert.deepEqual(m.placed.measure.map(p => p.height), [98, 74]);
    assert.deepEqual(m.placed.analyze.map(p => p.height), [74, 92]);
    assert.deepEqual(m.placed.improve.map(p => p.height), [74, 81]);
    assert.deepEqual(m.placed.control.map(p => p.height), [74, 57]);
    assert.equal(m.colH, 202); assert.equal(m.colH, 8 + 89 + 8 + 89 + 8); assert.equal(m.bottom, 332);
});
test('passed gates are filled ticks and open gates outlined circles, with the note under each', () => {
    compare('dmaic-gates', base(), {define: {gate: 'passed', note: 'Sponsor reviewed, 4 March'}, measure: {gate: 'open', note: 'Waiting for the second month of data'}, analyze: {gate: 'open', note: 'Findings reviewed, 1 April'}});
});
test('a passed gate after an open gate is drawn as written', () => { compare('dmaic-order', base(), {define: {gate: 'open', note: 'Charter not yet signed'}, measure: {gate: 'passed', note: 'Data checked, 18 March'}, analyze: {gate: 'passed', note: 'Findings reviewed, 1 April'}}); });
const small = (extra = {}) => ({define: [{id: 'd1', title: 'Cut the delay', ...(extra.d1 ?? {})}], measure: extra.measure ?? [], analyze: [{id: 'a1', title: 'Delays by dock'}], improve: [{id: 'i1', title: 'Add a loader'}], control: [{id: 'c1', title: 'Weekly check'}]});
test('a measure shows its numbers as written with the unit; one number shows its word; a unit alone and numbers on another kind are not drawn', () => {
    compare('dmaic-measure', small({measure: [{id: 'm1', title: 'Average delay per delivery', kind: 'measure', baseline: 12.5, target: 8, unit: 'min'}, {id: 'm2', title: 'Late deliveries a week', kind: 'measure', baseline: 40, target: 15}, {id: 'm3', title: 'Deliveries a day', kind: 'measure', baseline: 1200, target: 1200.5, unit: 'boxes'}]}));
    assert.equal(figureText({kind: 'measure', baseline: 12.5, target: 8, unit: 'min'}), '12.5 -> 8 min'); assert.equal(figureText({kind: 'measure', baseline: 1200, target: 1200.5, unit: 'boxes'}), '1200 -> 1200.5 boxes');
    compare('dmaic-measure-one', small({d1: {baseline: 3, target: 4}, measure: [{id: 'm1', title: 'Average delay', kind: 'measure', baseline: 12.5, unit: 'min'}, {id: 'm2', title: 'Complaints a month', kind: 'measure', target: 5}, {id: 'm3', title: 'Mood of the team', kind: 'measure', unit: 'points'}]}));
    assert.equal(figureText({kind: 'measure', baseline: 12.5, unit: 'min'}), 'Baseline 12.5 min'); assert.equal(figureText({kind: 'measure', target: 5}), 'Target 5'); assert.equal(figureText({kind: 'measure', unit: 'points'}), '');
});
test('a target that is not a number is not drawn', () => {
    const b = base(); b.measure[0] = {id: 'm1', title: 'Average delay per delivery', kind: 'measure', baseline: 12.5, unit: 'min'};
    compare('dmaic-error-number', b, baseGates());
});
test('an empty phase shows None written; a phase whose container names no phase is drawn the same', () => {
    const b = base(); compare('dmaic-empty-phase', {...b, analyze: []}, {...baseGates(), analyze: {gate: 'open'}});
    compare('dmaic-no-phase', {...b, improve: []}, baseGates());
});
test('two containers for one phase are drawn together in the one phase', () => {
    const b = base(); compare('dmaic-duplicate-phase', {...b, measure: [...b.measure, {id: 'm3', title: 'Late deliveries a week', kind: 'measure', baseline: 40, target: 15}]}, baseGates());
});
test('a passed gate on a phase with no evidence is drawn the same as any passed gate', () => {
    compare('dmaic-no-evidence', {...base(), define: [{id: 'd3', title: 'Cut late deliveries', kind: 'action'}]}, {...baseGates(), define: {gate: 'passed', note: 'Sponsor reviewed'}});
});
test('the five kinds are badges, evidence has a magnifier, an entry with no kind has none', () => {
    compare('dmaic-kinds', {define: [{id: 'k1', title: 'Project charter', kind: 'artifact'}, {id: 'k2', title: 'Average delay', kind: 'measure', baseline: 12.5, target: 8, unit: 'min'}, {id: 'k3', title: 'Delays by dock', kind: 'analysis'}, {id: 'k4', title: 'Add a second loader', kind: 'action'}, {id: 'k5', title: 'Delivery logs', kind: 'evidence', note: 'Two weeks'}, {id: 'k6', title: 'A thought with no kind'}],
        measure: [{id: 'm1', title: 'Collect delays'}], analyze: [{id: 'a1', title: 'Group delays'}], improve: [{id: 'i1', title: 'Add a loader'}], control: [{id: 'c1', title: 'Weekly check'}]});
});
test('an entry in no phase is listed under the picture; a note stands to the right', () => {
    const m = compare('dmaic-unplaced', base(), baseGates()), loose = item(load('dmaic-unplaced'), 'x1');
    assert.equal(loose.bounds.y, m.bottom + 28 - 14); assert.equal(texts(loose)[0].text, 'Loose entry (no phase)'); near(texts(loose)[0].y, m.bottom + 28, 'loose y');
    compare('dmaic-note', base(), baseGates()); assert.equal(item(load('dmaic-note'), 'n1').bounds.x, 20 + 4 * 316 + 220 + 24); assert.equal(item(load('dmaic-note'), 'n1').bounds.y, 64);
});
test('long titles, notes, measures and gate notes wrap and the columns grow', () => {
    const m = compare('dmaic-long-titles', {
        define: [{id: 'd1', title: 'Project charter agreed with the sponsor, the operations lead and the two dock supervisors before any data was collected', kind: 'artifact', note: 'Goal: cut late deliveries by a third before the winter holidays begin'}],
        measure: [{id: 'm1', title: 'Average delay per delivery measured from the moment a truck is ready to the moment it leaves the yard', kind: 'measure', baseline: 12.5, target: 8, unit: 'minutes per delivery, all docks together'}],
        analyze: [{id: 'a1', title: 'Delays grouped by loading dock, shift and day of the week'}], improve: [{id: 'i1', title: 'Add a second loader at dock 3'}], control: [{id: 'c1', title: 'Check late deliveries every week'}]},
        {define: {gate: 'passed', note: 'Reviewed by the sponsor and the operations lead on the fourth of March after the second meeting'}});
    assert.ok(m.gates[0].noteLines.length >= 5); assert.ok(m.colH > 120);
});
test('the dark case draws the same places and shapes as the light one; only colours follow the theme', () => { compare('dmaic-dark', base(), baseGates()); });
test('the numbers quoted in the chapter, one by one', () => {
    const full = load('dmaic-full'), d1 = item(full, 'd1'), m1 = item(full, 'm1');
    same(d1.bounds, {x: 28, y: 138, width: 204, height: 89}, 'first define entry');
    assert.deepEqual(texts(d1).map(t => [t.text, t.x, t.y]), [['artifact', 71.75, 160], ['Project charter', 38, 181], ['Goal: cut late deliveries by', 38, 200], ['a third', 38, 214]]);
    assert.equal(badge('artifact').toFixed(2), '67.50'); assert.equal(estimate('Goal: cut late deliveries by', 11).toFixed(2), '180.70'); assert.equal(estimate('Goal: cut late deliveries by a', 11).toFixed(2), '192.25');
    same(m1.bounds, {x: 344, y: 138, width: 204, height: 98}, 'measure entry');
    assert.deepEqual(texts(m1).map(t => [t.text, t.x, t.y]), [['measure', 385.75, 160], ['Average delay per', 354, 181], ['delivery', 354, 198], ['12.5 -> 8 min', 354, 221]]);
    assert.equal(estimate('Average delay per', 13).toFixed(2), '141.90'); assert.equal(estimate('Average delay per delivery', 13).toFixed(2), '208.20'); assert.equal(estimate('12.5 -> 8 min', 12).toFixed(2), '94.40');
    assert.equal(full.items.find(i => texts(i)[0]?.text === 'passed').bounds.x, 240); assert.equal(full.items.find(i => texts(i)[0]?.text === 'open').bounds.x, 20 + 3 * 316 + 220);
});
