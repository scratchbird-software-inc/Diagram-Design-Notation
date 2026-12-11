import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

// Recomputes the worked examples of standard/presentation/rendering-maps.md from the conformance scenes: the projections, the fit and the paths are
// written out here from the words of the chapter, independently of the reference code.
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..');
const dir = path.join(root, 'standard/conformance/scenes');
const load = slug => JSON.parse(readFileSync(path.join(dir, readdirSync(dir).find(f => f.endsWith(`-${slug}.scene.json`))), 'utf8'));
const round = v => Math.round(v * 1000) / 1000;
const content = scene => scene.items.filter(i => i.layer === 'content');
const message = scene => content(scene)[0].primitives[0].runs[0].text;
const texts = item => item.primitives.filter(p => p.kind === 'text').flatMap(p => p.runs);
const nums = d => d.match(/-?\d+(?:\.\d+)?/g).map(Number);
const rad = d => d * Math.PI / 180;
const A = {x: 32, y: 58, w: 896, h: 590};
const ring = (x, y, w, h = w) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h], [x, y]];
const LAND = [ring(-20, 10, 30, 25), ring(20, -20, 40, 30), [[-60, -40], [-30, -40], [-45, -10], [-60, -40]]];

// The projections of section 2.
const project = {
    equirectangular: (lon, lat) => [rad(lon), -rad(lat)],
    mercator: (lon, lat) => [rad(lon), -Math.log(Math.tan(Math.PI / 4 + rad(Math.max(-85.05112878, Math.min(85.05112878, lat))) / 2))],
    equalEarth: (lon, lat) => {
        const l = rad(lon), th = Math.asin(Math.sqrt(3) / 2 * Math.sin(rad(lat))), t2 = th ** 2, t6 = t2 ** 3, t8 = t6 * t2;
        return [2 * Math.sqrt(3) * l * Math.cos(th) / (3 * (1.340264 - 0.243318 * t2 + 0.006251 * t6 + 0.034164 * t8)), -th * (1.340264 - 0.081106 * t2 + 0.000893 * t6 + 0.003796 * t8)];
    },
    orthographic: (lon, lat) => [Math.cos(rad(lat)) * Math.sin(rad(lon)), -Math.sin(rad(lat))],
    albers: (lon, lat) => {
        const p1 = rad(29.5), p2 = rad(45.5), n = (Math.sin(p1) + Math.sin(p2)) / 2, c = Math.cos(p1) ** 2 + 2 * n * Math.sin(p1), rho = Math.sqrt(Math.max(0, c - 2 * n * Math.sin(rad(lat)))) / n, rho0 = Math.sqrt(c) / n;
        return [rho * Math.sin(n * rad(lon)), rho * Math.cos(n * rad(lon)) - rho0];
    },
};
const range = {mercator: [-85.05112878, 85.05112878], albers: [-60, 85]};
// The fit of section 3 over the corner points of the rings.
function screenOf(method, rings) {
    const pts = rings.flat(), [lo, hi] = range[method] ?? [-90, 90], fitted = pts.filter(p => p[1] >= lo && p[1] <= hi).map(p => project[method](...p));
    const us = fitted.map(p => p[0]), vs = fitted.map(p => p[1]), U = [Math.min(...us), Math.max(...us)], V = [Math.min(...vs), Math.max(...vs)];
    const fit = Math.min((A.w - 80) / (U[1] - U[0]), (A.h - 110) / (V[1] - V[0]));
    const dx = A.x + (A.w - (U[1] - U[0]) * fit) / 2, dy = A.y + 30 + (A.h - 100 - (V[1] - V[0]) * fit) / 2;
    return p => { const q = project[method](...p); return [dx + (q[0] - U[0]) * fit, dy + (q[1] - V[0]) * fit]; };
}
const features = scene => content(scene).filter(i => i.primitives.some(p => p.kind === 'path' && p.paint.stroke === '#8DA0B8' && p.paint.fill !== 'none' || p.kind === 'path' && p.paint.stroke === '#D5DFEB'));

test('Mercator outlines: the fit is decided by the height, the paths are the projected rings', () => {
    const s = load('geo-outline'), items = features(s), screen = screenOf('mercator', LAND);
    assert.equal(items.length, 3);
    LAND.forEach((r, i) => {
        const expected = 'M' + r.map(p => screen(p).map(round).join(',')).join('L') + 'Z', got = items[i].primitives[0].d;
        assert.deepEqual(nums(got).map(round), nums(expected).map(round), 'feature ' + i);
        assert.deepEqual(items[i].primitives[0].paint, {fill: '#FFFFFF', stroke: '#8DA0B8', 'stroke-width': 1, 'fill-rule': 'evenodd'});
        assert.deepEqual(items[i].bounds, {x: 32, y: 58, width: 896, height: 590}, 'the item has the whole map area');
    });
    assert.deepEqual(nums(items[0].primitives[0].d).slice(0, 2).map(round), [361.651, 254.863]);
    const ys = items.flatMap(i => nums(i.primitives[0].d).filter((_, k) => k % 2)); assert.equal(Math.min(...ys), 93); assert.equal(Math.max(...ys), 573);
    const caption = content(s).at(-1);
    assert.deepEqual(texts(caption).map(r => [r.text, r.x, r.y, r.style['font-size']]), [['mercator; 3 geographic features; outlines are geographic boundaries.', 48, 668, 11]]);
    assert.equal(caption.primitives[0].runs[0].style.fill, '#53657D');
});

test('the other projections follow their formulas', () => {
    for (const [slug, method] of [['geo-projection-equirectangular', 'equirectangular'], ['geo-projection-albers', 'albers'], ['geo-projection-orthographic', 'orthographic'], ['geo-projection-equalearth', 'equalEarth']]) {
        const items = features(load(slug)), screen = screenOf(method, LAND);
        LAND.forEach((r, i) => assert.deepEqual(nums(items[i].primitives[0].d).map(round), nums('M' + r.map(p => screen(p).map(round).join(',')).join('L') + 'Z').map(round), slug + ' ' + i));
    }
});

test('a polygon with a hole is one path with two rings and the even-odd rule; lines and points are drawn too', () => {
    const hole = features(load('geo-hole'))[0].primitives;
    assert.equal(hole.length, 1);
    assert.equal(hole[0].d.match(/Z/g).length, 2);
    assert.equal(hole[0].d.match(/M/g).length, 2);
    assert.equal(hole[0].paint['fill-rule'], 'evenodd');
    const multi = content(load('geo-multi')).filter(i => i.primitives.length && i.primitives[0].kind !== 'text' || false);
    const prims = multi.flatMap(i => i.primitives);
    assert.equal(prims.filter(p => p.kind === 'path' && p.paint.fill !== 'none').length, 2, 'two polygons, each its own path');
    const line = prims.find(p => p.kind === 'path' && p.paint.fill === 'none');
    assert.deepEqual([line.paint.stroke, line.paint['stroke-width']], ['#8DA0B8', 1.5]);
    const dots = prims.filter(p => p.kind === 'ellipse');
    assert.equal(dots.length, 2);
    assert.deepEqual([dots[0].bounds.width, dots[0].paint.fill, dots[0].paint.stroke], [6, '#94a3b8', '#fff']);
});

test('the antimeridian: a ring and a line are cut and the pieces reach past the fitted extent', () => {
    const s = load('geo-antimeridian'), d = features(s)[0].primitives[0].d, pieces = d.split('Z').filter(Boolean);
    assert.equal(pieces.length, 2);
    // Fitted between -170 and 170 degrees (x 72 to 888); the pieces are at the two edges, 10 degrees (24) beyond.
    const xs = pieces.map(piece => nums(piece).filter((_, k) => k % 2 === 0));
    assert.deepEqual([Math.min(...xs[0]), Math.max(...xs[0])].map(round), [48, 72]);
    assert.deepEqual([Math.min(...xs[1]), Math.max(...xs[1])].map(round), [888, 912]);
    const line = content(load('geo-line-antimeridian')).flatMap(i => i.primitives).find(p => p.kind === 'path' && p.paint.fill === 'none' && p.paint['stroke-width'] === 1.5);
    assert.ok(line);
    const flights = content(load('geo-line-antimeridian')).flatMap(i => i.primitives).filter(p => p.kind === 'path' && p.paint.fill === 'none' && p.paint['stroke-width'] === 1.5);
    assert.equal(flights.length, 2, 'the flight is two lines, one at each edge');
});

test('on the globe the far side is not drawn: an empty path, or the message when nothing is near', () => {
    const items = features(load('geo-hidden')), far = content(load('geo-hidden'))[1].primitives[0];
    assert.equal(far.d, '');
    assert.equal(items.length, 2);
    assert.ok(items[0].primitives[0].d.length > 0 && items[1].primitives[0].d === '');
    assert.equal(message(load('geo-invisible')), 'No supplied geometry is visible in this projection.');
});

test('a plan in plain coordinates: y up, one scale, the large numbers divided by the largest', () => {
    const s = load('geo-cartesian'), d = features(s)[0].primitives[0].d;
    assert.deepEqual(nums(d).map(round), [96, 573, 864, 573, 864, 93, 96, 93, 96, 573]);
    assert.equal(texts(content(s).at(-1))[0].text, 'cartesian; 2 x/y features (y up); outlines are drawn shapes.');
    // The same shape 12.5 times larger has the same drawing in proportion (the largest coordinate is 5000).
    const big = nums(features(load('geo-cartesian-large'))[0].primitives[0].d);
    assert.equal(big.length, 10);
    const w = Math.max(...big.filter((_, k) => k % 2 === 0)) - Math.min(...big.filter((_, k) => k % 2 === 0)), h = Math.max(...big.filter((_, k) => k % 2)) - Math.min(...big.filter((_, k) => k % 2));
    assert.equal(round(w / h), 2.5);
});

test('the graticule is under the features: 37 meridians and 17 parallels; on the globe the parallels are cut', () => {
    const s = load('geo-graticule'), g = content(s)[0];
    assert.equal(g.primitives.length, 54);
    assert.deepEqual(g.primitives[0].paint, {fill: 'none', stroke: '#94a3b8', 'stroke-width': 0.5, 'stroke-opacity': 0.4});
    assert.ok(content(s).slice(1).every(i => !i.primitives.some(p => p.paint?.['stroke-opacity'])), 'drawn once, before the features');
    const o = content(load('geo-graticule-ortho'))[0];
    assert.equal(o.primitives.length, 19 + 17, 'the meridians of the near hemisphere (-90 to 90) and 17 parallels, each one run');
    assert.equal(content(load('geo-cartesian')).filter(i => i.primitives.some(p => p.paint?.['stroke-opacity'])).length, 0);
});

// The ramp of rendering-matrices.md, section 6.
const ramp = t => { const a = [0xE5, 0xF0, 0xFB], b = [0x22, 0x57, 0x84]; return `rgb(${a.map((v, k) => Math.round(v * (1 - t) + b[k] * t)).join(',')})`; };
test('a choropleth: colours on the blue ramp over the values of all the records, white for a feature without a record, a legend', () => {
    const s = load('geo-choropleth'), items = content(s).filter(i => i.target.startsWith('conf::r'));
    assert.deepEqual(items.map(i => i.primitives[0].paint.fill), [0, 1, 0.5].map(ramp));
    assert.equal(items[0].primitives[0].paint.stroke, '#D5DFEB');
    assert.equal(items[0].primitives[0].paint['stroke-width'], 0.8);
    const legend = content(s).find(i => i.primitives.length === 21);
    assert.deepEqual(legend.bounds.x, 96); assert.equal(legend.bounds.y, 64);
    assert.deepEqual(legend.primitives.filter(p => p.kind === 'rect').map(p => [p.bounds.x, p.bounds.width, p.bounds.height]).slice(0, 2), [[96, 6, 10], [102, 6, 10]]);
    assert.deepEqual(legend.primitives.filter(p => p.kind === 'rect').map(p => p.paint.fill).slice(0, 1).concat(legend.primitives.filter(p => p.kind === 'rect').map(p => p.paint.fill).slice(-1)), [ramp(0), ramp(1)]);
    assert.deepEqual(texts(legend).map(r => [r.text, r.x, r.y]), [['10 → 30', 226, 76]]);
    assert.equal(texts(content(load('geo-choropleth-unit')).find(i => i.primitives.length === 21))[0].text, '10 → 30 people per km²');
    assert.equal(texts(content(load('geo-choropleth-one')).find(i => i.primitives.length === 21))[0].text, '9.5 → 10.5');
    const gaps = load('geo-choropleth-gaps'), gi = content(gaps);
    assert.equal(texts(gi.find(i => i.primitives.length === 21))[0].text, '5 → 30', 'the unmatched record still sets the domain');
    assert.equal(gi.find(i => i.primitives[0]?.kind === 'path' && i.target === 'view' && i.primitives[0].paint.stroke === '#D5DFEB').primitives[0].paint.fill, '#FFFFFF');
    assert.deepEqual(items.map(i => i.accessible?.label), [undefined, undefined, undefined]);
    assert.match(texts(content(s).at(-1))[0].text, /^mercator; 3 geographic features; color encodes value; unmatched features are neutral\.$/);
    // The key and the value can be named.
    assert.deepEqual(content(load('geo-choropleth-keys')).filter(i => i.target.startsWith('conf::r')).map(i => i.primitives[0].paint.fill), [0, 1, 1 / 3].map(ramp));
});

test('symbols: radius 4, or the square root of the size over the greatest size; the scale is of three circles', () => {
    const plain = content(load('geo-symbols')).filter(i => i.target.startsWith('conf::r'));
    assert.deepEqual(plain.map(i => i.bounds.width), [8, 8, 8]);
    const s = load('geo-symbols-size'), dots = content(s).filter(i => i.target.startsWith('conf::r')), screen = screenOf('mercator', LAND);
    assert.deepEqual(dots.map(i => i.bounds.width), [32, 16, 8]);
    assert.deepEqual(dots[0].primitives[0].paint, {fill: '#337DB7', stroke: '#fff', 'stroke-width': 1, 'fill-opacity': 0.65});
    const c = screen([-10, 25]); assert.deepEqual([round(dots[0].bounds.x + 16), round(dots[0].bounds.y + 16)], c.map(round));
    const scale = content(s).find(i => i.bounds.width === 320 && i.bounds.height === 36);
    assert.deepEqual(scale.bounds, {x: 62, y: 60, width: 320, height: 36});
    assert.deepEqual(scale.primitives.filter(p => p.kind === 'ellipse').map(p => [p.bounds.x + p.bounds.width / 2, p.bounds.y + p.bounds.height / 2, p.bounds.width / 2]).map(a => a.map(v => Math.round(v * 100) / 100)).map(a => a.map(v => v === 11.31 ? 11.314 : v)), [[82, 78, 8], [182, 78, 11.314], [282, 78, 16]], 'radii 16 × √(1/4), √(1/2), 1');
    assert.deepEqual(texts(scale).map(r => [r.text, r.x, r.y]), [['100', 104, 82], ['200', 204, 82], ['400', 304, 82]]);
    assert.equal(texts(content(s).at(-1))[0].text, 'mercator; 3 geographic features; symbol area encodes size.');
    // A symbol with a longitude out of range, or a negative size, is left out; the others stay.
    assert.deepEqual(content(load('geo-symbols-range')).filter(i => i.target.startsWith('conf::r')).map(i => i.target), ['conf::r2']);
    assert.deepEqual(content(load('geo-symbols-negative')).filter(i => i.target.startsWith('conf::r')).map(i => i.target), ['conf::r2']);
    // On the globe a symbol on the far side is not drawn.
    assert.equal(content(load('geo-symbols-hidden')).filter(i => i.target.startsWith('conf::r')).length, 1);
    // A plan: the symbols sit at their coordinates.
    const plan = content(load('geo-symbols-cartesian')).filter(i => i.target.startsWith('conf::r'));
    assert.deepEqual(plan.map(i => i.bounds.width), [16, 32], 'sizes 4 and 16: radii 8 and 16');
});

test('the geography: GeoJSON collections, feature names and the errors', () => {
    const pair = content(load('geo-collection'));
    assert.ok(pair.length >= 2);
    assert.equal(features(load('geo-collection')).length, 1, 'the polygon is an item');
    assert.equal(content(load('geo-collection')).filter(i => i.primitives.some(p => p.kind === 'ellipse')).length, 1, 'and the point another');
    for (const [slug, m] of [
        ['geo-missing', 'Declared geography is unavailable; supply local GeoJSON.'],
        ['geo-badjson', 'Geography must be valid supplied GeoJSON.'],
        ['geo-range', 'GeoJSON longitude/latitude must be finite and within range.'],
        ['geo-open-ring', 'GeoJSON polygon rings must be closed with at least four coordinates.'],
        ['geo-short-line', 'A GeoJSON line requires at least two coordinates.'],
        ['geo-geometry-error', 'Unsupported GeoJSON geometry Circle.'],
        ['geo-choropleth-duplicate', 'Choropleth keys must be unique with finite values.'],
        ['geo-choropleth-text', 'Choropleth keys must be unique with finite values.'],
        ['geo-invisible', 'No supplied geometry is visible in this projection.'],
    ]) {
        const s = load(slug);
        assert.equal(content(s).length, 1, slug);
        assert.equal(message(s), m, slug);
        assert.deepEqual([content(s)[0].primitives[0].runs[0].x, content(s)[0].primitives[0].runs[0].y], [40, 82], slug);
    }
});
