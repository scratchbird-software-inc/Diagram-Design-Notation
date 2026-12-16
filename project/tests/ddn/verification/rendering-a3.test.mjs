import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

// Recomputes the worked examples of standard/presentation/rendering-a3.md. The model is written from the chapter, not from the code:
// it places the sheet, the header strip, the seven sections, the entries inside them, the badges and the counts by the chapter's numbers and
// compares them with the committed scenes.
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
const COL = 390, GX = 16, GY = 16, SP = 12, STRIP_H = 32, STRIP_GAP = 12, PAD = 10, HEAD = 60, COUNT_H = 22, NUM_W = 28, NUM_H = 24;
const ENTRY_GAP = 8, EPAD = 10, LINE = 17, SMALL = 14, MIN_ENTRY = 36, BADGE_H = 16, ROW_GAP = 6;
const ENTRY_W = COL - 2 * PAD, LIMIT = ENTRY_W - 2 * EPAD, SHEET_W = 2 * SP + 2 * COL + GX, left = 20, top = 64;
const ORDER = ['background', 'current', 'target', 'analysis', 'countermeasures', 'plan', 'followup'];
const NAMES = {background: 'Background', current: 'Current condition', target: 'Target', analysis: 'Analysis', countermeasures: 'Countermeasures', plan: 'Plan', followup: 'Follow-up'};
const DESCRIPTIONS = {background: 'Why this matters', current: 'What is happening now', target: 'What we want to reach', analysis: 'Why it is happening', countermeasures: 'What we will change', plan: 'Who does what, and by when', followup: 'How we will check it worked'};
const badge = word => estimate(word, 10) + 10;
const figures = e => { const b = typeof e.baseline === 'number' ? e.baseline : undefined, g = typeof e.target === 'number' ? e.target : undefined; const t = b !== undefined && g !== undefined ? `${b} -> ${g}` : b !== undefined ? `Baseline ${b}` : g !== undefined ? `Target ${g}` : ''; return t && e.unit ? `${t} ${e.unit}` : t; };
// Sections 3 to 5: the places. `sections` is {section: [{id, title, kind, note, owner, due, baseline, target, unit}]} in the order written; `header` says whether the strip is drawn.
function model(sections, header = true) {
    const colTop = top + SP + (header ? STRIP_H + STRIP_GAP : 0);
    const actions = s => s === 'countermeasures' || s === 'plan' ? (sections[s] ?? []).filter(e => e.kind === 'action') : [];
    const head = s => HEAD + (actions(s).length ? COUNT_H : 0);
    const placed = Object.fromEntries(ORDER.map(s => [s, (sections[s] ?? []).map(e => {
        const titleLines = wrap(e.title, LIMIT, 13), noteLines = e.note ? wrap(e.note, LIMIT, 11) : [], fig = e.kind === 'measure' ? figures(e) : '', figureLines = fig ? wrap(fig, LIMIT, 12) : [];
        const ownerLines = e.owner ? wrap('Owner: ' + e.owner, LIMIT, 11) : [], dueLines = e.kind === 'action' && e.due ? wrap('Due: ' + e.due, LIMIT, 11) : [];
        let c = EPAD;
        if (e.kind) c += BADGE_H + 4;
        c += LINE * titleLines.length;
        if (noteLines.length) c += 4 + SMALL * noteLines.length;
        if (figureLines.length) c += ROW_GAP + SMALL * figureLines.length + 4;
        if (ownerLines.length) c += 4 + SMALL * ownerLines.length;
        if (dueLines.length) c += 4 + SMALL * dueLines.length;
        return {...e, titleLines, noteLines, figureLines, ownerLines, dueLines, badge: e.kind ? badge(e.kind) : 0, height: Math.max(MIN_ENTRY, c + EPAD)};
    })]));
    const height = s => head(s) + (placed[s].length ? placed[s].reduce((sum, p) => sum + p.height, 0) + ENTRY_GAP * (placed[s].length - 1) : MIN_ENTRY) + PAD;
    const spot = {}, colBottom = [colTop, colTop];
    ORDER.forEach((s, i) => { const col = i < 4 ? 0 : 1, h = height(s); spot[s] = {x: left + SP + col * (COL + GX), y: colBottom[col], h, n: i + 1, head: head(s), actions: actions(s).length, owned: actions(s).filter(e => e.owner && e.owner.trim()).length}; colBottom[col] += h + GY; });
    for (const s of ORDER) { let y = spot[s].y + spot[s].head; for (const p of placed[s]) { p.bounds = {x: spot[s].x + PAD, y, width: ENTRY_W, height: p.height}; y += p.height + ENTRY_GAP; } }
    const bottom = Math.max(colBottom[0], colBottom[1]) - GY + SP;
    return {placed, spot, colTop, bottom, sheetH: bottom - top};
}

function compare(slug, sections, options = {}) {
    const header = options.header ?? true, scene = load(slug), m = model(sections, header), marks = scene.items.filter(i => i.target === 'view' && i.layer === 'content');
    const sheet = marks.find(i => i.bounds.x === left && i.bounds.y === top && i.bounds.width === SHEET_W);
    assert.ok(sheet, `${slug} sheet`); same(sheet.bounds, {x: left, y: top, width: SHEET_W, height: m.sheetH}, `${slug} sheet bounds`);
    const strip = marks.find(i => i.bounds.x === left + SP && i.bounds.y === top + SP && i.bounds.height === STRIP_H);
    if (!header) assert.ok(!strip, `${slug} no strip`);
    else {
        assert.ok(strip, `${slug} strip`); same(strip.bounds, {x: left + SP, y: top + SP, width: SHEET_W - 2 * SP, height: STRIP_H}, `${slug} strip bounds`);
        const t = texts(strip); assert.equal(t[0].text, 'Owner: ' + options.owner); near(t[0].x, left + SP + 12, 'owner x'); near(t[0].y, top + SP + 21, 'owner y'); assert.equal(t[0].size, 14); assert.equal(t[0].weight, 600);
        if (options.date) { assert.equal(t[1].text, 'Date: ' + options.date); near(t[1].x, left + SHEET_W - SP - 12, 'date x'); near(t[1].y, top + SP + 21, 'date y'); assert.equal(t[1].anchor, 'end'); assert.equal(t[1].weight, 600); }
        assert.equal(t.length, options.date ? 2 : 1);
    }
    for (const d of ORDER) {
        const s = m.spot[d], panel = scene.items.find(i => i.layer === 'content' && texts(i)[0]?.text === String(s.n) && i.bounds.x === s.x && i.bounds.width === COL);
        assert.ok(panel, `${slug} section ${d}`);
        same(panel.bounds, {x: s.x, y: s.y, width: COL, height: s.h}, `${slug} ${d} bounds`);
        const t = texts(panel);
        assert.equal(t[0].text, String(s.n)); near(t[0].x, s.x + PAD + NUM_W / 2, 'number x'); near(t[0].y, s.y + PAD + 17, 'number y'); assert.equal(t[0].size, 14); assert.equal(t[0].weight, 700); assert.equal(t[0].anchor, 'middle');
        assert.equal(t[1].text, NAMES[d]); near(t[1].x, s.x + PAD + NUM_W + 8, 'name x'); near(t[1].y, s.y + PAD + 17, 'name y'); assert.equal(t[1].size, 15); assert.equal(t[1].weight, 600);
        assert.equal(t[2].text, DESCRIPTIONS[d]); near(t[2].x, s.x + PAD, 'description x'); near(t[2].y, s.y + PAD + 40, 'description y'); assert.equal(t[2].size, 11); assert.equal(t[2].opacity, 0.7);
        assert.ok(estimate(DESCRIPTIONS[d], 11) <= COL - 2 * PAD, 'description fits on one line'); assert.ok(estimate(NAMES[d], 15) <= COL - 2 * PAD - NUM_W - 8, 'name fits');
        if (s.actions) { assert.equal(t.length, 4); assert.equal(t[3].text, `${s.owned} of ${s.actions} ${s.actions === 1 ? 'action has' : 'actions have'} an owner`); near(t[3].x, s.x + PAD, 'count x'); near(t[3].y, s.y + HEAD + 14, 'count y'); assert.equal(t[3].size, 12); assert.equal(t[3].weight, 600); assert.equal(t[3].opacity, 0.9); } else assert.equal(t.length, 3);
        const [shape, numberBox] = paths(panel);
        outlineStart(shape.d, s.x + 8, s.y, s.x + COL - 8, `${slug} ${d} outline`); outlineStart(numberBox.d, s.x + PAD + 6, s.y + PAD, s.x + PAD + NUM_W - 6, `${slug} ${d} number box`);
        if (!m.placed[d].length) {
            const none = marks.find(i => texts(i)[0]?.text === 'None written' && i.bounds.x === s.x + PAD && i.bounds.y === s.y + s.head);
            assert.ok(none, `${slug} none written in ${d}`);
            same(none.bounds, {x: s.x + PAD, y: s.y + s.head, width: ENTRY_W, height: MIN_ENTRY}, 'none box'); near(texts(none)[0].x, s.x + COL / 2, 'none x'); near(texts(none)[0].y, s.y + s.head + 23, 'none y');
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
                c += BADGE_H + 4;
            }
            e.titleLines.forEach((l, i) => { assert.equal(tx[k].text, l); near(tx[k].x, x0, 'title x'); near(tx[k].y, c + 13 + LINE * i, 'title y'); assert.equal(tx[k].size, 13); k++; });
            c += LINE * e.titleLines.length;
            if (e.noteLines.length) { e.noteLines.forEach((l, i) => { assert.equal(tx[k].text, l); near(tx[k].x, x0, 'note x'); near(tx[k].y, c + 4 + 11 + SMALL * i, 'note y'); assert.equal(tx[k].size, 11); assert.equal(tx[k].opacity, 0.7); k++; }); c += 4 + SMALL * e.noteLines.length; }
            if (e.figureLines.length) { const fy = c + ROW_GAP; e.figureLines.forEach((l, i) => { assert.equal(tx[k].text, l); near(tx[k].x, x0, 'figure x'); near(tx[k].y, fy + 13 + SMALL * i, 'figure y'); assert.equal(tx[k].size, 12); assert.equal(tx[k].weight, 600); assert.equal(tx[k].opacity, 0.9); k++; }); c = fy + SMALL * e.figureLines.length + 4; }
            for (const [lines, what] of [[e.ownerLines, 'owner'], [e.dueLines, 'due']]) if (lines.length) { lines.forEach((l, i) => { assert.equal(tx[k].text, l); near(tx[k].x, x0, what + ' x'); near(tx[k].y, c + 4 + 11 + SMALL * i, what + ' y'); assert.equal(tx[k].size, 11); assert.equal(tx[k].weight, 600); assert.equal(tx[k].opacity, 0.85); k++; }); c += 4 + SMALL * lines.length; }
            assert.equal(tx.length, k, `${slug} ${e.id} text count`);
            assert.equal(Math.max(MIN_ENTRY, c + EPAD - b.y), e.height, `${slug} ${e.id} entry height`);
        }
    }
    return m;
}

const base = () => ({
    background: [{id: 'f1', title: 'Customers have complained about late orders since September', kind: 'fact'}, {id: 'f2', title: 'The company promises delivery within two days', kind: 'fact'}],
    current: [{id: 'm1', title: 'Orders delivered late', kind: 'measure', baseline: 18, unit: 'percent', note: 'Average of the last eight weeks'}],
    target: [{id: 't1', title: 'Orders delivered late', kind: 'measure', baseline: 18, target: 5, unit: 'percent'}],
    analysis: [{id: 'e1', title: 'Pickers wait for the lift at the start of each shift', kind: 'evidence', note: 'Time study on four mornings'}, {id: 'e2', title: 'The courier collection time is 15:00', kind: 'fact'}],
    countermeasures: [{id: 'a1', title: 'Stagger the first pick of the shift', kind: 'action', owner: 'Omar', due: '2026-12-15'}, {id: 'a2', title: 'Ask the courier for a 16:00 collection', kind: 'action', owner: 'Priya', due: '2026-12-18'}],
    plan: [{id: 'p1', title: 'Run the new pick order for two weeks', kind: 'action', owner: 'Dana', due: '2026-12-22'}],
    followup: [{id: 'r1', title: 'Check the late-order rate each Monday', kind: 'measure', target: 5, unit: 'percent'}]});
const HEAD_OPTIONS = {owner: 'Priya Nair, operations', date: '2026-12-01'};
const empty = () => Object.fromEntries(ORDER.map(s => [s, []]));
const without = (sections, ...names) => { const s = {...sections}; for (const n of names) s[n] = []; return s; };

test('the worked example of the chapter: sheet, header strip, four sections down the left column and three down the right', () => {
    const m = compare('a3-full', base(), HEAD_OPTIONS);
    assert.equal(m.colTop, 120);
    assert.deepEqual(ORDER.map(s => m.placed[s].map(p => p.height)), [[74, 74], [99], [81], [92, 57], [93, 93], [93], [81]]);
    assert.deepEqual(ORDER.map(s => m.spot[s].h), [226, 169, 151, 227, 286, 185, 151]);
    assert.deepEqual(ORDER.map(s => m.spot[s].y), [120, 362, 547, 714, 120, 422, 623]);
    assert.equal(m.bottom, 953); assert.equal(m.sheetH, 889);
});
test('the header strip carries the owner and the date as written; with neither there is no strip and the sections start 44 higher', () => {
    compare('a3-header', {...empty(), background: [{id: 'f1', title: 'Customers have complained about late orders', kind: 'fact'}]}, {owner: 'Priya Nair, operations', date: 'First week of December'});
    const m = compare('a3-no-header', base(), {header: false});
    assert.equal(m.colTop, 76); assert.equal(model(base(), true).colTop - m.colTop, 44);
});
test('the four kinds are word badges; an entry with no kind has none; a note, an owner and a due date are drawn under the title', () => {
    compare('a3-kinds', {...empty(), background: [{id: 'k1', title: 'Customers have complained about late orders', kind: 'fact', owner: 'Priya'}, {id: 'k2', title: 'Orders delivered late', kind: 'measure', baseline: 18, target: 5, unit: 'percent'},
        {id: 'k3', title: 'Stagger the first pick of the shift', kind: 'action', owner: 'Omar', due: '2026-12-15', note: 'Trial on the early shift'}, {id: 'k4', title: 'Time study on four mornings', kind: 'evidence'}, {id: 'k5', title: 'A thought with no kind'}]}, {header: false});
});
test('a measure is drawn as written: baseline and target with the unit, a baseline alone, a target alone', () => {
    compare('a3-measure', {...empty(), current: [{id: 'm1', title: 'Time to pick an order', kind: 'measure', baseline: 12.5, target: 8, unit: 'min'}, {id: 'm2', title: 'Orders delivered late', kind: 'measure', baseline: 18, unit: 'percent'}],
        target: [{id: 'm3', title: 'Time to pick an order', kind: 'measure', baseline: 12.5, target: 8, unit: 'min'}, {id: 'm4', title: 'Orders delivered late', kind: 'measure', target: 5}]}, {header: false});
    assert.equal(figures({baseline: 12.5, target: 8, unit: 'min'}), '12.5 -> 8 min'); assert.equal(figures({baseline: 18, unit: 'percent'}), 'Baseline 18 percent'); assert.equal(figures({target: 5}), 'Target 5');
});
test('warnings and errors do not change the drawing; the owner counts count the actions of the section that have an owner', () => {
    const t = base(); t.target = [{id: 't1', title: 'Orders delivered late', kind: 'measure', baseline: 18, unit: 'percent'}]; compare('a3-target-warning', t, HEAD_OPTIONS);
    compare('a3-analysis-warning', without(base(), 'analysis'), HEAD_OPTIONS);
    const o = base(); o.countermeasures[1] = {...o.countermeasures[1], owner: undefined}; o.plan = [...o.plan, {id: 'p2', title: 'Tell the pickers about the change', kind: 'action'}, {id: 'p3', title: 'Print the new pick sheet', kind: 'action', owner: 'Omar'}];
    const m = compare('a3-owner-warning', o, HEAD_OPTIONS); assert.deepEqual([m.spot.countermeasures.owned, m.spot.countermeasures.actions, m.spot.plan.owned, m.spot.plan.actions], [1, 2, 2, 3]);
    const d = base(); d.countermeasures[0] = {...d.countermeasures[0], due: 'next Friday'}; compare('a3-date-error', d, HEAD_OPTIONS);
    const n = base(); n.target = [{...n.target[0], target: 'low'}]; compare('a3-number-error', n, HEAD_OPTIONS);
});
test('a section with no entries or no container shows None written; a container with no section leaves its section empty', () => {
    compare('a3-empty', {...empty(), background: [{id: 'f1', title: 'Customers have complained about late orders', kind: 'fact'}]}, HEAD_OPTIONS);
    const n = base(), p1 = n.plan; n.plan = []; const m = compare('a3-no-section', n, HEAD_OPTIONS);
    const s = load('a3-no-section'); assert.equal(texts(item(s, 'p1'))[0].text, 'Run the new pick order for two weeks (no section)'); near(texts(item(s, 'p1'))[0].y, m.bottom + 28, 'p1 y'); assert.ok(p1.length);
    assert.ok(s.items.some(i => texts(i)[0]?.text === 'Section (no section set)' && Math.abs(texts(i)[0].y - (m.bottom + 28 + 22)) < 0.011));
});
test('two containers for one section are drawn together; an unknown section and an entry in no section are listed under the sheet; a note stands to the right', () => {
    const b = base(); b.current = [...b.current, {id: 'm2', title: 'Orders delivered late in the last week', kind: 'measure', baseline: 22, unit: 'percent'}]; compare('a3-duplicate', b, HEAD_OPTIONS);
    const m = compare('a3-unknown', base(), HEAD_OPTIONS), s = load('a3-unknown');
    assert.equal(texts(item(s, 'x9'))[0].text, 'An extra step (no section)'); near(texts(item(s, 'x9'))[0].y, m.bottom + 28, 'x9 y');
    assert.ok(s.items.some(i => texts(i)[0]?.text === 'results (not a section)' && Math.abs(texts(i)[0].y - (m.bottom + 28 + 22)) < 0.011));
    const u = compare('a3-unplaced', base(), HEAD_OPTIONS), loose = item(load('a3-unplaced'), 'x1');
    assert.equal(loose.bounds.y, u.bottom + 28 - 14); assert.equal(texts(loose)[0].text, 'Loose entry (no section)');
    compare('a3-note', base(), HEAD_OPTIONS); assert.equal(item(load('a3-note'), 'n1').bounds.x, 20 + SHEET_W + 24); assert.equal(item(load('a3-note'), 'n1').bounds.y, 64);
});
test('section heights follow their content: the columns end at different heights and the sheet follows the taller one', () => {
    const sections = {background: [{id: 'f1', title: 'Customers have complained about late orders since September', kind: 'fact'}, {id: 'f2', title: 'The company promises delivery within two days', kind: 'fact'}, {id: 'f3', title: 'Two large customers have threatened to leave', kind: 'fact'}],
        current: [{id: 'm1', title: 'Orders delivered late', kind: 'measure', baseline: 18, unit: 'percent'}], target: [{id: 't1', title: 'Orders delivered late', kind: 'measure', baseline: 18, target: 5, unit: 'percent'}], analysis: [{id: 'e1', title: 'Pickers wait for the lift', kind: 'evidence'}],
        countermeasures: [{id: 'a1', title: 'Stagger the first pick', kind: 'action', owner: 'Omar'}], plan: [{id: 'p1', title: 'Run the new pick order for two weeks', kind: 'action', owner: 'Dana', due: '2026-12-22'}, {id: 'p2', title: 'Review the courier contract', kind: 'action', owner: 'Priya'}, {id: 'p3', title: 'Brief the night shift', kind: 'action', owner: 'Omar', due: '2026-12-19'}], followup: []};
    const m = compare('a3-uneven', sections, HEAD_OPTIONS);
    const left = m.spot.analysis.y + m.spot.analysis.h, right = m.spot.followup.y + m.spot.followup.h;
    assert.ok(left !== right); assert.equal(m.bottom, Math.max(left, right) + SP);
});
test('long titles, notes, owners and due dates wrap and each section grows with its content', () => {
    const m = compare('a3-long-titles', {...empty(), background: [{id: 'f1', title: 'Customers in the north and east regions have complained about late orders every week since the new warehouse opened in September, and two large customers have threatened to leave', kind: 'fact', note: 'From the complaints log kept by the customer service team since the first of September'}],
        countermeasures: [{id: 'a1', title: 'Stagger the first pick of the shift so that the pickers do not all wait for the lift at the start of the morning', kind: 'action', owner: 'Omar Haddad, night shift supervisor, east warehouse', due: '2026-12-15'}]}, HEAD_OPTIONS);
    assert.ok(m.placed.background[0].titleLines.length >= 3); assert.ok(m.placed.countermeasures[0].titleLines.length >= 2);
});
test('the dark case draws the same places and shapes as the light one; only colours follow the theme', () => { compare('a3-dark', base(), HEAD_OPTIONS); });
test('the numbers quoted in the chapter, one by one', () => {
    const full = load('a3-full'), f1 = item(full, 'f1'), a1 = item(full, 'a1'), s5 = item(full, 's5');
    same(full.items.find(i => i.target === 'view' && i.bounds.width === 820).bounds, {x: 20, y: 64, width: 820, height: 889}, 'sheet');
    const strip = full.items.find(i => texts(i)[0]?.text === 'Owner: Priya Nair, operations'); same(strip.bounds, {x: 32, y: 76, width: 796, height: 32}, 'strip');
    assert.deepEqual(texts(strip).map(t => [t.text, t.x, t.y]), [['Owner: Priya Nair, operations', 44, 97], ['Date: 2026-12-01', 816, 97]]);
    same(item(full, 's1').bounds, {x: 32, y: 120, width: 390, height: 226}, 'Background'); same(f1.bounds, {x: 42, y: 180, width: 370, height: 74}, 'first fact');
    assert.equal(estimate('Customers have complained about late orders', 13).toFixed(2), '345.35'); assert.equal(estimate('Customers have complained about late orders since', 13).toFixed(2), '389.55');
    assert.deepEqual(texts(f1).map(t => [t.text, t.x, t.y]), [['fact', 74, 202], ['Customers have complained about late orders', 52, 223], ['since September', 52, 240]]);
    assert.equal(badge('fact').toFixed(2), '44.00');
    same(s5.bounds, {x: 438, y: 120, width: 390, height: 286}, 'Countermeasures'); assert.deepEqual(texts(s5).map(t => [t.text, t.x, t.y]).slice(3), [['2 of 2 actions have an owner', 448, 194]]);
    same(a1.bounds, {x: 448, y: 202, width: 370, height: 93}, 'first action'); assert.deepEqual(texts(a1).map(t => [t.text, t.x, t.y]), [['action', 485.25, 224], ['Stagger the first pick of the shift', 458, 245], ['Owner: Omar', 458, 264], ['Due: 2026-12-15', 458, 282]]);
    same(item(full, 'm1').bounds, {x: 42, y: 422, width: 370, height: 99}, 'measure with a note'); assert.deepEqual(texts(item(full, 'm1')).slice(2).map(t => [t.text, t.x, t.y]), [['Average of the last eight weeks', 52, 484], ['Baseline 18 percent', 52, 506]]);
    assert.deepEqual(['s2', 's3', 's4', 's5', 's6', 's7'].map(id => [item(full, id).bounds.x, item(full, id).bounds.y, item(full, id).bounds.height]), [[32, 362, 169], [32, 547, 151], [32, 714, 227], [438, 120, 286], [438, 422, 185], [438, 623, 151]]);
    assert.equal(model(base(), true).bottom, 953);
    const none = load('a3-no-header'); assert.equal(item(none, 's1').bounds.y, 76);
    const empty1 = load('a3-empty').items.find(i => texts(i)[0]?.text === 'None written'); assert.ok(empty1);
    const n = base(); n.plan = []; assert.equal(model(n, true).bottom, Math.max(model(n, true).spot.analysis.y + model(n, true).spot.analysis.h, model(n, true).spot.followup.y + model(n, true).spot.followup.h) + SP);
});
