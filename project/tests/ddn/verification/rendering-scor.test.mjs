import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';

// Recomputes the worked example and other cases of standard/presentation/rendering-scor-map.md. The model is written from the chapter, not from the code or from the shared module: it reads the authored data of
// the case (which category element holds which sub-process or measure, which are left out), counts, sizes the chips, the seven boxes, the chain, the bands, the arrows and the measures table (sections 3 to 7), places
// every one, then looks for the item, the text and the fill of the model in the committed scene of the case. The inputs are the conformance cases themselves (tooling/website/conformance-cases.mjs).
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
const fold = t => t.trim().toLowerCase().replace(/\s+/g, ' ');
// Section 2: a number is written rounded to two decimals, a half up, without trailing zeros.
const written = x => String(Math.floor(x * 100 + .5 + 1e-9) / 100);
const isNumber = t => /^-?\d+(\.\d+)?$/.test(t);
const WORDS = ['orchestrate', 'plan', 'order', 'source', 'transform', 'fulfill', 'return'], LABEL = w => w[0].toUpperCase() + w.slice(1);
const str = v => v === undefined || v === null ? '' : String(v).trim();
export function model(slug) {
    const c = cases.find(x => x.slug === slug), dark = c.view?.style?.theme === 'night', byId = new Map(c.elements.map(e => [e.id, e]));
    const x = e => e.def?.metadata?.x_scor ?? {};
    const memberIds = e => (e.def?.members ?? []).map(m => m.id.replace('conf::', ''));
    const containers = c.elements.filter(e => e.role === 'container'), objects = c.elements.filter(e => e.role === 'object');
    // Section 1: what is read. A container listed by a container, an object listed by an object, and an object listed by no container are not read.
    const insideCategory = new Set(containers.flatMap(memberIds).filter(id => byId.get(id)?.role === 'container'));
    const insideObject = new Set(objects.flatMap(memberIds));
    const held = new Map(); for (const k of containers) for (const id of memberIds(k)) if (byId.get(id)?.role === 'object' && !held.has(id) && !insideObject.has(id)) held.set(id, k.id);
    const placed = new Map();
    for (const k of containers) {
        if (insideCategory.has(k.id)) continue;
        const kind = str(x(k).kind), word = fold(str(x(k).category));
        if ((kind && kind !== 'category') || !WORDS.includes(word) || placed.has(word)) continue;
        placed.set(word, k);
    }
    const cats = WORDS.map(w => {
        const k = placed.get(w), label = LABEL(w);
        if (!k) return {id: w, label, written: false, title: '', processes: [], measures: []};
        const processes = [], measures = [];
        for (const id of memberIds(k)) {
            const o = byId.get(id); if (!o || held.get(id) !== k.id) continue;
            const kind = str(x(o).kind), name = str(o.title);
            if (kind === '' || kind === 'process') { if (name) processes.push({name, owner: str(x(o).owner), link: str(x(o).link), note: str(x(o).note)}); }
            else if (kind === 'measure' && name) {
                const unit = str(x(o).unit), tail = unit ? ' ' + unit : '', v = str(x(o).value), t = str(x(o).target);
                measures.push({name, note: str(x(o).note), valueText: v === '' ? 'no value written' : isNumber(v) ? written(Number(v)) + tail : 'not read: ' + v, targetText: t === '' ? '' : isNumber(t) ? written(Number(t)) + tail : 'not read: ' + t});
            }
        }
        const title = str(k.title);
        return {id: w, label, written: true, title: fold(title) === fold(label) ? '' : title, processes, measures, note: str(x(k).note)};
    });
    const used = cats.filter(k => k.processes.length + k.measures.length > 0).length, nProc = cats.reduce((a, k) => a + k.processes.length, 0), nMeas = cats.reduce((a, k) => a + k.measures.length, 0);
    const caption = `${plural(used, 'category', 'categories')} used, ${plural(nProc, 'sub-process', 'sub-processes')}, ${plural(nMeas, 'measure', 'measures')}`;
    const counts = k => k.written ? `${plural(k.processes.length, 'sub-process', 'sub-processes')}, ${plural(k.measures.length, 'measure', 'measures')}` : 'not written';
    // Section 3: the chips and their one width.
    const text = p => ({name: p.name, owner: p.owner ? 'Owner: ' + p.owner : '', link: p.link ? 'Link: ' + p.link : ''});
    const chipW = Math.max(140, 12 + Math.max(0, ...cats.flatMap(k => k.processes).map(p => { const t = text(p); return Math.max(widest(t.name, 12), widest(t.owner, 11), widest(t.link, 11)); })));
    const blockW = chipW + 24, chainW = 4 * blockW + 3 * 36, captionW = whole(caption, 13) + 16;
    // Section 4: one box.
    const box = (k, chain) => {
        const boxW = chain ? blockW : chainW, inner = boxW - 24, titleLines = k.title ? wrap(k.title, inner, 12) : [], countLines = wrap(counts(k), inner, 11), headerH = 12 + 17 + 15 * titleLines.length + 14 * countLines.length;
        const chips = k.processes.map(p => { const t = text(p), n = wrap(t.name, chipW - 12, 12), o = t.owner ? wrap(t.owner, chipW - 12, 11) : [], l = t.link ? wrap(t.link, chipW - 12, 11) : []; return {p, n, o, l, h: Math.max(32, 12 + 15 * n.length + 14 * (o.length + l.length))}; });
        const per = chain ? 1 : Math.max(1, Math.floor((inner + 8) / (chipW + 8))), groups = []; for (let i = 0; i < chips.length; i += per) groups.push(chips.slice(i, i + per));
        const rowHs = groups.map(g => Math.max(...g.map(q => q.h))), chipsH = groups.length ? 8 + rowHs.reduce((a, b) => a + b, 0) + 8 * (groups.length - 1) : 0;
        return {k, boxW, titleLines, countLines, headerH, groups, per, rowHs, height: headerH + chipsH + 12};
    };
    const get = id => cats.find(k => k.id === id);
    const chain = ['order', 'source', 'transform', 'fulfill'].map(id => box(get(id), true)), chainH = Math.max(...chain.map(b => b.height));
    const bands = {orchestrate: box(get('orchestrate'), false), plan: box(get('plan'), false), return: box(get('return'), false)};
    // Section 5: the places.
    const yO = 108, yP = yO + bands.orchestrate.height + 16, yC = yP + bands.plan.height + 16, yR = yC + chainH + 32, yAfter = yR + bands.return.height;
    const places = [{b: bands.orchestrate, x: 32, y: yO, h: bands.orchestrate.height}, {b: bands.plan, x: 32, y: yP, h: bands.plan.height}, ...chain.map((b, i) => ({b, x: 32 + i * (blockW + 36), y: yC, h: chainH})), {b: bands.return, x: 32, y: yR, h: bands.return.height}];
    const arrows = [0, 1, 2].map(i => ({x: 32 + i * (blockW + 36) + blockW + 6, y: yC + chainH / 2 - 5, w: 36 - 12, h: 10}));
    arrows.push({x: 32 + 6, y: yC + chainH + 16 - 5, w: chainW - 12, h: 10, back: true});
    // Section 6: the measures table.
    const rows = cats.flatMap(k => k.measures.map(m => ({k, m}))), wide0 = Math.max(chainW, captionW, 360);
    let table = null;
    if (rows.length) {
        const intro = 'Value and target are written side by side as the author wrote them. Nothing is compared.', introLines = wrap(intro, wide0 - 24, 11), headH = 15 + 6 + 14 * introLines.length, y0 = yAfter + 16, yHead = y0 + headH + 6;
        const heads = ['Category', 'Measure', 'Value', 'Target'], cell = r => [r.k.label, r.m.name, r.m.valueText, r.m.targetText];
        const colW = heads.map((h, i) => Math.max(96, 12 + Math.max(widest(h, 11), ...rows.map(r => widest(cell(r)[i], 12))))), tableW = colW.reduce((a, b) => a + b, 0), colX = i => 32 + colW.slice(0, i).reduce((a, b) => a + b, 0);
        let y = yHead + 28; const items = [];
        rows.forEach(r => { const texts = cell(r), lines = texts.map((t, i) => wrap(t, colW[i] - 12, 12)), h = Math.max(28, 12 + 15 * Math.max(1, ...lines.map(l => l.length))); items.push({r, y, h, lines}); y += h; });
        table = {y0, headH, yHead, heads, colW, tableW, colX, items, intro, introLines, end: y};
    }
    return {caption, cats, chipW, blockW, chainW, captionW, places, arrows, chain, chainH, bands, table, dark, rows, wide0, yAfter, counts};
}
const near = (a, b) => Math.abs(a - b) < .6;
const items = scene => scene.items.slice(1);
const textsOf = item => item.primitives.filter(p => p.kind === 'text').flatMap(p => p.runs);
const itemAt = (scene, x, y, w, h) => items(scene).find(i => near(i.bounds.x, x) && near(i.bounds.y, y) && near(i.bounds.width, w) && near(i.bounds.height, h));
const lineKey = r => [r.text, r.x, r.y].map(v => typeof v === 'number' ? Math.round(v * 10) / 10 : v).join('|');
function checkCase(slug) {
    const m = model(slug), scene = load(slug);
    assert.ok(items(scene).some(i => textsOf(i).some(r => r.text === m.caption)), `${slug}: caption ${m.caption}`);
    for (const {b, x, y, h} of m.places) {
        const k = b.k, item = itemAt(scene, x, y, b.boxW, h);
        assert.ok(item, `${slug}: the box of ${k.label}`);
        const want = [[k.label, x + 12, y + 25], ...b.titleLines.map((l, i) => [l, x + 12, y + 41 + 15 * i]), ...b.countLines.map((l, i) => [l, x + 12, y + 40 + 15 * b.titleLines.length + 14 * i])].map(([t, tx, ty]) => lineKey({text: t, x: tx, y: ty}));
        assert.deepEqual(textsOf(item).map(lineKey), want, `${slug}: the lines of the header of ${k.label}`);
        // The chips.
        let gy = y + b.headerH + 8;
        b.groups.forEach(g => {
            g.forEach((q, i) => {
                const cx = x + 12 + i * (m.chipW + 8), chip = itemAt(scene, cx, gy, m.chipW, q.h);
                assert.ok(chip, `${slug}: the chip ${q.p.name} of ${k.label}`);
                const lines = [...q.n.map((l, j) => [l, cx + 6, gy + 6 + 12 + 15 * j]), ...[...q.o, ...q.l].map((l, j) => [l, cx + 6, gy + 6 + 15 * q.n.length + 11 + 14 * j])].map(([t, tx, ty]) => lineKey({text: t, x: tx, y: ty}));
                assert.deepEqual(textsOf(chip).map(lineKey), lines, `${slug}: the lines of the chip ${q.p.name}`);
                const fill = chip.primitives.find(p => p.kind === 'path' && p.paint?.fill)?.paint.fill;
                assert.equal(fill, m.dark ? '#0a243c' : '#c8e0f2', `${slug}: the fill of a chip`);
            });
            gy += b.rowHs[b.groups.indexOf(g)] + 8;
        });
    }
    for (const a of m.arrows) assert.ok(itemAt(scene, a.x, a.y, a.w, a.h), `${slug}: an arrow at ${a.x}, ${a.y}`);
    if (!m.table) return;
    const {table: t} = m;
    const head = itemAt(scene, 32, t.yHead, t.tableW, 28);
    assert.ok(head, `${slug}: the heading row of the measures table`);
    assert.deepEqual(textsOf(head).map(lineKey), t.heads.map((h, i) => lineKey({text: h, x: t.colX(i) + 6, y: t.yHead + 18})), `${slug}: the column headings`);
    assert.ok(itemAt(scene, 32, t.y0, m.wide0, t.headH), `${slug}: the heading of the measures`);
    for (const {r, y, h, lines} of t.items) {
        const item = itemAt(scene, 32, y, t.tableW, h);
        assert.ok(item, `${slug}: the row of ${r.m.name}`);
        const want = lines.flatMap((ls, i) => ls.map((l, j) => lineKey({text: l, x: t.colX(i) + 6, y: y + 6 + 12 + 15 * j})));
        assert.deepEqual(textsOf(item).map(lineKey), want, `${slug}: the cells of ${r.m.name}`);
    }
}
const ALL = () => cases.filter(c => c.slug.startsWith('scor-')).map(c => c.slug);
test('the worked example of the chapter: four categories used, four sub-processes, two measures, one rule for each number', () => {
    const m = model('scor-worked');
    assert.equal(m.caption, '4 categories used, 4 sub-processes, 2 measures');
    assert.deepEqual(m.cats.map(k => [k.label, m.counts(k)]), [['Orchestrate', 'not written'], ['Plan', '1 sub-process, 0 measures'], ['Order', '1 sub-process, 0 measures'], ['Source', '2 sub-processes, 1 measure'], ['Transform', 'not written'], ['Fulfill', '0 sub-processes, 1 measure'], ['Return', 'not written']]);
    assert.deepEqual(m.rows.map(r => [r.k.label, r.m.name, r.m.valueText, r.m.targetText]), [['Source', 'Supplier lead time', '12 days', '10 days'], ['Fulfill', 'Delivered on the promised day', '93.46 %', '95 %']]);
    // The numbers of the chapter (section 8): the chip width, the box, the chain and the positions.
    assert.equal(Math.ceil(estimate('wiki/source/stocked', 11)), 139); assert.equal(m.chipW, 151); assert.equal(m.blockW, 175); assert.equal(m.chainW, 808);
    assert.equal(whole(m.caption, 13), 368); assert.equal(m.captionW, 384);
    assert.deepEqual(m.places.map(p => [p.b.k.label, p.x, p.y, p.b.boxW, p.h]), [['Orchestrate', 32, 108, 808, 55], ['Plan', 32, 179, 808, 132], ['Order', 32, 327, 175, 195], ['Source', 243, 327, 175, 195], ['Transform', 454, 327, 175, 195], ['Fulfill', 665, 327, 175, 195], ['Return', 32, 554, 808, 55]]);
    assert.deepEqual(m.places[1].b.groups[0][0].l, ['Link:', 'wiki/plan/demand']); assert.deepEqual(m.places[3].b.groups.map(g => g[0].h), [69, 41]); assert.equal(m.yAfter, 609);
    assert.deepEqual(m.arrows.map(a => [a.x, a.y, a.w, a.h]), [[213, 419.5, 24, 10], [424, 419.5, 24, 10], [635, 419.5, 24, 10], [38, 533, 796, 10]]);
    assert.deepEqual([m.table.y0, m.table.headH, m.table.yHead, m.table.colW, m.table.tableW, m.table.end], [625, 35, 666, [96, 96, 96, 96], 384, 808]);
    assert.deepEqual(m.table.items.map(i => [i.y, i.h, i.lines]), [[694, 42, [['Source'], ['Supplier', 'lead time'], ['12 days'], ['10 days']]], [736, 72, [['Fulfill'], ['Delivered', 'on the', 'promised', 'day'], ['93.46 %'], ['95 %']]]]);
    // One chip in place: the chip of Demand plan and the lines of its text, found in the committed scene.
    const chip = itemAt(load('scor-worked'), 44, 230, 151, 69);
    assert.ok(chip, 'the chip of Demand plan'); assert.deepEqual(textsOf(chip).map(lineKey), ['Demand plan|50|248', 'Owner: Ana Reyes|50|262', 'Link:|50|276', 'wiki/plan/demand|50|290']);
    checkCase('scor-worked');
});
test('the full map: seven categories, sixteen sub-processes, seven measures, the chain and the bands', () => {
    const m = model('scor-full');
    assert.equal(m.caption, '7 categories used, 16 sub-processes, 7 measures');
    assert.ok(m.bands.orchestrate.titleLines.length >= 1, 'a title on a band is drawn under the label');
    checkCase('scor-full');
});
test('every case draws what the chapter says: bands, chain, single, titles, notes, long text, errors, the large case and the dark theme', () => {
    for (const slug of ALL()) checkCase(slug);
    assert.equal(ALL().length, cases.filter(c => c.slug.startsWith('scor-')).length);
});
test('measures: a unit follows the value and the target, a number is written to two decimals, nothing is compared', () => {
    const m = model('scor-measures'), cell = name => m.rows.find(r => r.m.name === name).m;
    assert.deepEqual([cell('Forecast error').valueText, cell('Forecast error').targetText], ['98.46 %', '100 %']);
    assert.deepEqual([cell('Stock cover').valueText, cell('Stock cover').targetText], ['12.5 days', '']);
    assert.deepEqual([cell('Open plan changes').valueText, cell('Open plan changes').targetText], ['0', '3']);
    assert.deepEqual([cell('Margin on deliveries').valueText, cell('Margin on deliveries').targetText], ['-4.2 USD per order', '-1 USD per order']);
    assert.deepEqual([cell('Orders delivered').valueText, cell('Orders delivered').targetText], ['7', '7']);
    assert.equal(cell('Delivery cost').valueText, '1234567.89 EUR');
    const scene = load('scor-measures'), all = items(scene).flatMap(textsOf).map(r => r.text).join(' ');
    assert.ok(!/met|missed|above|below|ahead|behind|difference|variance|achieved|over target|under target/i.test(all), 'no word that compares a value with its target');
});
test('what is wrong is left out and written, the rest is drawn', () => {
    const left = slug => model(slug).cats.filter(k => k.written).map(k => k.label);
    assert.deepEqual(left('scor-category-unknown'), ['Source']); assert.deepEqual(left('scor-category-missing'), ['Source']); assert.deepEqual(left('scor-category-twice'), ['Source']);
    assert.deepEqual(left('scor-kind-category'), ['Source']); assert.deepEqual(left('scor-outside-category'), ['Plan']);
    assert.equal(model('scor-outside-category').cats[1].processes.map(p => p.name).join(), 'Demand plan');
    assert.equal(model('scor-outside-nested').cats[1].processes.map(p => p.name).join(), 'Demand plan');
    assert.equal(model('scor-outside-object').caption, '1 category used, 1 sub-process, 1 measure');
    assert.equal(model('scor-kind-object').cats[1].processes.length, 0);
    assert.equal(model('scor-duplicate-process').cats[3].processes.length, 2); assert.equal(model('scor-duplicate-measure').cats[3].measures.length, 2);
    assert.equal(model('scor-category-empty').caption, '1 category used, 1 sub-process, 1 measure');
    assert.equal(model('scor-empty').caption, '0 categories used, 0 sub-processes, 0 measures');
    const lines = slug => items(load(slug)).flatMap(textsOf).map(r => r.text);
    assert.ok(lines('scor-category-unknown').some(l => /category not read: deliver/.test(l)));
    assert.ok(lines('scor-category-twice').some(l => /Source is already written above/.test(l)));
    assert.ok(lines('scor-fields-unread').some(l => /Not read on a sub-process, so not drawn: value, unit/.test(l)) && lines('scor-fields-unread').some(l => /Not read on a measure, so not drawn: owner, link/.test(l)));
    assert.deepEqual(model('scor-measure-value-missing').rows.map(r => r.m.valueText), ['no value written']); assert.deepEqual(model('scor-measure-value-bad').rows.map(r => r.m.valueText), ['not read: about twelve']);
    assert.deepEqual(model('scor-measure-target-bad').rows.map(r => r.m.targetText), ['not read: ten']);
});
test('light fills: soft boxes for written categories, white for the others; deep fills under the dark theme', () => {
    const fillsOf = slug => new Set(items(load(slug)).flatMap(i => i.primitives.filter(p => p.kind === 'path' && p.paint?.fill).map(p => p.paint.fill)));
    const light = fillsOf('scor-single'), dark = fillsOf('scor-dark');
    assert.ok(light.has('#f1f5f9') && light.has('#ffffff') && light.has('#c8e0f2'), 'light: a written box, an unwritten box and a chip');
    assert.ok(dark.has('#0a243c'), 'dark: the deep blue of a chip');
    assert.ok(!dark.has('#f1f5f9') && !dark.has('#c8e0f2'), 'dark: no light fill is left under the dark theme');
});
