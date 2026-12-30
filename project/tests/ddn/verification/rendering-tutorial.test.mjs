import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';

// Recomputes the worked example and other cases of standard/presentation/rendering-tutorial.md. The model is written from the chapter, not from the code or from the shared module: it reads the
// tutorial and the steps of a case, orders the cards and works out the counts and the order check (section 3), sizes the header, the cards, the chips, the table and the lists (sections 4 to 7),
// and then looks for every item of the model (its bounds, its texts with their positions) in the committed scene of the case, and for nothing else. The inputs are the conformance cases themselves
// (tooling/website/conformance-cases.mjs), referred to by slug.
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..');
const dir = path.join(root, 'standard/conformance/scenes');
const load = slug => JSON.parse(readFileSync(path.join(dir, readdirSync(dir).find(f => f.endsWith(`-${slug}.scene.json`))), 'utf8'));
const cases = (await import(pathToFileURL(path.join(root, 'tooling/website/conformance-cases.mjs')))).default;
const estimate = (text, size) => [...text].reduce((sum, ch) => sum + (/[^\u0000-ɏ]/u.test(ch) ? 1 : /[MW@#%]/.test(ch) ? .9 : /[il.,' :;]/.test(ch) ? .4 : .65) * size, 0) + 8;
const words = text => text.split(/\s+/).filter(Boolean);
export function wrap(text, limit, size) {
    const lines = []; let current = '';
    for (const word of words(text)) { if (current && estimate(current + ' ' + word, size) > limit) { lines.push(current); current = word; } else current = current ? current + ' ' + word : word; }
    if (current) lines.push(current);
    return lines;
}
export const widest = (text, size) => Math.max(0, ...words(text).map(w => Math.ceil(estimate(w, size))));
export const whole = (text, size) => Math.ceil(estimate(text, size));
const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
const same = s => String(s).trim().toLowerCase().replace(/\s+/g, ' ');
const clean = v => typeof v === 'string' ? v.trim() : typeof v === 'number' ? String(v) : '';
const written = v => v === undefined || v === null ? '' : String(v).trim();
// Section 3: an order is a whole number from 1 to 999 (a number, or a text of digits with no sign and no leading zero).
export function readOrder(v) {
    const t = typeof v === 'number' ? (Number.isInteger(v) ? String(v) : '') : typeof v === 'string' ? v.trim() : '';
    return /^[1-9][0-9]{0,2}$/.test(t) ? Number(t) : undefined;
}
export const readDiagram = t => t.length >= 1 && t.length <= 120 && !/[\u0000-\u001f\u007f\u2028\u2029]/.test(t);
export function model(slug) {
    const c = cases.find(x => x.slug === slug), byId = new Map(c.elements.map(e => [e.id, e])), dark = c.view?.style?.theme === 'night';
    const containers = c.elements.filter(e => e.role === 'container'), objects = c.elements.filter(e => e.role === 'object'), notesIn = c.elements.filter(e => e.role === 'note');
    const xr = e => e.def?.metadata?.x_tutorial ?? {};
    const idOf = m => m.id.replace('conf::', '');
    const inner = new Set(containers.flatMap(t => (t.def?.members ?? []).map(idOf).filter(id => byId.get(id)?.role === 'container')));
    const main = containers.find(t => !inner.has(t.id)) ?? containers[0];
    const holder = new Map(); for (const t of containers) for (const m of t.def?.members ?? []) { const id = idOf(m); if (byId.get(id)?.role === 'object' && !holder.has(id)) holder.set(id, t.id); }
    const otherKind = o => { const k = clean(xr(o).kind); return k !== '' && k !== 'step'; };
    const detail = o => [clean(o.title) || 'Untitled', ...[['order', xr(o).order], ['action', xr(o).action], ['state', xr(o).state], ['diagram', xr(o).diagram], ['outcome', xr(o).outcome], ['note', xr(o).note]].filter(([, v]) => written(v) !== '').map(([k, v]) => `${k} ${written(v)}`)].join(', ');
    const notDrawn = [];
    for (const o of objects) if (otherKind(o)) notDrawn.push(`${clean(o.title) || 'Untitled'}, kind ${clean(xr(o).kind)}: not a step, not counted`);
    for (const t of containers) if (t !== main) notDrawn.push(`${clean(t.title) || 'Untitled'}${clean(xr(t).audience) ? ', audience ' + clean(xr(t).audience) : ''}${clean(xr(t).note) ? ', note ' + clean(xr(t).note) : ''}: a second tutorial, not drawn`);
    const steps = []; let number = 0;
    for (const m of main?.def?.members ?? []) {
        const id = idOf(m), o = byId.get(id);
        if (!o || o.role !== 'object' || otherKind(o) || holder.get(id) !== main.id) continue;
        number++;
        const x = xr(o), order = readOrder(x.order), diagram = clean(x.diagram);
        steps.push({o, x, n: number, order, title: clean(o.title) || `Step ${number}`, diagram, diagramRead: diagram !== '' && readDiagram(diagram), action: clean(x.action), state: clean(x.state), outcome: clean(x.outcome), note: clean(x.note),
            orderNote: written(x.order) !== '' && order === undefined ? `order not read: ${written(x.order)}` : ''});
    }
    for (const o of objects) if (!steps.some(s => s.o === o) && !otherKind(o)) notDrawn.push(`${detail(o)}: ${holder.has(o.id) ? 'in a tutorial that is not drawn' : 'not inside a tutorial'}, not counted`);
    // The cards: numbered steps in the order of their numbers (equal numbers in the order written), then the others in the order written.
    const cards = [...steps.filter(s => s.order !== undefined).sort((a, b) => a.order - b.order || a.n - b.n), ...steps.filter(s => s.order === undefined)];
    const orders = steps.filter(s => s.order !== undefined).map(s => s.order).sort((a, b) => a - b), distinct = [...new Set(orders)];
    const orderLines = main ? [`Orders written: ${orders.length ? orders.join(', ') : 'none'}`] : [];
    for (const d of distinct) { const n = orders.filter(v => v === d).length; if (n > 1) orderLines.push(`order ${d} ${n === 2 ? 'twice' : n + ' times'}`); }
    distinct.forEach((d, i) => { if (i + 1 < distinct.length && distinct[i + 1] > d + 1) orderLines.push(`gap after ${d}`); });
    if (main && orderLines.length === 1 && orders.length) orderLines.push('No order repeated, no gap');
    const withDiagram = steps.filter(s => s.diagramRead).length, noOutcome = steps.filter(s => s.outcome === '').length;
    const caption = `${plural(steps.length, 'step', 'steps')}, ${withDiagram} with a diagram, ${noOutcome} with no outcome`;
    // Sections 4 to 7: the layout. Every item is {bounds, texts: [[text, x, y]]}.
    const left = 32, expected = [], add = (x, y, width, height, texts) => expected.push({bounds: {x, y, width, height}, texts});
    const titleText = main ? (clean(main.title) || 'Untitled tutorial') : '', audienceText = main ? 'For: ' + (clean(xr(main).audience) || 'not written') : '', noteText = main && clean(xr(main).note) ? 'Note: ' + clean(xr(main).note) : '';
    const word1 = Math.max(0, ...cards.flatMap(s => [widest(s.title, 14), widest(s.action, 12), widest(s.state, 12), widest(s.outcome, 12), widest(s.note, 12), widest(s.diagram, 11), widest(s.orderNote, 12)]));
    const wordHead = main ? Math.max(widest(titleText, 18), widest(audienceText, 12), widest(noteText, 11)) : 0;
    const cardW = Math.max(560, 56 + 12 + 16 + word1, wordHead + 16), tw = cardW - 56 - 12, x0 = left + 56;
    let y = 64;
    if (main) {
        const tl = wrap(titleText, cardW, 18), al = wrap(audienceText, cardW, 12), nl = noteText ? wrap(noteText, cardW, 11) : [];
        const y1 = 64 + 24 * tl.length + 4, y2 = y1 + 15 * al.length + 4, h = 24 * tl.length + 4 + 15 * al.length + (nl.length ? 4 + 14 * nl.length : 0);
        add(left, 64, cardW, h, [...tl.map((l, k) => [l, left, 64 + 18 + 24 * k]), ...al.map((l, k) => [l, left, y1 + 12 + 15 * k]), ...nl.map((l, k) => [l, left, y2 + 11 + 14 * k])]);
        y = 64 + h + 12;
    }
    const captionW = whole(caption, 13) + 16; add(left, y, captionW, 28, [[caption, left + 8, y + 19]]); y += 28;
    cards.forEach((s, k) => {
        y += k === 0 ? 16 : 14;
        const texts = [[s.order === undefined ? '?' : String(s.order), left + 12 + 16, y + 10 + 21]];
        let cy = y + 10;
        const tl = wrap(s.title, tw, 14); tl.forEach((l, j) => texts.push([l, x0, cy + 14 + 18 * j])); cy += 18 * tl.length + 4;
        const block = (name, body) => { texts.push([name, x0, cy + 11]); cy += 14; wrap(body, tw, 12).forEach((l, j) => texts.push([l, x0, cy + 12 + 15 * j])); cy += 15 * wrap(body, tw, 12).length + 6; };
        block('Do', s.action || 'not written');
        if (s.state) block('Example state', s.state);
        if (s.orderNote) block('Order', s.orderNote);
        if (s.diagram) {
            texts.push(['Diagram', x0, cy + 11]); cy += 14;
            const ls = wrap(s.diagram, tw - 16, 11); ls.forEach((l, j) => texts.push([l, x0 + 8, cy + 5 + 11 + 14 * j])); cy += 10 + 14 * ls.length + 6;
        }
        texts.push(['You should see', x0, cy + 11]); cy += 14;
        if (s.outcome) { const ls = wrap(s.outcome, tw - 12, 12); ls.forEach((l, j) => texts.push([l, x0 + 6, cy + 6 + 12 + 15 * j])); cy += 12 + 15 * ls.length + 6; }
        else { texts.push(['no outcome', x0 + 6, cy + 6 + 12]); cy += 12 + 15 + 6; }
        if (s.note) block('Note', s.note);
        const h = Math.max(52, cy - y);
        add(left, y, cardW, h, texts);
        if (k < cards.length - 1) add(left + 12 + 15, y + h, 2, 14, []);
        y += h;
    });
    let tableWidest = 0;
    const tbl = (title, headers, rows) => {
        if (!rows.length) return;
        y += 16;
        const widths = headers.map((h, j) => Math.max(64, 12 + Math.max(widest(h, 11), ...rows.map(r => widest(r[j], 12))), Math.min(240, 12 + Math.max(whole(h, 11), ...rows.map(r => whole(r[j], 12)))))), total = widths.reduce((a, b) => a + b, 0), cx = j => left + widths.slice(0, j).reduce((a, b) => a + b, 0);
        tableWidest = Math.max(tableWidest, total);
        add(left, y, Math.max(whole(title, 15), 1), 19, [[title, left, y + 15]]); y += 21;
        const hl = headers.map((h, j) => wrap(h, widths[j] - 12, 11)), hh = Math.max(24, 12 + 14 * Math.max(...hl.map(l => l.length)));
        add(left, y, total, hh, hl.flatMap((ls, j) => ls.map((l, k) => [l, cx(j) + 6, y + 6 + 11 + 14 * k]))); y += hh;
        for (const r of rows) {
            const ls = r.map((t, j) => wrap(t, widths[j] - 12, 12)), h = Math.max(28, 12 + 15 * Math.max(...ls.map(l => l.length)));
            add(left, y, total, h, ls.flatMap((l, j) => l.map((t, k) => [t, cx(j) + 6, y + 6 + 12 + 15 * k]))); y += h;
        }
    };
    const glance = cards.map(s => [s.order === undefined ? '?' : String(s.order), s.title, s.diagram ? (s.diagramRead ? s.diagram : `not read: ${s.diagram}`) : 'none', s.outcome ? 'written' : 'no outcome']);
    tbl('Steps at a glance', ['Order', 'Step', 'Diagram', 'Outcome'], glance);
    const wide = Math.max(cardW, tableWidest, captionW, 360);
    const section = (title, lines) => {
        if (!lines.length) return;
        y += 16;
        const wrapped = lines.map(l => wrap(l, wide - 24, 11)), h = 15 + 6 + wrapped.reduce((a, w) => a + 14 * w.length + 2, 0), texts = [[title, left, y + 15]];
        let ly = y + 15 + 6; for (const w of wrapped) { w.forEach((l, k) => texts.push([l, left + 12, ly + 11 + 14 * k])); ly += 14 * w.length + 2; }
        add(left, y, wide, h, texts); y += h;
    };
    const computed = main ? ['Counts of what is written: the steps are the objects inside the tutorial; a step has a diagram when its diagram text is one line of at most 120 characters, and no outcome when its outcome text is not written.',
        'The cards stand in the order of their order numbers; a step with no readable number follows them, in the order written. Examples are shown, never run: nothing here is run, graded or tracked, and a diagram is only text, never opened.'] : [];
    section('Order check', orderLines); section('How this was computed', computed); section('Not counted', notDrawn);
    return {caption, cards, orders, orderLines, notDrawn, expected, cardW, wide, dark, noteElements: notesIn.length, withDiagram, noOutcome, count: steps.length, main};
}
const near = (a, b) => Math.abs(a - b) < .6;
const items = scene => scene.items.slice(1);
const textsOf = item => item.primitives.filter(p => p.kind === 'text').flatMap(p => p.runs);
function checkCase(slug) {
    const m = model(slug), scene = load(slug), seen = new Set();
    for (const e of m.expected) {
        const item = items(scene).find((i, k) => !seen.has(k) && near(i.bounds.x, e.bounds.x) && near(i.bounds.y, e.bounds.y) && near(i.bounds.width, e.bounds.width) && near(i.bounds.height, e.bounds.height) && JSON.stringify(textsOf(i).map(r => r.text)) === JSON.stringify(e.texts.map(t => t[0])));
        assert.ok(item, `${slug}: item at ${JSON.stringify(e.bounds)} with texts ${JSON.stringify(e.texts.map(t => t[0]))}`);
        seen.add(items(scene).indexOf(item));
        textsOf(item).forEach((r, k) => assert.ok(near(r.x, e.texts[k][1]) && near(r.y, e.texts[k][2]), `${slug}: text ${r.text} at ${r.x},${r.y}, expected ${e.texts[k][1]},${e.texts[k][2]}`));
    }
    assert.equal(items(scene).length, m.expected.length + m.noteElements, `${slug}: the scene holds exactly the items of the model (and the note elements)`);
    return m;
}
test('the worked example of the chapter: 5 steps, 3 with a diagram, 1 with no outcome, orders 1 to 5 with no repeat and no gap', () => {
    const m = model('tutorial-worked');
    assert.equal(m.caption, '5 steps, 3 with a diagram, 1 with no outcome');
    assert.deepEqual(m.cards.map(c => [c.order, c.title, c.diagramRead, c.outcome !== '']), [[1, 'Open a blank board', true, true], [2, 'Add your first card', false, true], [3, 'Add two more cards', true, true], [4, 'Move a card to Doing', true, false], [5, 'Finish a card', false, true]]);
    assert.deepEqual(m.orderLines, ['Orders written: 1, 2, 3, 4, 5', 'No order repeated, no gap']);
    assert.equal(m.cardW, 560);
    checkCase('tutorial-worked');
});
test('the order check: shuffled steps are drawn in order, a number written twice or three times, gaps, a missing order and an order that is not read', () => {
    assert.deepEqual(model('tutorial-shuffled').cards.map(c => c.title), ['First step', 'Second step', 'Third step']);
    assert.deepEqual(model('tutorial-order-twice').orderLines, ['Orders written: 1, 2, 2, 3', 'order 2 twice']);
    assert.deepEqual(model('tutorial-order-twice').cards.map(c => c.title), ['First step', 'Second step', 'Another second step', 'Third step']);
    assert.deepEqual(model('tutorial-order-thrice').orderLines, ['Orders written: 1, 1, 1', 'order 1 3 times']);
    assert.deepEqual(model('tutorial-order-gap').orderLines, ['Orders written: 1, 2, 5, 6, 9', 'gap after 2', 'gap after 6']);
    const missing = model('tutorial-order-missing');
    assert.deepEqual(missing.cards.map(c => c.title), ['First step', 'Second step', 'Unnumbered step']); assert.deepEqual(missing.orderLines, ['Orders written: 1, 2', 'No order repeated, no gap']);
    const bad = model('tutorial-order-bad');
    assert.deepEqual(bad.cards.map(c => [c.title, c.orderNote]), [['Good', ''], ['Letters', 'order not read: abc'], ['Zero', 'order not read: 0'], ['Fraction', 'order not read: 1.5'], ['Too large', 'order not read: 1000']]);
    assert.deepEqual(bad.orderLines, ['Orders written: 1', 'No order repeated, no gap']);
    for (const bad of ['abc', 0, 1.5, 1000, '03', '-1', '', undefined, 1e3, '1 2']) assert.equal(readOrder(bad), undefined, String(bad));
    for (const good of [1, '2', ' 3 ', 999, '999']) assert.ok(readOrder(good) !== undefined, String(good));
    assert.deepEqual(model('tutorial-order-text').cards.map(c => c.order), [1, 2]);
    for (const slug of ['tutorial-shuffled', 'tutorial-order-text', 'tutorial-order-twice', 'tutorial-order-thrice', 'tutorial-order-gap', 'tutorial-order-missing', 'tutorial-order-bad']) checkCase(slug);
});
test('the counts: a diagram is counted when it is read (one line, at most 120 characters) and an outcome when it is written', () => {
    assert.equal(model('tutorial-full').caption, '6 steps, 5 with a diagram, 0 with no outcome');
    assert.equal(model('tutorial-single').caption, '1 step, 0 with a diagram, 0 with no outcome');
    const d = model('tutorial-diagram-bad'); assert.equal(d.withDiagram, 1); assert.equal(d.caption, '3 steps, 1 with a diagram, 0 with no outcome');
    assert.ok(readDiagram('x'.repeat(120))); assert.ok(!readDiagram('x'.repeat(121))); assert.ok(!readDiagram('a\nb')); assert.ok(!readDiagram(''));
    assert.equal(model('tutorial-outcome-missing').noOutcome, 1);
    assert.equal(model('tutorial-steps-limit').count, 41); assert.equal(model('tutorial-grid').count, 40);
    for (const slug of ['tutorial-full', 'tutorial-single', 'tutorial-diagram-bad', 'tutorial-outcome-missing', 'tutorial-diagrams-long', 'tutorial-state-diagram']) checkCase(slug);
});
test('other cases draw what the chapter says: missing and wrong values, kinds, duplicates, nesting, a second tutorial, wrapping, large and dark', () => {
    for (const slug of ['tutorial-action-missing', 'tutorial-step-title-missing', 'tutorial-title-missing', 'tutorial-audience-missing', 'tutorial-kind-tutorial', 'tutorial-kind-step', 'tutorial-text-limit', 'tutorial-steps-limit', 'tutorial-duplicate-title',
        'tutorial-outside-step', 'tutorial-outside-tutorial', 'tutorial-two-tutorials', 'tutorial-outside-object', 'tutorial-empty', 'tutorial-no-steps', 'tutorial-long', 'tutorial-notes-element', 'tutorial-grid', 'tutorial-dark']) checkCase(slug);
});
test('what is not counted is written under the table, and a long word widens every card', () => {
    assert.equal(model('tutorial-kind-step').notDrawn[0], 'Odd one, kind task: not a step, not counted');
    assert.ok(model('tutorial-outside-step').notDrawn[0].startsWith('Stray step, order 9, action Do a stray thing., diagram board-stray, outcome Done.: not inside a tutorial'));
    assert.ok(model('tutorial-two-tutorials').notDrawn.some(l => l.endsWith(': in a tutorial that is not drawn, not counted')));
    assert.ok(model('tutorial-long').cardW > 560);
    assert.equal(model('tutorial-empty').count, 0); assert.deepEqual(model('tutorial-empty').orderLines, []);
});
test('nothing is run, graded, tracked or resolved: the chapter and the picture say so', () => {
    const chapter = readFileSync(path.join(root, 'standard/presentation/rendering-tutorial.md'), 'utf8');
    assert.ok(/never run/.test(chapter) && /never opened/.test(chapter));
    assert.ok(model('tutorial-worked').expected.some(e => e.texts.some(t => /Examples are shown, never run/.test(t[0]))));
});
