import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';

// Recomputes the worked example and the other cases of standard/presentation/rendering-quality-plan.md. The model is written from the chapter, not from the code: it reads the steps, the lists and the links
// (sections 1 and 3), sizes the columns (section 4), the band and the head (section 5), the blocks of rows (section 6), the links with their lanes and badges (section 7) and the caption and the list
// (section 8), then looks for every rectangle and every text of the model in the committed scene of the case. The inputs are the conformance cases themselves (tooling/website/conformance-cases.mjs).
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
const HEADS = ['Step', 'Characteristic', 'Method', 'Acceptance criterion', 'Owner', 'Evidence'], BASE = [160, 160, 140, 160, 110, 140], FIELD = [null, 0, 1, 2, null, 3];

export function model(slug) {
    const c = cases.find(x => x.slug === slug), options = c.view?.projection?.options ?? {};
    const objects = c.elements.filter(e => e.role === 'object');
    const steps = objects.map((e, i) => {
        const x = e.def?.metadata?.x_qplan ?? {}, lists = [x.characteristics, x.methods, x.criteria, x.evidence].map(items);
        const written = typeof x.number === 'number' ? String(x.number) : typeof x.number === 'string' ? x.number.trim() : '';
        return {id: e.id, title: e.title ?? '', number: written || String(i + 1), owner: (x.owner ?? '').trim(), note: (x.note ?? '').trim(), rows: Array.from({length: Math.max(...lists.map(l => l.length))}, (_, k) => lists.map(l => l[k] ?? '')), controls: lists[0].filter(Boolean).length};
    });
    const order = new Map(steps.map((s, i) => [s.id, i])), links = [], seen = new Set();
    for (const r of c.relations) {
        if (!order.has(r.from) || !order.has(r.to) || r.from === r.to || order.get(r.to) < order.get(r.from) || seen.has(r.from + '|' + r.to)) continue;
        seen.add(r.from + '|' + r.to); links.push({from: r.from, to: r.to, n: links.length + 1});
    }
    const plan = (options.plan ?? '').trim(), scope = (options.qplan_scope ?? '').trim(), left = 32, top = 64;
    const rects = [], texts = [], text = (t, x, y, size) => texts.push({t, x, y, size});
    // Section 4: the columns.
    const colW = HEADS.map((h, k) => Math.max(BASE[k], widest(h, 11) + 12, ...steps.flatMap(s => (k === 0 ? [widest(s.number, 13), widest(s.title, 13), widest(s.note, 11)] : k === 4 ? [widest(s.owner, 12)] : s.rows.map(r => widest(r[FIELD[k]], 12))).map(w => w + 12))));
    const tableW = colW.reduce((a, b) => a + b, 0), L = links.length, flowW = L ? 16 + 22 * (L - 1) + 9 + 12 : 0, totalW = flowW + tableW, tableX = left + flowW;
    const colX = colW.map((_, k) => tableX + colW.slice(0, k).reduce((a, b) => a + b, 0));
    // Section 5: the band and the head.
    const bandW = Math.max(totalW, 360, widest(plan, 16) + 24, widest(scope ? 'Scope: ' + scope : '', 13) + 24);
    const planLines = plan ? wrap(plan, bandW - 24, 16) : [], scopeLines = scope ? wrap('Scope: ' + scope, bandW - 24, 13) : [];
    let y = top, band;
    if (planLines.length || scopeLines.length) {
        const h = 8 + 20 * planLines.length + (planLines.length && scopeLines.length ? 4 : 0) + 17 * scopeLines.length + 8; band = {x: left, y: top, width: bandW, height: h};
        planLines.forEach((l, j) => text(l, left + 12, top + 8 + 16 + 20 * j, 16));
        const sy = top + 8 + 20 * planLines.length + (planLines.length ? 4 : 0); scopeLines.forEach((l, j) => text(l, left + 12, sy + 13 + 17 * j, 13));
        y = top + h + 16;
    }
    const headLines = HEADS.map((h, k) => wrap(h, colW[k] - 12, 11)), headH = Math.max(28, 12 + 14 * Math.max(...headLines.map(l => l.length)));
    HEADS.forEach((_, k) => { rects.push({x: colX[k], y, width: colW[k], height: headH}); headLines[k].forEach((l, j) => text(l, colX[k] + 6, y + 6 + 11 + 14 * j, 11)); });
    // Section 6: the blocks.
    let ry = y + headH; const blocks = new Map();
    for (const s of steps) {
        const count = Math.max(1, s.rows.length), grid = s.rows.map(r => r.map((t, f) => t ? wrap(t, colW[[1, 2, 3, 5][f]] - 12, 12) : []));
        const heights = Array.from({length: count}, (_, j) => Math.max(28, 12 + 15 * Math.max(0, ...(grid[j] ?? []).map(l => l.length))));
        const titleLines = s.title ? wrap(s.title, colW[0] - 12, 13) : [], noteLines = s.note ? wrap(s.note, colW[0] - 12, 11) : [], ownerLines = s.owner ? wrap(s.owner, colW[4] - 12, 12) : [];
        const need = Math.max(12 + 17 * (1 + titleLines.length) + 14 * noteLines.length, 12 + 15 * ownerLines.length), have = heights.reduce((a, b) => a + b, 0);
        if (have < need) heights[count - 1] += need - have;
        const height = Math.max(have, need);
        rects.push({x: colX[0], y: ry, width: colW[0], height}, {x: colX[4], y: ry, width: colW[4], height});
        let ty = ry + 6; text(s.number, colX[0] + 6, ty + 13, 13); ty += 17;
        titleLines.forEach((l, j) => text(l, colX[0] + 6, ty + 13 + 17 * j, 13)); ty += 17 * titleLines.length;
        noteLines.forEach((l, j) => text(l, colX[0] + 6, ty + 11 + 14 * j, 11));
        ownerLines.forEach((l, j) => text(l, colX[4] + 6, ry + 6 + 12 + 15 * j, 12));
        let rowY = ry;
        for (let j = 0; j < count; j++) { [1, 2, 3, 5].forEach((k, f) => { rects.push({x: colX[k], y: rowY, width: colW[k], height: heights[j]}); (grid[j]?.[f] ?? []).forEach((l, m) => text(l, colX[k] + 6, rowY + 6 + 12 + 15 * m, 12)); }); rowY += heights[j]; }
        blocks.set(s.id, {top: ry, height}); ry += height;
    }
    // Section 7: the links.
    const badges = [], paths = [];
    for (const l of links) {
        const spread = side => { const g = links.filter(o => o[side] === l[side]); return (g.indexOf(l) - (g.length - 1) / 2) * 8; };
        const a = blocks.get(l.from), z = blocks.get(l.to), lane = left + 16 + 22 * (l.n - 1), ya = Math.round((a.top + a.height / 2 + spread('from')) * 100) / 100, yz = Math.round((z.top + z.height / 2 + spread('to')) * 100) / 100;
        paths.push(`M${tableX},${ya}H${lane}V${yz}H${tableX - 10}`);
        const mid = Math.round((ya + yz) / 2 * 100) / 100; badges.push({x: lane - 9, y: mid - 9, width: 18, height: 18}); text(String(l.n), lane, Math.round((mid + 4) * 100) / 100, 11);
    }
    // Section 8: the caption and the list.
    const caption = `${steps.length} ${steps.length === 1 ? 'step' : 'steps'}, ${steps.reduce((a, s) => a + s.controls, 0)} ${steps.reduce((a, s) => a + s.controls, 0) === 1 ? 'control' : 'controls'}`;
    const strip = {x: left, y: ry + 24, width: estimate(caption, 13) + 16, height: 28}; text(caption, strip.x + 8, strip.y + 19, 13);
    const named = new Map(steps.map(s => [s.id, s.title ? `${s.number} ${s.title}` : s.number])), listW = Math.max(totalW, ...links.flatMap(l => [28 + widest(named.get(l.from), 13), 28 + widest(named.get(l.to), 13)]));
    let ly = strip.y + 28 + 20;
    for (const l of links) { const lines = wrap(`${named.get(l.from)} feeds ${named.get(l.to)}`, listW - 28, 13); text(`${l.n}.`, left, ly + 13, 13); lines.forEach((t, i) => text(t, left + 28, ly + 13 + 17 * i, 13)); ly += 17 * lines.length + 6; }
    return {steps, links, colW, flowW, tableW, band, rects, texts, badges, paths, strip, caption, blocks, headH};
}
function flat(slug) {
    const scene = load(slug), rects = [], texts = [], paths = [];
    for (const it of scene.items) for (const p of it.primitives ?? []) {
        if (p.kind === 'rect') rects.push(p.bounds); else if (p.kind === 'ellipse') rects.push(p.bounds); else if (p.kind === 'path') { const q = [...p.d.matchAll(/Q(-?[\d.]+),(-?[\d.]+)/g)].map(m => [Number(m[1]), Number(m[2])]); if (q.length === 4) { const xs = q.map(a => a[0]), ys = q.map(a => a[1]); rects.push({x: Math.min(...xs), y: Math.min(...ys), width: Math.max(...xs) - Math.min(...xs), height: Math.max(...ys) - Math.min(...ys)}); } else paths.push(p.d); }
        else if (p.kind === 'text') for (const r of p.runs) texts.push({t: r.text, x: r.x, y: r.y, size: r.style?.['font-size']});
    }
    return {rects, texts, paths};
}
const near = (a, b) => Math.abs(a - b) < 0.011;
function check(slug) {
    const m = model(slug), s = flat(slug), all = [...m.rects, ...m.badges, m.strip, ...(m.band ? [m.band] : [])];
    for (const r of all) assert.ok(s.rects.some(q => near(q.x, r.x) && near(q.y, r.y) && near(q.width, r.width) && near(q.height, r.height)), `${slug}: rectangle ${JSON.stringify(r)}`);
    for (const t of m.texts) assert.ok(s.texts.some(q => q.t === t.t && near(q.x, t.x) && near(q.y, t.y)), `${slug}: text ${JSON.stringify(t)}`);
    for (const d of m.paths) assert.ok(s.paths.includes(d), `${slug}: path ${d}`);
    return m;
}
const slugs = cases.filter(c => c.profile === 'qplan.sheet@1').map(c => c.slug);

test('the worked example (qplan-full): columns, blocks, lanes, badges, caption and list follow the chapter', () => {
    const m = check('qplan-full');
    assert.equal(m.caption, '5 steps, 12 controls');
    assert.equal(m.flowW, 16 + 22 + 9 + 12);
    assert.deepEqual([...m.blocks.values()].map(b => b.height), [84, 74, 126, 99, 154]);
    assert.equal(m.tableW, m.colW.reduce((a, b) => a + b, 0));
});
test('every conformance case of the quality plan is recomputed from the chapter and found in its scene', () => {
    assert.equal(slugs.length, 26);
    for (const slug of slugs) check(slug);
});
test('automatic numbers, written numbers and the number of links follow the rules', () => {
    assert.deepEqual(model('qplan-auto-numbers').steps.map(s => s.number), ['1', '2', '3', '4', '5']);
    assert.deepEqual(model('qplan-written-numbers').steps.map(s => s.number), ['10', '20A', '20B', '30', '5', '100']);
    assert.equal(model('qplan-link-self').links.length, 1);
    assert.equal(model('qplan-link-earlier').links.length, 1);
    assert.equal(model('qplan-link-twice').links.length, 2);
    assert.equal(model('qplan-link-to-note').links.length, 1);
    assert.equal(model('qplan-no-steps').caption, '0 steps, 0 controls');
    assert.equal(model('qplan-one-step').caption, '1 step, 1 control');
});
