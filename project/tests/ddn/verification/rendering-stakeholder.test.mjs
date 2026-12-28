import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';

// Recomputes the worked example and other cases of standard/presentation/rendering-stakeholder-map.md. The model is written from the chapter, not from the code or from the shared module: it reads the stakeholders,
// the relationships and the options of a case, reads the values as whole hundredths and places the discs (section 3), lays out the grid, the circle and the lines (sections 4 and 5), sizes the tables and the lists
// (sections 6 and 7), and then looks for every item of the model (its bounds, its texts with their positions) in the committed scene of the case, and for nothing else. The inputs are the conformance cases themselves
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
const same = s => String(s).trim().toLowerCase().replace(/\s+/g, ' ');
const clean = v => typeof v === 'string' ? v.trim() : typeof v === 'number' ? String(v) : '';
const written = v => v === undefined || v === null ? '' : String(v).trim();
const r2 = v => Math.round(v * 100) / 100;
// Section 3: a value is read as whole hundredths (an optional minus sign, at most 6 digits, at most 2 decimals); a scale number is a whole number of at most 4 digits.
export function hundredths(v) {
    const t = typeof v === 'number' ? String(v) : typeof v === 'string' ? v.trim() : '';
    const m = /^(-?)(\d{1,6})(?:\.(\d{1,2}))?$/.exec(t);
    return m ? (m[1] ? -1 : 1) * Number(m[2] + (m[3] ?? '').padEnd(2, '0')) : undefined;
}
const text2 = h => { const s = Math.abs(h), f = String(s % 100).padStart(2, '0').replace(/0+$/, ''); return (h < 0 ? '-' : '') + Math.floor(s / 100) + (f ? '.' + f : ''); };
const wholeNumber = v => { const t = typeof v === 'number' ? String(v) : typeof v === 'string' ? v.trim() : ''; return /^-?\d{1,4}$/.test(t) ? Number(t) : undefined; };
export function model(slug) {
    const c = cases.find(x => x.slug === slug), byId = new Map(c.elements.map(e => [e.id, e])), opts = c.view?.projection?.options ?? {};
    const xs = e => e.def?.metadata?.x_stakeholder ?? {};
    const objects = c.elements.filter(e => e.role === 'object'), notesIn = c.elements.filter(e => e.role === 'note');
    // The scale and the names (section 3).
    const xName = clean(opts.x_axis) || 'interest', yName = clean(opts.y_axis) || 'influence';
    let min = 1, max = 5; const a = written(opts.scale_min) === '' ? 1 : wholeNumber(opts.scale_min), b = written(opts.scale_max) === '' ? 5 : wholeNumber(opts.scale_max);
    if (a !== undefined && b !== undefined && a < b && b - a <= 10) { min = a; max = b; }
    const span = max - min, counted = objects.filter(o => !(clean(xs(o).kind) && clean(xs(o).kind) !== 'stakeholder'));
    const notDrawn = objects.filter(o => !counted.includes(o)).map(o => `${clean(o.title) || 'Untitled'}, kind ${clean(xs(o).kind)}: not a stakeholder, not counted`);
    const read = v => { if (written(v) === '') return {text: 'not written'}; const h = hundredths(v); if (h === undefined) return {text: `not read: ${written(v)}`}; if (h < min * 100 || h > max * 100) return {text: `${text2(h)} (outside the scale)`}; return {h, text: text2(h)}; };
    const people = counted.map((o, i) => { const x = read(xs(o).x), y = read(xs(o).y), ok = x.h !== undefined && y.h !== undefined; return {o, number: i + 1, title: clean(o.title) || `Stakeholder ${i + 1}`, role: clean(xs(o).role), concerns: clean(xs(o).concerns), note: clean(xs(o).note), x: ok ? x.h : undefined, y: ok ? y.h : undefined, xt: x.text, yt: y.text, links: 0}; });
    const index = new Map(people.map((p, i) => [p.o.id, i]));
    // The relationships: both ends counted and different; the lines of a pair are the first three written.
    const rels = [], pairs = new Map();
    for (const r of c.relations ?? []) {
        const k = clean(xs(r).kind), type = clean(xs(r).type);
        if (k && k !== 'relation') { notDrawn.push(`Relationship of kind ${k}${type ? ', type ' + type : ''}: not a relationship, not counted${clean(xs(r).note) ? ': ' + clean(xs(r).note) : ''}`); continue; }
        const f = index.get(r.from), t = index.get(r.to), note = clean(xs(r).note);
        if (f === undefined || t === undefined) { notDrawn.push(`Relationship not drawn, an end is not a stakeholder${type ? ', type ' + type : ''}${note ? ': ' + note : ''}`); continue; }
        if (f === t) { notDrawn.push(`Relationship not drawn, both ends are ${people[f].title}${type ? ', type ' + type : ''}${note ? ': ' + note : ''}`); continue; }
        rels.push({r, f, t, type, directed: same(written(xs(r).direction)) === 'directed', note}); people[f].links++; people[t].links++;
        const id = Math.min(f, t) + '-' + Math.max(f, t); pairs.set(id, (pairs.get(id) ?? 0) + 1);
    }
    const seenPair = new Map();
    rels.forEach((q, i) => { const id = Math.min(q.f, q.t) + '-' + Math.max(q.f, q.t), j = seenPair.get(id) ?? 0; seenPair.set(id, j + 1); q.number = i + 1; q.slot = j < 3 ? j : -1; q.lines = Math.min(pairs.get(id), 3); });
    const place = new Map(); people.forEach((p, i) => { if (p.x !== undefined) { const id = p.x + ',' + p.y; place.set(id, [...(place.get(id) ?? []), i]); } });
    const n = people.length, caption = `${plural(n, 'stakeholder', 'stakeholders')}, ${plural(rels.length, 'relationship', 'relationships')}`;
    // Sections 4 to 7: the layout. Every item is {bounds, texts: [[text, x, y, anchor?]]}.
    const left = 32, expected = [], add = (x, y, width, height, texts) => expected.push({bounds: {x, y, width, height}, texts});
    const captionW = whole(caption, 13) + 16; add(left, 64, captionW, 28, [[caption, left + 8, 64 + 19]]);
    const ay = 64 + 28 + 16, title = `${yName} by ${xName}`;
    add(left, ay, Math.max(whole(title, 15), 1), 19, [[title, left, ay + 15]]);
    const block = (top, text, limit) => { const ls = wrap(text, limit, 11); add(left, top, limit, 14 * ls.length, ls.map((l, k) => [l, left, top + 11 + 14 * k])); return 14 * ls.length; };
    const yCapH = block(ay + 25, `${yName}: ${min} at the bottom, ${max} at the top`, 376);
    const py = ay + 25 + yCapH + 6, px = left + 56, tx = t => r2(px + 16 + (t - min) * 288 / span), ty = t => r2(py + 320 - 16 - (t - min) * 288 / span), ticks = Array.from({length: span + 1}, (_, k) => min + k);
    const plot = [...ticks.map(t => [String(t), tx(t), py + 320 + 14]), ...ticks.map(t => [String(t), px - 6, r2(ty(t) + 4)])];
    for (const [text, right, upper] of [[`low ${xName}, high ${yName}`, false, true], [`high ${xName}, high ${yName}`, true, true], [`low ${xName}, low ${yName}`, false, false], [`high ${xName}, low ${yName}`, true, false]]) {
        const ls = wrap(text, 148, 11), first = upper ? py + 14 : py + 320 - 6 - 14 * (ls.length - 1);
        ls.forEach((l, k) => plot.push([l, right ? px + 320 - 6 : px + 6, first + 14 * k]));
    }
    add(left, py - 8, 400, 8 + 320 + 20, plot);
    const disc = (cx, cy, number) => add(r2(cx - 11), r2(cy - 11), 22, 22, [[String(number), cx, r2(cy + 4)]]);
    for (const p of people) if (p.x !== undefined) { const g = place.get(p.x + ',' + p.y); disc(r2(px + 16 + (p.x - min * 100) * 288 / (span * 100) + (g.indexOf(p.number - 1) - (g.length - 1) / 2) * 26), r2(py + 320 - 16 - (p.y - min * 100) * 288 / (span * 100)), p.number); }
    const xCapTop = py + 320 + 22, xCapH = block(xCapTop, `${xName}: ${min} at the left, ${max} at the right`, 376);
    const authorTop = xCapTop + xCapH + 4, authorH = block(authorTop, "Author's assessment; not a measurement.", 376);
    const heightA = authorTop + authorH - ay, bx = left + 432, R = Math.max(110, 10 * n);
    let heightB = 0, rowW = 400;
    if (n) {
        add(bx, ay, whole('Relationships', 15), 19, [['Relationships', bx, ay + 15]]);
        const cx = bx + 11 + R, cy = ay + 25 + 11 + R, spot = people.map((_, k) => [r2(cx + R * Math.cos(-Math.PI / 2 + 2 * Math.PI * k / n)), r2(cy + R * Math.sin(-Math.PI / 2 + 2 * Math.PI * k / n))]);
        for (const q of rels) {
            if (q.slot < 0) continue;
            const lo = Math.min(q.f, q.t), hi = Math.max(q.f, q.t), A = spot[lo], B = spot[hi], len = Math.hypot(B[0] - A[0], B[1] - A[1]) || 1, u = [(B[0] - A[0]) / len, (B[1] - A[1]) / len], nrm = [-u[1], u[0]], o = (q.slot - (q.lines - 1) / 2) * 8, t0 = Math.sqrt(121 - o * o);
            const S = [r2(A[0] + nrm[0] * o + u[0] * t0), r2(A[1] + nrm[1] * o + u[1] * t0)], E = [r2(B[0] + nrm[0] * o - u[0] * t0), r2(B[1] + nrm[1] * o - u[1] * t0)];
            const sh = (q.slot - (q.lines - 1) / 2) * 34, M = [r2((S[0] + E[0]) / 2 + u[0] * sh), r2((S[1] + E[1]) / 2 + u[1] * sh)], bb = {x: r2(M[0] - 15), y: r2(M[1] - 8), w: 30, h: 16};
            const x0 = Math.min(Math.min(S[0], E[0]) - 5, bb.x), y0 = Math.min(Math.min(S[1], E[1]) - 5, bb.y), x1 = Math.max(Math.max(S[0], E[0]) + 5, bb.x + 30), y1 = Math.max(Math.max(S[1], E[1]) + 5, bb.y + 16);
            add(r2(x0), r2(y0), r2(x1 - x0), r2(y1 - y0), [['R' + q.number, M[0], r2(M[1] + 4)]]);
        }
        people.forEach((p, k) => disc(spot[k][0], spot[k][1], p.number));
        heightB = 25 + 22 + 2 * R; rowW = 432 + 22 + 2 * R;
    }
    let y = ay + Math.max(heightA, heightB), tableWidest = 0;
    const tbl = (heading, headers, rows) => {
        if (!rows.length) return;
        y += 16;
        const widths = headers.map((h, j) => Math.max(64, 12 + Math.max(widest(h, 11), ...rows.map(r => widest(r[j], 12))), Math.min(240, 12 + Math.max(whole(h, 11), ...rows.map(r => whole(r[j], 12)))))), total = widths.reduce((s, v) => s + v, 0), cx = j => left + widths.slice(0, j).reduce((s, v) => s + v, 0);
        tableWidest = Math.max(tableWidest, total);
        add(left, y, Math.max(whole(heading, 15), 1), 19, [[heading, left, y + 15]]); y += 21;
        const hl = headers.map((h, j) => wrap(h, widths[j] - 12, 11)), hh = Math.max(24, 12 + 14 * Math.max(...hl.map(l => l.length)));
        add(left, y, total, hh, hl.flatMap((ls, j) => ls.map((l, k) => [l, cx(j) + 6, y + 6 + 11 + 14 * k]))); y += hh;
        for (const r of rows) {
            const ls = r.map((t, j) => wrap(t, widths[j] - 12, 12)), h = Math.max(28, 12 + 15 * Math.max(...ls.map(l => l.length)));
            add(left, y, total, h, ls.flatMap((l, j) => l.map((t, k) => [t, cx(j) + 6, y + 6 + 12 + 15 * k]))); y += h;
        }
    };
    const table1 = people.map(p => [String(p.number), p.title, p.role, p.xt, p.yt, String(p.links)]);
    tbl('Stakeholders', ['No.', 'Stakeholder', 'Role', xName, yName, 'Links'], table1);
    const table2 = rels.map(q => [`R${q.number}`, `${q.f + 1} ${people[q.f].title}`, `${q.t + 1} ${people[q.t].title}`, q.type || 'not written', q.directed ? 'directed, from to' : 'undirected']);
    tbl('Relationships', ['No.', 'From', 'To', 'Type', 'Direction'], table2);
    const wide = Math.max(rowW, tableWidest, captionW, 360);
    const section = (heading, lines) => {
        if (!lines.length) return;
        y += 16;
        const wrapped = lines.map(l => wrap(l, wide - 24, 11)), h = 15 + 6 + wrapped.reduce((s, w) => s + 14 * w.length + 2, 0), texts = [[heading, left, y + 15]];
        let ly = y + 15 + 6; for (const w of wrapped) { w.forEach((l, k) => texts.push([l, left + 12, ly + 11 + 14 * k])); ly += 14 * w.length + 2; }
        add(left, y, wide, h, texts); y += h;
    };
    const concerns = people.filter(p => p.concerns).map(p => `${p.number}. ${p.title}: ${p.concerns}`);
    const notes = [...people.filter(p => p.note).map(p => `${p.number}. ${p.title}: ${p.note}`), ...rels.filter(q => q.note).map(q => `R${q.number}: ${q.note}`)];
    section('Concerns', concerns); section('Notes', notes); section('Not drawn', notDrawn);
    return {caption, xName, yName, min, max, people, rels, expected, concerns, notes, notDrawn, noteElements: notesIn.length, table1, table2, place, R};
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
test('the worked example of the chapter: the places of the three discs, the caption, the links and the tables', () => {
    const m = model('stakeholder-worked');
    assert.equal(m.caption, '3 stakeholders, 3 relationships');
    const scene = load('stakeholder-worked'), disc = n => { const i = items(scene).find(it => it.primitives.some(p => p.kind === 'text' && p.runs[0].text === String(n) && p.runs[0].style['text-anchor'] === 'middle' && it.bounds.width === 22 && it.bounds.x < 460)); return [i.bounds.x + 11, i.bounds.y + 11]; };
    assert.deepEqual([1, 2, 3].map(disc), [[392, 241], [320, 385], [248, 169]]);
    assert.deepEqual(m.people.map(p => [p.xt, p.yt, p.links]), [['5', '4', 3], ['4', '2', 1], ['3', '5', 2]]);
    assert.deepEqual(m.table2.map(r => r.slice(0, 3)), [['R1', '3 Developer', '1 Council'], ['R2', '1 Council', '3 Developer'], ['R3', '2 Residents', '1 Council']]);
    assert.deepEqual(m.rels.map(q => [q.slot, q.lines]), [[0, 2], [1, 2], [0, 1]]);
    checkCase('stakeholder-worked');
});
test('values are read as hundredths, written back without trailing zeros, and placed on a linear scale with 16 free at each edge', () => {
    assert.equal(hundredths('3.50'), 350); assert.equal(hundredths(2.25), 225); assert.equal(hundredths(' -3 '), -300); assert.equal(hundredths('2,5'), undefined); assert.equal(hundredths(1.234), undefined); assert.equal(hundredths('high'), undefined);
    assert.equal(text2(350), '3.5'); assert.equal(text2(-50), '-0.5'); assert.equal(text2(400), '4');
    const m = model('stakeholder-decimals'); assert.deepEqual(m.people.map(p => [p.xt, p.yt]), [['2.5', '4.25'], ['2.25', '3.5'], ['4', '1.1']]);
    checkCase('stakeholder-decimals');
    const e = load('stakeholder-edge'), centres = items(e).filter(i => i.bounds.width === 22 && i.bounds.x < 460).map(i => [i.bounds.x + 11, i.bounds.y + 11]);
    assert.deepEqual(centres.map(c => c[0]).sort((a, b) => a - b), [104, 104, 392, 392]);
    checkCase('stakeholder-edge');
});
test('a scale of other numbers: ticks, negative values, a scale given by one end, and the scale 1 to 5 when it is not read', () => {
    assert.deepEqual([model('stakeholder-custom-scale').min, model('stakeholder-custom-scale').max], [0, 10]);
    assert.deepEqual([model('stakeholder-negative-scale').min, model('stakeholder-negative-scale').max], [-3, 3]);
    assert.deepEqual([model('stakeholder-scale-only-max').min, model('stakeholder-scale-only-max').max], [1, 3]);
    for (const slug of ['stakeholder-scale-bad', 'stakeholder-scale-order', 'stakeholder-scale-steps']) assert.deepEqual([model(slug).min, model(slug).max], [1, 5], slug);
    for (const slug of ['stakeholder-custom-scale', 'stakeholder-negative-scale', 'stakeholder-scale-only-max', 'stakeholder-scale-bad', 'stakeholder-scale-order', 'stakeholder-scale-steps']) checkCase(slug);
});
test('stakeholders with the same two values stand side by side, 26 apart, centred on the place', () => {
    const m = model('stakeholder-same-place'); assert.deepEqual([...m.place.values()].map(g => g.length), [3, 1]);
    const s = load('stakeholder-same-place'), xsOf = [1, 2, 3].map(n => items(s).find(i => i.bounds.width === 22 && i.bounds.x < 460 && textsOf(i)[0].text === String(n)).bounds.x + 11);
    assert.deepEqual([xsOf[1] - xsOf[0], xsOf[2] - xsOf[1], xsOf[1]], [26, 26, 88 + 16 + 2 * 72]);
    checkCase('stakeholder-same-place');
});
test('relationships: up to three lines for one pair 8 apart with badges 34 apart, the arrowhead at the second end, nothing drawn for a fourth', () => {
    assert.deepEqual(model('stakeholder-pair-three').rels.map(q => [q.slot, q.lines]), [[0, 3], [1, 3], [2, 3]]);
    assert.deepEqual(model('stakeholder-pair-limit').rels.map(q => [q.slot, q.lines]), [[0, 3], [1, 3], [2, 3], [-1, 3]]);
    assert.equal(model('stakeholder-pair-limit').table2.length, 4);
    for (const slug of ['stakeholder-pair-three', 'stakeholder-pair-limit', 'stakeholder-directed']) checkCase(slug);
    const d = load('stakeholder-directed'), heads = items(d).filter(i => i.primitives.some(p => p.kind === 'path' && p.paint.fill !== 'none' && p.paint.fill !== undefined && /^M[^L]*L[^L]*L[^L]*Z$/.test(p.d)) && i.bounds.x > 460).length;
    assert.equal(heads, 2 + 0, 'two directed relationships have an arrowhead (a third is undirected and a fourth has no direction)');
});
test('the full map: seven stakeholders, six relationships, notes and the lists', () => {
    const m = checkCase('stakeholder-full');
    assert.equal(m.caption, '7 stakeholders, 6 relationships'); assert.deepEqual(m.people.map(p => p.links), [4, 1, 2, 1, 1, 2, 1]);
    assert.equal(m.concerns.length, 7); assert.equal(m.notes.length, 2);
    checkCase('stakeholder-dark');
});
test('other cases draw what the chapter says: missing and wrong values, kinds, ends, duplicates, nesting, empty, notes, wrapping and the large case', () => {
    for (const slug of ['stakeholder-single', 'stakeholder-no-relations', 'stakeholder-relation-self', 'stakeholder-relation-end', 'stakeholder-kind', 'stakeholder-name-missing', 'stakeholder-value-missing', 'stakeholder-value-bad', 'stakeholder-value-outside',
        'stakeholder-axis-same', 'stakeholder-duplicate', 'stakeholder-type-missing', 'stakeholder-direction-wrong', 'stakeholder-outside', 'stakeholder-empty', 'stakeholder-notes', 'stakeholder-long', 'stakeholder-grid']) checkCase(slug);
    assert.deepEqual(model('stakeholder-value-bad').people.map(p => [p.xt, p.yt]), [['2', '4'], ['not read: high', '2'], ['3', 'not read: 1.234'], ['not read: 2,5', '3']]);
    assert.deepEqual(model('stakeholder-value-outside').people.map(p => [p.xt, p.yt]).slice(1), [['7 (outside the scale)', '2'], ['3', '0 (outside the scale)']]);
    assert.equal(model('stakeholder-kind').people.length, 2); assert.equal(model('stakeholder-grid').R, 240);
});
