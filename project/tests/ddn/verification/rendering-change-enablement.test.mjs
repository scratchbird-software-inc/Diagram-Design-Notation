import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';

// Recomputes the worked example and the other cases of standard/presentation/rendering-change-enablement.md. The model is written from the chapter, not from the code: it reads the changes (sections 1 and 3), sizes the columns (section 4), the band (section 5), the head and the rows (section 6), the criteria boxes, the ticks, the approval records, the chips and the outcome (section 7) and the caption (section 8), then looks for every rectangle and every text of the model in the committed scene of the case. The inputs are the conformance cases themselves (tooling/website/conformance-cases.mjs).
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
const same = s => s.trim().toLowerCase();
const items = v => typeof v === 'string' ? v.split(';').map(s => s.trim()).filter(Boolean) : [];
const HEADS = ['No.', 'Change', 'Type', 'Affected', 'Plan', 'Review criteria', 'Approval records', 'Status', 'Outcome'], BASE = [44, 200, 90, 150, 200, 220, 220, 110, 150];
const clean = v => typeof v === 'string' ? v.trim() : '';
const STATUSES = ['proposed', 'approved', 'scheduled', 'implemented', 'closed', 'cancelled'];

export function model(slug) {
    const c = cases.find(x => x.slug === slug), options = c.view?.projection?.options ?? {};
    const rows = c.elements.filter(e => e.role === 'object').map((e, i) => {
        const x = e.def?.metadata?.x_chg ?? {}, met = items(x.met).map(same), wanted = items(x.criteria).map(same);
        const criteria = items(x.criteria).map(t => ({text: t, on: met.includes(same(t))})), extras = items(x.met).filter(t => !wanted.includes(same(t)));
        const approvals = items(x.approvals).map(text => { const at = text.lastIndexOf(':'), who = at < 0 ? '' : text.slice(0, at).trim(), decision = at < 0 ? '' : text.slice(at + 1).trim(); return {text, who, decision, parsed: !!who && !!decision}; });
        return {number: i + 1, title: e.title ?? '', id: clean(x.id), type: clean(x.type), affected: items(x.affected), plan: clean(x.plan), criteria, extras, p: criteria.filter(a => a.on).length, approvals, status: clean(x.status), outcome: clean(x.outcome), result: clean(x.result), note: clean(x.note)};
    });
    const counts = STATUSES.map(s => rows.filter(r => r.status === s).length);
    const parts = STATUSES.map((s, k) => counts[k] ? `${s} ${counts[k]}` : '').filter(Boolean);
    const caption = `${rows.length} ${rows.length === 1 ? 'change' : 'changes'}${parts.length ? ': ' + parts.join(', ') : ''}`;
    const log = clean(options.chg_log), note = clean(options.chg_note), left = 32, top = 64;
    const rects = [], texts = [], paths = [], text = (t, x, y, size) => texts.push({t, x, y, size});
    const crit = r => [...r.criteria, ...r.extras.map(t => ({text: t + ' (not in criteria)', on: true}))];
    const need = w => w + 12, whole = (t, s) => Math.ceil(estimate(t, s)), chipW = word => whole(word, 11) + 26;
    const chip = (x, y, word) => { rects.push({x, y, width: chipW(word), height: 20}, {x: x + 6, y: y + 6, width: 8, height: 8}); text(word, x + 18, y + 14, 11); };
    // Section 4: the columns.
    const col = (k, ...ws) => Math.max(BASE[k], need(widest(HEADS[k], 11)), ...ws.map(need));
    const colW = [
        col(0, whole(String(rows.length), 13)),
        col(1, ...rows.flatMap(r => [widest(r.id, 13), widest(r.title, 12), widest(r.note, 11)])),
        col(2, ...rows.map(r => widest(r.type, 12))),
        col(3, ...rows.flatMap(r => r.affected.map(a => widest(a, 12)))),
        col(4, ...rows.map(r => widest(r.plan, 12))),
        col(5, ...rows.flatMap(r => crit(r).map(a => 16 + widest(a.text, 12))), ...rows.filter(r => r.criteria.length).map(r => whole(`${r.p} of ${r.criteria.length}`, 11))),
        col(6, ...rows.flatMap(r => r.approvals.map(a => a.parsed ? Math.max(widest(a.who, 12), chipW(a.decision)) : widest(a.text, 12)))),
        col(7, ...rows.filter(r => r.status).map(r => chipW(r.status))),
        col(8, ...rows.flatMap(r => [r.outcome ? chipW(r.outcome) : 0, widest(r.result, 12)])),
    ];
    const tableW = colW.reduce((a, b) => a + b, 0), colX = colW.map((_, k) => left + colW.slice(0, k).reduce((a, b) => a + b, 0));
    // Section 5: the band.
    const bandW = Math.max(tableW, 360, widest(log, 16) + 24, widest(note, 13) + 24), inner = bandW - 24;
    const logLines = log ? wrap(log, inner, 16) : [], noteLines = note ? wrap(note, inner, 13) : [];
    let y = top, band;
    const blocks = [20 * logLines.length, 17 * noteLines.length].filter(h => h > 0);
    if (blocks.length) {
        const h = 8 + blocks.reduce((a, b) => a + b, 0) + 4 * (blocks.length - 1) + 8; band = {x: left, y: top, width: bandW, height: h};
        let by = top + 8; logLines.forEach((l, j) => text(l, left + 12, by + 16 + 20 * j, 16)); by += logLines.length ? 20 * logLines.length + 4 : 0;
        noteLines.forEach((l, j) => text(l, left + 12, by + 13 + 17 * j, 13));
        y = top + h + 16;
    }
    // Section 6: the head and the rows; section 7: the criteria boxes, the ticks, the approval records, the chips and the outcome.
    const headLines = HEADS.map((h, k) => wrap(h, colW[k] - 12, 11)), headH = Math.max(28, 12 + 14 * Math.max(...headLines.map(l => l.length)));
    HEADS.forEach((_, k) => { rects.push({x: colX[k], y, width: colW[k], height: headH}); headLines[k].forEach((l, j) => text(l, colX[k] + 6, y + 6 + 11 + 14 * j, 11)); });
    let ry = y + headH; const heights = [];
    for (const r of rows) {
        const w = k => colW[k] - 12, idL = r.id ? wrap(r.id, w(1), 13) : [], tiL = wrap(r.title, w(1), 12), noL = wrap(r.note, w(1), 11);
        const crL = crit(r).map(a => ({on: a.on, lines: wrap(a.text, w(5) - 16, 12)})), crN = crL.reduce((s, a) => s + a.lines.length, 0), tally = r.criteria.length ? `${r.p} of ${r.criteria.length}` : '';
        const afL = r.affected.map(a => wrap(a, w(3), 12)), afN = afL.reduce((s, l) => s + l.length, 0);
        const plain = [[2, r.type], [4, r.plan]].map(([k, t]) => [k, wrap(t, w(k), 12)]);
        const recs = r.approvals.map(a => {
            if (!a.parsed) { const lines = wrap(a.text, w(6), 12); return {a, lines, single: false, height: 15 * lines.length}; }
            const lines = wrap(a.who, w(6), 12), single = lines.length === 1 && whole(lines[0], 12) + 6 + chipW(a.decision) <= w(6);
            return {a, lines, single, height: single ? 20 : 15 * lines.length + 4 + 20};
        });
        const recH = recs.reduce((s, q) => s + q.height, 0) + 4 * Math.max(0, recs.length - 1);
        const reL = wrap(r.result, w(8), 12), outH = (r.outcome ? 20 + (reL.length ? 4 : 0) : 0) + 15 * reL.length;
        const h = Math.max(28, 12 + 17 * idL.length + 15 * tiL.length + 14 * noL.length, 12 + 15 * afN, 12 + 15 * crN + (tally ? 4 + 14 : 0), 12 + recH, 12 + (r.status ? 20 : 0), 12 + outH, ...plain.map(([, l]) => 12 + 15 * l.length));
        HEADS.forEach((_, k) => rects.push({x: colX[k], y: ry, width: colW[k], height: h}));
        text(String(r.number), colX[0] + 6, ry + 6 + 13, 13);
        let ty = ry + 6; idL.forEach((l, j) => text(l, colX[1] + 6, ty + 13 + 17 * j, 13)); ty += 17 * idL.length;
        tiL.forEach((l, j) => text(l, colX[1] + 6, ty + 12 + 15 * j, 12)); ty += 15 * tiL.length;
        noL.forEach((l, j) => text(l, colX[1] + 6, ty + 11 + 14 * j, 11));
        for (const [k, lines] of plain) lines.forEach((l, j) => text(l, colX[k] + 6, ry + 6 + 12 + 15 * j, 12));
        let ai = 0; afL.forEach(lines => lines.forEach(l => { text(l, colX[3] + 6, ry + 6 + 12 + 15 * ai, 12); ai++; }));
        let ii = 0;
        for (const a of crL) {
            const lt = ry + 6 + 15 * ii, bx = colX[5] + 6, by = lt + 3;
            rects.push({x: bx, y: by, width: 10, height: 10, filled: a.on});
            if (a.on) paths.push('M' + [[bx + 1.2, by + 5.2], [bx + 2.4, by + 4], [bx + 4.2, by + 5.8], [bx + 7.6, by + 1.8], [bx + 8.8, by + 3], [bx + 4.2, by + 8.2]].map(q => q.join(',')).join('L') + 'Z');
            a.lines.forEach((l, j) => text(l, bx + 16, lt + 12 + 15 * j, 12)); ii += a.lines.length;
        }
        if (tally) text(tally, colX[5] + 6, ry + 6 + 15 * crN + 4 + 11, 11);
        let qy = ry + 6; const qx = colX[6] + 6;
        for (const q of recs) {
            if (!q.a.parsed) q.lines.forEach((l, j) => text(l, qx, qy + 12 + 15 * j, 12));
            else if (q.single) { text(q.lines[0], qx, qy + 14, 12); chip(qx + whole(q.lines[0], 12) + 6, qy, q.a.decision); }
            else { q.lines.forEach((l, j) => text(l, qx, qy + 12 + 15 * j, 12)); chip(qx, qy + 15 * q.lines.length + 4, q.a.decision); }
            qy += q.height + 4;
        }
        if (r.status) chip(colX[7] + 6, ry + 6, r.status);
        if (r.outcome) chip(colX[8] + 6, ry + 6, r.outcome);
        const rs = ry + 6 + (r.outcome ? 24 : 0); reL.forEach((l, j) => text(l, colX[8] + 6, rs + 12 + 15 * j, 12));
        heights.push(h); ry += h;
    }
    // Section 8: the caption.
    const strip = {x: left, y: ry + 24, width: estimate(caption, 13) + 16, height: 28}; text(caption, strip.x + 8, strip.y + 19, 13);
    return {rows, colW, tableW, band, rects, texts, paths, strip, caption, heights, headH, bandW};
}
function flat(slug) {
    const scene = load(slug), rects = [], texts = [], paths = [];
    for (const it of scene.items) for (const p of it.primitives ?? []) {
        if (p.kind === 'rect') rects.push(p.bounds); else if (p.kind === 'ellipse') rects.push(p.bounds); else if (p.kind === 'path') { const q = [...p.d.matchAll(/Q(-?[\d.]+),(-?[\d.]+)/g)].map(m => [Number(m[1]), Number(m[2])]); if (q.length === 4) { const xs = q.map(a => a[0]), ys = q.map(a => a[1]); rects.push({x: Math.min(...xs), y: Math.min(...ys), width: Math.max(...xs) - Math.min(...xs), height: Math.max(...ys) - Math.min(...ys), fill: p.paint?.fill}); } else paths.push(p.d); }
        else if (p.kind === 'text') for (const r of p.runs) texts.push({t: r.text, x: r.x, y: r.y, size: r.style?.['font-size']});
    }
    return {rects, texts, paths};
}
const near = (a, b) => Math.abs(a - b) < 0.011;
function check(slug) {
    const m = model(slug), s = flat(slug), all = [...m.rects, m.strip, ...(m.band ? [m.band] : [])];
    for (const r of all) assert.ok(s.rects.some(q => near(q.x, r.x) && near(q.y, r.y) && near(q.width, r.width) && near(q.height, r.height) && (r.filled === undefined || (q.fill !== 'none') === r.filled)), `${slug}: rectangle ${JSON.stringify(r)}`);
    for (const t of m.texts) assert.ok(s.texts.some(q => q.t === t.t && near(q.x, t.x) && near(q.y, t.y)), `${slug}: text ${JSON.stringify(t)}`);
    for (const d of m.paths) assert.ok(s.paths.includes(d), `${slug}: path ${d}`);
    return m;
}
const slugs = cases.filter(c => c.profile === 'chg.log@1').map(c => c.slug);

test('the worked example (chg-worked): columns, band, head, rows, criteria boxes, ticks, approval records, chips, outcome and caption follow the chapter', () => {
    const m = check('chg-worked');
    assert.equal(m.caption, '3 changes: proposed 1, scheduled 1, closed 1');
    assert.deepEqual(m.rows.map(r => r.number), [1, 2, 3]);
    assert.deepEqual(m.rows.map(r => `${r.p} of ${r.criteria.length}`), ['1 of 2', '0 of 0', '0 of 1']);
    assert.deepEqual(m.colW, [44, 200, 91, 150, 200, 220, 220, 110, 150]);
    assert.equal(m.tableW, 1385);
    assert.deepEqual(m.band, {x: 32, y: 64, width: 1385, height: 36});
    assert.equal(m.headH, 28);
    assert.deepEqual(m.heights, [60, 56, 45]);
    assert.deepEqual({...m.strip, width: Math.round(m.strip.width * 100) / 100}, {x: 32, y: 329, width: 356.8, height: 28});
    const s = flat('chg-worked');
    assert.ok(s.paths.includes('M724.2,158.2L725.4,157L727.2,158.8L730.6,154.8L731.8,156L727.2,161.2Z'));
    for (const r of [{x: 981, y: 150, width: 92, height: 20}, {x: 987, y: 156, width: 8, height: 8}, {x: 1163, y: 150, width: 75, height: 20}, {x: 1273, y: 150, width: 103, height: 20}, {x: 986, y: 234, width: 92, height: 20}])
        assert.ok(s.rects.some(q => near(q.x, r.x) && near(q.y, r.y) && near(q.width, r.width) && near(q.height, r.height)), JSON.stringify(r));
    for (const [t, x, y] of [['Ana', 943, 164], ['approved', 999, 164], ['Site stayed up', 1273, 186], ['1 of 2', 723, 195], ['Cable', 373, 237]])
        assert.ok(s.texts.some(q => q.t === t && near(q.x, x) && near(q.y, y)), t);
});
test('the criteria boxes are filled with a tick when a met item matches and empty otherwise', () => {
    const s = flat('chg-worked'), boxes = s.rects.filter(r => near(r.width, 10) && near(r.height, 10));
    assert.equal(boxes.length, 3);
    assert.deepEqual(boxes.map(b => b.fill !== 'none'), [true, false, false]);
    assert.equal(s.paths.filter(d => /^M[\d.]+,[\d.]+(L[\d.]+,[\d.]+){5}Z$/.test(d)).length, 1);
});
test('under the night theme the filled boxes keep a fill that the dark-surface mapping leaves alone and the tick is a filled shape with no outline in the surface colour, so filled and empty boxes differ and the tick shows', () => {
    const lightness = hex => { const c = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255).map(v => v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * c[0] + .7152 * c[1] + .0722 * c[2]; };
    const prims = load('chg-dark').items.flatMap(it => it.primitives ?? []);
    const boxes = prims.filter(p => p.kind === 'path' && p.paint && (p.d.match(/Q/g) || []).length === 4 && (() => { const n = [...p.d.matchAll(/Q(-?[\d.]+),(-?[\d.]+)/g)].map(m => Number(m[1])); return Math.max(...n) - Math.min(...n) === 10; })());
    const filled = boxes.filter(p => p.paint.fill !== 'none');
    assert.ok(filled.length >= 8 && boxes.length > filled.length);
    for (const p of filled) assert.ok(lightness(p.paint.fill) <= .85, p.paint.fill);
    const ticks = prims.filter(p => p.kind === 'path' && /^M[\d.]+,[\d.]+(L[\d.]+,[\d.]+){5}Z$/.test(p.d));
    assert.ok(ticks.length >= 8);
    for (const t of ticks) { assert.equal(t.paint.stroke, 'none'); assert.ok(lightness(t.paint.fill) < .6, t.paint.fill); }
});
test('every conformance case of the profile is recomputed from the chapter and found in its scene', () => {
    assert.equal(slugs.length, 28);
    for (const slug of slugs) check(slug);
});
