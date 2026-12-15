import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

// Recomputes the worked examples of standard/presentation/rendering-lineage.md. The model is written from the chapter, not from the
// code: it places the ranks, markers, small text, captions and key by the chapter's numbers and compares them with the committed scenes.
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..');
const dir = path.join(root, 'standard/conformance/scenes');
const load = slug => JSON.parse(readFileSync(path.join(dir, readdirSync(dir).find(f => f.endsWith(`-${slug}.scene.json`))), 'utf8'));
const item = (scene, id) => scene.items.find(i => i.target === 'conf::' + id);
const key = scene => scene.items.find(i => i.target === 'view' && i.layer === 'content');
const texts = it => it.primitives.filter(p => p.kind === 'text').flatMap(p => p.runs.map(r => ({text: r.text, x: r.x, y: r.y, size: r.style['font-size'], fill: r.style.fill, opacity: r.style.opacity, weight: r.style['font-weight'], anchor: r.style['text-anchor']})));
const paths = it => it.primitives.filter(p => p.kind === 'path');
const near = (a, b, what) => assert.ok(Math.abs(a - b) < 0.011, `${what}: ${a} vs ${b}`);

// Section 1: the label estimate.
const estimate = (text, size) => [...text].reduce((sum, ch) => sum + (/[^\u0000-ɏ]/u.test(ch) ? 1 : /[MW@#%]/.test(ch) ? .9 : /[il.,' :;]/.test(ch) ? .4 : .65) * size, 0) + 8;
const DASH = {observed: undefined, declared: '6 4', inferred: '2 3', none: '10 4 2 4 2 4'};

// Section 3: the marker and the small text of a box (x, y, w, h are the box as the scene lists it, less the item's own shift).
function marker(box, kind) {
    const pw = estimate(kind, 10), x = box.x + box.width - 20 - pw, y = box.y - 8;
    return {pill: {x, y, w: pw, h: 16}, word: {text: kind, x: x + pw / 2, y: y + 12}};
}
const own = it => ({x: it.bounds.x - it.transform[4], y: it.bounds.y - it.transform[5], width: it.bounds.width, height: it.bounds.height});

// Section 5: the key.
function keyModel(left, bottom, styles) {
    const top = bottom + 24, out = [];
    let x = left + estimate('Confidence:', 11) + 12;
    for (const name of styles) { out.push({name, x, y: top + 10}); x += 42 + estimate(name, 11) + 14; }
    return {top, out, width: x - left};
}

test('rank spacing: a rank is the widest box plus 200, boxes in one row (case 664)', () => {
    const s = load('lineage-chain'), a = item(s, 'a'), b = item(s, 'b'), c = item(s, 'c');
    const step = a.bounds.width + 200;
    assert.equal(step, 448);
    assert.equal(b.bounds.x - a.bounds.x, step); assert.equal(c.bounds.x - b.bounds.x, step);
    assert.equal(a.bounds.y, b.bounds.y); assert.equal(b.bounds.y, c.bounds.y);
});

test('markers: source and output pills straddle the top edge, derived has none (case 664)', () => {
    const s = load('lineage-chain');
    for (const [id, kind, fill, stroke] of [['a', 'source', '#dcfce7', '#15803d'], ['c', 'output', '#ede9fe', '#6d28d9']]) {
        const it = item(s, id), m = marker(own(it), kind), pill = paths(it).find(p => p.paint.fill === fill);
        assert.ok(pill, `${id} pill`); assert.equal(pill.paint.stroke, stroke); assert.equal(pill.paint['stroke-width'], 1);
        const r = m.pill; assert.equal(pill.d, `M${r.x + 8},${r.y}H${r.x + r.w - 8}Q${r.x + r.w},${r.y} ${r.x + r.w},${r.y + 8}V${r.y + 8}Q${r.x + r.w},${r.y + 16} ${r.x + r.w - 8},${r.y + 16}H${r.x + 8}Q${r.x},${r.y + 16} ${r.x},${r.y + 8}V${r.y + 8}Q${r.x},${r.y} ${r.x + 8},${r.y}Z`);
        const w = texts(it).find(t => t.text === kind); near(w.x, m.word.x, 'word x'); near(w.y, m.word.y, 'word y'); assert.equal(w.size, 10); assert.equal(w.weight, 600); assert.equal(w.anchor, 'middle');
    }
    assert.equal(marker({x: 32, y: 64, width: 248, height: 72}, 'source').pill.w, 47);
    assert.ok(!texts(item(s, 'b')).some(t => ['source', 'output'].includes(t.text)));
});

test('small text under the box: version and owner (case 664)', () => {
    const s = load('lineage-chain');
    for (const [id, want] of [['a', 'version 2026-03 · owner Sales operations'], ['c', 'owner Finance']]) {
        const it = item(s, id), b = own(it), t = texts(it).find(x => x.text === want);
        assert.ok(t, want); near(t.x, b.x + 4, 'x'); near(t.y, b.y + b.height + 13, 'y'); assert.equal(t.size, 10); assert.equal(t.opacity, 0.7);
    }
    assert.ok(!texts(item(s, 'b')).some(t => t.opacity === 0.7));
});

test('arrows: width 2.5, dash by confidence, head at the downstream box', () => {
    for (const [slug, conf] of [['lineage-observed', 'observed'], ['lineage-declared', 'declared'], ['lineage-inferred', 'inferred'], ['lineage-no-confidence', 'none']]) {
        const s = load(slug), r = item(s, slug === 'lineage-no-confidence' ? 'r2' : 'r1'), line = paths(r).find(p => p.paint.fill === 'none' && p.paint['stroke-width'] === 2.5);
        assert.equal(line.paint['stroke-dasharray'], DASH[conf], slug);
        const head = paths(r).find(p => p.d.endsWith('Z') && p.paint.fill !== 'none'), end = line.d.split('L').pop();
        assert.ok(head.d.startsWith('M' + end), slug + ' head at end');
    }
    const s = load('lineage-chain'), r = item(s, 'r1'), a = item(s, 'a'), b = item(s, 'b');
    const line = paths(r)[0]; const A = own(a), B = own(b); assert.equal(line.d, `M${A.x + A.width},${A.y + A.height / 2}L${B.x},${B.y + B.height / 2}`);
});

test('captions: transform, then day and source in the same box (cases 664, 667, 668)', () => {
    let s = load('lineage-chain'), r = item(s, 'r1'), t = texts(r);
    assert.equal(t.length, 1); assert.equal(t[0].text, 'Remove test orders'); assert.equal(t[0].size, 12); assert.equal(t[0].fill, '#1f2933');
    const box = r.primitives.find(p => p.kind === 'rect');
    near(box.bounds.width, estimate('Remove test orders', 12), 'box width'); assert.equal(box.bounds.height, 20);
    s = load('lineage-detail'); r = item(s, 'r1'); t = texts(r);
    const [cap, det] = t; assert.equal(cap.text, 'Remove test orders'); assert.equal(det.text, '2026-03-01 · Nightly job log');
    assert.equal(det.size, 10); assert.equal(det.fill, cap.fill); near(det.y - cap.y, 15, 'line step'); assert.equal(det.x, cap.x);
    const b2 = r.primitives.find(p => p.kind === 'rect').bounds;
    near(b2.width, estimate('2026-03-01 · Nightly job log', 12), 'wide box'); assert.equal(b2.height, 35);
    s = load('lineage-source-only'); t = texts(item(s, 'r1')); assert.equal(t.length, 1); assert.equal(t[0].text, '2026-02-15 · Data team wiki'); assert.equal(t[0].size, 10);
    s = load('lineage-title-fallback'); assert.equal(texts(item(s, 'r1'))[0].text, 'copied nightly');
});

test('key: samples, spacing and bounds (cases 664, 672)', () => {
    let s = load('lineage-chain'), k = key(s), kb = own(k);
    const dataBottom = Math.max(...['a', 'b', 'c'].map(id => { const b = own(item(s, id)); return b.y + b.height; }));
    const left = Math.min(...['a', 'b', 'c'].map(id => own(item(s, id)).x));
    let m = keyModel(left, dataBottom, ['observed', 'declared', 'inferred']);
    near(kb.y, m.top, 'key top'); near(kb.height, 24, 'key height'); near(kb.width, m.width, 'key width');
    const t = texts(k); assert.equal(t[0].text, 'Confidence:'); near(t[0].x, left, 'x'); near(t[0].y, m.top + 14, 'y'); assert.equal(t[0].weight, 600);
    const samples = paths(k);
    m.out.forEach((e, i) => {
        near(Number(samples[i].d.match(/^M([\d.]+)/)[1]), e.x, 'sample x'); const R = v => Math.round(v * 100) / 100; assert.equal(samples[i].d, `M${R(e.x)},${R(e.y)}L${R(e.x + 36)},${R(e.y)}`);
        assert.equal(t[i + 1].text, e.name); near(t[i + 1].x, e.x + 42, 'name x'); near(t[i + 1].y, e.y + 4, 'name y'); assert.equal(t[i + 1].size, 11);
        assert.equal(samples[i].paint['stroke-dasharray'], DASH[e.name]);
    });
    assert.deepEqual(m.out.map(e => Math.round(e.x * 100) / 100), [125.15, 246.35, 364.8]);
    s = load('lineage-no-confidence'); k = key(s);
    assert.equal(texts(k).length, 5); assert.equal(texts(k)[4].text, 'not stated'); assert.equal(paths(k)[3].paint['stroke-dasharray'], DASH.none);
    m = keyModel(32, 136, ['observed', 'declared', 'inferred', 'not stated']);
    near(own(k).width, m.width, 'four-entry width');
});

test('ranks of the other shapes: diamond, cycle, orphan', () => {
    let s = load('lineage-diamond');
    const xs = ['a', 'v', 'j', 'r'].map(id => item(s, id).bounds.x); assert.deepEqual(xs, [32, 32, 480, 928]);
    s = load('lineage-orphan'); assert.equal(item(s, 'd').bounds.x, item(s, 'a').bounds.x); assert.ok(item(s, 'd').bounds.y < item(s, 'a').bounds.y);
    s = load('lineage-cycle'); const cx = ['a', 'b', 'c'].map(id => item(s, id).bounds.x); assert.equal(new Set(cx).size, 1);
    s = load('lineage-error-date'); assert.equal(texts(item(s, 'r1'))[1].text, '2026-02-30');
});

test('night: same bounds as the chain, theme colours (case 676)', () => {
    const a = load('lineage-chain'), b = load('lineage-dark');
    assert.deepEqual(a.items.map(i => i.bounds), b.items.map(i => i.bounds));
    assert.notEqual(JSON.stringify(a.items[0].primitives), JSON.stringify(b.items[0].primitives));
});
