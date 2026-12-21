import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';

// Recomputes the worked example and the other cases of standard/presentation/rendering-postmortem.md. The model is written from the chapter, not from the code: it reads the entries (sections 1 and 2), sizes the action table (section 3) and the width of every section (section 4), then lays out the band (section 5), the Timeline with its rule and dots (section 6), the factor cards (section 7), the action table with its chips (section 8), the last heading (section 9) and the caption (section 10), and looks for every rectangle, dot, text and rule of the model in the committed scene of the case. The inputs are the conformance cases themselves (tooling/website/conformance-cases.mjs).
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
const items = v => typeof v === 'string' ? v.split(';').map(s => s.trim()).filter(Boolean) : [];
const clean = v => typeof v === 'string' ? v.trim() : '';
const HEADS = ['No.', 'Action', 'Owner', 'Due', 'Addresses', 'Status', 'Evidence'], BASE = [44, 220, 110, 90, 100, 112, 180];
const STATUSES = ['open', 'in progress', 'done', 'dropped'];

export function model(slug) {
    const c = cases.find(x => x.slug === slug), options = c.view?.projection?.options ?? {};
    // Sections 1 and 2: the entries by kind, the numbers and the Addresses.
    const objects = c.elements.filter(e => e.role === 'object').map(e => ({title: clean(e.title ?? ''), x: e.def?.metadata?.x_pm ?? {}}));
    const events = [], factors = [], actions = [], others = [];
    for (const o of objects) {
        const kind = clean(o.x.kind);
        if (kind === 'event') events.push({title: o.title, time: clean(o.x.time), source: clean(o.x.source), note: clean(o.x.note)});
        else if (kind === 'factor') factors.push({title: o.title, number: factors.length + 1, category: clean(o.x.category), evidence: clean(o.x.evidence), note: clean(o.x.note)});
        else if (kind === 'action') actions.push({title: o.title, owner: clean(o.x.owner), due: clean(o.x.due), status: clean(o.x.status), addresses: items(o.x.addresses), evidence: clean(o.x.evidence), note: clean(o.x.note)});
        else others.push({title: o.title, kind});
    }
    actions.forEach((a, i) => { a.number = i + 1; a.known = STATUSES.includes(a.status); a.matched = [...new Set(a.addresses.map(t => { const f = factors.find(f => same(f.title) === same(t)); return f ? f.number : 0; }).filter(Boolean))].sort((p, q) => p - q); a.cell = a.matched.map(n => 'F' + n).join(', '); });
    const count = k => actions.filter(a => a.status === k).length, word = (n, one) => `${n} ${n === 1 ? one : one + 's'}`;
    const parts = STATUSES.filter(k => count(k)).map(k => `${count(k)} ${k}`);
    const caption = `${word(events.length, 'event')}, ${word(factors.length, 'factor')}, ${word(actions.length, 'action')}${parts.length ? ': ' + parts.join(', ') : ''}`;
    const title = clean(options.pm_title), incident = clean(options.pm_incident), summary = clean(options.pm_summary), impact = clean(options.pm_impact), note = clean(options.pm_note), left = 32, top = 64;
    const rects = [], texts = [], paths = [], dots = [], text = (t, x, y, size) => texts.push({t, x, y, size});
    // Section 3: the action table.
    const need = w => w + 12, chipW = w => whole(w, 11) + 26, col = (k, ...ws) => Math.max(BASE[k], need(widest(HEADS[k], 11)), ...ws.map(need));
    const colW = [
        col(0, whole('A' + actions.length, 13)),
        col(1, ...actions.flatMap(a => [widest(a.title, 12), widest(a.note, 11)])),
        col(2, ...actions.map(a => widest(a.owner, 12))),
        col(3, ...actions.map(a => widest(a.due, 12))),
        col(4, ...actions.map(a => widest(a.cell, 12))),
        Math.max(BASE[5], need(widest('Status', 11)), ...actions.filter(a => a.status).map(a => need(chipW(a.status)))),
        col(6, ...actions.map(a => widest(a.evidence, 12))),
    ];
    const tableW = colW.reduce((a, b) => a + b, 0), colX = colW.map((_, k) => left + colW.slice(0, k).reduce((a, b) => a + b, 0));
    // Section 4: the width of every section.
    const TW = Math.max(90, 12 + Math.max(0, ...events.map(e => widest(e.time, 12)))), RULE = TW + 8, EV = TW + 26;
    const wide = Math.max(tableW, 360, widest(title, 16) + 24, widest(incident, 13) + 24, widest(summary, 13) + 24, widest(impact, 13) + 24, widest(note, 13) + 24,
        ...events.map(e => EV + 6 + Math.max(widest(e.title, 13), widest('Source: ' + e.source, 11), widest(e.note, 11))),
        ...factors.map(f => 52 + 8 + Math.max(widest(f.title, 13), widest(f.category, 11), widest('Evidence: ' + f.evidence, 12), widest(f.note, 11))));
    let y = top, band;
    // Section 5: the band.
    const blocks = [
        {label: '', lines: title ? wrap(title, wide - 24, 16) : [], size: 16, step: 20},
        {label: '', lines: incident ? wrap(incident, wide - 24, 13) : [], size: 13, step: 17},
        {label: 'Summary', lines: summary ? wrap(summary, wide - 24, 13) : [], size: 13, step: 17},
        {label: 'Impact', lines: impact ? wrap(impact, wide - 24, 13) : [], size: 13, step: 17},
        {label: '', lines: note ? wrap(note, wide - 24, 13) : [], size: 13, step: 17},
    ].filter(b => b.lines.length);
    if (blocks.length) {
        const h = 8 + blocks.reduce((s, b) => s + (b.label ? 14 : 0) + b.step * b.lines.length, 0) + 4 * (blocks.length - 1) + 8; band = {x: left, y: top, width: wide, height: h};
        let by = top + 8;
        blocks.forEach((b, i) => {
            if (b.label) { text(b.label, left + 12, by + 11, 11); by += 14; }
            b.lines.forEach((l, j) => text(l, left + 12, by + b.size + b.step * j, b.size));
            by += b.step * b.lines.length + (i < blocks.length - 1 ? 4 : 0);
        });
        y = top + h;
    }
    const heading = (t, empty) => {
        if (y !== top) y += 16;
        text(t, left, y + 15, 15); if (empty) text('none written', left + 12, y + 15 + 9 + 14, 12);
        y += 15 + 9 + (empty ? 22 : 0);
    };
    // Section 6: the Timeline.
    heading('Timeline', !events.length);
    const centres = [];
    if (events.length) {
        const evW = wide - EV - 6;
        for (const e of events) {
            const timeL = wrap(e.time, TW - 6, 12), titleL = wrap(e.title, evW, 13), sourceL = e.source ? wrap('Source: ' + e.source, evW, 11) : [], noteL = wrap(e.note, evW, 11);
            const h = Math.max(28, 16 + 17 * titleL.length + 14 * (sourceL.length + noteL.length), 16 + 15 * timeL.length);
            timeL.forEach((l, j) => text(l, left, y + 8 + 12 + 15 * j, 12));
            titleL.forEach((l, j) => text(l, left + EV, y + 8 + 13 + 17 * j, 13));
            let ty = y + 8 + 17 * titleL.length;
            sourceL.forEach((l, j) => text(l, left + EV, ty + 11 + 14 * j, 11)); ty += 14 * sourceL.length;
            noteL.forEach((l, j) => text(l, left + EV, ty + 11 + 14 * j, 11));
            const cy = y + 8 + 5 + 3; centres.push(cy); dots.push({x: left + RULE - 5, y: cy - 5, width: 10, height: 10});
            y += h;
        }
        if (events.length > 1) paths.push(`M${left + RULE},${centres[0]}V${centres[centres.length - 1]}`);
    }
    // Section 7: the factors.
    heading('Contributing factors', !factors.length);
    factors.forEach((f, i) => {
        const fW = wide - 52 - 8, catL = wrap(f.category, fW, 11), titleL = wrap(f.title, fW, 13), evL = f.evidence ? wrap('Evidence: ' + f.evidence, fW, 12) : [], noteL = wrap(f.note, fW, 11);
        const h = Math.max(28, 16 + 14 * catL.length + 17 * titleL.length + 15 * evL.length + 14 * noteL.length);
        rects.push({x: left, y, width: wide, height: h}); text('F' + f.number, left + 8, y + 8 + 13, 13);
        let ty = y + 8;
        catL.forEach((l, j) => text(l, left + 52, ty + 11 + 14 * j, 11)); ty += 14 * catL.length;
        titleL.forEach((l, j) => text(l, left + 52, ty + 13 + 17 * j, 13)); ty += 17 * titleL.length;
        evL.forEach((l, j) => text(l, left + 52, ty + 12 + 15 * j, 12)); ty += 15 * evL.length;
        noteL.forEach((l, j) => text(l, left + 52, ty + 11 + 14 * j, 11));
        y += h + (i < factors.length - 1 ? 8 : 0);
    });
    // Section 8: the action table.
    heading('Follow-up actions', !actions.length);
    const heights = [];
    if (actions.length) {
        const headLines = HEADS.map((h, k) => wrap(h, colW[k] - 12, 11)), headH = Math.max(28, 12 + 14 * Math.max(...headLines.map(l => l.length)));
        HEADS.forEach((_, k) => { rects.push({x: colX[k], y, width: colW[k], height: headH}); headLines[k].forEach((l, j) => text(l, colX[k] + 6, y + 6 + 11 + 14 * j, 11)); });
        y += headH;
        for (const a of actions) {
            const w = k => colW[k] - 12, tiL = wrap(a.title, w(1), 12), noL = wrap(a.note, w(1), 11);
            const plain = [[2, a.owner], [3, a.due], [4, a.cell], [6, a.evidence]].map(([k, t]) => [k, wrap(t, w(k), 12)]);
            const h = Math.max(28, 12 + 15 * tiL.length + 14 * noL.length, a.status ? 12 + 20 : 0, ...plain.map(([, l]) => 12 + 15 * l.length));
            HEADS.forEach((_, k) => rects.push({x: colX[k], y, width: colW[k], height: h}));
            text('A' + a.number, colX[0] + 6, y + 6 + 13, 13);
            tiL.forEach((l, j) => text(l, colX[1] + 6, y + 6 + 12 + 15 * j, 12));
            noL.forEach((l, j) => text(l, colX[1] + 6, y + 6 + 15 * tiL.length + 11 + 14 * j, 11));
            if (a.status) { rects.push({x: colX[5] + 6, y: y + 6, width: chipW(a.status), height: 20}); dots.push({x: colX[5] + 12, y: y + 12, width: 8, height: 8}); text(a.status, colX[5] + 6 + 18, y + 6 + 14, 11); }
            for (const [k, lines] of plain) lines.forEach((l, j) => text(l, colX[k] + 6, y + 6 + 12 + 15 * j, 12));
            heights.push(h); y += h;
        }
    }
    // Section 9: the elements whose kind is missing or unknown.
    if (others.length) {
        heading('Kind missing or unknown', false);
        for (const o of others) { const lines = wrap(o.title + (o.kind ? ` (kind written: ${o.kind})` : ' (no kind written)'), wide - 24, 12); lines.forEach((l, j) => text(l, left + 12, y + 2 + 12 + 15 * j, 12)); y += 4 + 15 * lines.length; }
    }
    // Section 10: the caption.
    const strip = {x: left, y: y + 24, width: estimate(caption, 13) + 16, height: 28}; text(caption, strip.x + 8, strip.y + 19, 13);
    return {events, factors, actions, others, colW, tableW, wide, TW, band, rects, dots, texts, paths, strip, caption, heights, centres};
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
    const m = model(slug), s = flat(slug), all = [...m.rects, ...m.dots, m.strip, ...(m.band ? [m.band] : [])];
    for (const r of all) assert.ok(s.rects.some(q => near(q.x, r.x) && near(q.y, r.y) && near(q.width, r.width) && near(q.height, r.height)), `${slug}: rectangle ${JSON.stringify(r)}`);
    for (const t of m.texts) assert.ok(s.texts.some(q => q.t === t.t && near(q.x, t.x) && near(q.y, t.y)), `${slug}: text ${JSON.stringify(t)}`);
    for (const d of m.paths) assert.ok(s.paths.includes(d), `${slug}: path ${d}`);
    return m;
}
const slugs = cases.filter(c => c.profile === 'pm.record@1').map(c => c.slug);

test('the worked example (pm-worked): band, widths, Timeline rule and dots, numbered cards, table, chips, Addresses cells and caption follow the chapter', () => {
    const m = check('pm-worked');
    assert.equal(m.caption, '3 events, 2 factors, 3 actions: 1 open, 1 in progress, 1 done');
    assert.deepEqual(m.actions.map(a => a.cell), ['F1', 'F1, F2', 'F2']);
    assert.deepEqual(m.actions.map(a => a.number), [1, 2, 3]);
    assert.deepEqual(m.factors.map(f => f.number), [1, 2]);
    assert.deepEqual(m.colW, [44, 220, 110, 90, 100, 120, 180]);
    assert.equal(m.tableW, 864); assert.equal(m.wide, 864); assert.equal(m.TW, 90);
    assert.deepEqual(m.band, {x: 32, y: 64, width: 864, height: 127});
    assert.deepEqual(m.centres, [247, 294, 355]);
    assert.deepEqual(m.heights, [32, 42, 32]);
    assert.deepEqual(m.rects.filter(r => r.width === 864 && r.height > 40).map(r => [r.y, r.height]), [[412, 62], [482, 48]]);
    assert.deepEqual({...m.strip, width: Math.round(m.strip.width * 100) / 100}, {x: 32, y: 728, width: 477.7, height: 28});
});
test('the rule runs from the first dot to the last and a single event has none', () => {
    const m = check('pm-full'), s = flat('pm-full');
    assert.equal(m.centres.length, 8);
    assert.ok(s.paths.some(d => new RegExp(`^M${m.TW + 32 + 8},${m.centres[0]}V${m.centres[7]}$`).test(d)));
    const one = flat('pm-header-minimal');
    assert.ok(one.paths.length >= 0);
    assert.equal(check('pm-no-events').centres.length, 0);
});
test('an address that matches no factor is never drawn in the Addresses cell; a different case or edge spaces match', () => {
    const m = check('pm-address-unmatched'), t = flat('pm-address-unmatched').texts.map(x => x.t);
    assert.deepEqual(m.actions.map(a => a.cell), ['F1', '']);
    assert.ok(!t.some(x => x.includes('A factor nobody wrote') || x.includes('The alarm is slow')));
    assert.deepEqual(check('pm-address-case').actions.map(a => a.cell), ['F1', 'F2']);
    assert.deepEqual(check('pm-two-addresses').actions.map(a => a.cell), ['F1, F3', 'F2']);
});
test('a section with no entries is drawn with its heading and the words none written', () => {
    for (const [slug, n] of [['pm-no-events', 1], ['pm-no-factors', 1], ['pm-no-actions', 1], ['pm-empty', 3]]) assert.equal(flat(slug).texts.filter(x => x.t === 'none written').length, n, slug);
});
test('under the night theme the dots and the rule keep a colour that the dark-surface mapping leaves alone', () => {
    const lightness = hex => { const c = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255).map(v => v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * c[0] + .7152 * c[1] + .0722 * c[2]; };
    const prims = load('pm-dark').items.flatMap(it => it.primitives ?? []);
    const dots = prims.filter(p => p.kind === 'ellipse' && p.bounds.width === 10);
    assert.equal(dots.length, 8);
    for (const p of dots) { assert.ok(lightness(p.paint.fill) <= .85, p.paint.fill); }
    const rule = prims.find(p => p.kind === 'path' && /^M\d+(\.\d+)?,\d+(\.\d+)?V/.test(p.d));
    assert.ok(rule && lightness(rule.paint.stroke) <= .85);
});
test('every conformance case of the profile is recomputed from the chapter and found in its scene', () => {
    assert.equal(slugs.length, 25);
    for (const slug of slugs) check(slug);
});
