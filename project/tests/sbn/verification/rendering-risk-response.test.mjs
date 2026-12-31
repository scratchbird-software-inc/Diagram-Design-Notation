import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';

// Recomputes the worked example and the other cases of standard/presentation/rendering-risk-response.md. The model is written from the chapter, not from the code: it reads the plans and the levels
// (sections 1 and 3), sizes the columns (section 4), the band (section 5), the head and the rows (section 6), the ladder boxes and the chips (section 7) and the caption (section 8), then looks for every rectangle and every text of the model in the committed scene of the case. The inputs are the conformance cases themselves (tooling/website/conformance-cases.mjs).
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
const same = s => s.trim().toLowerCase().replace(/\s+/g, ' ');
const items = v => { const a = typeof v === 'string' ? v.split(';').map(s => s.trim()) : []; while (a.length && !a[a.length - 1]) a.pop(); return a; };
const HEADS = ['No.', 'Risk', 'Response', 'Owner', 'Trigger', 'Actions', 'Before', 'After', 'Change', 'Accepted by', 'Evidence', 'Status'], BASE = [44, 220, 112, 110, 160, 200, 120, 120, 72, 130, 180, 90];
const RESPONSES = ['mitigate', 'avoid', 'transfer', 'accept', 'escalate'];
const levelsOf = v => typeof v === 'string' ? v.split(';').map(s => s.trim()).filter(Boolean) : [];
const clean = v => typeof v === 'string' ? v.trim() : '';

export function model(slug) {
    const c = cases.find(x => x.slug === slug), options = c.view?.projection?.options ?? {};
    const levels = levelsOf(options.rrp_levels), names = levels.map(same), n = levels.length;
    const level = t => (n && t ? names.indexOf(same(t)) : -1);
    const rows = c.elements.filter(e => e.role === 'object').map((e, i) => {
        const x = e.def?.metadata?.x_rrp ?? {}, before = clean(x.before), after = clean(x.after), bl = level(before), al = level(after), response = clean(x.response);
        const change = bl < 0 || al < 0 ? '' : al < bl ? 'lower' : al > bl ? 'higher' : 'same';
        return {number: i + 1, title: e.title ?? '', id: clean(x.id), response, known: RESPONSES.includes(response), owner: clean(x.owner), trigger: clean(x.trigger), actions: levelsOf(x.actions), before: bl >= 0 ? levels[bl] : before, after: al >= 0 ? levels[al] : after, bl, al, change, acceptedBy: clean(x.accepted_by), evidence: clean(x.evidence), status: clean(x.status), note: clean(x.note)};
    });
    const count = k => rows.filter(r => r.response === k).length, chg = k => rows.filter(r => r.change === k).length;
    const rp = RESPONSES.filter(k => count(k)).map(k => `${count(k)} ${k}`), cp = ['lower', 'same', 'higher'].filter(k => chg(k)).map(k => `${chg(k)} ${k}`);
    const caption = `${rows.length} ${rows.length === 1 ? 'plan' : 'plans'}${rp.length ? ': ' + rp.join(', ') : ''}${cp.length ? '; ' + cp.join(', ') : ''}`;
    const plan = clean(options.rrp_plan), note = clean(options.rrp_note), left = 32, top = 64;
    const rects = [], texts = [], paths = [], text = (t, x, y, size) => texts.push({t, x, y, size});
    // Section 4: the columns.
    const stripW = n ? n * 10 + (n - 1) * 2 : 0, need = w => w + 12, whole = (t, s) => Math.ceil(estimate(t, s));
    const col = (k, ...ws) => Math.max(BASE[k], need(widest(HEADS[k], 11)), ...ws.map(need));
    const colW = [
        col(0, whole(String(rows.length), 13)),
        col(1, ...rows.flatMap(r => [widest(r.id, 13), widest(r.title, 12), widest(r.note, 11)])),
        Math.max(BASE[2], need(widest('Response', 11)), ...rows.filter(r => r.response).map(r => need(whole(r.response, 11) + 26))),
        col(3, ...rows.map(r => widest(r.owner, 12))),
        col(4, ...rows.map(r => widest(r.trigger, 12))),
        col(5, ...rows.flatMap(r => r.actions.map(a => 10 + widest(a, 12)))),
        col(6, stripW, ...rows.map(r => widest(r.before, 12))),
        col(7, stripW, ...rows.map(r => widest(r.after, 12))),
        col(8, whole('higher', 12)),
        col(9, ...rows.map(r => widest(r.acceptedBy, 12))),
        col(10, ...rows.map(r => widest(r.evidence, 12))),
        col(11, ...rows.map(r => widest(r.status, 12))),
    ];
    const tableW = colW.reduce((a, b) => a + b, 0), colX = colW.map((_, k) => left + colW.slice(0, k).reduce((a, b) => a + b, 0));
    // Section 5: the band.
    const chips = levels.map(name => { const lines = wrap(name, 200 - 16, 12); return {lines, width: Math.max(...lines.map(l => Math.ceil(estimate(l, 12)))) + 16, height: Math.max(24, 10 + 15 * lines.length)}; });
    const bandW = Math.max(tableW, 360, widest(plan, 16) + 24, widest(note, 13) + 24, ...chips.map(ch => ch.width + 24)), inner = bandW - 24;
    const planLines = plan ? wrap(plan, inner, 16) : [], noteLines = note ? wrap(note, inner, 13) : [];
    const places = []; let cx = 0, cy = 0, lineH = 0, ladderH = 0;
    chips.forEach((ch, i) => {
        if (i === 0) places.push({x: 0, y: 0, ch, arrow: false});
        else if (cx + 18 + ch.width > inner) { cy += lineH + 6; cx = 0; lineH = 0; places.push({x: 0, y: cy, ch, arrow: false}); }
        else { cx += 18; places.push({x: cx, y: cy, ch, arrow: true}); }
        cx += ch.width; lineH = Math.max(lineH, ch.height); ladderH = cy + lineH;
    });
    let y = top, band;
    const blocks = [20 * planLines.length, ladderH, 17 * noteLines.length].filter(h => h > 0);
    if (blocks.length) {
        const h = 8 + blocks.reduce((a, b) => a + b, 0) + 4 * (blocks.length - 1) + 8; band = {x: left, y: top, width: bandW, height: h};
        let by = top + 8; planLines.forEach((l, j) => text(l, left + 12, by + 16 + 20 * j, 16)); by += planLines.length ? 20 * planLines.length + 4 : 0;
        for (const p of places) {
            const bx = left + 12 + p.x; rects.push({x: bx, y: by + p.y, width: p.ch.width, height: p.ch.height});
            p.ch.lines.forEach((l, j) => text(l, bx + 8, by + p.y + 5 + 12 + 15 * j, 12));
            if (p.arrow) { const ay = by + p.y + p.ch.height / 2; paths.push(`M${bx - 18 + 3},${ay}H${bx - 3}`, `M${bx - 2},${ay}L${bx - 7},${ay - 3}L${bx - 7},${ay + 3}Z`); }
        }
        by += ladderH ? ladderH + 4 : 0; noteLines.forEach((l, j) => text(l, left + 12, by + 13 + 17 * j, 13));
        y = top + h + 16;
    }
    // Section 6: the head and the rows; section 7: the chips and the ladder boxes.
    const headLines = HEADS.map((h, k) => wrap(h, colW[k] - 12, 11)), headH = Math.max(28, 12 + 14 * Math.max(...headLines.map(l => l.length)));
    HEADS.forEach((_, k) => { rects.push({x: colX[k], y, width: colW[k], height: headH}); headLines[k].forEach((l, j) => text(l, colX[k] + 6, y + 6 + 11 + 14 * j, 11)); });
    let ry = y + headH; const heights = [];
    for (const r of rows) {
        const w = k => colW[k] - 12, idL = r.id ? wrap(r.id, w(1), 13) : [], tiL = wrap(r.title, w(1), 12), noL = wrap(r.note, w(1), 11);
        const acL = r.actions.map(a => wrap(a, w(5) - 10, 12)), acN = acL.reduce((s, l) => s + l.length, 0);
        const plain = [[3, r.owner], [4, r.trigger], [9, r.acceptedBy], [10, r.evidence], [11, r.status]].map(([k, t]) => [k, wrap(t, w(k), 12)]);
        const beL = wrap(r.before, w(6), 12), afL = wrap(r.after, w(7), 12), stateH = l => n ? 12 + 15 * l.length + (l.length ? 4 : 0) + 10 : 12 + 15 * l.length;
        const h = Math.max(28, 12 + 17 * idL.length + 15 * tiL.length + 14 * noL.length, r.response ? 12 + 20 : 0, 12 + 15 * acN, stateH(beL), stateH(afL), ...plain.map(([, l]) => 12 + 15 * l.length));
        HEADS.forEach((_, k) => rects.push({x: colX[k], y: ry, width: colW[k], height: h}));
        text(String(r.number), colX[0] + 6, ry + 6 + 13, 13);
        let ty = ry + 6; idL.forEach((l, j) => text(l, colX[1] + 6, ty + 13 + 17 * j, 13)); ty += 17 * idL.length;
        tiL.forEach((l, j) => text(l, colX[1] + 6, ty + 12 + 15 * j, 12)); ty += 15 * tiL.length;
        noL.forEach((l, j) => text(l, colX[1] + 6, ty + 11 + 14 * j, 11));
        if (r.response) { const cw = whole(r.response, 11) + 26; rects.push({x: colX[2] + 6, y: ry + 6, width: cw, height: 20}, {x: colX[2] + 12, y: ry + 12, width: 8, height: 8}); text(r.response, colX[2] + 6 + 18, ry + 6 + 14, 11); }
        for (const [k, lines] of plain) lines.forEach((l, j) => text(l, colX[k] + 6, ry + 6 + 12 + 15 * j, 12));
        let ai = 0; acL.forEach(lines => { text('•', colX[5] + 6, ry + 6 + 12 + 15 * ai, 12); lines.forEach((l, j) => text(l, colX[5] + 16, ry + 6 + 12 + 15 * (ai + j), 12)); ai += lines.length; });
        [[6, beL, r.bl], [7, afL, r.al]].forEach(([k, lines, lv]) => {
            lines.forEach((l, j) => text(l, colX[k] + 6, ry + 6 + 12 + 15 * j, 12));
            const sy = ry + 6 + 15 * lines.length + (lines.length ? 4 : 0);
            for (let b = 0; b < n; b++) rects.push({x: colX[k] + 6 + 12 * b, y: sy, width: 10, height: 10, filled: b <= lv});
        });
        if (r.change) text(r.change, colX[8] + 6, ry + 6 + 12, 12);
        heights.push(h); ry += h;
    }
    // Section 8: the caption.
    const strip = {x: left, y: ry + 24, width: estimate(caption, 13) + 16, height: 28}; text(caption, strip.x + 8, strip.y + 19, 13);
    return {rows, levels, colW, tableW, band, rects, texts, paths, strip, caption, heights, headH, bandW};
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
const slugs = cases.filter(c => c.profile === 'rrp.plan@1').map(c => c.slug);

test('the worked example (rrp-worked): columns, band, ladder names, head, rows, chips, ladder boxes, Change words and caption follow the chapter', () => {
    const m = check('rrp-worked');
    assert.equal(m.caption, '3 plans: 1 mitigate, 1 avoid, 1 accept; 2 lower, 1 same');
    assert.deepEqual(m.rows.map(r => r.change), ['lower', 'same', 'lower']);
    assert.deepEqual(m.rows.map(r => r.number), [1, 2, 3]);
    assert.deepEqual(m.colW, [44, 220, 112, 110, 160, 200, 120, 120, 72, 130, 180, 90]);
    assert.equal(m.tableW, 1558);
    assert.deepEqual(m.band, {x: 32, y: 64, width: 1558, height: 65});
    assert.equal(m.headH, 28);
    assert.deepEqual(m.heights, [59, 44, 44]);
    assert.deepEqual({...m.strip, width: Math.round(m.strip.width * 100) / 100}, {x: 32, y: 344, width: 420.5, height: 28});
});
test('the ladder boxes are filled up to and including the level and empty after it', () => {
    const s = flat('rrp-worked'), boxes = s.rects.filter(r => near(r.width, 10) && near(r.height, 10));
    assert.equal(boxes.length, 3 * 2 * 3);
    assert.deepEqual(boxes.slice(0, 6).map(b => b.fill !== 'none'), [true, true, true, true, false, false]);
});
test('under the night theme the filled boxes keep a fill that the dark-surface mapping leaves alone, so filled and empty boxes differ', () => {
    const lightness = hex => { const c = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255).map(v => v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * c[0] + .7152 * c[1] + .0722 * c[2]; };
    const boxes = load('rrp-dark').items.flatMap(it => it.primitives ?? []).filter(p => p.kind === 'path' && p.paint && /^M\d+(\.\d+)?,\d+(\.\d+)?H/.test(p.d) && (p.d.match(/Q/g) || []).length === 4 && (() => { const n = [...p.d.matchAll(/Q(-?[\d.]+),(-?[\d.]+)/g)].map(m => Number(m[1])); return Math.max(...n) - Math.min(...n) === 10; })());
    const filled = boxes.filter(p => p.paint.fill !== 'none');
    assert.ok(filled.length > 20 && boxes.length > filled.length);
    for (const p of filled) assert.ok(lightness(p.paint.fill) <= .85, p.paint.fill);
});
test('every conformance case of the profile is recomputed from the chapter and found in its scene', () => {
    assert.equal(slugs.length, 28);
    for (const slug of slugs) check(slug);
});
