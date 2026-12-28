import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';

// Recomputes the worked example and other cases of standard/presentation/rendering-emissions-inventory.md. The model is written from the chapter, not from the code or from the shared module: it reads the factors, the activities, the use links
// and the options of a case, does the exact decimal arithmetic with whole numbers (section 2), lays out the caption, the boundary, the three tables and the lists (sections 3 to 6), and then looks for every item of the model (its bounds, its texts with
// their positions) in the committed scene of the case, and for nothing else. The inputs are the conformance cases themselves (tooling/website/conformance-cases.mjs), referred to by slug.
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
// Section 2: a number is digits with an optional point (no sign, no exponent), at most `ints` digits before the point and `decs` after it; it becomes a whole number of 10^-decs.
export function decimal(v, ints, decs) {
    const t = typeof v === 'number' ? String(v) : typeof v === 'string' ? v.trim() : '';
    const m = /^(\d+)(?:\.(\d+))?$/.exec(t);
    return !m || m[1].length > ints || (m[2] ?? '').length > decs ? undefined : BigInt(m[1] + (m[2] ?? '').padEnd(decs, '0'));
}
export function format(n, scale) { // whole number of 10^-scale as text without trailing zeros
    let s = n.toString(); while (s.length <= scale) s = '0' + s;
    const f = s.slice(s.length - scale).replace(/0+$/, ''); return s.slice(0, s.length - scale) + (f ? '.' + f : '');
}
export function tonnes(kg) { // kg is a whole number of billionths: kg / 1000 is a whole number of 10^-12 t; keep three decimals, half away from zero (never negative here)
    let s = ((kg + 500000000n) / 1000000000n).toString(); while (s.length < 4) s = '0' + s;
    return s.slice(0, s.length - 3) + '.' + s.slice(s.length - 3);
}
const realDate = t => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(t); if (!m) return false; const [y, mo, d] = [+m[1], +m[2], +m[3]], leap = y % 4 === 0 && (y % 100 !== 0 || y % 400 === 0); return mo >= 1 && mo <= 12 && d >= 1 && d <= [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][mo - 1]; };
export function model(slug) {
    const c = cases.find(x => x.slug === slug), opts = c.view?.projection?.options ?? {}, xs = e => e.def?.metadata?.x_emissions ?? {};
    const objects = c.elements.filter(e => e.role === 'object'), notesIn = c.elements.filter(e => e.role === 'note');
    // Section 2: the boundary, the kinds and the limits.
    const start = written(opts.period_start), end = written(opts.period_end);
    const period = (start ? (realDate(start) ? start : `not read: ${start}`) : 'not written') + ' to ' + (end ? (realDate(end) ? end : `not read: ${end}`) : 'not written');
    const facts = [], acts = [], notCounted = [];
    for (const o of objects) {
        const kind = clean(xs(o).kind), name = clean(o.title) || 'Untitled';
        if (!kind) notCounted.push(`${name}: no kind written, not counted`);
        else if (kind === 'factor') { if (facts.length >= 20) notCounted.push(`${name}, factor: more than 20 factors, not counted`); else facts.push(o); }
        else if (kind === 'activity') { if (acts.length >= 40) notCounted.push(`${name}, activity: more than 40 activities, not counted`); else acts.push(o); }
        else notCounted.push(`${name}, kind ${kind}: not an activity or a factor, not counted`);
    }
    const factors = facts.map((o, i) => {
        const x = xs(o), v = written(x.value) === '' ? undefined : decimal(x.value, 6, 6), y = written(x.year);
        return {o, number: i + 1, title: clean(o.title) || `Factor ${i + 1}`, value: v, valueText: written(x.value) === '' ? 'not written' : v === undefined ? `not read: ${written(x.value)}` : format(v, 6), per: clean(x.per), source: clean(x.source), yearText: y === '' ? 'not written' : /^\d{4}$/.test(y) ? y : `not read: ${y}`, usedBy: 0};
    });
    const fIndex = new Map(factors.map((f, i) => [f.o.id, i])), aIndex = new Map(acts.map((a, i) => [a.id, i])), chosen = new Map();
    const nameOf = i => clean(acts[i].title) || `Activity ${i + 1}`;
    for (const l of c.relations ?? []) {
        const k = clean(xs(l).kind);
        if (k && k !== 'uses') { notCounted.push(`Link of kind ${k}: not a use link, not counted`); continue; }
        const a = aIndex.get(l.from), f = fIndex.get(l.to);
        if (a === undefined || f === undefined) { notCounted.push('Use link not counted: it does not run from an activity to a factor'); continue; }
        if (chosen.has(a)) { notCounted.push(`${nameOf(a)} to ${factors[f].title}: the activity already uses ${factors[chosen.get(a)].title}, not counted`); continue; }
        chosen.set(a, f);
    }
    const notComputed = [];
    const activities = acts.map((o, i) => {
        const x = xs(o), title = nameOf(i), s = written(x.scope), amount = written(x.amount) === '' ? undefined : decimal(x.amount, 12, 3), unit = clean(x.unit);
        const f = chosen.has(i) ? chosen.get(i) : -1, fr = f >= 0 ? factors[f] : undefined;
        const a = {o, number: i + 1, title, scope: ['1', '2', '3'].includes(s) ? Number(s) : undefined, scopeText: s === '' ? 'not written' : ['1', '2', '3'].includes(s) ? s : `not read: ${s}`,
            amountText: written(x.amount) === '' ? 'not written' : amount === undefined ? `not read: ${written(x.amount)}` : format(amount, 3), unit, evidence: clean(x.evidence), factorText: 'no factor', kgText: 'not computed', tText: 'not computed', computed: false, kg: 0n};
        if (!fr) notComputed.push(`A${i + 1} ${title}: no factor`);
        else {
            fr.usedBy++; a.factorText = `F${fr.number}: ${fr.valueText} kg CO2e per ${fr.per || 'not written'}`;
            if (fr.per && unit && same(fr.per) !== same(unit)) notComputed.push(`A${i + 1} ${title}: the unit ${unit} differs from the factor's ${fr.per}, no conversion`);
            else if (amount === undefined || fr.value === undefined) notComputed.push(`A${i + 1} ${title}: ${amount === undefined ? 'the amount' : 'the factor value'} is not read`);
            else { a.computed = true; a.kg = amount * fr.value; a.kgText = format(a.kg, 9); a.tText = tonnes(a.kg); }
        }
        return a;
    });
    const totalRow = (label, list, bold) => { const done = list.filter(a => a.computed), sum = done.reduce((t, a) => t + a.kg, 0n); return {label, activities: list.length, computed: done.length, kgText: format(sum, 9), tText: tonnes(sum), bold}; };
    const totals = [1, 2, 3].map(s => totalRow(`Scope ${s}`, activities.filter(a => a.scope === s)));
    const noScope = activities.filter(a => a.scope === undefined); if (noScope.some(a => a.computed)) totals.push(totalRow('No valid scope', noScope));
    totals.push(totalRow('Total', activities, true));
    const caption = `${plural(activities.length, 'activity', 'activities')}, ${plural(factors.length, 'factor', 'factors')}`;
    const boundary = [`Organisation: ${clean(opts.organisation) || 'not written'}`, `Period: ${period}`, `Approach: ${clean(opts.approach) || 'not written'}`];
    // Sections 3 to 6: the layout. Every item is {bounds, texts: [[text, x, y]]}.
    const left = 32, expected = [], add = (x, y, width, height, texts) => expected.push({bounds: {x, y, width, height}, texts});
    const captionW = whole(caption, 13) + 16; add(left, 64, captionW, 28, [[caption, left + 8, 64 + 19]]);
    let y = 64 + 28;
    const heading = text => { y += 16; add(left, y, Math.max(whole(text, 15), 1), 19, [[text, left, y + 15]]); y += 21; };
    heading('Boundary');
    {
        const ls = boundary.map(l => wrap(l, 640 - 24, 12)), count = ls.reduce((s, l) => s + l.length, 0), h = 12 + 15 * count, texts = []; let k = 0;
        for (const l of ls) for (const t of l) { texts.push([t, left + 12, y + 6 + 12 + 15 * k]); k++; }
        add(left, y, 640, h, texts); y += h + 4;
        add(left, y, 640, 14, [["Documentation of the author's arithmetic.", left, y + 11]]); y += 14;
    }
    let tableWidest = 0;
    const tbl = (id, title, headers, rows) => {
        if (!rows.length) return;
        heading(title);
        const widths = headers.map((h, j) => Math.max(64, 12 + Math.max(widest(h, 11), ...rows.map(r => widest(r[j], 12))), Math.min(240, 12 + Math.max(whole(h, 11), ...rows.map(r => whole(r[j], 12)))))), total = widths.reduce((s, v) => s + v, 0), cx = j => left + widths.slice(0, j).reduce((s, v) => s + v, 0);
        tableWidest = Math.max(tableWidest, total);
        const hl = headers.map((h, j) => wrap(h, widths[j] - 12, 11)), hh = Math.max(24, 12 + 14 * Math.max(...hl.map(l => l.length)));
        add(left, y, total, hh, hl.flatMap((ls, j) => ls.map((l, k) => [l, cx(j) + 6, y + 6 + 11 + 14 * k]))); y += hh;
        for (const r of rows) {
            const ls = r.map((t, j) => wrap(t, widths[j] - 12, 12)), h = Math.max(28, 12 + 15 * Math.max(...ls.map(l => l.length)));
            add(left, y, total, h, ls.flatMap((l, j) => l.map((t, k) => [t, cx(j) + 6, y + 6 + 12 + 15 * k]))); y += h;
        }
    };
    const table1 = activities.map(a => [`A${a.number}`, a.title, a.scopeText, a.unit ? `${a.amountText} ${a.unit}` : `${a.amountText} (no unit written)`, a.factorText, a.kgText, a.tText, a.evidence]);
    tbl('activities', 'Activities', ['No.', 'Activity', 'Scope', 'Amount', 'x Factor', '= kg CO2e', '= t CO2e', 'Evidence'], table1);
    const table2 = totals.map(t => [t.label, String(t.activities), String(t.computed), t.kgText, t.tText]);
    tbl('totals', 'Totals', ['Scope', 'Activities', 'Computed', 'kg CO2e', 't CO2e'], table2);
    const table3 = factors.map(f => [`F${f.number}`, f.title, f.valueText, f.per || 'not written', f.source || 'not written', f.yearText, String(f.usedBy)]);
    tbl('factors', 'Factors', ['No.', 'Factor', 'Value (kg CO2e)', 'per', 'Source', 'Year', 'Used by'], table3);
    const wide = Math.max(tableWidest, captionW, 640, 360);
    const section = (title, lines) => {
        if (!lines.length) return;
        y += 16;
        const wrapped = lines.map(l => wrap(l, wide - 24, 11)), h = 15 + 6 + wrapped.reduce((s, w) => s + 14 * w.length + 2, 0), texts = [[title, left, y + 15]];
        let ly = y + 15 + 6; for (const w of wrapped) { w.forEach((l, k) => texts.push([l, left + 12, ly + 11 + 14 * k])); ly += 14 * w.length + 2; }
        add(left, y, wide, h, texts); y += h;
    };
    const how = ['Each value is the amount times the factor value, in kg CO2e (kilograms of carbon dioxide equivalent).', 'Tonnes (t CO2e) are kg CO2e divided by 1000, rounded half away from zero to three decimals.', 'A total adds the unrounded kg CO2e of its activities and rounds once. Nothing is converted between units.'];
    section('How it is computed', how); section('Not computed', notComputed); section('Not counted', notCounted);
    return {caption, boundary, activities, factors, totals, expected, notComputed, notCounted, noteElements: notesIn.length, table1, table2, table3, wide};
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
test('the worked example of the chapter: the caption, the boundary, the products, the rounding and the totals', () => {
    const m = model('emissions-worked');
    assert.equal(m.caption, '3 activities, 2 factors');
    assert.deepEqual(m.boundary, ['Organisation: Corner Bakery Ltd: the bakery and its two shops', 'Period: 2025-01-01 to 2025-12-31', 'Approach: Operational control']);
    assert.deepEqual(m.activities.map(a => [a.kgText, a.tText]), [['8868.8', '8.869'], ['8443.34', '8.443'], ['0.092', '0.000']]);
    assert.deepEqual(m.table2, [['Scope 1', '3', '3', '17312.232', '17.312'], ['Scope 2', '0', '0', '0', '0.000'], ['Scope 3', '0', '0', '0', '0.000'], ['Total', '3', '3', '17312.232', '17.312']]);
    assert.deepEqual(m.table3.map(r => [r[0], r[2], r[3], r[6]]), [['F1', '0.184', 'kWh', '2'], ['F2', '2.68', 'litre', '1']]);
    assert.deepEqual(m.table1[0].slice(0, 7), ['A1', 'Oven gas', '1', '48200 kWh', 'F1: 0.184 kg CO2e per kWh', '8868.8', '8.869']);
    checkCase('emissions-worked');
});
test('exact decimal arithmetic: whole numbers of millionths and billionths, written back without trailing zeros, tonnes rounded half away from zero', () => {
    assert.equal(decimal('3.50', 12, 3), 3500n); assert.equal(decimal(0.233, 6, 6), 233000n); assert.equal(decimal('-1', 12, 3), undefined); assert.equal(decimal('1.2345', 12, 3), undefined); assert.equal(decimal('2,5', 12, 3), undefined);
    assert.equal(format(1234500n, 3), '1234.5'); assert.equal(format(5n, 3), '0.005'); assert.equal(format(4000n, 3), '4'); assert.equal(format(0n, 9), '0');
    assert.deepEqual([1500000000n, 1499999999n, 500000000n, 499999999n, 0n].map(tonnes), ['0.002', '0.001', '0.001', '0.000', '0.000']);
    const r = model('emissions-rounding'); assert.deepEqual(r.activities.map(a => [a.kgText, a.tText]), [['0.4', '0.000'], ['0.4', '0.000']]); assert.deepEqual(r.table2[2], ['Scope 3', '2', '2', '0.8', '0.001']);
    const h = model('emissions-half'); assert.deepEqual(h.activities.map(a => [a.kgText, a.tText]), [['1.5', '0.002'], ['1.499', '0.001'], ['0.5', '0.001'], ['0.499', '0.000']]);
    const d = model('emissions-digits'); assert.deepEqual([d.activities[0].kgText, d.activities[0].tText], ['999999999998999000.000000001', '999999999998999.000']);
    for (const slug of ['emissions-rounding', 'emissions-half', 'emissions-zero', 'emissions-digits']) checkCase(slug);
});
test('totals: all three scopes and Total always, No valid scope only when a computed activity has none, counts of activities and computed, shared factors', () => {
    assert.deepEqual(model('emissions-scopes').table2.map(r => r[0]), ['Scope 1', 'Scope 2', 'Scope 3', 'Total']);
    assert.deepEqual(model('emissions-no-valid-scope').table2.map(r => [r[0], r[1], r[4]]), [['Scope 1', '1', '0.184'], ['Scope 2', '0', '0.000'], ['Scope 3', '0', '0.000'], ['No valid scope', '1', '0.184'], ['Total', '2', '0.368']]);
    assert.deepEqual(model('emissions-scope-bad').table2.map(r => r[0]), ['Scope 1', 'Scope 2', 'Scope 3', 'No valid scope', 'Total']);
    assert.deepEqual(model('emissions-no-factor').table2[2].slice(0, 3), ['Scope 3', '1', '0']); assert.deepEqual(model('emissions-shared-factor').table3.map(r => r[6]), ['2', '0']);
    for (const slug of ['emissions-scopes', 'emissions-no-valid-scope', 'emissions-scope-bad', 'emissions-no-factor', 'emissions-shared-factor']) checkCase(slug);
});
test('what is not computed and what is not counted: no factor, a unit that differs, a second factor, a reversed link, another kind, the limits', () => {
    assert.deepEqual(model('emissions-no-factor').notComputed, ['A2 Staff commuting: no factor']);
    assert.deepEqual(model('emissions-mismatch').notComputed, ["A1 Shop: the unit MWh differs from the factor's kWh, no conversion"]); assert.equal(model('emissions-mismatch').activities[0].kgText, 'not computed');
    assert.equal(model('emissions-unit-case').activities[0].computed, true);
    assert.equal(model('emissions-link-second').notCounted.length, 1); assert.equal(model('emissions-link-reverse').notCounted.length, 1); assert.equal(model('emissions-link-kind').notCounted.length, 1);
    assert.equal(model('emissions-kind-other').notCounted.length, 1); assert.equal(model('emissions-kind-missing').notCounted.length, 1);
    assert.deepEqual([model('emissions-limit-activities').activities.length, model('emissions-limit-activities').notCounted.length], [40, 2]); assert.deepEqual([model('emissions-limit-factors').factors.length, model('emissions-limit-factors').notCounted.length], [20, 1]);
    for (const slug of ['emissions-mismatch', 'emissions-unit-case', 'emissions-link-second', 'emissions-link-reverse', 'emissions-link-kind', 'emissions-kind-other', 'emissions-kind-missing', 'emissions-limit-activities', 'emissions-limit-factors']) checkCase(slug);
});
test('the full inventory, notes of the drawing and the night theme', () => {
    const m = checkCase('emissions-full'); assert.equal(m.caption, '6 activities, 5 factors'); assert.equal(m.noteElements, 1); assert.deepEqual(m.table3.map(r => r[6]), ['1', '2', '1', '1', '1']);
    assert.equal(checkCase('emissions-notes').noteElements, 2); checkCase('emissions-dark');
});
test('other cases draw what the chapter says: missing and wrong values, the boundary, the period, duplicates, nesting, empty, long names', () => {
    for (const slug of ['emissions-single', 'emissions-factors-only', 'emissions-name-missing', 'emissions-amount-missing', 'emissions-amount-bad', 'emissions-unit-missing', 'emissions-evidence-missing', 'emissions-factor-missing', 'emissions-factor-bad',
        'emissions-boundary-missing', 'emissions-period-missing', 'emissions-period-bad', 'emissions-period-order', 'emissions-duplicate', 'emissions-outside', 'emissions-empty', 'emissions-no-options', 'emissions-long']) checkCase(slug);
    assert.deepEqual(model('emissions-amount-bad').activities.map(a => a.amountText), ['not read: lots', 'not read: -5', 'not read: 1.2345', 'not read: 2,5', '100']);
    assert.deepEqual(model('emissions-factor-bad').factors.map(f => [f.valueText, f.yearText]), [['not read: high', '2025'], ['not read: 0.1234567', '2025'], ['0.2', 'not read: recent'], ['0.2', 'not read: 25']]);
    assert.equal(model('emissions-period-bad').boundary[1], 'Period: not read: 2025-02-30 to not read: year end'); assert.equal(model('emissions-period-missing').boundary[1], 'Period: not written to 2025-12-31');
    assert.deepEqual(model('emissions-boundary-missing').boundary.filter((_, i) => i !== 1), ['Organisation: not written', 'Approach: not written']); assert.equal(model('emissions-unit-missing').table1[0][3], '1000 (no unit written)');
    assert.equal(model('emissions-empty').caption, '0 activities, 0 factors');
});
