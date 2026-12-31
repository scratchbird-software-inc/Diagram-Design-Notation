import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';

// Recomputes the worked example and other cases of standard/presentation/rendering-cohort.md. The model is written from the chapter, not from the code or from the shared module: it works out the cells, the percents by
// whole-number arithmetic, the columns and the totals (section 3), sizes the columns (section 4), the heading and the rows (sections 5 and 6), the row all cohorts (section 7), the shade (section 8) and the caption (section 9),
// then looks for every rectangle-shaped cell, text and fill of the model in the committed scene of the case. The inputs are the conformance cases themselves (tooling/website/conformance-cases.mjs).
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
const caps = (n, one) => `${n} ${n === 1 ? one : one + 's'}`;
// Section 3: a percent is count / size rounded to the nearest whole percent, a half up, by whole numbers.
const percentOf = (count, size) => size > 0 ? Math.floor((200 * count + size) / (2 * size)) : undefined;
const RAMP = {light: [[200, 224, 242], [102, 163, 210]], dark: [[10, 36, 60], [42, 110, 163]]};
const shade = (percent, theme) => { const t = Math.max(0, Math.min(100, percent)) / 100, [a, b] = RAMP[theme]; return '#' + a.map((v, i) => Math.round(v + (b[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
export function model(slug) {
    const c = cases.find(x => x.slug === slug), options = c.view?.projection?.options ?? {}, dark = c.view?.style?.theme === 'night';
    const label = (options.period_label ?? 'Period').trim() || 'Period', unit = (options.period_unit ?? '').trim();
    const byId = new Map(c.elements.map(e => [e.id, e]));
    const cohorts = c.elements.filter(e => e.role === 'container').map(e => {
        const x = e.def?.metadata?.x_cohort ?? {}, size = x.size, ps = (e.def?.members ?? []).map(m => byId.get(m.id.replace('conf::', ''))).filter(Boolean);
        const cells = new Map();
        for (const p of ps) { const y = p.def?.metadata?.x_cohort ?? {}; if (Number.isInteger(y.period) && y.period >= 0 && Number.isInteger(y.count) && y.count >= 0 && !cells.has(y.period)) cells.set(y.period, y.count); }
        return {title: (e.title ?? '').trim(), size: Number.isInteger(size) && size >= 0 ? size : undefined, cells};
    });
    const columns = []; const all = cohorts.flatMap(r => [...r.cells.keys()]);
    if (all.length) for (let p = Math.min(...all); p <= Math.max(...all); p++) columns.push(p);
    // Section 3: the row all cohorts counts only the cohorts that have the period written (and a valid size).
    const totals = columns.map(p => { let count = 0, size = 0; for (const r of cohorts) if (r.cells.has(p) && r.size !== undefined) { count += r.cells.get(p); size += r.size; } return {p, count, size, percent: percentOf(count, size), exact: size > 0 ? 100 * count / size : undefined}; });
    const text = (n, pc) => `${n} (${pc === undefined ? 'n/a' : pc + '%'})`;
    const sizeText = r => r.size !== undefined ? 'n = ' + r.size : 'size not written', CAP = 'weighted, cohorts with this period only';
    // Section 4: the columns.
    const nameW = Math.max(120, 12 + Math.max(widest('All cohorts', 13), widest(CAP, 11), widest('Cohort', 11), ...cohorts.map(r => widest(r.title, 13))));
    const sizeW = Math.max(72, 12 + Math.max(widest('Size', 11), ...cohorts.map(r => widest(sizeText(r), 11))));
    const cellTexts = [...cohorts.flatMap(r => [...r.cells].map(([p, n]) => text(n, r.size === undefined ? undefined : percentOf(n, r.size)))), ...totals.map(t => text(t.count, t.percent)), ...totals.map(t => 'of ' + t.size)];
    const colW = columns.length ? Math.max(76, 12 + Math.max(...cellTexts.map(t => whole(t, 12)), ...columns.map(p => whole(String(p), 12)))) : 0;
    const tableW = nameW + sizeW + colW * columns.length, head = label + (unit ? ` (${unit})` : '');
    // Section 5: the heading, two rows when there are columns.
    const headLines = columns.length ? wrap(head, colW * columns.length - 12, 11) : [], head1 = Math.max(24, 12 + 14 * Math.max(1, headLines.length)), headH = columns.length ? head1 + 24 : head1;
    const caption = `${caps(cohorts.length, 'cohort')}, ${caps(columns.length, 'period')}`;
    // Section 6: the rows.
    let y = 64 + 28 + 16 + headH; const rows = [];
    for (const r of cohorts) {
        const nameLines = wrap(r.title, nameW - 12, 13), sizeLines = wrap(sizeText(r), sizeW - 12, 11), h = Math.max(32, 12 + 17 * nameLines.length, 12 + 14 * sizeLines.length);
        rows.push({r, y, h}); y += h;
    }
    // Section 7: the row all cohorts.
    const allLines = wrap('All cohorts', nameW - 12, 13), capLines = wrap(CAP, nameW - 12, 11), allH = Math.max(46, 12 + 17 * allLines.length + 14 * capLines.length);
    return {caption, columns, totals, rows, nameW, sizeW, colW, tableW, headH, head, allY: y, allH, text, dark, percentOf};
}
const near = (a, b) => Math.abs(a - b) < .6;
const items = scene => scene.items.slice(1);
const textsOf = item => item.primitives.filter(p => p.kind === 'text').flatMap(p => p.runs);
const cellItem = (scene, x, y, w, h) => items(scene).find(i => near(i.bounds.x, x) && near(i.bounds.y, y) && near(i.bounds.width, w) && near(i.bounds.height, h));
function checkCase(slug) {
    const m = model(slug), scene = load(slug), theme = m.dark ? 'dark' : 'light', left = 32;
    assert.ok(items(scene).some(i => textsOf(i).some(r => r.text === m.caption)), `caption ${m.caption}`);
    const colX = c => left + m.nameW + m.sizeW + m.colW * c;
    for (const {r, y, h} of m.rows) r.cells.forEach((n, p) => {
        const c = m.columns.indexOf(p), item = cellItem(scene, colX(c), y, m.colW, h);
        assert.ok(item, `${slug}: cell of ${r.title}, period ${p}`);
        const t = textsOf(item)[0], pc = r.size === undefined ? undefined : m.percentOf(n, r.size);
        assert.equal(t.text, m.text(n, pc)); assert.ok(near(t.x, colX(c) + m.colW / 2) && near(t.y, y + h / 2 + 4), `${slug}: text position`);
        const fill = item.primitives.find(q => q.kind === 'path')?.paint.fill;
        assert.equal(fill, r.size ? shade(100 * n / r.size, theme) : '#ffffff', `${slug}: shade of ${r.title}, period ${p}`);
    });
    m.totals.forEach((t, c) => {
        const item = cellItem(scene, colX(c), m.allY, m.colW, m.allH);
        assert.ok(item, `${slug}: all cohorts, period ${t.p}`);
        const texts = textsOf(item).map(r => r.text);
        assert.deepEqual(texts, [m.text(t.count, t.percent), 'of ' + t.size]);
        assert.equal(item.primitives.find(q => q.kind === 'path').paint.fill, t.exact === undefined ? '#ffffff' : shade(t.exact, theme));
    });
}
test('the worked example of the chapter: 100, 50 and 200 members, the row all cohorts is 100%, 60% and 40%', () => {
    const m = model('cohort-uneven');
    assert.deepEqual(m.totals.map(t => [t.p, t.count, t.size, t.percent]), [[0, 350, 350, 100], [1, 90, 150, 60], [2, 40, 100, 40]]);
    assert.equal(m.caption, '3 cohorts, 3 periods');
    checkCase('cohort-uneven');
});
test('rounding: a half rounds up (1 of 8 is 13%), 1 of 3 is 33%, 2 of 3 is 67%', () => {
    assert.deepEqual([[1, 8], [1, 3], [2, 3], [0, 5], [5, 0], [130, 120]].map(([n, s]) => percentOf(n, s)), [13, 33, 67, 0, undefined, 108]);
    checkCase('cohort-rounding');
});
test('the full record: six cohorts, seven periods, the triangle, the label and the unit', () => {
    const m = model('cohort-full');
    assert.equal(m.caption, '6 cohorts, 7 periods'); assert.equal(m.head, 'Month (since sign-up)');
    assert.deepEqual(m.totals.map(t => [t.count, t.size]), [[755, 755], [500, 755], [317, 625], [217, 515], [134, 355], [89, 260], [40, 120]]);
    checkCase('cohort-full');
});
test('other cases draw the cells the chapter says: gaps, no zero period, sizes, over, dark, many', () => {
    for (const slug of ['cohort-one', 'cohort-over', 'cohort-size-zero', 'cohort-size-missing', 'cohort-gap', 'cohort-start-at-one', 'cohort-label-unit', 'cohort-unit-only', 'cohort-long', 'cohort-grid-24', 'cohort-dark', 'cohort-duplicate']) checkCase(slug);
});
test('a period not written is a blank cell, never zero: no text stands in the blank cell', () => {
    const m = model('cohort-full'), scene = load('cohort-full'), left = 32, colX = c => left + m.nameW + m.sizeW + m.colW * c;
    const row = m.rows[5], c = m.columns.indexOf(5);
    assert.equal(row.r.cells.has(5), false);
    const rowItem = items(scene).find(i => near(i.bounds.y, row.y) && near(i.bounds.x, left) && near(i.bounds.width, m.tableW));
    assert.ok(rowItem);
    assert.equal(textsOf(rowItem).filter(t => t.x >= colX(c) && t.x <= colX(c) + m.colW).length, 0, 'no text in the blank cell');
});
