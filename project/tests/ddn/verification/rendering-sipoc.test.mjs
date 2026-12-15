import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

// Recomputes the worked examples of standard/presentation/rendering-sipoc.md. The model is written from the chapter, not from the code:
// it places the headings, the stacked boxes, the numbered chevrons, the two captions and the links by the chapter's numbers and compares
// them with the committed scenes.
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..');
const dir = path.join(root, 'standard/conformance/scenes');
const load = slug => JSON.parse(readFileSync(path.join(dir, readdirSync(dir).find(f => f.endsWith(`-${slug}.scene.json`))), 'utf8'));
const item = (scene, id) => scene.items.find(i => i.target === 'conf::' + id);
const texts = it => it.primitives.filter(p => p.kind === 'text').flatMap(p => p.runs.map(r => ({text: r.text, x: r.x, y: r.y, size: r.style['font-size'], weight: r.style['font-weight'], anchor: r.style['text-anchor'], opacity: r.style.opacity})));
const paths = it => it.primitives.filter(p => p.kind === 'path');
const R = v => Math.round(v * 100) / 100; // the scene writes path numbers to two decimals
const near = (a, b, what) => assert.ok(Math.abs(a - b) < 0.011, `${what}: ${a} vs ${b}`);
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
const W = 180, GAP = 44, PAD = 10, HEAD = 54, BOX_GAP = 10, LINE = 17, NOTE_LINE = 14, MIN = 36, NOTCH = 12, CHAIN_GAP = 4, NUM = 24, left = 20, top = 64;
const ORDER = ['supplier', 'input', 'process', 'output', 'customer'];
const HEADINGS = {supplier: ['Suppliers', 'Who gives us what we need'], input: ['Inputs', 'What we need to start'], process: ['Process', 'The main steps, in order'], output: ['Outputs', 'What the process produces'], customer: ['Customers', 'Who receives the outputs']};
// Sections 4 to 8: the places. `columns` is {column: [{id, title, note}]} in the order written; a column that is absent is empty.
function model(columns, options = {}) {
    const caption = (name, prefix) => { const v = (options[name] ?? '').trim(); return v ? wrap(prefix + v, W, 11) : []; };
    const starts = caption('starts_when', 'Starts when: '), ends = caption('ends_when', 'Ends when: ');
    const startsH = starts.length ? 14 * starts.length + 6 : 0, y0 = top + HEAD + 10 + startsH;
    const boxes = {}, cols = ORDER.map((column, index) => {
        const x = left + index * (W + GAP), chain = column === 'process', entries = columns[column] ?? [];
        let y = y0;
        const placed = entries.map((e, i) => {
            const titleLines = wrap(e.title, chain ? W - NUM - PAD - 10 : W - 2 * PAD, 13), noteLines = e.note ? wrap(e.note, chain ? W - NUM - PAD - 10 : W - 2 * PAD, 11) : [];
            const text = LINE * titleLines.length + (noteLines.length ? 4 + NOTE_LINE * noteLines.length : 0);
            const h = chain ? 2 * NOTCH + 10 + text : Math.max(MIN, 2 * PAD + text), b = {x, y, width: W, height: h}, row = {...e, n: i + 1, titleLines, noteLines, bounds: b, chain};
            boxes[e.id] = {...b, chain}; y += chain ? h - NOTCH + CHAIN_GAP : h + BOX_GAP; return row;
        });
        const end = entries.length ? (chain ? y - CHAIN_GAP + NOTCH : y - BOX_GAP) : y0 + MIN;
        return {column, x, chain, placed, end};
    });
    const process = cols[2];
    return {cols, starts, ends, startsH, y0, boxes, startsBounds: {x: process.x, y: top + HEAD + 10, width: W, height: startsH}, endsBounds: {x: process.x, y: process.end + 6, width: W, height: 14 * ends.length}};
}
const anchor = (m, id, side) => { const b = m.boxes[id]; return [side === 'left' ? b.x : b.x + b.width, b.y + (b.chain ? (b.height - NOTCH) / 2 : b.height / 2)]; };

function compare(slug, columns, options, links = []) {
    const scene = load(slug), m = model(columns, options), marks = scene.items.filter(i => i.target === 'view' && i.layer === 'content');
    for (const col of m.cols) {
        const [heading, description] = HEADINGS[col.column];
        const head = scene.items.find(i => i.layer === 'content' && texts(i)[0]?.text === heading && i.bounds.x === col.x && i.bounds.y === top);
        assert.ok(head, `${slug} heading ${heading}`);
        same(head.bounds, {x: col.x, y: top, width: W, height: HEAD}, `${slug} ${heading} box`);
        const ht = texts(head); near(ht[0].x, col.x + W / 2, 'heading x'); near(ht[0].y, top + 22, 'heading y'); assert.equal(ht[0].size, 14); assert.equal(ht[0].weight, 600); assert.equal(ht[0].anchor, 'middle');
        assert.equal(ht[1].text, description); near(ht[1].x, col.x + W / 2, 'line x'); near(ht[1].y, top + 40, 'line y'); assert.equal(ht[1].size, 11); assert.equal(ht[1].opacity, 0.7); assert.equal(ht.length, 2);
        if (!col.placed.length) {
            const none = marks.find(i => texts(i)[0]?.text === 'None written' && i.bounds.x === col.x);
            assert.ok(none, `${slug} none written in ${col.column}`);
            same(none.bounds, {x: col.x, y: m.y0, width: W, height: MIN}, 'none box'); near(texts(none)[0].x, col.x + W / 2, 'none x'); near(texts(none)[0].y, m.y0 + 23, 'none y');
            continue;
        }
        for (const e of col.placed) {
            const it = item(scene, e.id); assert.ok(it, e.id);
            same(it.bounds, e.bounds, `${slug} ${e.id} bounds`);
            const t = texts(it), b = e.bounds; let k = 0;
            if (e.chain) {
                assert.equal(paths(it)[0].d, `M${b.x},${b.y}L${R(b.x + W / 2)},${b.y + NOTCH}L${b.x + W},${b.y}L${b.x + W},${b.y + b.height - NOTCH}L${R(b.x + W / 2)},${b.y + b.height}L${b.x},${b.y + b.height - NOTCH}Z`, `${slug} ${e.id} chevron`);
                const cy = b.y + NOTCH + 15, ring = it.primitives.find(p => p.kind === 'ellipse'); same(ring.bounds, {x: b.x + PAD, y: cy - 9, width: 18, height: 18}, 'number ring');
                assert.equal(t[k].text, String(e.n)); near(t[k].x, b.x + PAD + 9, 'number x'); near(t[k].y, cy + 4, 'number y'); assert.equal(t[k].size, 11); assert.equal(t[k].weight, 700); assert.equal(t[k].anchor, 'middle'); k++;
                e.titleLines.forEach((l, i) => { assert.equal(t[k].text, l); near(t[k].x, b.x + PAD + NUM, 'title x'); near(t[k].y, b.y + NOTCH + 19 + LINE * i, 'title y'); assert.equal(t[k].size, 13); k++; });
                e.noteLines.forEach((l, i) => { assert.equal(t[k].text, l); near(t[k].x, b.x + PAD + NUM, 'note x'); near(t[k].y, b.y + NOTCH + 6 + LINE * e.titleLines.length + 4 + 11 + NOTE_LINE * i, 'note y'); assert.equal(t[k].size, 11); assert.equal(t[k].opacity, 0.7); k++; });
            } else {
                e.titleLines.forEach((l, i) => { assert.equal(t[k].text, l); near(t[k].x, b.x + PAD, 'title x'); near(t[k].y, b.y + 23 + LINE * i, 'title y'); assert.equal(t[k].size, 13); k++; });
                e.noteLines.forEach((l, i) => { assert.equal(t[k].text, l); near(t[k].x, b.x + PAD, 'note x'); near(t[k].y, b.y + PAD + LINE * e.titleLines.length + 4 + 11 + NOTE_LINE * i, 'note y'); assert.equal(t[k].size, 11); assert.equal(t[k].opacity, 0.7); k++; });
            }
            assert.equal(t.length, k, `${slug} ${e.id} text count`);
        }
    }
    const starts = marks.find(i => texts(i)[0]?.text.startsWith('Starts when:')), ends = marks.find(i => texts(i)[0]?.text.startsWith('Ends when:'));
    assert.equal(!!starts, m.starts.length > 0); assert.equal(!!ends, m.ends.length > 0);
    if (starts) { same(starts.bounds, m.startsBounds, 'starts box'); texts(starts).forEach((t, i) => { assert.equal(t.text, m.starts[i]); near(t.x, m.startsBounds.x + W / 2, 'starts x'); near(t.y, top + HEAD + 10 + 11 + 14 * i, 'starts y'); assert.equal(t.size, 11); assert.equal(t.anchor, 'middle'); assert.equal(t.opacity, 0.8); }); assert.equal(texts(starts).length, m.starts.length); }
    if (ends) { same(ends.bounds, m.endsBounds, 'ends box'); texts(ends).forEach((t, i) => { assert.equal(t.text, m.ends[i]); near(t.y, m.endsBounds.y + 11 + 14 * i, 'ends y'); assert.equal(t.opacity, 0.8); }); assert.equal(texts(ends).length, m.ends.length); }
    for (const [id, from, to] of links) {
        const it = item(scene, id); assert.ok(it, id);
        const forward = m.boxes[from].x < m.boxes[to].x, a = anchor(m, from, forward ? 'right' : 'left'), z = anchor(m, to, forward ? 'left' : 'right');
        assert.equal(paths(it)[0].d, `M${R(a[0])},${R(a[1])}L${R(z[0])},${R(z[1])}`, `${slug} ${id} line`);
        const dots = it.primitives.filter(p => p.kind === 'ellipse'); same(dots[0].bounds, {x: a[0] - 2.5, y: a[1] - 2.5, width: 5, height: 5}, 'dot a'); same(dots[1].bounds, {x: z[0] - 2.5, y: z[1] - 2.5, width: 5, height: 5}, 'dot z');
    }
    return m;
}

const STEPS = ['Check the order', 'Pick the items', 'Pack the parcel', 'Hand over to the courier', 'Send the tracking email', 'Close the order', 'Archive the paperwork', 'Review the month', 'Report the totals'];
const steps = n => STEPS.slice(0, n).map((title, i) => ({id: 'p' + (i + 1), title}));
const BASE = (n = 4) => ({supplier: [{id: 's1', title: 'Warehouse team', note: 'Stock and packing materials'}, {id: 's2', title: 'Courier company'}], input: [{id: 'i1', title: 'Customer order'}, {id: 'i2', title: 'Items in stock'}], process: steps(n), output: [{id: 'o1', title: 'Packed parcel', note: 'With a packing slip'}], customer: [{id: 'c1', title: 'The customer'}]});

test('the worked example of the chapter: a full table with the two captions', () => {
    const m = compare('sipoc-captions', BASE(), {starts_when: 'A customer places an order on the website', ends_when: 'The customer has the parcel in their hands'});
    // The numbers the chapter quotes.
    assert.equal(m.starts.length, 3); assert.equal(m.startsH, 48); assert.equal(m.y0, 176);
    assert.deepEqual(m.cols[2].placed.map(e => e.bounds.y), [176, 219, 262, 305]);
    assert.deepEqual(m.cols[2].placed.map(e => e.bounds.height), [51, 51, 51, 68]);
    assert.equal(m.cols[2].end, 373);
    assert.deepEqual(m.endsBounds, {x: 468, y: 379, width: 180, height: 42});
});
test('a full table with no captions: the boxes start under the headings', () => { const m = compare('sipoc-full', BASE(), {}); assert.equal(m.y0, 128); });
test('the chain of nine steps and the chain of two steps are drawn as written', () => { compare('sipoc-steps-nine', BASE(9), {}); compare('sipoc-steps-two', BASE(2), {}); });
test('an empty column shows None written; a column with no container is drawn the same', () => {
    const base = {supplier: [{id: 's1', title: 'Warehouse team'}], input: [], process: steps(3), output: [{id: 'o1', title: 'Packed parcel'}], customer: [{id: 'c1', title: 'The customer'}]};
    compare('sipoc-empty-column', base, {});
    const without = BASE(); delete without.input; compare('sipoc-no-container', {...without, supplier: without.supplier}, {});
});
test('long titles and notes wrap at spaces and the boxes grow', () => {
    compare('sipoc-long-titles', {
        supplier: [{id: 's1', title: 'The regional distribution warehouse and its night shift team', note: 'Also keeps the spare packing materials for the whole season'}],
        input: [{id: 'i1', title: 'Customer order with the delivery address and the payment details'}],
        process: [{id: 'p1', title: 'Check that the delivery address is complete and the payment has cleared', note: 'Done by the first shift'}, {id: 'p2', title: 'Pick'}, {id: 'p3', title: 'Hand the parcel to the courier at the loading dock'}],
        output: [{id: 'o1', title: 'Packed parcel with the packing slip and the returns label'}], customer: [{id: 'c1', title: 'The customer who placed the order'}]}, {});
});
test('a link is a thin line across the gap between adjacent columns; a link between other columns is not drawn', () => {
    compare('sipoc-links', BASE(), {}, [['r1', 's1', 'i2'], ['r2', 'i1', 'p1'], ['r3', 'p3', 'o1'], ['r4', 'o1', 'c1']]);
    compare('sipoc-link-far', BASE(), {}, [['r1', 's1', 'i2']]);
    assert.equal(item(load('sipoc-link-far'), 'r2'), undefined, 'the link from a supplier to the process is not drawn');
});
test('columns written in another order, and two containers for one column, are placed by the fixed order', () => {
    compare('sipoc-written-order', {supplier: [{id: 's1', title: 'Warehouse team'}], input: [{id: 'i1', title: 'Customer order'}], process: steps(3), output: [{id: 'o1', title: 'Packed parcel'}], customer: [{id: 'c1', title: 'The customer'}]}, {});
    compare('sipoc-duplicate-column', {...BASE(), supplier: [...BASE().supplier, {id: 's3', title: 'Packaging supplier'}]}, {});
});
test('the dark case draws the same places and shapes as the light one; only colours follow the theme', () => {
    compare('sipoc-dark', BASE(), {starts_when: 'A customer places an order', ends_when: 'The customer has the parcel'});
});
test('the numbers quoted in the chapter, one by one', () => {
    const full = load('sipoc-captions'), p1 = item(full, 'p1'), s1 = item(full, 's1');
    assert.equal(paths(p1)[0].d, 'M468,176L558,188L648,176L648,215L558,227L468,215Z');
    same(s1.bounds, {x: 20, y: 176, width: 180, height: 69}, 'first supplier');
    assert.deepEqual(texts(s1).map(t => [t.text, t.x, t.y]), [['Warehouse team', 30, 199], ['Stock and packing', 30, 218], ['materials', 30, 232]]);
    assert.equal(item(full, 's2').bounds.y, 255);
    assert.equal(estimate('Starts when: A customer', 11).toFixed(2), '161.45'); near(estimate('Starts when: A customer places', 11), 206, 'places');
    assert.equal(estimate('Hand over to the courier', 13).toFixed(2), '194.55'); assert.equal(estimate('Stock and packing materials', 11).toFixed(2), '184.55');
    const links = load('sipoc-links');
    assert.equal(paths(item(links, 'r1'))[0].d, 'M200,162.5L244,193.5'); assert.equal(paths(item(links, 'r2'))[0].d, 'M424,146.5L468,147.5');
    assert.equal(item(load('sipoc-long-titles'), 's1').bounds.height, 134);
    assert.equal(item(load('sipoc-note'), 'n1').bounds.x, 1120);
    const loose = item(load('sipoc-no-column'), 'x1'); assert.equal(loose.bounds.y, 339); assert.equal(texts(loose)[0].y, 353);
});
