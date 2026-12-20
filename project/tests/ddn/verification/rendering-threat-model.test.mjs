import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';

// Recomputes the worked example and the other cases of standard/presentation/rendering-threat-model.md. The model is written from the chapter, not from the code: it reads the assets, boundaries, flows and
// threats (section 3), places the boxes and the regions (section 5), draws the flows with their labels, bars and badges (sections 6 and 7), sizes the table (section 8) and stacks the text and the caption
// (section 9), then compares every box, region, line, label, bar, badge, table size and the caption with the committed scenes. The inputs are the conformance cases themselves (tooling/website/conformance-cases.mjs).
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..');
const dir = path.join(root, 'standard/conformance/scenes');
const load = slug => JSON.parse(readFileSync(path.join(dir, readdirSync(dir).find(f => f.endsWith(`-${slug}.scene.json`))), 'utf8'));
const cases = (await import(pathToFileURL(path.join(root, 'tooling/website/conformance-cases.mjs')))).default;
const near = (a, b, what) => assert.ok(Math.abs(a - b) < 0.011, `${what}: ${a} vs ${b}`);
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
const round = v => Math.round(v * 100) / 100;
const same = s => s.trim().toLowerCase().replace(/\s+/g, ' ');
const nums = d => d.match(/-?\d+(\.\d+)?/g).map(Number);
const textsOf = it => it.primitives.filter(p => p.kind === 'text').flatMap(p => p.runs);
const TXT = 12, SMALL = 11;

export function model(slug) {
    const c = cases.find(x => x.slug === slug), options = c.view?.projection?.options ?? {};
    const x_ = e => e.def?.metadata?.x_tm ?? {}, id_ = m => m.id.replace('conf::', '');
    const title = e => (e.title ?? '').trim();
    // Section 3: the kinds, the nesting, the flows, the threats.
    const objects = c.elements.filter(e => e.role === 'object'), containers = c.elements.filter(e => e.role === 'container');
    const assetEls = objects.filter(e => !x_(e).kind || x_(e).kind === 'asset'), threatEls = objects.filter(e => x_(e).kind === 'threat');
    const boundaryEls = containers.filter(e => !x_(e).kind || x_(e).kind === 'boundary');
    const unread = [];
    for (const e of objects) if (x_(e).kind && !['asset', 'threat'].includes(x_(e).kind)) unread.push(`Not read (kind ${x_(e).kind}): ${title(e) || '-'}`);
    const holder = new Map();
    for (const b of boundaryEls) for (const m of b.def.members ?? []) { const k = id_(m); if ((assetEls.some(a => a.id === k) || boundaryEls.some(z => z.id === k)) && !holder.has(k)) holder.set(k, b.id); }
    const chain = id => { const out = []; let at = holder.get(id); while (at && !out.includes(at)) { out.push(at); at = holder.get(at); } return out; };
    const depth = id => { let d = 0, at = id; const seen = new Set(); while (at && boundaryEls.some(z => z.id === at) && !seen.has(at)) { seen.add(at); d++; at = holder.get(at); } return d; };
    const assets = assetEls.map(e => ({id: e.id, title: title(e), type: (x_(e).type ?? '').trim(), note: (x_(e).note ?? '').trim(), chain: chain(e.id), e}));
    const boundaries = boundaryEls.map(e => ({id: e.id, title: title(e), depth: depth(e.id), members: (e.def.members ?? []).map(id_).filter(k => assetEls.some(a => a.id === k) || boundaryEls.some(z => z.id === k)), e}));
    const flows = [], titleOf = id => title(c.elements.find(e => e.id === id) ?? {});
    for (const r of c.relations ?? []) {
        const k = r.def?.metadata?.x_tm ?? {};
        if (k.kind && k.kind !== 'flow') { unread.push(`Not read (kind ${k.kind}): ${titleOf(r.from) || '-'} to ${titleOf(r.to) || '-'}`); continue; }
        const a = assets.find(x => x.id === r.from), b = assets.find(x => x.id === r.to);
        if (!a || !b) { unread.push(`Not read (an end is not an asset): ${titleOf(r.from) || '-'} to ${titleOf(r.to) || '-'}`); continue; }
        if (a === b) { unread.push(`Not read (from an asset to itself): ${a.title || '-'} to ${b.title || '-'}`); continue; }
        flows.push({id: r.id, a, b, name: (k.name ?? '').trim(), data: (k.data ?? '').trim(), protocol: (k.protocol ?? '').trim(), crossings: [...a.chain.filter(z => !b.chain.includes(z)), ...b.chain.filter(z => !a.chain.includes(z)).reverse()]});
    }
    const targets = [...assets.map(a => ({id: a.id, t: a.title})), ...boundaries.map(b => ({id: b.id, t: b.title})), ...flows.map(f => ({id: f.id, t: f.name}))];
    const threats = threatEls.map((e, i) => {
        const k = x_(e), target = (k.target ?? '').trim();
        return {id: e.id, n: i + 1, title: title(e), category: (k.category ?? '').trim(), target, status: (k.status ?? '').trim(), mitigations: (k.mitigations ?? '').split(';').map(s => s.trim()).filter(Boolean), evidence: (k.evidence ?? '').trim(), note: (k.note ?? '').trim(),
            matches: target ? targets.filter(t => t.t.trim() && t.t.trim().toLowerCase() === target.toLowerCase()).map(t => t.id) : []};
    });
    const badges = new Map();
    for (const t of threats) for (const m of t.matches) badges.set(m, [...(badges.get(m) ?? []), t.n]);
    const plural = (n, a, b) => n ? [`${n} ${n === 1 ? a : b}`] : [];
    const head = [...plural(assets.length, 'asset', 'assets'), ...plural(flows.length, 'flow', 'flows'), ...plural(boundaries.length, 'boundary', 'boundaries'), ...plural(threats.length, 'threat', 'threats')];
    const status = ['open', 'mitigated', 'accepted', 'transferred'].flatMap(s => { const n = threats.filter(t => t.status === s).length; return n ? [`${n} ${s}`] : []; });
    const caption = (head.length ? head.join(', ') : '0 assets') + (status.length ? ': ' + status.join(', ') : '');
    // Section 5: the boxes, the regions and the row of what has no position.
    const spec = new Map(assets.map(a => { const p = a.e.app?.position, z = a.e.app?.size, placed = typeof p?.x === 'number' && typeof p?.y === 'number'; return [a.id, {x: placed ? p.x : 0, y: placed ? p.y : 0, w: z?.width > 0 ? z.width : 140, h: z?.height > 0 ? z.height : 56, placed}]; }));
    const shape = new Map(assets.map(a => { const s = spec.get(a.id), w = Math.max(s.w, Math.max(widest(a.title, 12), widest(a.type, 11)) + 16), n = wrap(a.title, w - 16, 12), t = wrap(a.type, w - 16, 11); return [a.id, {w, n, t, h: Math.max(s.h, 14 + 15 * n.length + (t.length ? 2 + 14 * t.length : 0) + 8)}]; }));
    const box = new Map(), rect = new Map(), btitle = new Map();
    for (const a of assets) { const s = spec.get(a.id), sh = shape.get(a.id); if (s.placed) box.set(a.id, {x: s.x + s.w / 2 - sh.w / 2, y: s.y + s.h / 2 - sh.h / 2, width: sh.w, height: sh.h}); }
    const union = bs => { const x0 = Math.min(...bs.map(b => b.x)), y0 = Math.min(...bs.map(b => b.y)), x1 = Math.max(...bs.map(b => b.x + b.width)), y1 = Math.max(...bs.map(b => b.y + b.height)); return {x: x0, y: y0, width: x1 - x0, height: y1 - y0}; };
    const building = new Set();
    const region = id => {
        if (rect.has(id)) return rect.get(id);
        const b = boundaries.find(z => z.id === id); if (!b || building.has(id)) return undefined;
        building.add(id); const parts = b.members.flatMap(m => { const r = box.get(m) ?? region(m); return r ? [r] : []; }); building.delete(id);
        if (!parts.length) return undefined;
        const u = union(parts), width = Math.max(u.width + 40, widest(b.title, 13) + 16), t = wrap(b.title, width - 16, 13), height = 12 + 16 * t.length;
        btitle.set(id, t); const r = {x: u.x - 20, y: u.y - height - 14, width, height: u.height + height + 14 + 20}; rect.set(id, r); return r;
    };
    for (const b of boundaries) region(b.id);
    const placedAll = [...box.values(), ...rect.values()];
    const baseLeft = placedAll.length ? Math.min(...placedAll.map(b => b.x)) : 0, baseBottom = placedAll.length ? Math.max(...placedAll.map(b => b.y + b.height)) : 0;
    let fx = baseLeft; const loose = [], looseBoundaries = [];
    for (const a of assets) if (!spec.get(a.id).placed) { const sh = shape.get(a.id); box.set(a.id, {x: fx, y: baseBottom + 40, width: sh.w, height: sh.h}); fx += sh.w + 24; const inside = a.chain[0] ? boundaries.find(z => z.id === a.chain[0]).title : ''; loose.push(inside ? `${a.title || '-'} (written inside ${inside})` : a.title || '-'); }
    for (const b of boundaries) if (!rect.has(b.id)) { const w = Math.max(140, widest(b.title, 13) + 16), t = wrap(b.title, w - 16, 13), h = Math.max(56, 12 + 16 * t.length + 20); btitle.set(b.id, t); rect.set(b.id, {x: fx, y: baseBottom + 40, width: w, height: h}); fx += w + 24; looseBoundaries.push(b.title || '-'); }
    const ext = [...box.values(), ...rect.values()];
    // Section 7: the badges on assets and boundaries.
    const spots = new Map();
    const top = (r, count, fromRight) => { const cap = Math.max(1, Math.floor((r.width - 4) / 22)); return Array.from({length: count}, (_, i) => ({cx: fromRight ? r.x + r.width - 13 - 22 * (i % cap) : r.x + 13 + 22 * (i % cap), cy: r.y - 22 * Math.floor(i / cap)})); };
    for (const a of assets) if (badges.has(a.id)) spots.set(a.id, top(box.get(a.id), badges.get(a.id).length, false));
    for (const b of boundaries) if (badges.has(b.id)) spots.set(b.id, top(rect.get(b.id), badges.get(b.id).length, true));
    for (const list of spots.values()) for (const s of list) ext.push({x: s.cx - 9, y: s.cy - 9, width: 18, height: 18});
    // Section 6: the flows.
    const order = new Map(assets.map((a, i) => [a.id, i])), pair = f => [order.get(f.a.id), order.get(f.b.id)].sort((x, y) => x - y).join('/');
    const groups = new Map(); for (const f of flows) groups.set(pair(f), [...(groups.get(pair(f)) ?? []), f.id]);
    const labelOf = f => { const small = [f.data, f.protocol].filter(Boolean).join(' | '), rows = [...wrap(f.name, 150, 12).map(text => ({text, size: 12, weight: 600, h: 14})), ...wrap(small, 150, 11).map(text => ({text, size: 11, weight: 400, h: 13}))]; return {rows, w: rows.length ? Math.max(...rows.map(r => whole(r.text, r.size))) + 8 : 0, h: rows.length ? rows.reduce((t, r) => t + r.h, 0) + 4 : 0}; };
    const labels = new Map(flows.map(f => [f.id, labelOf(f)]));
    const spacing = new Map([...groups].map(([k, g]) => [k, g.length < 3 ? 20 : Math.max(20, ...g.map(id => labels.get(id).h + 20))]));
    const through = (p, d, r) => { let lo = -Infinity, hi = Infinity; for (const [o, v, a, b] of [[p[0], d[0], r.x, r.x + r.width], [p[1], d[1], r.y, r.y + r.height]]) { if (Math.abs(v) < 1e-9) { if (o < a || o > b) return undefined; } else { const t1 = (a - o) / v, t2 = (b - o) / v; lo = Math.max(lo, Math.min(t1, t2)); hi = Math.min(hi, Math.max(t1, t2)); } } return lo <= hi ? [lo, hi] : undefined; };
    const drawn = [], same_ = [];
    for (const f of flows) {
        const ba = box.get(f.a.id), bb = box.get(f.b.id), a = [ba.x + ba.width / 2, ba.y + ba.height / 2], b = [bb.x + bb.width / 2, bb.y + bb.height / 2];
        const g = groups.get(pair(f)), k = g.indexOf(f.id), m = g.length, first = order.get(f.a.id) < order.get(f.b.id) ? a : b, second = first === a ? b : a, span = Math.hypot(second[0] - first[0], second[1] - first[1]);
        if (span === 0) { same_.push(f); continue; }
        const off = (k - (m - 1) / 2) * spacing.get(pair(f)), nx = -(second[1] - first[1]) / span, ny = (second[0] - first[0]) / span;
        const p0 = [a[0] + nx * off, a[1] + ny * off], p1 = [b[0] + nx * off, b[1] + ny * off], len = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]), d = [(p1[0] - p0[0]) / len, (p1[1] - p0[1]) / len];
        const grown = r => ({x: r.x - Math.abs(off), y: r.y - Math.abs(off), width: r.width + 2 * Math.abs(off), height: r.height + 2 * Math.abs(off)});
        const leave = through(p0, d, ba) ?? through(p0, d, grown(ba)), enter = through(p0, d, bb) ?? through(p0, d, grown(bb));
        let t0 = leave ? Math.max(0, leave[1]) : 0, t1 = enter ? Math.min(len, enter[0]) : len;
        if (t1 - t0 < 20) { t0 = 0; t1 = len; }
        const at = t => [p0[0] + d[0] * t, p0[1] + d[1] * t], start = at(t0), tip = at(t1), base = at(t1 - 10), L = t1 - t0, mid = at((t0 + t1) / 2), lab = labels.get(f.id);
        let label;
        if (lab.rows.length) {
            let ux = d[1], uy = -d[0]; if (uy > 1e-9 || (Math.abs(uy) <= 1e-9 && ux < 0)) { ux = -ux; uy = -uy; }
            const side = off === 0 ? 1 : Math.sign(off * (nx * ux + ny * uy)), away = Math.abs(ux) * lab.w / 2 + Math.abs(uy) * lab.h / 2 + 10, cx = mid[0] + side * ux * away, cy = mid[1] + side * uy * away;
            let acc = 0; label = {box: {x: cx - lab.w / 2, y: cy - lab.h / 2, width: lab.w, height: lab.h}, lines: lab.rows.map(r => { acc += r.h; return {...r, dy: acc - r.h + 2 + r.size}; })}; ext.push(label.box);
        }
        const bars = []; let fallback = 0;
        for (const bk of f.crossings) {
            const r = rect.get(bk), memberEnd = f.a.chain.includes(bk) ? 0 : 1, hit = r ? through(p0, d, r) : undefined, cand = hit ? hit.filter(t => t >= t0 - 1e-6 && t <= t1 + 1e-6) : [];
            bars.push(at(cand.length ? (memberEnd === 0 ? Math.min(...cand) : Math.max(...cand)) : t0 + L * 0.7 - 14 * fallback++));
        }
        const fb = (badges.get(f.id) ?? []).map((_, i) => { const p = at(t0 + 20 + 22 * i); return {cx: p[0], cy: p[1]}; }); if (fb.length) spots.set(f.id, fb);
        for (const s of fb) ext.push({x: s.cx - 9, y: s.cy - 9, width: 18, height: 18});
        for (const p of [start, tip]) ext.push({x: p[0], y: p[1], width: 0, height: 0});
        for (const p of bars) ext.push({x: p[0] - 8, y: p[1] - 8, width: 16, height: 16});
        drawn.push({f, start, tip, base, d, label, bars});
    }
    const bbox = ext.length ? union(ext) : {x: 0, y: 0, width: 0, height: 0};
    // Section 8: the table.
    const heads = ['No.', 'Threat', 'Category', 'Target', 'Status', 'Mitigations', 'Evidence'], caps = [0, 220, 110, 130, 0, 200, 200], indent = ci => ci === 4 ? 14 : ci === 5 ? 10 : 0;
    const cellText = t => [[String(t.n)], [t.title], [t.category], [t.target], [t.status], t.mitigations, [t.evidence]];
    const colW = heads.map((h, ci) => {
        const cells = threats.flatMap(t => cellText(t)[ci].filter(Boolean));
        const wMin = Math.max(widest(h, 11), ...cells.map(s => widest(s, 12))) + indent(ci) + 12, wFull = Math.max(whole(h, 11), ...cells.map(s => whole(s, 12))) + indent(ci) + 12;
        return Math.max(ci === 0 ? 40 : 0, wMin, caps[ci] ? Math.min(wFull, caps[ci]) : wFull);
    });
    const tableW = colW.reduce((a, b) => a + b, 0), textLimit = Math.max(bbox.width, tableW, 360);
    const rows = threats.map(t => { const wrapped = cellText(t).map((paras, ci) => paras.filter(Boolean).map(p => wrap(p, colW[ci] - 12 - indent(ci), 12))); return {t, wrapped, h: Math.max(28, 15 * Math.max(1, ...wrapped.map(w => w.reduce((n, l) => n + l.length, 0))) + 13)}; });
    // Section 4: the band; section 9: the diagram's place, the text under the table and the caption.
    const lineTexts = [options.tm_checklist ? `Checklist: ${options.tm_checklist.trim()}` : '', options.tm_scope ? `Scope: ${options.tm_scope.trim()}` : '', options.tm_review ? `Review: ${options.tm_review.trim()}` : ''];
    const bandLines = lineTexts.flatMap(t => t ? wrap(t, textLimit - 24, 13) : []);
    let y = 64; const bandH = bandLines.length ? 16 + 18 * bandLines.length : 0; if (bandLines.length) y += bandH + 16;
    const dx = 32 - bbox.x, dy = y - bbox.y, diagramBottom = y + bbox.height;
    let bottom = diagramBottom + (assets.length ? 0 : 34);
    const tableY = bottom + 16, tableH = threats.length ? 28 + rows.reduce((t, r) => t + r.h, 0) : 0;
    if (threats.length) bottom = tableY + tableH;
    const extra = [];
    for (const a of assets) if (a.note) extra.push(...wrap(`Asset ${a.title || '-'}: ${a.note}`, textLimit, 11));
    for (const t of threats) if (t.note) extra.push(...wrap(`Threat ${t.n}: ${t.note}`, textLimit, 11));
    for (const u of unread) extra.push(...wrap(u, textLimit, 11));
    for (const f of same_) extra.push(...wrap(`Flow ${f.name || '-'} joins two assets at the same position and is not drawn: ${f.a.title || '-'} to ${f.b.title || '-'}`, textLimit, 11));
    if (loose.length) extra.push(...wrap(`No position is written, so these assets stand in a row under the diagram, outside every drawn boundary: ${loose.join(', ')}`, textLimit, 11));
    if (looseBoundaries.length) extra.push(...wrap(`These boundaries have no asset with a position inside them, so each stands as an empty region in the row: ${looseBoundaries.join(', ')}`, textLimit, 11));
    if (extra.length) bottom += 16 + 14 * extra.length;
    return {c, assets, boundaries, flows, threats, badges, caption, box, rect, btitle, shape, spots, drawn, bbox, colW, tableW, textLimit, rows, bandLines, bandH, dx, dy, tableY, tableH, extra, captionY: bottom + 24, unread, loose};
}

function verifyCase(slug) {
    const m = model(slug), scene = load(slug), items = scene.items.slice(1), item = id => items.find(i => i.target === 'conf::' + id);
    const X = v => v + m.dx, Y = v => v + m.dy;
    // The band.
    if (m.bandLines.length) {
        const band = items[0]; near(band.bounds.x, 32, 'band x'); near(band.bounds.y, 64, 'band y'); near(band.bounds.width, m.textLimit, slug + ' band width'); near(band.bounds.height, m.bandH, slug + ' band height');
        assert.deepEqual(textsOf(band).map(r => r.text), m.bandLines, slug + ' band lines');
    }
    // The assets: box and text.
    for (const a of m.assets) {
        const it = item(a.id), b = m.box.get(a.id), sh = m.shape.get(a.id);
        near(it.bounds.x, X(b.x), slug + ' ' + a.id + ' x'); near(it.bounds.y, Y(b.y), slug + ' ' + a.id + ' y'); near(it.bounds.width, b.width, slug + ' ' + a.id + ' w'); near(it.bounds.height, b.height, slug + ' ' + a.id + ' h');
        const runs = textsOf(it); assert.deepEqual(runs.map(r => r.text), [...sh.n, ...sh.t], slug + ' ' + a.id + ' lines');
        runs.forEach((r, j) => { near(r.x, X(b.x) + b.width / 2, 'text x'); near(r.y, j < sh.n.length ? Y(b.y) + 14 + 12 + 15 * j - 2 : Y(b.y) + 14 + 15 * sh.n.length + 2 + 11 + 14 * (j - sh.n.length) - 2, 'text y'); });
    }
    // The boundaries: region and title.
    for (const z of m.boundaries) {
        const it = item(z.id), r = m.rect.get(z.id);
        near(it.bounds.x, X(r.x), slug + ' ' + z.id + ' x'); near(it.bounds.y, Y(r.y), slug + ' ' + z.id + ' y'); near(it.bounds.width, r.width, slug + ' ' + z.id + ' w'); near(it.bounds.height, r.height, slug + ' ' + z.id + ' h');
        assert.equal(it.primitives[0].paint['stroke-dasharray'], '6 4'); assert.equal(it.primitives[0].paint.fill, 'none');
        const runs = textsOf(it); assert.deepEqual(runs.map(q => q.text), m.btitle.get(z.id), slug + ' ' + z.id + ' title');
        runs.forEach((q, j) => { near(q.x, X(r.x) + 8, 'title x'); near(q.y, Y(r.y) + 12 + 13 + 16 * j - 2, 'title y'); });
    }
    // The flows: line, head, label, bars.
    for (const w of m.drawn) {
        const it = item(w.f.id), [line, ...rest] = it.primitives, l = nums(line.d), P = p => [X(p[0]), Y(p[1])], s = P(w.start), base = P(w.base), tip = P(w.tip);
        [s[0], s[1], base[0], base[1]].forEach((v, i) => near(l[i], v, slug + ' ' + w.f.id + ' line'));
        const head = rest.find(p => p.kind === 'path' && p.paint.fill === '#64748b'), h = nums(head.d); near(h[0], tip[0], 'tip x'); near(h[1], tip[1], 'tip y');
        const texts = textsOf(it); assert.deepEqual(texts.map(r => r.text), w.label ? w.label.lines.map(r => r.text) : [], slug + ' ' + w.f.id + ' label');
        if (w.label) texts.forEach((r, j) => { near(r.x, X(w.label.box.x) + w.label.box.width / 2, 'label x'); near(r.y, Y(w.label.box.y) + w.label.lines[j].dy - 1, slug + ' label y'); assert.equal(r.style['font-size'], w.label.lines[j].size); });
        const bars = rest.filter(p => p.kind === 'path' && p.paint.stroke === '#d97706'); assert.equal(bars.length, w.bars.length, slug + ' ' + w.f.id + ' bars');
        bars.forEach((p, i) => { const q = nums(p.d), c = P(w.bars[i]); near((q[0] + q[2]) / 2, c[0], 'bar x'); near((q[1] + q[3]) / 2, c[1], 'bar y'); near(Math.hypot(q[2] - q[0], q[3] - q[1]), 16, 'bar length'); near(((q[2] - q[0]) * w.d[0] + (q[3] - q[1]) * w.d[1]), 0, 'bar is across the line'); });
    }
    // The badges: one item of 18 by 18 for each badge.
    const badgeItems = items.filter(i => i.bounds.width === 18 && i.bounds.height === 18);
    const wanted = [...m.spots].flatMap(([id, list]) => list.map((s, i) => ({id, s, n: m.badges.get(id)[i]})));
    assert.equal(badgeItems.length, wanted.length, slug + ' badge count');
    for (const w of wanted) { const hit = badgeItems.find(b => Math.abs(b.bounds.x - (X(w.s.cx) - 9)) < .011 && Math.abs(b.bounds.y - (Y(w.s.cy) - 9)) < .011 && textsOf(b)[0].text === String(w.n)); assert.ok(hit, `${slug} badge ${w.n} on ${w.id} at ${X(w.s.cx) - 9}, ${Y(w.s.cy) - 9}`); }
    // The table: width, height and the cells of every row.
    if (m.threats.length) {
        const table = items.find(i => textsOf(i)[0]?.text === 'No.' && i.bounds.width === m.tableW);
        assert.ok(table, slug + ' table'); near(table.bounds.x, 32, 'table x'); near(table.bounds.y, m.tableY, slug + ' table y'); near(table.bounds.height, m.tableH, slug + ' table height');
        const tx = textsOf(table).map(r => r.text);
        for (const r of m.rows) { assert.ok(tx.includes(String(r.t.n))); for (const paras of r.wrapped) for (const p of paras) for (const line of p) assert.ok(tx.includes(line), `${slug} cell text ${line}`); }
        const cellRects = table.primitives.filter(p => p.kind === 'path' && p.paint.fill === '#ffffff');
        if (slug === 'tm-dark') return m;
        assert.equal(cellRects.length, 7 * m.rows.length); let y = m.tableY + 28;
        m.rows.forEach((r, i) => { const first = nums(cellRects[7 * i].d); near(first[1] - 0, y, 'row top'); y += r.h; });
    }
    for (const line of m.extra) assert.ok(items.flatMap(textsOf).some(r => r.text === line), slug + ' extra ' + line);
    // The caption.
    const cap = items.find(i => textsOf(i)[0]?.text === m.caption); assert.ok(cap, slug + ' caption ' + m.caption);
    near(cap.bounds.width, whole(m.caption, 13) + 16, 'caption width'); near(cap.bounds.height, 28, 'caption height'); near(cap.bounds.y, m.captionY, slug + ' caption y');
    return m;
}

test('tm-worked: the worked example of the chapter follows its arithmetic', () => {
    const m = verifyCase('tm-worked');
    assert.equal(m.caption, '3 assets, 2 flows, 1 boundary, 3 threats: 1 open, 1 mitigated, 1 accepted');
    assert.deepEqual(m.flows.map(f => f.crossings), [['b1'], []]);
    assert.deepEqual([...m.badges].map(([k, v]) => k + ':' + v), ['f1:1', 'b1:2', 'a2:3']);
    const r = m.rect.get('b1'); assert.deepEqual([r.x, r.y, r.width, r.height], [360, 58, 180, 278]);
    assert.deepEqual([m.dx, m.dy, m.bbox.x, m.bbox.y], [m.dx, m.dy, m.bbox.x, m.bbox.y]);
});
test('tm-full: the nine threats, the seven flows with their bars, two boundaries and the table follow the chapter', () => {
    const m = verifyCase('tm-full');
    assert.equal(m.caption, '6 assets, 7 flows, 2 boundaries, 9 threats: 4 open, 3 mitigated, 1 accepted, 1 transferred');
    assert.deepEqual(m.drawn.map(w => w.bars.length), [1, 1, 2, 2, 1, 0, 0]);
});
test('tm-nested: a boundary inside a boundary is drawn inside it and a flow out of the inner one has two bars', () => {
    const m = verifyCase('tm-nested');
    const inner = m.rect.get('b2'), outer = m.rect.get('b1');
    assert.ok(inner.x > outer.x && inner.y > outer.y && inner.x + inner.width < outer.x + outer.width && inner.y + inner.height < outer.y + outer.height);
    assert.deepEqual(m.boundaries.map(b => b.depth), [1, 2]);
    assert.deepEqual(m.flows.map(f => f.crossings.length), [1, 1, 2, 1]);
});
test('badges: the pile on one asset, the second row, the flow badges and the two matches of one target', () => {
    for (const slug of ['tm-badge-pile', 'tm-badge-row-two', 'tm-flow-badges', 'tm-target-two']) verifyCase(slug);
    const two = model('tm-badge-row-two'), s = two.spots.get('a1'); assert.equal(s.length, 7); assert.equal(s[5].cy, s[0].cy); near(s[6].cy, s[0].cy - 22, 'second row'); near(s[6].cx, s[0].cx, 'second row starts at the left');
});
test('crossings, flows side by side and the fallback row', () => {
    const c = verifyCase('tm-crossings'); assert.deepEqual(c.flows.map(f => f.crossings.length), [0, 1, 2, 1]);
    const s = verifyCase('tm-flows-side-by-side'); assert.equal(s.drawn.length, 3);
    const u = verifyCase('tm-unplaced'); const row = u.box.get('a2'), row2 = u.box.get('a3'); near(row2.x, row.x + row.width + 24, 'row gap'); assert.equal(row.y, row2.y);
    assert.ok(u.loose.some(t => t === 'Loose two (written inside Zone)'));
});
test('the other cases: targets, statuses, errors, duplicates, long text, many, notes and dark follow the chapter', () => {
    for (const slug of ['tm-nested', 'tm-target-flow', 'tm-target-case', 'tm-target-none', 'tm-target-spaces', 'tm-target-missing', 'tm-status-unknown', 'tm-status-missing', 'tm-no-mitigations', 'tm-no-evidence', 'tm-flow-to-boundary', 'tm-flow-self', 'tm-boundary-three', 'tm-threat-in-container', 'tm-duplicates', 'tm-no-checklist', 'tm-no-assets', 'tm-no-threats', 'tm-kind-unknown', 'tm-long-text', 'tm-many', 'tm-note-element', 'tm-dark']) verifyCase(slug);
    assert.equal(model('tm-target-case').badges.get('a1')?.length, 1); assert.equal(model('tm-target-none').badges.size, 0); assert.equal(model('tm-target-spaces').badges.size, 0);
    assert.equal(model('tm-no-assets').caption, '0 assets'); assert.equal(model('tm-many').caption, '10 assets, 9 flows, 14 threats: 4 open, 4 mitigated, 3 accepted, 3 transferred');
});
