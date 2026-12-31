import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';

// Recomputes the worked example and other cases of standard/presentation/rendering-doc-explain.md. The model is written from the chapter, not from the code or from the shared module: it reads the question, the sections,
// the evidence and the links from the authored data of the case (section 1), counts the links (section 3), sizes the header, the blocks and the chips (section 4), places the evidence under the blocks and the evidence map (sections 5 and 6),
// the checks, the notes and what is not drawn (section 7), then looks for the item, the text and the position of the model in the committed scene of the case. The inputs are the conformance cases themselves (tooling/website/conformance-cases.mjs).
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
const label = k => k[0].toUpperCase() + k.slice(1);
const SECTIONS = ['concept', 'rationale', 'alternative'];
// Section 1 to 3: what is read and what is counted.
export function model(slug) {
    const c = cases.find(x => x.slug === slug), dark = c.view?.style?.theme === 'night', str = v => v === undefined || v === null ? '' : String(v).trim();
    const x = e => e.def?.metadata?.x_explain ?? {}, objects = c.elements.filter(e => e.role === 'object'), ids = new Set(objects.map(e => e.id));
    const inner = new Set(); for (const e of objects) for (const m of e.def?.members ?? []) { const id = m.id.replace('conf::', ''); if (ids.has(id)) inner.add(id); }
    const todo = objects.filter(e => !inner.has(e.id) && (x(e).kind === 'question' || x(e).kind === 'evidence' || SECTIONS.includes(x(e).kind)));
    let question; { const qs = todo.filter(e => x(e).kind === 'question'); if (qs.length && str(qs[0].title)) question = {title: str(qs[0].title), text: str(x(qs[0]).text)}; }
    const kept = []; let ns = 0, ne = 0;
    for (const e of todo) { const k = x(e).kind; if (k === 'question') continue; if (k === 'evidence') { if (ne >= 20) continue; ne++; } else { if (ns >= 30) continue; ns++; } kept.push(e); }
    const sections = kept.filter(e => x(e).kind !== 'evidence' && str(e.title)).map(e => ({id: e.id, kind: x(e).kind, title: str(e.title), text: str(x(e).text), claim: x(e).kind !== 'concept', links: []}));
    const evidence = kept.filter(e => x(e).kind === 'evidence').map(e => ({id: e.id, ident: str(x(e).id), statement: str(e.title), source: str(x(e).source), diagram: str(x(e).diagram), claims: 0}));
    const pairs = new Set();
    for (const r of (c.relations ?? []).filter(r => r.role === 'assoc')) {
        const k = str(r.def?.metadata?.x_explain?.kind); if (k && k !== 'supports') continue;
        const ei = evidence.findIndex(e => e.id === r.from), si = sections.findIndex(s => s.id === r.to);
        if (ei < 0 || si < 0 || !sections[si].claim || pairs.has(ei + ':' + si)) continue;
        pairs.add(ei + ':' + si); sections[si].links.push(ei); evidence[ei].claims++;
    }
    const total = sections.reduce((a, s) => a + s.links.length, 0), claims = sections.filter(s => s.claim);
    const caption = `${plural(sections.length, 'section', 'sections')}, ${plural(evidence.length, 'evidence item', 'evidence items')}, ${plural(total, 'link', 'links')}`;
    const unsupported = claims.filter(s => !s.links.length).map(s => s.title), unlinked = evidence.map((e, i) => e.claims ? -1 : i).filter(i => i >= 0);
    const out = {c, dark, question, sections, evidence, total, claims, caption, unsupported, unlinked, wrap, whole, widest};
    if (!c.elements.length) return out;
    // Section 4: sizes.
    const body = s => s.text || 'text not written';
    const chipText = e => ({id: e.ident || 'no id', statement: e.statement || 'no statement', source: e.source ? 'Source: ' + e.source : 'source not written', diagram: e.diagram ? 'Diagram: ' + e.diagram : ''});
    const blockW = Math.max(440, ...sections.map(s => 30 + Math.max(widest(s.title, 13), widest(body(s), 12), whole(label(s.kind), 11) + 12, widest('No evidence linked', 11))));
    const chipW = Math.max(260, ...evidence.map(e => { const t = chipText(e); return 24 + Math.max(widest(t.id, 12), widest(t.statement, 12), widest(t.source, 11), t.diagram ? 12 + widest(t.diagram, 11) : 0); }));
    const textW = blockW - 30, qTitle = question?.title ?? 'No question written', qText = question?.text ?? '';
    const pageW = Math.max(sections.some(s => s.links.length) ? blockW + 24 + chipW : blockW, 24 + widest(qTitle, 16), qText ? 24 + widest(qText, 12) : 0);
    const ql = wrap(qTitle, pageW - 24, 16), tl = qText ? wrap(qText, pageW - 24, 12) : [], hh = 8 + 15 + 4 + 21 * ql.length + (tl.length ? 2 + 15 * tl.length : 0) + 4 + 14 + 8, top = 64, left = 32;
    const chip = e => { const t = chipText(e), a = wrap(t.id, chipW - 24, 12), b = wrap(t.statement, chipW - 24, 12), s = wrap(t.source, chipW - 24, 11), d = t.diagram ? wrap(t.diagram, chipW - 36, 11) : []; return {e, a, b, s, d, h: 6 + 15 * (a.length + b.length) + 2 + 14 * s.length + (d.length ? 12 + 14 * d.length : 0) + 6}; };
    let y = top + hh;
    const rows = sections.map(s => {
        y += 16;
        const th = wrap(s.title, textW, 13), bl = wrap(body(s), textW, 12), flag = s.claim && !s.links.length, bh = 6 + 16 + 4 + 17 * th.length + 4 + 15 * bl.length + (flag ? 18 : 0) + 8;
        const chips = s.links.map(i => chip(evidence[i])), stack = chips.reduce((a, k) => a + k.h, 0) + 8 * Math.max(0, chips.length - 1), h = Math.max(bh, stack), row = {s, th, bl, flag, chips, y, h};
        y += h; return row;
    });
    Object.assign(out, {blockW, chipW, textW, pageW, ql, tl, hh, top, left, rows, chip, qTitle, qText});
    let unl = []; if (unlinked.length) { y += 16; out.unlinkedY = y; y += 15 + 6; unl = unlinked.map(i => { const k = chip(evidence[i]), r = {k, y}; y += k.h + 8; return r; }); y -= 8; }
    out.unl = unl;
    // Section 6: the evidence map.
    if (claims.length) {
        const heads = [...evidence.map(e => e.ident || 'no id'), 'Linked'];
        const trs = [...claims.map(s => ({name: `${label(s.kind)}: ${s.title}`, cells: [...evidence.map((_, i) => s.links.includes(i) ? 'linked' : ''), String(s.links.length)], heavy: false})), {name: 'Claims', cells: [...evidence.map(e => String(e.claims)), String(total)], heavy: true}];
        const nameW = Math.max(200, 12 + Math.max(...trs.map(r => widest(r.name, 12)), widest('Claim', 11)));
        const nw = Math.max(56, 12 + Math.max(...heads.map(t => widest(t, 11)), whole('linked', 11), ...trs.flatMap(r => r.cells.map(v => whole(v, 12))))), tw = nameW + nw * heads.length;
        const hl = heads.map(t => wrap(t, nw - 12, 11)), hT = Math.max(24, 12 + 14 * Math.max(...hl.map(l => l.length)));
        y += 24; out.titleY = y; y += 15 + 6; out.headY = y; y += hT;
        const items = trs.map(r => { const lines = wrap(r.name, nameW - 12, 12), h = Math.max(28, 12 + 15 * lines.length), it = {...r, lines, y, h}; y += h; return it; });
        Object.assign(out, {heads, trs: items, nameW, nw, tw, hl, hT});
    }
    const wide = Math.max(pageW, out.tw ?? 0, unlinked.length ? chipW : 0), bandText = wide - 24;
    out.wide = wide; out.sectionsAt = [];
    const section = (title, lines) => { if (!lines.length) return; y += 16; const wrapped = lines.map(l => wrap(l, bandText, 11)), h = 15 + 6 + wrapped.reduce((a, w) => a + 14 * w.length + 2, 0); out.sectionsAt.push({title, lines, wrapped, y, h}); y += h; };
    const list = names => names.length ? ` (${names.join('; ')})` : '';
    section('Checks', [`Claims with no evidence linked: ${unsupported.length}${list(unsupported)}`, `Evidence linked to no claim: ${unlinked.length}${list(unlinked.map(i => evidence[i].ident || 'no id'))}`, 'These checks state what is linked, not whether it is true.']);
    section('How this was computed', ['A link is an assoc written from an evidence item to the rationale or alternative it supports. The counts are counts of the sections, the evidence items and those links that are written. Nothing is run, proved, graded or published; a diagram named in an evidence item is text only and is not opened.']);
    return out;
}
const near = (a, b) => Math.abs(a - b) < .6;
const items = scene => scene.items.slice(1);
const textsOf = item => item.primitives.filter(p => p.kind === 'text').flatMap(p => p.runs);
const itemAt = (scene, x, y, w, h) => items(scene).find(i => near(i.bounds.x, x) && near(i.bounds.y, y) && near(i.bounds.width, w) && near(i.bounds.height, h));
const key = r => [r.text, r.x, r.y].join('|');
function chipExpected(k, cx, cy) {
    const out = []; let ty = cy + 6;
    for (const l of k.a) { out.push(key({text: l, x: cx + 12, y: ty + 12})); ty += 15; }
    for (const l of k.b) { out.push(key({text: l, x: cx + 12, y: ty + 12})); ty += 15; }
    ty += 2; for (const l of k.s) { out.push(key({text: l, x: cx + 12, y: ty + 11})); ty += 14; }
    if (k.d.length) { ty += 4; k.d.forEach((l, n) => out.push(key({text: l, x: cx + 18, y: ty + 4 + 11 + 14 * n}))); }
    return out;
}
function checkCase(slug) {
    const m = model(slug), scene = load(slug), colours = m.dark ? {concept: '#1e3a5f', rationale: '#1a3d2b', alternative: '#4a3410'} : {concept: '#dbeafe', rationale: '#dcfce7', alternative: '#fef3c7'};
    const header = itemAt(scene, m.left, m.top, m.pageW, m.hh); assert.ok(header, `${slug}: the header`);
    const ht = textsOf(header).map(key), expected = [key({text: 'Explanation: why, not how', x: 44, y: m.top + 20})];
    m.ql.forEach((l, k) => expected.push(key({text: l, x: 44, y: m.top + 8 + 15 + 4 + 16 + 21 * k})));
    const qEnd = m.top + 8 + 15 + 4 + 21 * m.ql.length; m.tl.forEach((l, k) => expected.push(key({text: l, x: 44, y: qEnd + 2 + 12 + 15 * k})));
    expected.push(key({text: m.caption, x: 44, y: qEnd + (m.tl.length ? 2 + 15 * m.tl.length : 0) + 4 + 11}));
    assert.deepEqual(ht, expected, `${slug}: the header texts`);
    for (const r of m.rows) {
        const block = itemAt(scene, m.left, r.y, m.blockW, r.h); assert.ok(block, `${slug}: the block ${r.s.title}`);
        const exp = [key({text: label(r.s.kind), x: m.left + 24, y: r.y + 18})]; let ty = r.y + 26;
        r.th.forEach((l, k) => exp.push(key({text: l, x: m.left + 18, y: ty + 13 + 17 * k}))); ty += 17 * r.th.length + 4;
        r.bl.forEach((l, k) => exp.push(key({text: l, x: m.left + 18, y: ty + 12 + 15 * k}))); ty += 15 * r.bl.length;
        if (r.flag) exp.push(key({text: 'No evidence linked', x: m.left + 18, y: ty + 4 + 11}));
        assert.deepEqual(textsOf(block).map(key), exp, `${slug}: the text of the block ${r.s.title}`);
        const pill = block.primitives.find(p => p.paint?.fill === colours[r.s.kind]); assert.ok(pill, `${slug}: the kind colour of ${r.s.title}`);
        let cy = r.y; const cx = m.left + m.blockW + 24;
        r.chips.forEach(k => { const item = itemAt(scene, cx, cy, m.chipW, k.h); assert.ok(item, `${slug}: the chip ${k.e.ident} beside ${r.s.title}`); assert.deepEqual(textsOf(item).map(key), chipExpected(k, cx, cy), `${slug}: the text of the chip ${k.e.ident}`); cy += k.h + 8; });
    }
    if (m.unl.length) {
        const title = 'Evidence linked to no claim', item = itemAt(scene, m.left, m.unlinkedY, whole(title, 13), 15); assert.ok(item, `${slug}: the heading of the unlinked evidence`);
        for (const u of m.unl) { const chip = itemAt(scene, m.left, u.y, m.chipW, u.k.h); assert.ok(chip, `${slug}: the unlinked chip ${u.k.e.ident}`); assert.deepEqual(textsOf(chip).map(key), chipExpected(u.k, m.left, u.y), `${slug}: the text of the unlinked chip`); }
    }
    if (m.claims.length) {
        assert.ok(itemAt(scene, m.left, m.titleY, whole('Evidence map: claims by evidence', 13), 15), `${slug}: the title of the map`);
        const head = itemAt(scene, m.left, m.headY, m.tw, m.hT); assert.ok(head, `${slug}: the head of the map`);
        m.heads.forEach((t, c) => assert.deepEqual(textsOf(head).filter(r => near(r.x, m.left + m.nameW + m.nw * c + m.nw / 2)).map(r => r.text), m.hl[c], `${slug}: heading ${t}`));
        for (const r of m.trs) {
            const item = itemAt(scene, m.left, r.y, m.tw, r.h); assert.ok(item, `${slug}: the row ${r.name}`);
            assert.deepEqual(textsOf(item).filter(t => near(t.x, m.left + 6)).map(t => t.text), r.lines, `${slug}: the name ${r.name}`);
            r.cells.forEach((v, c) => assert.deepEqual(textsOf(item).filter(t => near(t.x, m.left + m.nameW + m.nw * c + m.nw / 2)).map(t => [t.text, t.y].join('|')), v ? [[v, r.y + r.h / 2 + 4].join('|')] : [], `${slug}: ${r.name} column ${m.heads[c]}`));
        }
    }
    for (const s of m.sectionsAt) {
        const item = itemAt(scene, m.left, s.y, m.wide, s.h); assert.ok(item, `${slug}: the section ${s.title}`);
        const exp = [key({text: s.title, x: m.left, y: s.y + 15})]; let ly = s.y + 15 + 6; s.wrapped.forEach(w => { w.forEach((l, k) => exp.push(key({text: l, x: m.left + 12, y: ly + 11 + 14 * k}))); ly += 14 * w.length + 2; });
        assert.deepEqual(textsOf(item).map(key), exp, `${slug}: the text of ${s.title}`);
    }
    return m;
}
test('the worked example of the chapter: four sections, three evidence items, four links, counts of links by claim and by evidence', () => {
    const m = checkCase('explain-worked');
    assert.equal(m.caption, '4 sections, 3 evidence items, 4 links');
    assert.deepEqual(m.claims.map(s => [s.title, s.links.length]), [['Mistakes are found early', 1], ['Knowledge spreads', 2], ['Test everything instead', 1]]);
    assert.deepEqual(m.evidence.map(e => e.claims), [2, 1, 1]); assert.equal(m.total, 4); assert.deepEqual(m.unsupported, []); assert.deepEqual(m.unlinked, []);
    assert.equal(m.blockW, 440); assert.equal(m.chipW, 260); assert.equal(m.pageW, 724); assert.equal(m.hh, 74);
    // The numbers of the chapter, section 9.
    assert.deepEqual(m.rows.map(r => [r.y, r.h]), [[154, 70], [240, 73], [329, 154], [499, 84]]); assert.deepEqual(m.rows.map(r => r.chips.map(c => c.h)), [[], [73], [73, 73], [84]]);
    assert.equal(m.titleY, 607); assert.equal(m.headY, 628); assert.equal(m.nameW, 200); assert.equal(m.nw, 61); assert.equal(m.tw, 444); assert.equal(m.hT, 26);
    assert.deepEqual(m.trs.map(r => [r.y, r.h]), [[654, 42], [696, 42], [738, 42], [780, 28]]); assert.deepEqual(m.trs[1].cells, ['linked', 'linked', '', '2']); assert.deepEqual(m.trs[3].cells, ['2', '1', '1', '4']);
    assert.deepEqual(m.sectionsAt.map(s => [s.title, s.y, s.h]), [['Checks', 824, 69], ['How this was computed', 909, 65]]);
});
test('a full explanation, one concept, no question, the three kinds, a shared item, no evidence and unlinked evidence', () => { for (const slug of ['explain-full', 'explain-one', 'explain-no-question', 'explain-kinds', 'explain-shared', 'explain-no-evidence', 'explain-unlinked']) checkCase(slug); });
test('the full explanation: an item that supports two claims, a claim with no evidence and an item linked to no claim', () => {
    const m = checkCase('explain-full'); assert.deepEqual(m.unsupported, ['Build every page for every visit']); assert.deepEqual(m.unlinked, [3]); assert.deepEqual(m.evidence.map(e => e.claims), [2, 1, 1, 0]); assert.equal(m.total, 4);
    const s = checkCase('explain-shared'); assert.deepEqual(s.evidence.map(e => e.claims), [3]); assert.equal(s.rows.reduce((a, r) => a + r.chips.length, 0), 3);
    const n = checkCase('explain-one'); assert.equal(n.claims.length, 0); assert.equal(n.pageW, n.blockW);
});
test('notes, the note element, long names, the large case, the empty explanation and the night theme', () => {
    for (const slug of ['explain-notes', 'explain-note-element', 'explain-long', 'explain-grid', 'explain-empty', 'explain-dark']) checkCase(slug);
    const g = checkCase('explain-grid'); assert.equal(g.sections.length, 12); assert.equal(g.evidence.length, 12); assert.equal(g.total, 14);
});
test('the limits: the first 30 sections and the first 20 evidence items are read', () => {
    const s = checkCase('explain-limit-sections'); assert.equal(s.sections.length, 30);
    const e = checkCase('explain-limit-evidence'); assert.equal(e.evidence.length, 20); assert.equal(e.total, 1);
});
test('what is wrong is drawn or left out as the chapter says', () => {
    for (const slug of ['explain-kind-unknown', 'explain-kind-missing', 'explain-question-two', 'explain-question-untitled', 'explain-section-missing', 'explain-evidence-missing', 'explain-evidence-duplicate', 'explain-link-reversed', 'explain-link-concept', 'explain-link-kinds', 'explain-link-kind', 'explain-link-twice', 'explain-link-end', 'explain-outside', 'explain-unused-fields']) checkCase(slug);
    assert.equal(model('explain-kind-unknown').sections.length, 1); assert.equal(model('explain-question-two').question.title, 'The first question'); assert.equal(model('explain-question-untitled').question, undefined);
    assert.equal(model('explain-section-missing').sections.length, 2); assert.equal(model('explain-link-reversed').total, 1); assert.equal(model('explain-link-concept').total, 1); assert.equal(model('explain-link-kinds').total, 1);
    assert.equal(model('explain-link-kind').total, 1); assert.equal(model('explain-link-twice').total, 1); assert.equal(model('explain-link-end').total, 1); assert.equal(model('explain-outside').sections.length, 1);
});
test('blocks take the kind fills of the chapter under a light theme and the deep ones under a dark theme', () => {
    const fillsOf = slug => new Set(items(load(slug)).flatMap(i => i.primitives.filter(p => p.kind === 'path' && p.paint?.fill).map(p => p.paint.fill)));
    const light = fillsOf('explain-full'), dark = fillsOf('explain-dark');
    for (const f of ['#dbeafe', '#dcfce7', '#fef3c7', '#ffffff']) assert.ok(light.has(f), 'light: ' + f);
    for (const f of ['#1e3a5f', '#1a3d2b', '#4a3410']) assert.ok(dark.has(f), 'dark: ' + f);
    for (const f of ['#dbeafe', '#dcfce7', '#fef3c7']) assert.ok(!dark.has(f), 'dark: no light kind fill is left under the dark theme: ' + f);
});
test('the fixed words of the picture are drawn: the header, the checks, how it was computed and the sentence about truth', () => {
    const scene = load('explain-full'), all = items(scene).flatMap(textsOf).map(r => r.text);
    for (const t of ['Explanation: why, not how', 'Checks', 'How this was computed', 'These checks state what is linked, not whether it is true.', 'Evidence map: claims by evidence', 'Evidence linked to no claim', 'No evidence linked']) assert.ok(all.includes(t), t);
    assert.ok(all.some(t => /text only and is not opened/.test(t)), 'a diagram is text only');
});
test('notes and what is not drawn are written under the picture, in the words of the chapter', () => {
    const lines = slug => { const scene = load(slug), out = {}; for (const i of items(scene)) { const t = textsOf(i).map(r => r.text); if (t[0] === 'Notes' || t[0] === 'Not drawn') out[t[0]] = t.slice(1).join(' '); } return out; };
    const expected = {
        'explain-kind-unknown': {'Not drawn': 'A summary (kind written: summary): Not a kind.'},
        'explain-kind-missing': {'Not drawn': 'No kind written: Unfinished: No kind yet.'},
        'explain-question-two': {'Not drawn': 'Second question, not read: The second question: Left out.'},
        'explain-question-untitled': {'Not drawn': 'A question with no title: A question with only context.'},
        'explain-section-missing': {'Not drawn': 'A concept with no title: No heading.'},
        'explain-link-reversed': {'Not drawn': 'Link left out (written from the claim to the evidence): A reason to E1'},
        'explain-link-concept': {'Not drawn': 'Link left out (a concept): E1 to A concept'},
        'explain-link-kind': {'Not drawn': 'Link left out (kind refutes): E2 to A reason'},
        'explain-link-twice': {'Not drawn': 'Link left out (written twice): E1 to A reason: The repeat.'},
        'explain-link-end': {'Not drawn': 'A concept with no title: No heading. Link left out (it does not end at a rationale or an alternative): E1 to Where may a link end? Link left out (an end that is not read): no title to A reason'},
        'explain-outside': {'Not drawn': 'Inside another element, not read: The inner rationale: Not read.'},
        'explain-limit-sections': {'Not drawn': 'Past the limit of 30 sections, not read: Section 31: Text 31.'},
        'explain-limit-evidence': {'Not drawn': 'Past the limit of 20 evidence items, not read: E21 Item 21 (source: Source 21) Link left out (an end past the limit): Item 21 to One reason'},
        'explain-unused-fields': {'Not drawn': 'Not used by a question, Which fields are unused?: id: Q-1; source: The kick-off; diagram: kick-off.sbnd Not used by a concept, A concept: source: A book Not used by a rationale, A reason: id: R-1 Not used by an evidence item, E1: text: An evidence item has no text.', Notes: 'E1: Kept in the notes. Link E1 to A reason: Backs the reason: Counted twice.'},
        'explain-notes': {Notes: 'Question: Asked at the kick-off. A concept: Needs a picture. A reason: Agreed on Monday. E1: Rechecked in April. Link E1 to A reason: Counted twice.'},
    };
    for (const [slug, want] of Object.entries(expected)) assert.deepEqual(lines(slug), want, slug);
});
