import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';

// Recomputes the worked example and other cases of standard/presentation/rendering-capability-plan.md. The model is written from the chapter, not from the code or from the shared module: it reads the scale, the capabilities, the
// evidence and the actions from the authored data of the case, takes the positions of the levels and the gaps (section 3), sizes the cells, the cards and the panels (section 4) and the table (section 5), then looks for the item, the text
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
const STATUSES = ['planned', 'in-progress', 'done', 'dropped'];
const ASSESSMENT = "Author's assessment: the levels, the current and target levels and the gaps are as written by the author; nothing is scored or certified.";
const RULE = 'Gap is the position of the target minus the position of the current level in the scale; the action counts are of the actions whose status is read.';
// Sections 1 to 3: what is read.
export function model(slug) {
    const c = cases.find(x => x.slug === slug), byId = new Map(c.elements.map(e => [e.id, e])), dark = c.view?.style?.theme === 'night';
    const x = e => e.def?.metadata?.x_capability ?? {}, str = v => v === undefined || v === null ? '' : String(v).trim();
    const written = str(c.view?.projection?.options?.levels);
    let names = written ? written.split(';').map(s => s.trim()) : [];
    if (names.some(s => s === '') || names.length < 2 || names.length > 9 || new Set(names.map(fold)).size !== names.length) names = [];
    const holder = new Map(); for (const s of c.elements.filter(e => e.role === 'container')) for (const m of s.def?.members ?? []) { const id = m.id.replace('conf::', ''); if (byId.get(id)?.role === 'object' && !holder.has(id)) holder.set(id, s.id); }
    const index = t => names.findIndex(n => fold(n) === fold(t));
    const caps = c.elements.filter(e => e.role === 'container').map(e => {
        const kids = (e.def?.members ?? []).map(m => byId.get(m.id.replace('conf::', ''))).filter(k => k && k.role === 'object' && holder.get(k.id) === e.id);
        const cur = str(x(e).current), tar = str(x(e).target), ci = cur && names.length ? index(cur) : -1, ti = tar && names.length ? index(tar) : -1;
        const evidence = kids.filter(k => x(k).kind === 'evidence').map(k => ({text: str(k.title), source: str(x(k).source), note: str(x(k).note)}));
        const actions = kids.filter(k => x(k).kind === 'action').map(k => ({text: str(k.title), owner: str(x(k).owner), due: str(x(k).due), sw: str(x(k).status), status: STATUSES.includes(str(x(k).status)) ? str(x(k).status) : '', note: str(x(k).note)}));
        const counts = STATUSES.map(w => actions.filter(a => a.status === w).length);
        return {el: e, title: str(e.title), note: str(x(e).note), cur, tar, ci, ti, gap: ci >= 0 && ti >= 0 ? ti - ci : undefined, evidence, actions, counts, total: counts.reduce((a, b) => a + b, 0)};
    });
    const sums = STATUSES.map((_, i) => caps.reduce((a, k) => a + k.counts[i], 0)), total = sums.reduce((a, b) => a + b, 0), evTotal = caps.reduce((a, k) => a + k.evidence.length, 0), acTotal = caps.reduce((a, k) => a + k.actions.length, 0);
    const caption = `${plural(caps.length, 'capability', 'capabilities')}, ${plural(evTotal, 'evidence item', 'evidence items')}, ${plural(acTotal, 'action', 'actions')}`;
    const n = names.length, left = 32, top = 64, assess = wrap(ASSESSMENT, 480 - 12, 11), y0 = top + 34 + 14 * assess.length + 16;
    const out = {c, dark, assess, names, n, caps, sums, total, evTotal, acTotal, caption, left, top, y0, wrap, whole, widest};
    if (!caps.length) return out;
    // Section 4: the cards, the cells and the panels.
    const evText = e => ({text: e.text || 'no text', source: 'Source: ' + (e.source || 'not written')});
    const acText = a => ({text: a.text || 'no text', owner: 'Owner: ' + (a.owner || 'not written'), due: 'Due: ' + (a.due || 'not written'), status: 'Status: ' + (a.status ? a.status : a.sw ? a.sw + ' (not read)' : 'not written')});
    const levelLine = k => { const word = (w, i) => w ? w + (n && i < 0 ? ' (not a level of the scale)' : '') : 'not written'; return `Current: ${word(k.cur, k.ci)}. Target: ${word(k.tar, k.ti)}. ` + (k.gap === undefined ? 'Gap: not computed (the current level and the target must both be levels of the scale)' : `Gap: ${k.gap} ${Math.abs(k.gap) === 1 ? 'level' : 'levels'} (position ${k.ti + 1} minus position ${k.ci + 1})`) + '.'; };
    const need = [];
    for (const k of caps) { for (const e of k.evidence) { const t = evText(e); need.push(Math.max(widest(t.text, 12), widest(t.source, 11))); } for (const a of k.actions) { const t = acText(a); need.push(Math.max(widest(t.text, 12), widest(t.owner, 11), widest(t.due, 11), widest(t.status, 11))); } }
    const colW = Math.max(220, ...need.map(w => 18 + w)), textW = colW - 18;
    const LW = n ? Math.max(96, 12 + Math.max(...names.map(l => widest(l, 11)))) : 0;
    const panelW = Math.max(24 + n * LW, 2 * colW + 36, ...caps.map(k => 24 + Math.max(widest(k.title || 'no title', 13), widest(k.note, 11), widest(levelLine(k), 12))));
    const lvLines = names.map(l => wrap(l, LW - 12, 11)), stripH = n ? Math.max(28, 12 + 14 * Math.max(...lvLines.map(l => l.length))) : 0;
    let py = y0; const panels = [];
    caps.forEach(k => {
        const tl = wrap(k.title || 'no title', panelW - 24, 13), hh = Math.max(32, 12 + 17 * tl.length), nl = k.note ? wrap(k.note, panelW - 24, 11) : [], ll = wrap(levelLine(k), panelW - 24, 12);
        const ev = k.evidence.map(e => { const t = evText(e), a = wrap(t.text, textW, 12), s = wrap(t.source, textW, 11); return {e, t, a, s, h: 12 + 15 * a.length + 4 + 14 * s.length}; });
        const ac = k.actions.map(a => { const t = acText(a), b = wrap(t.text, textW, 12), o = wrap(t.owner, textW, 11), d = wrap(t.due, textW, 11), s = wrap(t.status, textW, 11); return {a, t, b, o, d, s, h: 12 + 15 * b.length + 4 + 14 * (o.length + d.length + s.length)}; });
        const stack = hs => hs.length ? hs.reduce((a, b) => a + b, 0) + 8 * (hs.length - 1) : 14;
        let y = py + hh + 8; const noteY = y; if (nl.length) y += 14 * nl.length + 8;
        const stripY = y; if (n) y += stripH + 44 + 8;
        const lineY = y; y += 15 * ll.length + 8; const headY = y; y += 21; const yCards = y;
        const h = (yCards - py) + Math.max(stack(ev.map(e => e.h)), stack(ac.map(a => a.h))) + 12;
        panels.push({k, py, h, tl, hh, nl, ll, ev, ac, noteY, stripY, lineY, headY, yCards}); py += h + 16;
    });
    Object.assign(out, {colW, textW, LW, panelW, lvLines, stripH, panels, levelLine, evText, acText});
    // Section 5: the table.
    const heads = ['Gap', 'Evidence', ...STATUSES, 'Actions'];
    const rows = [...caps.map(k => ({name: k.title || 'no title', cells: [k.gap === undefined ? '-' : String(k.gap), String(k.evidence.length), ...k.counts.map(String), String(k.total)], heavy: false})), {name: 'All capabilities', cells: ['-', String(evTotal), ...sums.map(String), String(total)], heavy: true}];
    const nameW = Math.max(120, 12 + Math.max(...rows.map(r => widest(r.name, 12)), widest('Capability', 11))), nw = Math.max(56, 12 + Math.max(...heads.map(t => widest(t, 11)), ...rows.flatMap(r => r.cells.map(v => whole(v, 12))))), tw = nameW + nw * heads.length;
    const hl = heads.map(t => wrap(t, nw - 12, 11)), hT = Math.max(24, 12 + 14 * Math.max(...hl.map(l => l.length))), yT = py - 16 + 24;
    let y = yT + 15 + 6 + hT; const rowItems = rows.map(r => { const lines = wrap(r.name, nameW - 12, 12), h = Math.max(28, 12 + 15 * lines.length), item = {...r, lines, y, h}; y += h; return item; });
    const ruleLines = wrap(RULE, Math.max(tw, 360) - 12, 11);
    Object.assign(out, {heads, rows: rowItems, nameW, nw, tw, hl, hT, yT, tableEnd: y, ruleLines, py});
    return out;
}
const near = (a, b) => Math.abs(a - b) < .6;
const items = scene => scene.items.slice(1);
const textsOf = item => item.primitives.filter(p => p.kind === 'text').flatMap(p => p.runs);
const itemAt = (scene, x, y, w, h) => items(scene).find(i => near(i.bounds.x, x) && near(i.bounds.y, y) && near(i.bounds.width, w) && near(i.bounds.height, h));
const fillsOf = item => item.primitives.filter(p => p.paint?.fill).map(p => p.paint.fill);
function checkCase(slug) {
    const m = model(slug), scene = load(slug), L = m.left;
    assert.ok(items(scene).some(i => textsOf(i).some(r => r.text === m.caption && near(r.x, L + 8))), `${slug}: caption ${m.caption}`);
    assert.ok(items(scene).some(i => m.assess.every((l, k) => textsOf(i).some(r => r.text === l && near(r.x, L) && near(r.y, 64 + 34 + 11 + 14 * k)))), `${slug}: the sentence about the author`);
    if (!m.caps.length) return m;
    const palette = m.dark ? {planned: '#16233a', 'in-progress': '#1e3a5f', done: '#1a3d2b', dropped: '#2e1f5b'} : {planned: '#e2e8f0', 'in-progress': '#dbeafe', done: '#dcfce7', dropped: '#ede9fe'};
    m.panels.forEach((p, i) => {
        const px = L, xE = px + 12, xA = px + 24 + m.colW, item = itemAt(scene, px, p.py, m.panelW, p.h);
        assert.ok(item, `${slug}: the panel of ${p.k.title}`);
        const expected = [];
        p.tl.forEach((l, k) => expected.push([l, px + 12, p.py + 6 + 13 + 17 * k].join('|')));
        p.nl.forEach((l, k) => expected.push([l, px + 12, p.noteY + 11 + 14 * k].join('|')));
        if (m.n) {
            m.names.forEach((_, k) => m.lvLines[k].forEach((l, q) => expected.push([l, px + 12 + k * m.LW + m.LW / 2, p.stripY + 6 + 11 + 14 * q].join('|'))));
            const rowY = p.stripY + m.stripH;
            if (p.k.ci >= 0) expected.push(['Current', px + 12 + p.k.ci * m.LW + 24, rowY + 15].join('|'));
            if (p.k.ti >= 0) expected.push(['Target', px + 12 + p.k.ti * m.LW + 24, rowY + 22 + 15].join('|'));
        }
        p.ll.forEach((l, k) => expected.push([l, px + 12, p.lineY + 12 + 15 * k].join('|')));
        expected.push(['Evidence', xE, p.headY + 12].join('|'), ['Actions', xA, p.headY + 12].join('|'));
        if (!p.ev.length) expected.push(['None written', xE, p.yCards + 11].join('|'));
        if (!p.ac.length) expected.push(['None written', xA, p.yCards + 11].join('|'));
        assert.deepEqual(textsOf(item).map(r => [r.text, r.x, r.y].join('|')), expected, `${slug}: the text of the panel of ${p.k.title}`);
        const shaded = [p.k.ci, p.k.ti].filter(v => v >= 0), want = shaded.length ? Math.max(...shaded) - Math.min(...shaded) + 1 : 0, shade = m.dark ? '#1e3a5f' : '#dbeafe';
        assert.equal(fillsOf(item).filter(f => f === shade).length, want, `${slug}: the shaded cells of ${p.k.title}`);
        let ey = p.yCards; p.ev.forEach((k, q) => {
            const card = itemAt(scene, xE, ey, m.colW, k.h); assert.ok(card, `${slug}: the evidence ${q} of ${p.k.title}`);
            let ty = ey + 6; const lines = [];
            for (const l of k.a) { lines.push([l, xE + 12, ty + 12].join('|')); ty += 15; } ty += 4; for (const l of k.s) { lines.push([l, xE + 12, ty + 11].join('|')); ty += 14; }
            assert.deepEqual(textsOf(card).map(r => [r.text, r.x, r.y].join('|')), lines, `${slug}: the text of the evidence ${q} of ${p.k.title}`);
            ey += k.h + 8;
        });
        let ay = p.yCards; p.ac.forEach((k, q) => {
            const card = itemAt(scene, xA, ay, m.colW, k.h); assert.ok(card, `${slug}: the action ${q} of ${p.k.title}`);
            let ty = ay + 6; const lines = [];
            for (const l of k.b) { lines.push([l, xA + 12, ty + 12].join('|')); ty += 15; } ty += 4; for (const l of [...k.o, ...k.d, ...k.s]) { lines.push([l, xA + 12, ty + 11].join('|')); ty += 14; }
            assert.deepEqual(textsOf(card).map(r => [r.text, r.x, r.y].join('|')), lines, `${slug}: the text of the action ${q} of ${p.k.title}`);
            assert.equal(card.primitives.find(r => r.paint?.fill)?.paint.fill, palette[k.a.status] ?? (m.dark ? '#394b63' : '#ffffff'), `${slug}: the fill of the action ${q} of ${p.k.title}`);
            ay += k.h + 8;
        });
    });
    const head = itemAt(scene, L, m.yT + 21, m.tw, m.hT); assert.ok(head, `${slug}: the head of the table`);
    m.heads.forEach((t, c) => assert.deepEqual(textsOf(head).filter(r => near(r.x, L + m.nameW + m.nw * c + m.nw / 2)).map(r => r.text), m.hl[c], `${slug}: heading ${t}`));
    for (const r of m.rows) {
        const item = itemAt(scene, L, r.y, m.tw, r.h); assert.ok(item, `${slug}: the table row ${r.name}`);
        assert.deepEqual(textsOf(item).filter(t => near(t.x, L + 6)).map(t => t.text), r.lines, `${slug}: the name ${r.name}`);
        r.cells.forEach((v, c) => assert.deepEqual(textsOf(item).filter(t => near(t.x, L + m.nameW + m.nw * c + m.nw / 2)).map(t => [t.text, t.y].join('|')), [[v, r.y + r.h / 2 + 4].join('|')], `${slug}: ${r.name} column ${m.heads[c]}`));
    }
    assert.ok(items(scene).some(i => m.ruleLines.every((l, k) => textsOf(i).some(r => r.text === l && near(r.x, L) && near(r.y, m.tableEnd + 8 + 11 + 14 * k)))), `${slug}: the rule under the table`);
    return m;
}
test('the worked example of the chapter: three capabilities, gaps 2, 1 and 0, counts by status', () => {
    const m = checkCase('capability-worked'), by = name => m.caps.find(k => k.title === name);
    assert.equal(m.caption, '3 capabilities, 3 evidence items, 5 actions');
    assert.deepEqual([by('Data analysis').gap, by('Presenting').gap, by('Coaching').gap], [2, 1, 0]);
    assert.deepEqual([by('Data analysis').ci, by('Data analysis').ti], [1, 3]);
    assert.deepEqual(by('Data analysis').counts, [1, 1, 0, 0]); assert.deepEqual(by('Presenting').counts, [0, 0, 1, 1]); assert.deepEqual(by('Coaching').counts, [0, 0, 1, 0]);
    assert.deepEqual(m.sums, [1, 1, 2, 1]); assert.equal(m.total, 5); assert.equal(m.evTotal, 3);
    assert.equal(m.LW, 96); assert.equal(m.colW, 220); assert.equal(m.panelW, 476);
});
test('a full plan, one capability, nine levels, zero and negative gaps, every status and the same cell', () => { for (const slug of ['capability-full', 'capability-one', 'capability-nine', 'capability-gaps', 'capability-statuses', 'capability-same-cell']) checkCase(slug); const g = model('capability-gaps'); assert.deepEqual(g.caps.map(k => k.gap), [0, -3, 3]); const nine = model('capability-nine'); assert.equal(nine.n, 9); assert.equal(nine.caps[0].gap, 6); });
test('notes, levels matched ignoring capital letters, long names, empty columns and the large plan', () => {
    for (const slug of ['capability-notes', 'capability-level-case', 'capability-long', 'capability-none', 'capability-notes-element', 'capability-grid', 'capability-dark']) checkCase(slug);
    assert.equal(model('capability-level-case').caps[0].gap, 2); const g = model('capability-grid'); assert.equal(g.caps.length, 10); assert.equal(g.n, 6);
});
test('a scale that is missing or cannot be read draws no strip and no gap, and every level is written as the author wrote it', () => {
    for (const slug of ['capability-levels-missing', 'capability-levels-one', 'capability-levels-ten', 'capability-levels-empty', 'capability-levels-twice']) { const m = checkCase(slug); assert.equal(m.n, 0, slug); assert.ok(m.caps.every(k => k.gap === undefined), slug); }
});
test('what is wrong is drawn or left out as the chapter says', () => {
    for (const slug of ['capability-kind', 'capability-level-unknown', 'capability-level-missing', 'capability-title-twice', 'capability-kind-inside', 'capability-evidence-missing', 'capability-action-missing', 'capability-action-status', 'capability-due-text', 'capability-outside', 'capability-object-outside', 'capability-empty']) checkCase(slug);
    const u = model('capability-level-unknown'); assert.deepEqual(u.caps.map(k => k.gap), [undefined, undefined]);
    const s = model('capability-action-status'); assert.deepEqual(s.caps[0].counts, [0, 0, 1, 0]); assert.equal(s.caps[0].actions.length, 3);
    const o = model('capability-outside'); assert.deepEqual(o.caps.map(k => k.title), ['Writing', 'Inner']); assert.equal(o.caps[0].evidence.length, 1);
    const x = model('capability-object-outside'); assert.equal(x.caps.length, 1); assert.equal(x.evTotal, 1);
    const e = model('capability-empty'); assert.equal(e.caps.length, 0); assert.equal(e.caption, '0 capabilities, 0 evidence items, 0 actions');
});
test('cards take the status fills of the chapter under a light theme and the deep ones under a dark theme', () => {
    const fills = slug => new Set(items(load(slug)).flatMap(i => i.primitives.filter(p => p.kind === 'path' && p.paint?.fill).map(p => p.paint.fill)));
    const light = fills('capability-full'), dark = fills('capability-dark');
    for (const f of ['#e2e8f0', '#dbeafe', '#dcfce7', '#ede9fe', '#ffffff']) assert.ok(light.has(f), 'light: ' + f);
    for (const f of ['#16233a', '#1e3a5f', '#1a3d2b', '#2e1f5b']) assert.ok(dark.has(f), 'dark: ' + f);
    for (const f of ['#e2e8f0', '#dbeafe', '#dcfce7', '#ede9fe']) assert.ok(!dark.has(f), 'dark: no light status fill is left under the dark theme: ' + f);
});
