import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';

// Recomputes the worked example and other cases of standard/presentation/rendering-role-resp.md. The model is written from the chapter, not from the code or from the shared module: it reads the roles, the
// responsibilities and the assignments of a case, works out the letters of each cell, the checks, the counts and the lists (section 3), lays out the caption and the role columns (section 4), sizes the columns and
// the rows of the tables (section 5) and the lists (section 6), and then looks for every item of the model (its bounds, its texts with their positions) in the committed scene of the case, and for nothing else.
// The inputs are the conformance cases themselves (tooling/website/conformance-cases.mjs), referred to by slug.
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
const LETTERS = ['R', 'A', 'C', 'I'], DECISIONS = ['decides', 'approves', 'recommends', 'informed'], MAX_ROLES = 12, MAX_RESP = 40;
const same = s => String(s).trim().toLowerCase().replace(/\s+/g, ' ');
const clean = v => typeof v === 'string' ? v.trim() : typeof v === 'number' ? String(v) : '';
export function model(slug) {
    const c = cases.find(x => x.slug === slug), dark = c.view?.style?.theme === 'night';
    const x = e => e.def?.metadata?.x_role ?? {};
    const rolesIn = c.elements.filter(e => e.role === 'container'), objs = c.elements.filter(e => e.role === 'object'), notesIn = c.elements.filter(e => e.role === 'note');
    // Section 1: the roles, the responsibilities (an object of another kind is not counted) and their titles.
    const notDrawn = [];
    const kept = objs.filter(o => { const k = clean(x(o).kind); if (k && k !== 'responsibility') { notDrawn.push(`${clean(o.title) || 'Untitled'}, kind ${k}: not a responsibility, not counted`); return false; } return true; });
    const roleTitle = new Map(), respTitle = new Map();
    rolesIn.forEach((r, i) => roleTitle.set(r.id, clean(r.title) || `Role ${i + 1}`));
    kept.forEach((o, i) => respTitle.set(o.id, clean(o.title) || `Responsibility ${i + 1}`));
    rolesIn.forEach((r, i) => { if (i >= MAX_ROLES) notDrawn.push(`${roleTitle.get(r.id)}, role number ${i + 1}: beyond the ${MAX_ROLES} roles drawn, not drawn`); });
    kept.forEach((o, i) => { if (i >= MAX_RESP) notDrawn.push(`${respTitle.get(o.id)}, responsibility number ${i + 1}: beyond the ${MAX_RESP} responsibilities drawn, not drawn`); });
    const roles = rolesIn.slice(0, MAX_ROLES), resps = kept.slice(0, MAX_RESP);
    const isRole = id => rolesIn.some(r => r.id === id), isResp = id => kept.some(o => o.id === id);
    // Section 2: the assignments, one letter each; the letters of a pair are a set.
    const held = new Map(), linkNotes = [];
    const nameOfEnd = id => roleTitle.get(id) ?? '', nameOfResp = id => { const o = objs.find(q => q.id === id); return o ? clean(o.title) || 'Untitled' : ''; };
    for (const l of c.relations) {
        const meta = x(l), kind = clean(meta.kind), raw = typeof meta.raci === 'string' ? meta.raci.trim() : meta.raci === undefined ? '' : String(meta.raci).trim();
        const detail = `${nameOfEnd(l.from) || nameOfResp(l.from) || 'Untitled'} to ${nameOfResp(l.to) || nameOfEnd(l.to) || 'Untitled'}${raw ? ', letter ' + raw : ''}${clean(meta.note) ? ', note ' + clean(meta.note) : ''}`;
        if (kind && kind !== 'assign') { notDrawn.push(`${detail}: kind ${kind}, not an assignment, not counted`); continue; }
        if (!isRole(l.from) || !isResp(l.to)) { notDrawn.push(`${detail}: not from a role to a responsibility, not counted`); continue; }
        if (!raw) { notDrawn.push(`${detail}: no letter written, not counted`); continue; }
        if (!LETTERS.includes(raw.toUpperCase()) || raw.length !== 1) { notDrawn.push(`${detail}: letter not read, not counted`); continue; }
        const ri = roles.findIndex(r => r.id === l.from), pi = resps.findIndex(o => o.id === l.to);
        if (ri < 0 || pi < 0) { notDrawn.push(`${detail}: its role or its responsibility is not drawn, not counted`); continue; }
        const k = ri + ',' + pi; if (!held.has(k)) held.set(k, new Set()); held.get(k).add(raw.toUpperCase());
        if (clean(meta.note)) linkNotes.push([ri, pi, `${roleTitle.get(l.from)}, ${respTitle.get(l.to)} (${raw.toUpperCase()}): ${clean(meta.note)}`]);
    }
    const cell = (ri, pi) => LETTERS.filter(q => held.get(ri + ',' + pi)?.has(q)).join(' ');
    const decisionText = o => { const d = clean(x(o).decision); if (!d) return ''; return DECISIONS.includes(same(d)) ? same(d) : `not read: ${d}`; };
    // Section 3: the rows, the checks, the cards and the counts.
    const rows = resps.map((o, pi) => {
        const cells = roles.map((_, ri) => cell(ri, pi)), holders = q => roles.filter((_, ri) => held.get(ri + ',' + pi)?.has(q)).length;
        const a = holders('A'), r = holders('R'), checks = [];
        if (a === 0) checks.push('no A'); else if (a > 1) checks.push(`${a} A`);
        if (r === 0) checks.push('no R');
        return [respTitle.get(o.id), decisionText(o), ...cells, checks.join(', ')];
    });
    const columns = roles.map((r, ri) => ({title: roleTitle.get(r.id), purpose: clean(x(r).purpose), cards: resps.flatMap((o, pi) => cell(ri, pi) ? [{title: respTitle.get(o.id), letters: cell(ri, pi), decision: decisionText(o)}] : [])}));
    const counts = roles.map((r, ri) => [roleTitle.get(r.id), ...LETTERS.map(q => String(resps.filter((_, pi) => held.get(ri + ',' + pi)?.has(q)).length)), String(columns[ri].cards.length)]);
    const assignments = [...held.values()].reduce((n, s) => n + s.size, 0);
    const caption = `${plural(roles.length, 'role', 'roles')}, ${plural(resps.length, 'responsibility', 'responsibilities')}, ${plural(assignments, 'assignment', 'assignments')}`;
    const references = resps.flatMap(o => { const p = clean(x(o).process), a = clean(x(o).asset); return p || a ? [`${respTitle.get(o.id)}: ${[p ? 'Process: ' + p : '', a ? 'Asset: ' + a : ''].filter(Boolean).join('. ')}`] : []; });
    const notes = [...roles.flatMap(r => clean(x(r).note) ? [`${roleTitle.get(r.id)}: ${clean(x(r).note)}`] : []), ...resps.flatMap(o => clean(x(o).note) ? [`${respTitle.get(o.id)}: ${clean(x(o).note)}`] : []),
        ...linkNotes.sort((p, q) => p[0] - q[0] || p[1] - q[1]).map(n => n[2])];
    // Sections 4 to 6: the layout. Every item is {bounds, texts: [[text, x, y]]}.
    const left = 32, expected = [], add = (px, py, width, height, texts) => expected.push({bounds: {x: px, y: py, width, height}, texts});
    const captionW = whole(caption, 13) + 16; add(left, 64, captionW, 28, [[caption, left + 8, 64 + 19]]);
    let y = 64 + 28, columnsWidth = 0;
    if (columns.length) {
        y += 16;
        const CW = Math.max(160, 16 + Math.max(...columns.map(k => Math.max(widest(k.title, 13), widest(k.purpose, 11), ...k.cards.flatMap(d => [widest(d.title, 12), widest(d.letters, 12), widest(d.decision, 11)]))))), limit = CW - 16;
        const heads = columns.map(k => ({t: wrap(k.title, limit, 13), p: wrap(k.purpose, limit, 11)}));
        const HH = Math.max(40, ...heads.map(h => 16 + 17 * h.t.length + (h.p.length ? 4 + 14 * h.p.length : 0)));
        let tallest = 0;
        columns.forEach((k, ci) => {
            const cx = left + ci * (CW + 16), h = heads[ci], pStart = y + 8 + 17 * h.t.length + 4;
            add(cx, y, CW, HH, [...h.t.map((l, i) => [l, cx + 8, y + 8 + 13 + 17 * i]), ...h.p.map((l, i) => [l, cx + 8, pStart + 11 + 14 * i])]);
            let cy = y + HH, sum = 0;
            for (const d of k.cards) {
                cy += 8; const tl = wrap(d.title, limit, 12), ch = 8 + 15 + 15 * tl.length + (d.decision ? 14 : 0) + 8;
                add(cx, cy, CW, ch, [[d.letters, cx + 8, cy + 8 + 12], ...tl.map((l, i) => [l, cx + 8, cy + 8 + 15 + 12 + 15 * i]), ...(d.decision ? [[d.decision, cx + 8, cy + 8 + 15 + 15 * tl.length + 11]] : [])]);
                cy += ch; sum += 8 + ch;
            }
            tallest = Math.max(tallest, HH + sum);
        });
        columnsWidth = columns.length * CW + (columns.length - 1) * 16; y += tallest;
    }
    let tableWidest = 0;
    const tbl = (title, headers, body) => {
        if (!body.length) return;
        y += 16;
        const widths = headers.map((h, j) => Math.max(64, 12 + Math.max(widest(h, 11), ...body.map(r => widest(r[j], 12))), Math.min(240, 12 + Math.max(whole(h, 11), ...body.map(r => whole(r[j], 12)))))), total = widths.reduce((a, b) => a + b, 0), cx = j => left + widths.slice(0, j).reduce((a, b) => a + b, 0);
        tableWidest = Math.max(tableWidest, total);
        add(left, y, Math.max(whole(title, 15), 1), 19, [[title, left, y + 15]]); y += 21;
        const hl = headers.map((h, j) => wrap(h, widths[j] - 12, 11)), hh = Math.max(24, 12 + 14 * Math.max(...hl.map(l => l.length)));
        add(left, y, total, hh, hl.flatMap((ls, j) => ls.map((l, k) => [l, cx(j) + 6, y + 6 + 11 + 14 * k]))); y += hh;
        for (const r of body) {
            const ls = r.map((t, j) => wrap(t, widths[j] - 12, 12)), h = Math.max(28, 12 + 15 * Math.max(...ls.map(l => l.length)));
            add(left, y, total, h, ls.flatMap((l, j) => l.map((t, k) => [t, cx(j) + 6, y + 6 + 12 + 15 * k]))); y += h;
        }
    };
    tbl('Responsibilities by role', ['Responsibility', 'Decision', ...columns.map(k => k.title), 'Checks'], rows);
    tbl('Counts by role', ['Role', 'R', 'A', 'C', 'I', 'Responsibilities'], counts);
    const wide = Math.max(columnsWidth, tableWidest, captionW, 360);
    const section = (title, lines) => {
        if (!lines.length) return;
        y += 16;
        const wrapped = lines.map(l => wrap(l, wide - 24, 11)), h = 15 + 6 + wrapped.reduce((a, w) => a + 14 * w.length + 2, 0), texts = [[title, left, y + 15]];
        let ly = y + 15 + 6; for (const w of wrapped) { w.forEach((l, k) => texts.push([l, left + 12, ly + 11 + 14 * k])); ly += 14 * w.length + 2; }
        add(left, y, wide, h, texts); y += h;
    };
    section('Processes and assets', references); section('Notes', notes); section('Not drawn', notDrawn);
    return {caption, columns, rows, counts, references, notes, notDrawn, expected, wide, dark, noteElements: notesIn.length, assignments, roles: roles.length, resps: resps.length};
}
const near = (a, b) => Math.abs(a - b) < .6;
const items = scene => scene.items.slice(1);
const textsOf = item => item.primitives.filter(p => p.kind === 'text').flatMap(p => p.runs);
function checkCase(slug) {
    const m = model(slug), scene = load(slug), seen = new Set();
    for (const e of m.expected) {
        const item = items(scene).find((i, k) => !seen.has(k) && near(i.bounds.x, e.bounds.x) && near(i.bounds.y, e.bounds.y) && near(i.bounds.width, e.bounds.width) && near(i.bounds.height, e.bounds.height) && JSON.stringify(textsOf(i).map(r => r.text)) === JSON.stringify(e.texts.map(t => t[0])));
        assert.ok(item, `${slug}: item at ${JSON.stringify(e.bounds)} with texts ${JSON.stringify(e.texts.map(t => t[0]))}`);
        seen.add(items(scene).indexOf(item));
        textsOf(item).forEach((r, k) => assert.ok(near(r.x, e.texts[k][1]) && near(r.y, e.texts[k][2]), `${slug}: text ${r.text} at ${r.x},${r.y}, expected ${e.texts[k][1]},${e.texts[k][2]}`));
    }
    assert.equal(items(scene).length, m.expected.length + m.noteElements, `${slug}: the scene holds exactly the items of the model (and the note elements)`);
    return m;
}
test('the worked example of the chapter: ten assignments, the letters of each cell, the checks and the counts', () => {
    const m = model('role-worked');
    assert.equal(m.caption, '3 roles, 4 responsibilities, 10 assignments');
    assert.deepEqual(m.rows, [['Bake the morning batch', 'decides', 'R', 'A', '', ''], ['Order flour', '', 'C', 'R A', '', ''], ['Deliver orders', 'informed', 'I', 'A', 'R', ''], ['Sign off new recipes', '', 'A', 'A', '', '2 A, no R']]);
    assert.deepEqual(m.counts, [['Baker', '1', '1', '1', '1', '4'], ['Shop lead', '1', '4', '0', '0', '4'], ['Driver', '1', '0', '0', '0', '1']]);
    assert.deepEqual(m.columns.map(k => k.cards.length), [4, 4, 1]);
    checkCase('role-worked');
});
test('the letters of a cell are drawn in the order R A C I and a lower case letter is read; a check is no A, n A or no R', () => {
    const m = model('role-letters-order');
    assert.deepEqual(m.rows, [['Publish the monthly figures', '', 'R A C I', 'C', '']]);
    assert.equal(m.assignments, 5);
    assert.deepEqual(model('role-no-a').rows[0].at(-1), 'no A'); assert.deepEqual(model('role-two-a').rows.map(r => r.at(-1)), ['2 A', '3 A']);
    assert.deepEqual(model('role-no-r').rows[0].at(-1), 'no R'); assert.deepEqual(model('role-no-link').rows.map(r => r.at(-1)), ['', 'no A, no R']);
    for (const slug of ['role-letters-order', 'role-no-a', 'role-two-a', 'role-no-r', 'role-no-link']) checkCase(slug);
});
test('the full record: four roles, seven responsibilities, twenty assignments and the lists', () => {
    const m = model('role-full');
    assert.equal(m.caption, '4 roles, 7 responsibilities, 20 assignments');
    assert.deepEqual(m.rows.map(r => r.at(-1)), ['', '', '', '', '', '2 A', 'no R']);
    assert.equal(m.references.length, 6); assert.equal(m.notes.length, 3);
    checkCase('role-full');
});
test('the limits: twelve roles and forty responsibilities are drawn, the rest is written under the tables', () => {
    const r = model('role-limit-roles'); assert.equal(r.roles, 12); assert.ok(r.notDrawn.some(l => l.startsWith('Role 13, role number 13')));
    const p = model('role-limit-responsibilities'); assert.equal(p.resps, 40); assert.ok(p.notDrawn.some(l => l.startsWith('Task 41, responsibility number 41')));
    checkCase('role-limit-roles'); checkCase('role-limit-responsibilities');
});
test('other cases draw what the chapter says: lists, notes, missing and wrong values, duplicates, nesting, wrapping, large and dark', () => {
    for (const slug of ['role-decisions', 'role-references', 'role-notes', 'role-single', 'role-kind-role', 'role-kind-responsibility', 'role-kind-link', 'role-missing-title', 'role-missing-responsibility-title', 'role-decision-unknown', 'role-letter-missing',
        'role-letter-wrong', 'role-link-reversed', 'role-duplicate-role', 'role-duplicate-responsibility', 'role-duplicate-letter', 'role-outside-role', 'role-outside-responsibility', 'role-empty', 'role-empty-role', 'role-no-responsibility',
        'role-long', 'role-notes-element', 'role-grid', 'role-dark']) checkCase(slug);
});
test('an assignment keeps its own letter and nothing is merged or scored', () => {
    const m = model('role-duplicate-letter'); assert.equal(m.assignments, 2); assert.deepEqual(m.rows[0].slice(2, 3), ['R A']);
    const d = model('role-decision-unknown'); assert.deepEqual(d.rows[0].slice(1, 2), ['not read: vetoes']);
    const w = model('role-letter-wrong'); assert.equal(w.notDrawn.length, 2);
});
