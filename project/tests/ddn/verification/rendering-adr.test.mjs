import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';

// Recomputes the worked example and the other cases of standard/presentation/rendering-adr.md. The model is written from the chapter, not from the code: it reads the records and the links (sections 1 and 3),
// sizes the cards (section 4), the band (section 5), the cards (section 6), the links with their lanes and badges (section 7) and the caption and the list (section 8), then looks for every rectangle and every
// text of the model in the committed scene of the case. The inputs are the conformance cases themselves (tooling/website/conformance-cases.mjs).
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
const items = v => typeof v === 'string' ? v.split(';').map(s => s.trim()).filter(Boolean) : [];
const text0 = v => typeof v === 'number' ? String(v) : typeof v === 'string' ? v.trim() : '';
const STATUS = ['accepted', 'proposed', 'rejected', 'deprecated', 'superseded'];
const SECTIONS = [['Context', 'context'], ['Decision', 'decision'], ['Alternatives', 'alternatives'], ['Rationale', 'rationale'], ['Consequences', 'consequences']];

export function model(slug) {
    const c = cases.find(x => x.slug === slug), options = c.view?.projection?.options ?? {};
    const records = c.elements.filter(e => e.role === 'object').map(e => {
        const x = e.def?.metadata?.x_adr ?? {}, number = text0(x.number);
        return {id: e.id, title: e.title ?? '', number, status: text0(x.status), date: text0(x.date), context: text0(x.context), decision: text0(x.decision), alternatives: items(x.alternatives), rationale: text0(x.rationale), consequences: text0(x.consequences), name: number || (e.title ?? '')};
    });
    // Section 3: the links, in the order written; a link is dropped when an end is not a record, for a self link, for a repeat and when it closes a cycle.
    const ids = new Set(records.map(r => r.id)), links = [], seen = new Set(), next = new Map();
    const reaches = (a, b, visited = new Set()) => a === b || (!visited.has(a) && (visited.add(a), (next.get(a) ?? []).some(n => reaches(n, b, visited))));
    for (const r of c.relations) {
        if (!ids.has(r.from) || !ids.has(r.to) || r.from === r.to || seen.has(r.from + '|' + r.to) || reaches(r.to, r.from)) continue;
        seen.add(r.from + '|' + r.to); next.set(r.from, [...(next.get(r.from) ?? []), r.to]); links.push({from: r.from, to: r.to, n: links.length + 1});
    }
    const log = text0(options.adr_log), note = text0(options.adr_note), left = 32, top = 64;
    const rects = [], texts = [], text = (t, x, y, size) => texts.push({t, x, y, size});
    // Section 4: the width of the cards and the flow column.
    const chipW = s => s ? Math.ceil(estimate(s, 11)) + 26 : 0;
    const need = r => Math.max(chipW(r.status) + (r.status ? 10 : 0) + widest(r.number, 13), widest(r.title, 14), widest(r.date, 12), widest(r.context, 12), widest(r.decision, 12), widest(r.rationale, 12), widest(r.consequences, 12), ...r.alternatives.map(a => 14 + widest(a, 12)), 90) + 24;
    const cardW = Math.max(520, ...records.map(need)), textW = cardW - 24, L = links.length, flowW = L ? 16 + 22 * (L - 1) + 9 + 12 : 0, totalW = flowW + cardW, cardX = left + flowW;
    // Section 5: the band.
    const bandW = Math.max(totalW, 360, widest(log, 16) + 24, widest(note, 13) + 24), logLines = log ? wrap(log, bandW - 24, 16) : [], noteLines = note ? wrap(note, bandW - 24, 13) : [];
    let y = top, band;
    if (logLines.length || noteLines.length) {
        const h = 8 + 20 * logLines.length + (logLines.length && noteLines.length ? 4 : 0) + 17 * noteLines.length + 8; band = {x: left, y: top, width: bandW, height: h};
        logLines.forEach((l, j) => text(l, left + 12, top + 8 + 16 + 20 * j, 16));
        const sy = top + 8 + 20 * logLines.length + (logLines.length ? 4 : 0); noteLines.forEach((l, j) => text(l, left + 12, sy + 13 + 17 * j, 13));
        y = top + h + 16;
    }
    // Section 6: the cards.
    const blocks = new Map(), dots = [];
    for (const r of records) {
        const x0 = cardX + 12, cw = chipW(r.status), ox = cw ? cw + 10 : 0;
        const numLines = r.number ? wrap(r.number, textW - ox, 13) : [], titleLines = r.title ? wrap(r.title, textW, 14) : [], dateLines = r.date ? wrap(r.date, textW, 12) : [];
        const headH = Math.max(cw ? 20 : 0, 17 * numLines.length);
        let cy = y + 12;
        if (cw) { rects.push({x: x0, y: cy, width: cw, height: 20}); dots.push({x: x0 + 6, y: cy + 6, width: 8, height: 8}); text(r.status, x0 + 18, cy + 14, 11); }
        numLines.forEach((l, j) => text(l, x0 + ox, cy + 15 + 17 * j, 13));
        cy += headH;
        if (titleLines.length) { cy += headH ? 6 : 0; titleLines.forEach((l, j) => text(l, x0, cy + 14 + 18 * j, 14)); cy += 18 * titleLines.length; }
        if (dateLines.length) { cy += headH || titleLines.length ? 2 : 0; dateLines.forEach((l, j) => text(l, x0, cy + 12 + 15 * j, 12)); cy += 15 * dateLines.length; }
        for (const [name, field] of SECTIONS) {
            const body = r[field]; if (Array.isArray(body) ? !body.length : !body) continue;
            cy += cy > y + 12 ? 8 : 0; text(name, x0, cy + 11, 11); cy += 14;
            if (field === 'alternatives') for (const a of body) wrap(a, textW - 14, 12).forEach((l, j) => { if (!j) dots.push({x: x0 + 1.5, y: cy + 12 - 8.5, width: 5, height: 5}); text(l, x0 + 14, cy + 12, 12); cy += 15; });
            else wrap(body, textW, 12).forEach(l => { text(l, x0, cy + 12, 12); cy += 15; });
        }
        const height = Math.max(cy + 12 - y, 40); rects.push({x: cardX, y, width: cardW, height}); blocks.set(r.id, {top: y, height}); y += height + 16;
    }
    const cardsBottom = records.length ? y - 16 : y;
    // Section 7: the links.
    const badges = [], paths = [];
    for (const l of links) {
        const spread = side => { const g = links.filter(o => o[side] === l[side]); return (g.indexOf(l) - (g.length - 1) / 2) * 8; };
        const a = blocks.get(l.from), z = blocks.get(l.to), lane = left + 16 + 22 * (l.n - 1), ya = Math.round((a.top + a.height / 2 + spread('from')) * 100) / 100, yz = Math.round((z.top + z.height / 2 + spread('to')) * 100) / 100;
        paths.push(`M${cardX},${ya}H${lane}V${yz}H${cardX - 10}`);
        const mid = Math.round((ya + yz) / 2 * 100) / 100; badges.push({x: lane - 9, y: mid - 9, width: 18, height: 18}); text(String(l.n), lane, Math.round((mid + 4) * 100) / 100, 11);
    }
    // Section 8: the caption and the list.
    const known = STATUS.map(s => [s, records.filter(r => r.status === s).length]).filter(([, n]) => n).map(([s, n]) => `${n} ${s}`);
    const caption = `${records.length} ${records.length === 1 ? 'record' : 'records'}${known.length ? ': ' + known.join(', ') : ''}`;
    const strip = {x: left, y: cardsBottom + 24, width: estimate(caption, 13) + 16, height: 28}; text(caption, strip.x + 8, strip.y + 19, 13);
    const named = new Map(records.map(r => [r.id, r.name])), listW = Math.max(totalW, ...links.flatMap(l => [28 + widest(named.get(l.from), 13), 28 + widest(named.get(l.to), 13)]));
    let ly = strip.y + 28 + 20;
    for (const l of links) { const lines = wrap(`${named.get(l.from)} supersedes ${named.get(l.to)}`, listW - 28, 13); text(`${l.n}.`, left, ly + 13, 13); lines.forEach((t, i) => text(t, left + 28, ly + 13 + 17 * i, 13)); ly += 17 * lines.length + 6; }
    return {records, links, cardW, flowW, band, rects: [...rects, ...dots], texts, badges, paths, strip, caption, blocks};
}
function flat(slug) {
    const scene = load(slug), rects = [], texts = [], paths = [];
    for (const it of scene.items) for (const p of it.primitives ?? []) {
        if (p.kind === 'rect') rects.push(p.bounds); else if (p.kind === 'ellipse') rects.push(p.bounds); else if (p.kind === 'path') { const q = [...p.d.matchAll(/Q(-?[\d.]+),(-?[\d.]+)/g)].map(m => [Number(m[1]), Number(m[2])]); if (q.length === 4) { const xs = q.map(a => a[0]), ys = q.map(a => a[1]); rects.push({x: Math.min(...xs), y: Math.min(...ys), width: Math.max(...xs) - Math.min(...xs), height: Math.max(...ys) - Math.min(...ys)}); } else paths.push(p.d); }
        else if (p.kind === 'text') for (const r of p.runs) texts.push({t: r.text, x: r.x, y: r.y, size: r.style?.['font-size']});
    }
    return {rects, texts, paths};
}
const near = (a, b) => Math.abs(a - b) < 0.011;
function check(slug) {
    const m = model(slug), s = flat(slug), all = [...m.rects, ...m.badges, m.strip, ...(m.band ? [m.band] : [])];
    for (const r of all) assert.ok(s.rects.some(q => near(q.x, r.x) && near(q.y, r.y) && near(q.width, r.width) && near(q.height, r.height)), `${slug}: rectangle ${JSON.stringify(r)}`);
    for (const t of m.texts) assert.ok(s.texts.some(q => q.t === t.t && near(q.x, t.x) && near(q.y, t.y) && (q.size === undefined || q.size === t.size)), `${slug}: text ${JSON.stringify(t)}`);
    for (const d of m.paths) assert.ok(s.paths.includes(d), `${slug}: path ${d}`);
    return m;
}
const slugs = cases.filter(c => c.profile === 'adr.log@1').map(c => c.slug);

test('the worked example (adr-full): width, blocks, lanes, badges, caption and list follow the chapter', () => {
    const m = check('adr-full');
    assert.equal(m.caption, '6 records: 2 accepted, 1 proposed, 1 rejected, 1 deprecated, 1 superseded');
    assert.equal(m.flowW, 16 + 22 + 9 + 12);
    assert.equal(m.cardW, 520);
    assert.equal(m.blocks.size, 6);
});
test('every conformance case of the decision log is recomputed from the chapter and found in its scene', () => {
    assert.equal(slugs.length, 25);
    for (const slug of slugs) check(slug);
});
test('links follow the rules: self, cycle, repeat and a note end are dropped; the newer record may stand first', () => {
    assert.equal(model('adr-link-self').links.length, 1);
    assert.equal(model('adr-link-cycle').links.length, 2);
    assert.equal(model('adr-link-twice').links.length, 2);
    assert.equal(model('adr-link-to-note').links.length, 1);
    assert.equal(model('adr-link-up').links.length, 1);
    assert.deepEqual(model('adr-link-shared').links.map(l => l.n), [1, 2, 3, 4]);
});
test('names, captions and absent sections follow the rules', () => {
    assert.deepEqual(model('adr-number-unquoted').records.map(r => r.name), ['7', 'Use two queues']);
    assert.equal(model('adr-no-records').caption, '0 records');
    assert.equal(model('adr-title-only').caption, '1 record: 1 proposed');
    assert.equal(model('adr-status-unknown').caption, '2 records: 1 accepted');
    assert.equal(model('adr-status-case').caption, '1 record');
    assert.equal(model('adr-proposed-only').caption, '2 records: 2 proposed');
    assert.equal(model('adr-many-records').records.length, 12);
});
