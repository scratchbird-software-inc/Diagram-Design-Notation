import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';

// Recomputes the worked example and other cases of standard/presentation/rendering-process-discovery.md. The model is written from the chapter, not from the code or from the shared modules: it reads the events (section 1), orders
// them into cases and counts the activities, the arrows, the variants and the shares (section 3), finds the rows by an iterative walk and a relaxation (section 4), works out the boxes (section 5), the arrows and their labels
// (section 6), the tables (section 7) and the lists (section 9), then looks for every box, text and line of the model in the committed scene of the case. The inputs are the conformance cases themselves
// (tooling/website/conformance-cases.mjs).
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
    return lines.length ? lines : [''];
}
const whole = (text, size) => Math.ceil(estimate(text, size));
const widest = (text, size) => Math.max(0, ...words(text).map(w => Math.ceil(estimate(w, size))));
const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
const r2 = v => Math.round(v * 100) / 100;
const STATEMENT = 'Observed in this log; not a model of the process';
const READING = 'An arrow joins an activity to the one that came directly after it in a case; its number is how many times, a thicker line is more times, and a dashed line goes back to the activity itself or to one above it.';
// Section 1: a time is a date, optionally with hours and minutes and optionally seconds, optionally followed by Z; read as UTC.
const DAYS = [31, 0, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
function timeOf(text) {
    const m = /^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2})(?::(\d{2}))?)?Z?$/.exec(text.trim()); if (!m) return undefined;
    const [y, mo, d, h = 0, mi = 0, s = 0] = m.slice(1).map(v => v === undefined ? undefined : Number(v));
    const leap = (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0, days = mo === 2 ? (leap ? 29 : 28) : DAYS[mo - 1];
    if (mo < 1 || mo > 12 || d < 1 || d > days || h > 23 || mi > 59 || s > 59) return undefined;
    return Date.UTC(y, mo - 1, d, h, mi, s);
}
const said = v => v === undefined || v === null ? '' : String(v).trim();
// Section 4: the rows. An iterative walk marks the edges that go back; the rows come from relaxing the others.
function rowsOf(count, edges, starts) {
    const out = Array.from({length: count}, () => []); edges.forEach((e, i) => out[e.from].push(i));
    for (const list of out) list.sort((a, b) => edges[a].to - edges[b].to || a - b);
    const state = Array(count).fill(0), back = edges.map(() => false);
    for (const root of [...starts, ...Array.from({length: count}, (_, i) => i)]) {
        if (state[root]) continue;
        const stack = [[root, 0]]; state[root] = 1;
        while (stack.length) {
            const top = stack[stack.length - 1], u = top[0];
            if (top[1] < out[u].length) { const i = out[u][top[1]++], v = edges[i].to; if (state[v] === 1) back[i] = true; else if (state[v] === 0) { state[v] = 1; stack.push([v, 0]); } }
            else { state[u] = 2; stack.pop(); }
        }
    }
    const rank = Array(count).fill(0);
    for (let again = true; again;) { again = false; edges.forEach((e, i) => { if (!back[i] && rank[e.from] + 1 > rank[e.to]) { rank[e.to] = rank[e.from] + 1; again = true; } }); }
    return {rank, back};
}
export function model(slug) {
    const c = cases.find(x => x.slug === slug), dark = c.view?.style?.theme === 'night';
    const notDrawn = [], notes = [];
    // Section 1: the events, in the order written; the limits count the events that have a case, an activity and a finish time.
    const good = []; let seen = 0; const caseIds = [], acts = [];
    const describe = (x, title) => { const parts = [said(title) && `title ${said(title)}`, said(x.case) && `case ${said(x.case)}`, said(x.activity) && `activity ${said(x.activity)}`, said(x.at) && `at ${said(x.at)}`, said(x.start) && `start ${said(x.start)}`].filter(Boolean); return (parts.length ? parts.join(', ') : 'nothing else written') + (said(x.note) ? `: ${said(x.note)}` : ''); };
    for (const e of c.elements.filter(e => e.role === 'container')) notDrawn.push(`Not read (a container): ${said(e.title) || 'no title'}`);
    for (const r of c.relations ?? []) notDrawn.push(`Not read (a relation): ${said(r.title) || 'no title'}`);
    const strays = notDrawn.length;
    c.elements.filter(e => e.role === 'object').forEach((e, order) => {
        const x = e.def?.metadata?.x_pdiscovery ?? {}, kind = said(x.kind);
        if (kind === '') { notDrawn.push(`Not read (no kind written): ${describe(x, e.title)}`); return; }
        if (kind !== 'event') { notDrawn.push(`Not read (kind written: ${kind}): ${describe(x, e.title)}`); return; }
        const gaps = [!said(x.case) && 'no case written', !said(x.activity) && 'no activity written', !said(x.at) && 'no finish time written'].filter(Boolean);
        if (gaps.length) { notDrawn.push(`Event not read (${gaps.join(', ')}): ${describe(x, e.title)}`); return; }
        const drop = why => notDrawn.push(`Event not read (${why}): ${describe(x, e.title)}`);
        if (++seen > 500) return drop('over the limit of 500 events');
        const at = timeOf(said(x.at)); if (at === undefined) return drop('finish time not read');
        let start; if (said(x.start)) { start = timeOf(said(x.start)); if (start === undefined) return drop('start time not read'); if (start > at) return drop('start time after the finish time'); }
        if (!caseIds.includes(said(x.case)) && caseIds.length >= 60) return drop('over the limit of 60 cases');
        if (!acts.includes(said(x.activity)) && acts.length >= 30) return drop('over the limit of 30 activities');
        if (!caseIds.includes(said(x.case))) caseIds.push(said(x.case)); if (!acts.includes(said(x.activity))) acts.push(said(x.activity));
        good.push({e, x, order, caseId: said(x.case), activity: said(x.activity), at, atText: said(x.at), start});
    });
    const logCases = caseIds.map(id => { const evs = good.filter(g => g.caseId === id).sort((a, b) => a.at - b.at || a.order - b.order); return {id, evs, trace: evs.map(g => g.activity)}; });
    const total = logCases.length;
    // Section 3: the activities, the arrows, the variants, the shares.
    const pct = (k, d) => d ? `${Math.floor((200 * k + d) / (2 * d))}%` : '0%';
    const activities = acts.map(name => ({name, events: good.filter(g => g.activity === name).length, starts: logCases.filter(k => k.trace[0] === name).length, ends: logCases.filter(k => k.trace[k.trace.length - 1] === name).length}));
    const edges = [];
    for (const k of logCases) for (let i = 1; i < k.trace.length; i++) { const from = acts.indexOf(k.trace[i - 1]), to = acts.indexOf(k.trace[i]), old = edges.find(x => x.from === from && x.to === to); if (old) old.count++; else edges.push({from, to, count: 1}); }
    const groups = []; for (const k of logCases) { const g = groups.find(x => x.trace.join('\u0000') === k.trace.join('\u0000')); if (g) g.ids.push(k.id); else groups.push({trace: k.trace, ids: [k.id]}); }
    const variants = groups.map((g, i) => ({g, i})).sort((a, b) => b.g.ids.length - a.g.ids.length || a.i - b.i).map(({g}, j) => ({id: 'V' + (j + 1), trace: g.trace, count: g.ids.length, share: pct(g.ids.length, total), ids: g.ids}));
    const caseRows = logCases.map(k => [k.id, variants.find(v => v.ids.includes(k.id)).id, String(k.evs.length), k.evs[0].atText, k.evs[k.evs.length - 1].atText]);
    const caption = `${plural(total, 'case', 'cases')}, ${plural(good.length, 'event', 'events')}, ${plural(acts.length, 'activity', 'activities')}, ${plural(variants.length, 'variant', 'variants')}`;
    const titled = good.filter(g => said(c.elements.find(e => e === g.e).title)).length, started = good.filter(g => g.start !== undefined).length;
    for (const g of good) if (said(g.x.note)) notes.push(`Case ${g.caseId}, ${g.activity}: ${said(g.x.note)}`);
    if (titled) notDrawn.push(`Event titles are not drawn (${plural(titled, 'event', 'events')} read ${titled === 1 ? 'has' : 'have'} one); an event is read from its case, activity and times`);
    if (started) notDrawn.push(`Start times are not used in this view (${plural(started, 'event', 'events')} read ${started === 1 ? 'carries' : 'carry'} one)`);
    void strays;
    const m = {slug, dark, caption, activities, edges, variants, caseRows, total, notes, notDrawn, events: good.length, left: 32, top: 64, wide: 720};
    m.captionW = whole(caption, 13) + 16; m.wide = Math.max(720, m.captionW);
    if (!acts.length) return m;
    // Section 4: the rows.
    const lay = rowsOf(acts.length, edges, activities.map((a, i) => a.starts > 0 ? i : -1).filter(i => i >= 0)), R = Math.max(...lay.rank) + 1;
    const rows = Array.from({length: R}, (_, r) => acts.map((_, i) => i).filter(i => lay.rank[i] === r));
    Object.assign(m, {lay, rows, R});
    // Section 5: the boxes.
    m.yG = 64 + 28 + 8 + 15 + 16; m.readLines = wrap(READING, 696, 11); m.yR = m.yG + 15 + 6; m.gTop = m.yR + 14 * m.readLines.length + 12;
    const small = activities.map(a => [`Events ${a.events}`, ...(a.starts ? [`Starts ${a.starts}`] : []), ...(a.ends ? [`Ends ${a.ends}`] : [])]);
    m.nodeW = Math.max(130, ...activities.map((a, i) => Math.max(24 + widest(a.name, 13), 24 + Math.max(...small[i].map(t => whole(t, 11))))));
    m.nameLines = activities.map(a => wrap(a.name, m.nodeW - 24, 13)); m.small = small;
    m.nodeH = 12 + 17 * Math.max(...m.nameLines.map(l => l.length)) + 2 + 14 * Math.max(...small.map(l => l.length));
    const selfEdges = edges.map((e, i) => e.from === e.to ? i : -1).filter(i => i >= 0), backEdges = edges.map((e, i) => lay.back[i] && e.from !== e.to ? i : -1).filter(i => i >= 0);
    const fwd = edges.map((e, i) => lay.back[i] ? -1 : i).filter(i => i >= 0), adjacent = fwd.filter(i => lay.rank[edges[i].to] === lay.rank[edges[i].from] + 1), skips = fwd.filter(i => lay.rank[edges[i].to] > lay.rank[edges[i].from] + 1);
    const B = backEdges.length, S = skips.length, padY = B ? 48 : 0, laneL = B ? 40 + 14 * B : 0, gapX = 72;
    const rowW = n => n * m.nodeW + (n - 1) * gapX, rowsW = Math.max(...rows.map(r => rowW(r.length)));
    const rightReserve = Math.max(selfEdges.length ? 56 : 0, S ? 60 + 14 * S : 0), graphW = laneL + rowsW + rightReserve, areaLeft = 32 + laneL, areaRight = areaLeft + rowsW;
    m.pos = acts.map(() => ({x: 0, y: 0})); rows.forEach((row, r) => row.forEach((a, k) => { m.pos[a] = {x: areaLeft + (rowsW - rowW(row.length)) / 2 + k * (m.nodeW + gapX), y: m.gTop + padY + r * (m.nodeH + 64)}; }));
    m.graphBottom = m.gTop + 2 * padY + R * m.nodeH + (R - 1) * 64; m.graphW = graphW; m.wide = Math.max(m.wide, graphW);
    // Section 6: the ports, the arrows and their labels.
    const portOut = {}, portIn = {};
    acts.forEach((_, a) => {
        const outs = edges.map((e, i) => e.from === a && e.to !== a ? i : -1).filter(i => i >= 0).sort((p, q) => lay.rank[edges[p].to] - lay.rank[edges[q].to] || edges[p].to - edges[q].to || p - q);
        outs.forEach((i, j) => { portOut[i] = m.pos[a].x + m.nodeW * (j + 1) / (outs.length + 1); });
        const ins = edges.map((e, i) => e.to === a && e.from !== a ? i : -1).filter(i => i >= 0).sort((p, q) => lay.rank[edges[p].from] - lay.rank[edges[q].from] || edges[p].from - edges[q].from || p - q);
        ins.forEach((i, j) => { portIn[i] = m.pos[a].x + m.nodeW * (j + 1) / (ins.length + 1); });
    });
    const maxCount = Math.max(...edges.map(e => e.count)), bySkip = [...skips].sort((a, b) => (lay.rank[edges[a].to] - lay.rank[edges[a].from]) - (lay.rank[edges[b].to] - lay.rank[edges[b].from]) || a - b);
    const byBack = [...backEdges].sort((a, b) => (lay.rank[edges[a].from] - lay.rank[edges[a].to]) - (lay.rank[edges[b].from] - lay.rank[edges[b].to]) || a - b);
    m.arrows = edges.map((e, i) => {
        const width = r2(1 + 3 * e.count / maxCount), dashed = lay.back[i], A = m.pos[e.from], Z = m.pos[e.to], lw = whole(String(e.count), 12);
        if (e.from === e.to) { const xr = A.x + m.nodeW, yA = A.y + .3 * m.nodeH, yB = A.y + .7 * m.nodeH; return {i, kind: 'self', width, dashed, count: e.count, numbers: [xr, yA, xr + 34, yA, xr + 34, yB, xr + 10, yB], tip: [xr, yB], dir: [-1, 0], label: [xr + 30 + lw / 2, (yA + yB) / 2]}; }
        const sx = portOut[i], tx = portIn[i], sy = A.y + m.nodeH, ty = Z.y;
        if (adjacent.includes(i)) {
            const j = adjacent.filter(k => lay.rank[edges[k].from] === lay.rank[e.from]).indexOf(i), t = (1 + j % 3) / 4, len = Math.hypot(tx - sx, ty - sy), dir = [(tx - sx) / len, (ty - sy) / len];
            return {i, kind: 'straight', width, dashed, count: e.count, numbers: [sx, sy, tx - 10 * dir[0], ty - 10 * dir[1]], tip: [tx, ty], dir, label: [sx + t * (tx - sx), sy + t * (ty - sy)]};
        }
        const down = !dashed, k = (down ? bySkip : byBack).indexOf(i), n = down ? S : B, laneX = down ? areaRight + 48 + 14 * k : areaLeft - 20 - 14 * k;
        const c1 = sy + 10 + 4 * (k % 8), c2 = ty - 10 - 4 * (k % 8);
        return {i, kind: down ? 'skip' : 'back', width, dashed, count: e.count, numbers: [sx, sy, c1, laneX, c2, tx, ty - 10], tip: [tx, ty], dir: [0, 1], label: [laneX, c1 + (c2 - c1) * (k + 1) / (n + 1)]};
    });
    // Section 7: the tables.
    const tables = [];
    const cellShare = k => `${k} (${pct(k, total)})`;
    const defs = [
        {id: 'activities', title: 'Activities', heads: ['Activity', 'Events', 'Starts', 'Ends'], kinds: 'tnnn', mins: [120, 72, 72, 72], aligns: 'lccc', heavy: true, rows: [...activities.map(a => [a.name, String(a.events), cellShare(a.starts), cellShare(a.ends)]), ['All activities', String(activities.reduce((s, a) => s + a.events, 0)), cellShare(total), cellShare(total)]]},
        {id: 'variants', title: 'Variants', heads: ['Variant', 'Sequence', 'Cases', 'Share'], kinds: 'ntnn', mins: [72, 240, 72, 72], aligns: 'clcc', rows: variants.map(v => [v.id, v.trace.join(' > '), String(v.count), v.share])},
        {id: 'cases', title: 'Cases', heads: ['Case', 'Variant', 'Events', 'First event', 'Last event'], kinds: 'tnnnn', mins: [120, 72, 72, 72, 72], aligns: 'lcccc', rows: caseRows},
    ];
    for (const t of defs) t.widths = t.heads.map((h, k) => Math.max(t.mins[k], 12 + Math.max(widest(h, 11), ...t.rows.map(r => t.kinds[k] === 'n' ? whole(r[k], 12) : widest(r[k], 12)))));
    const vt = defs[1]; vt.widths[1] = Math.max(vt.widths[1], m.wide - vt.widths.reduce((s, w, k) => k === 1 ? s : s + w, 0));
    for (const t of defs) m.wide = Math.max(m.wide, t.widths.reduce((s, w) => s + w, 0));
    let y = m.graphBottom;
    for (const t of defs) {
        t.y = y + 24; t.headLines = t.heads.map((h, k) => wrap(h, t.widths[k] - 12, 11)); t.hT = Math.max(24, 12 + 14 * Math.max(...t.headLines.map(l => l.length))); t.yHead = t.y + 15 + 6;
        let yy = t.yHead + t.hT; t.rowBoxes = t.rows.map(r => { const cells = r.map((v, k) => wrap(v, t.widths[k] - 12, 12)), h = Math.max(28, 12 + 15 * Math.max(...cells.map(l => l.length))), box = {y: yy, h, cells}; yy += h; return box; });
        t.width = t.widths.reduce((s, w) => s + w, 0); t.bottom = yy; y = yy; tables.push(t);
    }
    m.tables = tables;
    // Section 9: the lists.
    m.sections = []; const bandText = m.wide - 24;
    const add = (title, lines) => { if (!lines.length) return; y += 16; const wrapped = lines.map(l => wrap(l, bandText, 11)), h = 15 + 6 + wrapped.reduce((a, w) => a + 14 * w.length + 2, 0); m.sections.push({title, y, h, wrapped}); y += h; };
    add('Notes', notes); add('Not drawn', notDrawn);
    return m;
}
const near = (a, b, e = .6) => Math.abs(a - b) < e;
const items = scene => scene.items.slice(1);
const textsOf = item => item.primitives.filter(p => p.kind === 'text').flatMap(p => p.runs);
const find = (scene, x, y, w, h, pred = () => true) => items(scene).find(i => near(i.bounds.x, x) && near(i.bounds.y, y) && near(i.bounds.width, w) && near(i.bounds.height, h) && pred(i));
const hasText = (item, text, x, y, anchor) => textsOf(item).some(r => r.text === text && near(r.x, x) && near(r.y, y) && (anchor === undefined || (r.style['text-anchor'] ?? 'start') === anchor));
const numbers = d => (d.match(/-?\d+\.?\d*/g) ?? []).map(Number);
const pathsOf = scene => items(scene).flatMap(i => i.primitives.filter(p => p.kind === 'path'));
const sameNumbers = (a, b, e = .02) => a.length === b.length && a.every((v, k) => near(v, b[k], e));
function checkCase(slug) {
    const m = model(slug), scene = load(slug);
    assert.ok(items(scene).some(i => textsOf(i).some(r => r.text === m.caption && near(r.x, 40) && near(r.y, 83))), `${slug}: caption ${m.caption}`);
    assert.ok(find(scene, 32, 64, m.captionW, 28), `${slug}: caption strip`);
    if (!m.activities.length) { assert.ok(!items(scene).some(i => textsOf(i).some(r => r.text === 'Directly-follows graph')), `${slug}: no graph when no activity`); return; }
    const state = find(scene, 32, 100, whole(STATEMENT, 12), 15); assert.ok(state && hasText(state, STATEMENT, 32, 112), `${slug}: the statement`);
    const gt = items(scene).find(i => textsOf(i).some(r => r.text === 'Directly-follows graph' && near(r.x, 32) && near(r.y, m.yG + 13))); assert.ok(gt, `${slug}: graph heading`);
    const rd = find(scene, 32, m.yR, 720, 14 * m.readLines.length); assert.ok(rd, `${slug}: reading lines`); m.readLines.forEach((l, k) => assert.ok(hasText(rd, l, 32, m.yR + 11 + 14 * k), `${slug}: reading line ${k}`));
    // the boxes
    m.activities.forEach((a, i) => {
        const p = m.pos[i], item = find(scene, p.x, p.y, m.nodeW, m.nodeH); assert.ok(item, `${slug}: box of ${a.name} at ${p.x},${p.y}`);
        m.nameLines[i].forEach((l, k) => assert.ok(hasText(item, l, p.x + 12, p.y + 6 + 13 + 17 * k), `${slug}: name line ${l}`));
        const sy = p.y + 6 + 17 * m.nameLines[i].length + 2; m.small[i].forEach((l, k) => assert.ok(hasText(item, l, p.x + 12, sy + 11 + 14 * k), `${slug}: ${a.name}: ${l}`));
    });
    // the arrows: the line, the head, the count label
    const paths = pathsOf(scene);
    for (const a of m.arrows) {
        const line = paths.find(p => !/Z$/.test(p.d) && sameNumbers(numbers(p.d), a.numbers) && near(p.paint['stroke-width'], a.width, .006) && ((p.paint['stroke-dasharray'] === '6 3') === a.dashed));
        assert.ok(line, `${slug}: arrow ${a.kind} ${a.i} ${JSON.stringify(a.numbers)} width ${a.width}`);
        const [tx, ty] = a.tip, [dx, dy] = a.dir;
        assert.ok(paths.some(p => /Z$/.test(p.d) && sameNumbers(numbers(p.d), [tx, ty, tx - 10 * dx - 4 * dy, ty - 10 * dy + 4 * dx, tx - 10 * dx + 4 * dy, ty - 10 * dy - 4 * dx])), `${slug}: head of arrow ${a.i}`);
        const lw = whole(String(a.count), 12), holder = items(scene).find(i => hasText(i, String(a.count), a.label[0], a.label[1] + 4, 'middle') && i.primitives.some(p => p.kind === 'path' && p.paint.fill === (m.dark ? '#ffffff' : '#ffffff') && numbers(p.d)[0] !== undefined && near(numbers(p.d)[0], a.label[0] - lw / 2 + 4) && near(numbers(p.d)[1], a.label[1] - 9)));
        assert.ok(holder, `${slug}: count label ${a.count} of arrow ${a.i}`);
    }
    // the tables
    for (const t of m.tables) {
        assert.ok(items(scene).some(i => textsOf(i).some(r => r.text === t.title && near(r.x, 32) && near(r.y, t.y + 13))), `${slug}: heading ${t.title}`);
        const head = find(scene, 32, t.yHead, t.width, t.hT); assert.ok(head, `${slug}: ${t.id} head`);
        let x = 32; t.heads.forEach((h, k) => { t.headLines[k].forEach((l, j) => assert.ok(hasText(head, l, t.aligns[k] === 'l' ? x + 6 : x + t.widths[k] / 2, t.yHead + 6 + 11 + 14 * j, t.aligns[k] === 'l' ? 'start' : 'middle'), `${slug}: ${t.id} column ${h}`)); x += t.widths[k]; });
        t.rowBoxes.forEach((rb, ri) => {
            const row = find(scene, 32, rb.y, t.width, rb.h); assert.ok(row, `${slug}: ${t.id} row ${ri}`);
            let cx = 32; rb.cells.forEach((ls, k) => { ls.forEach((l, j) => { if (l) assert.ok(hasText(row, l, t.aligns[k] === 'l' ? cx + 6 : cx + t.widths[k] / 2, rb.y + 6 + 12 + 15 * j, t.aligns[k] === 'l' ? 'start' : 'middle'), `${slug}: ${t.id} cell ${l}`); }); cx += t.widths[k]; });
        });
        assert.ok(near(t.bottom, t.rowBoxes.at(-1)?.y + t.rowBoxes.at(-1)?.h || t.yHead + t.hT), `${slug}: ${t.id} bottom`);
    }
    // the lists
    for (const s of m.sections) {
        const item = items(scene).find(i => textsOf(i).some(r => r.text === s.title && near(r.x, 32) && near(r.y, s.y + 15))); assert.ok(item, `${slug}: list ${s.title}`);
        near(item.bounds.height, s.h) || assert.fail(`${slug}: list ${s.title} height ${item.bounds.height} against ${s.h}`);
        let yy = s.y + 15 + 6; for (const w of s.wrapped) { w.forEach((t, k) => assert.ok(hasText(item, t, 44, yy + 11 + 14 * k), `${slug}: ${s.title} line ${t}`)); yy += 14 * w.length + 2; }
    }
}
test('the worked example of the chapter: rows, arrows, variants, shares and the numbers of the tables', () => {
    const m = model('pdiscovery-worked');
    assert.equal(m.caption, '3 cases, 9 events, 4 activities, 2 variants');
    assert.deepEqual(m.activities.map(a => [a.name, a.events, a.starts, a.ends]), [['Register', 3, 3, 0], ['Check', 3, 0, 0], ['Approve', 2, 0, 2], ['Reject', 1, 0, 1]]);
    assert.deepEqual(m.edges.map(e => [m.activities[e.from].name, m.activities[e.to].name, e.count]), [['Register', 'Check', 3], ['Check', 'Approve', 2], ['Check', 'Reject', 1]]);
    assert.deepEqual(m.variants.map(v => [v.id, v.count, v.share]), [['V1', 2, '67%'], ['V2', 1, '33%']]);
    assert.deepEqual(m.rows, [[0], [1], [2, 3]]); assert.equal(m.R, 3);
    assert.deepEqual(m.arrows.map(a => a.width), [4, 3, 2]);
    assert.equal(m.nodeW, 130); assert.equal(m.nodeH, 12 + 17 + 2 + 14 * 2); assert.equal(m.graphBottom - m.gTop, 3 * m.nodeH + 2 * 64);
    checkCase('pdiscovery-worked');
});
test('the full log: a loop back, a self loop, a skipped row, notes, a start time and the three tables', () => {
    const m = model('pdiscovery-full');
    assert.equal(m.caption, '6 cases, 29 events, 7 activities, 5 variants');
    assert.deepEqual(m.rows.map(r => r.map(i => m.activities[i].name)), [['Receive order'], ['Check stock', 'Cancel order'], ['Pick items', 'Back-order'], ['Pack'], ['Ship']]);
    assert.deepEqual(m.arrows.map(a => a.kind).sort(), ['back', 'self', 'skip', 'straight', 'straight', 'straight', 'straight', 'straight', 'straight'].sort());
    assert.equal(m.arrows.filter(a => a.dashed).length, 2);
    assert.equal(m.notes.length, 3);
    checkCase('pdiscovery-full');
});
test('the walk and the rows: loops, self loops, skips, lanes, splits, several starts, a cycle and a single case', () => {
    assert.deepEqual(model('pdiscovery-loop').arrows.filter(a => a.dashed).map(a => a.kind), ['back']);
    assert.equal(model('pdiscovery-self').arrows.filter(a => a.kind === 'self').length, 1);
    assert.equal(model('pdiscovery-skip').arrows.filter(a => a.kind === 'skip').length, 2);
    const lanes = model('pdiscovery-lanes'); assert.ok(lanes.arrows.filter(a => a.kind === 'skip').length >= 2 && lanes.arrows.filter(a => a.kind === 'back').length >= 2);
    assert.deepEqual(model('pdiscovery-split').rows.map(r => r.length), [1, 2, 1]);
    assert.deepEqual(model('pdiscovery-two-starts').rows.map(r => r.map(i => model('pdiscovery-two-starts').activities[i].name)), [['Intake', 'Referral'], ['Review'], ['Close']]);
    assert.deepEqual(model('pdiscovery-cycle').rows, [[0], [1], [2]]); assert.deepEqual(model('pdiscovery-cycle').arrows.map(a => a.dashed), [false, false, true]);
    assert.equal(model('pdiscovery-one-event').arrows.length, 0); assert.deepEqual(model('pdiscovery-single').rows, [[0, 1, 2, 3, 4]]);
    for (const slug of ['pdiscovery-loop', 'pdiscovery-self', 'pdiscovery-skip', 'pdiscovery-lanes', 'pdiscovery-split', 'pdiscovery-two-starts', 'pdiscovery-cycle', 'pdiscovery-one-event', 'pdiscovery-single']) checkCase(slug);
});
test('order, times, shares, variants, numbers and the thickness of lines', () => {
    assert.deepEqual(model('pdiscovery-order').variants[0].trace, ['Register', 'Check', 'Approve']);
    const t = model('pdiscovery-time-forms'); assert.deepEqual(t.caseRows, [['C1', 'V1', '4', '2026-03-02', '2026-03-03T00:00Z']]);
    assert.deepEqual(model('pdiscovery-percent').activities.map(a => [a.name, a.starts]), [['Intake', 3], ['Close', 0], ['Referral', 2], ['Walk-in', 3], ['Review', 0]]);
    assert.deepEqual(model('pdiscovery-percent').variants.map(v => v.share), ['38%', '25%', '25%', '13%']);
    assert.deepEqual(model('pdiscovery-variants-order').variants.map(v => [v.id, v.count]), [['V1', 3], ['V2', 1], ['V3', 1]]);
    assert.deepEqual(model('pdiscovery-variants-order').variants.map(v => v.trace[1]), ['B', 'C', 'D']);
    assert.deepEqual(model('pdiscovery-numbers').activities.map(a => a.name), ['1', '2', '3']);
    assert.deepEqual(model('pdiscovery-counts').arrows.map(a => a.width), [4, 2.06, 1.88, 1.18]);
    for (const slug of ['pdiscovery-order', 'pdiscovery-time-forms', 'pdiscovery-start', 'pdiscovery-notes', 'pdiscovery-titles', 'pdiscovery-percent', 'pdiscovery-variants-order', 'pdiscovery-numbers', 'pdiscovery-counts']) checkCase(slug);
});
test('what is not read or not drawn: names, kinds, missing and wrong values, strays, limits, an empty log, long names', () => {
    assert.equal(model('pdiscovery-similar').activities.length, 3); assert.equal(model('pdiscovery-similar').total, 2);
    assert.equal(model('pdiscovery-kind').events, 2); assert.equal(model('pdiscovery-missing').events, 1); assert.equal(model('pdiscovery-bad-time').events, 1);
    assert.equal(model('pdiscovery-limit-events').events, 500); assert.equal(model('pdiscovery-limit-cases').total, 60); assert.equal(model('pdiscovery-limit-activities').activities.length, 30);
    assert.equal(model('pdiscovery-empty').caption, '0 cases, 0 events, 0 activities, 0 variants');
    for (const slug of ['pdiscovery-similar', 'pdiscovery-tie', 'pdiscovery-duplicate', 'pdiscovery-kind', 'pdiscovery-missing', 'pdiscovery-bad-time', 'pdiscovery-stray', 'pdiscovery-limit-events', 'pdiscovery-limit-cases', 'pdiscovery-limit-activities', 'pdiscovery-empty', 'pdiscovery-long', 'pdiscovery-notes-element', 'pdiscovery-large']) checkCase(slug);
});
test('the text under the picture says what is not read and why', () => {
    const lines = slug => items(load(slug)).filter(i => textsOf(i).some(r => r.text === 'Not drawn')).flatMap(textsOf).map(r => r.text).join('\n');
    assert.match(lines('pdiscovery-kind'), /Not read \(kind written: step\)/); assert.match(lines('pdiscovery-kind'), /Not read \(no kind written\): title Unfinished/);
    assert.match(lines('pdiscovery-missing'), /Event not read \(no case written\)/); assert.match(lines('pdiscovery-missing'), /Event not read \(no activity written\).*Which activity\?/); assert.match(lines('pdiscovery-missing'), /Event not read \(no finish time written\)/);
    assert.match(lines('pdiscovery-bad-time'), /finish time not read/); assert.match(lines('pdiscovery-bad-time'), /start time not read/); assert.match(lines('pdiscovery-bad-time'), /start time after the finish time/);
    assert.match(lines('pdiscovery-stray'), /Not read \(a container\): A group/); assert.match(lines('pdiscovery-stray'), /Not read \(a relation\)/);
    assert.match(lines('pdiscovery-limit-events'), /over the limit of 500 events/); assert.match(lines('pdiscovery-limit-cases'), /over the limit of 60 cases/); assert.match(lines('pdiscovery-limit-activities'), /over the limit of 30 activities/);
    assert.match(lines('pdiscovery-titles'), /Event titles are not drawn \(2 events read have one\)/); assert.match(lines('pdiscovery-start'), /Start times are not used in this view \(2 events read carry one\)/);
});
test('the picture says it is observed and builds no model, no judgement and no cause', () => {
    for (const slug of ['pdiscovery-full', 'pdiscovery-loop', 'pdiscovery-large']) {
        const drawn = items(load(slug)).flatMap(textsOf).map(r => r.text);
        assert.ok(drawn.includes(STATEMENT), `${slug}: the statement`);
        for (const word of ['recommend', 'should', 'bottleneck', 'deviation', 'compliant', 'conforms', 'slow', 'wrong', 'rare', 'cause', 'BPMN', 'delay']) assert.ok(!new RegExp(`\\b${word}\\b`, 'i').test(drawn.join('\n')), `${slug}: no drawn text says ${word}`);
    }
});
test('the dark theme keeps the graph readable and the large case has no overlapping boxes', () => {
    const d = load('pdiscovery-dark'), light = load('pdiscovery-full'), m = model('pdiscovery-full');
    const fill = scene => find(scene, m.pos[0].x, m.pos[0].y, m.nodeW, m.nodeH).primitives[0].paint.fill;
    assert.notEqual(fill(d), fill(light), 'the boxes are repaired for the dark page');
    checkCase('pdiscovery-full');
    const big = model('pdiscovery-large'), boxes = big.pos.map(p => ({x: p.x, y: p.y, width: big.nodeW, height: big.nodeH}));
    for (let a = 0; a < boxes.length; a++) for (let b = a + 1; b < boxes.length; b++) { const p = boxes[a], q = boxes[b]; assert.ok(p.x + p.width <= q.x + .01 || q.x + q.width <= p.x + .01 || p.y + p.height <= q.y + .01 || q.y + q.height <= p.y + .01, `${a} overlaps ${b}`); }
});
