import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';

// Recomputes the worked example and other cases of standard/presentation/rendering-bim-requirements.md. The model is written from the chapter, not from the code or from the shared module: it reads the specifications, the
// facets and the results of a case, decides what is drawn and what is written under the picture (sections 1 and 3), lays out the caption, the blocks (section 4), the results table (section 5) and the lists (section 7),
// and then looks for every item of the model (its bounds, its texts with their positions) in the committed scene of the case, and for nothing else.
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
const VERSIONS = ['IFC2X3', 'IFC4', 'IFC4X3'], SIDES = ['applicability', 'requirement'], TYPES = ['entity', 'attribute', 'classification', 'property', 'material', 'partof'], CARDS = ['required', 'optional', 'prohibited'];
const TYPE_WORD = {entity: 'Entity', attribute: 'Attribute', classification: 'Classification', property: 'Property', material: 'Material', partof: 'Part of'};
const PARAMS = {entity: [['name', 1], ['predefined_type', 0]], attribute: [['name', 1], ['value', 0]], classification: [['value', 1], ['system', 0]], property: [['property_set', 1], ['name', 1], ['value', 0], ['data_type', 0]], material: [['value', 0]], partof: [['entity', 1], ['relation', 0]]};
const ALL_PARAMS = ['name', 'value', 'predefined_type', 'system', 'property_set', 'data_type', 'entity', 'relation'];
const MAX_SPECS = 20, MAX_FACETS = 12, MAX_RESULTS = 60;
const same = s => String(s).trim().toLowerCase().replace(/\s+/g, ' ');
const clean = v => typeof v === 'string' ? v.trim() : typeof v === 'number' ? String(v) : '';
const label = k => k.replace(/_/g, ' ');
export function model(slug) {
    const c = cases.find(x => x.slug === slug), dark = c.view?.style?.theme === 'night';
    const x = e => e.def?.metadata?.x_ids ?? {};
    const specsIn = c.elements.filter(e => e.role === 'container'), objs = c.elements.filter(e => e.role === 'object'), notesIn = c.elements.filter(e => e.role === 'note');
    const idOf = m => m.id.replace(/^conf::/, '');
    // Section 1: what each object is. The first specification that lists an object holds it.
    const holder = new Map(); for (const s of specsIn) for (const m of s.def?.members ?? []) if (objs.some(o => o.id === idOf(m)) && !holder.has(idOf(m))) holder.set(idOf(m), s.id);
    const describe = o => { const v = x(o), parts = [clean(o.title), clean(v.kind) && `kind ${clean(v.kind)}`, ...['side', 'facet_type', ...ALL_PARAMS, 'cardinality', 'spec', 'checker', 'checked', 'failed'].filter(k => clean(v[k])).map(k => `${label(k)} ${clean(v[k])}`), clean(v.note) && `note ${clean(v.note)}`].filter(Boolean); return parts.join(', ') || 'Untitled'; };
    const notDrawn = [], notes = [], facetObjs = new Set(), resultObjs = [];
    for (const o of objs) {
        const kind = clean(x(o).kind), inside = holder.has(o.id);
        if (inside) { if (kind === 'facet') facetObjs.add(o.id); else if (kind === 'result') notDrawn.push(`Inside a specification, not read as a result: ${describe(o)}`); else if (kind === '') notDrawn.push(`No kind written: ${describe(o)}`); else notDrawn.push(`Kind not read: ${describe(o)}`); }
        else if (kind === 'facet') notDrawn.push(`Outside every specification, not read as a facet: ${describe(o)}`);
        else if (kind === 'result') resultObjs.push(o);
        else if (kind === '') notDrawn.push(`No kind written: ${describe(o)}`);
        else notDrawn.push(`Kind not read: ${describe(o)}`);
    }
    // Section 1 and 3: the specifications and their facets.
    const drawn = [], titles = new Map(), identifiers = new Set(); let count = 0;
    for (const s of specsIn) {
        const title = clean(s.title), v = x(s), note = clean(v.note), held = (s.def?.members ?? []).map(idOf).filter(id => holder.get(id) === s.id);
        const leftOut = why => { notDrawn.push(why + (note ? `: ${note}` : '') + (clean(v.description) ? `. Description: ${clean(v.description)}` : '')); for (const id of held) notDrawn.push(`In the specification left out: ${describe(objs.find(o => o.id === id))}`); };
        if (!title) { leftOut('A specification with no title'); continue; }
        if (titles.has(same(title))) { leftOut(`Specification left out (same title as another): ${title}`); continue; }
        if (count >= MAX_SPECS) { leftOut(`Specification beyond the ${MAX_SPECS} drawn, left out: ${title}`); continue; }
        count++; titles.set(same(title), title);
        const version = clean(v.ifc_version); if (clean(v.identifier)) identifiers.add(same(clean(v.identifier)));
        if (note) notes.push(`${title}: ${note}`);
        const sides = {applicability: [], requirement: []}, facetNotes = [];
        for (const id of held) {
            const o = objs.find(q => q.id === id); if (!facetObjs.has(id)) continue;
            const f = x(o), side = clean(f.side), type = clean(f.facet_type);
            if (!SIDES.includes(side) || !TYPES.includes(type)) { notDrawn.push(`Facet not placed (side or type not read): ${describe(o)}`); continue; }
            const word = TYPE_WORD[type], pairs = [];
            for (const [k, required] of PARAMS[type]) { const t = clean(f[k]); if (t) pairs.push([label(k), t]); else if (required) pairs.push([label(k), 'not written']); }
            for (const k of ALL_PARAMS) if (clean(f[k]) && !PARAMS[type].some(([n]) => n === k)) notDrawn.push(`Parameter not used by a ${word} facet, not drawn: ${label(k)} ${clean(f[k])} (${title})`);
            const card = clean(f.cardinality); let head = word, stripe = 'applicability';
            if (side === 'applicability') { if (card) notDrawn.push(`Cardinality not drawn on an applicability facet: ${card} (${title}, ${word})`); }
            else if (!card) { head += ' (cardinality not written)'; stripe = 'unread'; }
            else if (!CARDS.includes(card)) { head += ` (cardinality not read: ${card})`; stripe = 'unread'; }
            else { head += ` (${card})`; stripe = card; }
            if (sides[side].length >= MAX_FACETS) { notDrawn.push(`Facet beyond the ${MAX_FACETS} drawn on the ${side} side of ${title}, not drawn: ${describe(o)}`); continue; }
            sides[side].push({head, title: clean(o.title), pairs, stripe});
            if (clean(f.note)) facetNotes.push(`${title}, ${[word, pairs[0]?.[1]].filter(Boolean).join(' ')}: ${clean(f.note)}`);
        }
        notes.push(...facetNotes);
        drawn.push({id: s.id, title, version, versionRead: VERSIONS.includes(version), identifier: clean(v.identifier), description: clean(v.description), app: sides.applicability, req: sides.requirement, results: 0});
    }
    // Section 3: the results.
    const rows = []; let seen = 0;
    for (const o of resultObjs) {
        const v = x(o), sw = clean(v.spec), cw = clean(v.checked), fw = clean(v.failed), checker = clean(v.checker), rnote = clean(v.note), spec = sw ? titles.get(same(sw)) : undefined;
        const desc = `${sw || 'no specification'}, ${clean(o.title) || 'no label'}, checked ${cw || 'not written'}, failed ${fw || 'not written'}${rnote ? ': ' + rnote : ''}`;
        const ch = /^\d+$/.test(cw) ? Number(cw) : undefined, fa = /^\d+$/.test(fw) ? Number(fw) : undefined;
        const bad = !spec || ch === undefined || fa === undefined || fa > ch;
        if (!bad && ++seen > MAX_RESULTS) { notDrawn.push(`Result beyond the ${MAX_RESULTS} drawn, left out: ${desc}`); continue; }
        if (bad) { notDrawn.push(`Result left out: ${desc}`); continue; }
        rows.push([spec, clean(o.title), checker || 'not written', String(ch), String(fa), String(ch - fa)]);
        drawn.find(d => same(d.title) === same(spec)).results++;
        if (rnote) notes.push(`${spec}, result${clean(o.title) ? ' ' + clean(o.title) : ''}: ${rnote}`);
    }
    const facets = drawn.reduce((n, s) => n + s.app.length + s.req.length, 0);
    const caption = `${plural(drawn.length, 'specification', 'specifications')}, ${plural(facets, 'facet', 'facets')}, ${plural(rows.length, 'result', 'results')}`;
    // Sections 4, 5 and 7: the layout. Every item is {bounds, texts: [[text, x, y]]}.
    const left = 32, expected = [], add = (px, py, width, height, texts) => expected.push({bounds: {x: px, y: py, width, height}, texts});
    const captionW = whole(caption, 13) + 16; add(left, 64, captionW, 28, [[caption, left + 8, 64 + 19]]);
    let y = 64 + 28, blockWidth = 0, colWidth = 0, tableColumns = [];
    const metaOf = s => ['IFC version ' + (s.version ? s.version + (s.versionRead ? '' : ' (not read)') : 'not written'), ...(s.identifier ? ['identifier ' + s.identifier] : [])].join(', ');
    if (drawn.length) {
        y += 16;
        const all = drawn.flatMap(s => [...s.app, ...s.req]);
        const colW = Math.max(260, 18 + Math.max(0, ...all.flatMap(f => [widest(f.head, 12), widest(f.title, 12), ...f.pairs.map(([l, v]) => widest(`${l}: ${v}`, 11))])), 12 + Math.max(widest('Applicability', 12), widest('Requirements', 12)));
        const blockW = Math.max(36 + 2 * colW, 24 + Math.max(...drawn.flatMap(s => [widest(s.title, 13), widest(metaOf(s), 11), widest(s.description, 11)]))), textW = colW - 18;
        blockWidth = blockW; colWidth = colW;
        for (const s of drawn) {
            const by = y, tl = wrap(s.title, blockW - 24, 13), ml = wrap(metaOf(s), blockW - 24, 11), dl = wrap(s.description, blockW - 24, 11);
            const hh = 12 + 17 * tl.length + 4 + 14 * ml.length + (dl.length ? 2 + 14 * dl.length : 0), metaY = by + 6 + 17 * tl.length + 4;
            const cards = list => list.map(f => { const h = wrap(f.head, textW, 12), t = wrap(f.title, textW, 12), p = f.pairs.flatMap(([l, v]) => wrap(`${l}: ${v}`, textW, 11)); return {h, t, p, height: 12 + 15 * (h.length + t.length) + (p.length ? 4 + 14 * p.length : 0)}; });
            const L = cards(s.app), R = cards(s.req), colH = cs => cs.length ? cs.reduce((a, d) => a + d.height, 0) + 8 * (cs.length - 1) : 14;
            const yh = by + hh + 12, yc = yh + 22 + 8, yEnd = yc + Math.max(colH(L), colH(R)), bh = (s.results ? yEnd + 12 : yEnd + 8 + 14 + 12) - by;
            add(left, by, blockW, bh, [...tl.map((l, k) => [l, left + 12, by + 6 + 13 + 17 * k]), ...ml.map((l, k) => [l, left + 12, metaY + 11 + 14 * k]), ...dl.map((l, k) => [l, left + 12, metaY + 14 * ml.length + 2 + 11 + 14 * k])]);
            [['Applicability', left + 12, L], ['Requirements', left + 24 + colW, R]].forEach(([name, cx, cs]) => {
                add(cx, yh, colW, 22, [[name, cx + 6, yh + 15]]);
                if (!cs.length) { add(cx, yc, colW, 14, [['No facet written', cx + 6, yc + 11]]); return; }
                let cy = yc;
                for (const d of cs) {
                    const py = cy + 6 + 15 * (d.h.length + d.t.length) + 4;
                    add(cx, cy, colW, d.height, [...d.h.map((l, k) => [l, cx + 12, cy + 6 + 12 + 15 * k]), ...d.t.map((l, k) => [l, cx + 12, cy + 6 + 12 + 15 * (d.h.length + k)]), ...d.p.map((l, k) => [l, cx + 12, py + 11 + 14 * k])]);
                    cy += d.height + 8;
                }
            });
            if (!s.results) add(left + 12, yEnd + 8, blockW - 24, 14, [['No result written for this specification', left + 12, yEnd + 8 + 11]]);
            y = by + bh + 16;
        }
        y -= 16;
    }
    let tableWidth = 0;
    if (drawn.length || rows.length) {
        y += 16;
        const statement = 'Result supplied; not checked here. Passed is checked minus failed.';
        add(left, y, Math.max(whole('Results', 15), 1), 19, [['Results', left, y + 15]]); y += 21;
        add(left, y, whole(statement, 11), 14, [[statement, left, y + 11]]); y += 20;
        if (rows.length) {
            const headers = ['Specification', 'Result', 'Checker', 'Checked', 'Failed', 'Passed'];
            const widths = headers.map((h, j) => Math.max(64, 12 + Math.max(widest(h, 11), ...rows.map(r => widest(r[j], 12))), Math.min(240, 12 + Math.max(whole(h, 11), ...rows.map(r => whole(r[j], 12)))))), total = widths.reduce((a, b) => a + b, 0), cx = j => left + widths.slice(0, j).reduce((a, b) => a + b, 0);
            tableWidth = total; tableColumns = widths;
            const hl = headers.map((h, j) => wrap(h, widths[j] - 12, 11)), hh = Math.max(24, 12 + 14 * Math.max(...hl.map(l => l.length)));
            add(left, y, total, hh, hl.flatMap((ls, j) => ls.map((l, k) => [l, cx(j) + 6, y + 6 + 11 + 14 * k]))); y += hh;
            for (const r of rows) {
                const ls = r.map((t, j) => wrap(t, widths[j] - 12, 12)), h = Math.max(28, 12 + 15 * Math.max(...ls.map(l => l.length)));
                add(left, y, total, h, ls.flatMap((l, j) => l.map((t, k) => [t, cx(j) + 6, y + 6 + 12 + 15 * k]))); y += h;
            }
        } else y -= 6;
    }
    const wide = Math.max(blockWidth, tableWidth, captionW, 360);
    const section = (title, lines) => {
        if (!lines.length) return;
        y += 16;
        const wrapped = lines.map(l => wrap(l, wide - 24, 11)), h = 15 + 6 + wrapped.reduce((a, w) => a + 14 * w.length + 2, 0), texts = [[title, left, y + 15]];
        let ly = y + 15 + 6; for (const w of wrapped) { w.forEach((l, k) => texts.push([l, left + 12, ly + 11 + 14 * k])); ly += 14 * w.length + 2; }
        add(left, y, wide, h, texts); y += h;
    };
    section('Notes', notes); section('Not drawn', notDrawn);
    return {colWidth, tableColumns, blockWidth, caption, drawn, rows, notes, notDrawn, expected, wide, dark, noteElements: notesIn.length, facets, results: rows.length, specs: drawn.length};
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
test('the worked example of the chapter: two specifications, five facets, two results and the passed counts', () => {
    const m = model('ids-worked');
    assert.equal(m.caption, '2 specifications, 5 facets, 2 results');
    assert.deepEqual(m.rows, [['Walls are classified', 'Model v3', 'Solibri', '148', '12', '136'], ['Walls are classified', 'Model v2', 'Own script', '140', '31', '109']]);
    assert.deepEqual(m.drawn.map(s => [s.title, s.app.length, s.req.length, s.results]), [['Walls are classified', 1, 2, 2], ['Doors have a name', 1, 1, 0]]);
    assert.deepEqual(m.drawn[0].req.map(f => f.head), ['Classification (required)', 'Property (required)']);
    checkCase('ids-worked');
});
test('the full set: four specifications, every facet type and cardinality, four results and a specification with no result', () => {
    const m = model('ids-full');
    assert.equal(m.caption, '4 specifications, 13 facets, 4 results');
    assert.deepEqual(m.rows.map(r => r[5]), ['109', '136', '36', '49']);
    assert.deepEqual(m.drawn.map(s => s.results), [2, 1, 1, 0]);
    assert.equal(m.notes.length, 4);
    checkCase('ids-full');
});
test('results are never added together and failed equal to checked passes none', () => {
    const t = model('ids-two-results'); assert.deepEqual(t.rows.map(r => r[5]), ['90', '120', '0']); assert.equal(t.rows.length, 3);
    const z = model('ids-zero'); assert.deepEqual(z.rows.map(r => r[5]), ['0', '0', '1234560']);
    checkCase('ids-two-results'); checkCase('ids-zero');
});
test('the limits: twenty specifications, twelve facets on a side and sixty results are drawn, the rest is written under the table', () => {
    const s = model('ids-limit-specs'); assert.equal(s.specs, 20); assert.ok(s.notDrawn.some(l => l.startsWith('Specification beyond the 20 drawn, left out: Specification 21'))); assert.ok(s.notDrawn.some(l => l.startsWith('Result left out: Specification 21')));
    const f = model('ids-limit-facets'); assert.equal(f.drawn[0].app.length, 12); assert.ok(f.notDrawn.some(l => l.startsWith('Facet beyond the 12 drawn on the applicability side of Many applicability facets')));
    const r = model('ids-limit-results'); assert.equal(r.results, 60); assert.ok(r.notDrawn.some(l => l.startsWith('Result beyond the 60 drawn, left out')));
    for (const slug of ['ids-limit-specs', 'ids-limit-facets', 'ids-limit-results']) checkCase(slug);
});
test('wrong and missing values are drawn as the chapter says and what is not read is written under the table', () => {
    assert.deepEqual(model('ids-version-wrong').drawn.map(s => s.versionRead), [false, false]);
    assert.ok(model('ids-param-missing').drawn[0].app[0].pairs.some(p => p[1] === 'not written'));
    assert.equal(model('ids-result-counts').rows.length, 1); assert.equal(model('ids-result-counts').notDrawn.length, 5);
    assert.equal(model('ids-result-spec').rows.length, 1); assert.equal(model('ids-result-spec').notDrawn.length, 2);
    assert.deepEqual(model('ids-cardinality-missing').drawn[0].req.map(f => f.head), ['Attribute (cardinality not written)', 'Attribute (cardinality not read: mandatory)']);
    assert.equal(model('ids-spec-duplicate').specs, 1); assert.equal(model('ids-spec-title-missing').specs, 1);
    assert.equal(model('ids-kind-missing').notDrawn.length, 2);
    assert.equal(model('ids-outside-facet').notDrawn.length, 2);
});
test('every other case draws what the chapter says: empty, versions, cardinalities, parameters, notes, wrapping, nesting, large and dark', () => {
    for (const slug of ['ids-empty', 'ids-one-spec', 'ids-versions', 'ids-no-result', 'ids-cardinality', 'ids-params', 'ids-facet-title', 'ids-notes', 'ids-long', 'ids-notes-element', 'ids-kind-spec', 'ids-kind-facet', 'ids-kind-result', 'ids-kind-missing',
        'ids-spec-title-missing', 'ids-spec-duplicate', 'ids-version-missing', 'ids-version-wrong', 'ids-identifier-duplicate', 'ids-no-applicability', 'ids-side-missing', 'ids-type-wrong', 'ids-param-missing', 'ids-param-unused', 'ids-cardinality-missing',
        'ids-cardinality-applicability', 'ids-result-spec', 'ids-result-counts', 'ids-result-checker', 'ids-outside-spec', 'ids-outside-facet', 'ids-grid', 'ids-dark']) checkCase(slug);
});
test('every case of the set is covered by this model', () => {
    const slugs = cases.filter(c => c.slug.startsWith('ids-')).map(c => c.slug);
    assert.equal(slugs.length, 40);
    for (const slug of slugs) assert.ok(model(slug).expected.length > 0, slug);
});
