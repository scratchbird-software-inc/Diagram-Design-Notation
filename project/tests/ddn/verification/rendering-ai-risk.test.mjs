import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';

// Recomputes the worked example and the other cases of standard/presentation/rendering-ai-risk.md. The model is written from the chapter, not from the code: it reads the steps, the lists and the links
// (sections 1 and 3), sizes the columns (section 4), the band (section 5), the strip of stages (section 6), the stakeholder chips (section 7), the head, the rows and the response chips (section 8) and the caption (section 9), then looks for every rectangle and every text of the model in the committed scene of the case. The inputs are the conformance cases themselves (tooling/website/conformance-cases.mjs).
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
const list = v => typeof v === 'string' ? v.split(';').map(s => s.trim()).filter(Boolean) : [];
const clean = v => typeof v === 'string' ? v.trim() : '';
const HEADS = ['No.', 'Risk', 'Stakeholders', 'Stage', 'Framework', 'Evaluation', 'Response', 'Action', 'Status'], BASE = [44, 220, 140, 100, 120, 200, 112, 180, 96];
const WORDS = ['mitigate', 'accept', 'transfer', 'avoid', 'monitor'];

export function model(slug) {
    const c = cases.find(x => x.slug === slug), options = c.view?.projection?.options ?? {};
    const objects = c.elements.filter(e => e.role === 'object'), x_ = e => e.def?.metadata?.x_air ?? {};
    const stages = list(options.air_stages), stakeholders = objects.filter(e => clean(x_(e).kind) === 'stakeholder').map(e => ({title: clean(e.title), interest: clean(x_(e).interest)}));
    const risks = objects.filter(e => clean(x_(e).kind) !== 'stakeholder').map((e, i) => {
        const x = x_(e), response = clean(x.response);
        return {number: i + 1, title: clean(e.title), note: clean(x.note), stakeholders: list(x.stakeholders), stage: clean(x.stage), framework: clean(x.framework), evaluation: clean(x.evaluation), response, known: WORDS.includes(response), action: clean(x.action), status: clean(x.status)};
    });
    const counts = WORDS.map(w => risks.filter(r => r.response === w).length), parts = WORDS.map((w, k) => [counts[k], w]).filter(p => p[0]).map(p => `${p[0]} ${p[1]}`);
    const caption = `${risks.length} ${risks.length === 1 ? 'risk' : 'risks'}${parts.length ? ': ' + parts.join(', ') : ''}; ${stakeholders.length} ${stakeholders.length === 1 ? 'stakeholder' : 'stakeholders'}`;
    const system = clean(options.air_system), purpose = clean(options.air_purpose), note = clean(options.air_note), left = 32, top = 64;
    const rects = [], texts = [], paths = [], text = (t, x, y, size) => texts.push({t, x, y, size});
    // Section 4: the columns.
    const need = w => w + 12, whole = (t, s) => Math.ceil(estimate(t, s)), chipW = w => whole(w, 11) + 26;
    const colMax = (k, ...ws) => Math.max(BASE[k], need(widest(HEADS[k], 11)), ...ws.map(need));
    const colW = [
        colMax(0, whole(String(risks.length), 13)), colMax(1, ...risks.flatMap(r => [widest(r.title, 12), widest(r.note, 11)])), colMax(2, ...risks.flatMap(r => r.stakeholders.map(s => widest(s, 12)))),
        colMax(3, ...risks.map(r => widest(r.stage, 12))), colMax(4, ...risks.map(r => widest(r.framework, 12))), colMax(5, ...risks.map(r => widest(r.evaluation, 12))),
        Math.max(BASE[6], need(widest('Response', 11)), ...risks.filter(r => r.response).map(r => need(chipW(r.response)))), colMax(7, ...risks.map(r => widest(r.action, 12))), colMax(8, whole('in progress', 12), ...risks.map(r => widest(r.status, 12))),
    ];
    const tableW = colW.reduce((a, b) => a + b, 0), colX = colW.map((_, k) => left + colW.slice(0, k).reduce((a, b) => a + b, 0));
    // Sections 6 and 7: the sizes of the stage boxes and the stakeholder chips.
    const boxes = stages.map(name => { const lines = wrap(name, 200 - 16, 12); return {lines, width: Math.max(...lines.map(l => whole(l, 12))) + 16, height: Math.max(24, 10 + 15 * lines.length)}; });
    const chips = stakeholders.map(s => { const t = wrap(s.title, 200 - 16, 12), i = wrap(s.interest, 200 - 16, 11); return {s, t, i, width: Math.max(0, ...t.map(l => whole(l, 12)), ...i.map(l => whole(l, 11))) + 16, height: Math.max(28, 16 + 15 * t.length + (i.length ? 2 + 14 * i.length : 0))}; });
    // Section 5: the band.
    const bandW = Math.max(tableW, 360, widest(system, 16) + 24, widest(purpose, 13) + 24, widest(note, 11) + 24, ...boxes.map(b => b.width), ...chips.map(ch => ch.width)), inner = bandW - 24;
    const sysL = system ? wrap(system, inner, 16) : [], purL = purpose ? wrap(purpose, inner, 13) : [], noteL = note ? wrap(note, inner, 11) : [];
    let y = top, band;
    const blocks = [20 * sysL.length, 17 * purL.length, 14 * noteL.length].filter(h => h > 0);
    if (blocks.length) {
        const h = 8 + blocks.reduce((a, b) => a + b, 0) + 4 * (blocks.length - 1) + 8; band = {x: left, y: top, width: bandW, height: h};
        let by = top + 8; sysL.forEach((l, j) => text(l, left + 12, by + 16 + 20 * j, 16)); by += sysL.length ? 20 * sysL.length + 4 : 0;
        purL.forEach((l, j) => text(l, left + 12, by + 13 + 17 * j, 13)); by += purL.length ? 17 * purL.length + 4 : 0;
        noteL.forEach((l, j) => text(l, left + 12, by + 11 + 14 * j, 11));
        y = top + h + 16;
    }
    // Section 6: the strip of stages.
    let stripBlock;
    if (boxes.length) {
        text('Lifecycle stages', left, y + 11, 11);
        const by = y + 14 + 4; let cx = 0, cy = 0, lineH = 0;
        boxes.forEach((b, i) => {
            let arrow = false;
            if (i > 0 && cx + 18 + b.width > bandW) { cy += lineH + 6; cx = 0; lineH = 0; } else if (i > 0) { cx += 18; arrow = true; }
            const bx = left + cx; rects.push({x: bx, y: by + cy, width: b.width, height: b.height});
            b.lines.forEach((l, j) => text(l, bx + 8, by + cy + 5 + 12 + 15 * j, 12));
            if (arrow) { const ay = by + cy + b.height / 2; paths.push(`M${bx - 18 + 3},${ay}H${bx - 3}`, `M${bx - 2},${ay}L${bx - 7},${ay - 3}L${bx - 7},${ay + 3}Z`); }
            cx += b.width; lineH = Math.max(lineH, b.height);
        });
        stripBlock = {x: left, y, width: bandW, height: 14 + 4 + cy + lineH}; y += stripBlock.height + 16;
    }
    // Section 7: the stakeholder chips.
    if (chips.length) {
        text('Stakeholders', left, y + 11, 11);
        let cx = 0, cy = y + 14 + 4, lineH = 0;
        chips.forEach(ch => {
            if (cx > 0 && cx + 8 + ch.width > bandW) { cy += lineH + 8; cx = 0; lineH = 0; } else if (cx > 0) cx += 8;
            const bx = left + cx; rects.push({x: bx, y: cy, width: ch.width, height: ch.height});
            ch.t.forEach((l, j) => text(l, bx + 8, cy + 8 + 12 + 15 * j, 12)); ch.i.forEach((l, j) => text(l, bx + 8, cy + 8 + 15 * ch.t.length + 2 + 11 + 14 * j, 11));
            cx += ch.width; lineH = Math.max(lineH, ch.height);
        });
        y = cy + lineH + 16;
    }
    // Section 8: the head, the rows and the response chips.
    const headLines = HEADS.map((h, k) => wrap(h, colW[k] - 12, 11)), headH = Math.max(28, 12 + 14 * Math.max(...headLines.map(l => l.length)));
    HEADS.forEach((_, k) => { rects.push({x: colX[k], y, width: colW[k], height: headH}); headLines[k].forEach((l, j) => text(l, colX[k] + 6, y + 6 + 11 + 14 * j, 11)); });
    let ry = y + headH; const heights = [], rowTops = [];
    for (const r of risks) {
        const w = k => colW[k] - 12, tiL = wrap(r.title, w(1), 12), noL = wrap(r.note, w(1), 11), stL = r.stakeholders.flatMap(s => wrap(s, w(2), 12));
        const cells = [[3, r.stage], [4, r.framework], [5, r.evaluation], [7, r.action], [8, r.status]].map(([k, t]) => [k, wrap(t, w(k), 12)]);
        const h = Math.max(28, 12 + 15 * tiL.length + 14 * noL.length, 12 + 15 * stL.length, ...cells.map(([, l]) => 12 + 15 * l.length), r.response ? 12 + 20 : 0);
        HEADS.forEach((_, k) => rects.push({x: colX[k], y: ry, width: colW[k], height: h}));
        text(String(r.number), colX[0] + 6, ry + 6 + 13, 13);
        tiL.forEach((l, j) => text(l, colX[1] + 6, ry + 6 + 12 + 15 * j, 12)); noL.forEach((l, j) => text(l, colX[1] + 6, ry + 6 + 15 * tiL.length + 11 + 14 * j, 11));
        stL.forEach((l, j) => text(l, colX[2] + 6, ry + 6 + 12 + 15 * j, 12));
        cells.forEach(([k, lines]) => lines.forEach((l, j) => text(l, colX[k] + 6, ry + 6 + 12 + 15 * j, 12)));
        if (r.response) { const cb = {x: colX[6] + 6, y: ry + 6, width: chipW(r.response), height: 20}; rects.push(cb, {x: cb.x + 6, y: cb.y + 6, width: 8, height: 8}); text(r.response, cb.x + 18, cb.y + 14, 11); }
        rowTops.push(ry); heights.push(h); ry += h;
    }
    // Section 9: the caption.
    const strip = {x: left, y: ry + 24, width: estimate(caption, 13) + 16, height: 28}; text(caption, strip.x + 8, strip.y + 19, 13);
    return {risks, stakeholders, stages, colW, tableW, band, rects, texts, paths, strip, caption, heights, headH, bandW, boxes, chips, stripBlock, rowTops};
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
const slugs = cases.filter(c => c.profile === 'air.risk@1').map(c => c.slug);

test('the worked example (air-worked): columns, band, stage boxes, chips, head, rows and caption follow the chapter', () => {
    const m = check('air-worked');
    assert.equal(m.caption, '3 risks: 1 mitigate, 1 accept, 1 monitor; 2 stakeholders');
    assert.deepEqual(m.colW, [44, 220, 140, 100, 120, 200, 112, 180, 100]);
    assert.equal(m.tableW, 1216);
    assert.deepEqual(m.band, {x: 32, y: 64, width: 1216, height: 57});
    assert.deepEqual(m.boxes.map(b => [b.width, b.height]), [[68, 25], [48, 25]]);
    assert.deepEqual(m.stripBlock, {x: 32, y: 137, width: 1216, height: 43});
    assert.deepEqual(m.chips.map(c => [c.width, c.height]), [[114, 47], [48, 31]]);
    assert.equal(m.headH, 28);
    assert.deepEqual(m.rowTops, [305, 337, 379]);
    assert.deepEqual(m.heights, [32, 42, 32]);
    assert.deepEqual({...m.strip, width: Math.round(m.strip.width * 100) / 100}, {x: 32, y: 435, width: 438.7, height: 28});
    assert.deepEqual(m.paths, ['M103,167.5H115', 'M116,167.5L111,164.5L111,170.5Z']);
});
test('the response chip is a white rounded rectangle 20 high with a dot 8 wide, and the numbers are 1, 2, 3 in the order written', () => {
    const s = flat('air-worked'), chip = s.rects.find(r => near(r.x, 862) && near(r.y, 311));
    assert.deepEqual([chip.width, chip.height], [86, 20]);
    assert.ok(s.rects.some(r => near(r.x, 868) && near(r.y, 317) && near(r.width, 8) && near(r.height, 8)));
    const scene = load('air-worked'), prims = scene.items.flatMap(it => it.primitives ?? []);
    const ovals = prims.filter(p => p.kind === 'ellipse' && near(p.bounds.width, 8)), dots = ovals.map(p => p.paint.fill);
    assert.deepEqual(dots, ['#16a34a', '#d97706', '#8b5cf6']);
    const nums = s.texts.filter(t => near(t.size, 13) && /^\d$/.test(t.t)).map(t => [t.t, t.y]);
    assert.deepEqual(nums, [['1', 324], ['2', 356], ['3', 398]]);
    assert.ok(s.texts.some(t => t.t === 'in progress') === false);
});
test('risks that name a stakeholder list every name, a response that is not one of the five words has a grey chip and is not counted, and nothing is scored', () => {
    const m = check('air-response-unknown');
    assert.equal(m.caption, '2 risks; 2 stakeholders');
    const grey = load('air-response-unknown').items.flatMap(it => it.primitives ?? []).filter(p => p.kind === 'ellipse' && near(p.bounds.width, 8)).map(p => p.paint.fill);
    assert.deepEqual(grey, ['#94a3b8', '#94a3b8']);
    assert.equal(check('air-stakeholders-lists').risks[0].stakeholders.length, 2);
    for (const slug of slugs) assert.ok(!flat(slug).texts.some(t => /%|completeness|coverage|certified|compliant with/i.test(t.t)), slug);
});
test('under the night theme the arrows, the stage outlines and the response chips keep colours that the dark-surface mapping leaves alone', () => {
    const lightness = hex => { const c = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255).map(v => v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * c[0] + .7152 * c[1] + .0722 * c[2]; };
    const prims = load('air-dark').items.flatMap(it => it.primitives ?? []);
    const arrows = prims.filter(p => p.kind === 'path' && /^M[\d.]+,[\d.]+H[\d.]+$/.test(p.d) && p.paint['stroke-width'] === 1.5);
    assert.equal(arrows.length, 5);
    for (const p of arrows) assert.ok(lightness(p.paint.stroke) <= .85, p.paint.stroke);
    const dots = prims.filter(p => p.kind === 'ellipse' && near(p.bounds.width, 8));
    assert.equal(dots.length, 8);
    for (const p of dots) assert.ok(lightness(p.paint.fill) <= .85, p.paint.fill);
});
test('every conformance case of the profile is recomputed from the chapter and found in its scene', () => {
    assert.equal(slugs.length, 26);
    for (const slug of slugs) check(slug);
});
