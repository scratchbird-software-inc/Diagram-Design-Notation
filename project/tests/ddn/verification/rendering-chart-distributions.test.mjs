import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

// Recomputes the worked examples of standard/presentation/rendering-chart-distributions.md from the conformance scenes.
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..');
const dir = path.join(root, 'standard/conformance/scenes');
const load = slug => JSON.parse(readFileSync(path.join(dir, readdirSync(dir).find(f => f.endsWith(`-${slug}.scene.json`))), 'utf8'));
const round = v => Math.round(v * 100) / 100;
const content = scene => scene.items.filter(i => i.layer === 'content');
const marks = scene => content(scene).filter(i => i.target.startsWith('conf::'));
const texts = item => item.primitives.filter(p => p.kind === 'text').map(p => p.runs[0]);
const message = scene => content(scene)[0].primitives[0].runs[0].text;
const caption = scene => content(scene).filter(i => i.target === 'view').at(-1).primitives[0].runs[0].text;
const box = i => [round(i.bounds.x), round(i.bounds.y), round(i.bounds.width), round(i.bounds.height)];
const rect = i => i.primitives.find(p => p.kind === 'rect');

test('boxes: quartiles, whiskers and outliers', () => {
    const s = load('chart-box');
    const [a, out, b] = marks(s);
    assert.equal(a.primitives[0].d, 'M296,559.862V523.552M296,459V446.897M272.667,559.862h46.667M272.667,446.897h46.667');
    assert.deepEqual([rect(a).bounds.x, rect(a).bounds.y, rect(a).bounds.width, round(rect(a).bounds.height)], [261, 459, 70, 64.55]);
    assert.deepEqual([rect(a).paint.fill, rect(a).paint.stroke, rect(a).paint['stroke-width'], rect(a).paint['fill-opacity']], ['#337DB7', '#337DB7', 2, 0.22]);
    assert.equal(a.primitives.find(p => p.kind === 'path' && p.paint['stroke-width'] === 3).d, 'M261,503.379h70');
    assert.deepEqual(texts(a).map(r => [r.text, r.x, r.y]), [['n=6', 296, 610]]);
    assert.deepEqual(box(out), [292, 104, 8, 8]);
    assert.equal(out.primitives[0].paint.fill, '#fff');
    assert.equal(b.target, 'conf::r7');
    assert.deepEqual(texts(content(s)[0]).filter(r => r.style['text-anchor'] === 'end').map(r => r.text), ['1', '6.8', '12.6', '18.4', '24.2', '30']);
    assert.equal(caption(s), 'R-7 quartiles; median; Tukey 1.5-IQR whiskers and outliers.');
    const items = content(s);
    assert.ok(items.findIndex(i => texts(i).some(r => r.text.startsWith('R-7'))) < items.findIndex(i => i.target === 'conf::r1'));
});
test('the transform draws the same box, minmax has no outliers', () => {
    assert.deepEqual(marks(load('chart-box-transform')).map(i => i.primitives[0].d), marks(load('chart-box')).map(i => i.primitives[0].d));
    const m = marks(load('chart-box-minmax'));
    assert.equal(m.length, 2);
    assert.equal(m[0].primitives[0].d, 'M296,559.862V523.552M296,459V108M272.667,559.862h46.667M272.667,108h46.667');
});
test('one value and a unit', () => {
    const [one] = marks(load('chart-box-one'));
    assert.equal(rect(one).bounds.height, 1);
    assert.equal(one.primitives[0].d, 'M496,342V342M496,342V342M472.667,342h46.667M472.667,342h46.667');
    assert.equal(texts(content(load('chart-box-unit'))[0])[0].text, 'ms');
});
test('violins: a common density scale', () => {
    const s = load('chart-violin');
    const [a, b] = marks(s);
    assert.equal(a.primitives[0].paint['fill-opacity'], 0.2);
    assert.equal(a.primitives[0].d.split('L').length, 122);
    assert.equal(a.primitives[1].d, 'M296,382.332V290.144');
    assert.equal(a.primitives[1].paint['stroke-width'], 5);
    assert.equal(a.primitives[2].kind, 'ellipse');
    assert.equal(b.primitives[1].d, 'M696,428.426V370.809');
    assert.deepEqual(texts(content(s)[0]).filter(r => r.style['text-anchor'] === 'end').map(r => r.text), ['-4.1532', '-0.091913', '3.9694', '8.0306', '12.092', '16.153']);
    assert.equal(caption(s), 'Gaussian KDE; common density scale; median and interquartile range.');
});
test('a dot plot puts equal values side by side', () => {
    const d = marks(load('chart-dotplot'));
    assert.deepEqual(d.map(i => i.target), ['conf::r1', 'conf::r2', 'conf::r3', 'conf::r4', 'conf::r5', 'conf::r6', 'conf::r7', 'conf::r8']);
    assert.deepEqual(d.slice(1, 4).map(i => [round(i.bounds.x), i.bounds.width]), [[266.3, 18], [287, 18], [307.7, 18]]);
    assert.equal(d[0].primitives[0].paint.fill, '#337DB7');
    assert.equal(caption(load('chart-dotplot')), 'Each dot is one observation; horizontal displacement has no quantitative meaning.');
});
test('a beeswarm pushes close values aside', () => {
    const d = marks(load('chart-beeswarm'));
    assert.deepEqual(d.slice(0, 4).map(i => [round(i.bounds.x), round(i.bounds.y)]), [[287, 567], [307.7, 555.3], [287, 543.6], [307.7, 531.9]]);
});
test('a swarm too wide stacks its dots', () => {
    const d = marks(load('chart-beeswarm-wide'));
    assert.equal(d.length, 18);
    assert.equal(new Set(d.slice(7, 14).map(i => i.bounds.x)).size, 1);
});
test('errors are shown as text', () => {
    for (const [slug, text] of [
        ['chart-box-series', 'Option series does not apply to boxplot'],
        ['chart-box-bar', 'Boxplot transform requires boxplot mark, linear quartiles and iqr/1.5 or minmax whiskers.'],
        ['chart-box-many', 'Distribution charts are bounded to 40 categories.'],
        ['chart-box-whiskers', 'Direct boxplots use linear R7 quartiles and Tukey 1.5-IQR whiskers'],
    ]) assert.equal(message(load(slug)), text, slug);
});

test('a violin group that has no density is drawn as its median; the min/max caption', () => {
    for (const slug of ['chart-violin-flat', 'chart-violin-one']) {
        const [a, b] = marks(load(slug));
        assert.equal(a.primitives.filter(p => p.kind === 'ellipse').length, 1, slug);
        assert.equal(a.primitives.filter(p => p.kind === 'path').length, 0, slug);
        assert.equal(b.primitives.filter(p => p.kind === 'path').length, 2, slug);
        assert.deepEqual(texts(a).map(r => r.text), ['n=' + (slug === 'chart-violin-flat' ? 3 : 1)]);
    }
    assert.equal(caption(load('chart-box-minmax')), 'R-7 quartiles; median; min/max whiskers.');
});
