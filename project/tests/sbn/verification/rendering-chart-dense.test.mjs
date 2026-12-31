import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

// Recomputes the worked examples of standard/presentation/rendering-chart-dense.md from the conformance scenes.
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..');
const dir = path.join(root, 'standard/conformance/scenes');
const load = slug => JSON.parse(readFileSync(path.join(dir, readdirSync(dir).find(f => f.endsWith(`-${slug}.scene.json`))), 'utf8'));
const round = v => Math.round(v * 100) / 100;
const content = scene => scene.items.filter(i => i.layer === 'content');
const cells = scene => content(scene).filter(i => i.target.startsWith('conf::'));
const views = scene => content(scene).filter(i => i.target === 'view');
const texts = item => item.primitives.filter(p => p.kind === 'text').map(p => p.runs[0]);
const rect = item => item.primitives.find(p => p.kind === 'rect');
const message = scene => content(scene)[0].primitives[0].runs[0].text;
const caption = scene => views(scene).at(-1).primitives[0].runs[0].text;
const legend = scene => views(scene)[0];

test('the scale legend', () => {
    const l = legend(load('chart-heatmap'));
    const boxes = l.primitives.filter(p => p.kind === 'rect');
    assert.equal(boxes.length, 20);
    assert.deepEqual([boxes[0].bounds.x, boxes[0].bounds.y, boxes[0].bounds.width, boxes[0].bounds.height], [96, 66, 6, 10]);
    assert.equal(boxes[0].paint.fill, 'rgb(240,245,250)');
    assert.equal(boxes[19].paint.fill, 'rgb(51,125,183)');
    assert.deepEqual([texts(l)[0].text, texts(l)[0].x, texts(l)[0].y], ['1 → 9', 226, 76]);
    assert.equal(texts(legend(load('chart-heatmap-unit')))[0].text, '1 → 9 ms');
});
test('a heatmap', () => {
    const s = load('chart-heatmap');
    const c = cells(s);
    assert.deepEqual(c.map(i => [rect(i).bounds.x, rect(i).bounds.y, rect(i).bounds.width, rect(i).bounds.height]), [[96, 108, 400, 234], [496, 108, 400, 234], [96, 342, 400, 234], [496, 342, 400, 234]]);
    assert.deepEqual(c.map(i => rect(i).paint.fill), ['rgb(240,245,250)', 'rgb(146,185,217)', 'rgb(193,215,233)', 'rgb(51,125,183)']);
    assert.deepEqual(texts(c[1]).map(r => [r.text, r.x, r.y]), [['5', 696, 229]]);
    assert.equal(rect(c[0]).paint.stroke, '#fff');
    const v = views(s);
    assert.deepEqual(texts(v[2]).map(r => [r.text, r.x, r.y]), [['Mon', 296, 592]]);
    assert.deepEqual(texts(v[4]).map(r => [r.text, r.x, r.y, r.style['text-anchor']]), [['A', 90, 225, 'end']]);
    assert.equal(texts(v[1])[0].text, 'Color encodes cell value; missing category/series pairs are blank.');
    assert.equal(cells(load('chart-heatmap-missing')).length, 3);
    assert.deepEqual(cells(load('chart-heatmap-flat')).map(i => rect(i).paint.fill), ['rgb(146,185,217)', 'rgb(146,185,217)']);
});
test('a density heatmap', () => {
    const s = load('chart-density-heatmap');
    assert.equal(texts(legend(s))[0].text, '0 → 5 observations / bin');
    const c = cells(s);
    assert.deepEqual([rect(c[0]).bounds.x, rect(c[0]).bounds.y, rect(c[0]).bounds.width, rect(c[0]).bounds.height, rect(c[0]).paint.fill], [96, 459, 200, 117, 'rgb(51,125,183)']);
    assert.equal(caption(s), '4 × 4 bins; color encodes observation count; empty bins are blank.');
    assert.deepEqual(texts(views(s)[1]).filter(r => r.style['text-anchor'] === 'middle').map(r => r.text), ['1', '2.8', '4.6', '6.4', '8.2', '10']);
});
test('a calendar', () => {
    const s = load('chart-calendar');
    const v = views(s);
    assert.deepEqual(v.slice(1, 8).map(i => texts(i)[0].text), ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']);
    assert.deepEqual(texts(v[8]).map(r => [r.text, r.x, r.y]), [['Feb 2026', 96, 98]]);
    assert.deepEqual(texts(v[9]).map(r => [r.text, r.x]), [['Mar 2026', 124]]);
    const c = cells(s);
    assert.deepEqual([rect(c[0]).bounds.x, rect(c[0]).bounds.y, rect(c[0]).bounds.width], [96, 220, 27]);
    assert.equal(texts(c[0]).length, 0);
    assert.equal(caption(s), 'Monday-first calendar; UTC days; color encodes value; missing days are blank.');
});
test('the ISO week labels', () => {
    const w = views(load('chart-calendar-iso')).filter(i => /^W\d+$/.test(texts(i)[0]?.text ?? ''));
    assert.deepEqual(w.map(i => texts(i)[0].text), ['W9', 'W10', 'W11']);
    assert.deepEqual([texts(w[0])[0].x, texts(w[0])[0].y, texts(w[0])[0].style['font-size']], [110, 103, 9]);
    const y = views(load('chart-calendar-year'));
    assert.deepEqual(y.filter(i => /^W\d+$/.test(texts(i)[0]?.text ?? '')).map(i => texts(i)[0].text), ['W1', 'W2']);
    assert.deepEqual(y.filter(i => /^(Dec|Jan) /.test(texts(i)[0]?.text ?? '')).map(i => texts(i)[0].text), ['Dec 2025', 'Jan 2026']);
});
test('a word cloud', () => {
    const s = load('chart-wordcloud');
    const c = cells(s);
    assert.deepEqual(c.map(i => texts(i)[0].text), ['alpha', 'beta', 'gamma', 'delta', 'epsilon']);
    assert.deepEqual([round(c[0].bounds.width), round(c[0].bounds.height), texts(c[0])[0].style['font-size'], texts(c[0])[0].style['font-weight']], [157.42, 75.4, 58, 700]);
    assert.equal(round(texts(c[1])[0].style['font-size']), 48.31);
    assert.deepEqual([texts(c[0])[0].x, texts(c[0])[0].style['text-anchor']], [496, 'middle']);
    assert.equal(caption(s), 'Word size encodes weight; placement is deterministic and has no quantitative meaning.');
    assert.equal(cells(load('chart-wordcloud-one')).length, 1);
});
test('errors are shown as text', () => {
    for (const [slug, text] of [
        ['chart-heatmap-noseries', 'heatmap requires a series binding.'],
        ['chart-density-heatmap-flat', 'Density heatmap is UNKNOWN when either coordinate has zero range.'],
        ['chart-density-heatmap-bins', 'Density heatmap requires 2..60 bins per axis.'],
        ['chart-wordcloud-zero', 'Word clouds require at most 120 unique labels with positive weights.'],
        ['chart-wordcloud-duplicate', 'Word clouds require at most 120 unique labels with positive weights.'],
        ['chart-heatmap-duplicate', 'Heatmap has duplicate category/series cells.'],
        ['chart-heatmap-many', 'Heatmap is bounded to 60 by 60 cells.'],
        ['chart-calendar-duplicate', 'Calendar has more than one value for a UTC day.'],
        ['chart-calendar-century', 'Calendar span exceeds 100 years.'],
    ]) assert.equal(message(load(slug)), text, slug);
});

test('cell text is white on the darker half of the ramp, the ISO calendar lifts its month names, the word cloud names omitted words', () => {
    const c = cells(load('chart-heatmap'));
    const fills = c.map(i => texts(i)[0].style.fill);
    assert.deepEqual(fills.map(f => f === '#ffffff'), [false, false, false, true]);
    const v = views(load('chart-calendar-iso'));
    assert.deepEqual(texts(v[8]).map(r => [r.text, r.y]), [['Feb 2026', 82]]);
    assert.equal(texts(views(load('chart-calendar'))[8])[0].y, 98);
    const w = load('chart-wordcloud-full');
    const whole = texts(views(w).at(-1)).map(r => r.text).join(' ');
    const omitted = whole.match(/Omitted \(no room\): (.*)\.$/)[1].split(', ');
    assert.equal(cells(w).length + omitted.length, 40);
    assert.ok(omitted.length > 0 && omitted.every(x => /^word\d\d$/.test(x)));
    assert.equal(caption(load('chart-wordcloud')), 'Word size encodes weight; placement is deterministic and has no quantitative meaning.');
});
