import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';

// Recomputes the worked example and other cases of standard/presentation/rendering-doc-reference.md. The model is written from the chapter, not from the code or from the shared module: it reads the sections and the entries
// from the authored data of the case, applies the options include and order (section 3), counts (section 4), sizes the columns (section 5) and the rows (section 6), then looks for the item, the text and the position of the
// model in the committed scene of the case. The inputs are the conformance cases themselves (tooling/website/conformance-cases.mjs).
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
const HEADS = ['Name', 'Type', 'Definition', 'Default', 'Constraint', 'Since'], MINS = [110, 72, 260, 72, 140, 64], LIMIT = 120;
// Sections 1 to 4: what is read, the options, the counts.
export function model(slug) {
    const c = cases.find(x => x.slug === slug), byId = new Map(c.elements.map(e => [e.id, e])), dark = c.view?.style?.theme === 'night', opt = c.view?.projection?.options ?? {};
    const x = e => e.def?.metadata?.x_refdoc ?? {}, str = v => v === undefined || v === null ? '' : String(v).trim();
    const holder = new Map(); for (const s of c.elements.filter(e => e.role === 'container')) for (const m of s.def?.members ?? []) { const id = m.id.replace('conf::', ''); if (byId.get(id)?.role === 'object' && !holder.has(id)) holder.set(id, s.id); }
    let count = 0;
    const sections = c.elements.filter(e => e.role === 'container').map(s => {
        const names = new Set(), kids = (s.def?.members ?? []).map(m => byId.get(m.id.replace('conf::', ''))).filter(e => e && e.role === 'object' && holder.get(e.id) === s.id && (x(e).kind === 'entry' || x(e).kind === undefined));
        const entries = []; for (const e of kids) { if (count >= LIMIT) continue; count++; const name = str(e.title), dup = name !== '' && names.has(fold(name)); if (name) names.add(fold(name));
            entries.push({name, type: str(x(e).type), definition: str(x(e).definition), default: str(x(e).default), constraint: str(x(e).constraint), since: str(x(e).since), note: str(x(e).note), dup}); }
        return {title: str(s.title), note: str(x(s).note), entries};
    });
    const read = sections.reduce((a, s) => a + s.entries.length, 0);
    const wanted = typeof opt.include === 'string' ? opt.include.split(';').map(fold).filter(Boolean) : [], selected = wanted.length > 0, order = fold(opt.order ?? '') === 'alphabetical' ? 'alphabetical' : 'authored';
    for (const s of sections) {
        s.total = s.entries.length;
        let shown = selected ? s.entries.filter(e => wanted.includes(fold(e.name))) : s.entries.slice();
        if (order === 'alphabetical') shown = shown.map((e, i) => ({e, i, k: fold(e.name)})).sort((a, b) => a.k < b.k ? -1 : a.k > b.k ? 1 : a.i - b.i).map(o => o.e);
        s.shown = shown; s.nodef = shown.filter(e => !e.definition).length; s.dups = shown.filter(e => e.dup).length;
    }
    const n = sections.length, shown = sections.reduce((a, s) => a + s.shown.length, 0), nodef = sections.reduce((a, s) => a + s.nodef, 0), dups = sections.reduce((a, s) => a + s.dups, 0);
    const caption = `${plural(n, 'section', 'sections')}, ${selected ? `${shown} of ${read} entries selected` : plural(read, 'entry', 'entries')}, order ${order}`;
    const out = {c, dark, sections, read, shown, selected, order, nodef, dups, caption, wrap, whole, widest, left: 32, top: 64};
    // Section 5: the contents table.
    const stitle = s => s.title || 'no title', frac = (k, t) => selected ? `${k} of ${t}` : String(k);
    const cRows = [...sections.map(s => ({name: stitle(s), cells: [frac(s.shown.length, s.total), String(s.nodef), String(s.dups)], heavy: false})), {name: 'All sections', cells: [frac(shown, read), String(nodef), String(dups)], heavy: true}];
    const cHeads = ['Entries', 'No definition', 'Duplicate names'];
    const cNameW = Math.max(120, 12 + Math.max(...cRows.map(r => widest(r.name, 12)), widest('Section', 11))), cw = Math.max(72, 12 + Math.max(...cHeads.map(t => widest(t, 11)), ...cRows.flatMap(r => r.cells.map(v => whole(v, 12))))), tcw = cNameW + 3 * cw;
    const chl = cHeads.map(t => wrap(t, cw - 12, 11)), hC = Math.max(24, 12 + 14 * Math.max(...chl.map(l => l.length)));
    const y0 = 64 + 28 + 16; let y = y0 + 15 + 6 + hC; const cItems = cRows.map(r => { const lines = wrap(r.name, cNameW - 12, 12), h = Math.max(28, 12 + 15 * lines.length), item = {...r, lines, y, h}; y += h; return item; });
    Object.assign(out, {y0, cRows: cItems, cHeads, chl, cNameW, cw, tcw, hC});
    if (!n) { out.contentsEnd = y0 + 28 - 16; return out; }
    // Section 6: the sheets (column widths are the same in every sheet).
    const cells = e => [e.name || 'no name', e.type || 'no type', e.definition || 'no definition', e.default, e.constraint, e.since], flags = e => [!e.name || e.dup, !e.type, !e.definition, false, false, false];
    const all = sections.flatMap(s => s.shown), MARKER = 'duplicate name';
    const widths = HEADS.map((h, i) => Math.max(MINS[i], 12 + Math.max(widest(h, 11), ...all.map(e => widest(cells(e)[i], 12)), ...(i === 0 && all.some(e => e.dup) ? [widest(MARKER, 11)] : []))));
    const tw = widths.reduce((a, b) => a + b, 0), xs = widths.map((_, i) => 32 + widths.slice(0, i).reduce((a, b) => a + b, 0));
    y += 24; const sheets = sections.map((s, si) => {
        if (si) y += 16;
        const tl = wrap(stitle(s), tw - 24, 13), bandH = 12 + 17 * tl.length + 14, sheet = {s, tl, bandY: y, bandH, countText: selected ? `${s.shown.length} of ${s.total} entries selected` : `${s.shown.length} ${s.shown.length === 1 ? 'entry' : 'entries'}`};
        y += bandH; sheet.headY = y; y += 24; sheet.rows = [];
        if (!s.shown.length) { sheet.empty = {y, text: s.total ? 'no entry selected' : 'no entry'}; y += 28; return sheet; }
        for (const e of s.shown) {
            const texts = cells(e), lines = texts.map((t, i) => wrap(t, widths[i] - 12, 12)), marker = e.dup ? wrap(MARKER, widths[0] - 12, 11) : [];
            const h = Math.max(28, 12 + Math.max(...lines.map((l, i) => 15 * l.length + (i === 0 ? 14 * marker.length : 0))));
            sheet.rows.push({e, texts, lines, marker, flags: flags(e), y, h}); y += h;
        }
        return sheet;
    });
    Object.assign(out, {widths, xs, tw, sheets, contentsEnd: y0 + 15 + 6 + hC + cItems.reduce((a, r) => a + r.h, 0), sheetsEnd: y});
    return out;
}
const near = (a, b) => Math.abs(a - b) < .6;
const items = scene => scene.items.slice(1);
const textsOf = item => item.primitives.filter(p => p.kind === 'text').flatMap(p => p.runs);
const itemAt = (scene, x, y, w, h) => items(scene).find(i => near(i.bounds.x, x) && near(i.bounds.y, y) && near(i.bounds.width, w) && near(i.bounds.height, h));
function checkCase(slug) {
    const m = model(slug), scene = load(slug);
    assert.ok(items(scene).some(i => textsOf(i).some(r => r.text === m.caption && near(r.x, 40) && near(r.y, 83))), `${slug}: caption ${m.caption}`);
    if (!m.sections.length) { const how = items(scene).find(i => textsOf(i).some(r => r.text.startsWith('How this was computed'))); assert.ok(how && near(textsOf(how)[0].y, 147), `${slug}: with no section the how line starts at 136`); return m; }
    // the contents table
    const title = itemAt(scene, 32, m.y0, m.whole('Contents', 13), 15); assert.ok(title, `${slug}: the contents heading`);
    const head = itemAt(scene, 32, m.y0 + 21, m.tcw, m.hC); assert.ok(head, `${slug}: the contents head`);
    m.cHeads.forEach((t, c) => assert.deepEqual(textsOf(head).filter(r => near(r.x, 32 + m.cNameW + m.cw * c + m.cw / 2)).map(r => r.text), m.chl[c], `${slug}: contents heading ${t}`));
    for (const r of m.cRows) {
        const item = itemAt(scene, 32, r.y, m.tcw, r.h); assert.ok(item, `${slug}: the contents row ${r.name}`);
        assert.deepEqual(textsOf(item).filter(t => near(t.x, 38)).map(t => t.text), r.lines, `${slug}: the contents name ${r.name}`);
        r.cells.forEach((v, c) => assert.deepEqual(textsOf(item).filter(t => near(t.x, 32 + m.cNameW + m.cw * c + m.cw / 2)).map(t => [t.text, t.y].join('|')), [[v, r.y + r.h / 2 + 4].join('|')], `${slug}: ${r.name} contents column ${m.cHeads[c]}`));
    }
    // the sheets
    for (const sh of m.sheets) {
        const band = itemAt(scene, 32, sh.bandY, m.tw, sh.bandH); assert.ok(band, `${slug}: the band of ${sh.s.title}`);
        assert.deepEqual(textsOf(band).map(r => [r.text, r.x, r.y].join('|')), [...sh.tl.map((l, k) => [l, 44, sh.bandY + 6 + 13 + 17 * k].join('|')), [sh.countText, 44, sh.bandY + 6 + 17 * sh.tl.length + 11].join('|')], `${slug}: the band text of ${sh.s.title}`);
        const hd = itemAt(scene, 32, sh.headY, m.tw, 24); assert.ok(hd, `${slug}: the column headings of ${sh.s.title}`);
        assert.deepEqual(textsOf(hd).map(r => [r.text, r.x, r.y].join('|')), HEADS.map((t, c) => [t, m.xs[c] + 6, sh.headY + 17].join('|')), `${slug}: headings of ${sh.s.title}`);
        if (sh.empty) { const em = itemAt(scene, 32, sh.empty.y, m.tw, 28); assert.ok(em, `${slug}: the empty row`); assert.deepEqual(textsOf(em).map(r => [r.text, r.x, r.y].join('|')), [[sh.empty.text, 38, sh.empty.y + 18].join('|')], `${slug}: the empty row text`); continue; }
        for (const r of sh.rows) {
            const item = itemAt(scene, 32, r.y, m.tw, r.h); assert.ok(item, `${slug}: the row ${r.e.name || 'no name'} of ${sh.s.title}`);
            const expected = []; r.lines.forEach((ls, c) => { ls.forEach((l, k) => expected.push([l, m.xs[c] + 6, r.y + 6 + 12 + 15 * k].join('|'))); if (c === 0) r.marker.forEach((l, k) => expected.push([l, m.xs[0] + 6, r.y + 6 + 15 * r.lines[0].length + 11 + 14 * k].join('|'))); });
            assert.deepEqual(textsOf(item).map(t => [t.text, t.x, t.y].join('|')), expected, `${slug}: the text of the row ${r.e.name || 'no name'}`);
            const fills = item.primitives.filter(p => p.kind === 'path' && p.paint?.fill).map(p => p.paint.fill), flag = m.dark ? '#5b1f1f' : '#fee2e2';
            assert.equal(fills.filter(f => f === flag).length, r.flags.filter(Boolean).length, `${slug}: the tinted cells of the row ${r.e.name || 'no name'}`);
        }
    }
    const how = items(scene).find(i => textsOf(i).some(r => r.text.startsWith('How this was computed'))); assert.ok(how, `${slug}: the line that says how the numbers were computed`);
    assert.ok(near(textsOf(how)[0].y, m.sheetsEnd + 16 + 11), `${slug}: the how line stands 16 below the sheets`);
    return m;
}
test('the worked example of the chapter: two sections, five entries, the counts and the first row of each sheet', () => {
    const m = checkCase('docref-worked');
    assert.equal(m.caption, '2 sections, 5 entries, order authored'); assert.deepEqual(m.cRows.map(r => r.cells.join('/')), ['3/0/0', '2/0/0', '5/0/0']);
    assert.deepEqual(m.widths, [110, 75, 260, 72, 140, 64]); assert.equal(m.tw, 721); assert.equal(m.xs.join(), '32,142,217,477,549,689');
    assert.equal(m.cNameW, 120); assert.equal(m.cw, 84); assert.equal(m.tcw, 372); assert.equal(m.hC, 40); assert.deepEqual(m.cRows.map(r => [r.y, r.h]), [[169, 28], [197, 28], [225, 28]]);
    assert.deepEqual(m.sheets.map(s => [s.bandY, s.bandH, s.headY]), [[277, 43, 320], [458, 43, 501]]); assert.deepEqual(m.sheets[0].rows.map(r => [r.y, r.h]), [[344, 42], [386, 28], [414, 28]]); assert.equal(m.sheetsEnd, 581);
});
test('order and selection: alphabetical sorts by name ignoring capitals, include selects over every section', () => {
    const a = checkCase('docref-alphabetical');
    assert.deepEqual(a.sections[0].shown.map(e => e.name), ['alpha channel', 'Alpha', 'Border', 'colour', 'Zoom'].sort((p, q) => { const f = fold(p), g = fold(q); return f < g ? -1 : f > g ? 1 : 0; }), 'sorted by the folded name');
    assert.deepEqual(a.sections[0].shown.map(e => e.name), ['Alpha', 'alpha channel', 'Border', 'colour', 'Zoom']); assert.deepEqual(a.sections[1].shown.map(e => e.name), ['Print', 'Save']);
    const s = checkCase('docref-selected'); assert.equal(s.caption, '2 sections, 3 of 5 entries selected, order authored'); assert.deepEqual(s.cRows.map(r => r.cells[0]), ['2 of 3', '1 of 2', '3 of 5']);
    const z = checkCase('docref-selected-none'); assert.deepEqual(z.sheets[1].empty.text, 'no entry selected'); assert.equal(z.sheets[1].countText, '0 of 2 entries selected');
    const b = checkCase('docref-option-include-blank'); assert.equal(b.selected, false); assert.equal(b.shown, 5);
    const u = checkCase('docref-option-include-unknown'); assert.equal(u.shown, 2);
    const o = checkCase('docref-option-order'); assert.equal(o.order, 'authored');
});
test('sheets, empty rows, optional cells, long names, notes, the note element, the large case and the night theme', () => {
    for (const slug of ['docref-one-section', 'docref-empty-section', 'docref-empty', 'docref-fields', 'docref-long', 'docref-notes', 'docref-notes-element', 'docref-grid', 'docref-dark', 'docref-same-name-two-sections', 'docref-numbers']) checkCase(slug);
    const e = model('docref-empty-section'); assert.equal(e.sheets[1].empty.text, 'no entry');
    const g = model('docref-grid'); assert.equal(g.sections.length, 6); assert.equal(g.order, 'alphabetical'); assert.ok(g.sections.some(s => s.entries.length >= 5));
    const l = model('docref-long'); assert.ok(l.widths[0] > 110 && l.tw > 721, 'a long word widens a column and so every sheet');
});
test('what is wrong or missing is drawn or left out as the chapter says', () => {
    for (const slug of ['docref-duplicate', 'docref-duplicate-selected', 'docref-no-definition', 'docref-kind-missing', 'docref-kind-wrong', 'docref-section-kind', 'docref-section-no-title', 'docref-outside', 'docref-limit']) checkCase(slug);
    const d = model('docref-duplicate'); assert.deepEqual(d.sections[0].shown.map(e => e.dup), [false, false, true]); assert.equal(d.dups, 1);
    const t = model('docref-duplicate-selected'); assert.equal(t.dups, 1); assert.equal(t.shown, 2);
    const n = model('docref-no-definition'); assert.equal(n.nodef, 1); assert.deepEqual(n.sections[0].shown.map(e => e.name || 'no name'), ['theme', 'units', 'no name']);
    const k = model('docref-kind-wrong'); assert.deepEqual(k.sections[0].shown.map(e => e.name), ['theme']);
    const s = model('docref-section-no-title'); assert.equal(s.cRows[0].name, 'no title');
    const o = model('docref-outside'); assert.equal(o.sections.length, 2); assert.equal(o.read, 1);
    const lim = model('docref-limit'); assert.equal(lim.read, 120); assert.equal(lim.sections[1].shown.length, 60); assert.equal(lim.caption, '2 sections, 120 entries, order authored');
});
test('the heavy cells and the flagged cells take their deep form under a dark theme and the light one otherwise', () => {
    const fillsOf = slug => new Set(items(load(slug)).flatMap(i => i.primitives.filter(p => p.kind === 'path' && p.paint?.fill).map(p => p.paint.fill)));
    const light = fillsOf('docref-no-definition'), dark = fillsOf('docref-dark');
    for (const f of ['#e2e8f0', '#fee2e2', '#ffffff']) assert.ok(light.has(f), 'light: ' + f);
    for (const f of ['#16233a', '#5b1f1f']) assert.ok(dark.has(f), 'dark: ' + f);
    for (const f of ['#e2e8f0', '#fee2e2']) assert.ok(!dark.has(f), 'dark: no light fill is left under the dark theme: ' + f);
});
