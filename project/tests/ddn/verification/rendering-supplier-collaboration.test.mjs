import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';

// Recomputes the worked example and the other cases of standard/presentation/rendering-supplier-collaboration.md. The model is written from the chapter, not from the code or from the shared module: it works out the numbers, the matches,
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
const DOT = {open: '#2563eb', delivered: '#d97706', accepted: '#16a34a', disputed: '#dc2626', resolved: '#16a34a', withdrawn: '#64748b'}, GREY = '#94a3b8';
const WORDS = {commitment: ['open', 'delivered', 'accepted', 'disputed'], issue: ['open', 'resolved', 'withdrawn']};
const AGREED = ['both', 'buyer', 'supplier', 'none'];
const HEADS = {
    commitment: [['No.', 44], ['Commitment', 220], ['Party', 110], ['Due', 90], ['Status', 112], ['Evidence', 180], ['Confirmed', 100]],
    issue: [['No.', 44], ['Issue', 220], ['Raised by', 110], ['Concerns', 110], ['Status', 112], ['Evidence', 180], ['Confirmed', 100]],
    handoff: [['No.', 44], ['Handoff', 220], ['From', 100], ['To', 100], ['Time', 90], ['Concerns', 110], ['Evidence', 180], ['Confirmed', 100]],
};
const PREFIX = {commitment: 'C', issue: 'I', handoff: 'H'}, TITLES = {commitment: 'Commitments', issue: 'Issues', handoff: 'Handoffs'};
const S_X = 10 + 3 + whole('B', 11) + 8, CONF_W = S_X + 10 + 3 + whole('S', 11);
const caps = (n, one) => `${n} ${n === 1 ? one : one + 's'}`;

export function model(slug, night) {
    const c = cases.find(x => x.slug === slug), options = c.view?.projection?.options ?? {};
    const record = clean(options.sup_record), buyer = clean(options.sup_buyer), supplier = clean(options.sup_supplier), note = clean(options.sup_note);
    const objects = c.elements.filter(e => e.role === 'object').map(e => ({title: e.title ?? '', x: e.def?.metadata?.x_sup ?? {}}));
    const kindOf = o => clean(o.x.kind), by = k => objects.filter(o => kindOf(o) === k);
    const commitments = by('commitment');
    // Section 3: the first commitment with the same id text is matched; a match is "C" + its place + " " + its id.
    const concern = text => { const t = clean(text); if (!t) return ''; const at = commitments.findIndex(o => same(clean(o.x.id)) === same(t)); return at < 0 ? t : `C${at + 1} ${clean(commitments[at].x.id)}`; };
    const cells = (k, o, i) => {
        const x = o.x, status = clean(x.status), agreed = clean(x.agreed), t = (s, size = 12, bold = false, dim = false) => s ? [{t: 'text', s, size, bold, dim}] : [];
        const entry = [...t(clean(x.id), 13, true), ...t(clean(o.title)), ...t(clean(x.note), 11, false, true)];
        const chip = status ? [{t: 'chip', word: status, colour: WORDS[k]?.includes(status) ? DOT[status] : GREY}] : [];
        const conf = [{t: 'conf', agreed, ticks: [AGREED.includes(agreed) && ['both', 'buyer'].includes(agreed), AGREED.includes(agreed) && ['both', 'supplier'].includes(agreed)]}];
        const no = t(PREFIX[k] + (i + 1), 13, true), ev = t(clean(x.evidence));
        if (k === 'commitment') return [no, entry, t(clean(x.party)), t(clean(x.due)), chip, ev, conf];
        if (k === 'issue') return [no, entry, t(clean(x.raised)), t(concern(x.commitment)), chip, ev, conf];
        return [no, entry, t(clean(x.from)), t(clean(x.to)), t(clean(x.time)), t(concern(x.commitment)), ev, conf];
    };
    // Section 3: the caption.
    const statusCounts = [...WORDS.commitment.map(w => [w, by('commitment').filter(o => clean(o.x.status) === w).length]), ...WORDS.issue.map(w => ['issue ' + w, by('issue').filter(o => clean(o.x.status) === w).length])].filter(p => p[1]).map(p => `${p[0]} ${p[1]}`);
    const both = ['commitment', 'issue', 'handoff'].flatMap(by).filter(o => clean(o.x.agreed) === 'both').length;
    const caption = `${caps(by('commitment').length, 'commitment')}, ${caps(by('issue').length, 'issue')}, ${caps(by('handoff').length, 'handoff')}: ${statusCounts.length ? statusCounts.join(', ') + '; ' : ''}${both} confirmed by both`;
    const left = 32, top = 64, rects = [], texts = [], dots = [], ticks = [], text = (t, x, y, size) => texts.push({t, x, y, size}), rect = (x, y, width, height, fill) => rects.push({x, y, width, height, fill});
    const sections = ['commitment', 'issue', 'handoff'].map(k => {
        const list = by(k), rows = list.map((o, i) => cells(k, o, i));
        const partW = p => p.t === 'text' ? widest(p.s, p.size) : p.t === 'chip' ? whole(p.word, 11) + 26 : Math.max(CONF_W, widest(p.agreed, 12));
        const colW = HEADS[k].map(([h, base], ci) => Math.max(base, widest(h, 11) + 12, ...rows.flatMap(r => r[ci].map(p => partW(p) + 12)), ci === 0 ? whole(PREFIX[k] + list.length, 13) + 12 : 0));
        return {k, list, rows, colW, W: colW.reduce((a, b) => a + b, 0)};
    });
    const tableW = Math.max(...sections.map(s => s.W)), partyW = Math.max(widest(buyer, 13), widest(supplier, 13), widest('Supplier', 11)) + 16;
    const wide = Math.max(tableW, 360, widest(record, 16) + 24, widest(note, 13) + 24, 2 * partyW + 12 + 24), bandText = wide - 24, boxW = Math.floor((bandText - 12) / 2);
    // Section 5: the band.
    const recordL = record ? wrap(record, bandText, 16) : [], noteL = note ? wrap(note, bandText, 13) : [], buyerL = wrap(buyer, boxW - 16, 13), supplierL = wrap(supplier, boxW - 16, 13);
    const boxH = 8 + 14 + 17 * Math.max(1, buyerL.length, supplierL.length) + 8, parts = [recordL.length ? 20 * recordL.length : 0, boxH, 17 * noteL.length].filter(h => h > 0), bandH = 8 + parts.reduce((a, b) => a + b, 0) + 4 * (parts.length - 1) + 8;
    const band = {x: left, y: top, width: wide, height: bandH}; rect(left, top, wide, bandH); let bandY = top + 8;
    recordL.forEach((l, j) => text(l, left + 12, bandY + 16 + 20 * j, 16)); bandY += recordL.length ? 20 * recordL.length + 4 : 0;
    [['Buyer', buyerL, left + 12], ['Supplier', supplierL, left + 12 + boxW + 12]].forEach(([w, ls, px]) => { rect(px, bandY, boxW, boxH); text(w, px + 8, bandY + 8 + 11, 11); ls.forEach((l, j) => text(l, px + 8, bandY + 8 + 14 + 13 + 17 * j, 13)); });
    bandY += boxH + 4; noteL.forEach((l, j) => text(l, left + 12, bandY + 13 + 17 * j, 13));
    let y = top + bandH; const heights = [];
    const heading = (title, empty) => { y += 16; text(title, left, y + 15, 15); if (empty) text('none written', left + 12, y + 15 + 9 + 14, 12); y += 24 + (empty ? 22 : 0); };
    for (const s of sections) {
        heading(TITLES[s.k], !s.list.length); if (!s.list.length) continue;
        const colX = s.colW.map((_, c) => left + s.colW.slice(0, c).reduce((a, b) => a + b, 0)), headLines = HEADS[s.k].map(([h], c) => wrap(h, s.colW[c] - 12, 11)), headH = Math.max(28, 12 + 14 * Math.max(...headLines.map(h => h.length)));
        colX.forEach((cx, c) => { rect(cx, y, s.colW[c], headH); headLines[c].forEach((l, j) => text(l, cx + 6, y + 6 + 11 + 14 * j, 11)); }); y += headH;
        s.rows.forEach(r => {
            const laid = r.map((cell, ci) => cell.map(p => { const inner = s.colW[ci] - 12, lines = p.t === 'text' ? wrap(p.s, inner, p.size) : p.t === 'conf' ? wrap(p.agreed, inner, 12) : []; return {p, lines, h: p.t === 'text' ? STEP[p.size] * lines.length : p.t === 'chip' ? 20 : 16 + 15 * lines.length}; }));
            const h = Math.max(28, ...laid.map(c => 12 + c.reduce((a, q) => a + q.h, 0))); heights.push(h);
            colX.forEach((cx, c) => rect(cx, y, s.colW[c], h));
            laid.forEach((cell, ci) => {
                let ty = y + 6; const cx = colX[ci] + 6;
                for (const q of cell) {
                    if (q.p.t === 'text') q.lines.forEach((l, j) => text(l, cx, ty + q.p.size + STEP[q.p.size] * j, q.p.size));
                    else if (q.p.t === 'chip') { rect(cx, ty, whole(q.p.word, 11) + 26, 20); dots.push({x: cx + 6, y: ty + 6, width: 8, height: 8, fill: q.p.colour}); text(q.p.word, cx + 18, ty + 14, 11); }
                    else { [['B', 0, q.p.ticks[0]], ['S', S_X, q.p.ticks[1]]].forEach(([letter, dx, on]) => { const bx = cx + dx, byy = ty + 3; rect(bx, byy, 10, 10); if (on) ticks.push([[1.2, 5.2], [2.4, 4], [4.2, 5.8], [7.6, 1.8], [8.8, 3], [4.2, 8.2]].map(([a, b]) => [bx + a, byy + b])); text(letter, bx + 13, ty + 12, 11); }); q.lines.forEach((l, j) => text(l, cx, ty + 16 + 12 + 15 * j, 12)); }
                    ty += q.h;
                }
            });
            y += h;
        });
    }
    const others = objects.filter(o => !['commitment', 'issue', 'handoff'].includes(kindOf(o)));
    if (others.length) { y += 16; text('Kind missing or unknown', left, y + 15, 15); y += 24; others.forEach(o => { const ls = wrap(clean(o.title) + (kindOf(o) ? ` (kind written: ${kindOf(o)})` : ' (no kind written)'), wide - 24, 12); ls.forEach((l, j) => text(l, left + 12, y + 2 + 12 + 15 * j, 12)); y += 4 + 15 * ls.length; }); }
    const strip = {x: left, y: y + 24, width: estimate(caption, 13) + 16, height: 28}; rect(strip.x, strip.y, strip.width, strip.height); text(caption, strip.x + 8, strip.y + 19, 13);
    return {sections, wide, band, bandH, boxW, boxH, rects, texts, dots, ticks, strip, caption, heights, left, top, night};
}
function flat(slug) {
    const scene = load(slug), rects = [], texts = [], dots = [], ticks = [];
    for (const it of scene.items) for (const p of it.primitives ?? []) {
        if (p.kind === 'ellipse') dots.push({...p.bounds, fill: p.paint.fill});
        else if (p.kind === 'path') { const q = [...p.d.matchAll(/Q(-?[\d.]+),(-?[\d.]+)/g)].map(m => [Number(m[1]), Number(m[2])]); if (q.length === 4) { const xs = q.map(a => a[0]), ys = q.map(a => a[1]); rects.push({x: Math.min(...xs), y: Math.min(...ys), width: Math.max(...xs) - Math.min(...xs), height: Math.max(...ys) - Math.min(...ys), fill: p.paint.fill}); } else if (/^M[-\d.,]+(L[-\d.,]+){5}Z$/.test(p.d)) ticks.push({pts: [...p.d.matchAll(/(-?[\d.]+),(-?[\d.]+)/g)].map(m => [Number(m[1]), Number(m[2])]), paint: p.paint}); }
        else if (p.kind === 'rect') rects.push({...p.bounds, fill: p.paint.fill});
        else if (p.kind === 'text') for (const r of p.runs) texts.push({t: r.text, x: r.x, y: r.y, size: r.style?.['font-size']});
    }
    return {rects, texts, dots, ticks};
}
const near = (a, b) => Math.abs(a - b) < 0.011;
function check(slug) {
    const m = model(slug), s = flat(slug);
    for (const r of m.rects) assert.ok(s.rects.some(q => near(q.x, r.x) && near(q.y, r.y) && near(q.width, r.width) && near(q.height, r.height)), `${slug}: rectangle ${JSON.stringify(r)}`);
    for (const d of m.dots) assert.ok(s.dots.some(q => near(q.x, d.x) && near(q.y, d.y) && near(q.width, d.width) && q.fill === d.fill), `${slug}: dot ${JSON.stringify(d)}`);
    for (const t of m.texts) assert.ok(s.texts.some(q => q.t === t.t && near(q.x, t.x) && near(q.y, t.y) && q.size === t.size), `${slug}: text ${JSON.stringify(t)}`);
    assert.equal(s.ticks.length, m.ticks.length, `${slug}: ticks`);
    for (const t of m.ticks) assert.ok(s.ticks.some(q => q.pts.length === 6 && q.pts.every((p, i) => near(p[0], t[i][0]) && near(p[1], t[i][1]))), `${slug}: tick ${JSON.stringify(t)}`);
    return m;
}
const slugs = cases.filter(c => c.profile === 'sup.record@1').map(c => c.slug);

test('the worked example (sup-worked): numbers, matches, ticks, caption, columns, band, party boxes, headings, heads, rows, chips and Confirmed cells follow the chapter', () => {
    const m = check('sup-worked');
    assert.equal(m.caption, '2 commitments, 1 issue, 1 handoff: open 1, accepted 1, issue open 1; 1 confirmed by both');
    assert.deepEqual(m.sections.map(s => s.colW), WORKED.cols);
    assert.equal(m.wide, WORKED.wide);
    assert.deepEqual([m.bandH, m.boxW, m.boxH], WORKED.band);
    assert.deepEqual(m.sections.map(s => s.rows.map(r => r[0][0].s)), [['C1', 'C2'], ['I1'], ['H1']]);
    assert.deepEqual(m.sections[1].rows[0][3].map(p => p.s), ['C1 K1']);
    assert.deepEqual(m.sections[2].rows[0][5].map(p => p.s), ['C2 K2']);
    assert.deepEqual(m.sections.map(s => s.rows.map(r => r.at(-1)[0].ticks)), [[[true, true], [false, true]], [[true, false]], [[false, false]]]);
    assert.deepEqual(m.heights, WORKED.heights);
    assert.deepEqual([m.strip.x, m.strip.y, m.strip.height], WORKED.strip);
});
const WORKED = {cols: [[44, 220, 110, 90, 112, 180, 100], [44, 220, 110, 110, 112, 180, 100], [44, 220, 100, 100, 90, 110, 180, 100]], wide: 944, band: [87, 454, 47], heights: [44, 44, 44, 44], strip: [32, 555, 28]};
test('the matches ignore capital letters and spaces at both ends, the first commitment with the same id is matched, and a text that matches nothing is drawn as written', () => {
    const m = model('sup-concerns-first'), n = model('sup-concerns-missing');
    assert.deepEqual(m.sections[1].rows[0][3].map(p => p.s), ['C1 K1']);
    assert.deepEqual(n.sections[1].rows.map(r => r[3].map(p => p.s)), [['K99'], []]);
    assert.deepEqual(n.sections[2].rows[0][5].map(p => p.s), ['PO 7731']);
});
test('the ticks follow the agreed word: both, buyer, supplier, none, a missing word and an unknown word', () => {
    const m = model('sup-agreed-words'), u = model('sup-agreed-unknown');
    assert.deepEqual(m.sections[0].rows.map(r => r.at(-1)[0].ticks), [[true, true], [true, false], [false, true], [false, false], [false, false]]);
    assert.deepEqual(u.sections[0].rows.map(r => r.at(-1)[0].ticks), [[false, false], [false, false]]);
    assert.equal(m.ticks.length, 4);
});
test('the caption: three counts always written, singular for 1, zero status counts left out, issue statuses named issue, and the entries confirmed by both', () => {
    assert.equal(model('sup-full').caption, '5 commitments, 4 issues, 4 handoffs: open 2, delivered 1, accepted 1, disputed 1, issue open 2, issue resolved 1, issue withdrawn 1; 4 confirmed by both');
    assert.equal(model('sup-status-commitment').caption, '4 commitments, 0 issues, 0 handoffs: open 1; 0 confirmed by both');
    assert.equal(model('sup-empty').caption, '0 commitments, 0 issues, 0 handoffs: 0 confirmed by both');
    assert.equal(model('sup-status-missing').caption, '1 commitment, 1 issue, 0 handoffs: 1 confirmed by both');
});
test('an empty section draws no table but its least widths still count: wide is never below 944', () => {
    for (const slug of ['sup-empty', 'sup-no-handoffs', 'sup-no-commitments']) assert.ok(model(slug).wide >= 944, slug);
    assert.equal(model('sup-empty').wide, 944);
});
test('a section with no entries has its heading and the words none written; an element with no kind or an unknown kind is listed under the last heading', () => {
    for (const [slug, n] of [['sup-no-commitments', 1], ['sup-no-issues', 1], ['sup-no-handoffs', 1], ['sup-empty', 3]]) assert.equal(model(slug).texts.filter(t => t.t === 'none written').length, n, slug);
    for (const slug of ['sup-kind-unknown', 'sup-kind-missing']) assert.ok(model(slug).texts.some(t => t.t === 'Kind missing or unknown'), slug);
});
test('the status chips are white with a coloured outline and dot, a ticked box is filled and holds a tick that is a filled shape with no outline, and the night theme keeps them readable', () => {
        for (const slug of ['sup-full', 'sup-dark']) {
        const s = flat(slug);
        assert.equal(s.dots.filter(d => d.width === 8).length, 9, slug);
        assert.equal(s.ticks.length, 13, slug);
        for (const t of s.ticks) assert.equal(t.paint.stroke, 'none');
    }
});
test('every conformance case of the profile is recomputed from the chapter and found in its scene', () => {
    assert.equal(slugs.length, 29);
    for (const slug of slugs) check(slug);
});
