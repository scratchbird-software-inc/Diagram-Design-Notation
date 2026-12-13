import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {layoutCells, size, measure} from './grid-model.mjs';

// Recomputes the worked examples of standard/presentation/rendering-timelines.md from the conformance scenes, with the arithmetic written out here
// from the words of the chapter (dates, working days and fiscal quarters are computed independently of the reference code).
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..');
const dir = path.join(root, 'standard/conformance/scenes');
const load = slug => JSON.parse(readFileSync(path.join(dir, readdirSync(dir).find(f => f.endsWith(`-${slug}.scene.json`))), 'utf8'));
const round = v => Math.round(v * 1000) / 1000;
const content = scene => scene.items.filter(i => i.layer === 'content');
const texts = item => item.primitives.filter(p => p.kind === 'text').flatMap(p => p.runs);
const message = scene => content(scene)[0].primitives[0].runs[0].text;
const axisOf = scene => content(scene).find(i => i.primitives.some(p => p.kind === 'path' && /^M[\d.]+,\d+h/.test(p.d)));
const rowItems = scene => content(scene).filter(i => /^conf::t\d+$/.test(i.target));
const bar = item => item.primitives.find(p => p.kind === 'rect' || (p.kind === 'path' && p.paint.fill !== 'none' && /Z$/.test(p.d)));
const caption = scene => content(scene).at(-1);
const DAY = 86400000, utc = d => Date.parse(d);
const PALETTE = ['#337DB7', '#34976E', '#AC6538', '#8259B1', '#967421', '#347D8E', '#AC5573'];
const gridX = axis => axis.primitives.filter(p => p.kind === 'path' && p.paint.stroke === '#dbe3ed').map(p => Number(/^M([\d.]+),/.exec(p.d)[1]));
const labels = axis => texts(axis).map(r => [r.text, r.x]);

// The label column is a grid (rendering-grid.md, section 13): one auto column, padding 12 across and 9 down, lines of 18, rows of at least 40 (the bar and its padding).
const frame = (names, {W = 896, grid = {}} = {}) => {
    const column = (grid.columns ?? []).find(c => c.index === 0) ?? {}, base = {mode: 'auto', min: 120, max: 320, weight: 1}; // the label column is at least 120 wide (rendering-grid.md, section 13)
    let spec = size(column.width, base);
    if (column.min_width !== undefined) spec = {...spec, min: column.min_width};
    if (column.max_width !== undefined) spec = {...spec, max: column.max_width};
    const rowBase = size(grid.row_height, {mode: 'auto', min: 40}), rowSpec = r => { const o = (grid.rows ?? []).find(x => x.index === r); return o?.height === undefined ? rowBase : size(o.height, rowBase); };
    const layout = layoutCells({cells: names.map((text, row) => ({row, column: 0, rowspan: 1, colspan: 1, text, size: 12, weight: 400, lineHeight: 18, wrap: column.wrap})), columns: 1, rows: names.length, specs: [spec], rowSpec, padX: 12, padY: 9});
    const L = layout.widths[0], tops = []; let y = 0; for (const h of layout.heights) { tops.push(y); y += h; }
    return {L, left: 32 + L, width: Math.max(360, W - L - 16), heights: layout.heights, tops, lines: layout.lines, body: y};
};
const namesOf = scene => rowItems(scene).map(r => texts(r).map(t => t.text).join(' '));
const frameOf = (scene, options) => frame(namesOf(scene), options);

// Section 4: the ticks of a date axis (equal steps of whole days), and which of their texts are drawn.
const dateTicks = (first, last, f, {per = 110, text = d => d, at} = {}) => {
    const t0 = utc(first), t1 = utc(last), span = t1 - t0, days = span / DAY, n = Math.max(2, Math.min(7, Math.floor(f.width / per))), step = Math.max(1, Math.ceil(days / n)), dates = [first];
    for (let t = t0 + step * DAY; t < t1; t += step * DAY) dates.push(new Date(t).toISOString().slice(0, 10));
    dates.push(last);
    const xs = dates.map(d => f.left + (at ? at(d) : (utc(d) - t0) / span) * f.width), shown = [];
    let prev = -Infinity;
    dates.forEach((d, i) => { const w = measure(text(d), 10), x = xs[i], l = i === 0 ? x : i === dates.length - 1 ? x - w : x - w / 2; if (i === 0 || i === dates.length - 1 || !(l < prev + 10 || x + w / 2 > f.left + f.width - measure(text(last), 10) - 12)) { shown.push(text(d)); prev = l + w; } });
    return {dates, xs, shown, n, step};
};

test('a timeline of three intervals: an auto label column, an axis of the rest, rows of 40, bars in proportion to the days', () => {
    const s = load('timeline-basic'), axis = axisOf(s), rows = rowItems(s), f = frameOf(s), top = 94;
    assert.deepEqual(f.heights, [40, 40, 40]);
    assert.equal(round(f.L), round(Math.max(120, Math.max(...['Design', 'Build', 'Test'].map(n => measure(n, 12))) + 24)));
    assert.deepEqual(axis.bounds, {x: round(f.left), y: 58, width: round(f.width), height: 162 - 6});
    assert.equal(axis.primitives[0].d, `M${round(f.left)},94h${round(f.width)}`);
    const t0 = utc('2026-01-05'), span = utc('2026-02-27') - t0;
    const plan = [['Design', '2026-01-05', '2026-01-16'], ['Build', '2026-01-12', '2026-02-13'], ['Test', '2026-02-02', '2026-02-27']];
    plan.forEach(([name, a, b], i) => {
        const r = bar(rows[i]), x = f.left + (utc(a) - t0) / span * f.width, x2 = f.left + (utc(b) - t0) / span * f.width;
        assert.equal(round(r.bounds.x), round(x), name);
        assert.equal(round(r.bounds.width), round(x2 - x), name);
        assert.deepEqual([r.bounds.y, r.bounds.height], [top + f.tops[i] + 9, 22]);
        assert.equal(r.paint.fill, PALETTE[i]);
        // The text: padding 12 from the left, centred in the row: top + (40 − 18) / 2 + 9 + 12 × 0.35.
        assert.deepEqual(texts(rows[i]).map(t => [t.text, t.x, round(t.y)]), [[name, 44, round(top + f.tops[i] + 11 + 9 + 4.2)]]);
        assert.equal(rows[i].primitives[0].d, `M32,${top + f.tops[i] + 40}H912`);
        assert.equal(rows[i].primitives[0].paint.stroke, '#e2e8f0');
    });
    const tk = dateTicks('2026-01-05', '2026-02-27', f);
    assert.deepEqual([tk.n, tk.step], [6, 9]);
    assert.deepEqual(labels(axis).map(l => l[0]), tk.shown);
    assert.deepEqual(gridX(axis).map(round), tk.xs.map(round));
    assert.equal(axis.primitives[0].paint.stroke, '#64748b');
    const c = caption(s);
    assert.deepEqual(c.bounds, {x: 32, y: 224, width: round(f.L + f.width), height: 36});
    assert.deepEqual(texts(c).map(r => [r.text, r.x, r.y]), [['Gregorian calendar · UTC · Intervals are end-exclusive; diamonds are milestones.', 32, 242]]);
});

test('milestones are diamonds; an interval is at least 4 wide', () => {
    const s = load('timeline-milestone'), rows = rowItems(s);
    const f = frameOf(s), dia = (x, y) => `M${round(x)},${y}L${round(x + 7)},${y + 11}L${round(x)},${y + 22}L${round(x - 7)},${y + 11}Z`;
    assert.equal(bar(rows[0]).d, dia(f.left, 94 + f.tops[0] + 9));
    assert.equal(bar(rows[2]).d, dia(f.left + f.width, 94 + f.tops[2] + 9));
    assert.deepEqual([bar(rows[0]).paint.fill, bar(rows[0]).paint.stroke], [PALETTE[0], PALETTE[0]]);
    assert.equal(bar(rows[1]).kind, 'rect');
    assert.equal(round(bar(rows[1]).bounds.width), round(f.width));
    // The item holds the bar widened to its text: a milestone at the left of the axis with the label at 44.
    assert.deepEqual([rows[0].bounds.x, round(rows[0].bounds.width)], [44, round(f.left + 4 - 44)]);
});

test('within one day the axis shows the hours in equal parts, and a zone moves the wall clock', () => {
    const s = load('timeline-hours'), axis = axisOf(s);
    // n = min(7, floor(width / 110)) = 6 on this axis (760 wide, the label column being at least 120): n instants after the first, in equal parts of the 7 hours (70 minutes).
    assert.deepEqual(labels(axis).map(l => l[0]), ['09:00', '10:10', '11:20', '12:30', '13:40', '14:50', '16:00']);
    const rows = rowItems(s), f = frameOf(s);
    assert.deepEqual([round(bar(rows[0]).bounds.x), round(bar(rows[0]).bounds.width)], [round(f.left), round(30 / 420 * f.width)]);
    assert.equal(round(bar(rows[1]).bounds.x), round(f.left + 60 / 420 * f.width));
    const ny = load('timeline-newyork');
    // Three hours in 6 equal parts of 30 minutes (the axis is 760 wide, n = 6), written as the wall clock (the minutes cut, not rounded).
    const clock = i => { const m = Math.floor(540 + 180 * i / 6 + 1e-9); return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); };
    assert.deepEqual(labels(axisOf(ny)).map(l => l[0]), [0, 1, 2, 3, 4, 5, 6].map(clock));
    assert.match(texts(caption(ny))[0].text, /^Gregorian calendar · America\/New_York · /);
});

test('dates in a zone are the start of the day there: summer time makes a day 23 hours', () => {
    const s = load('timeline-zone-dates'), axis = axisOf(s);
    // 2026-03-07 and 03-08 start at 05:00Z (UTC-5), 03-09 and 03-10 at 04:00Z (UTC-4, summer time began on 03-08).
    const at = [Date.UTC(2026, 2, 7, 5), Date.UTC(2026, 2, 8, 5), Date.UTC(2026, 2, 9, 4), Date.UTC(2026, 2, 10, 4)], span = at[3] - at[0];
    const f = frameOf(s);
    assert.deepEqual(gridX(axis).map(round), at.map(t => round(f.left + (t - at[0]) / span * f.width)));
    assert.deepEqual(labels(axis).map(l => l[0]), ['2026-03-07', '2026-03-08', '2026-03-09', '2026-03-10']);
    assert.ok(Math.abs((gridX(axis)[2] - gridX(axis)[1]) - (gridX(axis)[1] - gridX(axis)[0])) > 9, 'the short day is narrower');
});

test('the fiscal calendar names the fiscal year and quarter, ticks 200 apart, the axis 16 lower', () => {
    const quarter = (date, f) => { const m = Number(date.slice(5, 7)), y = Number(date.slice(0, 4)) + (f > 1 && m >= f ? 1 : 0); return ` · FY${y} Q${Math.floor(((m - f + 12) % 12) / 3) + 1}`; };
    const s = load('timeline-fiscal'), axis = axisOf(s);
    assert.equal(axis.primitives[0].d, `M${round(frameOf(s).left)},110h${round(frameOf(s).width)}`);
    const f = frameOf(s), tk = dateTicks('2026-01-05', '2026-02-27', f, {per: 200, text: d => d + quarter(d, 7)});
    assert.deepEqual([tk.n, tk.step], [3, 18]);
    assert.deepEqual(labels(axis).map(l => l[0]), tk.shown);
    assert.equal(labels(axis)[0][0], '2026-01-05 · FY2026 Q3');
    const v = load('timeline-fiscal-view'), fv = frameOf(v), tv = dateTicks('2026-01-05', '2026-11-30', fv, {per: 200, text: d => d + quarter(d, 1)});
    assert.deepEqual(labels(axisOf(v)).map(l => l[0]), tv.shown);
    assert.equal(texts(caption(s))[0].text.startsWith('Fiscal calendar · UTC · '), true);
});

// Working days between two dates, counted day by day.
const working = (from, to, weekdays = [1, 2, 3, 4, 5], holidays = []) => {
    let n = 0;
    for (let t = utc(from); t < utc(to); t += DAY) { const d = new Date(t), iso = (d.getUTCDay() + 6) % 7 + 1; if (weekdays.includes(iso) && !holidays.includes(d.toISOString().slice(0, 10))) n++; }
    return n;
};
test('the business calendar counts working days: weekends and holidays take no width', () => {
    const s = load('timeline-business'), rows = rowItems(s), total = working('2026-01-05', '2026-01-23');
    assert.equal(total, 14);
    const f = frameOf(s), at = d => f.left + working('2026-01-05', d) / total * f.width;
    assert.deepEqual(rows.map(r => [bar(r).bounds.x, bar(r).bounds.width]), [['2026-01-05', '2026-01-09'], ['2026-01-09', '2026-01-19'], ['2026-01-19', '2026-01-23']].map(([a, b]) => [round(at(a)), round(at(b) - at(a))]));
    assert.match(texts(caption(s))[0].text, / Non-working weekdays and holidays are excluded\.$/);
    // Ticks on a Sunday and a Saturday sit at the end of the Friday before them.
    const grid = gridX(axisOf(s)).map(round);
    assert.ok(grid.includes(round(at('2026-01-11'))) && round(at('2026-01-11')) === round(at('2026-01-10')));
    const h = load('timeline-business-holiday'), holidays = ['2026-01-12', '2026-01-13'], total2 = working('2026-01-05', '2026-01-23', [1, 2, 3, 4, 5], holidays);
    assert.equal(total2, 12);
    assert.deepEqual(rowItems(h).map(r => round(bar(r).bounds.width)), [['2026-01-05', '2026-01-09'], ['2026-01-09', '2026-01-19'], ['2026-01-19', '2026-01-23']].map(([a, b]) => round(working(a, b, [1, 2, 3, 4, 5], holidays) / total2 * f.width)));
    const d = load('timeline-business-days'), total3 = working('2026-01-05', '2026-01-12', [1, 2, 3]);
    assert.equal(total3, 3);
    assert.equal(gridX(axisOf(d)).filter(x => round(x) === round(frameOf(d).left + frameOf(d).width)).length, 3);
    // 7 days, n = 6, a tick every second day; the working days are Monday to Wednesday, so the ticks from Friday on all sit at the right end.
    const td = dateTicks('2026-01-05', '2026-01-12', frameOf(d), {at: x => working('2026-01-05', x, [1, 2, 3]) / total3});
    assert.deepEqual(labels(axisOf(d)).map(l => l[0]), td.shown);
    assert.deepEqual(td.shown, ['2026-01-05', '2026-01-07', '2026-01-12']);
});

test('the label column is as wide as its widest label up to 320 and wraps there; the axis is at least 360 wide and follows a declared width', () => {
    const long = load('timeline-label-long'), a = axisOf(long), fl = frameOf(long);
    assert.equal(round(a.bounds.x), round(fl.left));
    assert.equal(fl.L, 320, 'the label is wider than 320 on one line, so the column stops at 320');
    assert.deepEqual(fl.heights, [54, 40], 'two lines, and one');
    const capped = load('timeline-label-capped'), c = axisOf(capped), fc = frameOf(capped);
    assert.equal(fc.L, 320);
    assert.equal(c.bounds.x, 32 + 320);
    assert.equal(c.bounds.width, 896 - 320 - 16);
    const first = rowItems(capped)[0];
    assert.equal(texts(first).length, fc.lines[0].length, 'the long label wraps in as many lines as the model says');
    assert.ok(texts(first).length >= 2);
    assert.equal(round(texts(first)[1].y - texts(first)[0].y), 18);
    const h = Math.max(40, fc.lines[0].length * 18 + 18);
    assert.equal(fc.heights[0], h);
    assert.equal(first.primitives[0].d, `M32,${94 + h}H912`);
    assert.equal(bar(first).bounds.y, 94 + (h - 22) / 2);
    const nr = load('timeline-narrow'), fn = frameOf(nr, {W: 500});
    assert.equal(fn.L, 320);
    assert.equal(500 - fn.L - 16 < 360, true);
    assert.equal(axisOf(nr).bounds.width, 360);
    assert.equal(round(axisOf(load('timeline-width')).bounds.width), round(1200 - frameOf(load('timeline-width'), {W: 1200}).L - 16));
});

test('colours are the chart palette in order and repeat after seven', () => {
    const rows = rowItems(load('timeline-many'));
    assert.equal(rows.length, 9);
    rows.forEach((r, i) => assert.equal(bar(r).paint.fill, PALETTE[i % 7], 'row ' + i));
});

test('records can name their fields, be ordered and be filtered', () => {
    const k = rowItems(load('timeline-keys'));
    assert.deepEqual(k.map(r => texts(r)[0].text), ['Build', 'Test']);
    assert.deepEqual(rowItems(load('timeline-order')).map(r => texts(r)[0].text), ['Test', 'Build', 'Design']);
    assert.deepEqual(rowItems(load('timeline-filter')).map(r => texts(r)[0].text), ['Design', 'Test']);
});

test('a dependency joins the right edge of one bar to the left edge of the next; it can run back over the bars', () => {
    const s = load('timeline-dependency'), rows = rowItems(s), links = content(s).filter(i => /^conf::d\d$/.test(i.target));
    assert.equal(links.length, 2);
    const a = bar(rows[0]).bounds, b = bar(rows[1]).bounds, x = a.x + a.width, y = a.y + 11, x2 = b.x, y2 = b.y + 11;
    assert.equal(links[0].primitives[0].d, `M${round(x)},${y}h8V${y2}H${round(x2)}`);
    assert.equal(links[0].primitives[1].d, `M${round(x2 - 6)},${y2 - 4}L${round(x2)},${y2}L${round(x2 - 6)},${y2 + 4}Z`);
    assert.deepEqual([links[0].primitives[0].paint.stroke, links[0].primitives[1].paint.fill], ['#64748b', '#64748b']);
    assert.ok(x2 < x, 'Build starts before Design ends: the link goes back');
    const outside = load('timeline-dependency-outside');
    assert.equal(content(outside).filter(i => /^conf::d/.test(i.target)).length, 0);
    assert.equal(rowItems(outside).length, 2);
});

test('the ticks of several years are whole days apart', () => {
    const y = load('timeline-years'), f = frameOf(y), tk = dateTicks('2024-01-01', '2027-12-31', f);
    assert.deepEqual([tk.n, tk.step], [6, 244]);
    assert.deepEqual(labels(axisOf(y)).map(l => l[0]), tk.shown);
    assert.deepEqual(tk.dates.slice(0, 3), ['2024-01-01', '2024-09-01', '2025-05-03']);
});

test('errors replace the timeline by their message', () => {
    for (const [slug, m] of [
        ['timeline-order-error', 'Timeline end cannot precede start.'],
        ['timeline-date-error', 'Timezone/date UTC: Timeline dates must be ISO dates or zoned timestamps.'],
        ['timeline-calendar-error', 'Timeline calendar must be gregorian, fiscal or business.'],
    ]) { const s = load(slug); assert.equal(content(s).length, 1, slug); assert.equal(message(s), m, slug); assert.deepEqual([content(s)[0].primitives[0].runs[0].x, content(s)[0].primitives[0].runs[0].y], [40, 82]); }
    assert.match(message(load('timeline-zone-error')), /^Timezone\/date Mars\/Olympus: /);
});

// The label column as a grid (rendering-grid.md, section 13): each setting checked against the model of `frame`.
const GRID_SETTINGS = {
    'timeline-grid-stripes': {stripes: {odd: '#f8fafc', even: '#e0f2fe'}},
    'timeline-grid-header': {header: {visible: true}, columns: [{index: 0, title: 'TASK'}]},
    'timeline-grid-widths': {row_height: 56, columns: [{index: 0, width: 140}]},
    'timeline-grid-max': {columns: [{index: 0, max_width: 120}]},
    'timeline-grid-align': {align: 'right', valign: 'top', row_height: 60},
};
const gridFrame = (slug, names) => frame(names ?? namesOf(load(slug)), {grid: GRID_SETTINGS[slug]});
test('stripes fill the whole row, odd rows first', () => {
    const s = load('timeline-grid-stripes'), rows = rowItems(s), f = gridFrame('timeline-grid-stripes');
    rows.forEach((r, i) => { const stripe = r.primitives[0]; assert.equal(stripe.kind, 'rect'); assert.deepEqual(stripe.bounds, {x: 32, y: 94 + f.tops[i], width: round(f.L + f.width), height: 40}); assert.equal(stripe.paint.fill, i % 2 === 0 ? '#f8fafc' : '#e0f2fe'); });
});
test('a header over the label column fills the band of the axis, with the title in its font', () => {
    const s = load('timeline-grid-header'), f = frameOf(s), head = content(s).find(i => texts(i).some(t => t.text === 'TASK'));
    assert.deepEqual(head.bounds, {x: 32, y: 58, width: round(f.L), height: 36});
    assert.equal(head.primitives[0].paint.fill, '#f3f4f6');
    const t = texts(head)[0];
    assert.deepEqual([t.x, t.style['font-size'], t.style['font-weight'], t.style.fill], [44, 11, 700, '#334155']);
    // valign middle: the band is 36 high, the line 17 (11 + 6).
    assert.equal(round(t.y), round(58 + (36 - 17) / 2 + 8.5 + 11 * .35));
    assert.equal(content(load('timeline-basic')).some(i => texts(i).some(t => t.text === 'TASK')), false, 'no header unless it is asked for');
});
test('a fixed column and fixed rows; a maximum width wraps the labels', () => {
    const w = load('timeline-grid-widths'), fw = gridFrame('timeline-grid-widths');
    assert.deepEqual([fw.L, fw.heights], [140, [56, 56, 56]]);
    assert.equal(axisOf(w).bounds.x, 32 + 140);
    assert.deepEqual(rowItems(w).map(r => r.primitives[0].d), [150, 206, 262].map(y => `M32,${y}H912`));
    assert.ok(fw.lines[0].length > 2 && texts(rowItems(w)[0]).length === fw.lines[0].length, 'the long label wraps in the fixed column');
    const m = load('timeline-grid-max'), fm = gridFrame('timeline-grid-max');
    assert.equal(fm.L, 120);
    assert.equal(axisOf(m).bounds.x, 32 + 120);
    assert.deepEqual(rowItems(m).map(r => texts(r).length), fm.lines.map(l => l.length));
});
test('labels are aligned across and down inside their cell', () => {
    const s = load('timeline-grid-align'), rows = rowItems(s), f = gridFrame('timeline-grid-align');
    rows.forEach((r, i) => { const t = texts(r)[0]; assert.equal(t.style['text-anchor'], 'end'); assert.equal(round(t.x), round(32 + f.L - 12)); assert.equal(round(t.y), round(94 + f.tops[i] + 9 + 9 + 12 * .35)); });
});
test('colours of a column, a row and a cell, and the font of the labels', () => {
    const s = load('timeline-grid-overrides'), rows = rowItems(s), names = namesOf(s);
    // 14 at weight 600: the column is as wide as the widest label measured so.
    const L = Math.max(120, Math.max(...names.map(n => measure(n, 14, 600))) + 24);
    assert.equal(round(axisOf(s).bounds.x), round(32 + L));
    assert.deepEqual(rows[0].primitives[0].bounds, {x: 32, y: 94, width: round(L), height: 40});
    assert.equal(rows[0].primitives[0].paint.fill, '#fef9c3');
    assert.deepEqual(rows[1].primitives.slice(0, 2).map(p => [p.bounds.width, p.paint.fill]), [[880, '#dcfce7'], [round(L), '#fef9c3']]);
    assert.equal(rows[2].primitives[0].paint.fill, '#fee2e2', 'the cell replaces the column');
    const t = texts(rows[2])[0];
    assert.deepEqual([t.style.fill, t.style['font-size'], t.style['font-weight'], t.style['text-anchor']], ['#7f1d1d', 14, 600, 'middle']);
    assert.equal(texts(rows[0])[0].style.fill, '#1e3a8a');
});
test('a grid that cannot be drawn replaces the timeline by its message', () => {
    for (const [slug, m] of [
        ['timeline-grid-error-merge', 'The rows of a timeline cannot be merged.'],
        ['timeline-grid-error-column', 'A grid column index is beyond the last column.'],
        ['timeline-grid-error-field', 'The columns of a timeline are named by their index.'],
        ['timeline-grid-error-cell', 'A grid cell is outside the grid.'],
    ]) { const s = load(slug); assert.equal(content(s).length, 1, slug); assert.equal(message(s), m, slug); }
});
