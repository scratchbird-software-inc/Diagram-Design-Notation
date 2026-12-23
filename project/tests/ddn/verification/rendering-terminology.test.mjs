import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';

// Recomputes the worked example and the other cases of standard/presentation/rendering-terminology.md. The model is written from the chapter, not from the code or from the shared module: it works out the numbers, the matches,
// the ticks and the caption (section 3), sizes the columns (section 4), the band (section 5), the headings (section 6), the heads and the rows (section 7), the chips and the Confirmed cells (sections 8 and 9), the last heading (section 10)
// and the caption (section 11), then looks for every rectangle, text, dot and tick of the model in the committed scene of the case. The inputs are the conformance cases themselves (tooling/website/conformance-cases.mjs).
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
const clean = v => typeof v === 'string' ? v.trim() : '';
const STEP = {16: 20, 13: 17, 12: 15, 11: 14};
const DOT = {draft: '#d97706', approved: '#16a34a', deprecated: '#dc2626'}, GREY = '#94a3b8', STATUSES = ['draft', 'approved', 'deprecated'];
const HEADS = [['No.', 44], ['Term', 150], ['Aliases', 110], ['Definition', 260], ['Scope', 110], ['Status', 104], ['Links', 230]];
const list = v => typeof v === 'string' ? v.split(';').map(s => s.trim()).filter(Boolean) : [];
const caps = (n, one) => `${n} ${n === 1 ? one : one + 's'}`;
export function model(slug) {
    const c = cases.find(x => x.slug === slug), options = c.view?.projection?.options ?? {};
    const record = clean(options.term_record), scope = clean(options.term_scope), note = clean(options.term_note);
    const objects = c.elements.filter(e => e.role === 'object').map(e => ({title: clean(e.title ?? ''), x: e.def?.metadata?.x_term ?? {}}));
    const terms = objects.filter(o => clean(o.x.kind) === 'term'), others = objects.filter(o => clean(o.x.kind) !== 'term');
    // Section 3: a link text matches the first term whose label or id is the same.
    const find = t => terms.findIndex(o => same(o.title) === same(t) || (clean(o.x.id) !== '' && same(clean(o.x.id)) === same(t)));
    terms.forEach((o, i) => {
        o.links = [...['broader', 'narrower', 'related'].flatMap(g => list(o.x[g]).map(t => ({g, t, at: find(t)}))), ...(clean(o.x.replaced_by) ? [{g: 'replaced by', t: clean(o.x.replaced_by), at: find(clean(o.x.replaced_by))}] : [])];
        o.status = clean(o.x.status);
    });
    const linkText = l => l.at >= 0 ? [l.g + ':', 'T' + (l.at + 1), terms[l.at].title].filter(Boolean).join(' ') : l.g + ': ' + l.t;
    // Section 3: the caption.
    const statusCounts = STATUSES.map(w => [w, terms.filter(o => o.status === w).length]).filter(p => p[1]).map(p => `${p[0]} ${p[1]}`), all = terms.flatMap(o => o.links);
    const caption = `${caps(terms.length, 'term')}${statusCounts.length ? ': ' + statusCounts.join(', ') : ''}; ${caps(all.length, 'link')}, ${all.filter(l => l.at < 0).length} unmatched`;
    // Section 8: the outline. A term's parents are named by its broader list or by the narrower list of the parent; a self link is ignored.
    const parentOf = terms.map(() => new Set());
    terms.forEach((o, i) => o.links.forEach(l => { if (l.at < 0 || l.at === i) return; if (l.g === 'broader') parentOf[i].add(l.at); if (l.g === 'narrower') parentOf[l.at].add(i); }));
    const childrenOf = j => terms.map((_, i) => i).filter(i => parentOf[i].has(j)), outline = [], seen = new Set();
    const descend = (i, depth, above) => { outline.push({i, depth, repeat: false}); seen.add(i); for (const k of childrenOf(i)) { if (above.includes(k)) outline.push({i: k, depth: depth + 1, repeat: true}); else descend(k, depth + 1, above.concat(k)); } };
    terms.forEach((_, i) => { if (parentOf[i].size === 0) descend(i, 0, [i]); });
    terms.forEach((_, i) => { if (!seen.has(i)) descend(i, 0, [i]); });
    // Section 4: the cells.
    const t = (s, size = 12, bold = false, dim = false) => s ? [{t: 'text', s, size, bold, dim}] : [];
    const rows = terms.map((o, i) => [t('T' + (i + 1), 13, true), [...t(o.title, 13, true), ...t(clean(o.x.id), 11, false, true)], list(o.x.aliases).flatMap(a => t(a)),
        [...t(clean(o.x.definition)), ...t(clean(o.x.source) ? 'Source: ' + clean(o.x.source) : '', 11, false, true), ...t(clean(o.x.note) ? 'Note: ' + clean(o.x.note) : '', 11, false, true)], t(clean(o.x.scope)),
        o.status ? [{t: 'chip', word: o.status, colour: DOT[o.status] ?? GREY}] : [], o.links.map(l => ({t: 'link', s: linkText(l), matched: l.at >= 0}))]);
    const partW = p => p.t === 'text' ? widest(p.s, p.size) : p.t === 'chip' ? whole(p.word, 11) + 26 : widest(p.s, 12) + (p.matched ? 0 : 8);
    const colW = HEADS.map(([h, base], ci) => Math.max(base, widest(h, 11) + 12, ...rows.flatMap(r => r[ci].map(p => partW(p) + 12)), ci === 0 ? whole('T' + terms.length, 13) + 12 : 0));
    const tableW = colW.reduce((a, b) => a + b, 0), numW = whole('T' + terms.length, 13) + 6;
    const outlineW = Math.max(0, ...outline.map(r => 20 * r.depth + numW + widest(terms[r.i].title + (r.repeat ? ' (repeats)' : ''), 12)));
    const wide = Math.max(tableW, 360, widest(record, 16) + 24, widest('Scope: ' + scope, 13) + 24, widest(note, 13) + 24, outlineW + 24), bandText = wide - 24;
    const left = 32, top = 64, rects = [], texts = [], dots = [], text = (s, x, y, size) => texts.push({t: s, x, y, size}), rect = (x, y, width, height) => rects.push({x, y, width, height});
    // Section 5: the band.
    const recordL = record ? wrap(record, bandText, 16) : [], scopeL = scope ? wrap('Scope: ' + scope, bandText, 13) : [], noteL = note ? wrap(note, bandText, 13) : [];
    const parts = [20 * recordL.length, 17 * scopeL.length, 17 * noteL.length].filter(h => h > 0); let y = top, bandH = 0;
    if (parts.length) {
        bandH = 8 + parts.reduce((a, b) => a + b, 0) + 4 * (parts.length - 1) + 8; rect(left, top, wide, bandH); let by = top + 8;
        recordL.forEach((l, j) => text(l, left + 12, by + 16 + 20 * j, 16)); by += recordL.length ? 20 * recordL.length + 4 : 0;
        scopeL.forEach((l, j) => text(l, left + 12, by + 13 + 17 * j, 13)); by += scopeL.length ? 17 * scopeL.length + 4 : 0;
        noteL.forEach((l, j) => text(l, left + 12, by + 13 + 17 * j, 13)); y = top + bandH;
    }
    // Section 6: the headings.
    const heading = (title, empty) => { y += 16; text(title, left, y + 15, 15); if (empty) text('none written', left + 12, y + 15 + 9 + 14, 12); y += 24 + (empty ? 22 : 0); };
    heading('Terms', !terms.length); const heights = [];
    if (terms.length) {
        const colX = colW.map((_, c) => left + colW.slice(0, c).reduce((a, b) => a + b, 0)), headLines = HEADS.map(([h], c) => wrap(h, colW[c] - 12, 11)), headH = Math.max(28, 12 + 14 * Math.max(...headLines.map(h => h.length)));
        colX.forEach((cx, c) => { rect(cx, y, colW[c], headH); headLines[c].forEach((l, j) => text(l, cx + 6, y + 6 + 11 + 14 * j, 11)); }); y += headH;
        rows.forEach(r => {
            // Section 7: the rows.
            const laid = r.map((cell, ci) => cell.map(p => { const inner = colW[ci] - 12, lines = p.t === 'text' ? wrap(p.s, inner, p.size) : p.t === 'link' ? wrap(p.s, inner - (p.matched ? 0 : 8), 12) : [];
                return {p, lines, h: p.t === 'text' ? STEP[p.size] * lines.length : p.t === 'chip' ? 20 : p.matched ? 15 * lines.length : 8 + 15 * lines.length + 14 + 2}; }));
            const h = Math.max(28, ...laid.map(c => 12 + c.reduce((a, q) => a + q.h, 0))); heights.push(h);
            colX.forEach((cx, c) => rect(cx, y, colW[c], h));
            laid.forEach((cell, ci) => {
                let ty = y + 6; const cx = colX[ci] + 6;
                for (const q of cell) {
                    if (q.p.t === 'text') q.lines.forEach((l, j) => text(l, cx, ty + q.p.size + STEP[q.p.size] * j, q.p.size));
                    else if (q.p.t === 'chip') { rect(cx, ty, whole(q.p.word, 11) + 26, 20); dots.push({x: cx + 6, y: ty + 6, width: 8, height: 8, fill: q.p.colour}); text(q.p.word, cx + 18, ty + 14, 11); }
                    else if (q.p.matched) q.lines.forEach((l, j) => text(l, cx, ty + 12 + 15 * j, 12));
                    else { rect(cx, ty, colW[ci] - 12, q.h - 2); q.lines.forEach((l, j) => text(l, cx + 4, ty + 4 + 12 + 15 * j, 12)); text('not in this glossary', cx + 4, ty + 4 + 15 * q.lines.length + 11, 11); }
                    ty += q.h;
                }
            });
            y += h;
        });
    }
    // Section 8: the outline.
    heading('Broader and narrower', !terms.length);
    outline.forEach(r => {
        const x = left + 20 * r.depth, ls = wrap(terms[r.i].title + (r.repeat ? ' (repeats)' : ''), wide - 20 * r.depth - numW, 12);
        text('T' + (r.i + 1), x, y + 2 + 13, 13); ls.forEach((l, j) => text(l, x + numW, y + 2 + 12 + 15 * j, 12)); y += 4 + 15 * Math.max(1, ls.length);
    });
    // Section 9: the last heading.
    if (others.length) { heading('Kind missing or unknown', false); others.forEach(o => { const ls = wrap(o.title + (clean(o.x.kind) ? ` (kind written: ${clean(o.x.kind)})` : ' (no kind written)'), wide - 24, 12); ls.forEach((l, j) => text(l, left + 12, y + 2 + 12 + 15 * j, 12)); y += 4 + 15 * ls.length; }); }
    const strip = {x: left, y: y + 24, width: estimate(caption, 13) + 16, height: 28}; rect(strip.x, strip.y, strip.width, strip.height); text(caption, strip.x + 8, strip.y + 19, 13);
    return {terms, rows, colW, wide, bandH, outline, rects, texts, dots, strip, caption, heights, left, top};
}
function flat(slug) {
    const scene = load(slug), rects = [], texts = [], dots = [];
    for (const it of scene.items) for (const p of it.primitives ?? []) {
        if (p.kind === 'ellipse') dots.push({...p.bounds, fill: p.paint.fill});
        else if (p.kind === 'path') { const q = [...p.d.matchAll(/Q(-?[\d.]+),(-?[\d.]+)/g)].map(m => [Number(m[1]), Number(m[2])]); if (q.length === 4) { const xs = q.map(a => a[0]), ys = q.map(a => a[1]); rects.push({x: Math.min(...xs), y: Math.min(...ys), width: Math.max(...xs) - Math.min(...xs), height: Math.max(...ys) - Math.min(...ys), fill: p.paint.fill, dash: p.paint['stroke-dasharray']}); } }
        else if (p.kind === 'rect') rects.push({...p.bounds, fill: p.paint.fill});
        else if (p.kind === 'text') for (const r of p.runs) texts.push({t: r.text, x: r.x, y: r.y, size: r.style?.['font-size'], bold: r.style?.['font-weight']});
    }
    return {rects, texts, dots};
}
const near = (a, b) => Math.abs(a - b) < 0.011;
function check(slug) {
    const m = model(slug), s = flat(slug);
    for (const r of m.rects) assert.ok(s.rects.some(q => near(q.x, r.x) && near(q.y, r.y) && near(q.width, r.width) && near(q.height, r.height)), `${slug}: rectangle ${JSON.stringify(r)}`);
    for (const d of m.dots) assert.ok(s.dots.some(q => near(q.x, d.x) && near(q.y, d.y) && near(q.width, d.width) && q.fill === d.fill), `${slug}: dot ${JSON.stringify(d)}`);
    for (const t of m.texts) assert.ok(s.texts.some(q => q.t === t.t && near(q.x, t.x) && near(q.y, t.y) && q.size === t.size), `${slug}: text ${JSON.stringify(t)}`);
    return m;
}
const slugs = cases.filter(c => c.profile === 'term.glossary@1').map(c => c.slug);

test('the worked example (term-worked): numbers, matches, caption, columns, band, headings, head, rows, chips, links and outline follow the chapter', () => {
    const m = check('term-worked');
    assert.equal(m.caption, '3 terms: draft 1, approved 1; 3 links, 0 unmatched');
    assert.deepEqual(m.colW, [44, 150, 110, 260, 110, 104, 230]);
    assert.equal(m.wide, 1008);
    assert.equal(m.bandH, 57);
    assert.deepEqual(m.rows.map(r => r[0][0].s), ['T1', 'T2', 'T3']);
    assert.deepEqual(m.rows.map(r => r[6].map(p => p.s)), [['narrower: T2 Rain'], ['related: T1 Water'], ['broader: T2 Rain']]);
    assert.deepEqual(m.heights, [43, 43, 29]);
    assert.deepEqual(m.outline.map(r => [r.i + 1, r.depth, r.repeat]), [[1, 0, false], [2, 1, false], [3, 2, false]]);
    assert.deepEqual([m.strip.x, m.strip.y, m.strip.height], [32, 425, 28]);
    const s = flat('term-worked'), at = (t, size) => s.texts.find(q => q.t === t && q.size === size);
    assert.deepEqual([at('T1', 13).x, at('T1', 13).y], [38, 208]);
    assert.deepEqual([at('Water', 12).x, at('Water', 12).y], [63, 358]);
    assert.deepEqual([at('Rain', 12).x, at('Rain', 12).y], [83, 377]);
    assert.deepEqual([at('Snow', 12).x, at('Snow', 12).y], [103, 396]);
    assert.deepEqual(s.dots.map(d => [d.x, d.y, d.fill]), [[718, 201, '#16a34a'], [718, 244, '#d97706']]);
    assert.ok(s.rects.some(r => near(r.x, 712) && near(r.y, 195) && near(r.width, 92) && near(r.height, 20)));
});
test('the matches ignore capital letters and spaces at both ends, an id matches too, the first term with the same label wins, and a link that matches nothing is drawn as written', () => {
    const m = model('term-case-match'), u = model('term-link-unmatched'), d = model('term-duplicates');
    assert.deepEqual(m.rows.map(r => r[6].map(p => p.s)), [[], ['broader: T1 Water', 'related: T1 Water'], ['broader: T2 Ice', 'broader: T1 Water', 'replaced by: T2 Ice']]);
    assert.deepEqual(u.rows[0][6].map(p => [p.s, p.matched]), [['broader: Meal', false], ['broader: Food', false], ['related: T2 Dinner', true], ['replaced by: Midday meal', false]]);
    assert.deepEqual(d.rows[3][6].map(p => p.s), ['related: T1 Bank']);
});
test('the caption: the count of terms, the status counts in the order draft, approved, deprecated with zero counts left out, the links and the unmatched links always written, singular for 1', () => {
    assert.equal(model('term-full').caption, '10 terms: draft 2, approved 7, deprecated 1; 21 links, 0 unmatched');
    assert.equal(model('term-one-term').caption, '1 term: approved 1; 1 link, 1 unmatched');
    assert.equal(model('term-empty').caption, '0 terms; 0 links, 0 unmatched');
    assert.equal(model('term-no-status').caption, '2 terms; 1 link, 0 unmatched');
    assert.equal(model('term-status-unknown').caption, '3 terms: approved 1; 0 links, 0 unmatched');
    assert.equal(model('term-many').caption, '16 terms: draft 6, approved 5, deprecated 5; 50 links, 5 unmatched');
});
test('the outline: roots in the order written, children one level further in, a term with two parents under each, a cycle broken at the first repeat, a term on a cycle with no root taken as a root', () => {
    const o = slug => model(slug).outline.map(r => [r.i + 1, r.depth, r.repeat]);
    assert.deepEqual(o('term-outline'), [[1, 0, false], [2, 1, false], [3, 2, false], [4, 1, false], [5, 0, false], [6, 1, false]]);
    assert.deepEqual(o('term-multi-parent'), [[1, 0, false], [3, 1, false], [4, 2, false], [2, 0, false], [3, 1, false], [4, 2, false]]);
    assert.deepEqual(o('term-cycle'), [[4, 0, false], [1, 0, false], [2, 1, false], [3, 2, false], [1, 3, true]]);
    assert.deepEqual(o('term-both'), [[1, 0, false], [2, 1, false], [1, 2, true]]);
    assert.deepEqual(o('term-self'), [[1, 0, false], [2, 1, false]]);
    assert.deepEqual(o('term-full'), [[1, 0, false], [2, 1, false], [3, 1, false], [4, 2, false], [10, 1, false], [5, 0, false], [6, 0, false], [7, 1, false], [8, 1, false], [9, 1, false]]);
    assert.ok(model('term-cycle').texts.some(t => t.t === 'Alpha (repeats)'));
});
test('a glossary with no term has the headings Terms and Broader and narrower with the words none written; an element with no kind or an unknown kind is listed under the last heading; a view with no name, scope or note has no band', () => {
    assert.equal(model('term-empty').texts.filter(t => t.t === 'none written').length, 2);
    for (const slug of ['term-kind-unknown', 'term-kind-missing']) assert.ok(model(slug).texts.some(t => t.t === 'Kind missing or unknown'), slug);
    assert.equal(model('term-no-band').bandH, 0);
    assert.equal(model('term-no-band').texts[0].t, 'Terms');
});
test('the chips are white with a coloured outline and dot, the unmatched links are dashed boxes with the words not in this glossary, and the night theme keeps them', () => {
    for (const slug of ['term-full', 'term-dark', 'term-link-unmatched']) {
        const s = flat(slug), m = model(slug);
        assert.equal(s.dots.filter(d => d.width === 8).length, m.dots.length, slug);
        assert.equal(s.rects.filter(r => r.dash === '4 3').length, m.rows.flat(2).filter(p => p.t === 'link' && !p.matched).length, slug);
        assert.equal(s.texts.filter(t => t.t === 'not in this glossary').length, m.rows.flat(2).filter(p => p.t === 'link' && !p.matched).length, slug);
    }
    assert.deepEqual(flat('term-dark').dots.map(d => d.fill).sort(), ['#16a34a', '#16a34a', '#16a34a', '#16a34a', '#d97706', '#dc2626']);
});
test('every conformance case of the profile is recomputed from the chapter and found in its scene', () => {
    assert.equal(slugs.length, 27);
    for (const slug of slugs) check(slug);
});
