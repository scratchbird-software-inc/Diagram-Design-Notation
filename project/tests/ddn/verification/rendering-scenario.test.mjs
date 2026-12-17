import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

// Recomputes the worked examples of standard/presentation/rendering-scenario.md. The model is written from the chapter, not from the code: given the columns and the
// rows as the chapter's section 1 reads them, it sizes the headers and rows, places every cell, formats the differences, and compares the primitives with the committed scenes.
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
// Section 3: the constants.
const LEFT = 32, TOP = 64, LABEL_W = 156, COL_W = 216, GAP = 8, PAD = 8, HEAD_MIN = 48, NAME_LINE = 18, MAIN_LINE = 16, SMALL_LINE = 14, ROW_MIN = 32, GROUP_H = 26, ROW_GAP = 4, GROUP_GAP = 12, BLOCK_GAP = 6, LIMIT = COL_W - 2 * PAD;
// Section 6: the difference of two supplied numbers.
function difference(scenario, baseline, sameUnit) {
    const d = Number((scenario - baseline).toFixed(4));
    return d === 0 ? '0' : (d > 0 ? '+' : '-') + String(Math.abs(d)) + (sameUnit ? '' : ' ?');
}
// `cols`: [{id, title, tag, owner, note}]; `groups`: [{heading, rows: [{label, cells: [[{id, text, diff, owner, note}] per column]}]}] (an empty cell is []); the caption.
function model(cols, groups) {
    const n = cols.length, tableW = LABEL_W + n * (COL_W + GAP), colX = i => LEFT + LABEL_W + GAP + i * (COL_W + GAP);
    const heads = cols.map(c => { const t = wrap(c.title, LIMIT, 14), d = [c.tag, c.owner ? 'Owner: ' + c.owner : '', c.note].filter(Boolean).flatMap(x => wrap(x, LIMIT, 11)); return {...c, t, d, h: PAD + NAME_LINE * t.length + (d.length ? 4 + SMALL_LINE * d.length : 0) + PAD}; });
    const headH = Math.max(HEAD_MIN, ...heads.map(h => h.h));
    const items = [], entries = [];
    heads.forEach((h, i) => { const x = colX(i), words = []; h.t.forEach((l, j) => words.push([l, x + PAD, TOP + PAD + 14 + NAME_LINE * j, 14, 600])); const base = TOP + PAD + NAME_LINE * h.t.length; h.d.forEach((l, j) => words.push([l, x + PAD, base + 4 + 11 + SMALL_LINE * j, 11])); items.push({box: [x, TOP, COL_W, headH, 6], words}); });
    let y = TOP + headH + 8, bottom = TOP + headH;
    for (const g of groups) {
        items.push({box: [LEFT, y, tableW, GROUP_H, 4], words: [[g.heading, LEFT + PAD, y + 18, 13, 600]]});
        y += GROUP_H + ROW_GAP;
        for (const row of g.rows) {
            const lines = wrap(row.label, LABEL_W - 2 * PAD, 12);
            const blocks = row.cells.map(cell => (cell.length ? cell : [null]).map(e => {
                if (!e) return {e, main: ['-'], h: MAIN_LINE};
                const main = wrap(e.text || '-', LIMIT, 12), det = [e.owner ? 'Owner: ' + e.owner : '', e.note ?? ''].filter(Boolean).flatMap(d => wrap(d, LIMIT, 11));
                return {e, main, det, h: MAIN_LINE * main.length + (e.diff ? MAIN_LINE : 0) + (det.length ? 4 + SMALL_LINE * det.length : 0)};
            }));
            const height = Math.max(ROW_MIN, 2 * PAD + MAIN_LINE * lines.length, ...blocks.map(b => 2 * PAD + b.reduce((s, k) => s + k.h, 0) + BLOCK_GAP * (b.length - 1)));
            items.push({box: [LEFT, y, LABEL_W, height, 4], words: lines.map((l, j) => [l, LEFT + PAD, y + PAD + 12 + MAIN_LINE * j, 12, 600])});
            blocks.forEach((b, ci) => {
                const x = colX(ci);
                items.push({box: [x, y, COL_W, height, 4], words: b[0].e ? [] : [['-', x + PAD, y + PAD + 12, 12]]});
                let cy = y + PAD;
                for (const k of b) {
                    if (k.e) {
                        const words = []; k.main.forEach((l, j) => words.push([l, x + PAD, cy + 12 + MAIN_LINE * j, 12]));
                        let c = cy + MAIN_LINE * k.main.length;
                        if (k.e.diff) { words.push([k.e.diff, x + PAD, c + 12, 12, 600]); c += MAIN_LINE; }
                        k.det.forEach((l, j) => words.push([l, x + PAD, c + 4 + 11 + SMALL_LINE * j, 11]));
                        entries.push({id: k.e.id, words});
                    }
                    cy += k.h + BLOCK_GAP;
                }
            });
            y += height + ROW_GAP; bottom = y - ROW_GAP;
        }
        y += GROUP_GAP - ROW_GAP;
    }
    return {items, entries, bottom, headH, tableW};
}
function check(slug, cols, groups, caption) {
    const scene = load(slug), m = model(cols, groups), got = scene.items.slice(1);
    const words = prims => prims.filter(q => q.kind === 'text').flatMap(q => q.runs);
    const compare = (item, want, what) => {
        const w = words(item.primitives); assert.equal(w.length, want.length, `${what}: texts ${w.map(r => r.text).join('|')}`);
        want.forEach((x, i) => { assert.equal(w[i].text, x[0]); near(w[i].x, x[1], x[0] + ' x'); near(w[i].y, x[2], x[0] + ' y'); assert.equal(w[i].style['font-size'], x[3], x[0] + ' size'); assert.equal(w[i].style['font-weight'], x[4], x[0] + ' weight'); });
    };
    // Headers, group bars, row labels and cells, in the order drawn; then the entries; then the caption.
    m.items.forEach((it, i) => { const item = got[i], [x, y, w, h, r] = it.box; sameNums(item.primitives[0].d, nums(roundedPath(x, y, w, h, r)), `${slug} box #${i}`); compare(item, it.words, `${slug} #${i}`); });
    m.entries.forEach((e, i) => { const item = got[m.items.length + i]; assert.equal(item.target, 'conf::' + e.id, slug + ' entry order'); compare(item, e.words, slug + ' entry ' + e.id); });
    const cap = got[m.items.length + m.entries.length].primitives;
    sameNums(cap[0].d, nums(roundedPath(LEFT, m.bottom + 24, Math.round((estimate(caption, 13) + 16) * 100) / 100, 28, 6)), 'caption box');
    assert.equal(cap[1].runs[0].text, caption); near(cap[1].runs[0].x, LEFT + 8, 'caption x'); near(cap[1].runs[0].y, m.bottom + 24 + 19, 'caption y');
    assert.equal(got.length, m.items.length + m.entries.length + 1, slug + ' item count');
    return m;
}
const e = (id, text, extra = {}) => ({id, text, ...extra});
const col = (id, title, tag) => ({id, title, tag});

test('worked example 1: a baseline with three scenarios: header height, rows, cells, differences with plus, minus and zero, dashes and the caption', () => {
    const cols = [col('b', 'Today', 'Baseline'), col('s1', 'Second shop', 'Scenario'), col('s2', 'Online orders', 'Scenario'), col('s3', 'Quiet year', 'Scenario')];
    const groups = [{heading: 'Assumptions', rows: [
        {label: 'Rent', cells: [[e('b1', 'One shop on Main Street')], [e('a1', 'Two shops, the new one by the station')], [e('c1', 'One shop on Main Street')], []]},
        {label: 'Staff', cells: [[e('b2', '4 bakers')], [e('a2', '6 bakers')], [e('c2', '5 bakers')], [e('d1', '3 bakers')]]},
        {label: 'Delivery', cells: [[], [e('a3', 'A van and a part-time driver')], [], []]}]},
    {heading: 'Measures', rows: [
        {label: 'Monthly sales', cells: [[e('b3', '42000 euros')], [e('a4', '58500 euros', {diff: difference(58500, 42000, true)})], [e('c3', '45300 euros', {diff: difference(45300, 42000, true)})], [e('d2', '37800 euros', {diff: difference(37800, 42000, true)})]]},
        {label: 'Bread thrown away', cells: [[e('b4', '6.5 percent')], [e('a5', '8.25 percent', {diff: difference(8.25, 6.5, true)})], [e('c4', '6.5 percent', {diff: difference(6.5, 6.5, true)})], []]},
        {label: 'Orders a month', cells: [[e('b5', '1200')], [e('a6', '1190', {diff: difference(1190, 1200, true)})], [e('c5', '1200', {diff: difference(1200, 1200, true)})], []]}]},
    {heading: 'Narratives', rows: [{label: 'Narrative', cells: [[e('b6', 'We bake for one street and sell out most days.')], [e('a7', 'Commuters buy breakfast on the way to the train.')], [e('c6', 'Orders are placed the night before, so we bake only what is ordered.')], [e('d3', 'Fewer people walk past because of the road works.')]]}]}];
    assert.deepEqual(['+16500', '+3300', '-4200', '+1.75', '0', '-10', '0'], [difference(58500, 42000, true), difference(45300, 42000, true), difference(37800, 42000, true), difference(8.25, 6.5, true), difference(6.5, 6.5, true), difference(1190, 1200, true), difference(1200, 1200, true)]);
    const m = check('scen-full', cols, groups, '3 scenarios, 3 assumptions, 3 measures');
    assert.equal(m.headH, 52); assert.equal(m.tableW, 156 + 4 * 224);
});
test('worked example 2: the smallest board: a baseline and one assumption', () => {
    const m = check('scen-baseline-only', [col('b', 'Today', 'Baseline')], [{heading: 'Assumptions', rows: [{label: 'Staff', cells: [[e('b1', '4 bakers')]]}]}], '0 scenarios, 1 assumption, 0 measures');
    assert.equal(m.bottom, 64 + 52 + 8 + 26 + 4 + 32);
});
test('worked example 3: difference formatting', () => {
    assert.equal(difference(0.3, 0.1, true), '+0.2'); assert.equal(difference(10.00004, 10, true), '0'); assert.equal(difference(2.5, 1.23456, true), '+1.2654'); assert.equal(difference(2.25, 5, true), '-2.75');
    assert.equal(difference(1000000.5, 1000000, true), '+0.5'); assert.equal(difference(-9.5, -4, true), '-5.5'); assert.equal(difference(58, 42000, false), '-41942 ?');
    const cols = [col('b', 'Today', 'Baseline'), col('s', 'Later', 'Scenario')], pairs = [['A', 0.1, 0.3], ['B', 10, 10.00004], ['C', 1.23456, 2.5], ['D', 5, 2.25], ['E', 1000000, 1000000.5], ['F', 7, 7], ['G', -4, -9.5]];
    check('scen-differences', cols, [{heading: 'Measures', rows: pairs.map(([l, b, s], i) => ({label: l, cells: [[e('b' + (i + 1), String(b))], [e('a' + (i + 1), String(s), {diff: difference(s, b, true)})]]}))}, {heading: 'Narratives', rows: [{label: 'Narrative', cells: [[], [e('a8', 'Numbers only')]]}]}], '1 scenario, 0 assumptions, 7 measures');
});
test('worked example 4: the same label twice in one column takes a row of its own; a missing baseline measure gives a dash difference', () => {
    check('scen-duplicate', [col('b', 'Today', 'Baseline'), col('s', 'Later', 'Scenario')], [
        {heading: 'Assumptions', rows: [{label: 'Staff', cells: [[e('b1', '4 bakers')], [e('a1', '6 bakers')]]}, {label: 'Staff', cells: [[], [e('a2', 'and a trainee')]]}]},
        {heading: 'Measures', rows: [{label: 'Sales', cells: [[], [e('a3', '58500 euros', {diff: '-'})]]}]},
        {heading: 'Narratives', rows: [{label: 'Narrative', cells: [[e('b2', 'Today')], [e('a4', 'Later')]]}]}], '1 scenario, 2 assumptions, 1 measure');
});
test('worked example 5: long text wraps, the header grows with owner and note, rows take the tallest cell', () => {
    const long = 'We bake for one street and sell out most days, and the queue at the door shows that more people would like to buy our bread than we can make with one oven.';
    const m = check('scen-long-text', [{id: 'b', title: 'Today in the whole of the northern region', tag: 'Baseline', owner: 'Maria and the whole regional sales team', note: 'Agreed with the board in November'}, col('s', 'A very long word: internationalisation', 'Scenario')], [
        {heading: 'Assumptions', rows: [{label: 'The number of bakers that we plan to employ in the main bakery', cells: [[e('b1', '4 full-time bakers and two apprentices who work in the mornings', {note: 'Counted in November'})], [e('a1', 'Six bakers')]]}]},
        {heading: 'Measures', rows: [{label: 'Monthly sales across every shop and every online order', cells: [[e('b2', '42000 euros earned every month')], [e('a2', '58500 euros earned every month', {diff: '+16500'})]]}]},
        {heading: 'Narratives', rows: [{label: 'Narrative', cells: [[e('b3', long, {owner: 'Tom'})], [e('a3', 'A second shop by the station, open from six in the morning, serving commuters who now buy breakfast on the way to the train.')]]}]}], '1 scenario, 1 assumption, 1 measure');
    assert.ok(m.headH > 52);
});
