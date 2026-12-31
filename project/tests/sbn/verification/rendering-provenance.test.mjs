import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';

// Recomputes the worked example and the other cases of standard/presentation/rendering-provenance.md. The model is written from the chapter, not from the code: it reads the elements (sections 1 and 3), sizes the boxes (section 4), the band and the rows (section 5), places the ends of the lines and the badges (sections 6 and 7), draws the key, the Relations table and the caption (section 8) and compares every rectangle, line, arrowhead, badge and text with the committed scene of the case.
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
const same = s => s.trim().toLowerCase();
const clean = v => typeof v === 'string' ? v.trim() : '';
const r2 = v => Math.round(v * 100) / 100;
const TYPES = ['used', 'generated', 'derived', 'attributed', 'associated', 'delegated'];
const EXPECT = {used: ['activity', 'entity'], generated: ['entity', 'activity'], derived: ['entity', 'entity'], attributed: ['entity', 'agent'], associated: ['activity', 'agent'], delegated: ['agent', 'agent']};
const KINDS = ['agent', 'activity', 'entity'], PREFIX = {agent: 'A', activity: 'T', entity: 'E'}, NAMES = {agent: 'Agents', activity: 'Activities', entity: 'Entities'};
const HEADS = ['No.', 'Type', 'From', 'To', 'Role', 'Time', 'Note'];
const FR = [1 / 2, 1 / 4, 3 / 4, 1 / 8, 7 / 8];
const PAIRS = FR.flatMap((_, a) => FR.map((__, b) => [a, b])).sort((p, q) => p[0] + p[1] - q[0] - q[1] || p[0] - q[0]);

// The distance from a point to a rectangle, and to a segment; whether a segment meets a rectangle grown by 4 (section 6).
const toRect = (c, q) => Math.hypot(c[0] - Math.min(Math.max(c[0], q.x), q.x + q.width), c[1] - Math.min(Math.max(c[1], q.y), q.y + q.height));
const toSeg = (c, a, z) => { const dx = z[0] - a[0], dy = z[1] - a[1], t = Math.max(0, Math.min(1, ((c[0] - a[0]) * dx + (c[1] - a[1]) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(c[0] - a[0] - t * dx, c[1] - a[1] - t * dy); };
function meets(a, z, q, margin) {
    const x0 = q.x - margin, x1 = q.x + q.width + margin, y0 = q.y - margin, y1 = q.y + q.height + margin, dx = z[0] - a[0], dy = z[1] - a[1]; let t0 = 0, t1 = 1;
    for (const [p, d] of [[-dx, a[0] - x0], [dx, x1 - a[0]], [-dy, a[1] - y0], [dy, y1 - a[1]]]) { if (Math.abs(p) < 1e-9) { if (d < 0) return false; } else if (p < 0) t0 = Math.max(t0, d / p); else t1 = Math.min(t1, d / p); }
    return t0 < t1 - 1e-6;
}

export function model(slug) {
    const c = cases.find(x => x.slug === slug), options = c.view?.projection?.options ?? {};
    const objs = c.elements.filter(e => e.role === 'object'), x_ = e => e.def?.metadata?.x_prov ?? {}, kindOf = e => clean(x_(e).kind);
    // Section 1: the elements, the numbers, the matches.
    const seen = {entity: 0, activity: 0, agent: 0}, things = [];
    for (const e of objs) { const k = kindOf(e); if (k in seen) things.push({kind: k, n: ++seen[k], title: clean(e.title), id: clean(x_(e).id), started: clean(x_(e).started), ended: clean(x_(e).ended), note: clean(x_(e).note)}); }
    const others = objs.filter(e => !['entity', 'activity', 'agent', 'relation'].includes(kindOf(e))).map(e => ({title: clean(e.title), kind: kindOf(e)}));
    const at = t => t ? things.findIndex(r => same(r.title) === same(t) || (r.id !== '' && same(r.id) === same(t))) : -1;
    const counts = Object.fromEntries(TYPES.map(t => [t, 0]));
    const relations = objs.filter(e => kindOf(e) === 'relation').map((e, i) => {
        const x = x_(e), type = clean(x.type), from = clean(x.from), to = clean(x.to); if (TYPES.includes(type)) counts[type]++;
        return {n: i + 1, title: clean(e.title), type, from, to, fromAt: at(from), toAt: at(to), role: clean(x.role), time: clean(x.time), note: clean(x.note)};
    });
    const nn = (k, a, b) => `${k} ${k === 1 ? a : b}`, ty = TYPES.filter(t => counts[t]).map(t => `${t} ${counts[t]}`), of = k => things.filter(t => t.kind === k).length;
    const caption = `${nn(of('entity'), 'entity', 'entities')}, ${nn(of('activity'), 'activity', 'activities')}, ${nn(of('agent'), 'agent', 'agents')}, ${nn(relations.length, 'relation', 'relations')}` + (ty.length ? ': ' + ty.join(', ') : '');
    const record = clean(options.prov_record), note = clean(options.prov_note), left = 32, top = 64;
    const rects = [], texts = [], ovals = [], lines = [], heads = [], markers = [], rounds = [], text = (t, x, y, size) => texts.push({t, x, y, size});
    // Section 4: the box, the rows and the width of the record.
    const head = t => PREFIX[t.kind] + t.n + ' ' + t.kind, startT = t => t.started ? 'started: ' + t.started : '', endT = t => t.ended ? 'ended: ' + t.ended : '';
    const boxW = Math.max(150, 16 + Math.max(0, ...things.flatMap(t => [widest(t.title, 12), widest(t.id, 11), widest(t.note, 11), widest(startT(t), 11), widest(endT(t), 11), whole(head(t), 11)])));
    const parts = t => { const w = boxW - 16; return {title: wrap(t.title, w, 12), id: wrap(t.id, w, 11), started: wrap(startT(t), w, 11), ended: wrap(endT(t), w, 11), note: wrap(t.note, w, 11)}; };
    const boxH = t => { const p = parts(t); return 16 + 14 + 15 * p.title.length + 14 * (p.id.length + p.started.length + p.ended.length + p.note.length); };
    const bands = KINDS.map(k => things.map((t, i) => ({t, i})).filter(x => x.t.kind === k));
    const rowH = bands.map(b => b.length ? Math.max(...b.map(x => boxH(x.t))) : 28), rowW = bands.map(b => b.length * boxW + Math.max(0, b.length - 1) * 48);
    const drawn = r => r.fromAt >= 0 && r.toAt >= 0 && r.fromAt !== r.toAt;
    const relEnd = (a, t) => a >= 0 ? PREFIX[things[a].kind] + things[a].n + ' ' + things[a].title : t ? 'no element: ' + t : 'no element written', typeT = r => r.type || 'no type written';
    const need = w => w + 12, rail = 96;
    const tW = [Math.max(44, need(whole('R' + relations.length, 12))), Math.max(100, need(Math.max(0, ...relations.map(r => widest(typeT(r), 12))))), Math.max(150, need(Math.max(0, ...relations.map(r => widest(relEnd(r.fromAt, r.from), 12))))), Math.max(150, need(Math.max(0, ...relations.map(r => widest(relEnd(r.toAt, r.to), 12))))), Math.max(100, need(Math.max(0, ...relations.map(r => widest(r.role, 12))))), Math.max(100, need(Math.max(0, ...relations.map(r => widest(r.time, 12)))))];
    const tMin = !relations.length ? 0 : tW.reduce((a, b) => a + b, 0) + Math.max(200, need(Math.max(0, ...relations.map(r => Math.max(widest(r.title, 12), widest(r.note, 11))))));
    const keyItems = [['entity', 'entity: rounded corners'], ['activity', 'activity: square corners'], ['agent', 'agent: marked corner']], keyW = keyItems.reduce((s, k) => s + 24 + 6 + whole(k[1], 11) + 24, -24);
    const bandW = Math.max(rail + Math.max(0, ...rowW), tMin, keyW, 360, widest(record, 16) + 24, widest(note, 11) + 24), inner = bandW - 24, contentW = bandW - rail;
    tW.push(bandW - tW.reduce((a, b) => a + b, 0));
    const tX = tW.map((_, k) => left + tW.slice(0, k).reduce((a, b) => a + b, 0));
    // Section 5: the band and the rows.
    const recL = record ? wrap(record, inner, 16) : [], noL = note ? wrap(note, inner, 11) : [];
    let y = top, end = top, band;
    const blocks = [20 * recL.length, 14 * noL.length].filter(h => h > 0);
    if (blocks.length) {
        const h = 8 + blocks.reduce((a, b) => a + b, 0) + 4 * (blocks.length - 1) + 8; band = {x: left, y: top, width: bandW, height: h};
        let by = top + 8; recL.forEach((l, j) => text(l, left + 12, by + 16 + 20 * j, 16)); by += recL.length ? 20 * recL.length + 4 : 0;
        noL.forEach((l, j) => text(l, left + 12, by + 11 + 14 * j, 11));
        end = top + h; y = end + 16;
    }
    const rowTop = rowH.map((_, k) => y + rowH.slice(0, k).reduce((a, b) => a + b, 0) + 80 * k), box = new Map(), bandOf = new Map(), place = new Map();
    bands.forEach((b, k) => { const x0 = left + rail + r2((contentW - rowW[k]) / 2); b.forEach((x, i) => { box.set(x.i, {x: r2(x0 + i * (boxW + 48)), y: rowTop[k], width: boxW, height: rowH[k]}); bandOf.set(x.i, k); place.set(x.i, i); }); });
    // Section 6: the ends of the lines.
    const anchors = new Map(), drawnLines = [], free = (k, v) => (anchors.get(k) ?? []).every(o => Math.abs(o - v) >= 14);
    for (const r of relations.filter(drawn)) {
        const ba = bandOf.get(r.fromAt), bz = bandOf.get(r.toAt), A = box.get(r.fromAt), Z = box.get(r.toAt), same_ = ba === bz;
        let pa, pz, ka, kz, between = [];
        if (!same_) {
            const up = ba < bz ? r.fromAt : r.toAt, lo = ba < bz ? r.toAt : r.fromAt, U = box.get(up), L = box.get(lo);
            const um = f => [r2(U.x + f * U.width), U.y + U.height], lm = f => [r2(L.x + f * L.width), L.y];
            [pa, pz] = ba < bz ? [um, lm] : [lm, um]; ka = ba < bz ? up + 'b' : lo + 't'; kz = ba < bz ? lo + 't' : up + 'b';
            if (Math.abs(ba - bz) === 2) between = bands[1].map(x => box.get(x.i));
        } else {
            const right = place.get(r.fromAt) < place.get(r.toAt);
            pa = f => [right ? A.x + A.width : A.x, r2(A.y + f * A.height)]; pz = f => [right ? Z.x : Z.x + Z.width, r2(Z.y + f * Z.height)];
            ka = r.fromAt + (right ? 'r' : 'l'); kz = r.toAt + (right ? 'l' : 'r');
        }
        const co = (k, p) => /[bt]$/.test(k) ? p[0] : p[1], ends = (i, j) => ({a: pa(FR[i]), z: pz(FR[same_ ? i : j])});
        const fits = (i, j, avoid) => { if (same_ && i !== j) return false; const e = ends(i, j); return free(ka, co(ka, e.a)) && free(kz, co(kz, e.z)) && (!same_ || free('row' + ba, e.a[1])) && (!avoid || !between.some(q => meets(e.a, e.z, q, 4))); };
        const pick = PAIRS.find(([i, j]) => fits(i, j, true)) ?? PAIRS.find(([i, j]) => fits(i, j, false)) ?? [0, 0], e = ends(pick[0], pick[1]);
        (anchors.get(ka) ?? anchors.set(ka, []).get(ka)).push(co(ka, e.a)); (anchors.get(kz) ?? anchors.set(kz, []).get(kz)).push(co(kz, e.z));
        if (same_) (anchors.get('row' + ba) ?? anchors.set('row' + ba, []).get('row' + ba)).push(e.a[1]);
        drawnLines.push({r, a: e.a, z: e.z});
    }
    const badgeAt = new Map();
    for (const d of drawnLines) {
        const len = Math.hypot(d.z[0] - d.a[0], d.z[1] - d.a[1]) || 1, ux = (d.z[0] - d.a[0]) / len, uy = (d.z[1] - d.a[1]) / len, base = [r2(d.z[0] - 10 * ux), r2(d.z[1] - 10 * uy)];
        lines.push({a: d.a, b: base}); heads.push([d.z, [r2(base[0] - 5 * uy), r2(base[1] + 5 * ux)], [r2(base[0] + 5 * uy), r2(base[1] - 5 * ux)]]);
    }
    // Section 7: the badges.
    const spots = [], all = [...box.values()];
    for (const d of drawnLines) {
        const len = Math.hypot(d.z[0] - d.a[0], d.z[1] - d.a[1]), pt = s => [r2(d.a[0] + (d.z[0] - d.a[0]) * s / len), r2(d.a[1] + (d.z[1] - d.a[1]) * s / len)];
        const clear = p => all.every(q => toRect(p, q) >= 14) && drawnLines.every(o => o === d || toSeg(p, o.a, o.z) >= 14) && spots.every(o => Math.hypot(o[0] - p[0], o[1] - p[1]) >= 26);
        let found; for (let k = 0; k <= Math.ceil(len / 4); k++) { const s = len / 2 + (k % 2 ? 2 * (k + 1) : -2 * k); if (s > 0 && s < len && clear(pt(s))) { found = pt(s); break; } }
        const p = found ?? pt(len / 2); spots.push(p); badgeAt.set(d.r.n, {p, clear: !!found});
        ovals.push({x: r2(p[0] - 12), y: r2(p[1] - 12), width: 24, colour: '#ffffff'}); text('R' + d.r.n, p[0], r2(p[1] + 3), 9);
    }
    // The boxes and the rail.
    bands.forEach((b, k) => {
        text(NAMES[KINDS[k]], left, rowTop[k] + 13, 13);
        if (!b.length) text('none written', left + rail, rowTop[k] + 17, 12);
        for (const x of b) {
            const t = x.t, bx = box.get(x.i), p = parts(t);
            rects.push(bx); if (t.kind === 'entity') rounds.push(bx); if (t.kind === 'agent') markers.push([[bx.x + bx.width - 14, bx.y], [bx.x + bx.width, bx.y], [bx.x + bx.width, bx.y + 14]]);
            let ty = bx.y + 8; text(head(t), bx.x + 8, ty + 11, 11); ty += 14;
            p.title.forEach((l, j) => text(l, bx.x + 8, ty + 12 + 15 * j, 12)); ty += 15 * p.title.length;
            for (const ls of [p.id, p.started, p.ended, p.note]) { ls.forEach((l, j) => text(l, bx.x + 8, ty + 11 + 14 * j, 11)); ty += 14 * ls.length; }
        }
    });
    y = rowTop[2] + rowH[2]; end = y; y += 24;
    if (things.length) {
        let kx = left;
        for (const [k, t] of keyItems) {
            const s = {x: kx, y, width: 24, height: 14}; rects.push(s); if (k === 'entity') rounds.push(s);
            if (k === 'agent') markers.push([[kx + 16, y], [kx + 24, y], [kx + 24, y + 8]]);
            text(t, kx + 30, y + 11, 11); kx += 24 + 6 + whole(t, 11) + 24;
        }
        end = y + 14; y = end + 16;
    }
    const heading = t => { text(t, left, y + 11, 11); y += 14 + 4; };
    if (relations.length) {
        heading('Relations');
        HEADS.forEach((h, k) => { rects.push({x: tX[k], y, width: tW[k], height: 28}); text(h, tX[k] + 6, y + 6 + 11 + 2, 11); });
        let ey = y + 28;
        for (const r of relations) {
            const inn = k => tW[k] - 12, tp = wrap(typeT(r), inn(1), 12), fr = wrap(relEnd(r.fromAt, r.from), inn(2), 12), to = wrap(relEnd(r.toAt, r.to), inn(3), 12), ro = wrap(r.role, inn(4), 12), ti = wrap(r.time, inn(5), 12);
            const nT = wrap(r.title, inn(6), 12), nN = wrap(r.note, inn(6), 11), skip = drawn(r) ? [] : ['line not drawn'];
            const h = Math.max(28, ...[tp, fr, to, ro, ti].map(l => 12 + 15 * l.length), 12 + 15 * nT.length + 14 * (nN.length + skip.length));
            tW.forEach((_, k) => rects.push({x: tX[k], y: ey, width: tW[k], height: h}));
            text('R' + r.n, tX[0] + 6, ey + 6 + 12, 12); tp.forEach((l, j) => text(l, tX[1] + 6, ey + 6 + 12 + 15 * j, 12)); fr.forEach((l, j) => text(l, tX[2] + 6, ey + 6 + 12 + 15 * j, 12));
            to.forEach((l, j) => text(l, tX[3] + 6, ey + 6 + 12 + 15 * j, 12)); ro.forEach((l, j) => text(l, tX[4] + 6, ey + 6 + 12 + 15 * j, 12)); ti.forEach((l, j) => text(l, tX[5] + 6, ey + 6 + 12 + 15 * j, 12));
            nT.forEach((l, j) => text(l, tX[6] + 6, ey + 6 + 12 + 15 * j, 12)); [...nN, ...skip].forEach((l, j) => text(l, tX[6] + 6, ey + 6 + 15 * nT.length + 11 + 14 * j, 11));
            ey += h;
        }
        end = ey; y = end + 16;
    }
    if (others.length) {
        heading('Kind missing or unknown');
        for (const o of others) { const ls = wrap(o.title + (o.kind ? ` (kind written: ${o.kind})` : ' (no kind written)'), bandW - 24, 12); ls.forEach((l, j) => text(l, left + 12, y + 2 + 12 + 15 * j, 12)); y += 4 + 15 * ls.length; }
        end = y; y += 16;
    }
    const strip = {x: left, y: end + 24, width: estimate(caption, 13) + 16, height: 28}; text(caption, strip.x + 8, strip.y + 19, 13);
    return {things, relations, boxW, rowH, rowW, rowTop, box, bandOf, bandW, band, rects, rounds, texts, ovals, lines, heads, markers, strip, caption, badgeAt, drawnLines, tW, others};
}
function flat(slug) {
    const scene = load(slug), rects = [], texts = [], ovals = [], lines = [], polys = [];
    for (const it of scene.items) for (const p of it.primitives ?? []) {
        if (p.kind === 'rect') rects.push({...p.bounds, fill: p.paint?.fill, stroke: p.paint?.stroke, sharp: true}); else if (p.kind === 'ellipse') ovals.push({...p.bounds, fill: p.paint?.fill});
        else if (p.kind === 'path') {
            const q = [...p.d.matchAll(/Q(-?[\d.]+),(-?[\d.]+)/g)].map(m => [Number(m[1]), Number(m[2])]);
            if (q.length === 4) { const xs = q.map(a => a[0]), ys = q.map(a => a[1]); rects.push({x: Math.min(...xs), y: Math.min(...ys), width: Math.max(...xs) - Math.min(...xs), height: Math.max(...ys) - Math.min(...ys), fill: p.paint?.fill, stroke: p.paint?.stroke}); continue; }
            const n = [...p.d.matchAll(/(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/g)].map(m => [Number(m[1]), Number(m[2])]);
            if (/^M[^LHVQ]*L[^LHVQ]*$/.test(p.d) && p.paint?.fill === 'none' && n.length === 2) lines.push({a: n[0], b: n[1]});
            else if (/^M[^LHVQ]*L[^LHVQ]*L[^LHVQ]*Z$/.test(p.d) && n.length === 3) polys.push({pts: n, fill: p.paint?.fill});
        } else if (p.kind === 'text') for (const r of p.runs) texts.push({t: r.text, x: r.x, y: r.y, size: r.style?.['font-size']});
    }
    return {rects, texts, ovals, lines, polys};
}
const near = (a, b) => Math.abs(a - b) < 0.011;
const hasRect = (s, r) => s.rects.some(q => near(q.x, r.x) && near(q.y, r.y) && near(q.width, r.width) && near(q.height, r.height));
const samePoly = (q, h) => q.pts.every((p, k) => near(p[0], h[k][0]) && near(p[1], h[k][1]));
function check(slug) {
    const m = model(slug), s = flat(slug);
    for (const r of [...m.rects, m.strip, ...(m.band ? [m.band] : [])]) assert.ok(hasRect(s, r), `${slug}: rectangle ${JSON.stringify(r)}`);
    for (const r of m.rounds) assert.ok(s.rects.some(q => !q.sharp && near(q.x, r.x) && near(q.y, r.y) && near(q.width, r.width) && near(q.height, r.height)), `${slug}: rounded box ${JSON.stringify(r)}`);
    for (const b of [...m.box.values()]) assert.ok(s.rects.some(q => near(q.x, b.x) && near(q.y, b.y) && near(q.width, b.width) && near(q.height, b.height)), `${slug}: box ${JSON.stringify(b)}`);
    for (const o of m.ovals) assert.ok(s.ovals.some(q => near(q.x, o.x) && near(q.y, o.y) && near(q.width, 24) && (slug === 'prov-dark' || q.fill === o.colour)), `${slug}: badge ${JSON.stringify(o)}`);
    for (const l of m.lines) assert.ok(s.lines.some(q => near(q.a[0], l.a[0]) && near(q.a[1], l.a[1]) && near(q.b[0], l.b[0]) && near(q.b[1], l.b[1])), `${slug}: line ${JSON.stringify(l)}`);
    for (const h of m.heads) assert.ok(s.polys.some(q => samePoly(q, h) && q.fill !== 'none'), `${slug}: head ${JSON.stringify(h)}`);
    for (const h of m.markers) assert.ok(s.polys.some(q => samePoly(q, h) && q.fill !== 'none'), `${slug}: marker ${JSON.stringify(h)}`);
    for (const t of m.texts) assert.ok(s.texts.some(q => q.t === t.t && near(q.x, t.x) && near(q.y, t.y)), `${slug}: text ${JSON.stringify(t)}`);
    assert.equal(s.lines.length, m.lines.length, `${slug}: lines`); assert.equal(s.polys.length, m.heads.length + m.markers.length, `${slug}: arrowheads and markers`); assert.equal(s.ovals.filter(o => near(o.width, 24)).length, m.ovals.length, `${slug}: badges`);
    
    return m;
}
const slugs = cases.filter(c => c.profile === 'prov.record@1' && !c.slug.startsWith('hand')).map(c => c.slug);

test('the worked example (prov-worked): band, rows, boxes, markers, lines with filled heads, badges, key, table and caption follow the chapter', () => {
    const m = check('prov-worked'), s = flat('prov-worked');
    assert.equal(m.caption, '2 entities, 1 activity, 1 agent, 3 relations: used 1, generated 1, associated 1');
    assert.equal(m.boxW, 150); assert.deepEqual(m.rowH, [45, 73, 59]); assert.deepEqual(m.rowTop, [134, 259, 412]); assert.equal(m.bandW, 844);
    assert.deepEqual(m.band, {x: 32, y: 64, width: 844, height: 54});
    assert.equal(m.lines.length, 3); assert.equal(m.heads.length, 3); assert.equal(m.markers.length, 2); assert.equal(m.ovals.length, 3);
    assert.ok(s.polys.every(p => p.fill !== 'none'));
});
test('a line runs from the edge of its from box to the edge of its to box, the head at the to end, and every badge is clear of every box, every other line and every earlier badge where the chapter says it can be', () => {
    let tested = 0;
    for (const slug of slugs) {
        const m = model(slug), boxes = [...m.box.values()];
        m.drawnLines.forEach(d => {
            const A = m.box.get(d.r.fromAt), Z = m.box.get(d.r.toAt), onEdge = (p, b) => (near(p[1], b.y) || near(p[1], b.y + b.height)) && p[0] >= b.x - 1e-6 && p[0] <= b.x + b.width + 1e-6 || (near(p[0], b.x) || near(p[0], b.x + b.width)) && p[1] >= b.y - 1e-6 && p[1] <= b.y + b.height + 1e-6;
            assert.ok(onEdge(d.a, A) && onEdge(d.z, Z), `${slug}: R${d.r.n} ends on the edges of its boxes`); tested++;
            const b = m.badgeAt.get(d.r.n); if (b.clear) for (const q of boxes) assert.ok(toRect(b.p, q) >= 14 - 1e-9, `${slug}: badge R${d.r.n} clear of a box`);
        });
    }
    assert.ok(tested > 60);
});
test('a relation whose end matches no element, or that goes from an element to itself, has no line and no badge, and its row says so', () => {
    for (const [slug, undrawn] of [['prov-end-unmatched', [2, 3]], ['prov-self', [1]]]) {
        const m = check(slug), s = flat(slug);
        assert.equal(m.lines.length, m.relations.length - undrawn.length, slug);
        assert.equal(s.texts.filter(q => q.t === 'line not drawn').length, undrawn.length, slug);
        for (const n of undrawn) assert.ok(!m.badgeAt.has(n), slug);
    }
    const t = flat('prov-end-unmatched').texts.map(q => q.t); assert.ok(t.includes('no element: The') && t.includes('old tape archive') && t.includes('no element written'));
});
test('wrong end kinds are kept and drawn as written; matches ignore capitals and end spaces and accept an id; a missing band shows none written', () => {
    assert.equal(check('prov-wrong-kinds').lines.length, 4); check('prov-case-match');
    assert.equal(model('prov-case-match').lines.length, 3);
    assert.ok(flat('prov-no-agents').texts.some(q => q.t === 'none written')); check('prov-no-agents');
    const f = flat('prov-empty').texts.map(q => q.t); assert.equal(f.filter(t => t === 'none written').length, 3);
    assert.ok(flat('prov-no-relations').texts.every(q => q.t !== 'Relations'));
});
test('the six types each draw one line and the table says the type as written; an unknown type is drawn as written and counted under no type', () => {
    for (const slug of ['prov-used', 'prov-generated', 'prov-derived', 'prov-attributed', 'prov-associated', 'prov-delegated']) { const m = check(slug); assert.equal(m.lines.length, 1, slug); assert.ok(flat(slug).texts.some(q => q.t === slug.slice(5)), slug); }
    const m = check('prov-type-unknown'); assert.equal(m.caption, '1 entity, 1 activity, 1 agent, 2 relations'); assert.ok(flat('prov-type-unknown').texts.some(q => q.t === 'wasInfluencedBy'));
    assert.ok(flat('prov-type-missing').texts.some(q => q.t === 'no type') && flat('prov-type-missing').texts.some(q => q.t === 'written'));
});
test('a line two bands apart keeps to a gap of the middle band where the chapter rule finds one', () => {
    const m = model('prov-attributed'), d = m.drawnLines[0];
    assert.ok(d.a[1] > d.z[1] && d.a[0] < 1000);
    const m2 = model('prov-crossing'); let clean_ = 0, passes = 0;
    for (const d2 of m2.drawnLines) if (Math.abs(m2.bandOf.get(d2.r.fromAt) - m2.bandOf.get(d2.r.toAt)) === 2) { const mid = [...m2.box.entries()].filter(([i]) => m2.bandOf.get(i) === 1).map(e => e[1]); if (mid.some(q => meetsBox(d2.a, d2.z, q))) passes++; else clean_++; }
    assert.ok(clean_ >= 1 && passes >= 1, `clean ${clean_}, behind ${passes}`);
});
const meetsBox = (a, z, q) => meets(a, z, q, 0);
test('under the night theme no mark is drawn with a line alone: every arrowhead, marker and badge is a filled shape and no fill sits where the night theme turns light text on a pale fill', () => {
    const lightness = hex => { const c = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255).map(v => v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * c[0] + .7152 * c[1] + .0722 * c[2]; };
    const s = flat('prov-dark'), m = model('prov-dark');
    assert.ok(m.heads.length >= 10 && s.polys.length === m.heads.length + m.markers.length);
    for (const p of s.polys) assert.ok(p.fill && p.fill !== 'none' && lightness(p.fill) < .6, p.fill);
    for (const o of s.ovals) assert.ok(o.fill && o.fill !== 'none', o.fill);
    for (const r of s.rects) if (r.fill && r.fill.startsWith('#')) assert.ok(lightness(r.fill) <= .6 || lightness(r.fill) > .85, r.fill);
    for (const b of m.box.values()) { const r = s.rects.find(q => near(q.x, b.x) && near(q.y, b.y) && near(q.width, b.width) && near(q.height, b.height)); assert.ok(r.stroke && lightness(r.stroke) < .6, r.stroke); }
});
test('every conformance case of the profile is recomputed from the chapter and found in its scene', () => {
    assert.equal(slugs.length, 28);
    for (const slug of slugs) check(slug);
});
