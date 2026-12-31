import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';

// Recomputes the rows, the card sizes, the order of the entities, the row and the arcs of standard/presentation/rendering-chebotko-conceptual.md and rendering-chebotko-logical.md.
// The model is written from the chapters, not from the code: it reads the cases (elements, relations), applies the rules, and compares with the committed scenes.
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..');
const dir = path.join(root, 'standard/conformance/scenes');
const load = slug => JSON.parse(readFileSync(path.join(dir, readdirSync(dir).find(f => f.endsWith(`-${slug}.scene.json`))), 'utf8'));
const cases = (await import(pathToFileURL(path.join(root, 'tooling/website/conformance-cases.mjs')))).default;
const widths = new Map(JSON.parse(readFileSync(path.join(root, 'standard/conformance/widths.json'), 'utf8')).widths.map(r => [`${r.fontKey}|${r.size}|${r.weight}|${r.text}`, r.width]));
const e = (text, size) => [...text].reduce((sum, ch) => sum + (/[^\u0000-ɏ]/u.test(ch) ? 1 : /[MW@#%]/.test(ch) ? .9 : /[il.,' :;]/.test(ch) ? .4 : .65) * size, 0);
const near = (a, b, msg) => assert.ok(Math.abs(a - b) < .02, `${msg}: ${a} vs ${b}`);
const item = (scene, id) => scene.items.find(i => i.target === 'conf::' + id);
const nums = d => [...d.matchAll(/-?\d+(?:\.\d+)?/g)].map(m => Number(m[0]));

function conceptual(slug) {
    const c = cases.find(x => x.slug === slug), scene = load(slug);
    const ents = c.elements.filter(x => x.role === 'entity'), n = ents.length, index = new Map(ents.map((x, i) => [x.id, i]));
    const rels = c.relations.map(r => ({...r, a: index.get(r.from), b: index.get(r.to)}));
    // order (chapter section 2)
    let order = ents.map((_, i) => i);
    if (n <= 7) {
        let best = Infinity;
        const perm = (head, rest) => { if (!rest.length) { const at = new Map(head.map((v, i) => [v, i])), cost = rels.reduce((s, r) => s + Math.abs(at.get(r.a) - at.get(r.b)), 0); if (cost < best) { best = cost; order = head; } return; } rest.forEach((v, i) => perm([...head, v], rest.filter((_, j) => j !== i))); };
        perm([], order);
    } else {
        const seen = new Set(); order = []; const walk = i => { if (seen.has(i)) return; seen.add(i); order.push(i); for (const r of rels) { if (r.a === i) walk(r.b); else if (r.b === i) walk(r.a); } }; ents.forEach((_, i) => walk(i));
    }
    return {c, scene, ents, rels, order, n};
}
const ovalW = title => Math.max(135, Math.ceil(e(title, 13)) + 30);
const hwOf = r => Math.max(58, Math.ceil(e(r.title ?? '', 11) / 2) + 24);

for (const slug of ['chebcon-triangle', 'chebcon-order-by-relations', 'chebcon-arcs', 'chebcon-parallel-and-self', 'chebcon-long-names', 'chebcon-eight-entities', 'chebcon-one-to-many']) {
    test(`Chebotko conceptual ${slug}: order, one centre line, spacing, diamonds and arcs follow the chapter`, () => {
        const {c, scene, ents, rels, order, n} = conceptual(slug);
        const boxes = order.map(v => item(scene, ents[v].id).bounds);
        // one centre line and the left-to-right order
        for (const b of boxes) near(b.y + b.height / 2, boxes[0].y + boxes[0].height / 2, 'centre line');
        boxes.forEach((b, i) => i && assert.ok(b.x > boxes[i - 1].x, 'order'));
        // spans: the attributes of an entity are its fields (the cases write them as `<id>a<k>`)
        const spanOf = v => Math.max(155, ents[v].def.members.reduce((sum, m) => sum + Math.max(155, ovalW(c.elements.find(x => 'conf::' + x.id === m.id).title) + 20), 0));
        const at = new Map(order.map((v, i) => [v, i])), straight = new Set(), firstPair = new Set();
        for (const r of rels) { const i = at.get(r.a), j = at.get(r.b), key = Math.min(i, j) + ':' + Math.max(i, j); if (Math.abs(i - j) === 1 && !firstPair.has(key)) { firstPair.add(key); straight.add(r.id); } }
        order.forEach((v, i) => {
            if (!i) return;
            const w = boxes[i].width, wp = boxes[i - 1].width, F = Math.max(w, spanOf(v)), Fp = Math.max(wp, spanOf(order[i - 1]));
            const need = Math.max(300, ...rels.filter(r => straight.has(r.id) && Math.min(at.get(r.a), at.get(r.b)) === i - 1).map(r => 2 * hwOf(r) + 150));
            const centre = b => b.x + b.width / 2;
            near(centre(boxes[i]) - centre(boxes[i - 1]), Math.max((F + Fp) / 2 + 80, (w + wp) / 2 + need), `spacing ${i}`);
        });
        // relationships
        const top = Math.min(...boxes.map(b => b.y)), arcs = rels.filter(r => !straight.has(r.id)), levels = [], level = new Map();
        const centreOf = v => { const b = item(scene, ents[v].id).bounds; return b.x + b.width / 2; };
        for (const r of [...arcs].sort((p, q) => Math.abs(at.get(p.a) - at.get(p.b)) - Math.abs(at.get(q.a) - at.get(q.b)))) {
            const xs = [centreOf(r.a), centreOf(r.b)], m = (xs[0] + xs[1]) / 2, self = r.a === r.b, lo = Math.min(...xs, m - hwOf(r)) - (self ? 60 : 0), hi = Math.max(...xs, m + hwOf(r)) + (self ? 60 : 0);
            let k = 0; while (levels[k]?.some(([a, b]) => lo < b && a < hi)) k++; (levels[k] ??= []).push([lo, hi]); level.set(r.id, k);
        }
        for (const r of rels) {
            const rec = item(scene, r.id), poly = rec.primitives.filter(p => p.kind === 'path' && /Z$/.test(p.d)).map(p => nums(p.d)).find(v => v.length === 8);
            const cx = (poly[0] + poly[4]) / 2, cy = (poly[3] + poly[7]) / 2, hw = (poly[2] - poly[6]) / 2, xs = [centreOf(r.a), centreOf(r.b)];
            near(cx, (xs[0] + xs[1]) / 2, `${r.id} x`); near(hw, hwOf(r), `${r.id} half width`);
            if (straight.has(r.id)) near(cy, boxes[0].y + boxes[0].height / 2, `${r.id} on the centre line`);
            else near(cy, top - 80 - 110 * level.get(r.id), `${r.id} level ${level.get(r.id)}`);
        }
        assert.ok(n >= 1);
    });
}

test('Chebotko conceptual: the unrelated entities keep the written order and the triangle has one arc above the row', () => {
    const {order} = conceptual('chebcon-bare');
    assert.deepEqual(order, [0, 1]);
    const {scene, rels, ents} = conceptual('chebcon-triangle');
    const above = rels.filter(r => { const rec = item(scene, r.id), ys = rec.primitives.filter(p => p.kind === 'path' && /Z$/.test(p.d)).map(p => nums(p.d)); return ys[0][1] < item(scene, ents[0].id).bounds.y; });
    assert.deepEqual(above.map(r => r.id), ['r3']);
});

// ---- the logical card ----
const MARK = {partition: 'K', clustering: 'C'};
function card(slug, tableId) {
    const c = cases.find(x => x.slug === slug), table = c.elements.find(x => x.id === tableId), cols = table.def.members.map(m => c.elements.find(x => 'conf::' + x.id === m.id));
    const rows = cols.map(col => { const p = col.def.properties ?? {}, kind = p.shape ? {set: 'set', array: 'list', map: 'map'}[p.shape] : '', type = p.datatype ?? '', detail = kind && type && !type.includes('<') ? `${kind}<${type}>` : type || kind; return [col.title + (detail ? ': ' + detail : ''), p.key === 'partition' ? 'K' : p.key === 'clustering' ? 'C' + (p.sort === 'desc' ? '↓' : '↑') : col.def.metadata?.x_member?.static ? 'S' : '']; });
    return {rows, queries: table.def.metadata?.x_chebotko?.queries ?? [], title: table.title};
}
for (const [slug, id] of [['chebtab-keys', 't1'], ['chebtab-static-collections', 't1'], ['chebtab-long-columns', 't1'], ['chebtab-many-columns', 't1'], ['chebtab-no-queries', 't1'], ['chebtab-no-queries', 't2'], ['chebtab-two-tables', 't2']]) {
    test(`Chebotko logical ${slug} ${id}: card width, marker cell, rows and height follow the chapter`, () => {
        const {rows, queries, title} = card(slug, id), scene = load(slug), it = item(scene, id), b = it.bounds;
        const M = Math.max(44, ...rows.map(r => e(r[1], 12) + 20)), N = Math.max(...rows.map(r => e(r[0], 12) + 20));
        // lines of the queries are read from the scene (the wrapping is the same rule as every wrapped text); the width is checked as a lower bound and exact when the title and queries do not decide it
        const need = Math.max(280, N + M, ...queries.flatMap(q => q.split(/\s+/).map(w => e(w, 12) + 42)));
        assert.ok(b.width >= need - .02 && b.width <= need + 20 * 20, `width ${b.width} for ${need}`);
        if (!/[^ ]{20,}/.test(title)) near(b.width, need, 'width');
        const texts = it.primitives.filter(p => p.kind === 'text').flatMap(p => p.runs);
        const bullets = texts.filter(r => r.text === '•').length, lines = texts.filter(r => Math.abs(r.x - (b.x + 24)) < .01).length, head = 59;
        assert.equal(bullets, queries.length);
        const expected = queries.length ? head + 22 * rows.length + 5 + 8 + 14 + 15 * lines + 4 * (queries.length - 1) + 8 : head + 22 * rows.length + 15;
        near(b.height, expected, 'height');
        // the marker cell starts at the right edge minus M: a vertical line there, in every row
        const split = b.x + b.width - M, verticals = it.primitives.filter(p => p.kind === 'path' && p.paint.fill === 'none' && /^M[-\d.]+,[-\d.]+L[-\d.]+,[-\d.]+$/.test(p.d)).map(p => nums(p.d)).filter(v => Math.abs(v[0] - v[2]) < .01);
        assert.equal(verticals.filter(v => Math.abs(v[0] - split) < .02).length, rows.length, 'one marker line per row');
        // every name text ends before the marker cell, measured by the browser
        for (const r of texts.filter(t => rows.some(row => row[0] === t.text))) assert.ok(r.x + widths.get(`${r.fontKey}|12|400|${r.text}`) < split, `${r.text} ends before the marker cell`);
    });
}
test('Chebotko logical: a long view title widens the view to at least the title', () => {
    const scene = load('chebtab-long-title'), view = scene.items[0], t = view.primitives.filter(p => p.kind === 'text').flatMap(p => p.runs).find(r => r.text.startsWith('A long view title'));
    assert.ok(view.bounds.width >= 20 + widths.get(`${t.fontKey}|${t.style['font-size']}|${t.style['font-weight']}|${t.text}`) + 20 - .02);
});
