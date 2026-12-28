import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';

// Recomputes the worked example and other cases of standard/presentation/rendering-org-change.md. The model is written from the chapter, not from the code or from the shared module: it reads the groups, the impacts, the
// concerns, the interventions, the links and the outcomes from the authored data of the case (section 1), works out the differences, the counts and the concerns with no intervention (section 3), sizes the columns, the rows and
// the blocks (sections 4 to 6), then looks for the item, the text and the position of the model in the committed scene of the case. The inputs are the conformance cases themselves (tooling/website/conformance-cases.mjs).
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
const written = x => String(Math.floor(x * 100 + .5 + 1e-9) / 100);
const STATUSES = ['planned', 'in-progress', 'done', 'dropped'], KINDS = ['group', 'impact', 'concern', 'intervention', 'outcome'];
const NUMBER = /^-?\d+(\.\d+)?$/;
// Sections 1 and 3: what is read and what is derived.
export function model(slug) {
    const c = cases.find(x => x.slug === slug), dark = c.view?.style?.theme === 'night';
    const x = e => e.def?.metadata?.x_orgchange ?? {}, str = v => v === undefined || v === null ? '' : String(v).trim();
    const objects = c.elements.filter(e => e.role === 'object' && KINDS.includes(str(x(e).kind)));
    const of = kind => objects.filter(e => str(x(e).kind) === kind && str(e.title) !== '');
    const seen = new Set(), groups = of('group').filter(e => { const t = fold(e.title); if (seen.has(t)) return false; seen.add(t); return true; }).map(e => ({title: str(e.title), impacts: []}));
    for (const e of of('impact')) { const g = groups.find(k => fold(k.title) === fold(x(e).group)); if (g && str(x(e).group)) g.impacts.push(str(e.title)); }
    const impacts = groups.reduce((a, g) => a + g.impacts.length, 0);
    const concerns = of('concern').map(e => ({id: e.id, title: str(e.title), by: str(x(e).raised_by), ints: []}));
    const ints = of('intervention').map(e => ({id: e.id, title: str(e.title), owner: str(x(e).owner), due: str(x(e).due), sw: str(x(e).status), status: STATUSES.includes(str(x(e).status)) ? str(x(e).status) : '', n: 0}));
    const num = v => { const s = str(v); return {s, ok: NUMBER.test(s)}; };
    const outcomes = of('outcome').map(e => {
        const b = num(x(e).before), a = num(x(e).after), d = b.ok && a.ok ? Number(a.s) - Number(b.s) : undefined;
        let diff = ''; if (d !== undefined) { const w = written(d); diff = w !== '0' && !w.startsWith('-') ? '+' + w : w; }
        return {title: str(e.title), measure: str(x(e).measure), unit: str(x(e).unit), before: b.ok ? written(Number(b.s)) : b.s, bOk: b.ok, after: a.ok ? written(Number(a.s)) : a.s, aOk: a.ok, diff};
    });
    const pairs = new Set(), links = [];
    for (const r of c.relations ?? []) {
        const kind = str(r.def?.metadata?.x_orgchange?.kind), a = ints.findIndex(i => i.id === r.from), z = concerns.findIndex(k => k.id === r.to);
        if ((kind && kind !== 'addresses') || a < 0 || z < 0 || pairs.has(a + ':' + z)) continue;
        pairs.add(a + ':' + z); links.push([a, z]); concerns[z].ints.push(a); ints[a].n++;
    }
    const counts = STATUSES.map(w => ints.filter(i => i.status === w).length), total = counts.reduce((a, b) => a + b, 0), unaddressed = concerns.filter(k => !k.ints.length).map(k => k.title);
    const caption = `${plural(groups.length, 'group', 'groups')}, ${plural(impacts, 'impact', 'impacts')}, ${plural(concerns.length, 'concern', 'concerns')}, ${plural(ints.length, 'intervention', 'interventions')}, ${plural(outcomes.length, 'outcome', 'outcomes')}`;
    // Section 5: the tables (a cell is its strings; each is wrapped).
    const tables = [], cell = (texts, o = {}) => ({texts, ...o});
    if (groups.length) tables.push({id: 'groups', title: 'Affected groups and impacts', heads: ['Group', 'Impacts', 'Count'], base: [180, 520, 60], centred: [false, false, true],
        rows: [...groups.map(g => ({heavy: false, cells: [cell([g.title], {bold: true}), cell(g.impacts.length ? g.impacts.map(i => '- ' + i) : ['no impact written']), cell([String(g.impacts.length)])]})), {heavy: true, cells: [cell(['All groups'], {bold: true}), cell(['']), cell([String(impacts)], {bold: true})]}]});
    if (concerns.length) tables.push({id: 'concerns', title: 'Concerns and the interventions that address them', heads: ['Concern', 'Raised by', 'Interventions linked', 'Count'], base: [240, 120, 340, 60], centred: [false, false, false, true],
        rows: concerns.map(k => ({heavy: false, cells: [cell([k.title], {bold: true}), cell([k.by || 'not written']), cell(k.ints.length ? k.ints.map(i => `${ints[i].title} (${ints[i].status || 'status not read'})`) : ['none linked']), cell([String(k.ints.length)])]}))});
    if (ints.length) tables.push({id: 'interventions', title: 'Interventions', heads: ['Intervention', 'Owner', 'Due', 'Status', 'Concerns addressed'], base: [250, 130, 110, 110, 160], centred: [false, false, false, true, true],
        rows: ints.map(i => ({heavy: false, cells: [cell([i.title], {bold: true}), cell([i.owner || 'not written']), cell([i.due || 'not written']), i.status ? cell([i.status], {status: i.status}) : cell([i.sw ? i.sw + ' (not read)' : 'not written'], {unread: true}), cell([String(i.n)])]}))});
    if (outcomes.length) tables.push({id: 'outcomes', title: 'Outcomes', heads: ['Outcome', 'Measure', 'Unit', 'Before', 'After', 'After minus before'], base: [190, 190, 80, 90, 90, 120], centred: [false, false, false, true, true, true],
        footnote: 'The difference is after minus before, in the unit written. It is a plain difference of the two numbers the author wrote, not a verdict.',
        rows: outcomes.map(o => ({heavy: false, cells: [cell([o.title], {bold: true}), cell([o.measure || 'not written']), cell([o.unit || 'not written']), cell([!o.before ? 'not written' : o.bOk ? o.before : o.before + ' (not read)']), cell([!o.after ? 'not written' : o.aOk ? o.after : o.after + ' (not read)']), cell([o.diff || 'no difference'], {bold: true})]}))});
    if (ints.length || concerns.length) tables.push({id: 'counts', title: 'Counts', heads: ['', ...STATUSES, 'Total'], base: [160, 120, 120, 120, 120, 120], centred: [false, true, true, true, true, true],
        rows: [{heavy: true, cells: [cell(['Interventions'], {bold: true}), ...counts.map(n => cell([String(n)])), cell([String(total)], {bold: true})]}]});
    const out = {c, dark, groups, concerns, ints, outcomes, links, counts, total, unaddressed, caption, impacts, tables, wrap, estimate, whole, widest};
    // Section 4 and 5: widths, then the heights and the vertical positions.
    for (const t of tables) { t.ws = t.base.map((b, k) => Math.max(b, 12 + widest(t.heads[k], 11), ...t.rows.flatMap(r => r.cells[k].texts.map(s => 12 + widest(s, 12))))); t.tw = t.ws.reduce((a, b) => a + b, 0); }
    const captionW = whole(caption, 13) + 16, wide = Math.max(760, ...tables.map(t => t.tw), captionW);
    const heading = wrap('Change: ' + (c.title ? c.title : 'not written'), wide, 16), left = 32, top = 64;
    let y = top; const heads = {y, lines: heading, h: 21 * heading.length}; y += heads.h + 8;
    const strip = {y, w: captionW}; y += 28 + 6;
    const author = wrap("All values are the author's. The counts and the differences are worked out from them; nothing is scored.", wide, 11), authorY = y; y += 14 * author.length;
    for (const t of tables) {
        y += 16; t.titleY = y; y += 15 + 6;
        t.headLines = t.heads.map((h, k) => wrap(h, t.ws[k] - 12, 11)); t.hT = Math.max(24, 12 + 14 * Math.max(...t.headLines.map(l => l.length))); t.headY = y; y += t.hT;
        t.rows.forEach(r => { r.lines = r.cells.map((cl, k) => cl.texts.flatMap(s => wrap(s, t.ws[k] - 12, 12))); r.h = Math.max(28, 12 + 15 * Math.max(...r.lines.map(l => l.length))); r.y = y; y += r.h; });
        if (t.footnote) { t.noteLines = wrap(t.footnote, wide, 11); t.noteY = y + 8; y = t.noteY + 14 * t.noteLines.length; }
        if (t.id === 'counts') {
            t.fact = `Concerns with no linked intervention: ${unaddressed.length} of ${concerns.length}` + (unaddressed.length ? ` (${unaddressed.join('; ')})` : '');
            t.factLines = wrap(t.fact, wide, 12); t.factY = y + 8; y = t.factY + 15 * t.factLines.length;
            t.factNote = wrap('This is a fact about what was written, not a verdict. A concern may have none linked because it is not acted on, or because nothing is written yet.', wide, 11); t.factNoteY = y + 4; y = t.factNoteY + 14 * t.factNote.length;
        }
    }
    Object.assign(out, {wide, heads, strip, author, authorY, left, top, end: y});
    return out;
}
const near = (a, b) => Math.abs(a - b) < .6;
const items = scene => scene.items.slice(1);
const textsOf = item => item.primitives.filter(p => p.kind === 'text').flatMap(p => p.runs);
const itemAt = (scene, x, y, w, h) => items(scene).find(i => near(i.bounds.x, x) && near(i.bounds.y, y) && near(i.bounds.width, w) && near(i.bounds.height, h));
const FILLS = {planned: '#e2e8f0', 'in-progress': '#dbeafe', done: '#dcfce7', dropped: '#ede9fe'}, DEEP = {planned: '#16233a', 'in-progress': '#1e3a5f', done: '#1a3d2b', dropped: '#2e1f5b'};
function checkCase(slug) {
    const m = model(slug), scene = load(slug), L = m.left;
    const heading = itemAt(scene, L, m.heads.y, m.wide, m.heads.h); assert.ok(heading, `${slug}: the heading`);
    assert.deepEqual(textsOf(heading).map(r => [r.text, r.x, r.y].join('|')), m.heads.lines.map((l, k) => [l, L, m.heads.y + 16 + 21 * k].join('|')), `${slug}: the heading text`);
    const strip = itemAt(scene, L, m.strip.y, m.strip.w, 28); assert.ok(strip, `${slug}: the caption strip`);
    assert.deepEqual(textsOf(strip).map(r => [r.text, r.x, r.y].join('|')), [[m.caption, L + 8, m.strip.y + 19].join('|')], `${slug}: the caption ${m.caption}`);
    const author = itemAt(scene, L, m.authorY, m.wide, 14 * m.author.length); assert.ok(author, `${slug}: the line about the author's values`);
    assert.deepEqual(textsOf(author).map(r => r.text), m.author, `${slug}: the author's line`);
    for (const t of m.tables) {
        const title = itemAt(scene, L, t.titleY, whole(t.title, 13), 15); assert.ok(title, `${slug}: the title ${t.title}`);
        assert.deepEqual(textsOf(title).map(r => [r.text, r.y].join('|')), [[t.title, t.titleY + 13].join('|')], `${slug}: the title text ${t.title}`);
        const head = itemAt(scene, L, t.headY, t.tw, t.hT); assert.ok(head, `${slug}: the head of ${t.id}`);
        let cx = L; t.heads.forEach((h, k) => {
            const centre = t.centred[k], x = centre ? cx + t.ws[k] / 2 : cx + 6;
            assert.deepEqual(textsOf(head).filter(r => near(r.x, x)).map(r => [r.text, r.y].join('|')), t.headLines[k].map((l, j) => [l, t.headY + 6 + 11 + 14 * j].join('|')), `${slug}: heading ${h} of ${t.id}`);
            cx += t.ws[k];
        });
        t.rows.forEach((r, ri) => {
            const item = itemAt(scene, L, r.y, t.tw, r.h); assert.ok(item, `${slug}: row ${ri} of ${t.id}`);
            const expected = []; let x0 = L;
            r.cells.forEach((cl, k) => {
                const n = r.lines[k].length;
                r.lines[k].forEach((l, j) => expected.push(t.centred[k] ? [l, x0 + t.ws[k] / 2, r.y + r.h / 2 + 4 + 15 * (j - (n - 1) / 2)].join('|') : [l, x0 + 6, r.y + 6 + 12 + 15 * j].join('|')));
                x0 += t.ws[k];
            });
            assert.deepEqual(textsOf(item).map(q => [q.text, q.x, q.y].join('|')), expected, `${slug}: the text of row ${ri} of ${t.id}`);
            // The fill of each cell: a status cell its status colour (deep under a dark theme), a heavy cell the heavy fill, the others white.
            const fills = item.primitives.filter(p => p.kind === 'path' && p.paint?.fill).map(p => p.paint.fill); x0 = L;
            r.cells.forEach((cl, k) => {
                const want = cl.status ? (m.dark ? DEEP : FILLS)[cl.status] : r.heavy ? (m.dark ? '#16233a' : '#e2e8f0') : (m.dark ? '#394b63' : '#ffffff');
                assert.equal(fills[k], want, `${slug}: the fill of cell ${k} of row ${ri} of ${t.id}`);
                if (cl.unread) assert.ok(item.primitives.some(p => p.kind === 'path' && p.paint?.['stroke-dasharray']), `${slug}: an unread status is dashed`);
            });
        });
        if (t.footnote) { const n = itemAt(scene, L, t.noteY, m.wide, 14 * t.noteLines.length); assert.ok(n, `${slug}: the note of ${t.id}`); assert.deepEqual(textsOf(n).map(r => r.text), t.noteLines); }
        if (t.fact) {
            const f = itemAt(scene, L, t.factY, m.wide, 15 * t.factLines.length); assert.ok(f, `${slug}: the fact line`);
            assert.deepEqual(textsOf(f).map(r => [r.text, r.x, r.y].join('|')), t.factLines.map((l, k) => [l, L, t.factY + 12 + 15 * k].join('|')), `${slug}: the fact ${t.fact}`);
            assert.ok(itemAt(scene, L, t.factNoteY, m.wide, 14 * t.factNote.length), `${slug}: the line under the fact`);
        }
    }
    return m;
}
const listed = (slug, heading) => { const it = items(load(slug)).find(i => textsOf(i)[0]?.text === heading); return it ? textsOf(it).slice(1).map(r => r.text) : []; };
test('the worked example of the chapter: two groups, four concerns, four interventions, two outcomes', () => {
    const m = checkCase('orgchange-worked'), by = name => m.concerns.find(k => k.title === name);
    assert.equal(m.caption, '2 groups, 3 impacts, 4 concerns, 4 interventions, 2 outcomes');
    assert.deepEqual(m.groups.map(g => g.impacts.length), [2, 1]); assert.equal(m.impacts, 3);
    assert.deepEqual(m.counts, [1, 1, 1, 1]); assert.equal(m.total, 4);
    assert.deepEqual(m.concerns.map(k => k.ints.length), [1, 2, 1, 0]); assert.deepEqual(m.ints.map(i => i.n), [1, 2, 1, 0]);
    assert.deepEqual(m.outcomes.map(o => o.diff), ['+7', '-1.25']); assert.deepEqual(m.unaddressed, ['Refunds may get lost']);
    assert.equal(by('No time to train').ints.length, 2);
    assert.equal(m.wide, 760);
});
test('a full record, one group, groups with no impact, no outcomes, every status, every kind of difference', () => {
    for (const slug of ['orgchange-full', 'orgchange-one-group', 'orgchange-groups-only', 'orgchange-no-outcomes', 'orgchange-statuses', 'orgchange-differences']) checkCase(slug);
    const d = model('orgchange-differences'); assert.deepEqual(d.outcomes.map(o => o.diff), ['+7', '-1.25', '0', '+0.2', '+3', '+999999.61']);
    assert.deepEqual(d.outcomes.map(o => [o.before, o.after]).at(-1), ['1234567.89', '2234567.5']);
});
test('concerns with no intervention, every concern linked, many links, a dropped intervention', () => {
    assert.deepEqual(checkCase('orgchange-unaddressed').unaddressed, ['Old tickets searchable?', 'No time to train']);
    assert.deepEqual(checkCase('orgchange-addressed').unaddressed, []);
    const k = checkCase('orgchange-many-links'); assert.deepEqual(k.concerns.map(c => c.ints.length), [3, 1, 1]); assert.deepEqual(k.ints.map(i => i.n), [3, 1, 1]);
    assert.deepEqual(checkCase('orgchange-dropped-linked').unaddressed, []);
});
test('notes, long names, a long word, the large record, the empty record, the note element and the night theme', () => {
    for (const slug of ['orgchange-notes', 'orgchange-long', 'orgchange-long-word', 'orgchange-grid', 'orgchange-notes-element', 'orgchange-dark']) checkCase(slug);
    assert.deepEqual(listed('orgchange-notes', 'Notes'), ['Support agents: Fifteen people', 'New ticket screen: Costs a day of training', 'Old tickets searchable?: Asked twice', 'Move old tickets: Finished early', 'Wait on the phone: Measured in March', 'Link from Move old tickets to Old tickets searchable?: Covers tickets from 2016 on']);
    const w = model('orgchange-long-word'); assert.ok(w.tables[0].tw > 760 || w.tables.some(t => t.ws.some((x, k) => x > t.base[k])), 'a long word widens a column');
    const g = model('orgchange-grid'); assert.equal(g.groups.length, 6); assert.equal(g.concerns.length, 10); assert.equal(g.outcomes.length, 8);
    const e = load('orgchange-empty'); assert.ok(items(e).some(i => textsOf(i).some(r => r.text === '0 groups, 0 impacts, 0 concerns, 0 interventions, 0 outcomes')));
});
test('what is wrong is drawn or left out as the chapter says', () => {
    for (const slug of ['orgchange-kind-missing', 'orgchange-kind-unknown', 'orgchange-kind-unused', 'orgchange-group-duplicate', 'orgchange-group-title-missing', 'orgchange-impact-group-unknown', 'orgchange-impact-missing', 'orgchange-concern-missing', 'orgchange-intervention-missing', 'orgchange-intervention-status', 'orgchange-outcome-missing', 'orgchange-outcome-number', 'orgchange-link-direction', 'orgchange-link-twice', 'orgchange-link-kind', 'orgchange-link-ends', 'orgchange-outside']) checkCase(slug);
    assert.deepEqual(model('orgchange-group-duplicate').groups.map(g => [g.title, g.impacts.length]), [['Support agents', 1]]);
    assert.deepEqual(model('orgchange-impact-group-unknown').groups.map(g => g.impacts.length), [1]);
    assert.deepEqual(model('orgchange-intervention-status').counts, [0, 0, 1, 0]);
    assert.deepEqual(model('orgchange-intervention-missing').counts, [1, 0, 1, 0]);
    assert.deepEqual(model('orgchange-outcome-number').outcomes.map(o => o.diff), ['', '', '+2']);
    assert.deepEqual(model('orgchange-outcome-missing').outcomes.map(o => o.diff), ['+1', '+1', '', '']);
    assert.deepEqual(model('orgchange-link-direction').unaddressed, ['Old tickets searchable?']);
    assert.deepEqual(model('orgchange-link-twice').concerns[0].ints, [0]);
    assert.deepEqual(model('orgchange-link-kind').links, []); assert.deepEqual(model('orgchange-link-ends').links, []);
    assert.deepEqual(listed('orgchange-link-twice', 'Not drawn'), ['Link not drawn: Move old tickets to Old tickets searchable?: Again']);
    assert.ok(listed('orgchange-kind-missing', 'Not drawn')[0].startsWith('No kind written: Unfinished'));
    assert.deepEqual(listed('orgchange-outcome-number', 'Not drawn'), []);
});
test('status cells take the fills of the chapter under a light theme and the deep ones under a dark theme', () => {
    const fillsOf = slug => new Set(items(load(slug)).flatMap(i => i.primitives.filter(p => p.kind === 'path' && p.paint?.fill).map(p => p.paint.fill)));
    const light = fillsOf('orgchange-statuses'), dark = fillsOf('orgchange-dark');
    for (const f of Object.values(FILLS)) assert.ok(light.has(f), 'light: ' + f);
    for (const f of Object.values(DEEP)) assert.ok(dark.has(f), 'dark: ' + f);
    for (const f of Object.values(FILLS)) assert.ok(!dark.has(f), 'dark: no light status fill is left under the dark theme: ' + f);
});
