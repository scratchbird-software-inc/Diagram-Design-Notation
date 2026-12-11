import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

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

test('a timeline of three intervals: label column 180, axis 700, rows of 42, bars in proportion to the days', () => {
    const s = load('timeline-basic'), axis = axisOf(s), rows = rowItems(s);
    assert.deepEqual(axis.bounds, {x: 212, y: 58, width: 700, height: 162});
    assert.equal(axis.primitives[0].d, 'M212,94h700');
    assert.equal(896 - 180 - 16, 700);
    const t0 = utc('2026-01-05'), span = utc('2026-02-27') - t0;
    const plan = [['Design', '2026-01-05', '2026-01-16'], ['Build', '2026-01-12', '2026-02-13'], ['Test', '2026-02-02', '2026-02-27']];
    plan.forEach(([name, a, b], i) => {
        const r = bar(rows[i]), x = 212 + (utc(a) - t0) / span * 700, x2 = 212 + (utc(b) - t0) / span * 700;
        assert.equal(round(r.bounds.x), round(x), name);
        assert.equal(round(r.bounds.width), round(x2 - x), name);
        assert.deepEqual([r.bounds.y, r.bounds.height], [104 + 42 * i, 22]);
        assert.equal(r.paint.fill, PALETTE[i]);
        assert.deepEqual(texts(rows[i]).map(t => [t.text, t.x, t.y]), [[name, 35, 119 + 42 * i]]);
        assert.equal(rows[i].primitives[0].d, `M32,${136 + 42 * i}H912`);
        assert.equal(rows[i].primitives[0].paint.stroke, '#e2e8f0');
    });
    // The ticks: n = min(7, floor(700 / 110)) = 6, 53 days, step ceil(53 / 6) = 9.
    const days = 53, n = Math.max(2, Math.min(7, Math.floor(700 / 110))), step = Math.ceil(days / n);
    assert.deepEqual([n, step], [6, 9]);
    const ticks = ['2026-01-05', ...[1, 2, 3, 4, 5].map(k => new Date(t0 + k * step * DAY).toISOString().slice(0, 10)), '2026-02-27'];
    assert.deepEqual(labels(axis).map(l => l[0]), ticks);
    assert.deepEqual(gridX(axis).map(round), ticks.map(d => round(212 + (utc(d) - t0) / span * 700)));
    assert.deepEqual(texts(axis).map(r => r.style['text-anchor']), ['start', 'middle', 'middle', 'middle', 'middle', 'middle', 'end']);
    assert.deepEqual(texts(axis).map(r => [r.y, r.style['font-size']]).filter((_, i) => i < 2), [[84, 10], [84, 10]]);
    assert.equal(axis.primitives[0].paint.stroke, '#64748b');
    const c = caption(s);
    assert.deepEqual(c.bounds, {x: 32, y: 230, width: 880, height: 36});
    assert.deepEqual(texts(c).map(r => [r.text, r.x, r.y]), [['Gregorian calendar · UTC · Intervals are end-exclusive; diamonds are milestones.', 32, 248]]);
});

test('milestones are diamonds; an interval is at least 4 wide', () => {
    const s = load('timeline-milestone'), rows = rowItems(s);
    assert.equal(bar(rows[0]).d, 'M212,104L219,115L212,126L205,115Z');
    assert.equal(bar(rows[2]).d, 'M912,188L919,199L912,210L905,199Z');
    assert.deepEqual([bar(rows[0]).paint.fill, bar(rows[0]).paint.stroke], [PALETTE[0], PALETTE[0]]);
    assert.equal(bar(rows[1]).kind, 'rect');
    assert.equal(bar(rows[1]).bounds.width, 700);
    // The item holds the bar widened to its text: a milestone at 212 with the label at 35.
    assert.deepEqual([rows[0].bounds.x, rows[0].bounds.width], [35, 181]);
});

test('within one day the axis shows the hours in equal parts, and a zone moves the wall clock', () => {
    const s = load('timeline-hours'), axis = axisOf(s);
    assert.deepEqual(labels(axis).map(l => l[0]), ['09:00', '10:10', '11:20', '12:30', '13:40', '14:50', '16:00']);
    const rows = rowItems(s);
    assert.deepEqual([bar(rows[0]).bounds.x, bar(rows[0]).bounds.width], [212, round(30 / 420 * 700)]);
    assert.equal(bar(rows[1]).bounds.x, 212 + 60 / 420 * 700);
    const ny = load('timeline-newyork');
    assert.deepEqual(labels(axisOf(ny)).map(l => l[0]), ['09:00', '09:30', '10:00', '10:30', '11:00', '11:30', '12:00']);
    assert.match(texts(caption(ny))[0].text, /^Gregorian calendar · America\/New_York · /);
});

test('dates in a zone are the start of the day there: summer time makes a day 23 hours', () => {
    const s = load('timeline-zone-dates'), axis = axisOf(s);
    // 2026-03-07 and 03-08 start at 05:00Z (UTC-5), 03-09 and 03-10 at 04:00Z (UTC-4, summer time began on 03-08).
    const at = [Date.UTC(2026, 2, 7, 5), Date.UTC(2026, 2, 8, 5), Date.UTC(2026, 2, 9, 4), Date.UTC(2026, 2, 10, 4)], span = at[3] - at[0];
    assert.deepEqual(gridX(axis).map(round), at.map(t => round(212 + (t - at[0]) / span * 700)));
    assert.deepEqual(labels(axis).map(l => l[0]), ['2026-03-07', '2026-03-08', '2026-03-09', '2026-03-10']);
    assert.ok(Math.abs((gridX(axis)[2] - gridX(axis)[1]) - (gridX(axis)[1] - gridX(axis)[0])) > 9, 'the short day is narrower');
});

test('the fiscal calendar names the fiscal year and quarter, ticks 200 apart, the axis 16 lower', () => {
    const quarter = (date, f) => { const m = Number(date.slice(5, 7)), y = Number(date.slice(0, 4)) + (f > 1 && m >= f ? 1 : 0); return ` · FY${y} Q${Math.floor(((m - f + 12) % 12) / 3) + 1}`; };
    const s = load('timeline-fiscal'), axis = axisOf(s);
    assert.equal(axis.primitives[0].d, 'M212,110h700');
    assert.deepEqual(labels(axis).map(l => l[0]), ['2026-01-05', '2026-01-23', '2026-02-10', '2026-02-27'].map(d => d + quarter(d, 7)));
    assert.equal(labels(axis)[0][0], '2026-01-05 · FY2026 Q3');
    const v = load('timeline-fiscal-view');
    assert.deepEqual(labels(axisOf(v)).map(l => l[0]), ['2026-01-05', '2026-04-25', '2026-08-13', '2026-11-30'].map(d => d + quarter(d, 1)));
    assert.equal(Math.min(7, Math.floor(700 / 200)), 3);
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
    const at = d => 212 + working('2026-01-05', d) / total * 700;
    assert.deepEqual(rows.map(r => [bar(r).bounds.x, bar(r).bounds.width]), [['2026-01-05', '2026-01-09'], ['2026-01-09', '2026-01-19'], ['2026-01-19', '2026-01-23']].map(([a, b]) => [round(at(a)), round(at(b) - at(a))]));
    assert.match(texts(caption(s))[0].text, / Non-working weekdays and holidays are excluded\.$/);
    // Ticks on a Sunday and a Saturday sit at the end of the Friday before them.
    const grid = gridX(axisOf(s)).map(round);
    assert.ok(grid.includes(round(at('2026-01-11'))) && round(at('2026-01-11')) === round(at('2026-01-10')));
    const h = load('timeline-business-holiday'), holidays = ['2026-01-12', '2026-01-13'], total2 = working('2026-01-05', '2026-01-23', [1, 2, 3, 4, 5], holidays);
    assert.equal(total2, 12);
    assert.deepEqual(rowItems(h).map(r => round(bar(r).bounds.width)), [['2026-01-05', '2026-01-09'], ['2026-01-09', '2026-01-19'], ['2026-01-19', '2026-01-23']].map(([a, b]) => round(working(a, b, [1, 2, 3, 4, 5], holidays) / total2 * 700)));
    const d = load('timeline-business-days'), total3 = working('2026-01-05', '2026-01-12', [1, 2, 3]);
    assert.equal(total3, 3);
    assert.equal(gridX(axisOf(d)).filter(x => x === 912).length, 3);
    assert.deepEqual(labels(axisOf(d)).map(l => l[0]), ['2026-01-05', '2026-01-07', '2026-01-12']);
});

test('the label column wraps and is capped at 300; the axis is at least 360 wide and follows a declared width', () => {
    const long = load('timeline-label-long'), a = axisOf(long);
    assert.ok(a.bounds.x > 212 && a.bounds.x <= 332, 'the column widens with the label');
    const capped = load('timeline-label-capped'), c = axisOf(capped);
    assert.equal(c.bounds.x, 32 + 300);
    assert.equal(c.bounds.width, 896 - 300 - 16);
    const first = rowItems(capped)[0];
    assert.equal(texts(first).length, 2, 'the long label wraps in two lines');
    assert.equal(texts(first)[1].y - texts(first)[0].y, 18);
    assert.equal(first.primitives[0].d, 'M32,148H912', 'the first row is 2 × 18 + 18 = 54 high');
    assert.equal(bar(first).bounds.y, 94 + (54 - 22) / 2);
    assert.equal(axisOf(load('timeline-narrow')).bounds.width, 360);
    assert.equal(axisOf(load('timeline-width')).bounds.width, 1200 - 180 - 16);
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
    const labelsOf = labels(axisOf(load('timeline-years'))).map(l => l[0]);
    const days = (utc('2027-12-31') - utc('2024-01-01')) / DAY, step = Math.ceil(days / 6);
    assert.equal(step, 244);
    assert.deepEqual(labelsOf.slice(0, 3), ['2024-01-01', '2024-09-01', '2025-05-03']);
    assert.equal(new Date(utc('2024-01-01') + step * DAY).toISOString().slice(0, 10), '2024-09-01');
});

test('errors replace the timeline by their message', () => {
    for (const [slug, m] of [
        ['timeline-order-error', 'Timeline end cannot precede start.'],
        ['timeline-date-error', 'Timezone/date UTC: Timeline dates must be ISO dates or zoned timestamps.'],
        ['timeline-calendar-error', 'Timeline calendar must be gregorian, fiscal or business.'],
    ]) { const s = load(slug); assert.equal(content(s).length, 1, slug); assert.equal(message(s), m, slug); assert.deepEqual([content(s)[0].primitives[0].runs[0].x, content(s)[0].primitives[0].runs[0].y], [40, 82]); }
    assert.match(message(load('timeline-zone-error')), /^Timezone\/date Mars\/Olympus: /);
});
