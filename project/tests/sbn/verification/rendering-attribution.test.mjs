import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';

// Recomputes the worked example and other cases of standard/presentation/rendering-attribution.md. The model is written from the chapter, not from the code or from the shared module: it works out the shares of each
// model by the formulas of section 3, the credit, the percents and the totals, sizes the label cell, the chips and the table columns (sections 4 to 6), places every row and chip, then looks for the item, the text and the fill of the
// model in the committed scene of the case. The inputs are the conformance cases themselves (tooling/website/conformance-cases.mjs).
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
// Section 3: a number is written rounded to two decimals, a half up, without trailing zeros; a percent is rounded to the nearest whole percent, a half up.
const written = x => String(Math.floor(x * 100 + .5 + 1e-9) / 100);
const percentOf = (credit, total) => total > 0 ? Math.floor(100 * credit / total + .5 + 1e-9) : undefined;
const pc = p => p === undefined ? 'n/a' : p + '%';
// The shares of a journey under one model, from the formulas of the chapter (they add up to 1).
function shares(model, touches, first, last, half) {
    const n = touches.length;
    if (model === 'first') return touches.map((_, i) => i === 0 ? 1 : 0);
    if (model === 'last') return touches.map((_, i) => i === n - 1 ? 1 : 0);
    if (model === 'linear') return touches.map(() => 1 / n);
    if (model === 'position') {
        if (n === 1) return [1];
        if (n === 2) return first + last === 0 ? [.5, .5] : [first / (first + last), last / (first + last)];
        return touches.map((_, i) => i === 0 ? first / 100 : i === n - 1 ? last / 100 : (100 - first - last) / (n - 2) / 100);
    }
    const w = touches.map(t => Math.pow(2, -t.day / half)), sum = w.reduce((a, b) => a + b, 0);
    return w.map(v => v / sum);
}
const RULES = {first: 'first: all credit to the first touch', last: 'last: all credit to the last touch', linear: 'linear: equal shares'};
export function model(slug) {
    const c = cases.find(x => x.slug === slug), o = c.view?.projection?.options ?? {}, dark = c.view?.style?.theme === 'night';
    const unit = (o.value_unit ?? '').trim(), byId = new Map(c.elements.map(e => [e.id, e])), NONE = '(no channel written)';
    const listed = String(o.attribution_models ?? '').split(',').map(s => s.trim()).filter(Boolean);
    const models = listed.filter((m, i) => ['first', 'last', 'linear', 'position', 'decay'].includes(m) && listed.indexOf(m) === i);
    const first = Number(o.position_first), last = Number(o.position_last), half = Number(o.decay_half_life);
    const okPosition = Number.isFinite(first) && Number.isFinite(last) && first >= 0 && last >= 0 && first <= 100 && last <= 100 && first + last <= 100, okDecay = Number.isFinite(half) && half > 0;
    const journeys = c.elements.filter(e => e.role === 'container').map(e => {
        const x = e.def?.metadata?.x_attribution ?? {}, ts = (e.def?.members ?? []).map(m => byId.get(m.id.replace('conf::', ''))).filter(t => t && t.role === 'object' && [undefined, 'touch'].includes(t.def?.metadata?.x_attribution?.kind)).map(t => { const y = t.def?.metadata?.x_attribution ?? {}; return {channel: (y.channel ?? '').trim(), day: y.day, note: y.note}; });
        const value = x.value === undefined ? 1 : (typeof x.value === 'number' && x.value >= 0 ? x.value : undefined);
        return {title: (e.title ?? '').trim(), value, isDefault: x.value === undefined, written: x.value, touches: ts, note: x.note, kind: x.kind !== undefined && x.kind !== 'journey' ? 'Kind not read: ' + x.kind : ''};
    });
    const channels = []; for (const j of journeys) for (const t of j.touches) if (!channels.includes(t.channel)) channels.push(t.channel);
    const columns = [];
    for (const m of models) {
        if (m === 'position' && !okPosition) continue; if (m === 'decay' && !okDecay) continue;
        const credit = channels.map(() => 0); let total = 0, counted = 0;
        for (const j of journeys) {
            if (j.value === undefined || !j.touches.length) continue;
            if (m === 'decay' && j.touches.some(t => !(typeof t.day === 'number' && t.day >= 0))) continue;
            shares(m, j.touches, first, last, half).forEach((s, i) => { credit[channels.indexOf(j.touches[i].channel)] += s * j.value; }); total += j.value; counted++;
        }
        columns.push({m, credit, total, counted, rule: RULES[m] ?? (m === 'position' ? `position: first ${first}%, last ${last}%, the rest shared equally` : `decay: credit halves for every ${half} days before the conversion`)});
    }
    const touchesAll = journeys.flatMap(j => j.touches);
    const caption = `${plural(journeys.length, 'journey', 'journeys')}, ${plural(touchesAll.length, 'touch', 'touches')}, ${plural(models.length, 'model', 'models')}`;
    const valueText = j => j.value === undefined ? 'value not read: ' + j.written : 'value ' + written(j.value) + (unit ? ' ' + unit : '') + (j.isDefault ? ' (default)' : '');
    const dayText = t => t.day === undefined ? '' : typeof t.day === 'number' && t.day >= 0 ? 'day ' + t.day : 'day not read: ' + t.day;
    const name = ch => ch || NONE;
    // Section 4: the label cell, the chip, the chain.
    const jW = Math.max(120, 12 + Math.max(-Infinity, ...journeys.map(j => Math.max(widest(j.title, 13), widest(valueText(j), 11), widest(j.kind, 11)))));
    const chipW = Math.max(84, 12 + Math.max(0, ...touchesAll.map(t => Math.max(widest(name(t.channel), 12), widest(dayText(t), 11)))));
    const chain = Math.min(10, Math.max(1, ...journeys.map(j => j.touches.length))), chainW = 12 + chain * chipW + (chain - 1) * 28, rowW = jW + chainW;
    // Section 6: the table columns.
    const nameW = Math.max(120, 12 + Math.max(widest('Channel', 11), widest('Total', 13), ...channels.map(ch => widest(name(ch), 13))));
    const cellText = (v, total) => `${written(v)} (${pc(percentOf(v, total))})`, totalText = col => `${written(col.total)} (${col.total > 0 ? '100%' : 'n/a'})`;
    const texts = columns.flatMap(col => [...col.credit.map(v => cellText(v, col.total)), totalText(col), plural(col.counted, 'journey', 'journeys')]);
    const colW = columns.length ? Math.max(96, 12 + Math.max(...texts.map(t => whole(t, 12)), ...columns.map(col => Math.max(widest(col.m, 12), widest(col.rule, 11))))) : 0;
    const tableW = nameW + colW * columns.length, capW = whole(caption, 13) + 16, wide = Math.max(rowW, tableW, capW, 360);
    // Section 5: the rows.
    let y = 64 + 28 + 16; const rows = [];
    for (const j of journeys) {
        const titleH = Math.max(32, 12 + 17 * wrap(j.title, jW - 12, 13).length + 14 * (wrap(valueText(j), jW - 12, 11).length + wrap(j.kind, jW - 12, 11).length));
        const chips = j.touches.map(t => { const n = wrap(name(t.channel), chipW - 12, 12), d = wrap(dayText(t), chipW - 12, 11); return {t, n, d, h: Math.max(32, 12 + 15 * n.length + 14 * d.length)}; });
        const groups = []; for (let k = 0; k < chips.length; k += 10) groups.push(chips.slice(k, k + 10));
        const lineHs = groups.map(g => Math.max(...g.map(c => c.h))), areaH = 12 + (lineHs.length ? lineHs.reduce((a, b) => a + b, 0) + 8 * (lineHs.length - 1) : 14), h = Math.max(titleH, areaH);
        rows.push({j, y, h, groups, lineHs}); y += h + 6;
    }
    if (rows.length) y -= 6;
    return {caption, channels, columns, rows, jW, chipW, rowW, nameW, colW, tableW, wide, tableY: y, dark, name, dayText, valueText, cellText, totalText, written, percentOf, wrap, unit};
}
const near = (a, b) => Math.abs(a - b) < .6;
const items = scene => scene.items.slice(1);
const textsOf = item => item.primitives.filter(p => p.kind === 'text').flatMap(p => p.runs);
const itemAt = (scene, x, y, w, h) => items(scene).find(i => near(i.bounds.x, x) && near(i.bounds.y, y) && near(i.bounds.width, w) && near(i.bounds.height, h));
function checkCase(slug) {
    const m = model(slug), scene = load(slug), left = 32, chipFill = m.dark ? '#0a243c' : '#c8e0f2';
    assert.ok(items(scene).some(i => textsOf(i).some(r => r.text === m.caption)), `${slug}: caption ${m.caption}`);
    for (const {j, y, h, groups, lineHs} of m.rows) {
        const row = itemAt(scene, left, y, m.rowW, h);
        assert.ok(row, `${slug}: the row of ${j.title}`);
        assert.ok(textsOf(row).some(r => r.text === m.valueText(j) || m.wrap(m.valueText(j), m.jW - 12, 11).includes(r.text)), `${slug}: the value of ${j.title}`);
        let gy = y + 6;
        groups.forEach((g, gi) => { g.forEach((c, k) => {
            const cx = left + m.jW + 6 + k * (m.chipW + 28), cy = gy + (lineHs[gi] - c.h) / 2, chip = itemAt(scene, cx, cy, m.chipW, c.h);
            assert.ok(chip, `${slug}: chip ${k + 1} of ${j.title} at ${cx}, ${cy}`);
            assert.deepEqual(textsOf(chip).map(r => r.text), [...c.n, ...c.d]);
            assert.ok(near(textsOf(chip)[0].x, cx + m.chipW / 2) && near(textsOf(chip)[0].y, cy + 6 + 12), `${slug}: chip text position`);
            assert.equal(chip.primitives.find(q => q.kind === 'path').paint.fill, chipFill, `${slug}: chip fill`);
        }); gy += lineHs[gi] + 8; });
    }
    if (!m.columns.length || !m.channels.length) return;
    // The table: the heading text, then the rows, found by their bounds.
    let y = m.tableY + 16;
    const exactLines = m.wrap('A channel is its name exactly as written: capital letters count, so Email and email are two channels.', m.wide - 24, 11);
    y += 15 + 6 + 14 * exactLines.length + 6;
    const ruleLines = m.columns.map(c => m.wrap(c.rule, m.colW - 12, 11)), hH = Math.max(32, 12 + 15 + 14 * Math.max(...ruleLines.map(r => r.length)));
    const head = itemAt(scene, left, y, m.tableW, hH);
    assert.ok(head, `${slug}: the heading row of the table`);
    m.columns.forEach((c, k) => { const cx = left + m.nameW + m.colW * k + m.colW / 2, ts = textsOf(head).filter(r => near(r.x, cx)); assert.deepEqual(ts.map(r => r.text), [c.m, ...ruleLines[k]]); });
    y += hH;
    const rowOf = (name, cells, second, bold) => {
        const nameLines = m.wrap(name, m.nameW - 12, 13), h = Math.max(second ? 46 : 32, 12 + 17 * nameLines.length), item = itemAt(scene, left, y, m.tableW, h);
        assert.ok(item, `${slug}: the table row ${name}`);
        cells.forEach((t, k) => { const cx = left + m.nameW + m.colW * k + m.colW / 2, ts = textsOf(item).filter(r => near(r.x, cx)); assert.equal(ts[0].text, t); assert.ok(near(ts[0].y, second ? y + h / 2 - 2 : y + h / 2 + 4), `${slug}: ${name} cell position`); if (second) assert.equal(ts[1].text, second[k]); });
        y += h;
    };
    m.channels.forEach((ch, i) => rowOf(m.name(ch), m.columns.map(c => m.cellText(c.credit[i], c.total)), undefined, false));
    rowOf('Total', m.columns.map(c => m.totalText(c)), m.columns.map(c => plural(c.counted, 'journey', 'journeys')), true);
}
test('the worked example of the chapter: 70 shared over touches 14, 7 and 0 days before the conversion', () => {
    const m = model('attribution-worked'), col = n => m.columns.find(c => c.m === n);
    assert.equal(m.caption, '1 journey, 3 touches, 3 models');
    assert.deepEqual(col('linear').credit.map(v => m.written(v)), ['23.33', '23.33', '23.33']);
    assert.deepEqual(col('position').credit.map(v => m.written(v)), ['28', '28', '14']);
    assert.deepEqual(col('decay').credit.map(v => m.written(v)), ['10', '20', '40']);
    for (const c of m.columns) assert.equal(m.written(c.total), '70');
    checkCase('attribution-worked');
});
test('the full record: five journeys, six channels, five models, exact credit', () => {
    const m = model('attribution-full'), col = n => m.columns.find(c => c.m === n).credit.map(v => m.written(v));
    assert.equal(m.caption, '5 journeys, 15 touches, 5 models');
    assert.deepEqual(m.channels, ['Display ad', 'Email', 'Paid search', 'Social', 'Direct', 'Referral']);
    assert.deepEqual(col('first'), ['120', '60', '200', '80', '0', '150']);
    assert.deepEqual(col('last'), ['0', '0', '320', '0', '290', '0']);
    assert.deepEqual(col('linear'), ['70', '120', '270', '40', '80', '30']);
    assert.deepEqual(col('position'), ['63', '97.29', '251', '44', '94.71', '60']);
    assert.deepEqual(col('decay'), ['39.29', '127.41', '286.44', '26.75', '121.89', '8.24']);
    assert.deepEqual(m.columns.find(c => c.m === 'linear').credit.map(v => m.percentOf(v, 610)), [11, 20, 44, 7, 13, 5]);
    checkCase('attribution-full');
});
test('each model alone, position with one touch and with two, a channel touched twice, the default value', () => {
    for (const slug of ['attribution-first', 'attribution-last', 'attribution-linear', 'attribution-position', 'attribution-decay', 'attribution-position-one', 'attribution-position-two', 'attribution-twice', 'attribution-default-value', 'attribution-case-names']) checkCase(slug);
    const two = model('attribution-position-two').columns[0].credit.map(v => model('attribution-position-two').written(v));
    assert.deepEqual(two, ['34.29', '25.71'], 'two touches: 40 and 30 scaled to 40/70 and 30/70 of 60');
    const twice = model('attribution-twice'), lin = twice.columns.find(c => c.m === 'linear').credit.map(v => twice.written(v));
    assert.deepEqual(twice.channels, ['Social', 'Email'], 'a channel stands once'); assert.deepEqual(lin, ['80', '40']);
    assert.equal(model('attribution-default-value').valueText(model('attribution-default-value').rows[0].j), 'value 1 USD (default)');
});
test('what cannot be worked out is left out and written, the other columns are drawn', () => {
    for (const slug of ['attribution-no-touches', 'attribution-no-models', 'attribution-model-unknown', 'attribution-model-twice', 'attribution-weights-missing', 'attribution-weights-range', 'attribution-weights-sum', 'attribution-halflife-missing', 'attribution-halflife-bad', 'attribution-day-missing', 'attribution-day-negative', 'attribution-value-bad', 'attribution-channel-missing']) checkCase(slug);
    const day = model('attribution-day-missing'), decay = day.columns.find(c => c.m === 'decay');
    assert.equal(decay.counted, 1); assert.equal(day.written(decay.total), '80'); assert.equal(day.columns.find(c => c.m === 'linear').counted, 2);
    assert.deepEqual(model('attribution-weights-missing').columns.map(c => c.m), ['first']);
});
test('other cases draw what the chapter says: wrapping, a chain of twelve, kinds, nesting, notes, 12 journeys by 8 touches, dark', () => {
    for (const slug of ['attribution-kind', 'attribution-outside', 'attribution-in-journey', 'attribution-in-touch', 'attribution-duplicate', 'attribution-long', 'attribution-chain-wrap', 'attribution-notes-element', 'attribution-grid', 'attribution-dark']) checkCase(slug);
    const wrapped = model('attribution-chain-wrap'); assert.equal(wrapped.rows[0].groups.length, 2); assert.deepEqual(wrapped.rows[0].groups.map(g => g.length), [10, 2]);
    const grid = model('attribution-grid'); assert.equal(grid.rows.length, 12); assert.equal(grid.channels.length, 10); assert.equal(grid.columns.length, 5); assert.ok(grid.rows.every(r => r.j.touches.length === 8));
});
test('a touch with no channel is drawn as (no channel written); the table has a row of that name', () => {
    const m = model('attribution-channel-missing'); assert.deepEqual(m.channels.map(m.name), ['Email', '(no channel written)']); checkCase('attribution-channel-missing');
});
