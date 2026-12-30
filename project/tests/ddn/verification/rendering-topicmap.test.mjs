import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';

// Recomputes the worked example and other cases of standard/presentation/rendering-topicmap.md. The model is written from the chapter, not from the code or from the shared module: it reads the maps, topics, includes and cross-references of a case,
// builds the outline of the root map (section 3), writes the caption and the heading (section 4), sizes the rows (section 5), the tables (section 6) and the lists (section 7), and then looks for every item of the model (its bounds, its texts with
// their positions) in the committed scene of the case, and for nothing else. The inputs are the conformance cases themselves (tooling/website/conformance-cases.mjs), referred to by slug.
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
const same = s => String(s).trim().toLowerCase().replace(/\s+/g, ' ');
const clean = v => typeof v === 'string' ? v.trim() : typeof v === 'number' ? String(v) : '';
const written = v => v === undefined || v === null ? '' : String(v).trim();
const HOW = 'How this was computed: the outline follows the includes of the root map in the order of their order numbers, equal numbers in the order written. A topic is shown in full where it is first reached and later as a reuse line. "Also in n maps" counts the other maps that include it. Every number is a count.';
// Section 1: an order is a whole number from 1 to 9999; an id is one word of at most 40 characters.
export const orderOf = v => { const t = typeof v === 'number' ? (Number.isInteger(v) ? String(v) : '') : typeof v === 'string' ? v.trim() : ''; return /^\d{1,4}$/.test(t) && Number(t) >= 1 ? Number(t) : undefined; };
export const idWord = v => /^[A-Za-z0-9][A-Za-z0-9._-]{0,39}$/.test(written(v));
export function model(slug) {
    const c = cases.find(x => x.slug === slug), dark = c.view?.style?.theme === 'night';
    const xm = e => e.def?.metadata?.x_topicmap ?? {};
    const rootOption = written(c.view?.projection?.options?.root);
    const detail = (title, parts) => [clean(title) || 'Untitled', ...parts.filter(([, v]) => written(v) !== '').map(([k, v]) => `${k} ${written(v)}`)].join(', ');
    const notDrawn = [];
    // Section 1: which elements are read.
    let maps = c.elements.filter(e => e.role === 'container'), topics = [];
    for (const t of c.elements.filter(e => e.role === 'object')) { const kind = clean(xm(t).kind); if (kind && kind !== 'topic') notDrawn.push(`${detail(t.title, [['id', xm(t).id], ['body', xm(t).body], ['note', xm(t).note]])}, kind ${kind}: not a topic, not counted`); else topics.push(t); }
    const unread = new Set();
    if (maps.length > 30) { for (const m of maps.slice(30)) { unread.add(m.id); notDrawn.push(`${detail(m.title, [['id', xm(m).id], ['note', xm(m).note]])}: beyond the limit of 30 maps, not read`); } maps = maps.slice(0, 30); }
    if (topics.length > 120) { for (const t of topics.slice(120)) { unread.add(t.id); notDrawn.push(`${detail(t.title, [['id', xm(t).id], ['body', xm(t).body], ['note', xm(t).note]])}: beyond the limit of 120 topics, not read`); } topics = topics.slice(0, 120); }
    const isMap = k => maps.some(m => m.id === k), isTopic = k => topics.some(t => t.id === k);
    const titleOf = new Map(), idOf = new Map();
    maps.forEach((m, i) => { titleOf.set(m.id, clean(m.title) || `Map ${i + 1}`); if (idWord(xm(m).id)) idOf.set(m.id, written(xm(m).id)); });
    topics.forEach((t, i) => { titleOf.set(t.id, clean(t.title) || `Topic ${i + 1}`); if (idWord(xm(t).id)) idOf.set(t.id, written(xm(t).id)); });
    const nameOf = k => titleOf.get(k) ?? 'an element that is not a map or a topic';
    // The connectors (section 1).
    const includes = [], xrefs = [], seenInclude = new Set();
    (c.relations ?? []).forEach((l, position) => {
        const x = xm(l), kind = clean(x.kind), whole_ = detail(`Connector from ${nameOf(l.from)} to ${nameOf(l.to)}`, [['kind', x.kind], ['order', x.order], ['link text', x.link], ['note', x.note]]);
        if (unread.has(l.from) || unread.has(l.to)) { notDrawn.push(`${whole_}: an end is beyond the limit, not read`); return; }
        if (!kind) { notDrawn.push(`${whole_}: no kind, not counted`); return; }
        if (kind !== 'include' && kind !== 'xref') { notDrawn.push(`${whole_}: not an include or a cross-reference, not counted`); return; }
        if (kind === 'include') {
            if (!isMap(l.from) || (!isMap(l.to) && !isTopic(l.to))) { notDrawn.push(`${whole_}: not from a map to a topic or a map, not counted`); return; }
            if (seenInclude.has(l.from + '\0' + l.to)) { notDrawn.push(`${whole_}: written twice, the first is used`); return; }
            seenInclude.add(l.from + '\0' + l.to);
            if (written(x.link) !== '') notDrawn.push(`Include of ${nameOf(l.to)} in ${nameOf(l.from)}: link text ${written(x.link)}, read only on a cross-reference`);
            includes.push({ id: l.id, from: l.from, to: l.to, orderRaw: x.order, order: orderOf(x.order), position, note: clean(x.note) });
        } else {
            if (!isTopic(l.from) || !isTopic(l.to)) { notDrawn.push(`${whole_}: not from a topic to a topic, not counted`); return; }
            if (l.from === l.to) { notDrawn.push(`${whole_}: from a topic to itself, not counted`); return; }
            if (written(x.order) !== '') notDrawn.push(`Cross-reference from ${nameOf(l.from)} to ${nameOf(l.to)}: order ${written(x.order)}, read only on an include`);
            xrefs.push({ id: l.id, from: l.from, to: l.to, text: clean(x.link), note: clean(x.note) });
        }
    });
    const childrenOf = new Map();
    for (const m of maps) childrenOf.set(m.id, includes.filter(i => i.from === m.id).sort((a, b) => (a.order ?? 1e9) - (b.order ?? 1e9) || a.position - b.position));
    const usedIn = new Map();
    for (const i of includes) { const l = usedIn.get(i.to) ?? []; if (!l.includes(i.from)) l.push(i.from); usedIn.set(i.to, l); }
    // Section 3: the root, the outline.
    let rootKey = rootOption ? maps.find(m => (idOf.get(m.id) ?? '').toLowerCase() === rootOption.toLowerCase())?.id : undefined;
    if (rootKey === undefined) rootKey = (maps.find(m => !(usedIn.get(m.id) ?? []).some(f => f !== m.id)) ?? maps[0])?.id;
    const lines = [], drawn = new Map(), onPath = new Set();
    const also = k => Math.max(0, (usedIn.get(k)?.length ?? 0) - 1);
    const visit = (k, number, depth) => {
        onPath.add(k);
        const kids = childrenOf.get(k) ?? [];
        if (depth >= 6 && kids.length) { lines.push({ kind: 'limit', number: '', depth: depth + 1, title: `${titleOf.get(k)} is not expanded: the outline has at most 6 levels`, id: '', body: '', also: 0, chips: [] }); onPath.delete(k); return; }
        kids.forEach((i, n) => {
            const num = number ? `${number}.${n + 1}` : String(n + 1), t = i.to, title = titleOf.get(t);
            if (isTopic(t)) {
                if (drawn.has(t)) lines.push({ kind: 'reuse', number: num, depth: depth + 1, title, first: drawn.get(t), chips: [] });
                else { drawn.set(t, num); lines.push({ kind: 'topic', number: num, depth: depth + 1, title, id: idOf.get(t) ?? '', body: clean(topics.find(x => x.id === t).def.metadata.x_topicmap.body), also: also(t), chips: [], topic: t }); }
            } else if (onPath.has(t)) lines.push({ kind: 'cycle', number: num, depth: depth + 1, title, chips: [] });
            else if (drawn.has(t)) lines.push({ kind: 'reuse', number: num, depth: depth + 1, title, first: drawn.get(t), chips: [] });
            else { drawn.set(t, num); lines.push({ kind: 'map', number: num, depth: depth + 1, title, id: idOf.get(t) ?? '', body: '', also: also(t), chips: [] }); visit(t, num, depth + 1); }
        });
        onPath.delete(k);
    };
    if (rootKey !== undefined) { drawn.set(rootKey, ''); lines.push({ kind: 'root', number: '', depth: 0, title: titleOf.get(rootKey), id: idOf.get(rootKey) ?? '', body: '', also: 0, chips: [] }); visit(rootKey, '', 0); }
    for (const l of lines) if (l.topic) l.chips = xrefs.filter(x => x.from === l.topic).map(x => ({ link: x.text, target: titleOf.get(x.to), where: drawn.get(x.to) ?? '' }));
    // Cycles (section 3): the maps are followed, the root first, then every map in the order written.
    const cycles = [], state = new Map(), stack = [];
    const walk = k => { state.set(k, 1); stack.push(k); for (const i of childrenOf.get(k) ?? []) { if (!isMap(i.to)) continue; const s = state.get(i.to) ?? 0; if (s === 1) cycles.push([...stack.slice(stack.indexOf(i.to)).map(x => titleOf.get(x)), titleOf.get(i.to)].join(' includes ')); else if (s === 0) walk(i.to); } stack.pop(); state.set(k, 2); };
    for (const k of [...(rootKey !== undefined ? [rootKey] : []), ...maps.map(m => m.id)]) if (!state.has(k)) walk(k);
    // Section 6 and 7: the rows of the tables and the lists.
    const orderText = v => written(v) === '' ? 'not written' : orderOf(v) === undefined ? `not read: ${written(v)}` : String(orderOf(v));
    const orderRows = [];
    for (const m of maps) { const kids = childrenOf.get(m.id); if (!kids.length) orderRows.push([titleOf.get(m.id), '', '', '']); kids.forEach((i, n) => orderRows.push([n ? '' : titleOf.get(m.id), orderText(i.orderRaw), titleOf.get(i.to), isTopic(i.to) ? 'topic' : 'map'])); }
    const reuseRows = topics.map(t => { const l = usedIn.get(t.id) ?? []; return [titleOf.get(t.id), idOf.get(t.id) ?? (written(xm(t).id) === '' ? 'not written' : `not read: ${written(xm(t).id)}`), String(l.length), maps.filter(m => l.includes(m.id)).map(m => titleOf.get(m.id)).join(', ')]; });
    const unreached = [];
    for (const m of maps) if (!drawn.has(m.id)) unreached.push(`Map ${titleOf.get(m.id)}${idOf.has(m.id) ? ` (${idOf.get(m.id)})` : ''}: not reached from the root.`);
    for (const t of topics) if (!drawn.has(t.id)) {
        const mine = xrefs.filter(x => x.from === t.id), body = clean(xm(t).body);
        unreached.push(`Topic ${titleOf.get(t.id)}${idOf.has(t.id) ? ` (${idOf.get(t.id)})` : ''}: ${body ? body + ' ' : ''}${mine.length ? `Cross-references: ${mine.map(x => `${x.text || 'no link text'} to ${titleOf.get(x.to)}`).join('; ')}. ` : ''}${(usedIn.get(t.id)?.length ?? 0) ? 'Not reached from the root.' : 'Not included by any map.'}`.trimEnd());
    }
    const notes = [];
    for (const m of maps) if (clean(xm(m).note)) notes.push(`${titleOf.get(m.id)}: ${clean(xm(m).note)}`);
    for (const t of topics) if (clean(xm(t).note)) notes.push(`${titleOf.get(t.id)}: ${clean(xm(t).note)}`);
    for (const i of includes) if (i.note) notes.push(`Include of ${titleOf.get(i.to)} in ${titleOf.get(i.from)}: ${i.note}`);
    for (const x of xrefs) if (x.note) notes.push(`Cross-reference from ${titleOf.get(x.from)} to ${titleOf.get(x.to)}: ${x.note}`);
    const caption = `${plural(topics.length, 'topic', 'topics')}, ${plural(maps.length, 'map', 'maps')}, ${plural(includes.length, 'include', 'includes')}, ${plural(xrefs.length, 'cross-reference', 'cross-references')}`;
    // Sections 4 to 7: the layout. Every item is {bounds, texts: [[text, x, y]]}.
    const left = 32, top = 64, expected = [], add = (x, y, width, height, texts) => expected.push({ bounds: { x, y, width, height }, texts });
    const lineTitle = l => l.kind === 'reuse' ? `${l.number} ${l.title}: reused, shown at ${l.first}` : l.kind === 'cycle' ? `${l.number} ${l.title}: a cycle, this map is already above on this path and is not followed` : l.kind === 'limit' ? l.title : l.number ? `${l.number} ${l.title}` : l.title;
    const chipText = ch => `${ch.link || 'link text not written'}: ${ch.target} (${ch.where ? 'at ' + ch.where : 'not in this map'})`;
    const fullRow = l => ['root', 'map', 'topic'].includes(l.kind);
    const captionW = whole(caption, 13) + 16, heading = lines.length ? `Outline of ${titleOf.get(rootKey)}` : '';
    let need = Math.max(720, captionW, heading ? whole(heading, 15) : 0, widest(HOW, 11));
    for (const l of lines) { const ind = 24 * l.depth, idW = l.id ? whole(l.id, 11) + 8 : 0; need = Math.max(need, ind + 16 + widest(lineTitle(l), fullRow(l) ? 13 : 12) + (fullRow(l) ? idW : 0), ind + 16 + widest(l.body ?? '', 12), ...l.chips.map(ch => ind + 44 + widest(chipText(ch), 11))); }
    const columns = (headers, rows) => headers.map((h, j) => Math.max(64, 12 + Math.max(widest(h, 11), ...rows.map(r => widest(r[j], 12))), Math.min(240, 12 + Math.max(whole(h, 11), ...rows.map(r => whole(r[j], 12))))));
    const tables = [['Order in each map', ['Map', 'Order', 'Included', 'Kind'], orderRows], ['Reuse of topics', ['Topic', 'Id', 'Maps', 'Used in'], reuseRows]].filter(t => t[2].length);
    const lists = [['Cycles', cycles], ['Not in this outline', unreached], ['Notes', notes], ['Not counted', notDrawn]];
    const tableWidest = Math.max(0, ...tables.map(t => columns(t[1], t[2]).reduce((a, b) => a + b, 0))), listNeed = Math.max(0, ...lists.flatMap(([t, items]) => items.length ? [whole(t, 15), ...items.map(s => widest(s, 11) + 24)] : []));
    const wide = Math.max(need, tableWidest, listNeed);
    add(left, top, captionW, 28, [[caption, left + 8, top + 19]]);
    let y = top + 28;
    if (lines.length) {
        y += 16; add(left, y, Math.max(whole(heading, 15), 1), 19, [[heading, left, y + 15]]); y += 21;
        const how = wrap(HOW, wide, 11); add(left, y, wide, 14 * how.length, how.map((t, k) => [t, left, y + 11 + 14 * k])); y += 14 * how.length + 8;
        for (const l of lines) {
            const ind = 24 * l.depth, bx = left + ind, width = wide - ind, text = lineTitle(l); let h; const texts = [];
            if (!fullRow(l)) { const ls = wrap(text, width - 16, 12); h = 12 + 15 * ls.length; ls.forEach((t, k) => texts.push([t, bx + 8, y + 6 + 12 + 15 * k])); }
            else {
                const idW = l.id ? whole(l.id, 11) + 8 : 0, tl = wrap(text, width - 16 - idW, 13); let cy = y + 8 + 16 * tl.length;
                tl.forEach((t, k) => texts.push([t, bx + 8, y + 8 + 13 + 16 * k]));
                if (l.id) texts.push([l.id, bx + width - 8, y + 8 + 13]);
                const body = wrap(l.body, width - 16, 12); body.forEach((t, k) => texts.push([t, bx + 8, cy + 2 + 12 + 15 * k])); if (body.length) cy += 2 + 15 * body.length;
                if (l.also > 0) { texts.push([`also in ${plural(l.also, 'map', 'maps')}`, bx + 8, cy + 2 + 11]); cy += 2 + 14; }
                for (const ch of l.chips) { const avail = width - 16 - 16, cl = wrap(chipText(ch), avail - 12, 11), cTop = cy + 4; cl.forEach((t, k) => texts.push([t, bx + 8 + 16 + 6, cTop + 4 + 11 + 14 * k])); cy = cTop + 8 + 14 * cl.length; }
                h = cy - y + 8;
            }
            add(bx, y, width, h, texts); y += h + 4;
        }
        y -= 4;
    }
    const section = (title, items) => {
        if (!items.length) return;
        y += 16;
        const wrapped = items.map(l => wrap(l, wide - 24, 11)), h = 15 + 6 + wrapped.reduce((a, w) => a + 14 * w.length + 2, 0), texts = [[title, left, y + 15]];
        let ly = y + 15 + 6; for (const w of wrapped) { w.forEach((l, k) => texts.push([l, left + 12, ly + 11 + 14 * k])); ly += 14 * w.length + 2; }
        add(left, y, wide, h, texts); y += h;
    };
    const table = (title, headers, rows) => {
        y += 16;
        const widths = columns(headers, rows), total = widths.reduce((a, b) => a + b, 0), cx = j => left + widths.slice(0, j).reduce((a, b) => a + b, 0);
        add(left, y, Math.max(whole(title, 15), 1), 19, [[title, left, y + 15]]); y += 21;
        const hl = headers.map((h, j) => wrap(h, widths[j] - 12, 11)), hh = Math.max(24, 12 + 14 * Math.max(...hl.map(l => l.length)));
        add(left, y, total, hh, hl.flatMap((ls, j) => ls.map((l, k) => [l, cx(j) + 6, y + 6 + 11 + 14 * k]))); y += hh;
        for (const r of rows) {
            const ls = r.map((t, j) => wrap(t, widths[j] - 12, 12)), h = Math.max(28, 12 + 15 * Math.max(...ls.map(l => l.length)));
            add(left, y, total, h, ls.flatMap((l, j) => l.map((t, k) => [t, cx(j) + 6, y + 6 + 12 + 15 * k]))); y += h;
        }
    };
    section('Cycles', cycles);
    for (const [t, h, r] of tables) table(t, h, r);
    section('Not in this outline', unreached); section('Notes', notes); section('Not counted', notDrawn);
    return { caption, lines, cycles, orderRows, reuseRows, unreached, notes, notDrawn, expected, wide, dark, noteElements: c.elements.filter(e => e.role === 'note').length, rootTitle: rootKey === undefined ? '' : titleOf.get(rootKey), maps: maps.length, topics: topics.length };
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
test('the worked example of the chapter: the outline, the numbers, the reuse line, the chip and the tables', () => {
    const m = model('topicmap-worked');
    assert.equal(m.caption, '3 topics, 3 maps, 6 includes, 1 cross-reference');
    assert.deepEqual(m.lines.map(l => [l.kind, l.number, l.title, l.also ?? 0]), [['root', '', 'Book', 0], ['map', '1', 'Part one', 0], ['topic', '1.1', 'Alpha', 1], ['topic', '1.2', 'Beta', 0], ['map', '2', 'Part two', 0], ['reuse', '2.1', 'Alpha', 0], ['topic', '2.2', 'Gamma', 0]]);
    assert.deepEqual(m.lines[3].chips, [{ link: 'see also', target: 'Gamma', where: '2.2' }]);
    assert.deepEqual(m.reuseRows, [['Alpha', 'alpha', '2', 'Part one, Part two'], ['Beta', 'beta', '1', 'Part one'], ['Gamma', 'gamma', '1', 'Part two']]);
    assert.deepEqual(m.orderRows.slice(0, 2), [['Book', '1', 'Part one', 'map'], ['', '2', 'Part two', 'map']]);
    checkCase('topicmap-worked');
});
test('the full map: the root by its id, notes, a reuse line for a topic reached in the Help map, two chips', () => {
    const m = checkCase('topicmap-full');
    assert.equal(m.rootTitle, 'Kettle handbook');
    assert.deepEqual(m.lines.filter(l => l.kind === 'reuse').map(l => [l.number, l.title, l.first]), [['2.1', 'Safety notice', '1.1'], ['4', 'Warranty', '3.2']]);
    assert.deepEqual(m.lines.find(l => l.title === 'Fill and boil').chips, [{ link: 'When the kettle is scaled up, see', target: 'Remove limescale', where: '2.2' }]);
    assert.equal(m.notes.length, 5);
});
test('the order numbers decide, equal numbers keep the order written and an unreadable number comes last', () => {
    const m = checkCase('topicmap-order');
    assert.deepEqual(m.lines.slice(1).map(l => l.title), ['Written second', 'Written third', 'Written fourth', 'Written first', 'Written fifth']);
    assert.deepEqual(m.orderRows.map(r => r[1]), ['1', '2', '2', '3', 'not read: later']);
    assert.deepEqual([orderOf(' 7 '), orderOf(0), orderOf(1.5), orderOf('12345'), orderOf('0042')], [7, undefined, undefined, undefined, 42]);
});
test('a topic used in three maps is shown once and then as reuse lines; also in n maps counts the other maps', () => {
    const m = checkCase('topicmap-reuse');
    assert.deepEqual(m.lines.map(l => [l.number, l.kind, l.also ?? 0]), [['', 'root', 0], ['1', 'map', 0], ['1.1', 'topic', 2], ['1.2', 'topic', 1], ['2', 'map', 0], ['2.1', 'reuse', 0], ['3', 'map', 0], ['3.1', 'reuse', 0], ['3.2', 'reuse', 0], ['3.3', 'topic', 0]]);
    assert.deepEqual(m.reuseRows.map(r => r[2]), ['3', '2', '1']);
    checkCase('topicmap-nested');
});
test('a cycle is named, the closing include is a cycle line, and a cycle the root does not reach is found', () => {
    const m = checkCase('topicmap-cycle');
    assert.deepEqual(m.cycles, ['Guide includes Setup includes Options includes Guide']);
    assert.deepEqual(m.lines.map(l => l.kind), ['root', 'map', 'topic', 'map', 'topic', 'cycle']);
    assert.deepEqual(checkCase('topicmap-cycle-self').cycles, ['Loop includes Loop']);
    assert.deepEqual(checkCase('topicmap-cycle-hidden').cycles, ['Map X includes Map Y includes Map X']);
    assert.deepEqual(checkCase('topicmap-root-all-included').cycles, ['First includes Second includes First']);
});
test('the depth limit and the limits of maps and topics', () => {
    const d = checkCase('topicmap-depth-limit');
    assert.deepEqual(d.lines.map(l => l.kind), ['root', 'map', 'map', 'map', 'map', 'map', 'map', 'limit']);
    assert.ok(d.unreached.some(u => u.startsWith('Map Level 7')));
    const maps = checkCase('topicmap-limit-maps'); assert.equal(maps.maps, 30); assert.equal(maps.notDrawn.length, 1);
    const topics = checkCase('topicmap-limit-topics'); assert.equal(topics.topics, 120); assert.equal(topics.notDrawn.length, 1);
});
test('the root: the id ignoring capitals, the first map no other map includes, and the default after a wrong id', () => {
    assert.equal(checkCase('topicmap-root-option').rootTitle, 'Long guide');
    assert.equal(checkCase('topicmap-root-default').rootTitle, 'Whole');
    assert.equal(checkCase('topicmap-root-all-included').rootTitle, 'First');
    assert.equal(checkCase('topicmap-root-wrong').rootTitle, 'Guide');
});
test('chips: the link text, the target and its number; not in this map for a target outside the outline; a topic that is not shown is listed', () => {
    const m = checkCase('topicmap-chips');
    assert.deepEqual(m.lines.find(l => l.title === 'Settings').chips.map(ch => ch.where), ['2.2', '1', '2.3']);
    assert.deepEqual(checkCase('topicmap-target-missing').lines[1].chips, [{ link: 'Also read', target: 'Elsewhere', where: '' }]);
    const u = checkCase('topicmap-xref-unshown'); assert.ok(u.unreached.some(l => l.includes('Cross-references: Next: to Also elsewhere; Up: to Here.')), JSON.stringify(u.unreached));
    assert.ok(checkCase('topicmap-unused').unreached.includes('Topic Forgotten (t-b): Written but never included. Not included by any map.'));
});
test('missing and wrong values, repeats, misplaced parts, nesting and the empty cases draw what the chapter says', () => {
    for (const slug of ['topicmap-single', 'topicmap-empty', 'topicmap-map-empty', 'topicmap-kind', 'topicmap-title-missing', 'topicmap-id-missing', 'topicmap-id-bad', 'topicmap-body-missing', 'topicmap-order-bad', 'topicmap-include-ends', 'topicmap-xref-ends',
        'topicmap-xref-link-missing', 'topicmap-duplicate', 'topicmap-misplaced', 'topicmap-notes', 'topicmap-outside', 'topicmap-long', 'topicmap-large', 'topicmap-dark']) checkCase(slug);
    assert.equal(model('topicmap-single').caption, '1 topic, 1 map, 1 include, 0 cross-references');
    assert.equal(model('topicmap-empty').caption, '0 topics, 0 maps, 0 includes, 0 cross-references');
    assert.deepEqual(model('topicmap-title-missing').lines.map(l => l.title), ['Map 1', 'First', 'Topic 2']);
    assert.deepEqual(model('topicmap-id-bad').reuseRows.map(r => r[1]), ['not read: two words', 'GUIDE']);
    assert.equal(model('topicmap-kind').notDrawn.length, 4);
    assert.equal(model('topicmap-duplicate').notDrawn.length, 1);
});
test('nothing is converted, published or run: the only fixed words are the headings, the sentence on how the numbers were computed and the labels', () => {
    const m = model('topicmap-full'), scene = load('topicmap-full'), all = items(scene).flatMap(i => textsOf(i).map(r => r.text)).join(' ');
    assert.ok(!/\b(DITA|publish\w*|XSL|certified|graded|best|worst)\b/i.test(all.replace(HOW, '')), 'the picture says none of these words');
    assert.ok(m.expected.length > 10);
});
