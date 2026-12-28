import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';

// Recomputes the worked example and other cases of standard/presentation/rendering-production-flow.md. The model is written from the chapter, not from the code or from the shared module: it reads the steps, the
// constraints, the work records and the handoffs from the authored data of the case, counts the records by status (section 3), sizes the column, the header, the constraint boxes and the cards (section 4), places the handoffs
// (section 5) and the table (section 6), then looks for the item, the text and the position of the model in the committed scene of the case. The inputs are the conformance cases themselves (tooling/website/conformance-cases.mjs).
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
const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
const fold = t => String(t ?? '').trim().toLowerCase().replace(/\s+/g, ' ');
const written = x => String(Math.floor(x * 100 + .5 + 1e-9) / 100);
const STATUSES = ['planned', 'in-progress', 'blocked', 'done'], TYPES = ['capacity', 'material', 'time', 'other'];
const realDate = t => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(t); if (!m) return false; const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3])); return d.getUTCFullYear() === +m[1] && d.getUTCMonth() === +m[2] - 1 && d.getUTCDate() === +m[3]; };
// Section 1 and 2: what is read.
export function model(slug) {
    const c = cases.find(x => x.slug === slug), byId = new Map(c.elements.map(e => [e.id, e])), dark = c.view?.style?.theme === 'night';
    const x = e => e.def?.metadata?.x_production ?? {}, str = v => v === undefined || v === null ? '' : String(v).trim();
    const holder = new Map(); for (const s of c.elements.filter(e => e.role === 'container')) for (const m of s.def?.members ?? []) { const id = m.id.replace('conf::', ''); if (byId.get(id)?.role === 'object' && !holder.has(id)) holder.set(id, s.id); }
    const seenSteps = new Set(), steps = c.elements.filter(e => e.role === 'container').filter(s => { const t = fold(s.title); if (!t || seenSteps.has(t)) return false; seenSteps.add(t); return true; }).map(s => ({el: s, title: str(s.title), note: str(x(s).note)}));
    const seenIds = new Set();
    for (const s of steps) {
        const kids = (s.el.def?.members ?? []).map(m => byId.get(m.id.replace('conf::', ''))).filter(e => e && e.role === 'object' && holder.get(e.id) === s.el.id);
        s.constraints = kids.filter(e => x(e).kind === 'constraint').map(e => ({type: str(x(e).type), text: str(e.title), note: str(x(e).note)}));
        s.work = kids.filter(e => x(e).kind === 'work').map(e => {
            const id = str(x(e).id), qw = str(x(e).quantity), sw = str(x(e).status), dw = str(x(e).as_of), qOk = /^\d+(\.\d+)?$/.test(qw), status = STATUSES.includes(sw) ? sw : '';
            let counted = status !== ''; if (id) { if (seenIds.has(fold(id))) counted = false; else seenIds.add(fold(id)); }
            return {id, item: str(e.title), quantity: qOk ? written(Number(qw)) : qw, qOk, status, sw, asOf: dw, dOk: realDate(dw), counted, note: str(x(e).note)};
        });
        s.counts = STATUSES.map(w => s.work.filter(r => r.counted && r.status === w).length); s.total = s.counts.reduce((a, b) => a + b, 0); s.wip = s.counts[1] + s.counts[2];
    }
    const index = t => steps.findIndex(s => fold(s.title) === fold(t)), pairs = new Set();
    const handoffs = c.elements.filter(e => e.role === 'object' && !holder.has(e.id) && x(e).kind === 'handoff').flatMap(e => {
        const from = str(x(e).from), to = str(x(e).to), cw = str(x(e).count), fi = index(from), ti = index(to);
        if (!from || !to || fi < 0 || ti < 0 || fi === ti || !/^\d+$/.test(cw)) return [];
        const id = fi + ':' + ti; if (pairs.has(id)) return []; pairs.add(id);
        return [{from: fi, to: ti, count: Number(cw), note: str(x(e).note)}];
    });
    for (const s of steps) { s.in = 0; s.out = 0; }
    for (const h of handoffs) { steps[h.from].out += h.count; steps[h.to].in += h.count; }
    const sums = STATUSES.map((_, i) => steps.reduce((a, s) => a + s.counts[i], 0)), total = sums.reduce((a, b) => a + b, 0), wip = sums[1] + sums[2];
    const caption = `${plural(steps.length, 'step', 'steps')}, ${plural(steps.reduce((a, s) => a + s.work.length, 0), 'work record', 'work records')}, ${plural(handoffs.length, 'handoff', 'handoffs')}`;
    // Section 4: the columns.
    const cardText = r => ({id: r.id || 'no id', item: r.item || 'no item', quantity: 'Quantity ' + (r.quantity ? r.quantity + (r.qOk ? '' : ' (not read)') : 'not written'),
        status: r.status ? r.status : r.sw ? r.sw + ' (not read)' : 'status not written', date: r.asOf ? 'as of ' + r.asOf + (r.dOk ? '' : ' (not read)') : 'no date'});
    const conText = k => [k.type, k.text].filter(Boolean).join(': ') || 'no type and no text';
    const need = [];
    for (const s of steps) { need.push(24 + widest(s.title, 13)); for (const k of s.constraints) need.push(24 + 12 + widest(conText(k), 11)); for (const r of s.work) { const t = cardText(r); need.push(24 + 18 + Math.max(widest(t.id, 12), widest(t.item, 12), widest(t.quantity, 11), widest(t.status, 11), widest(t.date, 11))); } }
    const colW = Math.max(190, ...need), cardW = colW - 24, textW = cardW - 18, innerW = colW - 36;
    const adjacent = handoffs.filter(h => h.to === h.from + 1), lanes = handoffs.map((h, i) => ({h, i})).filter(({h}) => h.to !== h.from + 1).sort((a, b) => Math.abs(a.h.to - a.h.from) - Math.abs(b.h.to - b.h.from) || a.i - b.i).map(o => o.h);
    const gap = Math.max(72, ...adjacent.map(h => whole(String(h.count), 12) + 16)), L = lanes.length, left = 32, top = 64, y0 = top + 28 + 16, yS = y0 + (L ? 22 * L + 8 : 0);
    const out = {c, dark, steps, handoffs, sums, total, wip, caption, colW, gap, adjacent, lanes, yS, left, top, y0, L, wrap, estimate, whole, widest, cardText, conText};
    if (!steps.length) return out;
    const tl = steps.map(s => wrap(s.title, colW - 24, 13)), hh = Math.max(40, 12 + 17 * Math.max(...tl.map(l => l.length)));
    const cl = steps.map(s => s.constraints.map(k => wrap(conText(k), innerW, 11))), ch = cl.map(ls => ls.length ? 12 + ls.reduce((a, l) => a + 14 * l.length, 0) + 2 * (ls.length - 1) : 0), band = Math.max(...ch);
    const cards = steps.map(s => s.work.map(r => { const t = cardText(r), a = wrap(t.id, textW, 12), b = wrap(t.item, textW, 12), q = wrap(t.quantity, textW, 11), d = wrap(t.status, textW, 11), e = wrap(t.date, textW, 11); return {r, a, b, q, d, e, h: 12 + 15 * (a.length + b.length) + 4 + 14 * (q.length + d.length + e.length)}; }));
    const ph = cards.map(cs => cs.reduce((a, k) => a + k.h, 0) + 8 * Math.max(0, cs.length - 1)), yCards = yS + hh + 8 + (band ? band + 8 : 0), colH = yCards - yS + Math.max(...ph) + 12;
    Object.assign(out, {tl, hh, cl, ch, band, cards, yCards, colH, cardW, textW, innerW});
    out.colX = i => left + i * (colW + gap); out.rowW = steps.length * colW + (steps.length - 1) * gap;
    // Section 6: the table.
    const heads = [...STATUSES, 'Total', 'WIP', 'Handed in', 'Handed out'], handed = handoffs.reduce((a, h) => a + h.count, 0);
    const rows = [...steps.map(s => ({name: s.title, cells: [...s.counts, s.total, s.wip, s.in, s.out], heavy: false})), {name: 'All steps', cells: [...sums, total, wip, handed, handed], heavy: true}];
    const nameW = Math.max(120, 12 + Math.max(...rows.map(r => widest(r.name, 12)), widest('Step', 11))), nw = Math.max(56, 12 + Math.max(...heads.map(t => widest(t, 11)), ...rows.flatMap(r => r.cells.map(v => whole(String(v), 12))))), tw = nameW + nw * heads.length;
    const hl = heads.map(t => wrap(t, nw - 12, 11)), hT = Math.max(24, 12 + 14 * Math.max(...hl.map(l => l.length))), yT = yS + colH + 24;
    let y = yT + 15 + 6 + hT; const rowItems = rows.map(r => { const lines = wrap(r.name, nameW - 12, 12), h = Math.max(28, 12 + 15 * lines.length), item = {...r, lines, y, h}; y += h; return item; });
    Object.assign(out, {heads, rows: rowItems, nameW, nw, tw, hl, hT, yT, tableEnd: y});
    return out;
}
const near = (a, b) => Math.abs(a - b) < .6;
const items = scene => scene.items.slice(1);
const textsOf = item => item.primitives.filter(p => p.kind === 'text').flatMap(p => p.runs);
const itemAt = (scene, x, y, w, h) => items(scene).find(i => near(i.bounds.x, x) && near(i.bounds.y, y) && near(i.bounds.width, w) && near(i.bounds.height, h));
function checkCase(slug) {
    const m = model(slug), scene = load(slug);
    if (!m.steps.length) { assert.ok(items(scene).some(i => textsOf(i).some(r => r.text === m.caption)), `${slug}: caption`); return m; }
    assert.ok(items(scene).some(i => textsOf(i).some(r => r.text === m.caption)), `${slug}: caption ${m.caption}`);
    m.steps.forEach((s, i) => {
        const x = m.colX(i), item = itemAt(scene, x, m.yS, m.colW, m.colH);
        assert.ok(item, `${slug}: the column of ${s.title}`);
        assert.deepEqual(textsOf(item).filter(r => near(r.x, x + 12) && r.y < m.yS + m.hh).map(r => [r.text, r.y].join('|')), m.tl[i].map((l, k) => [l, m.yS + 6 + 13 + 17 * k].join('|')), `${slug}: the title of ${s.title}`);
        let cy = m.yS + m.hh + 8 + 6; const lines = [];
        m.cl[i].forEach(ls => { ls.forEach((l, k) => lines.push([l, cy + 11 + 14 * k].join('|'))); cy += 14 * ls.length + 2; });
        assert.deepEqual(textsOf(item).filter(r => r.y > m.yS + m.hh).map(r => [r.text, r.y].join('|')), lines, `${slug}: the constraints of ${s.title}`);
        let y = m.yCards;
        m.cards[i].forEach((k, n) => {
            const card = itemAt(scene, x + 12, y, m.cardW, k.h); assert.ok(card, `${slug}: the card ${k.r.id || n} of ${s.title}`);
            let ty = y + 6; const expected = [];
            for (const l of k.a) { expected.push([l, x + 24, ty + 12].join('|')); ty += 15; }
            for (const l of k.b) { expected.push([l, x + 24, ty + 12].join('|')); ty += 15; }
            ty += 4; for (const l of [...k.q, ...k.d, ...k.e]) { expected.push([l, x + 24, ty + 11].join('|')); ty += 14; }
            assert.deepEqual(textsOf(card).map(r => [r.text, r.x, r.y].join('|')), expected, `${slug}: the text of the card ${k.r.id || n}`);
            const fill = card.primitives.find(p => p.paint?.fill)?.paint.fill;
            const palette = m.dark ? {planned: '#16233a', 'in-progress': '#1e3a5f', blocked: '#5b1f1f', done: '#1a3d2b'} : {planned: '#e2e8f0', 'in-progress': '#dbeafe', blocked: '#fee2e2', done: '#dcfce7'};
            assert.equal(fill, palette[k.r.status] ?? (m.dark ? '#394b63' : '#ffffff'), `${slug}: the fill of the card ${k.r.id || n}`);
            y += k.h + 8;
        });
    });
    for (const h of m.adjacent) {
        const y = m.yS + m.hh / 2, x0 = m.colX(h.from) + m.colW, x1 = m.colX(h.to), item = itemAt(scene, x0, y - 9, x1 - x0, 18);
        assert.ok(item, `${slug}: the arrow ${h.from} to ${h.to}`); assert.deepEqual(textsOf(item).map(r => [r.text, (x0 + x1) / 2, y - 14 + 4].join('|')), [[String(h.count), (x0 + x1) / 2, y - 10].join('|')], `${slug}: the count of the arrow`);
    }
    m.lanes.forEach((h, k) => {
        const ly = m.yS - 19 - 22 * k, off = 10 * (k - (m.L - 1) / 2), sx = m.colX(h.from) + m.colW / 2 + off, ex = m.colX(h.to) + m.colW / 2 + off;
        const item = itemAt(scene, Math.min(sx, ex), ly - 9, Math.abs(ex - sx), m.yS - ly + 9); assert.ok(item, `${slug}: the bracket ${h.from} to ${h.to}`);
        assert.deepEqual(textsOf(item).map(r => [r.text, r.x, r.y].join('|')), [[String(h.count), (sx + ex) / 2, ly + 4].join('|')], `${slug}: the count of the bracket`);
        assert.ok(item.primitives.some(p => p.kind === 'path' && p.d === `M${sx},${m.yS}V${ly}H${ex}V${m.yS - 10}`), `${slug}: the path of the bracket`);
    });
    const head = itemAt(scene, m.left, m.yT + 21, m.tw, m.hT); assert.ok(head, `${slug}: the head of the table`);
    m.heads.forEach((t, c) => assert.deepEqual(textsOf(head).filter(r => near(r.x, m.left + m.nameW + m.nw * c + m.nw / 2)).map(r => r.text), m.hl[c], `${slug}: heading ${t}`));
    for (const r of m.rows) {
        const item = itemAt(scene, m.left, r.y, m.tw, r.h); assert.ok(item, `${slug}: the table row ${r.name}`);
        assert.deepEqual(textsOf(item).filter(t => near(t.x, m.left + 6)).map(t => t.text), r.lines, `${slug}: the name ${r.name}`);
        r.cells.forEach((v, c) => assert.deepEqual(textsOf(item).filter(t => near(t.x, m.left + m.nameW + m.nw * c + m.nw / 2)).map(t => [t.text, t.y].join('|')), [[String(v), r.y + r.h / 2 + 4].join('|')], `${slug}: ${r.name} column ${m.heads[c]}`));
    }
    const wipText = `Work in progress: ${m.wip} (${m.sums[1]} in-progress + ${m.sums[2]} blocked)`;
    assert.ok(items(scene).some(i => textsOf(i).some(r => r.text === wipText && near(r.x, m.left) && near(r.y, m.tableEnd + 8 + 12))), `${slug}: the work in progress line: ${wipText}`);
    return m;
}
test('the worked example of the chapter: three steps, nine records, counts by status, work in progress and handoffs', () => {
    const m = checkCase('production-worked'), by = name => m.steps.find(s => s.title === name);
    assert.equal(m.caption, '3 steps, 9 work records, 3 handoffs');
    assert.deepEqual(by('Cutting').counts, [0, 1, 0, 2]); assert.equal(by('Cutting').wip, 1); assert.equal(by('Cutting').total, 3);
    assert.deepEqual(by('Assembly').counts, [1, 1, 2, 0]); assert.equal(by('Assembly').wip, 3);
    assert.deepEqual(by('Packing').counts, [2, 0, 0, 0]); assert.equal(by('Packing').wip, 0);
    assert.deepEqual(m.sums, [3, 2, 2, 2]); assert.equal(m.total, 9); assert.equal(m.wip, 4);
    assert.deepEqual([by('Cutting').in, by('Cutting').out, by('Assembly').in, by('Assembly').out, by('Packing').in, by('Packing').out], [3, 30, 30, 12, 12, 3]);
    assert.equal(m.colW, 190); assert.equal(m.gap, 72); assert.equal(m.L, 1);
});
test('a full plan, one step, empty steps and every status', () => { for (const slug of ['production-full', 'production-one-step', 'production-no-work', 'production-statuses']) checkCase(slug); });
test('handoffs that are not between neighbours, a count of 0, a large count', () => {
    const m = checkCase('production-skip'); assert.equal(m.L, 3); assert.deepEqual(m.lanes.map(h => [h.from, h.to]), [[0, 2], [2, 0], [3, 0]], 'shorter spans first, then the order written');
    const z = checkCase('production-zero'); assert.equal(z.gap, whole('1234567', 12) + 16);
    checkCase('production-quantities');
});
test('notes, long names, the empty plan, the note element, the large plan and the night theme', () => {
    for (const slug of ['production-notes', 'production-long', 'production-empty', 'production-notes-element', 'production-grid', 'production-dark']) checkCase(slug);
    const g = model('production-grid'); assert.equal(g.steps.length, 8); assert.equal(g.L, 4); assert.ok(g.steps.some(s => s.work.length >= 5));
});
test('what is wrong is drawn or left out as the chapter says', () => {
    for (const slug of ['production-step-kind', 'production-step-duplicate', 'production-kind-inside', 'production-kind-missing', 'production-kind-handoff', 'production-constraint-type', 'production-constraint-missing', 'production-work-status', 'production-work-missing', 'production-work-quantity', 'production-work-date', 'production-work-duplicate', 'production-handoff-unknown', 'production-handoff-same', 'production-handoff-count', 'production-handoff-twice', 'production-handoff-missing', 'production-outside']) checkCase(slug);
    const d = model('production-step-duplicate'); assert.deepEqual(d.steps.map(s => s.title), ['Cutting', 'Assembly']);
    const w = model('production-work-status'); assert.deepEqual(w.steps[0].counts, [0, 0, 0, 1]); assert.equal(w.steps[0].work.length, 2);
    const t = model('production-work-duplicate'); assert.deepEqual(t.sums, [1, 0, 0, 0]); assert.equal(t.total, 1);
    const q = model('production-work-quantity'); assert.equal(q.steps[0].work[0].quantity, '-4'); assert.deepEqual(q.sums, [1, 0, 0, 1]);
    const h = model('production-handoff-twice'); assert.deepEqual(h.handoffs.map(x => [x.from, x.to, x.count]), [[0, 1, 5], [1, 0, 1]]);
    const c = model('production-handoff-count'); assert.equal(c.handoffs.length, 0);
});
test('cards take the status fills of the chapter under a light theme and the deep ones under a dark theme', () => {
    const fillsOf = slug => new Set(items(load(slug)).flatMap(i => i.primitives.filter(p => p.kind === 'path' && p.paint?.fill).map(p => p.paint.fill)));
    const light = fillsOf('production-full'), dark = fillsOf('production-dark');
    for (const f of ['#e2e8f0', '#dbeafe', '#fee2e2', '#dcfce7', '#ffffff']) assert.ok(light.has(f), 'light: ' + f);
    for (const f of ['#16233a', '#1e3a5f', '#5b1f1f', '#1a3d2b']) assert.ok(dark.has(f), 'dark: ' + f);
    for (const f of ['#e2e8f0', '#dbeafe', '#fee2e2', '#dcfce7']) assert.ok(!dark.has(f), 'dark: no light status fill is left under the dark theme: ' + f);
});
