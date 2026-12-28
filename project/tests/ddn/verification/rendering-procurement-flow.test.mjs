import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';

// Recomputes the worked example and other cases of standard/presentation/rendering-procurement-flow.md. The model is written from the chapter, not from the code or from the shared module: it reads the numbers as hundredths, works out the
// weighted scores with BigInt (section 3), sizes the five columns (section 4), the caption and the headings (section 5), the cards (section 6), the matrix (section 7), the order chips (section 8) and the lists (section 9),
// then looks for every rectangle-shaped cell, text and fill of the model in the committed scene of the case. The inputs are the conformance cases themselves (tooling/website/conformance-cases.mjs).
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
const same = t => String(t ?? '').trim().toLowerCase().replace(/\s+/g, ' ');
// Section 3: a number reads as whole hundredths (BigInt here); the weighted score is the rounded quotient of two sums.
const hundredths = v => { const s = typeof v === 'number' ? String(v) : typeof v === 'string' ? v.trim() : ''; const m = /^(\d{1,4})(?:\.(\d{1,2}))?$/.exec(s); if (!m) return undefined; const h = BigInt(m[1]) * 100n + BigInt((m[2] ?? '').padEnd(2, '0')); return h <= 100000n ? h : undefined; };
const shown = h => { const w = h / 100n, f = h % 100n; return f === 0n ? String(w) : `${w}.${String(f).padStart(2, '0').replace(/0$/, '')}`; };
const fixed = h => `${h / 100n}.${String(h % 100n).padStart(2, '0')}`;
const STATUSES = ['planned', 'requested', 'ordered', 'shipped', 'received', 'closed', 'cancelled'], STEP = {planned: 0, requested: 20, ordered: 40, shipped: 60, received: 80, closed: 100};
const RAMP = {light: [[200, 224, 242], [102, 163, 210]], dark: [[10, 36, 60], [42, 110, 163]]};
const shade = (percent, theme) => '#' + RAMP[theme][0].map((v, i) => Math.round(v + (RAMP[theme][1][i] - v) * percent / 100).toString(16).padStart(2, '0')).join('');
const realDate = t => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(t ?? '').trim()); if (!m) return false; const y = +m[1], mo = +m[2], d = +m[3]; const days = [31, (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0 ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]; return mo >= 1 && mo <= 12 && d >= 1 && d <= days[mo - 1]; };
// The night theme draws a white surface as this colour (measured in the committed scene of procurement-dark): a chip with no stage is the theme's surface, never a shade of the ramp.
const NIGHT_WHITE = '#394b63';
const HEADINGS = ['Need', 'Sourcing plan', 'Alternatives and evaluation', 'Supplier handoff', 'Order status'];
const FORMULA = 'Weighted score: the sum of weight x score divided by the sum of the weights, to two decimals; n/a when a weight or a score is missing or not read. No alternative is ranked or chosen.';
export function model(slug) {
    const c = cases.find(x => x.slug === slug), dark = c.view?.style?.theme === 'night', theme = dark ? 'dark' : 'light';
    const byId = new Map(c.elements.map(e => [e.id, e])), X = e => e?.def?.metadata?.x_procurement ?? {};
    const handoffs = c.elements.filter(e => e.role === 'container');
    const inside = new Set([...handoffs, ...c.elements.filter(e => e.role === 'object')].flatMap(h => (h.def?.members ?? []).map(m => m.id.replace('conf::', ''))));
    const ofKind = k => c.elements.filter(e => e.role === 'object' && X(e).kind === k && !inside.has(e.id));
    const needs = ofKind('need'), plans = ofKind('plan'), alts = ofKind('alternative'), crits = ofKind('criterion');
    const altIds = alts.map(a => same(a.title)), nAlt = alts.length;
    const critRows = crits.map(e => {
        const w = hundredths(X(e).weight), raw = X(e).weight;
        const weightText = raw === undefined || raw === '' ? '' : w === undefined ? 'not read' : shown(w);
        const scores = alts.map(() => ({value: undefined, text: ''})), given = new Set();
        for (const part of String(X(e).scores ?? '').split(',')) {
            const cut = part.indexOf('='); if (cut < 0) continue;
            const i = altIds.indexOf(same(part.slice(0, cut))); if (i < 0 || given.has(i)) continue; given.add(i);
            const v = hundredths(part.slice(cut + 1)); scores[i] = v === undefined ? {value: undefined, text: 'not read'} : {value: v, text: shown(v)};
        }
        return {title: (e.title ?? '').trim(), w, weightText, scores};
    });
    const allWeights = critRows.length > 0 && critRows.every(r => r.w !== undefined), D = allWeights ? critRows.reduce((a, r) => a + r.w, 0n) : undefined;
    const weighted = alts.map((_, i) => { if (!allWeights || D === 0n || critRows.some(r => r.scores[i].value === undefined)) return 'n/a'; const N = critRows.reduce((a, r) => a + r.w * r.scores[i].value, 0n); return fixed((2n * N + D) / (2n * D)); });
    const total = D === undefined ? 'n/a' : shown(D);
    const hand = handoffs.map(h => {
        const orders = (h.def?.members ?? []).map(m => byId.get(m.id.replace('conf::', ''))).filter(o => o && X(o).kind === 'order').map(o => {
            const x = X(o), st = typeof x.status === 'string' ? x.status.trim() : '';
            const statusText = x.status === undefined || st === '' ? 'status not written' : STATUSES.includes(st) ? st : `status not read: ${st}`;
            const date = typeof x.as_of === 'string' ? x.as_of.trim() : '';
            const dateText = x.as_of === undefined || date === '' ? 'date not written' : realDate(date) ? `as of ${date}` : `date not read: ${date}`;
            return {title: (o.title ?? '').trim() || '(no title)', line: `${statusText}, ${dateText}`, status: STATUSES.includes(st) ? st : undefined};
        });
        const alt = typeof X(h).alternative === 'string' ? X(h).alternative.trim() : '';
        return {title: (h.title ?? '').trim() || '(no title)', line: alt ? `Follows: ${alt}` : 'alternative not written', orders};
    });
    const orders = hand.flatMap(h => h.orders);
    const planRows = plans.map(p => { const n = typeof X(p).need === 'string' ? X(p).need.trim() : ''; return {title: (p.title ?? '').trim() || '(no title)', line: n ? `For need: ${n}` : 'need not written'}; });
    const needRows = needs.map(n => ({title: (n.title ?? '').trim() || '(no title)', line: ''}));
    const caption = `${plural(needs.length, 'need', 'needs')}, ${plural(nAlt, 'alternative', 'alternatives')}, ${plural(crits.length, 'criterion', 'criteria')}, ${plural(orders.length, 'order', 'orders')}`;
    // Section 7: the matrix sizes.
    const drawMatrix = crits.length > 0 || nAlt > 0, altTitles = alts.map(a => (a.title ?? '').trim() || '(no title)');
    const critW = Math.max(110, 12 + Math.max(widest('Criterion', 12), widest('Weighted score', 12), ...critRows.map(r => widest(r.title, 12))));
    const weightW = Math.max(60, 12 + Math.max(widest('Weight', 12), ...critRows.map(r => whole(r.weightText, 12)), whole(total, 12)));
    const altW = Math.max(76, 12 + Math.max(0, ...altTitles.map(t => widest(t, 12)), ...critRows.flatMap(r => r.scores.map(s => whole(s.text, 12))), ...weighted.map(t => whole(t, 12))));
    const matrixW = critW + weightW + altW * nAlt;
    // Section 4: the columns.
    const widths = [Math.max(150, 12 + Math.max(0, ...needRows.map(n => widest(n.title, 13)))), Math.max(150, 12 + Math.max(0, ...planRows.map(p => Math.max(widest(p.title, 13), widest(p.line, 11))))),
        Math.max(240, drawMatrix ? matrixW : 0), Math.max(150, 12 + Math.max(0, ...hand.map(h => Math.max(widest(h.title, 13), widest(h.line, 11))))),
        Math.max(190, 12 + Math.max(0, ...hand.map(h => widest(h.title, 11)), ...orders.map(o => Math.max(widest(o.title, 12), widest(o.line, 11)))))];
    const colX = []; widths.reduce((x, w) => { colX.push(x); return x + w + 36; }, 32);
    const wide = colX[4] + widths[4] - 32;
    const headLines = HEADINGS.map((h, k) => wrap(h, widths[k] - 12, 13)), headH = 12 + 17 * Math.max(...headLines.map(l => l.length));
    const y0 = 108, bodyTop = y0 + headH + 12;
    // Section 6: the cards.
    const cardsOf = (k, rows) => { let y = bodyTop; const out = rows.map(r => { const tl = wrap(r.title, widths[k] - 12, 13), sl = r.line ? wrap(r.line, widths[k] - 12, 11) : [], h = Math.max(32, 12 + 17 * tl.length + 14 * sl.length), card = {...r, tl, sl, y, h}; y += h + 8; return card; }); return {cards: out, bottom: y}; };
    const needCol = cardsOf(0, needRows), planCol = cardsOf(1, planRows), handCol = cardsOf(3, hand);
    // Section 8: the orders.
    let oy = bodyTop; const groups = hand.map(h => {
        const gl = wrap(h.title, widths[4] - 12, 11), g = {title: h.title, gl, y: oy, h: 14 * gl.length + 4, chips: []}; oy += g.h;
        for (const o of h.orders) { const tl = wrap(o.title, widths[4] - 12, 12), sl = wrap(o.line, widths[4] - 12, 11), ch = Math.max(36, 12 + 15 * tl.length + 14 * sl.length); g.chips.push({...o, tl, sl, y: oy, h: ch, fill: o.status === undefined || o.status === 'cancelled' ? (dark ? NIGHT_WHITE : '#ffffff') : shade(STEP[o.status], theme)}); oy += ch + 6; }
        oy += 6; return g;
    });
    // Section 7: the matrix rows.
    let my = bodyTop; const altHead = altTitles.map(t => wrap(t, altW - 12, 12)), hh = Math.max(28, 12 + 15 * Math.max(1, ...altHead.map(l => l.length)));
    const head = {y: my, h: hh}; my += hh;
    const rows = critRows.map(r => { const tl = wrap(r.title || '(no title)', critW - 12, 12), rh = Math.max(28, 12 + 15 * tl.length), row = {...r, tl, y: my, h: rh}; my += rh; return row; });
    const weightedRow = critRows.length ? {y: my, h: 32} : undefined; if (weightedRow) my += 32;
    let formula; if (weightedRow) { const fl = wrap(FORMULA, widths[2] - 12, 11); formula = {lines: fl, y: my + 6, h: 14 * fl.length + 8}; my += 6 + formula.h; }
    const matrixBottom = drawMatrix ? my : bodyTop;
    // Section 9: the notes list.
    const noteOf = (k, e) => { const n = typeof X(e).note === 'string' ? X(e).note.trim() : ''; return n ? `${k} ${(e.title ?? '').trim() || '(no title)'}: ${n}` : undefined; };
    const notes = [...needs.map(e => noteOf('Need', e)), ...plans.map(e => noteOf('Plan', e)), ...alts.map(e => noteOf('Alternative', e)), ...crits.map(e => noteOf('Criterion', e)), ...handoffs.flatMap(h => [noteOf('Handoff', h), ...(h.def?.members ?? []).map(m => byId.get(m.id.replace('conf::', ''))).filter(o => o && X(o).kind === 'order').map(o => noteOf('Order', o))])].filter(Boolean);
    const ly = Math.max(needCol.bottom, planCol.bottom, handCol.bottom, oy, matrixBottom) + 16;
    return {caption, widths, colX, wide, headLines, headH, y0, bodyTop, needCol, planCol, handCol, groups, drawMatrix, critW, weightW, altW, matrixW, altHead, altTitles, head, rows, weightedRow, formula, weighted, total, notes, ly, dark, theme, nAlt};
}
const near = (a, b) => Math.abs(a - b) < .6;
const items = scene => scene.items.slice(1);
const textsOf = item => item.primitives.filter(p => p.kind === 'text').flatMap(p => p.runs);
const fillsOf = item => item.primitives.filter(p => p.paint?.fill !== undefined).map(p => p.paint.fill);
const find = (scene, x, y, w, h, pred = () => true) => items(scene).find(i => near(i.bounds.x, x) && near(i.bounds.y, y) && near(i.bounds.width, w) && near(i.bounds.height, h) && pred(i));
const hasText = (item, text, x, y) => textsOf(item).some(r => r.text === text && near(r.x, x) && near(r.y, y));
function checkCase(slug) {
    const m = model(slug), scene = load(slug);
    assert.ok(items(scene).some(i => textsOf(i).some(r => r.text === m.caption)), `caption ${m.caption}`);
    // the headings and the arrows between them
    HEADINGS.forEach((h, k) => {
        const item = find(scene, m.colX[k], m.y0, m.widths[k], m.headH); assert.ok(item, `${slug}: heading ${h}`);
        m.headLines[k].forEach((l, j) => assert.ok(hasText(item, l, m.colX[k] + 6, m.y0 + 6 + 13 + 17 * j), `${slug}: heading text ${l}`));
        if (k < 4) { const ax = m.colX[k] + m.widths[k] + 8, bx = m.colX[k] + m.widths[k] + 36 - 8, my = m.y0 + m.headH / 2; assert.ok(find(scene, ax, my - 4, bx - ax, 8), `${slug}: arrow after ${h}`); }
    });
    // the cards of the three card columns
    for (const [k, col] of [[0, m.needCol], [1, m.planCol], [3, m.handCol]]) for (const card of col.cards) {
        const item = find(scene, m.colX[k], card.y, m.widths[k], card.h); assert.ok(item, `${slug}: card ${card.title}`);
        card.tl.forEach((l, j) => assert.ok(hasText(item, l, m.colX[k] + 6, card.y + 6 + 13 + 17 * j), `${slug}: card title ${l}`));
        card.sl.forEach((l, j) => assert.ok(hasText(item, l, m.colX[k] + 6, card.y + 6 + 17 * card.tl.length + 11 + 14 * j), `${slug}: card line ${l}`));
    }
    // the order groups and chips: the fill is the stage on the ramp (white for cancelled and for an unread status)
    for (const g of m.groups) {
        const gi = find(scene, m.colX[4], g.y, m.widths[4], g.h); assert.ok(gi, `${slug}: group ${g.title}`);
        g.gl.forEach((l, j) => assert.ok(hasText(gi, l, m.colX[4] + 6, g.y + 11 + 14 * j), `${slug}: group text ${l}`));
        for (const o of g.chips) {
            const item = find(scene, m.colX[4], o.y, m.widths[4], o.h); assert.ok(item, `${slug}: chip ${o.title}`);
            assert.equal(fillsOf(item)[0], o.fill, `${slug}: fill of ${o.title}`);
            o.tl.forEach((l, j) => assert.ok(hasText(item, l, m.colX[4] + 6, o.y + 6 + 12 + 15 * j), `${slug}: chip title ${l}`));
            o.sl.forEach((l, j) => assert.ok(hasText(item, l, m.colX[4] + 6, o.y + 6 + 15 * o.tl.length + 11 + 14 * j), `${slug}: chip line ${l}`));
            if (o.status === 'cancelled') assert.ok(JSON.stringify(item.primitives).includes('4 3'), `${slug}: cancelled is dashed`);
        }
    }
    if (m.drawMatrix) {
        const mx = m.colX[2], altX = i => mx + m.critW + m.weightW + m.altW * i;
        const head = find(scene, mx, m.head.y, m.matrixW, m.head.h); assert.ok(head, `${slug}: matrix heading`);
        assert.ok(hasText(head, 'Criterion', mx + 6, m.head.y + 6 + 12) && hasText(head, 'Weight', mx + m.critW + m.weightW / 2, m.head.y + 18), `${slug}: heading words`);
        m.altHead.forEach((lines, i) => lines.forEach((l, j) => assert.ok(hasText(head, l, altX(i) + m.altW / 2, m.head.y + 18 + 15 * j), `${slug}: alternative ${l}`)));
        for (const r of m.rows) {
            const item = find(scene, mx, r.y, m.matrixW, r.h); assert.ok(item, `${slug}: row ${r.title}`);
            r.tl.forEach((l, j) => assert.ok(hasText(item, l, mx + 6, r.y + 6 + 12 + 15 * j), `${slug}: criterion ${l}`));
            const base = r.y + r.h / 2 + 4;
            if (r.weightText) assert.ok(hasText(item, r.weightText, mx + m.critW + m.weightW / 2, base), `${slug}: weight of ${r.title}`);
            r.scores.forEach((s, i) => { const there = textsOf(item).filter(t => near(t.x, altX(i) + m.altW / 2)); if (s.text) assert.ok(there.some(t => t.text === s.text && near(t.y, base)), `${slug}: score ${s.text} of ${r.title}`); else assert.equal(there.length, 0, `${slug}: a blank cell is blank`); });
        }
        if (m.weightedRow) {
            const item = find(scene, mx, m.weightedRow.y, m.matrixW, m.weightedRow.h); assert.ok(item, `${slug}: weighted row`);
            const base = m.weightedRow.y + 20;
            assert.ok(hasText(item, 'Weighted score', mx + 6, base) && hasText(item, m.total, mx + m.critW + m.weightW / 2, base), `${slug}: total of the weights ${m.total}`);
            m.weighted.forEach((w, i) => assert.ok(hasText(item, w, altX(i) + m.altW / 2, base), `${slug}: weighted score ${w} of alternative ${i + 1}`));
            // no winner: every alternative column is drawn the same way (the same fill and the same type in the same row)
            const fills = new Set(), weights = new Set();
            for (let i = 0; i < m.nAlt; i++) { const t = textsOf(item).find(r => near(r.x, altX(i) + m.altW / 2)); weights.add(t.style['font-weight'] + '/' + t.style['font-size'] + '/' + t.style.fill); }
            item.primitives.filter(p => p.paint?.fill && p.kind !== 'text').forEach((p, k) => { if (k >= 2) fills.add(p.paint.fill + '/' + p.paint.stroke + '/' + p.paint['stroke-width']); });
            assert.equal(fills.size, m.nAlt ? 1 : 0, `${slug}: one look for every alternative cell`); assert.ok(weights.size <= 1, `${slug}: one type for every weighted score`);
            assert.ok(find(scene, mx, m.formula.y, m.widths[2], m.formula.h), `${slug}: formula`);
        }
    }
    if (m.notes.length) {
        const item = items(scene).find(i => textsOf(i).some(r => r.text === 'Notes' && near(r.x, 32) && near(r.y, m.ly + 15))); assert.ok(item, `${slug}: notes heading`);
        const lines = m.notes.flatMap(n => wrap(n, m.wide - 24, 11)); let yy = m.ly + 15 + 6;
        for (const n of m.notes) { const l = wrap(n, m.wide - 24, 11); l.forEach((t, k) => assert.ok(hasText(item, t, 44, yy + 11 + 14 * k), `${slug}: note line ${t}`)); yy += 14 * l.length + 2; }
        assert.ok(lines.length >= m.notes.length);
    }
}
test('the worked example of the chapter: weights 5, 3 and 2 give 3.90, 3.50 and 3.30 with a total weight of 10', () => {
    const m = model('procurement-worked');
    assert.deepEqual(m.weighted, ['3.90', '3.50', '3.30']); assert.equal(m.total, '10');
    assert.equal(m.caption, '1 need, 3 alternatives, 3 criteria, 0 orders');
    checkCase('procurement-worked');
});
test('rounding: a half rounds up (3.015 is 3.02, 2.125 is 2.13, 366.67 hundredths is 3.67)', () => {
    assert.deepEqual(model('procurement-rounding').weighted, ['3.02', '2.13']);
    assert.deepEqual(model('procurement-rounding-two').weighted, ['3.67', '3.50']);
    checkCase('procurement-rounding'); checkCase('procurement-rounding-two');
});
test('the full flow: four criteria, seven orders in three handoffs, the weighted scores 3.73, 3.64 and 3.09', () => {
    const m = model('procurement-full');
    assert.equal(m.caption, '3 needs, 3 alternatives, 4 criteria, 7 orders'); assert.deepEqual(m.weighted, ['3.73', '3.64', '3.09']); assert.equal(m.total, '11');
    checkCase('procurement-full');
});
test('no winner and no ranking: the alternatives stay in the order written and every column looks the same', () => {
    const m = model('procurement-tie');
    assert.deepEqual(m.altTitles, ['Tied first', 'Tied second', 'Higher last']); assert.deepEqual(m.weighted, ['3.00', '3.00', '4.00']);
    checkCase('procurement-tie');
    const drawn = items(load('procurement-tie')).flatMap(textsOf).map(r => r.text).join('\n').replace('No alternative is ranked or chosen.', '');
    for (const word of ['winner', 'best', 'highest', 'lowest', 'recommended', 'top', 'first choice']) assert.ok(!new RegExp(`\\b${word}\\b`, 'i').test(drawn), `no drawn text says ${word}`);
});
test('n/a rules: a missing score, a missing or unread weight, weights of 0, no criteria, no alternatives', () => {
    assert.equal(model('procurement-score-missing').weighted[2], 'n/a'); assert.notEqual(model('procurement-score-missing').weighted[0], 'n/a');
    assert.deepEqual(model('procurement-weight-missing').weighted, ['n/a', 'n/a', 'n/a']); assert.equal(model('procurement-weight-missing').total, 'n/a');
    assert.deepEqual(model('procurement-weight-bad').weighted, ['n/a', 'n/a', 'n/a']);
    assert.deepEqual(model('procurement-weight-zero').weighted, ['n/a', 'n/a', 'n/a']); assert.equal(model('procurement-weight-zero').total, '0');
    assert.deepEqual(model('procurement-score-none').weighted, ['n/a', 'n/a', 'n/a']);
    for (const slug of ['procurement-score-missing', 'procurement-score-none', 'procurement-weight-missing', 'procurement-weight-bad', 'procurement-weight-zero', 'procurement-no-alternatives', 'procurement-no-criteria', 'procurement-weight-limit', 'procurement-score-bad', 'procurement-score-comma']) checkCase(slug);
});
test('other cases draw what the chapter says: statuses, dates, links, duplicates, notes, long names, decimals, the large case and the dark one', () => {
    for (const slug of ['procurement-statuses', 'procurement-decimal-weights', 'procurement-minimal', 'procurement-kind-unknown', 'procurement-kind-missing', 'procurement-outside-order', 'procurement-outside-need', 'procurement-handoff-in-handoff', 'procurement-object-in-object', 'procurement-title-missing', 'procurement-duplicate', 'procurement-link-need', 'procurement-link-alternative', 'procurement-status-bad', 'procurement-asof-bad', 'procurement-asof-leap', 'procurement-handoff-empty', 'procurement-empty', 'procurement-notes', 'procurement-notes-element', 'procurement-long', 'procurement-grid', 'procurement-dark']) checkCase(slug);
});
test('the dark theme uses the dark ramp for the chips and the chips of one stage are one colour', () => {
    const m = model('procurement-dark'), fills = m.groups.flatMap(g => g.chips).map(c => c.fill);
    assert.ok(fills.includes(shade(40, 'dark')) && fills.includes(NIGHT_WHITE)); assert.notEqual(shade(40, 'dark'), shade(40, 'light'));
    assert.equal(shade(0, 'light'), '#c8e0f2'); assert.equal(shade(100, 'light'), '#66a3d2'); assert.equal(shade(0, 'dark'), '#0a243c'); assert.equal(shade(100, 'dark'), '#2a6ea3');
});
test('the columns do not overlap in the large case', () => {
    const m = model('procurement-grid'), scene = load('procurement-grid');
    for (let k = 0; k < 4; k++) assert.ok(m.colX[k] + m.widths[k] + 36 === m.colX[k + 1]);
    const boxes = items(scene).filter(i => [0, 1, 3, 4].some(k => near(i.bounds.x, m.colX[k]) && near(i.bounds.width, m.widths[k])) && i.bounds.height >= 30 && i.bounds.y > 130).map(i => i.bounds);
    assert.ok(boxes.length >= 30, 'boxes found: ' + boxes.length);
    for (let a = 0; a < boxes.length; a++) for (let b = a + 1; b < boxes.length; b++) { const p = boxes[a], q = boxes[b]; assert.ok(p.x + p.width <= q.x + .01 || q.x + q.width <= p.x + .01 || p.y + p.height <= q.y + .01 || q.y + q.height <= p.y + .01, `${a} overlaps ${b}`); }
});
