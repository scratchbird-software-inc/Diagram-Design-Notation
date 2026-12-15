import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

// Recomputes the worked examples of standard/presentation/rendering-incident.md. The model is written from the chapter, not from the
// code: it reads the times, orders the entries, counts the summary and places the header, strip, rail and rows by the chapter's numbers,
// and compares them with the committed scenes.
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..');
const dir = path.join(root, 'standard/conformance/scenes');
const load = slug => JSON.parse(readFileSync(path.join(dir, readdirSync(dir).find(f => f.endsWith(`-${slug}.scene.json`))), 'utf8'));
const item = (scene, id) => scene.items.find(i => i.target === 'conf::' + id);
const viewItems = scene => scene.items.filter(i => i.target === 'view' && i.layer === 'content');
const texts = it => it.primitives.filter(p => p.kind === 'text').flatMap(p => p.runs.map(r => ({text: r.text, x: r.x, y: r.y, size: r.style['font-size'], weight: r.style['font-weight'], anchor: r.style['text-anchor'], opacity: r.style.opacity})));
const paths = it => it.primitives.filter(p => p.kind === 'path');
const ellipses = it => it.primitives.filter(p => p.kind === 'ellipse');
const R = v => Math.round(v * 100) / 100; // the scene writes path numbers to two decimals
const near = (a, b, what) => assert.ok(Math.abs(a - b) < 0.011, `${what}: ${a} vs ${b}`);
const same = (a, b, what) => { assert.deepEqual(Object.keys(a).sort(), Object.keys(b).sort(), what); for (const k of Object.keys(b)) near(a[k], b[k], `${what} ${k}`); };

// Section 2: the label estimate and wrapping.
const estimate = (text, size) => [...text].reduce((sum, ch) => sum + (/[^\u0000-ɏ]/u.test(ch) ? 1 : /[MW@#%]/.test(ch) ? .9 : /[il.,' :;]/.test(ch) ? .4 : .65) * size, 0) + 8;
function wrap(text, limit, size) {
    const lines = []; let current = '';
    for (const word of text.split(/\s+/).filter(Boolean)) { if (current && estimate(current + ' ' + word, size) > limit) { lines.push(current); current = word; } else current = current ? current + ' ' + word : word; }
    if (current) lines.push(current);
    return lines.length ? lines : [''];
}
// Section 3: reading a time (the instant in milliseconds), the order and the summary.
function read(time) {
    const m = /^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})(?::(\d{2})(?:\.(\d+))?)?(Z|[+-]\d{2}:\d{2})?$/.exec(time ?? '');
    if (!m) return undefined;
    const [y, mo, d, h, mi] = m.slice(1, 6).map(Number), s = Number(m[6] ?? 0);
    if (mo < 1 || mo > 12 || h > 23 || mi > 59 || s > 59 || d < 1 || d > new Date(Date.UTC(y, mo, 0)).getUTCDate()) return undefined; // the last day of the month, by the calendar
    let offset = 0;
    if (m[8] && m[8] !== 'Z') { const sign = m[8][0] === '-' ? -1 : 1, oh = Number(m[8].slice(1, 3)), om = Number(m[8].slice(4, 6)); if (oh > 23 || om > 59) return undefined; offset = sign * (oh * 60 + om) * 60000; }
    const date = new Date(0); date.setUTCFullYear(y, mo - 1, d); date.setUTCHours(h, mi, s, Math.floor(Number('0.' + (m[7] ?? '0')) * 1000));
    return date.getTime() - offset;
}
const KINDS = ['detected', 'update', 'hypothesis', 'action', 'mitigated', 'resolved'];
const STATES = {hypothesis: ['open', 'confirmed', 'rejected'], action: ['open', 'done']};
function order(entries) {
    const staged = entries.map((e, i) => ({...e, i, at: read(e.time)}));
    return [...staged.filter(e => e.at !== undefined).sort((a, b) => a.at - b.at || a.i - b.i), ...staged.filter(e => e.at === undefined)];
}
function summary(sorted) {
    const first = kind => sorted.find(e => e.kind === kind && e.at !== undefined), d = first('detected');
    const span = e => d && e && e.at >= d.at ? Math.floor((e.at - d.at) / 60000) : undefined;
    const n = x => x === undefined ? 'n/a' : `${x} min`, one = (c, a, b) => `${c} ${c === 1 ? a : b}`;
    const open = (kind) => sorted.filter(e => e.kind === kind && e.state === 'open').length;
    return [one(sorted.length, 'entry', 'entries'), `detected to mitigated: ${n(span(first('mitigated')))}`, `detected to resolved: ${n(span(first('resolved')))}`, one(open('action'), 'open action', 'open actions'), one(open('hypothesis'), 'open hypothesis', 'open hypotheses')];
}
// Sections 4 to 7: the places.
const KIND_COLOURS = {detected: ['#fef2f2', '#b91c1c'], update: ['#f1f5f9', '#475569'], hypothesis: ['#f5f3ff', '#6d28d9'], action: ['#eff6ff', '#1d4ed8'], mitigated: ['#fef3c7', '#b45309'], resolved: ['#dcfce7', '#15803d']};
const STATUS_COLOURS = {open: ['#fef2f2', '#b91c1c'], mitigated: ['#fef3c7', '#b45309'], resolved: ['#dcfce7', '#15803d']};
function model(entries, options = {}) {
    const sorted = order(entries.map(e => ({...e, state: STATES[e.kind]?.includes(e.state) ? e.state : undefined})));
    const left = 20, top = 64;
    const timeW = Math.max(116, ...sorted.map(e => estimate(e.time || 'no time', 12)));
    const railX = left + timeW + 14, badgeX = railX + 16, titleX = badgeX + 100, right = titleX + 300, totalW = right - left;
    let y = top, header;
    const [severity, status, lead, impact] = ['severity', 'status', 'lead', 'impact'].map(k => (options[k] ?? '').trim());
    if (severity || status || lead || impact) {
        let height = 0, x = left; const pills = [];
        for (const [word, colours] of [severity && ['Severity: ' + severity, ['#f1f5f9', '#475569']], status && ['Status: ' + status, STATUS_COLOURS[status] ?? ['#f1f5f9', '#475569']]].filter(Boolean)) { const w = estimate(word, 12) + 8; pills.push({word, colours, x, w}); x += w + 8; }
        if (severity || status || lead) height = 30;
        const impactLines = impact ? wrap('Impact: ' + impact, totalW, 12) : [];
        if (impact) height += 16 * impactLines.length + 4;
        header = {bounds: {x: left, y: top, width: totalW, height}, pills, leadX: x + 4, lead, impactLines, impactTop: top + (severity || status || lead ? 30 : 0)};
        y = top + height + 12;
    }
    const parts = summary(sorted), lines = [];
    for (const part of parts) { const joined = lines.length ? lines.at(-1) + ' · ' + part : part; if (lines.length && estimate(joined, 12) <= totalW - 20) lines[lines.length - 1] = joined; else lines.push(part); }
    const strip = {bounds: {x: left, y, width: totalW, height: 12 + 16 * lines.length}, lines};
    y += strip.bounds.height + 16;
    const rows = sorted.map(e => {
        const titleLines = wrap(e.title, 300, 13), run = e.runbook ? wrap('runbook: ' + e.runbook, 300, 10) : [], detail = !!(e.state || e.who);
        const height = Math.max(34, 8 + 17 * titleLines.length + (detail ? 18 : 0) + 13 * run.length + 8), row = {...e, titleLines, run, detail, y, height};
        y += height; return row;
    });
    return {sorted, header, strip, rows, left, top, railX, badgeX, titleX, right, totalW, end: y};
}

const SMALL = [
    {id: 'a', title: 'Payment errors alert fires', time: '2026-03-03T14:05:00Z', kind: 'detected', who: 'On-call engineer'},
    {id: 'b', title: 'The 13:50 release broke the gateway client', time: '2026-03-03T14:12:00Z', kind: 'hypothesis', state: 'rejected', who: 'Maria Santos'},
    {id: 'c', title: 'Switch traffic to the backup card network', time: '2026-03-03T14:28:00Z', kind: 'action', state: 'done', who: 'Ken Ito', runbook: 'RB-12 Switch card network'},
    {id: 'd', title: 'Card payments are working again', time: '2026-03-03T14:52:00Z', kind: 'mitigated'},
    {id: 'e', title: 'Backup network switched off', time: '2026-03-03T16:15:00Z', kind: 'resolved', who: 'Ken Ito'}];
const HEAD = {severity: 'sev2', status: 'resolved', impact: 'About 30 percent of card payments failed for 47 minutes', lead: 'Maria Santos'};

// Compares one scene with the model: every item, every number the chapter names.
function compare(slug, entries, options, {noteX} = {}) {
    const scene = load(slug), m = model(entries, options), views = viewItems(scene);
    let at = 0;
    if (m.header) {
        const it = views[at++], h = m.header; same(it.bounds, h.bounds, slug + ' header');
        const t = texts(it); let k = 0;
        for (const p of h.pills) { near(t[k].x, p.x + p.w / 2, 'pill x'); near(t[k].y, h.bounds.y + 15, 'pill y'); assert.equal(t[k].text, p.word); assert.equal(t[k].weight, 600); assert.equal(t[k].anchor, 'middle'); const shape = it.primitives.filter(q => q.kind === 'path' && q.paint.fill !== 'none')[k]; assert.deepEqual([shape.paint.fill, shape.paint.stroke], p.colours, 'pill colours'); assert.ok(shape.d.startsWith(`M${R(p.x + 11)},${h.bounds.y}H`), 'pill start'); k++; }
        if (h.lead) { assert.equal(t[k].text, 'Lead: ' + h.lead); near(t[k].x, h.leadX, 'lead x'); k++; }
        h.impactLines.forEach((l, i) => { assert.equal(t[k].text, l); near(t[k].x, 20, 'impact x'); near(t[k].y, h.impactTop + 14 + 16 * i, 'impact y'); k++; });
        assert.equal(t.length, k);
    }
    const strip = views[at++]; same(strip.bounds, m.strip.bounds, slug + ' strip');
    texts(strip).forEach((t, i) => { assert.equal(t.text, m.strip.lines[i], 'strip line'); near(t.x, 30, 'strip x'); near(t.y, m.strip.bounds.y + 20 + 16 * i, 'strip y'); assert.equal(t.size, 12); });
    assert.equal(texts(strip).length, m.strip.lines.length);
    if (m.rows.length > 1) { const rail = views[at++], a = m.rows[0].y + 16, b = m.rows.at(-1).y + 16; same(rail.bounds, {x: m.railX - 1, y: a, width: 2, height: b - a}, 'rail'); assert.equal(paths(rail)[0].d, `M${R(m.railX)},${a}L${R(m.railX)},${b}`); }
    for (const r of m.rows) {
        const it = item(scene, r.id); assert.ok(it, r.id);
        same(it.bounds, {x: 20, y: r.y, width: m.totalW, height: r.height}, `${slug} ${r.id} bounds`);
        const t = texts(it), p = paths(it), o = ellipses(it); let k = 0;
        assert.equal(t[k].text, r.time || 'no time'); near(t[k].x, 20, 'time x'); near(t[k].y, r.y + 20, 'time y'); assert.equal(t[k].size, 12); k++;
        const dot = o[0], unread = r.at === undefined; same(dot.bounds, {x: m.railX - 4, y: r.y + 12, width: 8, height: 8}, 'dot');
        assert.deepEqual([dot.paint.fill, dot.paint.stroke, dot.paint['stroke-width']], unread ? ['none', '#b91c1c', 1.5] : ['#475569', '#475569', 1]);
        const known = KINDS.includes(r.kind), badge = p[0], word = known ? r.kind : r.kind ? 'unknown' : 'no kind';
        assert.ok(badge.d.startsWith(`M${R(m.badgeX + 9)},${r.y + 7}H${R(m.badgeX + 79)}`), 'badge shape');
        if (known) assert.deepEqual([badge.paint.fill, badge.paint.stroke], KIND_COLOURS[r.kind]); else { assert.equal(badge.paint.fill, 'none'); assert.equal(badge.paint.stroke, '#94a3b8'); assert.equal(badge.paint['stroke-dasharray'], '3 2'); }
        assert.equal(t[k].text, word); near(t[k].x, m.badgeX + 44, 'badge word x'); near(t[k].y, r.y + 20, 'badge word y'); assert.equal(t[k].size, 11); assert.equal(t[k].weight, 600); assert.equal(t[k].anchor, 'middle'); k++;
        let pi = 1;
        r.titleLines.forEach((line, i) => {
            const base = r.y + 21 + 17 * i; assert.equal(t[k].text, line); near(t[k].x, m.titleX, 'title x'); near(t[k].y, base, 'title y'); assert.equal(t[k].size, 13); assert.equal(t[k].weight, 600); k++;
            if (r.state === 'rejected') { assert.equal(p[pi].d, `M${R(m.titleX)},${base - 4.5}L${R(m.titleX + estimate(line, 13) - 8)},${base - 4.5}`, 'strike'); assert.equal(p[pi].paint.stroke, '#b91c1c'); assert.equal(p[pi].paint['stroke-width'], 1.5); pi++; }
        });
        const d = r.y + 8 + 17 * r.titleLines.length + 13;
        if (r.state) {
            const ring = o[1], cx = m.titleX + 6, cy = d - 4; same(ring.bounds, {x: cx - 6, y: cy - 6, width: 12, height: 12}, 'ring');
            assert.deepEqual([ring.paint.fill, ring.paint.stroke, ring.paint['stroke-width']], r.state === 'open' ? ['none', '#475569', 1.5] : r.state === 'rejected' ? ['none', '#b91c1c', 1.5] : ['#15803d', '#15803d', 1.5]);
            if (r.state === 'rejected') { assert.equal(p[pi].d, `M${R(cx - 3.5)},${R(cy - 3.5)}L${R(cx + 3.5)},${R(cy + 3.5)}`); assert.equal(p[pi + 1].d, `M${R(cx - 3.5)},${R(cy + 3.5)}L${R(cx + 3.5)},${R(cy - 3.5)}`); pi += 2; }
            assert.equal(t[k].text, r.state); near(t[k].x, m.titleX + 18, 'state x'); near(t[k].y, d, 'state y'); assert.equal(t[k].size, 11); assert.equal(t[k].weight, 600); k++;
        } else assert.equal(o.length, 1, 'no marker without a state');
        if (r.who) { assert.equal(t[k].text, r.who); near(t[k].x, r.state ? m.titleX + 18 + estimate(r.state, 11) + 12 : m.titleX, 'who x'); near(t[k].y, d, 'who y'); assert.equal(t[k].opacity, 0.7); k++; }
        const runTop = r.y + 8 + 17 * r.titleLines.length + (r.detail ? 18 : 0);
        r.run.forEach((line, j) => { assert.equal(t[k].text, line); near(t[k].x, m.titleX, 'runbook x'); near(t[k].y, runTop + 11 + 13 * j, 'runbook y'); assert.equal(t[k].size, 10); assert.equal(t[k].opacity, 0.7); k++; });
        assert.equal(t.length, k, `${slug} ${r.id} text count`);
        assert.equal(p[pi].d, `M20,${r.y + r.height}L${R(m.right)},${r.y + r.height}`, 'rule'); assert.equal(p[pi].paint.stroke, '#e2e8f0'); assert.equal(p.length, pi + 1);
    }
    return m;
}

test('a small complete incident: header, strip, rail and rows (case 677)', () => {
    const m = compare('incident-complete', SMALL, HEAD);
    assert.equal(estimate('2026-03-03T14:05:00Z', 12), 158); assert.equal(m.railX, 192); assert.equal(m.badgeX, 208); assert.equal(m.titleX, 308); assert.equal(m.right, 608); assert.equal(m.totalW, 588);
    near(estimate('Severity: sev2', 12) + 8, 116.2, 'severity pill');
    assert.deepEqual(m.header.bounds, {x: 20, y: 64, width: 588, height: 50});
    assert.deepEqual(m.strip.bounds, {x: 20, y: 126, width: 588, height: 44});
    assert.deepEqual(m.rows.map(r => [r.y, r.height]), [[186, 51], [237, 68], [305, 81], [386, 34], [420, 51]]);
    assert.deepEqual(summary(m.sorted).slice(1, 3), ['detected to mitigated: 47 min', 'detected to resolved: 130 min']);
});
test('an open incident: both spans are n/a and one action is open (case 678)', () => {
    const entries = [SMALL[0], SMALL[1], {id: 'c2', title: 'Switch traffic to the backup card network', time: '2026-03-03T14:28:00Z', kind: 'action', state: 'open'}];
    const m = compare('incident-open', entries, {severity: 'sev1', status: 'open', impact: 'Card payments are failing'});
    assert.deepEqual(summary(m.sorted), ['3 entries', 'detected to mitigated: n/a', 'detected to resolved: n/a', '1 open action', '0 open hypotheses']);
});
test('each kind and each state (cases 679, 680, 681)', () => {
    compare('incident-kinds', [['k1', 'Alert', '2026-03-03T10:00', 'detected'], ['k2', 'Status update sent', '2026-03-03T10:10', 'update'], ['k3', 'A possible cause', '2026-03-03T10:20', 'hypothesis', 'open'], ['k4', 'A step taken', '2026-03-03T10:30', 'action', 'open'], ['k5', 'Impact reduced', '2026-03-03T10:40', 'mitigated'], ['k6', 'Back to normal', '2026-03-03T10:50', 'resolved']].map(([id, title, time, kind, state]) => ({id, title, time, kind, state})));
    const states = [['s0', 'Alert', '2026-03-03T10:00', 'detected'], ['s1', 'Hypothesis still open', '2026-03-03T10:05', 'hypothesis', 'open'], ['s2', 'Hypothesis confirmed', '2026-03-03T10:10', 'hypothesis', 'confirmed'], ['s3', 'Hypothesis rejected', '2026-03-03T10:15', 'hypothesis', 'rejected'], ['s4', 'Action open', '2026-03-03T10:20', 'action', 'open'], ['s5', 'Action done', '2026-03-03T10:25', 'action', 'done']].map(([id, title, time, kind, state]) => ({id, title, time, kind, state}));
    const m = compare('incident-states', states);
    assert.deepEqual(summary(m.sorted).slice(3), ['1 open action', '1 open hypothesis']);
    const rejected = compare('incident-rejected', [{id: 'a', title: 'Alert', time: '2026-03-03T10:00', kind: 'detected'}, {id: 'b', title: 'The 13:50 release broke the payment gateway client for every customer', time: '2026-03-03T10:10', kind: 'hypothesis', state: 'rejected'}]);
    assert.equal(rejected.rows[1].titleLines.length, 2);
});
test('the same time keeps the order written; a later time moves down (case 682)', () => {
    const m = compare('incident-same-time', [{id: 'a', title: 'Alert', time: '2026-03-03T10:00', kind: 'detected'}, {id: 'c', title: 'Written third, but later in time', time: '2026-03-03T10:30', kind: 'update'}, {id: 'b1', title: 'Written second, same time as the next', time: '2026-03-03T10:10', kind: 'update'}, {id: 'b2', title: 'Written fourth, same time as the one before', time: '2026-03-03T10:10', kind: 'update'}]);
    assert.deepEqual(m.rows.map(r => r.id), ['a', 'b1', 'b2', 'c']);
});
test('a runbook is a small line of text (case 683)', () => {
    const m = compare('incident-runbook', [{id: 'a', title: 'Alert', time: '2026-03-03T10:00', kind: 'detected'}, {id: 'b', title: 'Restart the queue workers', time: '2026-03-03T10:10', kind: 'action', state: 'done', who: 'Ken Ito', runbook: 'RB-07 Restart queue workers, then check the backlog on the status page'}]);
    assert.equal(m.rows[1].run.length, 2);
});
test('out of order: drawn by time, the span is n/a (case 684)', () => {
    const m = compare('incident-out-of-order', [{id: 'a', title: 'Alert', time: '2026-03-03T10:00', kind: 'detected'}, {id: 'b', title: 'Fixed, as written', time: '2026-03-03T09:00', kind: 'mitigated'}]);
    assert.deepEqual(m.rows.map(r => r.id), ['b', 'a']); assert.equal(summary(m.sorted)[1], 'detected to mitigated: n/a');
});
test('a time that cannot be read: drawn last, with an empty red dot (case 685)', () => {
    for (const bad of ['2026-02-30T10:10', '2026-03-03', 'yesterday', '2026-03-03T24:00', '2025-02-29T10:00', '2026-03-03T10:00+24:00']) assert.equal(read(bad), undefined, bad);
    for (const good of ['2028-02-29T23:59:59', '2026-03-03 10:00', '2026-03-03T10:00:30.5Z']) assert.notEqual(read(good), undefined, good);
    const m = compare('incident-error-time', [{id: 'a', title: 'Alert', time: '2026-03-03T10:00', kind: 'detected'}, {id: 'b', title: 'Update', time: '2026-03-03T10:20', kind: 'update'}, {id: 'c', title: 'Unreadable time', time: '2026-02-30T10:10', kind: 'update'}]);
    assert.deepEqual(m.rows.map(r => r.id), ['a', 'b', 'c']);
});
test('long titles and a long impact wrap; rows grow by 17 for each extra line (case 686)', () => {
    const m = compare('incident-long-titles', [{id: 'a', title: 'The monitoring system raised an alert about payment errors on the checkout page for customers in several countries', time: '2026-03-03T10:00', kind: 'detected', who: 'On-call engineer for the payments platform team'}, {id: 'b', title: 'Short', time: '2026-03-03T10:05', kind: 'update'}], {impact: 'Customers in Canada, the United States and the United Kingdom could not pay by card at checkout, and some saw an error page'});
    assert.ok(m.rows[0].titleLines.length >= 3); assert.ok(m.header.impactLines.length >= 2);
    assert.equal(m.rows[0].height, 8 + 17 * m.rows[0].titleLines.length + 18 + 8);
});
test('no kind and an unknown kind: dashed grey badges (case 687)', () => {
    compare('incident-no-kind', [{id: 'a', title: 'Alert', time: '2026-03-03T10:00', kind: 'detected'}, {id: 'b', title: 'No kind written', time: '2026-03-03T10:05'}, {id: 'c', title: 'A kind that is not known', time: '2026-03-03T10:10', kind: 'cause'}]);
});
test('offsets: ordered by the instant, shown as written, the span rounded down (case 688)', () => {
    const entries = [{id: 'a', title: 'Alert at 15:05 in Paris', time: '2026-03-03T15:05+01:00', kind: 'detected'}, {id: 'b', title: 'Update at 09:30 in Toronto, which is 14:30 in Paris', time: '2026-03-03T09:30-05:00', kind: 'update'}, {id: 'c', title: 'Back at 14:35 UTC', time: '2026-03-03T14:35:30Z', kind: 'mitigated'}];
    assert.equal(read('2026-03-03T15:05+01:00'), Date.UTC(2026, 2, 3, 14, 5)); assert.equal(read('2026-03-03T09:30-05:00'), Date.UTC(2026, 2, 3, 14, 30)); assert.equal(read('2026-03-03T14:35:30Z'), Date.UTC(2026, 2, 3, 14, 35, 30));
    const m = compare('incident-offsets', entries);
    assert.deepEqual(m.rows.map(r => r.id), ['a', 'b', 'c']); assert.equal(summary(m.sorted)[1], 'detected to mitigated: 30 min');
});
test('no header: the strip starts at the top (case 689); no entries: a line says what to add (case 690)', () => {
    const m = compare('incident-no-header', [{id: 'a', title: 'Alert', time: '2026-03-03T10:00', kind: 'detected'}]);
    assert.equal(m.strip.bounds.y, 64); assert.equal(m.header, undefined);
    const scene = load('incident-empty'), views = viewItems(scene), em = model([]);
    same(views[0].bounds, em.strip.bounds, 'empty strip'); assert.deepEqual(texts(views[0]).map(t => t.text), ['0 entries · detected to mitigated: n/a · detected to resolved: n/a', '0 open actions · 0 open hypotheses']);
    const line = texts(views[1])[0]; assert.equal(line.text, 'No entries yet: add elements with a time and a kind (x_incident.time, x_incident.kind).'); near(line.x, 20, 'x'); near(line.y, em.end + 16, 'y'); assert.equal(line.size, 14);
});
test('a note stands to the right (case 691)', () => {
    const scene = load('incident-note'), note = item(scene, 'n1'), m = model(SMALL.slice(0, 2), HEAD);
    assert.equal(note.bounds.x, m.right + 24); assert.equal(note.bounds.y, 64); assert.equal(note.bounds.width, 220);
});
test('night: same bounds as the complete incident, theme colours (case 692)', () => {
    const a = load('incident-complete'), b = load('incident-dark');
    assert.deepEqual(a.items.slice(1).map(i => i.bounds), b.items.slice(1).map(i => i.bounds)); // the first item is the view frame, as wide as its title
    assert.notEqual(JSON.stringify(a.items[1].primitives), JSON.stringify(b.items[1].primitives));
});
