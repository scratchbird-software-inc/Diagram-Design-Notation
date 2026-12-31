import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';

// Recomputes the worked example and other cases of standard/presentation/rendering-process-performance.md. The model is written from the chapter, not from the code or from the shared module: it reads the events from the authored data
// of the case (section 1), builds cases, variants and durations (sections 2 and 3), writes lengths of time (section 3), sizes the four tables (section 4) and the lists (section 6), then looks for the item, the text and the
// position of the model in the committed scene of the case. The inputs are the conformance cases themselves (tooling/website/conformance-cases.mjs).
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
const str = v => v === undefined || v === null ? '' : String(v).trim();
// Section 1: a time is read as UTC; a day that does not exist is not read.
export function readTime(t) {
    const m = /^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2})(?::(\d{2}))?)?Z?$/.exec(t); if (!m) return undefined;
    const [y, mo, d, h, mi, s] = [m[1], m[2], m[3], m[4] ?? 0, m[5] ?? 0, m[6] ?? 0].map(Number);
    if (mo < 1 || mo > 12 || d < 1 || h > 23 || mi > 59 || s > 59) return undefined;
    const ms = Date.UTC(y, mo - 1, d, h, mi, s), back = new Date(ms);
    return back.getUTCFullYear() === y && back.getUTCMonth() === mo - 1 && back.getUTCDate() === d ? ms : undefined;
}
// Section 3: a length of time.
export function length(ms) {
    const total = Math.round(ms / 1000); if (total < 60) return `${total} s`;
    const minutes = Math.round(total / 60), parts = [], d = Math.floor(minutes / 1440), h = Math.floor(minutes % 1440 / 60), mi = minutes % 60;
    if (d) parts.push(`${d} d`); if (h) parts.push(`${h} h`); if (mi || !parts.length) parts.push(`${mi} min`);
    return parts.join(' ');
}
const stats = xs => ({min: Math.min(...xs), mean: xs.reduce((a, b) => a + b, 0) / xs.length, max: Math.max(...xs)});
export function model(slug) {
    const c = cases.find(x => x.slug === slug), dark = c.view?.style?.theme === 'night';
    const objects = c.elements.filter(e => e.role === 'object'), keys = new Set(objects.map(e => e.id)), x = e => e.def?.metadata?.x_pperformance ?? {};
    const rejected = new Map(), ready = [];
    const label = e => [str(e.title), str(x(e).case), str(x(e).activity)].filter(Boolean).join(', ') || 'an event with nothing written';
    const reject = (i, e, why) => rejected.set(i, `Event not read (${why}): ${label(e)}${str(x(e).note) ? ': ' + str(x(e).note) : ''}`);
    objects.forEach((e, i) => {
        const k = str(x(e).kind);
        if (!k) return reject(i, e, 'no kind written'); if (k !== 'event') return reject(i, e, `kind written: ${k}`);
        const why = []; if (!str(x(e).case)) why.push('case not written'); if (!str(x(e).activity)) why.push('activity not written'); if (!str(x(e).at)) why.push('finish time not written');
        if (why.length) return reject(i, e, why.join(', '));
        ready.push({e, i});
    });
    const good = [], caseIds = [], activities = [];
    for (const {e, i} of ready) {
        const at = readTime(str(x(e).at)); if (at === undefined) { reject(i, e, `finish time not read: ${str(x(e).at)}`); continue; }
        let start; if (str(x(e).start)) { start = readTime(str(x(e).start)); if (start === undefined) { reject(i, e, `start time not read: ${str(x(e).start)}`); continue; } if (start > at) { reject(i, e, 'start is after finish'); continue; } }
        if (good.length >= 500) { reject(i, e, 'past the limit of 500 events'); continue; }
        if (!caseIds.includes(str(x(e).case)) && caseIds.length >= 60) { reject(i, e, 'past the limit of 60 cases'); continue; }
        if (!activities.includes(str(x(e).activity)) && activities.length >= 30) { reject(i, e, 'past the limit of 30 activities'); continue; }
        if (!caseIds.includes(str(x(e).case))) caseIds.push(str(x(e).case)); if (!activities.includes(str(x(e).activity))) activities.push(str(x(e).activity));
        good.push({e, i, id: e.id, caseId: str(x(e).case), activity: str(x(e).activity), at, atText: str(x(e).at), start, startText: start === undefined ? undefined : str(x(e).start)});
    }
    const cs = caseIds.map(id => {
        const evs = good.filter(g => g.caseId === id).sort((a, b) => a.at - b.at || a.i - b.i), first = Math.min(...evs.map(g => g.start ?? g.at)), last = evs.at(-1).at, fe = evs.find(g => (g.start ?? g.at) === first);
        return {id, evs, trace: evs.map(g => g.activity), from: fe.startText ?? fe.atText, to: evs.at(-1).atText, elapsed: last - first};
    });
    const groups = []; for (const k of cs) { const g = groups.find(v => JSON.stringify(v.trace) === JSON.stringify(k.trace)); if (g) g.cases.push(k); else groups.push({trace: k.trace, cases: [k]}); }
    const variants = groups.map((g, i) => ({g, i})).sort((a, b) => b.g.cases.length - a.g.cases.length || a.i - b.i).map(({g}, n) => ({label: 'V' + (n + 1), trace: g.trace, cases: g.cases, ...stats(g.cases.map(k => k.elapsed))}));
    for (const k of cs) k.variant = variants.findIndex(v => v.cases.includes(k));
    const all = cs.length ? {n: cs.length, ...stats(cs.map(k => k.elapsed))} : undefined;
    const evAll = cs.flatMap(k => k.evs);
    const acts = activities.map(name => { const mine = evAll.filter(g => g.activity === name), d = mine.filter(g => g.start !== undefined).map(g => g.at - g.start); return {name, n: mine.length, m: d.length, ...(d.length ? stats(d) : {})}; });
    const notes = good.filter(g => str(g.e.title) || str(x(g.e).note)).map(g => `${g.caseId}, ${g.activity}, ${g.atText}: ${str(g.e.title)}${str(g.e.title) && str(x(g.e).note) ? ' - ' : ''}${str(x(g.e).note)}`);
    const notDrawn = [...rejected.entries()].sort((a, b) => a[0] - b[0]).map(r => r[1]);
    const caption = `${plural(evAll.length, 'event', 'events')}, ${plural(cs.length, 'case', 'cases')}, ${plural(variants.length, 'variant', 'variants')}`;
    const tables = [];
    if (cs.length) {
        tables.push({id: 'variants', title: 'Variants', heads: ['Variant', 'Path', 'Cases', 'Min', 'Mean', 'Max'], minW: [90, 260, 60, 120, 120, 120], heavyLast: true,
            rows: [...variants.map(v => [v.label, v.trace.join(' > '), String(v.cases.length), length(v.min), length(v.mean), length(v.max)]), ['All cases', '', String(all.n), length(all.min), length(all.mean), length(all.max)]]});
        tables.push({id: 'cases', title: 'Cases', heads: ['Case', 'Variant', 'Events', 'From', 'To', 'Elapsed'], minW: [100, 70, 60, 150, 150, 120], heavyLast: false, rows: cs.map(k => [k.id, variants[k.variant].label, String(k.evs.length), k.from, k.to, length(k.elapsed)])});
        tables.push({id: 'activities', title: 'Activity durations', heads: ['Activity', 'Events', 'Measured', 'Min', 'Mean', 'Max'], minW: [140, 60, 80, 120, 120, 120], heavyLast: false,
            rows: acts.map(a => [a.name, String(a.n), String(a.m), ...(a.m ? [a.min, a.mean, a.max].map(length) : ['not measured', 'not measured', 'not measured'])])});
        tables.push({id: 'events', title: 'Events', heads: ['Case', 'Activity', 'Start', 'Finish', 'Duration'], minW: [100, 140, 150, 150, 120], heavyLast: false,
            rows: evAll.map(g => [g.caseId, g.activity, g.startText ?? 'not written', g.atText, g.start === undefined ? 'not measured' : length(g.at - g.start)])});
    }
    // Section 4: the tables.
    const laid = tables.map(t => {
        const cw = t.heads.map((h, k) => Math.max(t.minW[k], 12 + Math.max(widest(h, 11), ...t.rows.map(r => widest(r[k], 12))))), tw = cw.reduce((a, b) => a + b, 0);
        const hl = t.heads.map((h, k) => wrap(h, cw[k] - 12, 11)), hT = Math.max(24, 12 + 14 * Math.max(...hl.map(l => l.length)));
        const rl = t.rows.map(r => r.map((v, k) => wrap(v, cw[k] - 12, 12))), rh = rl.map(r => Math.max(24, 12 + 15 * Math.max(1, ...r.map(l => l.length))));
        return {...t, cw, tw, hl, hT, rl, rh, xs: cw.map((_, k) => 32 + cw.slice(0, k).reduce((a, b) => a + b, 0))};
    });
    const captionW = whole(caption, 13) + 16, wide = Math.max(captionW, 360, ...laid.map(t => t.tw));
    const fixed = ['Times are read as UTC. The elapsed time of a case runs from its first start or finish to its last finish; the duration of an event is its finish minus its start.',
        'An activity with no start written is not measured: nothing is estimated, no waiting or service time is inferred and no bottleneck is named.'];
    const fl = fixed.map(t => wrap(t, wide - 24, 11)), fh = fl.reduce((a, w) => a + 14 * w.length + 2, 0);
    let y = 64 + 28 + 8 + fh; const items = [];
    for (const t of laid) {
        y += 16; t.yTitle = y; y += 15 + 6; t.yHead = y; y += t.hT; t.rowsY = t.rows.map((_, ri) => { const at = y; y += t.rh[ri]; return at; });
    }
    const sections = []; const section = (title, id, lines) => { if (!lines.length) return; y += 16; const wr = lines.map(l => wrap(l, wide - 24, 11)), h = 15 + 6 + wr.reduce((a, w) => a + 14 * w.length + 2, 0); sections.push({title, id, y, h, wr}); y += h; };
    section('Notes', 'notes', notes); section('Not drawn', 'undrawn', notDrawn);
    return {c, dark, caption, captionW, wide, fixed, fl, fh, laid, sections, variants, cs, all, acts, notes, notDrawn, evAll, rejected};
}
const near = (a, b) => Math.abs(a - b) < .6;
const items = scene => scene.items.slice(1);
const textsOf = item => item.primitives.filter(p => p.kind === 'text').flatMap(p => p.runs);
const itemAt = (scene, x, y, w, h) => items(scene).find(i => near(i.bounds.x, x) && near(i.bounds.y, y) && near(i.bounds.width, w) && near(i.bounds.height, h));
const listed = item => textsOf(item).map(r => [r.text, r.x, r.y].join('|'));
function checkCase(slug) {
    const m = model(slug), scene = load(slug);
    const strip = itemAt(scene, 32, 64, m.captionW, 28); assert.ok(strip, `${slug}: the caption strip`); assert.deepEqual(listed(strip), [[m.caption, 40, 83].join('|')], `${slug}: caption ${m.caption}`);
    const rule = itemAt(scene, 32, 100, m.wide, m.fh); assert.ok(rule, `${slug}: the two fixed lines`);
    const expectedRule = []; let fy = 100; m.fl.forEach(w => { w.forEach((l, k) => expectedRule.push([l, 32, fy + 11 + 14 * k].join('|'))); fy += 14 * w.length + 2; }); assert.deepEqual(listed(rule), expectedRule, `${slug}: the fixed lines`);
    for (const t of m.laid) {
        const title = itemAt(scene, 32, t.yTitle, whole(t.title, 13), 15); assert.ok(title, `${slug}: the heading ${t.title}`); assert.deepEqual(listed(title), [[t.title, 32, t.yTitle + 13].join('|')], `${slug}: the heading text ${t.title}`);
        const head = itemAt(scene, 32, t.yHead, t.tw, t.hT); assert.ok(head, `${slug}: the heading row of ${t.title}`);
        assert.deepEqual(listed(head), t.heads.flatMap((_, c) => t.hl[c].map((l, k) => [l, t.xs[c] + 6, t.yHead + 6 + 11 + 14 * k].join('|'))), `${slug}: the headings of ${t.title}`);
        t.rows.forEach((r, ri) => {
            const y = t.rowsY[ri], item = itemAt(scene, 32, y, t.tw, t.rh[ri]); assert.ok(item, `${slug}: ${t.title} row ${ri}`);
            assert.deepEqual(listed(item), r.flatMap((_, c) => t.rl[ri][c].map((l, k) => [l, t.xs[c] + 6, y + 6 + 12 + 15 * k].join('|'))), `${slug}: ${t.title} row ${ri} ${r.join(' / ')}`);
            const fills = item.primitives.filter(p => p.kind === 'path' && p.paint?.fill).map(p => p.paint.fill), heavy = t.heavyLast && ri === t.rows.length - 1;
            assert.ok(fills.every(f => f === (heavy ? (m.dark ? '#16233a' : '#e2e8f0') : '#ffffff') || (m.dark && !heavy && f === '#394b63')), `${slug}: fill of ${t.title} row ${ri}: ${fills}`);
        });
    }
    for (const s of m.sections) {
        const item = itemAt(scene, 32, s.y, m.wide, s.h); assert.ok(item, `${slug}: the section ${s.title}`);
        const expected = [[s.title, 32, s.y + 15].join('|')]; let ly = s.y + 15 + 6; s.wr.forEach(w => { w.forEach((l, k) => expected.push([l, 44, ly + 11 + 14 * k].join('|'))); ly += 14 * w.length + 2; });
        assert.deepEqual(listed(item), expected, `${slug}: the section ${s.title}`);
    }
    if (!m.laid.length) assert.equal(items(scene).filter(i => i.bounds.y > 160).length, 0, `${slug}: no table`);
    return m;
}
test('the worked example of the chapter: eleven events, four cases, two variants, elapsed times, activity durations', () => {
    const m = checkCase('pperf-worked'), min = n => n * 60000;
    assert.equal(m.caption, '11 events, 4 cases, 2 variants');
    assert.deepEqual(m.cs.map(k => [k.id, k.elapsed]), [['A', min(120)], ['B', min(120)], ['C', min(10)], ['D', min(1440)]]);
    assert.deepEqual(m.variants.map(v => [v.label, v.trace.join('>'), v.cases.length, length(v.min), length(v.mean), length(v.max)]), [['V1', 'Register>Check>Approve', 3, '2 h', '9 h 20 min', '1 d'], ['V2', 'Register>Reject', 1, '10 min', '10 min', '10 min']]);
    assert.deepEqual([m.all.n, length(m.all.min), length(m.all.mean), length(m.all.max)], [4, '10 min', '7 h 3 min', '1 d']);
    assert.deepEqual(m.acts.map(a => [a.name, a.n, a.m]), [['Register', 4, 0], ['Check', 3, 3], ['Approve', 3, 0], ['Reject', 1, 0]]);
    assert.deepEqual([length(m.acts[1].min), length(m.acts[1].mean), length(m.acts[1].max)], ['15 min', '35 min', '1 h']);
    assert.equal(m.laid[0].cw[0], 90); assert.equal(m.laid[0].tw, 90 + 260 + 60 + 120 * 3);
});
test('a full log, one case, no start, every start, dates only, seconds, days and rounding', () => {
    for (const slug of ['pperf-full', 'pperf-one-case', 'pperf-no-start', 'pperf-all-start', 'pperf-dates', 'pperf-seconds', 'pperf-days', 'pperf-rounding', 'pperf-zero-duration', 'pperf-utc']) checkCase(slug);
    const a = model('pperf-all-start'); assert.equal(a.cs[0].from, '2026-03-02T08:00'); assert.equal(length(a.cs[0].elapsed), '2 h');
    const n = model('pperf-no-start'); assert.ok(n.acts.every(x => x.m === 0)); assert.ok(n.laid[2].rows.every(r => r.slice(3).every(v => v === 'not measured')));
    const d = model('pperf-dates'); assert.deepEqual(d.cs.map(k => length(k.elapsed)), ['1 d', '2 d', '0 s']);
    const s = model('pperf-seconds'); assert.deepEqual(s.cs.map(k => length(k.elapsed)), ['30 s', '0 s', '59 s', '1 min']);
    const r = model('pperf-rounding'); assert.deepEqual(r.variants.map(v => [v.trace.join('>'), length(v.mean)]), [['Go>Stop', '1 min'], ['Quick>Done', '31 s']]);
    assert.equal(length(80000), '1 min'); assert.equal(length(90000), '2 min'); assert.equal(length(30500), '31 s');
    const z = model('pperf-zero-duration'); assert.deepEqual([z.acts[0].m, length(z.acts[0].min), length(z.acts[0].max)], [1, '0 s', '0 s']);
    assert.deepEqual(model('pperf-days').cs.map(k => length(k.elapsed)), ['1 d 2 h 3 min', '2 d', '5 h', '45 min']);
});
test('order and variants: events by time, ties in the order written, variants by count then by first case, repeated activities', () => {
    for (const slug of ['pperf-order', 'pperf-ties', 'pperf-variant-order', 'pperf-repeat']) checkCase(slug);
    assert.deepEqual(model('pperf-order').cs[0].trace, ['Register', 'Check', 'Approve']);
    assert.deepEqual(model('pperf-ties').variants.map(v => v.trace.join('>')), ['Register', 'Pack>Label', 'Label>Pack']);
    assert.deepEqual(model('pperf-variant-order').variants.map(v => [v.label, v.trace.join('>'), v.cases.length]), [['V1', 'Alpha>Delta', 2], ['V2', 'Alpha>Beta', 1], ['V3', 'Alpha>Gamma', 1]]);
    assert.deepEqual(model('pperf-repeat').acts.map(a => [a.name, a.n, a.m]), [['Register', 1, 0], ['Check', 2, 2], ['Approve', 1, 0]]);
});
test('notes, a note element, long names, the empty log, the large log and the night theme', () => {
    for (const slug of ['pperf-notes', 'pperf-notes-element', 'pperf-long', 'pperf-empty', 'pperf-grid', 'pperf-dark']) checkCase(slug);
    assert.equal(model('pperf-empty').caption, '0 events, 0 cases, 0 variants'); assert.equal(model('pperf-empty').laid.length, 0);
    const g = model('pperf-grid'); assert.equal(g.cs.length, 14); assert.ok(g.variants.length >= 3); assert.ok(g.acts.some(a => a.m > 0 && a.m < a.n));
    assert.equal(model('pperf-notes').notes.length, 3);
});
test('what is wrong is left out or drawn as the chapter says', () => {
    for (const slug of ['pperf-kind-missing', 'pperf-kind-wrong', 'pperf-case-missing', 'pperf-activity-missing', 'pperf-time-missing', 'pperf-time-bad', 'pperf-start-bad', 'pperf-start-after', 'pperf-outside', 'pperf-limit-cases', 'pperf-limit-activities']) checkCase(slug);
    assert.deepEqual(model('pperf-time-bad').notDrawn.map(l => l.split(':')[0]), ['Event not read (finish time not read', 'Event not read (finish time not read', 'Event not read (finish time not read', 'Event not read (finish time not read']);
    assert.equal(model('pperf-time-bad').evAll.length, 1); assert.equal(model('pperf-start-bad').evAll.length, 1); assert.equal(model('pperf-start-after').evAll.length, 1);
    assert.equal(model('pperf-outside').evAll.length, 2); assert.equal(model('pperf-limit-cases').cs.length, 60); assert.deepEqual(model('pperf-limit-cases').notDrawn, ['Event not read (past the limit of 60 cases): K61, Go']);
    assert.equal(model('pperf-limit-activities').acts.length, 30); assert.deepEqual(model('pperf-limit-activities').notDrawn, ['Event not read (past the limit of 30 activities): A, Step 31']);
    assert.deepEqual(model('pperf-kind-wrong').notDrawn, ['Event not read (kind written: task): Not an event, A, Approve']);
    assert.deepEqual(model('pperf-time-missing').notDrawn, ['Event not read (finish time not written): A, Check']);
});
test('the heavy row and the fills take their light form under a light theme and the deep form under a dark theme', () => {
    const fillsOf = slug => new Set(items(load(slug)).flatMap(i => i.primitives.filter(p => p.kind === 'path' && p.paint?.fill).map(p => p.paint.fill)));
    const light = fillsOf('pperf-full'), dark = fillsOf('pperf-dark');
    assert.ok(light.has('#e2e8f0') && light.has('#ffffff')); assert.ok(dark.has('#16233a')); assert.ok(!dark.has('#e2e8f0'), 'no light heavy fill is left under the dark theme');
});
