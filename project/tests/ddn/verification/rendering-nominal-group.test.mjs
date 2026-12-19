import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';

// Recomputes the worked examples of standard/presentation/rendering-nominal-group.md. The model is written from the chapter, not from the code: it sorts the ideas into the private
// lists and the combined list and numbers them (section 3), reads and sums the ranks (section 4), sizes the regions, the rows and the band (sections 5 to 7), stacks the picture and
// the caption (sections 7 and 8) and compares every item, text and outline with the committed scenes. The inputs are the conformance cases themselves (tooling/website/conformance-cases.mjs).
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..');
const dir = path.join(root, 'standard/conformance/scenes');
const load = slug => JSON.parse(readFileSync(path.join(dir, readdirSync(dir).find(f => f.endsWith(`-${slug}.scene.json`))), 'utf8'));
const cases = (await import(pathToFileURL(path.join(root, 'tooling/website/conformance-cases.mjs')))).default;
const near = (a, b, what) => assert.ok(Math.abs(a - b) < 0.011, `${what}: ${a} vs ${b}`);

// Section 2: the label estimate and wrapping.
const estimate = (text, size) => [...text].reduce((sum, ch) => sum + (/[^\u0000-ɏ]/u.test(ch) ? 1 : /[MW@#%]/.test(ch) ? .9 : /[il.,' :;]/.test(ch) ? .4 : .65) * size, 0) + 8;
const words = text => text.split(/\s+/).filter(Boolean);
function wrap(text, limit, size) {
    const lines = []; let current = '';
    for (const word of words(text)) { if (current && estimate(current + ' ' + word, size) > limit) { lines.push(current); current = word; } else current = current ? current + ' ' + word : word; }
    if (current) lines.push(current);
    return lines.length ? lines : [''];
}
const widest = (text, size) => Math.max(0, ...words(text).map(w => estimate(w, size)));
const roundedPath = (x, y, w, h, r) => `M${x + r},${y}H${x + w - r}Q${x + w},${y} ${x + w},${y + r}V${y + h - r}Q${x + w},${y + h} ${x + w - r},${y + h}H${x + r}Q${x},${y + h} ${x},${y + h - r}V${y + r}Q${x},${y} ${x + r},${y}Z`;
const t = s => (typeof s === 'string' ? s.trim() : '');
const same = s => t(s).toLowerCase().replace(/\s+/g, ' ');
const plural = (n, a, b) => `${n} ${n === 1 ? a : b}`;
const LEFT = 32, TOP = 64, PAD = 12, GAP = 16, COL_GAP = 8, COL_PAD = 8, CP = 8, ROW_GAP = 8, MIN_ROW = 40, BLOCK_GAP = 16, CELL = 6;

// Section 4: a number as drawn, and the ranks of an idea.
const shown = v => { let s = v.toFixed(4); if (s.includes('.')) s = s.replace(/0+$/, '').replace(/\.$/, ''); return s === '-0' ? '0' : s; };
function ranksOf(text) {
    const out = [];
    for (const raw of t(text).split(',')) {
        const part = raw.trim(), colon = part.lastIndexOf(':'); if (!part || colon < 0) continue;
        const name = part.slice(0, colon).trim(), number = part.slice(colon + 1).trim();
        if (!name || !/^[+-]?(\d+(\.\d*)?|\.\d+)([eE][+-]?\d+)?$/.test(number) || !Number.isFinite(Number(number))) continue;
        out.push({name, value: Number(number)});
    }
    return out;
}

function model(slug) {
    const c = cases.find(x => x.slug === slug), options = c.view?.projection?.options ?? {};
    const meta = e => e.def.metadata.x_ngt, memberIds = e => (e.def.members ?? []).map(m => m.id.replace('conf::', ''));
    const objects = c.elements.filter(e => e.role === 'object').map(e => ({id: e.id, text: t(e.title), by: t(meta(e).by), clar: t(meta(e).clarification), ranks: t(meta(e).ranks), members: memberIds(e)}));
    const lists = c.elements.filter(e => e.role === 'container').map(e => ({id: e.id, heading: t(e.title), members: memberIds(e)}));
    const byId = new Map(objects.map(o => [o.id, o]));
    // Section 3: which idea is in which list.
    const holder = new Map(); for (const l of lists) for (const m of l.members) if (byId.has(m) && !holder.has(m)) holder.set(m, l.id);
    const inIdea = new Set(); for (const o of objects) for (const m of o.members) if (byId.has(m) && !holder.has(m)) inIdea.add(m);
    const placed = new Set();
    const put = (id, into) => { if (placed.has(id) || !byId.has(id)) return; placed.add(id); into.push(byId.get(id)); for (const m of byId.get(id).members) if (byId.has(m) && !holder.has(m)) put(m, into); };
    const privates = lists.map(l => { const list = []; for (const m of l.members) if (holder.get(m) === l.id) put(m, list); return {id: l.id, heading: l.heading, ideas: list}; });
    const combined = []; for (const o of objects) if (!holder.has(o.id) && !inIdea.has(o.id)) put(o.id, combined); for (const o of objects) put(o.id, combined);
    combined.forEach((o, k) => { o.number = k + 1; o.parsed = ranksOf(o.ranks); o.total = o.parsed.length ? o.parsed.reduce((s, r) => s + r.value, 0) : undefined; });
    const participants = [], seen = new Set();
    for (const o of combined) for (const r of o.parsed) if (!seen.has(same(r.name))) { seen.add(same(r.name)); participants.push(r.name); }
    const question = t(options.question), scale = t(options.ranking_scale), people = t(options.participants);
    const hasPrivates = privates.length > 0, hasClar = combined.some(o => o.clar), hasTable = participants.length > 0;
    const detailsOf = i => [i.by ? 'By: ' + i.by : '', i.clar ? 'Clarified: ' + i.clar : '', i.ranks ? 'Ranks: ' + i.ranks : ''].filter(Boolean);
    const cells = combined.map(o => participants.map(p => { const mine = o.parsed.filter(r => same(r.name) === same(p)); return mine.length ? mine.map(r => shown(r.value)).join(' + ') : '-'; }));
    const totals = combined.map(o => o.total === undefined ? '-' : shown(o.total));
    // Section 5: the widths of the regions.
    let privW = 160;
    for (const p of privates) { privW = Math.max(privW, Math.ceil(widest(p.heading, 13)) + 2 * COL_PAD); for (const i of p.ideas) for (const [s, size] of [[i.text, 13], ...detailsOf(i).map(d => [d, 11])]) privW = Math.max(privW, Math.ceil(widest(s, size)) + 2 * COL_PAD + 2 * CP); }
    const numW = Math.max(34, Math.ceil(estimate('#' + combined.length, 11)) + 10);
    let combW = 240; for (const o of combined) for (const [s, size] of [[o.text, 13], ...(o.by ? [['By: ' + o.by, 11]] : [])]) combW = Math.max(combW, Math.ceil(widest(s, size)) + 2 * CP + numW);
    let clarW = 200; for (const o of combined) if (o.clar) clarW = Math.max(clarW, Math.ceil(widest(o.clar, 11)) + 2 * CP);
    const colW = participants.map((p, k) => Math.max(56, Math.ceil(Math.max(widest(p, 11), ...cells.map(r => estimate(r[k], 13)))) + 2 * CELL));
    const totalW = Math.max(56, Math.ceil(Math.max(estimate('Total', 11), ...totals.map(s => estimate(s, 13)))) + 2 * CELL);
    const tableW = hasTable ? colW.reduce((a, b) => a + b, 0) + totalW : 0, privRegionW = hasPrivates ? privates.length * privW + (privates.length - 1) * COL_GAP : 0;
    let x = LEFT; const privX = x; if (hasPrivates) x += privRegionW + GAP; const combX = x; x += combW + GAP; const clarX = x; if (hasClar) x += clarW + GAP; const tableX = x; if (hasTable) x += tableW + GAP;
    const contentW = x - GAP - LEFT, bandW = Math.max(contentW, 360);
    const phases = []; if (hasPrivates) phases.push(['1. Private idea capture', privX, privRegionW]); phases.push(['2. Round-robin recording', combX, combW]); if (hasClar) phases.push(['3. Clarification', clarX, clarW]); if (hasTable) phases.push(['4. Individual ranking', tableX, tableW]);
    const items = [], text = (s, x0, y0, size, weight, opacity, anchor) => ({t: s, x: x0, y: y0, size, weight, opacity, anchor});
    // Section 6: the band.
    const ql = question ? wrap(question, bandW - 2 * PAD, 16) : [], sl = scale ? wrap('Scale: ' + scale, bandW - 2 * PAD, 13) : [], pl = people ? wrap('Participants: ' + people, bandW - 2 * PAD, 13) : [];
    let y = TOP;
    if (ql.length || sl.length || pl.length) {
        const h = CP + (ql.length ? 16 + 20 * ql.length : 0) + (sl.length ? 4 + 17 * sl.length : 0) + (pl.length ? 4 + 17 * pl.length : 0) + CP, runs = []; let cy = TOP + CP;
        if (ql.length) { runs.push(text('Question', LEFT + PAD, cy + 11, 11, 600, .75)); cy += 16; ql.forEach((l, j) => l && runs.push(text(l, LEFT + PAD, cy + 16 + 20 * j, 16, 700))); cy += 20 * ql.length; }
        if (sl.length) { sl.forEach((l, j) => runs.push(text(l, LEFT + PAD, cy + 4 + 13 + 17 * j, 13))); cy += 4 + 17 * sl.length; }
        if (pl.length) { pl.forEach((l, j) => runs.push(text(l, LEFT + PAD, cy + 4 + 13 + 17 * j, 13))); cy += 4 + 17 * pl.length; }
        items.push({b: [LEFT, TOP, bandW, h], runs, paths: [{fill: '#eff6ff', stroke: '#1d4ed8', sw: 1.5, r: 8}]}); y = TOP + h + BLOCK_GAP;
    }
    // The phase headings.
    const pls = phases.map(([s, , w]) => wrap(s, w, 12)), phaseH = 16 * Math.max(...pls.map(l => l.length)) + 6;
    phases.forEach(([s, px, w], k) => items.push({b: [px, y, w, phaseH], runs: pls[k].map((l, j) => text(l, px, y + 12 + 16 * j, 12, 700)), nopath: true}));
    const regionTop = y + phaseH;
    // Section 5: the private columns and their cards.
    const lay = privates.map(p => {
        const hl = wrap(p.heading, privW - 2 * COL_PAD, 13), top = COL_PAD + 17 * hl.length + 2 + 14 + 8;
        const cards = p.ideas.map(i => { const tl = wrap(i.text, privW - 2 * COL_PAD - 2 * CP, 13), dl = detailsOf(i).flatMap(d => wrap(d, privW - 2 * COL_PAD - 2 * CP, 11)); return {i, tl, dl, h: Math.max(32, 2 * CP + 17 * tl.length + (dl.length ? 2 + 14 * dl.length : 0))}; });
        return {p, hl, top, cards, h: top + cards.reduce((s, k) => s + k.h, 0) + ROW_GAP * Math.max(0, cards.length - 1) + COL_PAD};
    });
    const privH = Math.max(0, ...lay.map(k => k.h)), cardItems = [];
    lay.forEach((k, ci) => {
        const bx = privX + ci * (privW + COL_GAP), runs = [];
        k.hl.forEach((l, j) => l && runs.push(text(l, bx + COL_PAD, regionTop + COL_PAD + 13 + 17 * j, 13, 600)));
        runs.push(text(plural(k.p.ideas.length, 'idea', 'ideas'), bx + COL_PAD, regionTop + COL_PAD + 17 * k.hl.length + 2 + 11, 11, undefined, .75));
        items.push({b: [bx, regionTop, privW, privH], runs, paths: [{fill: '#f8fafc', stroke: '#cbd5e1', sw: 1, r: 8}]});
        let cy = regionTop + k.top;
        for (const card of k.cards) {
            const r = [];
            card.tl.forEach((l, j) => l && r.push(text(l, bx + COL_PAD + CP, cy + CP + 13 + 17 * j, 13)));
            card.dl.forEach((l, j) => r.push(text(l, bx + COL_PAD + CP, cy + CP + 17 * card.tl.length + 2 + 11 + 14 * j, 11, undefined, .7)));
            cardItems.push({b: [bx + COL_PAD, cy, privW - 2 * COL_PAD, card.h], runs: r, paths: [{fill: '#ffffff', stroke: '#94a3b8', sw: 1, r: 6}]}); cy += card.h + ROW_GAP;
        }
    });
    // Sections 5 and 7: the table header, then the rows.
    const hls = participants.map((p, k) => wrap(p, colW[k] - 2 * CELL, 11)), headH = hasTable ? Math.max(30, 2 * CELL + 14 * Math.max(1, ...hls.map(l => l.length))) : 0;
    const tableItems = [];
    if (hasTable) {
        const runs = []; let cx = tableX;
        participants.forEach((p, k) => { hls[k].forEach((l, j) => l && runs.push(text(l, cx + colW[k] / 2, regionTop + CELL + 11 + 14 * j, 11, 700, undefined, 'middle'))); cx += colW[k]; });
        runs.push(text('Total', cx + totalW / 2, regionTop + CELL + 11, 11, 700, undefined, 'middle'));
        tableItems.push({b: [tableX, regionTop, tableW, headH], runs, shapes: [...participants.map(() => '#f1f5f9'), '#f1f5f9']});
    }
    let ry = regionTop + (hasTable ? headH + ROW_GAP : 0), rowsBottom = regionTop;
    combined.forEach((o, j) => {
        const tl = wrap(o.text, combW - 2 * CP - numW, 13), bl = o.by ? wrap('By: ' + o.by, combW - 2 * CP - numW, 11) : [], cl = o.clar ? wrap(o.clar, clarW - 2 * CP, 11) : [];
        const h = Math.max(MIN_ROW, 2 * CP + 17 * tl.length + (bl.length ? 2 + 14 * bl.length : 0), cl.length ? 2 * CP + 14 * cl.length : 0), r = [text('#' + o.number, combX + CP, ry + CP + 11, 11, 700, .75)];
        tl.forEach((l, k) => l && r.push(text(l, combX + CP + numW, ry + CP + 13 + 17 * k, 13)));
        bl.forEach((l, k) => r.push(text(l, combX + CP + numW, ry + CP + 17 * tl.length + 2 + 11 + 14 * k, 11, undefined, .7)));
        cardItems.push({b: [combX, ry, combW, h], runs: r, paths: [{fill: '#fffbeb', stroke: '#b45309', sw: 1.5, r: 6}]});
        if (cl.length) tableItems.push({b: [clarX, ry, clarW, h], runs: cl.map((l, k) => text(l, clarX + CP, ry + CP + 11 + 14 * k, 11)), paths: [{fill: '#ecfdf5', stroke: '#047857', sw: 1, r: 6}]});
        if (hasTable) {
            const rr = []; let cx = tableX;
            participants.forEach((_, k) => { rr.push(text(cells[j][k], cx + colW[k] / 2, ry + h / 2 + 13 / 3, 13, undefined, cells[j][k] === '-' ? .7 : undefined, 'middle')); cx += colW[k]; });
            rr.push(text(totals[j], cx + totalW / 2, ry + h / 2 + 13 / 3, 13, 700, totals[j] === '-' ? .7 : undefined, 'middle'));
            tableItems.push({b: [tableX, ry, tableW, h], runs: rr, shapes: [...participants.map(() => '#ffffff'), '#f1f5f9']});
        }
        ry += h + ROW_GAP; rowsBottom = ry - ROW_GAP;
    });
    // Section 8: the caption.
    const bottom = Math.max(rowsBottom, regionTop + privH), names = new Set([...privates.map(p => same(p.heading)).filter(Boolean), ...participants.map(same)]);
    const caption = `${plural(names.size, 'participant', 'participants')}, ${plural(combined.length, 'idea', 'ideas')}, ${combined.filter(o => o.parsed.length).length} ranked`;
    const captionItem = {b: [LEFT, bottom + 24, estimate(caption, 13) + 16, 28], runs: [text(caption, LEFT + 8, bottom + 24 + 19, 13, 600)], paths: [{fill: '#f8fafc', stroke: '#94a3b8', sw: 1, r: 6}]};
    return {all: [...items, ...cardItems, ...tableItems, captionItem], caption, combined, participants, cells, totals, colW, totalW, privW, combW, clarW, numW, bandW, regionTop, headH, bottom, phases, phaseH};
}

function compare(slug) {
    const m = model(slug), scene = load(slug), items = scene.items.slice(1);
    assert.equal(items.length, m.all.length, `${slug}: item count`);
    m.all.forEach((e, n) => {
        const it = items[n], b = it.bounds;
        [b.x, b.y, b.width, b.height].forEach((v, k) => near(v, e.b[k], `${slug} item ${n} bounds ${k}`));
        const runs = it.primitives.filter(p => p.kind === 'text').flatMap(p => p.runs);
        assert.deepEqual(runs.map(r => r.text), e.runs.map(r => r.t), `${slug} item ${n} texts`);
        runs.forEach((r, k) => {
            near(r.x, e.runs[k].x, `${slug} item ${n} run ${k} x`); near(r.y, e.runs[k].y, `${slug} item ${n} run ${k} y`); near(r.style['font-size'], e.runs[k].size, `${slug} item ${n} run ${k} size`);
            if (e.runs[k].weight) near(r.style['font-weight'], e.runs[k].weight, `${slug} item ${n} run ${k} weight`);
            if (e.runs[k].opacity) near(r.style.opacity, e.runs[k].opacity, `${slug} item ${n} run ${k} opacity`);
            assert.equal(r.style['text-anchor'], e.runs[k].anchor, `${slug} item ${n} run ${k} anchor`);
        });
        const shapes = it.primitives.filter(p => p.kind === 'path' && /Q/.test(p.d));
        if (e.nopath) { assert.equal(shapes.length, 0, `${slug} item ${n} has no outline`); return; }
        if (e.shapes) { assert.deepEqual(shapes.map(s => s.paint.fill), e.shapes, `${slug} item ${n} cells`); return; }
        const shape = shapes[0], want = e.paths[0];
        const got = shape.d.match(/-?\d+(?:\.\d+)?/g).map(Number), exp = roundedPath(e.b[0], e.b[1], e.b[2], e.b[3], want.r).match(/-?\d+(?:\.\d+)?/g).map(Number);
        assert.equal(got.length, exp.length); got.forEach((v, k) => near(v, exp[k], `${slug} item ${n} outline ${k}`));
        assert.equal(shape.paint.fill, want.fill); assert.equal(shape.paint.stroke, want.stroke); near(shape.paint['stroke-width'], want.sw, 'stroke width');
    });
    return m;
}
const SLUGS = cases.filter(c => c.slug.startsWith('ngt-') && c.slug !== 'ngt-dark').map(c => c.slug);

test('every conformance case of the chapter is recomputed from the chapter: items, texts, outlines, cells and sums', () => { assert.equal(SLUGS.length, 21); for (const slug of SLUGS) compare(slug); });
test('worked example 1, the smallest record: the band, one phase heading and two cards', () => {
    const m = compare('ngt-small');
    assert.deepEqual(m.all.slice(0, 4).map(i => i.b), [[32, 64, 360, 72], [32, 152, 240, 22], [32, 174, 240, 40], [32, 222, 240, 40]]); assert.equal(m.all[4].b[1], 286); near(m.all[4].b[2], 270.35, 'caption width');
    assert.equal(m.caption, '0 participants, 2 ideas, 0 ranked');
});
test('worked example 2, the full record: the widths of the four regions, sums and the caption', () => {
    const m = compare('ngt-full');
    assert.deepEqual([m.privW, m.combW, m.clarW, m.colW, m.totalW], [160, 240, 200, [56, 56, 56], 56]);
    assert.deepEqual(m.totals, ['12', '9', '4', '6.5']); assert.equal(m.caption, '3 participants, 4 ideas, 4 ranked'); assert.deepEqual(m.cells[3], ['3', '1', '2.5']);
    assert.deepEqual(m.all.slice(0, 5).map(i => i.b), [[32, 64, 1208, 94], [32, 174, 496, 22], [544, 174, 240, 22], [800, 174, 200, 22], [1016, 174, 224, 22]]);
    assert.deepEqual(m.all.filter(i => i.shapes).map(i => i.b), [[1016, 196, 224, 30], [1016, 234, 224, 66], [1016, 308, 224, 66], [1016, 382, 224, 49], [1016, 439, 224, 66]]);
    assert.equal(m.bottom, 505); assert.equal(m.all.at(-1).b[1], 529);
});
test('worked example 3, numbers: trimmed to four decimals, summed plainly, a dash for a rank not written', () => {
    const m = compare('ngt-decimals'); assert.deepEqual(m.cells, [['2.5', '0.1'], ['3.1416', '100'], ['0.2', '-1.5']]); assert.deepEqual(m.totals, ['2.6', '103.1416', '-1.3']);
    const d = compare('ngt-missing-cells'); assert.deepEqual(d.totals, ['9', '1', '-']); assert.deepEqual(d.cells, [['4', '5'], ['-', '1'], ['-', '-']]);
    assert.equal(shown(0.1 + 0.2), '0.3'); assert.equal(shown(-0), '0');
});
test('worked example 4, the same participant twice: both numbers are drawn and both are added', () => { const m = compare('ngt-ranks-twice'); assert.deepEqual(m.cells[0], ['3 + 4', '2']); assert.deepEqual(m.totals, ['9', '7']); });
test('worked example 5, ranks that do not read are left out of the table and the sum', () => {
    assert.deepEqual(compare('ngt-ranks-unparsable').cells[0], ['4', '-']); assert.deepEqual(compare('ngt-ranks-nonfinite').cells[0], ['4', '-']);
});
test('worked example 6, a phase with nothing to show is left out and the others keep their numbers', () => {
    assert.deepEqual(compare('ngt-no-privates').phases.map(p => p[0]), ['2. Round-robin recording', '3. Clarification', '4. Individual ranking']);
    assert.deepEqual(compare('ngt-privates-only').phases.map(p => p[0]), ['1. Private idea capture', '2. Round-robin recording']);
    assert.deepEqual(compare('ngt-small').phases.map(p => p[0]), ['2. Round-robin recording']);
});
test('worked example 7, long text and a long word grow the card, the note, the row and the band; many ideas stack', () => {
    const l = compare('ngt-long-text'); assert.ok(l.bandW >= 360); const w = compare('ngt-long-word'); assert.ok(w.privW > 160 && w.combW > 240 && w.clarW > 200);
    const many = compare('ngt-many-ideas'); assert.equal(many.combined.length, 12); assert.equal(many.participants.length, 4);
});
test('nothing here orders, averages or names a winner: the rows stay in the order written', () => {
    const m = model('ngt-full'); assert.deepEqual(m.combined.map(o => o.number), [1, 2, 3, 4]); assert.deepEqual(m.totals, ['12', '9', '4', '6.5']);
});
