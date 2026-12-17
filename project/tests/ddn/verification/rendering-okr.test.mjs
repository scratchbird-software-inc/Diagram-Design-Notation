import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

// Recomputes the worked examples of standard/presentation/rendering-okr.md. The model is written from the chapter, not from the code: it takes the progress of every
// key result by the linear formula, sizes the boxes, places the band and the objectives, stacks the columns, then draws boxes, texts, links, the band and the caption by the
// chapter's numbers and compares them with the committed scenes. Primitives are compared in the picture's own coordinates.
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..');
const dir = path.join(root, 'standard/conformance/scenes');
const load = slug => JSON.parse(readFileSync(path.join(dir, readdirSync(dir).find(f => f.endsWith(`-${slug}.scene.json`))), 'utf8'));
const item = (scene, id) => scene.items.find(i => i.target === 'conf::' + id);
const near = (a, b, what) => assert.ok(Math.abs(a - b) < 0.011, `${what}: ${a} vs ${b}`);
const nums = d => d.match(/-?\d+(?:\.\d+)?/g).map(Number);
const sameNums = (d, expected, what) => { const got = nums(d); assert.equal(got.length, expected.length, `${what}: ${d}`); got.forEach((v, i) => near(v, expected[i], `${what} #${i}`)); };

// Section 2: the label estimate and wrapping.
const estimate = (text, size) => [...text].reduce((sum, ch) => sum + (/[^\u0000-ɏ]/u.test(ch) ? 1 : /[MW@#%]/.test(ch) ? .9 : /[il.,' :;]/.test(ch) ? .4 : .65) * size, 0) + 8;
function wrap(text, limit, size) {
    const lines = []; let current = '';
    for (const word of text.split(/\s+/).filter(Boolean)) { if (current && estimate(current + ' ' + word, size) > limit) { lines.push(current); current = word; } else current = current ? current + ' ' + word : word; }
    if (current) lines.push(current);
    return lines.length ? lines : [''];
}
// Sections 3 and 4: the progress formula, and the table of kinds.
const finite = v => typeof v === 'number' && Number.isFinite(v);
function progress(s, c, t) { if (!finite(s) || !finite(c) || !finite(t) || t === s) return undefined; const p = Math.round(Number(((c - s) / (t - s) * 100).toPrecision(12))); return p === 0 ? 0 : p; }
const PAD = 10, DETAIL = 11, DETAIL_LINE = 14, PITCH = 304;
const KINDS = {objective: {W: 256, size: 15, line: 19, min: 52, indent: 0}, result: {W: 232, size: 14, line: 18, min: 48, indent: 24}, initiative: {W: 208, size: 13, line: 17, min: 40, indent: 48}};
const roundedPath = (x, y, w, h, r) => `M${x + r},${y}H${x + w - r}Q${x + w},${y} ${x + w},${y + r}V${y + h - r}Q${x + w},${y + h} ${x + w - r},${y + h}H${x + r}Q${x},${y + h} ${x},${y + h - r}V${y + r}Q${x},${y} ${x + r},${y}Z`;
// `nodes`: {id, kind (as written, may be unknown or missing), title, owner, note, start, current, target, unit, status} in the order written; `links`: [from, to]; `period`: text or ''.
function model(nodes, links, period) {
    const placed = nodes.map(n => {
        const kind = ['objective', 'result', 'initiative'].includes(n.kind) ? n.kind : 'result', k = KINDS[kind], limit = k.W - 2 * PAD, isResult = kind === 'result';
        const [s, c, t] = ['start', 'current', 'target'].map(f => isResult && finite(n[f]) ? n[f] : undefined);
        const parts = [s !== undefined ? `start ${s}` : '', c !== undefined ? `now ${c}` : '', t !== undefined ? `target ${t}` : ''].filter(Boolean);
        const numbers = parts.length ? parts.join(', ') + (isResult && n.unit ? ' ' + n.unit : '') : '';
        const details = [n.owner ? `Owner: ${n.owner}` : '', numbers, kind === 'initiative' && n.status ? `Status: ${n.status}` : '', n.note ?? ''].filter(Boolean);
        const detailLines = details.flatMap(d => wrap(d, limit, DETAIL)), titleLines = wrap(n.title, limit, k.size);
        const prog = isResult ? progress(n.start, n.current, n.target) : undefined, progressText = prog === undefined ? '' : `Progress: ${prog}%`;
        return {...n, kind, titleLines, detailLines, prog, progressText, w: k.W, h: Math.max(k.min, PAD + k.line * titleLines.length + (detailLines.length ? 4 + DETAIL_LINE * detailLines.length : 0) + (progressText ? 4 + 16 : 0) + PAD)};
    });
    const byId = new Map(placed.map(p => [p.id, p])), objectives = placed.filter(p => p.kind === 'objective');
    // Section 5: the band and the objectives.
    const top = period ? 64 + 32 + 12 : 64;
    objectives.forEach((o, i) => { o.x = 32 + PITCH * i; o.y = top; });
    const rowHeight = objectives.length ? Math.max(...objectives.map(o => o.h)) : 0;
    // Section 7: the stacks.
    const parentOf = p => p.kind === 'objective' ? undefined : links.filter(([, b]) => b === p.id).map(([a]) => byId.get(a)).find(q => q && (q.kind === 'objective' || (q.kind === 'result' && p.kind === 'initiative')));
    const kids = q => placed.filter(p => parentOf(p) === q);
    const stack = (list, x, y0) => { let y = y0; for (const p of list) { p.x = x + KINDS[p.kind].indent; p.y = y; y += p.h + 14; } };
    for (const o of objectives) stack(kids(o).flatMap(c => c.kind === 'result' ? [c, ...kids(c)] : [c]), o.x, top + rowHeight + 28);
    const loose = placed.filter(p => p.x === undefined && !parentOf(p));
    stack(loose.flatMap(p => p.kind === 'result' ? [p, ...kids(p)] : [p]), 32 + PITCH * objectives.length, top);
    return {placed, byId, objectives, top, links};
}
function check(slug, nodes, links, period, caption) {
    const scene = load(slug), m = model(nodes, links, period);
    for (const p of m.placed) {
        const prims = item(scene, p.id).primitives, k = KINDS[p.kind];
        sameNums(prims[0].d, nums(roundedPath(p.x, p.y, p.w, p.h, 8)), slug + ' box ' + p.id);
        assert.equal(prims[0].paint.stroke, {objective: '#1d4ed8', result: '#64748b', initiative: '#15803d'}[p.kind]);
        // The night theme maps a pale fill to its dark equivalent (section 10); the places and strokes do not change.
        const light = {objective: '#eff6ff', result: '#ffffff', initiative: '#f0fdf4'}[p.kind];
        if (slug.endsWith('-dark')) assert.notEqual(prims[0].paint.fill, light); else assert.equal(prims[0].paint.fill, light);
        const want = [], words = prims.filter(q => q.kind === 'text').flatMap(q => q.runs);
        p.titleLines.forEach((l, i) => { if (l) want.push([l, p.x + PAD, p.y + PAD + k.size + k.line * i, k.size]); });
        let c = p.y + PAD + k.line * p.titleLines.length;
        p.detailLines.forEach((l, i) => want.push([l, p.x + PAD, c + 4 + DETAIL + DETAIL_LINE * i, DETAIL]));
        if (p.detailLines.length) c += 4 + DETAIL_LINE * p.detailLines.length;
        if (p.progressText) want.push([p.progressText, p.x + PAD, c + 4 + 12, 12]);
        assert.equal(words.length, want.length, slug + ' texts of ' + p.id);
        want.forEach((w, i) => { assert.equal(words[i].text, w[0]); near(words[i].x, w[1], w[0] + ' x'); near(words[i].y, w[2], w[0] + ' y'); assert.equal(words[i].style['font-size'], w[3]); });
        assert.equal(prims.slice(1).filter(q => q.kind !== 'text').length, 0, 'only the box and the texts on ' + p.id);
    }
    // Section 8: the links.
    m.links.forEach(([a, z], i) => {
        const A = m.byId.get(a), Z = m.byId.get(z), prims = item(scene, 'l' + (i + 1)).primitives;
        if ((A.kind === 'objective' && Z.kind !== 'objective') || (A.kind === 'result' && Z.kind === 'initiative')) sameNums(prims[0].d, [A.x + 12, A.y + A.h, Z.y + Z.h / 2, Z.x], slug + ' rail ' + (i + 1));
        else { sameNums(prims[0].d, [A.x + A.w / 2, A.y + A.h, Z.x + Z.w / 2, Z.y], slug + ' dashed ' + (i + 1)); assert.equal(prims[0].paint['stroke-dasharray'], '4 3'); assert.equal(prims[0].paint.stroke, '#b91c1c'); }
    });
    const left = Math.min(...m.placed.map(p => p.x)), right = Math.max(...m.placed.map(p => p.x + p.w)), bottom = Math.max(...m.placed.map(p => p.y + p.h));
    // Sections 5 and 9: the band.
    const bandText = `Review period: ${period}`, bandItem = scene.items.find(i => i.primitives.some(q => q.kind === 'text' && q.runs[0].text === bandText));
    if (period) {
        const band = bandItem.primitives, w = Math.max(right - left, Math.round(estimate(bandText, 14) * 100) / 100 + 24);
        sameNums(band[0].d, nums(roundedPath(left, 64, w, 32, 6)), 'band box'); if (!slug.endsWith('-dark')) assert.equal(band[0].paint.fill, '#f1f5f9'); assert.equal(band[0].paint.stroke, '#94a3b8');
        near(band[1].runs[0].x, left + 12, 'band x'); near(band[1].runs[0].y, 64 + 21, 'band y'); assert.equal(band[1].runs[0].style['font-weight'], 600);
    } else assert.equal(bandItem, undefined, 'no band without a period');
    // Section 9: the caption.
    const cap = scene.items.find(i => i.primitives.some(q => q.kind === 'text' && q.runs[0].text === caption)).primitives;
    sameNums(cap[0].d, nums(roundedPath(left, bottom + 24, Math.round((estimate(caption, 13) + 16) * 100) / 100, 28, 6)), 'caption box');
    assert.equal(cap[1].runs[0].text, caption); near(cap[1].runs[0].x, left + 8, 'caption x'); near(cap[1].runs[0].y, bottom + 24 + 19, 'caption y');
    return m;
}
const n = (id, kind, title, x = {}) => ({id, kind, title, ...x});
const P = '2026 Q1';
const BASE = [n('o1', 'objective', 'Make checkout quick and easy', {owner: 'Maria'}), n('r1', 'result', 'Cut the median checkout time', {start: 90, current: 63, target: 45, unit: 'seconds', owner: 'Tom'}),
    n('r2', 'result', 'Raise the share of paid orders', {start: 62, current: 68, target: 80, unit: 'percent'}), n('i1', 'initiative', 'Remove the address step', {status: 'In progress', owner: 'Tom'}), n('i2', 'initiative', 'Offer saved cards', {status: 'Planned'}),
    n('o2', 'objective', 'Make support easy to reach', {owner: 'Priya'}), n('r3', 'result', 'Reduce old open tickets', {start: 120, current: 66, target: 30, unit: 'tickets'}), n('r4', 'result', 'Reach a better customer rating', {start: 3.8, current: 4, target: 4.5, unit: 'stars'}),
    n('i3', 'initiative', 'Hire two support agents', {status: 'Done', note: 'Both started in January'})];
const BASE_LINKS = [['o1', 'r1'], ['o1', 'r2'], ['r1', 'i1'], ['r2', 'i2'], ['o2', 'r3'], ['o2', 'r4'], ['o2', 'i3']];
const CAP = '2 objectives, 4 key results, 3 initiatives';
const O = n('o', 'objective', 'Keep customers longer', {owner: 'Maria'});
const R = (id, title, x) => n(id, 'result', title, x);
const fan = (ids, from = 'o') => ids.map(r => [from, r]);

test('the progress formula: a positive, a zero, an over-100 and a negative value, a decreasing target, a half rounding up and minus zero', () => {
    assert.deepEqual([progress(0, 30, 60), progress(20, 20, 80), progress(0, 150, 100), progress(50, 40, 100), progress(40, 25, 10)], [50, 0, 150, -20, 50]);
    assert.deepEqual([progress(0, 1, 3), progress(0, 2, 3), progress(0, 1, 8), progress(0, -1, 8), progress(0, 0.145, 1), progress(0, -0.001, 1)], [33, 67, 13, -12, 15, 0]);
    assert.equal(progress(5, 6, 5), undefined);
});
test('worked example 1: the smallest tree: the band, one objective, one key result with its progress, the rail and the caption', () => {
    const m = check('okr-small', [O, R('r', 'Raise renewals', {start: 40, current: 50, target: 60, unit: 'percent'})], [['o', 'r']], P, '1 objective, 1 key result, 0 initiatives');
    const o = m.byId.get('o'), r = m.byId.get('r');
    assert.deepEqual([o.x, o.y, o.h, r.x, r.y, r.h, r.prog], [32, 108, 57, 56, 193, 90, 50]);
});
test('worked example 2: two objectives: positions, heights, stacks, rails, progress lines, the band and the caption', () => {
    const m = check('okr-full', BASE, BASE_LINKS, P, CAP);
    const at = id => m.byId.get(id);
    assert.deepEqual([at('o1').x, at('o2').x, at('o1').y, at('o1').h], [32, 336, 108, 76]);
    assert.deepEqual(['r1', 'i1', 'r2', 'i2'].map(id => [at(id).x, at(id).y, at(id).h]), [[56, 212, 122], [80, 348, 86], [56, 448, 108], [80, 570, 55]]);
    assert.deepEqual(['r3', 'r4', 'i3'].map(id => [at(id).x, at(id).y, at(id).h, at(id).prog]), [[360, 212, 90, 60], [360, 316, 108, 29], [384, 438, 86, undefined]]);
});
test('worked example 3: progress for a positive, a zero, an over-100 and a negative value: nothing is clamped', () => {
    const m = check('okr-progress-values', [O, R('r1', 'Halfway there', {start: 0, current: 30, target: 60}), R('r2', 'Not started', {start: 20, current: 20, target: 80}), R('r3', 'Beyond the target', {start: 0, current: 150, target: 100}), R('r4', 'Moved backwards', {start: 50, current: 40, target: 100})], fan(['r1', 'r2', 'r3', 'r4']), P, '1 objective, 4 key results, 0 initiatives');
    assert.deepEqual(['r1', 'r2', 'r3', 'r4'].map(id => m.byId.get(id).prog), [50, 0, 150, -20]);
});
test('worked example 4: rounding to a whole number, a half rounding up, and a target below the start', () => {
    const m = check('okr-rounding', [O, R('r1', 'One third', {start: 0, current: 1, target: 3}), R('r2', 'Two thirds', {start: 0, current: 2, target: 3}), R('r3', 'Twelve and a half', {start: 0, current: 1, target: 8}), R('r4', 'Minus twelve and a half', {start: 0, current: -1, target: 8})], fan(['r1', 'r2', 'r3', 'r4']), P, '1 objective, 4 key results, 0 initiatives');
    assert.deepEqual(['r1', 'r2', 'r3', 'r4'].map(id => m.byId.get(id).prog), [33, 67, 13, -12]);
    check('okr-decreasing', [O, R('r1', 'Reduce the errors in the monthly report', {start: 40, current: 25, target: 10, unit: 'errors'})], [['o', 'r1']], P, '1 objective, 1 key result, 0 initiatives');
});
test('worked example 5: no numbers, no target, a target equal to the start and a number that is not a number draw no progress line', () => {
    check('okr-no-numbers', [O, n('r1', 'result', 'Customers say they feel looked after', {owner: 'Tom'}), R('r2', 'Raise renewals', {start: 40, current: 50, target: 60})], fan(['r1', 'r2']), P, '1 objective, 2 key results, 0 initiatives');
    const t = check('okr-no-target', [O, R('r1', 'Raise renewals', {start: 40, current: 50, unit: 'percent'})], [['o', 'r1']], P, '1 objective, 1 key result, 0 initiatives');
    assert.equal(t.byId.get('r1').numbers, undefined);
    check('okr-target-equals-start', [O, R('r1', 'Hold the renewal rate', {start: 50, current: 55, target: 50, unit: 'percent'})], [['o', 'r1']], P, '1 objective, 1 key result, 0 initiatives');
    check('okr-bad-number', [O, R('r1', 'Raise renewals', {start: 40, current: 'about half', target: 60, unit: 'percent'})], [['o', 'r1']], P, '1 objective, 1 key result, 0 initiatives');
});
test('worked example 6: an initiative directly under an objective, and the errors drawn as written: the extra column, two parents, the cycle', () => {
    const m = check('okr-initiative-under-objective', [O, R('r1', 'Raise renewals', {start: 40, current: 50, target: 60}), n('i1', 'initiative', 'Call every lapsed customer', {status: 'Started'}), n('i2', 'initiative', 'Send a thank-you card', {status: 'Planned'})], [['o', 'r1'], ['o', 'i1'], ['r1', 'i2']], P, '1 objective, 1 key result, 2 initiatives');
    assert.ok(m.byId.get('r1').y < m.byId.get('i2').y && m.byId.get('i2').y < m.byId.get('i1').y && m.byId.get('i1').x === 80);
    const u = check('okr-result-under-result', [O, R('r1', 'Raise renewals', {start: 40, current: 50, target: 60}), R('r2', 'Raise first renewals', {start: 20, current: 30, target: 40})], [['o', 'r1'], ['r1', 'r2']], P, '1 objective, 2 key results, 0 initiatives');
    assert.equal(u.byId.get('r2').x, 32 + 304 + 24);
    check('okr-two-parents', [O, n('o2', 'objective', 'Grow the shop', {owner: 'Priya'}), R('r1', 'Raise renewals', {start: 40, current: 50, target: 60})], [['o', 'r1'], ['o2', 'r1']], P, '2 objectives, 1 key result, 0 initiatives');
    check('okr-cycle', [O, R('r1', 'Raise renewals', {start: 40, current: 50, target: 60}), n('i1', 'initiative', 'Call every lapsed customer'), n('i2', 'initiative', 'Send a thank-you card')], [['o', 'r1'], ['r1', 'i1'], ['i1', 'i2'], ['i2', 'i1']], P, '1 objective, 1 key result, 2 initiatives');
});
test('worked example 7: no owner, an orphan, no period, an unknown kind and no kind', () => {
    check('okr-no-owner', [n('o', 'objective', 'Keep customers longer'), R('r1', 'Raise renewals', {start: 40, current: 50, target: 60})], [['o', 'r1']], P, '1 objective, 1 key result, 0 initiatives');
    const o = check('okr-orphan', [O, R('r1', 'Raise renewals', {start: 40, current: 50, target: 60}), R('r2', 'Cut the cost of a call', {start: 8, current: 7, target: 5, unit: 'euros'}), n('i1', 'initiative', 'Move calls to chat')], [['o', 'r1'], ['r2', 'i1']], P, '1 objective, 2 key results, 1 initiative');
    assert.deepEqual([o.byId.get('r2').x, o.byId.get('r2').y, o.byId.get('i1').x], [32 + 304 + 24, 108, 32 + 304 + 48]);
    const q = check('okr-no-period', BASE.slice(0, 5), BASE_LINKS.slice(0, 4), '', '1 objective, 2 key results, 2 initiatives');
    assert.equal(q.top, 64);
    check('okr-unknown-kind', [O, n('r1', 'milestone', 'Open the new shop', {owner: 'Tom'})], [['o', 'r1']], P, '1 objective, 1 key result, 0 initiatives');
    check('okr-no-kind', [O, n('r1', undefined, 'Open the new shop')], [['o', 'r1']], P, '1 objective, 1 key result, 0 initiatives');
});
test('worked example 8: long text, a note and the night theme', () => {
    const m = check('okr-long-titles', [n('o', 'objective', 'Become the first choice for small shops in the whole of the northern region by the end of the year', {owner: 'Maria and the whole regional sales team', note: 'Agreed with the board in November'}),
        R('r1', 'Raise the number of shops that order every single month without being reminded by our team', {start: 120, current: 210, target: 400, unit: 'shops that order every month', owner: 'Tom'}),
        n('i1', 'initiative', 'Visit every shop that has not ordered in the last three months and ask why', {status: 'Started in January, two thirds finished', note: 'Two visits a week'})], [['o', 'r1'], ['r1', 'i1']], P, '1 objective, 1 key result, 1 initiative');
    assert.ok(m.byId.get('o').titleLines.length > 3 && m.byId.get('o').h > 76);
    check('okr-dark', BASE, BASE_LINKS, P, CAP);
    assert.ok(item(load('okr-note'), 'n1'), 'the note is drawn');
    check('okr-note', BASE, BASE_LINKS, P, CAP);
});
