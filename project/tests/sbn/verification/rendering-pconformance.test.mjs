import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';

// Recomputes the worked example and other cases of standard/presentation/rendering-process-conformance.md. The model is written from the chapter, not from the code or from the shared module: it reads the states, the steps and the events
// from the authored data of the case (section 1), orders the events and replays each case (section 3), arranges the states and routes the steps (section 5), sizes the table and the blocks (sections 4 and 6), then looks for the item, the text
// and the position of the model in the committed scene of the case. The inputs are the conformance cases themselves (tooling/website/conformance-cases.mjs).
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
const num = v => String(Math.round(v * 1000) / 1000);
const TIME = /^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2})(?::(\d{2}))?)?Z?$/;
function readTime(text) {
    const m = TIME.exec(String(text).trim()); if (!m) return undefined;
    const [y, mo, d, h, mi, s] = [m[1], m[2], m[3], m[4] ?? 0, m[5] ?? 0, m[6] ?? 0].map(Number);
    if (mo < 1 || mo > 12 || d < 1 || h > 23 || mi > 59 || s > 59) return undefined;
    const ms = Date.UTC(y, mo - 1, d, h, mi, s), back = new Date(ms);
    return back.getUTCFullYear() === y && back.getUTCMonth() === mo - 1 && back.getUTCDate() === d ? ms : undefined;
}
const WORDS = {conforms: 'conforms', invalid: 'first invalid event', incomplete: 'incomplete', 'not-replayed': 'not replayed'};
// Sections 1 and 3: what is read and what is derived.
export function model(slug) {
    const c = cases.find(x => x.slug === slug), dark = c.view?.style?.theme === 'night';
    const x = e => e.def?.metadata?.x_pconformance ?? {}, str = v => v === undefined || v === null ? '' : String(v).trim();
    const objects = c.elements.filter(e => e.role === 'object' && ['event', 'state'].includes(str(x(e).kind)));
    const states = [], seen = new Set();
    for (const e of objects.filter(e => str(x(e).kind) === 'state')) {
        const t = str(e.title); if (!t || seen.has(fold(t)) || states.length >= 16) continue;
        seen.add(fold(t)); states.push({id: e.id, title: t, initial: str(x(e).initial) === 'yes', final: str(x(e).final) === 'yes'});
    }
    const steps = [], taken = new Set();
    for (const r of c.relations ?? []) {
        const kind = str(r.def?.metadata?.x_pconformance?.kind), a = states.findIndex(s => s.id === r.from), z = states.findIndex(s => s.id === r.to), act = str(r.def?.metadata?.x_pconformance?.activity);
        if ((kind && kind !== 'step') || a < 0 || z < 0 || !act || taken.has(a + '\0' + act) || steps.length >= 40) continue;
        taken.add(a + '\0' + act); steps.push({from: a, to: z, act});
    }
    const evs = [];
    objects.filter(e => str(x(e).kind) === 'event').forEach((e, order) => {
        const cs = str(x(e).case), act = str(x(e).activity), at = readTime(str(x(e).at));
        if (!cs || !act || str(x(e).at) === '' || at === undefined) return;
        if (str(x(e).start) !== '') { const s = readTime(str(x(e).start)); if (s === undefined || s > at) return; }
        evs.push({cs, act, at, order});
    });
    const caseIds = [...new Set(evs.map(e => e.cs))];
    const initials = states.map((s, i) => s.initial ? i : -1).filter(i => i >= 0), initial = initials.length === 1 ? initials[0] : -1;
    const next = new Map(steps.map(s => [s.from + '\0' + s.act, s.to]));
    const rows = caseIds.map(id => {
        const trace = evs.filter(e => e.cs === id).sort((a, b) => a.at - b.at || a.order - b.order).map(e => e.act);
        const base = {id, trace, n: trace.length};
        if (initial < 0) return {...base, verdict: 'not-replayed', detail: states.length ? (initials.length ? 'More than one initial state' : 'No initial state') : 'No states written'};
        let at = initial;
        for (let i = 0; i < trace.length; i++) {
            const to = next.get(at + '\0' + trace[i]);
            if (to === undefined) return {...base, verdict: 'invalid', position: i + 1, state: states[at].title, detail: `Event ${i + 1} (${trace[i]}) in state ${states[at].title}: no step with this activity`};
            at = to;
        }
        return states[at].final ? {...base, verdict: 'conforms', ended: states[at].title, detail: `Ended in ${states[at].title}`} : {...base, verdict: 'incomplete', ended: states[at].title, detail: `Ended in ${states[at].title}, which is not a final state`};
    });
    const counts = ['conforms', 'invalid', 'incomplete', 'not-replayed'].map(v => rows.filter(r => r.verdict === v).length);
    const caption = `${plural(states.length, 'state', 'states')}, ${plural(steps.length, 'step', 'steps')}, ${plural(evs.length, 'event', 'events')} in ${plural(caseIds.length, 'case', 'cases')}: conforms ${counts[0]}, first invalid event ${counts[1]}, incomplete ${counts[2]}` + (counts[3] ? `, not replayed ${counts[3]}` : '');
    const out = {c, dark, states, steps, rows, counts, initial, caption, evs};
    // Section 5, the ranks: the fewest steps from the initial state (from every state that no step enters when there is not exactly one initial state), a column in the order reached.
    const n = states.length, outgoing = states.map(() => []), entered = states.map(() => false);
    for (const s of steps) if (s.from !== s.to) { if (!outgoing[s.from].includes(s.to)) outgoing[s.from].push(s.to); entered[s.to] = true; }
    const rank = states.map(() => -1), reached = [];
    const search = sources => { const queue = [...sources]; for (const i of sources) { rank[i] = 0; reached.push(i); } for (let q = 0; q < queue.length; q++) for (const v of outgoing[queue[q]]) if (rank[v] < 0) { rank[v] = rank[queue[q]] + 1; reached.push(v); queue.push(v); } };
    if (n) { const roots = states.map((_, i) => i).filter(i => !entered[i]); search(initial >= 0 ? [initial] : roots.length ? roots : [0]); for (let i = 0; i < n; i++) if (rank[i] < 0) search([i]); }
    const pairs = [];
    for (const s of steps) { const p = pairs.find(q => q.from === s.from && q.to === s.to); if (p) p.text += ', ' + s.act; else pairs.push({from: s.from, to: s.to, text: s.act}); }
    for (const p of pairs) p.kind = p.from === p.to ? 'self' : rank[p.to] === rank[p.from] + 1 ? 'forward' : rank[p.to] === rank[p.from] ? 'same' : 'lane';
    Object.assign(out, {rank, reached, pairs});
    // Section 6, the table: the cells, the widths.
    const heads = ['Case', 'Events', 'Trace', 'Result', 'Detail'], base = [120, 70, 300, 150, 280], centred = [false, true, false, false, false];
    const cells = rows.map(r => [[r.id], [String(r.n)], [r.trace.join(' > ')], [WORDS[r.verdict]], [r.detail]]);
    const ws = base.map((b, k) => Math.max(b, 12 + widest(heads[k], 11), ...cells.flatMap(r => r[k].map(s => 12 + widest(s, 12))))), tw = ws.reduce((a, b) => a + b, 0);
    // Section 5, the sizes.
    const slines = states.map(s => wrap(s.title, 132, 12)), W = Math.max(96, 16 + Math.max(0, ...slines.flatMap(l => l.map(t => whole(t, 12))))), H = Math.max(40, 12 + 15 * Math.max(1, ...slines.map(l => l.length)));
    const gap = Math.max(88, ...pairs.filter(p => p.kind === 'forward').map(p => whole(p.text, 11) + 24), ...pairs.filter(p => p.kind === 'same').map(p => whole(p.text, 11) + 44));
    const R = n ? Math.max(...rank) + 1 : 0, column = r => reached.filter(i => rank[i] === r), colMax = Math.max(0, ...Array.from({length: R}, (_, r) => column(r).length));
    const modelW = R * (W + gap), modelH = colMax ? colMax * H + (colMax - 1) * 48 : 0, captionW = whole(caption, 13) + 16, wide = Math.max(760, tw, captionW, modelW);
    Object.assign(out, {heads, centred, cells, ws, tw, base, slines, W, H, gap, R, modelH, wide, captionW});
    // Section 4: the blocks from the top.
    const left = 32, top = 64; let y = top;
    const head = wrap('Process: ' + (c.title ? c.title : 'not written'), wide, 16), heads_ = {y, lines: head, h: 21 * head.length}; y += heads_.h + 8;
    const strip = {y, w: captionW}; y += 28 + 6;
    const author = wrap("The model and the events are the author's. Each case is replayed from the initial state, one event after the other; nothing is aligned, repaired or scored.", wide, 11), authorY = y; y += 14 * author.length;
    Object.assign(out, {left, top, head: heads_, strip, author, authorY});
    if (n) {
        y += 16; out.modelTitleY = y; y += 15 + 6;
        const lanes = pairs.map((p, i) => ({p, i})).filter(({p}) => p.kind === 'lane').sort((a, b) => Math.abs(rank[a.p.to] - rank[a.p.from]) - Math.abs(rank[b.p.to] - rank[b.p.from]) || a.i - b.i).map(({p}) => p);
        const L = lanes.length, S = pairs.some(p => p.kind === 'self') ? 36 : 0, yB = y + (L ? 31 + 24 * (L - 1) : 0) + S;
        const colX = r => left + r * (W + gap), box = states.map((_, i) => { const r = rank[i], col = column(r), at = col.indexOf(i), off = (modelH - (col.length * H + (col.length - 1) * 48)) / 2; return {x: colX(r), y: yB + off + at * (H + 48), width: W, height: H}; });
        const startGap = p => p.kind === 'same' ? rank[p.from] : rank[p.to] > rank[p.from] ? rank[p.from] : rank[p.from] - 1, endGap = p => p.kind === 'same' ? rank[p.to] : rank[p.to] > rank[p.from] ? rank[p.to] - 1 : rank[p.to];
        const gapOf = new Map(); pairs.forEach((p, i) => { if (p.kind === 'same' || p.kind === 'lane') for (const [g, t] of [[startGap(p), 's'], [endGap(p), 'e']]) { if (!gapOf.has(g)) gapOf.set(g, []); gapOf.get(g).push(i + t); } });
        const trackX = (g, id) => { const list = gapOf.get(g), st = Math.min(8, (gap - 24) / Math.max(1, list.length - 1)); return colX(g) + W + 12 + st * list.indexOf(id); };
        const placed = [], free = r => placed.every(q => r.x + r.width + 2 <= q.x || q.x + q.width + 2 <= r.x || r.y + r.height + 2 <= q.y || q.y + q.height + 2 <= r.y);
        const draws = pairs.map((p, i) => {
            const a = box[p.from], z = box[p.to], w = whole(p.text, 11), d = {p, i, w};
            if (p.kind === 'forward') {
                const s0 = [a.x + W, a.y + H / 2], e0 = [z.x, z.y + H / 2], len = Math.hypot(e0[0] - s0[0], e0[1] - s0[1]), dir = [(e0[0] - s0[0]) / len, (e0[1] - s0[1]) / len];
                d.path = `M${num(s0[0])},${num(s0[1])}L${num(e0[0] - 10 * dir[0])},${num(e0[1] - 10 * dir[1])}`; d.s0 = s0; d.e0 = e0;
            } else if (p.kind === 'self') {
                const cx = a.x + W / 2;
                d.path = `M${num(cx - 12)},${num(a.y)}V${num(a.y - 14)}H${num(cx + 12)}V${num(a.y + 10)}`; d.label = {x: cx - w / 2, y: a.y - 33, width: w, height: 16};
            } else if (p.kind === 'same') {
                const tx = trackX(startGap(p), i + 's');
                d.path = `M${num(a.x + W)},${num(a.y + H / 2 + 10)}H${num(tx)}V${num(z.y + H / 2 + 10)}H${num(z.x + W + 10)}`; d.label = {x: tx + 6, y: (a.y + z.y) / 2 + H / 2 + 10 - 8, width: w, height: 16};
            } else {
                const fwd = rank[p.to] > rank[p.from], xs = trackX(startGap(p), i + 's'), xt = trackX(endGap(p), i + 'e'), ly = yB - S - 12 - 24 * lanes.indexOf(p);
                const sx = fwd ? a.x + W : a.x, ex = fwd ? z.x : z.x + W, dx = fwd ? 1 : -1;
                d.path = `M${num(sx)},${num(a.y + H / 2 + 10)}H${num(xs)}V${num(ly)}H${num(xt)}V${num(z.y + H / 2 + 10)}H${num(ex - 10 * dx)}`; d.label = {x: (xs + xt) / 2 - w / 2, y: ly - 19, width: w, height: 16};
            }
            return d;
        });
        for (const d of draws) if (d.label) placed.push(d.label);
        for (const d of draws) if (d.p.kind === 'forward') {
            let r;
            for (const t of [.5, .35, .65, .2, .8, .5]) { const cx = d.s0[0] + t * (d.e0[0] - d.s0[0]), cy = d.s0[1] + t * (d.e0[1] - d.s0[1]); r = {x: cx - d.w / 2, y: cy - 8, width: d.w, height: 16}; if (r.x >= d.s0[0] + 4 && r.x + d.w <= d.e0[0] - 4 && free(r)) break; }
            placed.push(r); d.label = r;
        }
        Object.assign(out, {box, draws, yB, lanes, L, S});
        y = yB + modelH + (initial >= 0 ? 26 + 5 + 8 : 0);
        out.legendY = y + 8; out.legend = wrap('A dot and an arrow mark the initial state; a double border marks a final state.', wide, 11); y = out.legendY + 14 * out.legend.length;
    }
    if (rows.length) {
        y += 16; out.tableTitleY = y; y += 15 + 6;
        out.headLines = heads.map((h, k) => wrap(h, ws[k] - 12, 11)); out.hT = Math.max(24, 12 + 14 * Math.max(...out.headLines.map(l => l.length))); out.headY = y; y += out.hT;
        out.rowsAt = cells.map(r => { const lines = r.map((cl, k) => cl.flatMap(t => wrap(t, ws[k] - 12, 12))), h = Math.max(28, 12 + 15 * Math.max(...lines.map(l => l.length))), at = {y, h, lines}; y += h; return at; });
        out.noteY = y + 8; out.noteLines = wrap('An activity must match a step from the state the case is in, letter for letter. The result says what the replay found, nothing more.', wide, 11); y = out.noteY + 14 * out.noteLines.length;
    }
    out.end = y;
    return out;
}
const near = (a, b) => Math.abs(a - b) < .6;
const items = scene => scene.items.slice(1);
const textsOf = item => item.primitives.filter(p => p.kind === 'text').flatMap(p => p.runs);
const itemAt = (scene, x, y, w, h) => items(scene).find(i => near(i.bounds.x, x) && near(i.bounds.y, y) && near(i.bounds.width, w) && near(i.bounds.height, h));
const FILLS = {conforms: '#dcfce7', invalid: '#fee2e2', incomplete: '#fef3c7', 'not-replayed': '#e2e8f0'}, DEEP = {conforms: '#1a3d2b', invalid: '#5b1f1f', incomplete: '#4a3410', 'not-replayed': '#16233a'};
function checkCase(slug) {
    const m = model(slug), scene = load(slug), L = m.left;
    const heading = itemAt(scene, L, m.head.y, m.wide, m.head.h); assert.ok(heading, `${slug}: the heading`);
    assert.deepEqual(textsOf(heading).map(r => [r.text, r.x, r.y].join('|')), m.head.lines.map((l, k) => [l, L, m.head.y + 16 + 21 * k].join('|')), `${slug}: the heading text`);
    const strip = itemAt(scene, L, m.strip.y, m.strip.w, 28); assert.ok(strip, `${slug}: the caption strip`);
    assert.deepEqual(textsOf(strip).map(r => [r.text, r.x, r.y].join('|')), [[m.caption, L + 8, m.strip.y + 19].join('|')], `${slug}: the caption ${m.caption}`);
    const author = itemAt(scene, L, m.authorY, m.wide, 14 * m.author.length); assert.ok(author, `${slug}: the line about the model`);
    assert.deepEqual(textsOf(author).map(r => r.text), m.author, `${slug}: the line about the model text`);
    if (m.states.length) {
        const title = itemAt(scene, L, m.modelTitleY, whole('Model', 13), 15); assert.ok(title, `${slug}: the title Model`);
        m.states.forEach((s, i) => {
            const b = m.box[i], item = itemAt(scene, b.x, b.y, b.width, b.height); assert.ok(item, `${slug}: the state ${s.title}`);
            const k = m.slines[i].length;
            assert.deepEqual(textsOf(item).map(r => [r.text, r.x, r.y].join('|')), m.slines[i].map((l, j) => [l, b.x + b.width / 2, b.y + b.height / 2 + 4 + 15 * (j - (k - 1) / 2)].join('|')), `${slug}: the text of the state ${s.title}`);
            const paths = item.primitives.filter(p => p.kind === 'path');
            assert.equal(paths.length, s.final ? 2 : 1, `${slug}: a final state has a double border, another has one`);
        });
        for (const d of m.draws) {
            const item = items(scene).find(i => i.primitives.some(p => p.kind === 'path' && p.d === d.path)); assert.ok(item, `${slug}: the step ${d.p.text}`);
            const lab = itemAt(scene, d.label.x, d.label.y, d.label.width, d.label.height); assert.ok(lab, `${slug}: the label of the step ${d.p.text}`);
            assert.deepEqual(textsOf(lab).map(r => [r.text, r.x, r.y].join('|')), [[d.p.text, d.label.x + d.w / 2, d.label.y + 12].join('|')], `${slug}: the label text of ${d.p.text}`);
            assert.ok(items(scene).indexOf(lab) > items(scene).indexOf(item), `${slug}: the label of ${d.p.text} is drawn after the line`);
        }
        if (m.initial >= 0) { const b = m.box[m.initial], cx = b.x + b.width / 2, item = itemAt(scene, cx - 5, b.y + b.height, 10, 31); assert.ok(item, `${slug}: the initial dot`); assert.ok(item.primitives.some(p => p.kind === 'ellipse' && near(p.bounds.y, b.y + b.height + 26 - 5)), `${slug}: the dot is 26 below the state`); }
        else assert.ok(!items(scene).some(i => i.primitives.some(p => p.kind === 'ellipse')), `${slug}: no dot without a single initial state`);
        const legend = itemAt(scene, L, m.legendY, m.wide, 14 * m.legend.length); assert.ok(legend, `${slug}: the legend`); assert.deepEqual(textsOf(legend).map(r => r.text), m.legend);
    }
    if (m.rows.length) {
        const title = itemAt(scene, L, m.tableTitleY, whole('Cases replayed against the model', 13), 15); assert.ok(title, `${slug}: the title of the table`);
        const head = itemAt(scene, L, m.headY, m.tw, m.hT); assert.ok(head, `${slug}: the head of the table`);
        let cx = L; m.heads.forEach((h, k) => { const x = m.centred[k] ? cx + m.ws[k] / 2 : cx + 6; assert.deepEqual(textsOf(head).filter(r => near(r.x, x)).map(r => [r.text, r.y].join('|')), m.headLines[k].map((l, j) => [l, m.headY + 6 + 11 + 14 * j].join('|')), `${slug}: heading ${h}`); cx += m.ws[k]; });
        m.rowsAt.forEach((r, ri) => {
            const item = itemAt(scene, L, r.y, m.tw, r.h); assert.ok(item, `${slug}: row ${ri}`);
            const expected = []; let x0 = L;
            r.lines.forEach((ls, k) => { const n = ls.length; ls.forEach((l, j) => expected.push(m.centred[k] ? [l, x0 + m.ws[k] / 2, r.y + r.h / 2 + 4 + 15 * (j - (n - 1) / 2)].join('|') : [l, x0 + 6, r.y + 6 + 12 + 15 * j].join('|'))); x0 += m.ws[k]; });
            assert.deepEqual(textsOf(item).map(q => [q.text, q.x, q.y].join('|')), expected, `${slug}: the text of row ${ri}`);
            const fills = item.primitives.filter(p => p.kind === 'path' && p.paint?.fill).map(p => p.paint.fill), v = m.rows[ri].verdict;
            assert.equal(fills[3], (m.dark ? DEEP : FILLS)[v], `${slug}: the fill of the result of row ${ri}`);
            assert.equal(fills[0], m.dark ? '#394b63' : '#ffffff', `${slug}: the other cells of row ${ri}`);
            assert.equal(item.primitives.some(p => p.kind === 'path' && p.paint?.['stroke-dasharray']), v === 'not-replayed', `${slug}: only a case not replayed is dashed`);
        });
        const nt = itemAt(scene, L, m.noteY, m.wide, 14 * m.noteLines.length); assert.ok(nt, `${slug}: the note under the table`);
    }
    return m;
}
const listed = (slug, heading) => { const it = items(load(slug)).find(i => textsOf(i)[0]?.text === heading); return it ? textsOf(it).slice(1).map(r => r.text) : []; };
const verdicts = m => m.rows.map(r => [r.id, r.verdict, r.position ?? 0]);
test('the worked example of the chapter: three states, a step back, four cases with the three results', () => {
    const m = checkCase('pconf-worked');
    assert.equal(m.caption, '3 states, 3 steps, 6 events in 4 cases: conforms 1, first invalid event 2, incomplete 1');
    assert.deepEqual(verdicts(m), [['C1', 'conforms', 0], ['C2', 'invalid', 2], ['C3', 'incomplete', 0], ['C4', 'invalid', 1]]);
    assert.deepEqual(m.rows.map(r => r.detail), ['Ended in Shipped', 'Event 2 (Return) in state Paid: no step with this activity', 'Ended in Paid, which is not a final state', 'Event 1 (Ship) in state Received: no step with this activity']);
    assert.deepEqual(m.rank, [0, 1, 2]); assert.deepEqual(m.pairs.map(p => p.kind), ['forward', 'forward', 'lane']);
    assert.equal(m.W, 96); assert.equal(m.H, 40); assert.equal(m.gap, 88); assert.equal(m.tw, 920); assert.equal(m.wide, 920);
});
test('the full record, one state, no events, no model, every result', () => {
    for (const slug of ['pconf-full', 'pconf-one-state', 'pconf-no-events', 'pconf-no-model', 'pconf-conforms', 'pconf-first-invalid', 'pconf-incomplete', 'pconf-case-exact']) checkCase(slug);
    assert.deepEqual(verdicts(model('pconf-full')), [['O-101', 'conforms', 0], ['O-102', 'conforms', 0], ['O-103', 'invalid', 2], ['O-104', 'incomplete', 0], ['O-105', 'conforms', 0], ['O-106', 'invalid', 3]]);
    assert.deepEqual(model('pconf-first-invalid').rows.map(r => r.position), [1]);
    assert.deepEqual(model('pconf-case-exact').rows.map(r => r.verdict), ['invalid', 'conforms']);
    assert.deepEqual(model('pconf-no-model').rows.map(r => r.verdict), ['not-replayed', 'not-replayed']);
    assert.equal(model('pconf-one-state').caption, '1 state, 0 steps, 0 events in 0 cases: conforms 0, first invalid event 0, incomplete 0');
});
test('loops, steps back, steps within a rank, merged steps, branches and an unreached state', () => {
    for (const slug of ['pconf-self-loop', 'pconf-back', 'pconf-same-rank', 'pconf-merged', 'pconf-branches', 'pconf-unreached']) checkCase(slug);
    assert.deepEqual(model('pconf-self-loop').pairs.map(p => p.kind), ['self', 'forward', 'self']);
    assert.deepEqual(model('pconf-back').pairs.map(p => p.kind), ['forward', 'forward', 'forward', 'lane', 'lane']);
    assert.deepEqual(model('pconf-same-rank').pairs.map(p => p.kind), ['forward', 'forward', 'same']);
    assert.deepEqual(model('pconf-merged').pairs.map(p => p.text), ['Resolve, Withdraw, Expire']);
    assert.deepEqual(model('pconf-branches').rank, [0, 1, 1, 1, 2]);
    assert.deepEqual(model('pconf-unreached').rank, [0, 1, 2, 3, 0]); assert.equal(model('pconf-unreached').pairs.at(-1).kind, 'lane');
});
test('no initial state, two initial states, no final state, the order of the events', () => {
    for (const slug of ['pconf-two-initial', 'pconf-no-initial', 'pconf-no-final', 'pconf-order']) checkCase(slug);
    assert.deepEqual(model('pconf-two-initial').rows.map(r => r.detail), ['More than one initial state']); assert.deepEqual(model('pconf-no-initial').rows.map(r => r.detail), ['No initial state']);
    assert.deepEqual(model('pconf-no-final').rows.map(r => r.verdict), ['incomplete']);
    assert.deepEqual(model('pconf-order').rows.map(r => [r.id, r.verdict, r.trace.join('>')]), [['C1', 'conforms', 'Pay>Ship'], ['C2', 'conforms', 'Pay>Ship']]);
});
test('long names, a long word, the large record, the empty record, notes, the note element and the night theme', () => {
    for (const slug of ['pconf-long', 'pconf-long-word', 'pconf-grid', 'pconf-notes', 'pconf-notes-element', 'pconf-dark']) checkCase(slug);
    assert.deepEqual(listed('pconf-notes', 'Notes'), ['State Received: Entry point', 'Step Pay from Received to Paid: Within seven days', 'Event C1 / Pay at 2026-03-02T08:00: Paid by card']);
    const w = model('pconf-long-word'); assert.ok(w.W > 148 && w.W === 16 + whole('Internationalisationandlocalisation', 12), 'a long word widens every state box');
    const g = model('pconf-grid'); assert.equal(g.states.length, 16); assert.equal(g.steps.length, 21); assert.equal(g.rows.length, 12);
    assert.ok(items(load('pconf-empty')).some(i => textsOf(i).some(r => r.text === '0 states, 0 steps, 0 events in 0 cases: conforms 0, first invalid event 0, incomplete 0')));
    assert.ok(items(load('pconf-dark')).length > 10);
});
test('what is wrong is drawn or left out as the chapter says', () => {
    for (const slug of ['pconf-kind-missing', 'pconf-kind-unknown', 'pconf-kind-unused', 'pconf-event-missing', 'pconf-event-time', 'pconf-event-title', 'pconf-state-title', 'pconf-state-flag', 'pconf-step-nondeterministic', 'pconf-step-activity', 'pconf-step-ends', 'pconf-outside']) checkCase(slug);
    assert.deepEqual(model('pconf-event-missing').rows.map(r => r.id), ['C2']); assert.deepEqual(model('pconf-event-time').rows.map(r => r.id), ['C4']);
    assert.deepEqual(model('pconf-state-title').states.map(s => s.title), ['Received', 'Paid']);
    assert.equal(model('pconf-state-flag').initial, -1); assert.deepEqual(model('pconf-step-nondeterministic').steps.map(s => s.to), [1]);
    assert.equal(model('pconf-step-ends').steps.length, 0);
    assert.ok(listed('pconf-event-time', 'Not drawn').length >= 4); assert.ok(listed('pconf-step-ends', 'Not drawn').length >= 3);
});
