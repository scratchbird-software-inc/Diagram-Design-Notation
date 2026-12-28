import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';

// Recomputes the worked example and other cases of standard/presentation/rendering-circular-returns.md. The model is written from the chapter, not from the code or from the shared module: it reads the
// products and reasons of a case, works out the tables with whole-number arithmetic on thousandths (section 3), the caption and the loop (section 4), sizes the columns and the rows of the tables (section 5),
// lays out the lists (section 6), and then looks for every item of the model (its bounds, its texts with their positions) in the committed scene of the case, and for nothing else. The inputs are the conformance cases themselves
// (tooling/website/conformance-cases.mjs), referred to by slug.
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..');
const dir = path.join(root, 'standard/conformance/scenes');
const load = slug => JSON.parse(readFileSync(path.join(dir, readdirSync(dir).find(f => f.endsWith(`-${slug}.scene.json`))), 'utf8'));
const cases = (await import(pathToFileURL(path.join(root, 'tooling/website/conformance-cases.mjs')))).default;
const estimate = (text, size) => [...text].reduce((sum, ch) => sum + (/[^\u0000-ɏ]/u.test(ch) ? 1 : /[MW@#%]/.test(ch) ? .9 : /[il.,' :;]/.test(ch) ? .4 : .65) * size, 0) + 8;
const words = text => text.split(/\s+/).filter(Boolean);
function wrap(text, limit, size) {
    const lines = []; let current = '';
    for (const word of words(text)) { if (current && estimate(current + ' ' + word, size) > limit) { lines.push(current); current = word; } else current = current ? current + ' ' + word : word; }
    if (current) lines.push(current);
    return lines;
}
const widest = (text, size) => Math.max(0, ...words(text).map(w => Math.ceil(estimate(w, size))));
const whole = (text, size) => Math.ceil(estimate(text, size));
const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
const WORDS = ['resell', 'repair', 'refurbish', 'remanufacture', 'recycle', 'dispose'];
const same = s => String(s).trim().toLowerCase().replace(/\s+/g, ' ');
const clean = v => typeof v === 'string' ? v.trim() : typeof v === 'number' ? String(v) : '';
// Section 3: a quantity is read as whole thousandths from its digits (at most 9 before the point and 3 after); a share is a whole percent, a half up.
export function thousandths(v) {
    const t = typeof v === 'number' ? String(v) : typeof v === 'string' ? v.trim() : '';
    const m = /^(\d{1,9})(?:\.(\d{1,3}))?$/.exec(t);
    return m ? BigInt(m[1] + (m[2] ?? '').padEnd(3, '0')) : undefined;
}
const text3 = t => { const s = t.toString().padStart(4, '0'), f = s.slice(-3).replace(/0+$/, ''); return s.slice(0, -3) + (f ? '.' + f : ''); };
export const percentOf = (part, total) => total > 0n ? Number((part * 200n + total) / (total * 2n)) : undefined;
export function model(slug) {
    const c = cases.find(x => x.slug === slug), byId = new Map(c.elements.map(e => [e.id, e])), dark = c.view?.style?.theme === 'night';
    const reasonsIn = c.elements.filter(e => e.role === 'container'), objects = c.elements.filter(e => e.role === 'object'), notesIn = c.elements.filter(e => e.role === 'note');
    const xr = e => e.def?.metadata?.x_returns ?? {};
    const held = new Map(); // product id -> reason id (the first reason that lists it)
    for (const r of reasonsIn) for (const m of r.def?.members ?? []) { const id = m.id.replace('conf::', ''); if (byId.get(id)?.role === 'object' && !held.has(id)) held.set(id, r.id); }
    const counted = [], reasonTitles = [], groups = []; let reasonNo = 0, productNo = 0;
    const notDrawn = [];
    const written = v => v === undefined || v === null ? '' : String(v).trim();
    const detail = o => [clean(o.title) || 'Untitled', ...[['quantity', xr(o).quantity], ['unit', xr(o).unit], ['disposition', xr(o).disposition], ['assessment', xr(o).assessment], ['recovered', xr(o).recovered], ['recovered unit', xr(o).recovered_unit], ['evidence', xr(o).evidence], ['note', xr(o).note]].filter(([, v]) => written(v) !== '').map(([k, v]) => `${k} ${written(v)}`)].join(', ');
    const otherKind = o => { const k = clean(xr(o).kind); return k !== '' && k !== 'product'; };
    for (const o of objects) if (otherKind(o)) notDrawn.push(`${clean(o.title) || 'Untitled'}, kind ${clean(xr(o).kind)}: not a product, not counted`);
    for (const r of reasonsIn) {
        reasonNo++; reasonTitles.push(clean(r.title) || `Reason ${reasonNo}`);
        const mine = [];
        for (const m of r.def?.members ?? []) {
            const id = m.id.replace('conf::', ''), o = byId.get(id);
            if (!o || o.role !== 'object' || otherKind(o) || held.get(id) !== r.id) continue;
            productNo++;
            const x = xr(o), q = thousandths(x.quantity), unit = clean(x.unit), w = same(written(x.disposition));
            const item = {o, x, title: clean(o.title) || `Product ${productNo}`, reason: reasonTitles.at(-1), qty: q !== undefined && unit ? q : undefined, unit, unitKey: same(unit), disposition: WORDS.includes(w) ? w : ''};
            mine.push(item); counted.push(item);
        }
        groups.push(mine);
    }
    for (const o of objects) if (!held.has(o.id) && !otherKind(o)) notDrawn.push(`${detail(o)}: not inside a reason, not counted`);
    const units = []; for (const p of counted) if (p.qty !== undefined && !units.some(u => u.key === p.unitKey)) units.push({key: p.unitKey, text: p.unit});
    const totals = list => { const t = new Map(); for (const p of list) if (p.qty !== undefined) t.set(p.unitKey, (t.get(p.unitKey) ?? 0n) + p.qty); return t; };
    const table = (title, list, tot) => ({title, count: list.length, lines: units.filter(u => list.some(p => p.qty !== undefined && p.unitKey === u.key)).map(u => {
        const part = list.filter(p => p.qty !== undefined && p.unitKey === u.key).reduce((a, p) => a + p.qty, 0n), total = tot.get(u.key) ?? 0n, pc = percentOf(part, total);
        return [`${text3(part)} ${u.text}`, pc === undefined ? 'n/a' : `${pc}% of ${text3(total)} ${u.text}`];
    })});
    const withDisp = counted.filter(p => p.disposition), usedWords = WORDS.filter(w => withDisp.some(p => p.disposition === w));
    const byReason = reasonsIn.map((r, i) => table(reasonTitles[i], groups[i], totals(counted))), byDisp = usedWords.map(w => table(w, withDisp.filter(p => p.disposition === w), totals(withDisp)));
    const flat = gs => gs.flatMap(g => g.lines.length ? g.lines.map((l, i) => [i ? '' : g.title, i ? '' : String(g.count), l[0], l[1]]) : [[g.title, String(g.count), '', '']]);
    const qtext = p => { const v = p.x.quantity; if (written(v) === '') return 'not written'; const q = thousandths(v); return q === undefined ? `not read: ${written(v)}` : text3(q) + (p.unit ? ' ' + p.unit : ', no unit'); };
    const dtext = p => p.disposition || (written(p.x.disposition) === '' ? 'not written' : `not read: ${written(p.x.disposition)}`);
    const products = counted.map(p => [p.title, p.reason, qtext(p), dtext(p)]);
    const assessments = [], recoveries = [], notes = [];
    reasonsIn.forEach((r, i) => {
        if (clean(xr(r).note)) notes.push(`${reasonTitles[i]}: ${clean(xr(r).note)}`);
        for (const p of groups[i]) {
            if (clean(p.x.assessment)) assessments.push(`${p.title}: ${clean(p.x.assessment)}`);
            const parts = [], unit = clean(p.x.recovered_unit);
            if (written(p.x.recovered) !== '') { const q = thousandths(p.x.recovered); parts.push(q === undefined ? `recovered not read: ${written(p.x.recovered)}${unit ? ' ' + unit : ''}` : `${text3(q)}${unit ? ' ' + unit : ''} recovered`); } else if (unit) parts.push(`recovered unit ${unit}, no quantity`);
            if (clean(p.x.evidence)) parts.push(`Evidence: ${clean(p.x.evidence)}`);
            if (parts.length) recoveries.push(`${p.title}: ${parts.join('. ')}`);
            if (clean(p.x.note)) notes.push(`${p.title}: ${clean(p.x.note)}`);
        }
    });
    const caption = `${plural(counted.length, 'product', 'products')}, ${plural(reasonsIn.length, 'reason', 'reasons')}, ${plural(usedWords.length, 'disposition', 'dispositions')}`;
    const stages = [['Product returned', plural(counted.length, 'product', 'products')], ['Return reason', plural(reasonsIn.length, 'reason', 'reasons')], ['Assessment', `${counted.filter(p => clean(p.x.assessment)).length} assessed`], ['Disposition', plural(usedWords.length, 'disposition', 'dispositions')], ['Recovery', `${counted.filter(p => clean(p.x.evidence)).length} with evidence`]];
    // Sections 4 to 6: the layout. Every item is {bounds, texts: [[text, x, y]]}.
    const left = 32, expected = [], add = (x, y, width, height, texts) => expected.push({bounds: {x, y, width, height}, texts});
    const captionW = whole(caption, 13) + 16; add(left, 64, captionW, 28, [[caption, left + 8, 64 + 19]]);
    const SW = Math.max(120, 24 + Math.max(...stages.map(([t, n]) => Math.max(whole(t, 13), whole(n, 12))))), flowW = 5 * SW + 4 * 36, y0 = 64 + 28 + 16, sx = k => left + k * (SW + 36), mid = y0 + 26;
    stages.forEach(([t, n], k) => add(sx(k), y0, SW, 52, [[t, sx(k) + SW / 2, y0 + 22], [n, sx(k) + SW / 2, y0 + 40]]));
    for (let k = 0; k < 4; k++) add(sx(k) + SW, mid - 5, 36, 10, []);
    add(sx(0) + SW / 2 - 5, y0 + 52, sx(4) - sx(0) + 10, 28, [['next cycle', (sx(4) + SW / 2 + sx(0) + SW / 2) / 2, y0 + 80 - 6]]);
    let y = y0 + 52 + 28, tableWidest = 0;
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
    tbl('Products returned', ['Product', 'Reason', 'Quantity', 'Disposition'], products);
    tbl('By reason', ['Reason', 'Returns', 'Quantity', 'Share'], flat(byReason));
    tbl('By disposition', ['Disposition', 'Returns', 'Quantity', 'Share'], flat(byDisp));
    const wide = Math.max(flowW, tableWidest, captionW, 360);
    const section = (title, lines) => {
        if (!lines.length) return;
        y += 16;
        const wrapped = lines.map(l => wrap(l, wide - 24, 11)), h = 15 + 6 + wrapped.reduce((a, w) => a + 14 * w.length + 2, 0), texts = [[title, left, y + 15]];
        let ly = y + 15 + 6; for (const w of wrapped) { w.forEach((l, k) => texts.push([l, left + 12, ly + 11 + 14 * k])); ly += 14 * w.length + 2; }
        add(left, y, wide, h, texts); y += h;
    };
    section('Assessment', assessments); section('Recovery evidence', recoveries); section('Notes', notes); section('Not counted', notDrawn);
    return {caption, stages, byReason, byDisp, products, assessments, recoveries, notes, notDrawn, expected, SW, wide, dark, noteElements: notesIn.length, counted, usedWords};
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
test('the worked example of the chapter: pieces total 100, kilograms 8.5; the shares by reason and by disposition', () => {
    const m = model('returns-worked');
    assert.equal(m.caption, '5 products, 3 reasons, 3 dispositions');
    assert.deepEqual(m.byReason.map(g => [g.title, g.count, g.lines]), [['Faulty', 2, [['50 pcs', '50% of 100 pcs']]], ['Wrong size', 2, [['12 pcs', '12% of 100 pcs'], ['8.5 kg', '100% of 8.5 kg']]], ['Changed mind', 1, [['38 pcs', '38% of 100 pcs']]]]);
    assert.deepEqual(m.byDisp.map(g => [g.title, g.count, g.lines]), [['resell', 2, [['50 pcs', '50% of 100 pcs']]], ['repair', 1, [['30 pcs', '30% of 100 pcs']]], ['recycle', 2, [['20 pcs', '20% of 100 pcs'], ['8.5 kg', '100% of 8.5 kg']]]]);
    assert.deepEqual(m.stages, [['Product returned', '5 products'], ['Return reason', '3 reasons'], ['Assessment', '1 assessed'], ['Disposition', '3 dispositions'], ['Recovery', '1 with evidence']]);
    checkCase('returns-worked');
});
test('rounding: a half rounds up (12.5 is 13, 87.5 is 88), a third is 33 and two thirds 67, and a share is n/a when its total is 0', () => {
    assert.deepEqual([[1n, 3n], [2n, 3n], [1n, 8n], [7n, 8n], [0n, 5n], [5n, 0n]].map(([a, b]) => percentOf(a, b)), [33, 67, 13, 88, 0, undefined]);
    const m = model('returns-rounding');
    assert.deepEqual(m.byReason.map(g => g.lines.map(l => l[1])), [['33% of 3 box', '13% of 8 crate'], ['67% of 3 box', '88% of 8 crate']]);
    checkCase('returns-rounding');
    assert.deepEqual(model('returns-zero-total').byReason[0].lines, [['0 pcs', 'n/a']]);
    checkCase('returns-zero-total');
});
test('decimals are added exactly and units are compared ignoring capital letters and spaces, never converted', () => {
    const d = model('returns-decimals');
    assert.deepEqual(d.byReason.map(g => g.lines), [[['0.3 kg', '16% of 1.925 kg']], [['1.625 kg', '84% of 1.925 kg']]]);
    assert.equal(thousandths('1.50'), 1500n); assert.equal(thousandths(' 12 '), 12000n); assert.equal(thousandths('-5'), undefined); assert.equal(thousandths('1.2345'), undefined); assert.equal(thousandths('lots'), undefined); assert.equal(thousandths(1234567890), undefined);
    checkCase('returns-decimals');
    const u = model('returns-units');
    assert.deepEqual(u.byReason.map(g => g.lines), [[['5 kg', '83% of 6 kg']], [['1 kg', '17% of 6 kg'], ['5 kilogram', '100% of 5 kilogram'], ['10 pcs', '100% of 10 pcs']]]);
    checkCase('returns-units');
});
test('the full record: four reasons, ten products, all six dispositions, three units and the lists', () => {
    const m = model('returns-full');
    assert.equal(m.caption, '10 products, 4 reasons, 6 dispositions');
    assert.deepEqual(m.byReason.map(g => [g.title, g.count]), [['Faulty', 3], ['Wrong size', 3], ['Changed mind', 2], ['Damaged in transit', 2]]);
    assert.deepEqual(m.byReason[1].lines, [['12 pcs', '8% of 147 pcs'], ['8.5 kg', '100% of 8.5 kg'], ['9 pairs', '100% of 9 pairs']]);
    assert.deepEqual(m.usedWords, ['resell', 'repair', 'refurbish', 'remanufacture', 'recycle', 'dispose']);
    assert.equal(m.recoveries.length, 5); assert.equal(m.assessments.length, 8);
    checkCase('returns-full');
});
test('other cases draw what the chapter says: lists, notes, missing and wrong values, duplicates, nesting, wrapping, large and dark', () => {
    for (const slug of ['returns-single', 'returns-notes', 'returns-recovery', 'returns-no-disposition', 'returns-kind-reason', 'returns-kind-product', 'returns-reason-title-missing', 'returns-product-title-missing', 'returns-quantity-missing',
        'returns-quantity-bad', 'returns-quantity-zero', 'returns-unit-missing', 'returns-disposition-unknown', 'returns-recovery-bad', 'returns-recovery-unit', 'returns-recovery-evidence', 'returns-recovery-unit-alone', 'returns-duplicate-reason',
        'returns-duplicate-product', 'returns-outside-product', 'returns-outside-reason', 'returns-outside-object', 'returns-empty', 'returns-reason-empty', 'returns-long', 'returns-notes-element', 'returns-grid', 'returns-dark']) checkCase(slug);
});
test('the recovery evidence is drawn as written and nothing is derived from it; nothing is added across units', () => {
    const m = model('returns-recovery');
    assert.deepEqual(m.recoveries, ['Toaster: 6.5 kg recovered. Evidence: Weighbridge ticket 4410', 'Kettle: 20 pcs recovered. Evidence: Repair log R-17', 'Lamp: Evidence: Photo of the refurbished lamps']);
    for (const slug of ['returns-full', 'returns-units']) { const g = model(slug); for (const row of [...g.byReason, ...g.byDisp]) assert.equal(new Set(row.lines.map(l => l[0].split(' ').slice(1).join(' '))).size, row.lines.length, 'one line for each unit'); }
});
