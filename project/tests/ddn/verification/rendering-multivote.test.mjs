import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';

// Recomputes the worked examples of standard/presentation/rendering-multivote.md. The model is written from the chapter, not from the code: it sorts the objects into the rounds (section 3),
// reads the votes and the sums (section 4), sizes the columns, the rows and the band (sections 5 to 7), stacks the picture and the caption (sections 7 and 8) and compares every item, text and
// outline with the committed scenes. The inputs are the conformance cases themselves (tooling/website/conformance-cases.mjs).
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
const LEFT = 32, TOP = 64, PAD = 12, COL_PAD = 8, CP = 8, BLOCK_GAP = 16, CELL = 6;
const shown = v => { let s = v.toFixed(4); if (s.includes('.')) s = s.replace(/0+$/, '').replace(/\.$/, ''); return s === '-0' ? '0' : s; };
function votesOf(text) {
    const votes = [], bad = [];
    if (t(text)) for (const raw of t(text).split(',')) {
        const part = raw.trim(), colon = part.lastIndexOf(':'), title = part.slice(0, colon).trim(), number = part.slice(colon + 1).trim();
        if (colon > 0 && title && /^[+-]?(\d+(\.\d*)?|\.\d+)([eE][+-]?\d+)?$/.test(number) && Number.isFinite(Number(number)) && Number(number) >= 0) votes.push({title, value: Number(number)}); else bad.push(part);
    }
    return {votes, bad};
}

function model(slug) {
    const c = cases.find(x => x.slug === slug), options = c.view?.projection?.options ?? {};
    const meta = e => e.def.metadata.x_mvote, memberIds = e => (e.def.members ?? []).map(m => m.id.replace('conf::', ''));
    const objects = c.elements.filter(e => e.role === 'object').map(e => ({id: e.id, text: t(e.title), kind: t(meta(e).kind), voter: t(meta(e).voter), votes: t(meta(e).votes), members: memberIds(e)}));
    const containers = c.elements.filter(e => e.role === 'container').map(e => ({id: e.id, heading: t(e.title), members: memberIds(e)}));
    const byId = new Map(objects.map(o => [o.id, o]));
    // Section 3: the holder, the inner objects, the unnamed round.
    const holder = new Map(); for (const r of containers) for (const m of r.members) if (byId.has(m) && !holder.has(m)) holder.set(m, r.id);
    const innerOf = new Map(), innerHeld = new Set();
    for (const o of objects) for (const m of o.members) if (byId.has(m) && !holder.has(m) && !innerHeld.has(m) && m !== o.id) { innerHeld.add(m); innerOf.set(o.id, [...(innerOf.get(o.id) ?? []), m]); }
    const seen = new Set(), expand = ids => ids.flatMap(i => seen.has(i) ? [] : (seen.add(i), [byId.get(i), ...expand(innerOf.get(i) ?? [])]));
    const groups = containers.map(r => ({heading: r.heading, objs: expand(r.members.filter(m => byId.has(m) && holder.get(m) === r.id))}));
    const loose = expand(objects.filter(o => !holder.has(o.id) && !innerHeld.has(o.id)).map(o => o.id)); if (loose.length) groups.unshift({heading: '', objs: loose});
    const isBallot = o => o.kind === 'ballot' || (o.kind !== 'item' && !!(o.voter || o.votes));
    // Section 4: the rows, the cells, the sums.
    const rounds = groups.map(g => {
        const items = g.objs.filter(o => !isBallot(o)), ballots = g.objs.filter(isBallot);
        const rows = items.map(i => ({text: i.text, extra: false, cells: ballots.map(() => [])})), firstOf = new Map(); items.forEach((i, k) => { if (!firstOf.has(same(i.text))) firstOf.set(same(i.text), k); });
        const bad = ballots.map(() => []), used = ballots.map(() => undefined);
        ballots.forEach((b, k) => {
            const p = votesOf(b.votes); bad[k] = p.bad;
            for (const v of p.votes) {
                used[k] = (used[k] ?? 0) + v.value;
                let at = firstOf.get(same(v.title));
                if (at === undefined) { at = rows.findIndex(r => r.extra && same(r.text) === same(v.title)); if (at < 0) { rows.push({text: v.title, extra: true, cells: ballots.map(() => [])}); at = rows.length - 1; } }
                rows[at].cells[k].push(v.value);
            }
        });
        for (const r of rows) { const all = r.cells.flat(); r.total = all.length ? all.reduce((a, b) => a + b, 0) : undefined; r.cellTexts = r.cells.map(x => x.length ? x.map(shown).join(' + ') : '-'); r.totalText = r.total === undefined ? '-' : shown(r.total); }
        const heads = ballots.map(b => { const weak = b.text && same(b.text) !== same(b.voter) ? b.text : ''; return b.voter ? {strong: b.voter, weak} : {strong: b.text || '-', weak: ''}; });
        return {heading: g.heading, items, ballots, rows, bad, used, usedTexts: used.map(u => u === undefined ? '-' : shown(u)), heads};
    });
    const question = t(options.question), allowance = t(options.allowance);
    // Section 5: the widths.
    for (const r of rounds) {
        r.itemW = Math.max(200, Math.ceil(estimate('Votes used', 13)) + 2 * CELL, Math.ceil(estimate('Item', 11)) + 2 * CELL);
        for (const row of r.rows) r.itemW = Math.max(r.itemW, Math.ceil(widest(row.text, 13)) + 2 * CELL, row.extra ? Math.ceil(widest('not in this round', 11)) + 2 * CELL : 0);
        r.colW = r.ballots.map((_, k) => Math.max(56, Math.ceil(Math.max(widest(r.heads[k].strong, 11), widest(r.heads[k].weak, 11), estimate(r.usedTexts[k], 13), ...r.rows.map(row => estimate(row.cellTexts[k], 13)))) + 2 * CELL));
        r.totalW = Math.max(56, Math.ceil(Math.max(estimate('Total', 11), ...r.rows.map(row => estimate(row.totalText, 13)))) + 2 * CELL);
        r.tableW = r.itemW + r.colW.reduce((a, b) => a + b, 0) + r.totalW; r.panelW = r.tableW + 2 * COL_PAD;
    }
    const contentW = Math.max(0, ...rounds.map(r => r.panelW)), bandW = Math.max(contentW, 360);
    const items = [], text = (s, x0, y0, size, weight, opacity, anchor) => ({t: s, x: x0, y: y0, size, weight, opacity, anchor});
    // Section 6: the band.
    const ql = question ? wrap(question, bandW - 2 * PAD, 16) : [], al = allowance ? wrap('Allowance: ' + allowance, bandW - 2 * PAD, 13) : [];
    let y = TOP;
    if (ql.length || al.length) {
        const h = CP + (ql.length ? 16 + 20 * ql.length : 0) + (al.length ? 4 + 17 * al.length : 0) + CP, runs = []; let cy = TOP + CP;
        if (ql.length) { runs.push(text('Question', LEFT + PAD, cy + 11, 11, 600, .75)); cy += 16; ql.forEach((l, j) => l && runs.push(text(l, LEFT + PAD, cy + 16 + 20 * j, 16, 700))); cy += 20 * ql.length; }
        al.forEach((l, j) => runs.push(text(l, LEFT + PAD, cy + 4 + 13 + 17 * j, 13)));
        items.push({b: [LEFT, TOP, bandW, h], runs, paths: [{fill: '#eff6ff', stroke: '#1d4ed8', sw: 1.5, r: 8}]}); y = TOP + h + BLOCK_GAP;
    }
    // Section 7: the blocks.
    const panels = [], cells = []; let bottom = y;
    rounds.forEach(r => {
        const hl = r.heading ? wrap(r.heading, r.tableW, 13) : [], tx = LEFT + COL_PAD, yt = y + COL_PAD + (hl.length ? 17 * hl.length + 8 : 0);
        const heads = r.heads.map((h, k) => ({s: wrap(h.strong, r.colW[k] - 2 * CELL, 11), w: h.weak ? wrap(h.weak, r.colW[k] - 2 * CELL, 11) : []}));
        const headH = Math.max(30, 2 * CELL + 14 * Math.max(1, ...heads.map(h => h.s.length + h.w.length)));
        const rows = r.rows.map(row => { const lines = wrap(row.text, r.itemW - 2 * CELL, 13); return {row, lines, h: Math.max(32, 2 * CELL + 17 * lines.length + (row.extra ? 14 : 0))}; });
        const footTop = yt + headH + rows.reduce((s, k) => s + k.h, 0), footBottom = footTop + 32;
        const nl = r.ballots.flatMap((b, k) => r.bad[k].length ? wrap(`Not read, ${b.voter || b.text || '-'}: ${r.bad[k].join('; ')}`, r.tableW, 11) : []);
        const panelH = footBottom - y + (nl.length ? 8 + 14 * nl.length : 0) + COL_PAD;
        const runs = []; hl.forEach((l, j) => l && runs.push(text(l, tx, y + COL_PAD + 13 + 17 * j, 13, 700))); nl.forEach((l, j) => runs.push(text(l, tx, footBottom + 8 + 11 + 14 * j, 11, undefined, .8)));
        panels.push({b: [LEFT, y, r.panelW, panelH], runs, paths: [{fill: '#f8fafc', stroke: '#cbd5e1', sw: 1, r: 8}]});
        const totalX = tx + r.itemW + r.colW.reduce((a, b) => a + b, 0);
        cells.push({b: [tx, yt, r.tableW, headH], runs: [text('Item', tx + CELL, yt + CELL + 11, 11, 700), text('Total', totalX + r.totalW / 2, yt + CELL + 11, 11, 700, undefined, 'middle')], shapes: ['#f1f5f9', '#f1f5f9']});
        let cx = tx + r.itemW;
        r.ballots.forEach((_, k) => {
            const rr = []; heads[k].s.forEach((l, j) => l && rr.push(text(l, cx + r.colW[k] / 2, yt + CELL + 11 + 14 * j, 11, 700, undefined, 'middle')));
            heads[k].w.forEach((l, j) => l && rr.push(text(l, cx + r.colW[k] / 2, yt + CELL + 11 + 14 * (heads[k].s.length + j), 11, 400, .7, 'middle')));
            cells.push({b: [cx, yt, r.colW[k], headH], runs: rr, shapes: ['#f1f5f9']}); cx += r.colW[k];
        });
        let ry = yt + headH;
        rows.forEach(({row, lines, h}) => {
            const rr = []; lines.forEach((l, j) => l && rr.push(text(l, tx + CELL, ry + CELL + 13 + 17 * j, 13)));
            if (row.extra) rr.push(text('not in this round', tx + CELL, ry + CELL + 17 * lines.length + 11, 11, undefined, .7));
            let x2 = tx + r.itemW;
            r.ballots.forEach((_, k) => { rr.push(text(row.cellTexts[k], x2 + r.colW[k] / 2, ry + h / 2 + 13 / 3, 13, undefined, row.cellTexts[k] === '-' ? .7 : undefined, 'middle')); x2 += r.colW[k]; });
            rr.push(text(row.totalText, x2 + r.totalW / 2, ry + h / 2 + 13 / 3, 13, 700, row.totalText === '-' ? .7 : undefined, 'middle'));
            cells.push({b: [tx, ry, r.tableW, h], runs: rr, shapes: ['#ffffff', ...r.ballots.map(() => '#ffffff'), '#f1f5f9']}); ry += h;
        });
        const fr = [text('Votes used', tx + CELL, ry + 16 + 13 / 3, 13, 600)]; let fx = tx + r.itemW;
        r.ballots.forEach((_, k) => { fr.push(text(r.usedTexts[k], fx + r.colW[k] / 2, ry + 16 + 13 / 3, 13, 700, r.usedTexts[k] === '-' ? .7 : undefined, 'middle')); fx += r.colW[k]; });
        cells.push({b: [tx, ry, r.tableW, 32], runs: fr, shapes: r.ballots.map(() => '#f1f5f9').concat(['#f1f5f9', '#f1f5f9'])});
        y += panelH + BLOCK_GAP; bottom = y - BLOCK_GAP;
    });
    // Section 8: the caption.
    const itemCount = new Set(rounds.flatMap(r => r.items.map(i => same(i.text)).filter(Boolean))).size, voterCount = new Set(rounds.flatMap(r => r.ballots.map(b => same(b.voter)).filter(Boolean))).size;
    const caption = `${plural(rounds.length, 'round', 'rounds')}, ${plural(itemCount, 'item', 'items')}, ${plural(voterCount, 'voter', 'voters')}`;
    const captionItem = {b: [LEFT, bottom + 24, estimate(caption, 13) + 16, 28], runs: [text(caption, LEFT + 8, bottom + 24 + 19, 13, 600)], paths: [{fill: '#f8fafc', stroke: '#94a3b8', sw: 1, r: 6}]};
    return {all: [...items, ...panels, ...cells, captionItem], rounds, caption, bandW, bottom};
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
            if (e.runs[k].weight) near(r.style['font-weight'] ?? 400, e.runs[k].weight, `${slug} item ${n} run ${k} weight`);
            if (e.runs[k].opacity) near(r.style.opacity, e.runs[k].opacity, `${slug} item ${n} run ${k} opacity`);
            assert.equal(r.style['text-anchor'], e.runs[k].anchor, `${slug} item ${n} run ${k} anchor`);
        });
        const shapes = it.primitives.filter(p => p.kind === 'path' && /Q/.test(p.d));
        if (e.shapes) { assert.deepEqual(shapes.map(s => s.paint.fill), e.shapes, `${slug} item ${n} cells`); return; }
        const shape = shapes[0], want = e.paths[0];
        const got = shape.d.match(/-?\d+(?:\.\d+)?/g).map(Number), exp = roundedPath(e.b[0], e.b[1], e.b[2], e.b[3], want.r).match(/-?\d+(?:\.\d+)?/g).map(Number);
        assert.equal(got.length, exp.length); got.forEach((v, k) => near(v, exp[k], `${slug} item ${n} outline ${k}`));
        assert.equal(shape.paint.fill, want.fill); assert.equal(shape.paint.stroke, want.stroke); near(shape.paint['stroke-width'], want.sw, 'stroke width');
    });
    return m;
}
const SLUGS = cases.filter(c => c.slug.startsWith('mvote-') && c.slug !== 'mvote-dark').map(c => c.slug);

test('every conformance case of the chapter is recomputed from the chapter: items, texts, outlines, cells and sums', () => { assert.equal(SLUGS.length, 23); for (const slug of SLUGS) compare(slug); });
test('worked example 1, the full record: the widths, the band, the rows, the footer, the sums and the caption', () => {
    const m = compare('mvote-full'), r = m.rounds[0];
    assert.deepEqual([r.itemW, r.colW, r.totalW, r.tableW, r.panelW, m.bandW], [200, [56, 56, 56, 56], 56, 480, 496, 496]);
    assert.deepEqual(m.all.slice(0, 2).map(i => i.b), [[32, 64, 496, 93], [32, 173, 496, 295]]);
    assert.deepEqual(m.all.filter(i => i.shapes).map(i => i.b[1]), [206, 206, 206, 206, 206, 236, 268, 300, 332, 364, 396, 428]);
    assert.deepEqual(r.rows.map(x => x.totalText), ['9', '3', '3', '2', '1', '2']); assert.deepEqual(r.usedTexts, ['5', '5', '5', '5']);
    assert.equal(m.caption, '1 round, 6 items, 4 voters'); assert.equal(m.all.at(-1).b[1], 492); assert.equal(m.bottom, 468);
    near(m.all.find(i => i.b[1] === 236).runs[1].y, 236 + 16 + 13 / 3, 'number baseline');
});
test('worked example 2, two rounds: a second block 16 below the first with its own widths; distinct items and voters are counted once', () => {
    const m = compare('mvote-two-rounds'); assert.equal(m.rounds.length, 2); assert.deepEqual(m.rounds[1].rows.map(x => x.totalText), ['10', '5', '5']); assert.equal(m.caption, '2 rounds, 6 items, 4 voters');
    assert.equal(m.all[2].b[1], m.all[1].b[1] + m.all[1].b[3] + 16);
});
test('worked example 3, numbers: trimmed to four decimals, summed plainly, a dash for a vote not written, both numbers joined for one item twice', () => {
    const m = compare('mvote-decimals'), r = m.rounds[0]; assert.deepEqual(r.rows.map(x => x.cellTexts), [['2.5', '0.1'], ['3.1416', '100'], ['0.1 + 0.2', '-']]); assert.deepEqual(r.rows.map(x => x.totalText), ['2.6', '103.1416', '0.3']);
    assert.equal(shown(0.1 + 0.2), '0.3'); assert.equal(shown(-0), '0');
});
test('worked example 4, a vote for an item that is not in the round is an extra row, counted in the sums', () => {
    const m = compare('mvote-unknown-item'), r = m.rounds[0]; assert.deepEqual(r.rows.map(x => [x.text, x.extra, x.totalText]), [['Text them', false, '5'], ['Card on the desk', false, '6'], ['Fridge magnet', true, '2']]); assert.deepEqual(r.usedTexts, ['5', '5', '3']);
});
test('worked example 5, parts not read are left out of every sum and drawn under the table', () => {
    for (const slug of ['mvote-votes-unparsable', 'mvote-nonfinite', 'mvote-negative']) { const r = compare(slug).rounds[0]; assert.ok(r.bad.some(b => b.length), slug); }
    assert.deepEqual(compare('mvote-votes-unparsable').rounds[0].bad[0], ['Card on the desk 2', ':1']); assert.deepEqual(compare('mvote-negative').rounds[0].rows.map(x => x.totalText), ['3', '-']);
});
test('worked example 6, no round, no voter, no ballot and no item', () => {
    assert.equal(compare('mvote-no-round').rounds[0].heading, ''); const v = compare('mvote-no-voter'); assert.deepEqual(v.rounds[0].heads, [{strong: 'Slip 7', weak: ''}, {strong: 'Ana', weak: 'Table two'}, {strong: 'anonymous', weak: ''}]); assert.equal(v.caption, '1 round, 2 items, 2 voters');
    assert.deepEqual(compare('mvote-no-ballots').rounds[0].rows.map(x => x.totalText), ['-', '-']); assert.equal(compare('mvote-no-items').rounds[0].rows.length, 0);
});
test('worked example 7, long text and a long word grow the rows, the header and the band; many items and voters stack', () => {
    const l = compare('mvote-long-text'); assert.ok(l.bandW >= 360); const w = compare('mvote-long-word'); assert.ok(w.rounds[0].itemW > 200 && w.rounds[0].colW[0] > 56);
    const many = compare('mvote-many'); assert.equal(many.rounds[0].rows.length, 12); assert.equal(many.rounds[0].ballots.length, 8);
});
test('worked example 8, wrong shapes drawn as written', () => {
    for (const slug of ['mvote-unknown-kind', 'mvote-round-in-round', 'mvote-object-in-object', 'mvote-voter-twice', 'mvote-item-twice', 'mvote-over-allowance', 'mvote-no-allowance', 'mvote-no-question', 'mvote-allowance-no-number']) compare(slug);
    assert.equal(compare('mvote-round-in-round').rounds.length, 2); assert.deepEqual(compare('mvote-object-in-object').rounds[0].items.map(i => i.text), ['Text them', 'Card on the desk']);
    assert.deepEqual(compare('mvote-item-twice').rounds[0].rows.map(x => x.totalText), ['3', '2', '-']);
});
test('nothing here orders, averages or names a winner: the rows stay in the order written', () => {
    const r = model('mvote-full').rounds[0]; assert.deepEqual(r.rows.map(x => x.text), ['Text reminders', 'Printed card', 'Phone call', 'Evening clinic', 'Fridge magnet', 'Same-day slots']); assert.deepEqual(r.rows.map(x => x.totalText), ['9', '3', '3', '2', '1', '2']);
});
