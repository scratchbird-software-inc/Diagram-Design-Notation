import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';

// Recomputes the worked example and the other cases of standard/presentation/rendering-run-lineage.md. The model is written from the chapter, not from the code: it reads the elements (sections 1 and 3), sizes the columns (section 4), the band (section 5), the boxes, the run rows and the arrows (sections 6 and 7), the events table and the lists under it (section 8) and compares every rectangle, arrow, arrowhead and text with the committed scene of the case.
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
const r2 = v => Math.round(v * 100) / 100;
const STATES = ['running', 'completed', 'failed', 'aborted', 'unknown'];
const TONE = {running: '#2563eb', completed: '#16a34a', failed: '#dc2626', aborted: '#d97706', unknown: '#64748b', start: '#2563eb', complete: '#16a34a', fail: '#dc2626', abort: '#d97706', other: '#64748b'};
const HEADS = ['No.', 'Run', 'Type', 'Time', 'Event'];

export function model(slug) {
    const c = cases.find(x => x.slug === slug), options = c.view?.projection?.options ?? {};
    const objs = c.elements.filter(e => e.role === 'object'), x_ = e => e.def?.metadata?.x_runlin ?? {}, kindOf = e => clean(x_(e).kind);
    const thing = (e, i) => ({n: i + 1, title: clean(e.title), id: clean(x_(e).id), note: clean(x_(e).note), x: x_(e)});
    const jobs = objs.filter(e => kindOf(e) === 'job').map(thing), datasets = objs.filter(e => kindOf(e) === 'dataset').map(thing), runList = objs.filter(e => kindOf(e) === 'run').map(thing), evs = objs.filter(e => kindOf(e) === 'event').map(thing);
    const others = objs.filter(e => !['job', 'dataset', 'run', 'event'].includes(kindOf(e))).map(e => ({title: clean(e.title), kind: kindOf(e)}));
    const at = (list, t) => t ? list.findIndex(r => same(r.title) === same(t) || (r.id !== '' && same(r.id) === same(t))) : -1;
    const used = new Set(), counts = Object.fromEntries(STATES.map(s => [s, 0]));
    const runs = runList.map(r => {
        const state = clean(r.x.state) || 'unknown', job = clean(r.x.job); if (STATES.includes(state)) counts[state]++;
        const use = t => items(t).map(text => { const a = at(datasets, text); if (a >= 0) used.add(a); return {text, at: a}; });
        return {...r, state, job, jobAt: at(jobs, job), started: clean(r.x.started), ended: clean(r.x.ended), inputs: use(r.x.inputs), outputs: use(r.x.outputs)};
    });
    const events = evs.map(e => ({...e, run: clean(e.x.run), runAt: at(runList, clean(e.x.run)), type: clean(e.x.type) || 'other', time: clean(e.x.time)}));
    const unused = datasets.map((_, i) => i).filter(i => !used.has(i));
    const nn = (k, a, b) => `${k} ${k === 1 ? a : b}`, st = STATES.filter(s => counts[s]).map(s => `${s} ${counts[s]}`);
    const caption = `${nn(jobs.length, 'job', 'jobs')}, ${nn(runs.length, 'run', 'runs')}, ${nn(datasets.length, 'dataset', 'datasets')}, ${nn(events.length, 'event', 'events')}` + (st.length ? ': ' + st.join(', ') : '');
    const record = clean(options.runlin_record), namespace = clean(options.runlin_namespace), note = clean(options.runlin_note), left = 32, top = 64;
    const rects = [], texts = [], ovals = [], lines = [], heads = [], dashed = [], text = (t, x, y, size) => texts.push({t, x, y, size});
    const need = w => w + 12, chipW = word => whole(word, 11) + 26;
    // Section 4: the columns.
    const jobText = r => r.jobAt < 0 && r.job ? 'job: ' + r.job : '', startText = r => r.started ? 'started: ' + r.started : '', endText = r => r.ended ? 'ended: ' + r.ended : '';
    const useTexts = runs.flatMap(r => [...r.inputs, ...r.outputs].filter(u => u.at < 0).map(u => u.text));
    const dsW = Math.max(150, 16 + Math.max(0, ...datasets.flatMap(d => [widest(d.title, 12), widest(d.id, 11), widest(d.note, 11), whole('D' + d.n, 11)]), ...useTexts.map(t => widest(t, 12))));
    const runW = Math.max(240, 16 + Math.max(0, ...runs.flatMap(r => [widest(r.title, 12), widest(r.id, 11), widest(r.note, 11), widest(jobText(r), 11), widest(startText(r), 11), widest(endText(r), 11), chipW(r.state), whole('R' + r.n, 11)])));
    const runX = left + dsW + 56, outX = runX + runW + 56, rowW = outX + dsW - left;
    const runName = e => e.runAt >= 0 ? `R${runs[e.runAt].n} ${runs[e.runAt].title}` : e.run || 'no run written';
    const eW = [Math.max(44, need(whole('E' + events.length, 13))), Math.max(200, need(Math.max(0, ...events.map(e => widest(runName(e), 12))))), Math.max(90, need(Math.max(0, ...events.map(e => chipW(e.type))))), Math.max(140, need(Math.max(0, ...events.map(e => widest(e.time, 12)))))];
    const eMin = !events.length ? 0 : eW.reduce((a, b) => a + b, 0) + Math.max(260, need(Math.max(0, ...events.map(e => Math.max(widest(e.title, 12), widest(e.note, 11))))));
    // Section 5: the band.
    const bandW = Math.max(rowW, eMin, 360, widest(record, 16) + 24, widest(namespace, 13) + 24, widest(note, 11) + 24), inner = bandW - 24;
    eW.push(bandW - eW.reduce((a, b) => a + b, 0));
    const eX = eW.map((_, k) => left + eW.slice(0, k).reduce((a, b) => a + b, 0));
    const recL = record ? wrap(record, inner, 16) : [], nsL = namespace ? wrap(namespace, inner, 13) : [], noL = note ? wrap(note, inner, 11) : [];
    let y = top, end = top, band;
    const blocks = [20 * recL.length, nsL.length ? 14 + 17 * nsL.length : 0, 14 * noL.length].filter(h => h > 0);
    if (blocks.length) {
        const h = 8 + blocks.reduce((a, b) => a + b, 0) + 4 * (blocks.length - 1) + 8; band = {x: left, y: top, width: bandW, height: h};
        let by = top + 8; recL.forEach((l, j) => text(l, left + 12, by + 16 + 20 * j, 16)); by += recL.length ? 20 * recL.length + 4 : 0;
        if (nsL.length) { text('Namespace', left + 12, by + 11, 11); by += 14; nsL.forEach((l, j) => text(l, left + 12, by + 13 + 17 * j, 13)); by += 17 * nsL.length + 4; }
        noL.forEach((l, j) => text(l, left + 12, by + 11 + 14 * j, 11));
        end = top + h; y = end + 16;
    }
    const heading = t => { text(t, left, y + 11, 11); y += 14 + 4; };
    // Section 6: boxes, chips, arrows and rows.
    const chip = (word, x, cy) => { rects.push({x, y: cy, width: chipW(word), height: 18}); ovals.push({x: x + 6, y: cy + 5, width: 8, height: 8, colour: TONE[word] ?? '#94a3b8'}); text(word, x + 18, cy + 13, 11); };
    const dsBox = u => {
        const d = u.at >= 0 ? datasets[u.at] : undefined, w = dsW - 16, t = wrap(d ? d.title : u.text, w, 12), i = d ? wrap(d.id, w, 11) : [], n = d ? wrap(d.note, w, 11) : [];
        const h = 16 + (d ? 14 : 0) + 15 * t.length + 14 * (i.length + n.length);
        return {h, draw: (x, by) => {
            rects.push({x, y: by, width: dsW, height: h}); if (!d) dashed.push({x, y: by, width: dsW, height: h});
            let ty = by + 8; if (d) { text('D' + d.n, x + 8, ty + 11, 11); ty += 14; }
            t.forEach((l, j) => text(l, x + 8, ty + 12 + 15 * j, 12)); ty += 15 * t.length; i.forEach((l, j) => text(l, x + 8, ty + 11 + 14 * j, 11)); ty += 14 * i.length; n.forEach((l, j) => text(l, x + 8, ty + 11 + 14 * j, 11));
        }};
    };
    const arrow = (a, z) => {
        const len = Math.hypot(z[0] - a[0], z[1] - a[1]) || 1, ux = (z[0] - a[0]) / len, uy = (z[1] - a[1]) / len, base = [r2(z[0] - 10 * ux), r2(z[1] - 10 * uy)];
        lines.push({a, b: base}); heads.push([z, [r2(base[0] - 5 * uy), r2(base[1] + 5 * ux)], [r2(base[0] + 5 * uy), r2(base[1] - 5 * ux)]]);
    };
    const runRow = (r, ry) => {
        const w = runW - 16, t = wrap(r.title, w, 12), idL = wrap(r.id, w, 11), jL = wrap(jobText(r), w, 11), sL = wrap(startText(r), w, 11), eL = wrap(endText(r), w, 11), nL = wrap(r.note, w, 11);
        const runH = 16 + 14 + 15 * t.length + 14 * idL.length + 4 + 18 + 4 + 14 * (jL.length + sL.length + eL.length + nL.length);
        const ins = r.inputs.map(dsBox), outs = r.outputs.map(dsBox), stack = l => l.reduce((s, b) => s + b.h, 0) + 8 * Math.max(0, l.length - 1);
        const h = Math.max(runH, stack(ins), stack(outs));
        const side = (list, x, toRun) => { let cy = ry + (h - stack(list)) / 2; list.forEach((b, k) => { b.draw(x, cy); const mid = cy + b.h / 2, e = r2(ry + h * (2 * k + 1) / (2 * list.length)); if (toRun) arrow([x + dsW, mid], [runX, e]); else arrow([runX + runW, e], [x, mid]); cy += b.h + 8; }); };
        side(ins, left, true); side(outs, outX, false);
        rects.push({x: runX, y: ry, width: runW, height: h});
        let ty = ry + 8; text('R' + r.n, runX + 8, ty + 11, 11); ty += 14; t.forEach((l, j) => text(l, runX + 8, ty + 12 + 15 * j, 12)); ty += 15 * t.length;
        idL.forEach((l, j) => text(l, runX + 8, ty + 11 + 14 * j, 11)); ty += 14 * idL.length + 4; chip(r.state, runX + 8, ty); ty += 18 + 4;
        for (const ls of [jL, sL, eL, nL]) { ls.forEach((l, j) => text(l, runX + 8, ty + 11 + 14 * j, 11)); ty += 14 * ls.length; }
        return h;
    };
    const rows = list => { list.forEach((r, k) => { y += runRow(r, y) + (k < list.length - 1 ? 12 : 0); }); end = y; y += 16; };
    jobs.forEach((j, ji) => {
        const w = bandW - 24, t = wrap(j.title, w, 13), idL = wrap(j.id, w, 11), nL = wrap(j.note, w, 11), h = 16 + 14 + 17 * t.length + 14 * (idL.length + nL.length);
        rects.push({x: left, y, width: bandW, height: h}); text('J' + j.n, left + 12, y + 8 + 11, 11);
        let ty = y + 8 + 14; t.forEach((l, k) => text(l, left + 12, ty + 13 + 17 * k, 13)); ty += 17 * t.length; idL.forEach((l, k) => text(l, left + 12, ty + 11 + 14 * k, 11)); ty += 14 * idL.length; nL.forEach((l, k) => text(l, left + 12, ty + 11 + 14 * k, 11));
        y += h + 8;
        const mine = runs.filter(r => r.jobAt === ji);
        if (mine.length) rows(mine); else { text('no runs written', left + 12, y + 12, 12); end = y + 15; y = end + 16; }
    });
    const loose = runs.filter(r => r.jobAt < 0);
    if (loose.length) { heading('Runs without a job'); rows(loose); }
    if (unused.length) {
        heading('Datasets not used');
        const per = Math.max(1, Math.floor((bandW + 12) / (dsW + 12))), made = unused.map(i => dsBox({text: '', at: i}));
        for (let s = 0; s < made.length; s += per) { const g = made.slice(s, s + per), h = Math.max(...g.map(b => b.h)); g.forEach((b, k) => b.draw(left + k * (dsW + 12), y)); y += h + 8; }
        end = y - 8; y = end + 16;
    }
    // Section 8: the events table.
    if (events.length) {
        heading('Events');
        HEADS.forEach((h, k) => { rects.push({x: eX[k], y, width: eW[k], height: 28}); text(h, eX[k] + 6, y + 6 + 11 + 2, 11); });
        let ey = y + 28;
        for (const e of events) {
            const inn = k => eW[k] - 12, rL = wrap(runName(e), inn(1), 12), tL = wrap(e.time, inn(3), 12), tiL = wrap(e.title, inn(4), 12), nL = wrap(e.note, inn(4), 11);
            const h = Math.max(28, 12 + 15 * rL.length, 12 + 18, 12 + 15 * tL.length, 12 + 15 * tiL.length + 14 * nL.length);
            eW.forEach((_, k) => rects.push({x: eX[k], y: ey, width: eW[k], height: h}));
            text('E' + e.n, eX[0] + 6, ey + 6 + 13, 13); rL.forEach((l, j) => text(l, eX[1] + 6, ey + 6 + 12 + 15 * j, 12)); chip(e.type, eX[2] + 6, ey + 6);
            tL.forEach((l, j) => text(l, eX[3] + 6, ey + 6 + 12 + 15 * j, 12)); tiL.forEach((l, j) => text(l, eX[4] + 6, ey + 6 + 12 + 15 * j, 12)); nL.forEach((l, j) => text(l, eX[4] + 6, ey + 6 + 15 * tiL.length + 11 + 14 * j, 11));
            ey += h;
        }
        end = ey; y = end + 16;
    }
    if (others.length) {
        heading('Kind missing or unknown');
        for (const o of others) { const ls = wrap(o.title + (o.kind ? ` (kind written: ${o.kind})` : ' (no kind written)'), bandW - 24, 12); ls.forEach((l, j) => text(l, left + 12, y + 2 + 12 + 15 * j, 12)); y += 4 + 15 * ls.length; }
        end = y; y += 16;
    }
    const strip = {x: left, y: end + 24, width: estimate(caption, 13) + 16, height: 28}; text(caption, strip.x + 8, strip.y + 19, 13);
    return {jobs, datasets, runs, events, unused, dsW, runW, runX, outX, rowW, eW, bandW, band, rects, texts, ovals, lines, heads, dashed, strip, caption, end};
}
function flat(slug) {
    const scene = load(slug), rects = [], texts = [], ovals = [], lines = [], polys = [];
    for (const it of scene.items) for (const p of it.primitives ?? []) {
        if (p.kind === 'rect') rects.push(p.bounds); else if (p.kind === 'ellipse') ovals.push({...p.bounds, fill: p.paint?.fill});
        else if (p.kind === 'path') {
            const q = [...p.d.matchAll(/Q(-?[\d.]+),(-?[\d.]+)/g)].map(m => [Number(m[1]), Number(m[2])]);
            if (q.length === 4) { const xs = q.map(a => a[0]), ys = q.map(a => a[1]); rects.push({x: Math.min(...xs), y: Math.min(...ys), width: Math.max(...xs) - Math.min(...xs), height: Math.max(...ys) - Math.min(...ys), fill: p.paint?.fill, stroke: p.paint?.stroke, dash: p.paint?.['stroke-dasharray']}); continue; }
            const n = [...p.d.matchAll(/(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/g)].map(m => [Number(m[1]), Number(m[2])]);
            if (/^M[^LHVQ]*L[^LHVQ]*$/.test(p.d) && p.paint?.fill === 'none' && n.length === 2) lines.push({a: n[0], b: n[1]});
            else if (/^M[^LHVQ]*L[^LHVQ]*L[^LHVQ]*Z$/.test(p.d) && n.length === 3) polys.push({pts: n, fill: p.paint?.fill});
        } else if (p.kind === 'text') for (const r of p.runs) texts.push({t: r.text, x: r.x, y: r.y, size: r.style?.['font-size']});
    }
    return {rects, texts, ovals, lines, polys};
}
const near = (a, b) => Math.abs(a - b) < 0.011;
const hasRect = (s, r) => s.rects.some(q => near(q.x, r.x) && near(q.y, r.y) && near(q.width, r.width) && near(q.height, r.height));
function check(slug) {
    const m = model(slug), s = flat(slug);
    for (const r of [...m.rects, m.strip, ...(m.band ? [m.band] : [])]) assert.ok(hasRect(s, r), `${slug}: rectangle ${JSON.stringify(r)}`);
    for (const r of m.dashed) assert.ok(s.rects.some(q => near(q.x, r.x) && near(q.y, r.y) && near(q.width, r.width) && near(q.height, r.height) && q.dash), `${slug}: dashed ${JSON.stringify(r)}`);
    for (const r of m.ovals) assert.ok(s.ovals.some(q => near(q.x, r.x) && near(q.y, r.y) && near(q.width, 8) && q.fill === r.colour), `${slug}: dot ${JSON.stringify(r)}`);
    for (const l of m.lines) assert.ok(s.lines.some(q => near(q.a[0], l.a[0]) && near(q.a[1], l.a[1]) && near(q.b[0], l.b[0]) && near(q.b[1], l.b[1])), `${slug}: arrow ${JSON.stringify(l)}`);
    for (const h of m.heads) assert.ok(s.polys.some(q => q.pts.every((p, k) => near(p[0], h[k][0]) && near(p[1], h[k][1])) && q.fill !== 'none'), `${slug}: head ${JSON.stringify(h)}`);
    for (const t of m.texts) assert.ok(s.texts.some(q => q.t === t.t && near(q.x, t.x) && near(q.y, t.y)), `${slug}: text ${JSON.stringify(t)}`);
    assert.equal(s.lines.length, m.lines.length, `${slug}: arrows`); assert.equal(s.polys.length, m.heads.length, `${slug}: arrowheads`);
    return m;
}
const slugs = cases.filter(c => c.profile === 'runlin.record@1').map(c => c.slug);

test('the worked example (runlin-worked): columns, band, job strip, boxes, arrows with filled heads, chips, events table and caption follow the chapter', () => {
    const m = check('runlin-worked'), s = flat('runlin-worked');
    assert.equal(m.caption, '1 job, 2 runs, 3 datasets, 2 events: completed 1, failed 1');
    assert.equal(m.dsW, 150); assert.equal(m.runW, 240); assert.equal(m.runX, 238); assert.equal(m.outX, 534); assert.equal(m.rowW, 652);
    assert.deepEqual(m.eW, [44, 200, 101, 140, 260]); assert.equal(m.bandW, 745);
    assert.deepEqual(m.band, {x: 32, y: 64, width: 745, height: 71});
    assert.equal(m.lines.length, 4); assert.equal(m.heads.length, 4);
    assert.ok(s.polys.every(p => p.fill !== 'none'));
    assert.deepEqual(m.unused.length, 0);
});
test('arrows end on the run box 1/(2n), 3/(2n), ... of its height from the top, in the order written, and never cross', () => {
    for (const slug of ['runlin-full', 'runlin-many-runs']) {
        const m = model(slug);
        assert.ok(m.lines.length > 0);
        const byEnd = new Map();
        for (const l of m.lines) { const k = l.a[0] < m.runX ? 'in' + Math.round(l.b[0]) : 'out' + Math.round(l.a[0]); (byEnd.get(k) ?? byEnd.set(k, []).get(k)).push(l); }
        for (const group of byEnd.values()) for (let i = 0; i < group.length; i++) for (let j = i + 1; j < group.length; j++) {
            const p = group[i], q = group[j];
            if (!(near(p.a[0], q.a[0]) && near(p.b[0], q.b[0]))) continue;
            const ccw = (a, b, c) => (c[1] - a[1]) * (b[0] - a[0]) - (b[1] - a[1]) * (c[0] - a[0]);
            const cross = ccw(p.a, p.b, q.a) * ccw(p.a, p.b, q.b) < 0 && ccw(q.a, q.b, p.a) * ccw(q.a, q.b, p.b) < 0;
            assert.ok(!cross, `${slug}: arrows cross`);
        }
    }
});
test('an input that matches no dataset is drawn as written in a box with a dashed outline and no number', () => {
    const m = check('runlin-input-unmatched'), s = flat('runlin-input-unmatched');
    assert.equal(m.dashed.length, 2);
    assert.ok(s.texts.some(q => q.t.startsWith('A report')) && s.texts.some(q => q.t.startsWith('The old tape')));
});
test('a job with no runs shows the words no runs written; runs without a job and datasets not used have their headings', () => {
    assert.ok(flat('runlin-no-runs').texts.some(q => q.t === 'no runs written'));
    assert.ok(flat('runlin-run-without-job').texts.some(q => q.t === 'Runs without a job'));
    const u = flat('runlin-unused-datasets').texts; assert.ok(u.some(q => q.t === 'Datasets not used')); assert.ok(u.some(q => q.t === 'D7'));
    for (const slug of ['runlin-no-runs', 'runlin-run-without-job', 'runlin-unused-datasets']) check(slug);
});
test('under the night theme no mark is drawn with a line alone: every arrowhead and dot is a filled shape', () => {
    const lightness = hex => { const c = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255).map(v => v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * c[0] + .7152 * c[1] + .0722 * c[2]; };
    const s = flat('runlin-dark'), m = model('runlin-dark');
    assert.ok(m.heads.length >= 10 && s.polys.length === m.heads.length);
    for (const p of s.polys) assert.ok(p.fill && p.fill !== 'none' && lightness(p.fill) < .6, p.fill);
    for (const d of s.ovals) assert.ok(d.fill && d.fill !== 'none' && lightness(d.fill) < .6, d.fill);
    // No fill sits where the night theme keeps it (relative luminance above 0.6 up to 0.85) while its text is turned light: it would vanish.
    for (const r of s.rects) if (r.fill && r.fill.startsWith('#')) assert.ok(lightness(r.fill) <= .6 || lightness(r.fill) > .85, r.fill);
    const chips = s.rects.filter(r => near(r.height, 18) && r.width > 40);
    assert.ok(chips.length >= 10);
    for (const r of chips) { assert.notEqual(r.fill, 'none'); assert.ok(lightness(r.stroke) < .6, r.stroke); }
});
test('every conformance case of the profile is recomputed from the chapter and found in its scene', () => {
    assert.equal(slugs.length, 23);
    for (const slug of slugs) check(slug);
});
