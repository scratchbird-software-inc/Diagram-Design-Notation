import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';

// Recomputes the worked example and other cases of standard/presentation/rendering-bim-issues.md. The model is written from the chapter, not from the code or from the shared module: it reads the topics and what they hold from the
// authored data of the case, orders the comments by their time, groups the topics by status and counts the days (section 3), sizes the cards (section 4) and the tables (section 5), places the report and the lists (section 6), then looks
// for the item, the text and the position of the model in the committed scene of the case. The inputs are the conformance cases themselves (tooling/website/conformance-cases.mjs).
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
const STATEMENT = 'Issue record as written; no geometry is read, no clash is detected and no package is read or written. Created to due is the number of days from the date of created to the date of due; the comments of a topic are in the order of their time.';
const KINDS = ['comment', 'component', 'viewpoint', 'attachment'];
// Section 3: a time is YYYY-MM-DD, YYYY-MM-DDThh:mm or YYYY-MM-DDThh:mm:ss, a real date, no zone. Returns the text that orders it and the day number.
function readTime(t) {
    const m = /^(\d{4})-(\d\d)-(\d\d)(?:T(\d\d):(\d\d)(?::(\d\d))?)?$/.exec(t); if (!m) return undefined;
    const [y, mo, d, h, mi, s] = [m[1], m[2], m[3], m[4] ?? '00', m[5] ?? '00', m[6] ?? '00'].map(Number);
    const leap = y % 4 === 0 && (y % 100 !== 0 || y % 400 === 0), long = [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][mo - 1];
    if (y < 1000 || mo < 1 || mo > 12 || d < 1 || d > long || h > 23 || mi > 59 || s > 59) return undefined;
    let day = 0; for (let k = 1970; k < y; k++) day += (k % 4 === 0 && (k % 100 !== 0 || k % 400 === 0)) ? 366 : 365;
    for (let k = 1; k < mo; k++) day += [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][k - 1];
    const p = n => String(n).padStart(2, '0');
    return {order: `${t.slice(0, 10)}T${p(h)}:${p(mi)}:${p(s)}`, day: day + d - 1};
}
const daysText = n => n === undefined ? 'not computed' : `${n} ${Math.abs(n) === 1 ? 'day' : 'days'}`;
// Sections 1 to 3: what is read.
export function model(slug) {
    const c = cases.find(x => x.slug === slug), byId = new Map(c.elements.map(e => [e.id, e])), dark = c.view?.style?.theme === 'night';
    const x = e => e.def?.metadata?.x_bcf ?? {}, str = v => v === undefined || v === null ? '' : String(v).trim();
    const containers = c.elements.filter(e => e.role === 'container'), holder = new Map();
    for (const s of containers) for (const m of s.def?.members ?? []) { const id = m.id.replace('conf::', ''); if (byId.get(id)?.role === 'object' && !holder.has(id)) holder.set(id, s.id); }
    const notDrawn = [];
    for (const o of c.elements.filter(e => e.role === 'object')) {
        const kind = str(x(o).kind), name = str(o.title) || 'Untitled';
        if (!holder.has(o.id)) notDrawn.push(`Outside every topic, not read${kind ? ' as ' + kind : ''}: ${name}`);
        else if (kind === '') notDrawn.push(`No kind written: ${name}`);
        else if (!KINDS.includes(kind)) notDrawn.push(`${name} (kind written: ${kind})`);
    }
    const FIELDS = {comment: ['author', 'at'], component: ['ifc_guid'], viewpoint: ['snapshot', 'note'], attachment: ['file', 'supported', 'reason']};
    const topics = containers.map((e, i) => {
        const kids = (e.def?.members ?? []).map(m => byId.get(m.id.replace('conf::', ''))).filter(k => k && k.role === 'object' && holder.get(k.id) === e.id && KINDS.includes(str(x(k).kind)));
        const of = kind => kids.filter(k => str(x(k).kind) === kind);
        const created = str(x(e).created), due = str(x(e).due), a = created && readTime(created), b = due && readTime(due);
        return {el: e, no: i + 1, drawn: i < 40, kids, title: str(e.title) || 'conf::' + e.id, status: str(x(e).status), priority: str(x(e).priority), type: str(x(e).topic_type), assignee: str(x(e).assigned_to), creator: str(x(e).creator), created, due,
            days: a && b ? b.day - a.day : undefined,
            comments: of('comment').map((k, n) => ({text: str(k.title), author: str(x(k).author), at: str(x(k).at), t: str(x(k).at) && readTime(str(x(k).at)), n})),
            components: of('component').map(k => ({name: str(k.title), guid: str(x(k).ifc_guid)})), viewpoints: of('viewpoint').map(k => ({title: str(k.title), snapshot: str(x(k).snapshot), note: str(x(k).note)})),
            attachments: of('attachment').map(k => ({title: str(k.title), file: str(x(k).file), word: str(x(k).supported), reason: str(x(k).reason)}))};
    });
    // a field written on a kind that does not read it, then the topics that are not cards
    for (const t of topics) for (const k of t.kids) { const kind = str(x(k).kind); for (const f of ['author', 'at', 'ifc_guid', 'snapshot', 'note', 'file', 'supported', 'reason']) if (!FIELDS[kind].includes(f) && str(x(k)[f])) notDrawn.push(`T${t.no}, ${kind} ${str(k.title) ? '"' + str(k.title) + '"' : 'with no title'}: ${f} is not a field of ${kind === 'attachment' ? 'an' : 'a'} ${kind} (not read): ${str(x(k)[f])}`); }
    topics.filter(t => !t.drawn).forEach(t => notDrawn.push(`Not drawn as a card (more than 40 topics): T${t.no} ${t.title}`));
    // the bands
    const groups = [];
    const shown = topics.filter(t => t.drawn);
    shown.forEach(t => { const g = groups.find(q => fold(q.label) === fold(t.status)); if (g) g.topics.push(t); else groups.push({label: t.status, topics: [t]}); });
    const none = groups.findIndex(g => fold(g.label) === ''); if (none >= 0) groups.push(...groups.splice(none, 1));
    // the rows of the four tables
    const rows = {thread: [], components: [], viewpoints: [], attachments: []}, cut = (key, what, all, describe) => { if (all.length > 200) all.slice(200).forEach(r => notDrawn.push(`Not drawn (more than 200 ${what}): ${describe(r)}`)); rows[key] = all.slice(0, 200); };
    const sorted = t => [...t.comments].sort((p, q) => (p.t && q.t ? (p.t.order < q.t.order ? -1 : p.t.order > q.t.order ? 1 : 0) : p.t ? -1 : q.t ? 1 : 0) || p.n - q.n);
    const guidTopics = g => topics.filter(t => t.components.some(k => k.guid === g)).length;
    cut('thread', 'comments', topics.flatMap(t => sorted(t).map(k => ({t, k}))), r => `T${r.t.no}, ${r.k.at || 'no time'}, ${r.k.author || 'no author'}, ${r.k.text || 'no text'}`);
    cut('components', 'components', topics.flatMap(t => t.components.map(k => ({t, k}))), r => `T${r.t.no}, ${r.k.guid || 'no guid'}, ${r.k.name || 'no name'}`);
    cut('viewpoints', 'viewpoints', topics.flatMap(t => t.viewpoints.map(k => ({t, k}))), r => `T${r.t.no}, ${r.k.snapshot || 'no snapshot'}`);
    cut('attachments', 'attachments', topics.flatMap(t => t.attachments.map(k => ({t, k}))), r => `T${r.t.no}, ${r.k.file || 'no file'}`);
    const sum = f => topics.reduce((a, t) => a + f(t), 0), n = {comments: sum(t => t.comments.length), components: sum(t => t.components.length), viewpoints: sum(t => t.viewpoints.length), attachments: sum(t => t.attachments.length)};
    const hold = (a, b, c2, d) => `${plural(a, 'comment', 'comments')}, ${plural(b, 'component', 'components')}, ${plural(c2, 'viewpoint', 'viewpoints')}, ${plural(d, 'attachment', 'attachments')}`;
    const caption = `${plural(topics.length, 'topic', 'topics')}, ${hold(n.comments, n.components, n.viewpoints, n.attachments)}`;
    const unsupported = topics.flatMap(t => t.attachments.filter(a => a.word === 'no').map(a => ({t, a})));
    const out = {c, dark, topics, groups, rows, n, caption, notDrawn, unsupported, guidTopics, daysText, hold};
    const left = 32, top = 64, captionW = whole(caption, 13) + 16, stmt = wrap(STATEMENT, 480 - 12, 11);
    let y = top + 34 + 14 * stmt.length, wide = Math.max(captionW, 480, 360);
    Object.assign(out, {left, top, captionW, stmt});
    if (topics.length) {
        // Section 4: the cards.
        const parts = t => ({head: `T${t.no} ${t.title}`, rest: [`Priority: ${t.priority || 'not written'}`, `Type: ${t.type || 'not written'}`, `Assigned to: ${t.assignee || 'not written'}`, `Creator: ${t.creator || 'not written'}`, `Created: ${t.created || 'not written'}`, `Due: ${t.due || 'not written'}`, `Created to due: ${daysText(t.days)}`, hold(t.comments.length, t.components.length, t.viewpoints.length, t.attachments.length)]});
        const need = shown.map(t => { const p = parts(t); return Math.max(widest(p.head, 12), ...p.rest.map(r => widest(r, 11))); });
        const cardW = Math.max(220, ...need.map(w => 18 + w)), textW = cardW - 18;
        y += 16; const bands = [];
        groups.forEach((g, gi) => {
            const heading = `${g.label || 'No status written'}: ${plural(g.topics.length, 'topic', 'topics')}`, band = {g, heading, y, cards: []};
            let ry = y + 15 + 6;
            for (let s = 0; s < g.topics.length; s += 3) {
                const row = g.topics.slice(s, s + 3).map(t => { const p = parts(t), h = wrap(p.head, textW, 12), r = p.rest.map(l => wrap(l, textW, 11)); return {t, h, r, height: 12 + 15 * h.length + 4 + 14 * r.flat().length}; }), rowH = Math.max(...row.map(q => q.height));
                row.forEach((q, k) => band.cards.push({...q, x: left + k * (cardW + 8), y: ry, height: rowH}));
                ry += rowH + 8;
            }
            y = ry - 8; bands.push(band); if (gi < groups.length - 1) y += 16;
            wide = Math.max(wide, Math.min(3, g.topics.length) * cardW + (Math.min(3, g.topics.length) - 1) * 8);
        });
        Object.assign(out, {cardW, textW, bands});
        // Section 5: the tables.
        const tables = [], table = (id, title, heads, body) => {
            const yT = y + 24, t = {id, title, heads, yT, body};
            let ty = yT + 15 + 6;
            if (!body.length) { t.none = ty; y = ty + 14; tables.push(t); return; }
            t.widths = heads.map((h, c) => Math.max(56, 12 + Math.max(widest(h, 11), ...body.map(r => widest(r[c], 12))), Math.min(360, 12 + Math.max(whole(h, 11), ...body.map(r => whole(r[c], 12))))));
            t.xs = t.widths.map((_, c) => left + t.widths.slice(0, c).reduce((a, b) => a + b, 0)); t.tw = t.widths.reduce((a, b) => a + b, 0);
            t.headLines = heads.map((h, c) => wrap(h, t.widths[c] - 12, 11)); t.hT = Math.max(24, 12 + 14 * Math.max(...t.headLines.map(l => l.length))); t.headY = ty; ty += t.hT;
            t.rows = body.map(r => { const lines = r.map((v, c) => wrap(v, t.widths[c] - 12, 12)), h = Math.max(28, 12 + 15 * Math.max(...lines.map(l => l.length))), item = {cells: r, lines, y: ty, h}; ty += h; return item; });
            y = ty; wide = Math.max(wide, t.tw); tables.push(t);
        };
        table('thread', 'Comments by topic and time', ['Topic', 'Time', 'Author', 'Comment'], rows.thread.map(r => [`T${r.t.no}`, r.k.at || 'not written', r.k.author || 'not written', r.k.text || 'no text']));
        table('components', 'Referenced components', ['Topic', 'IFC GUID', 'Name', 'In topics'], rows.components.map(r => [`T${r.t.no}`, r.k.guid || 'not written', r.k.name || 'no name', r.k.guid ? String(guidTopics(r.k.guid)) : '-']));
        table('viewpoints', 'Viewpoints', ['Topic', 'Viewpoint', 'Snapshot', 'Note'], rows.viewpoints.map(r => [`T${r.t.no}`, r.k.title, r.k.snapshot || 'not written', r.k.note]));
        table('attachments', 'Attachments', ['Topic', 'Attachment', 'File', 'Supported', 'Reason'], rows.attachments.map(r => [`T${r.t.no}`, r.k.title, r.k.file || 'not written', r.k.word === 'yes' || r.k.word === 'no' ? r.k.word : (r.k.word ? r.k.word + ' (not read)' : 'not written'), r.k.reason]));
        Object.assign(out, {tables});
    }
    // Section 6: the report and the list. The width of a line is wide - 24.
    const sections = [], section = (title, id, lines) => {
        if (!lines.length) return;
        y += 24; const wrapped = lines.map(l => wrap(l, wide - 24, 11)), h = 15 + 6 + wrapped.reduce((a, w) => a + 14 * w.length + 2, 0);
        sections.push({title, id, y, h, wrapped}); y += h;
    };
    if (topics.length) section('Unsupported content', 'report', [`Marked supported no: ${unsupported.length} of ${n.attachments} ${n.attachments === 1 ? 'attachment' : 'attachments'}.`, ...unsupported.map(r => `T${r.t.no}, ${r.a.file || 'no file'}: ${r.a.reason || 'no reason written'}`)]);
    section('Not drawn', 'undrawn', notDrawn);
    Object.assign(out, {sections, wide, yEnd: y});
    return out;
}
const near = (a, b) => Math.abs(a - b) < .6;
const items = scene => scene.items.slice(1);
const textsOf = item => item.primitives.filter(p => p.kind === 'text').flatMap(p => p.runs);
const itemAt = (scene, x, y, w, h) => items(scene).find(i => near(i.bounds.x, x) && near(i.bounds.y, y) && near(i.bounds.width, w) && near(i.bounds.height, h));
const fillsOf = item => item.primitives.filter(p => p.paint?.fill).map(p => p.paint.fill);
const key = r => [r.text, r.x, r.y].join('|');
function checkCase(slug) {
    const m = model(slug), scene = load(slug), L = m.left;
    const cap = itemAt(scene, L, m.top, m.captionW, 28); assert.ok(cap, `${slug}: the caption strip`);
    assert.deepEqual(textsOf(cap).map(key), [[m.caption, L + 8, m.top + 19].join('|')], `${slug}: caption ${m.caption}`);
    const st = itemAt(scene, L, m.top + 34, 480, 14 * m.stmt.length); assert.ok(st, `${slug}: the sentence`);
    assert.deepEqual(textsOf(st).map(key), m.stmt.map((l, k) => [l, L, m.top + 34 + 11 + 14 * k].join('|')), `${slug}: the sentence`);
    if (m.topics.length) {
        for (const b of m.bands) {
            const h = itemAt(scene, L, b.y, whole(b.heading, 13), 15); assert.ok(h, `${slug}: the heading ${b.heading}`);
            assert.deepEqual(textsOf(h).map(key), [[b.heading, L, b.y + 13].join('|')], `${slug}: heading ${b.heading}`);
            for (const q of b.cards) {
                const card = itemAt(scene, q.x, q.y, m.cardW, q.height); assert.ok(card, `${slug}: the card T${q.t.no}`);
                let ty = q.y + 6; const lines = [];
                for (const l of q.h) { lines.push([l, q.x + 12, ty + 12].join('|')); ty += 15; } ty += 4; for (const l of q.r.flat()) { lines.push([l, q.x + 12, ty + 11].join('|')); ty += 14; }
                assert.deepEqual(textsOf(card).map(key), lines, `${slug}: the text of the card T${q.t.no}`);
            }
        }
        for (const t of m.tables) {
            const title = itemAt(scene, L, t.yT, whole(t.title, 13), 15); assert.ok(title, `${slug}: the heading of ${t.title}`);
            assert.deepEqual(textsOf(title).map(key), [[t.title, L, t.yT + 13].join('|')], `${slug}: ${t.title}`);
            if (t.none !== undefined) { const none = itemAt(scene, L, t.none, whole('None written', 11), 14); assert.ok(none, `${slug}: None written under ${t.title}`); assert.deepEqual(textsOf(none).map(key), [['None written', L, t.none + 11].join('|')]); continue; }
            const head = itemAt(scene, L, t.headY, t.tw, t.hT); assert.ok(head, `${slug}: the head of ${t.title}`);
            assert.deepEqual(textsOf(head).map(key), t.heads.flatMap((_, c) => t.headLines[c].map((l, k) => [l, t.xs[c] + 6, t.headY + 6 + 11 + 14 * k].join('|'))), `${slug}: the headings of ${t.title}`);
            t.rows.forEach((r, i) => {
                const item = itemAt(scene, L, r.y, t.tw, r.h); assert.ok(item, `${slug}: row ${i} of ${t.title}`);
                assert.deepEqual(textsOf(item).map(key), r.lines.flatMap((ls, c) => ls.map((l, k) => [l, t.xs[c] + 6, r.y + 6 + 12 + 15 * k].join('|'))), `${slug}: row ${i} of ${t.title}`);
            });
        }
    }
    for (const s of m.sections) {
        const item = itemAt(scene, L, s.y, m.wide, s.h); assert.ok(item, `${slug}: the section ${s.title}`);
        const expected = [[s.title, L, s.y + 15].join('|')]; let ly = s.y + 21;
        for (const w of s.wrapped) { w.forEach((l, k) => expected.push([l, L + 12, ly + 11 + 14 * k].join('|'))); ly += 14 * w.length + 2; }
        assert.deepEqual(textsOf(item).map(key), expected, `${slug}: the text of ${s.title}`);
    }
    return m;
}
test('the worked example of the chapter: three topics, two bands, 11, -3 and not computed days, the comments in the order of their time', () => {
    const m = checkCase('bcf-worked'), by = no => m.topics[no - 1];
    assert.equal(m.caption, '3 topics, 4 comments, 3 components, 1 viewpoint, 2 attachments');
    assert.deepEqual(m.topics.map(t => t.days), [11, -3, undefined]);
    assert.deepEqual(m.groups.map(g => [g.label, g.topics.map(t => t.no)]), [['Open', [1, 2]], ['Closed', [3]]]);
    assert.deepEqual(m.rows.thread.map(r => [r.t.no, r.k.at]), [[1, '2026-03-09T10:20'], [1, '2026-03-10T08:45'], [2, '2026-03-11T16:30'], [3, '2026-03-13T15:40']]);
    assert.deepEqual(m.rows.components.map(r => m.guidTopics(r.k.guid)), [2, 1, 2]);
    assert.deepEqual(m.unsupported.map(r => [r.t.no, r.a.file, r.a.reason]), [[2, 'run-07.nwd', 'A closed format']]);
    assert.equal(m.cardW, 220); assert.equal(by(1).title, 'Duct meets the beam');
    assert.equal(m.wide, Math.max(m.captionW, 480, 360, 2 * 220 + 8, ...m.tables.map(t => t.tw || 0)));
});
test('a full record, one topic, status bands, rows of cards and the days', () => {
    for (const slug of ['bcf-full', 'bcf-one', 'bcf-groups', 'bcf-per-row', 'bcf-days']) checkCase(slug);
    const g = model('bcf-groups'); assert.deepEqual(g.groups.map(q => [q.label, q.topics.map(t => t.no)]), [['Open', [1, 3, 5]], ['Review', [2]], ['', [4]]]);
    const p = model('bcf-per-row'); assert.deepEqual(p.bands[0].cards.map(c => [c.x, c.y]), [[32, p.bands[0].y + 21], [32 + 228, p.bands[0].y + 21], [32 + 456, p.bands[0].y + 21], [32, p.bands[0].cards[3].y], [32 + 228, p.bands[0].cards[3].y], [32 + 456, p.bands[0].cards[3].y], [32, p.bands[0].cards[6].y]]);
    assert.ok(p.bands[0].cards[3].y > p.bands[0].cards[0].y); assert.equal(new Set(p.bands[0].cards.slice(0, 3).map(c => c.height)).size, 1); assert.equal(p.bands[0].cards[3].height, p.bands[0].cards[5].height);
    assert.deepEqual(model('bcf-days').topics.map(t => t.days), [14, 1, 0, -3, 2, undefined]);
});
test('the order of the comments, the forms of a time, wrong times, the components and the GUIDs', () => {
    for (const slug of ['bcf-time-order', 'bcf-time-forms', 'bcf-time-wrong', 'bcf-guid', 'bcf-guid-wrong', 'bcf-guid-twice']) checkCase(slug);
    assert.deepEqual(model('bcf-time-order').rows.thread.map(r => r.k.text), ['Earliest of all', 'Date only', 'Same time as the next, written first', 'Same time as the previous, written second', 'Written first, latest time', 'Time that does not read']);
    assert.deepEqual(model('bcf-time-wrong').rows.thread.map(r => r.k.text), ['Good', 'Zone', 'Hour 24']); assert.equal(model('bcf-time-wrong').topics[0].days, undefined);
    assert.deepEqual(model('bcf-guid').rows.components.map(r => model('bcf-guid').guidTopics(r.k.guid)), [3, 1, 3, 3, 1]);
});
test('what is missing or wrong is drawn or left out as the chapter says', () => {
    for (const slug of ['bcf-topic-missing', 'bcf-comment-missing', 'bcf-component-missing', 'bcf-viewpoint', 'bcf-attachment', 'bcf-kind', 'bcf-foreign', 'bcf-title-twice', 'bcf-outside', 'bcf-object-outside', 'bcf-empty']) checkCase(slug);
    const a = model('bcf-attachment'); assert.deepEqual(a.rows.attachments.map(r => r.k.word), ['yes', 'maybe', '', 'yes', 'no']); assert.deepEqual(a.unsupported.map(r => r.a.file), ['d.nwd']);
    const k = model('bcf-kind'); assert.deepEqual(k.notDrawn, ['Odd one (kind written: note)', 'No kind written: Unfinished']); assert.equal(k.n.comments, 1);
    const f = model('bcf-foreign'); assert.deepEqual(f.notDrawn, ['T1, comment "A comment": ifc_guid is not a field of a comment (not read): 2O2Fr$t4X7Zf8NOew3FLOH', 'T1, comment "A comment": note is not a field of a comment (not read): A note on a comment', 'T1, component "A component": author is not a field of a component (not read): Ben', 'T1, attachment "An attachment": snapshot is not a field of an attachment (not read): a.png', 'T1, viewpoint with no title: reason is not a field of a viewpoint (not read): A reason on a viewpoint']);
    const o = model('bcf-outside'); assert.deepEqual(o.topics.map(t => t.title), ['Outer', 'Inner']); assert.equal(o.n.comments, 1);
    const x = model('bcf-object-outside'); assert.deepEqual(x.notDrawn, ['Outside every topic, not read as comment: Stray comment', 'Outside every topic, not read as component: Stray component']);
    const e = model('bcf-empty'); assert.equal(e.topics.length, 0); assert.equal(e.caption, '0 topics, 0 comments, 0 components, 0 viewpoints, 0 attachments');
});
test('the report of unsupported content, long names, notes and the elements of the drawing', () => {
    for (const slug of ['bcf-unsupported', 'bcf-unsupported-none', 'bcf-long', 'bcf-note-text', 'bcf-notes-element']) checkCase(slug);
    const u = model('bcf-unsupported'); assert.deepEqual(u.sections[0].wrapped.map(w => w.join(' ')), ['Marked supported no: 2 of 3 attachments.', 'T1, run-07.nwd: A closed format', 'T2, markup.dwg: no reason written']);
    assert.deepEqual(model('bcf-unsupported-none').sections[0].wrapped.map(w => w.join(' ')), ['Marked supported no: 0 of 1 attachment.']);
    const n = model('bcf-notes-element'), note = items(load('bcf-notes-element')).find(i => near(i.bounds.x, 32 + n.wide + 24) && near(i.bounds.y, 64) && near(i.bounds.width, 220)); assert.ok(note, 'the note element stands to the right');
});
test('the limits and the large record', () => {
    for (const slug of ['bcf-limit-topics', 'bcf-limit-rows', 'bcf-grid']) checkCase(slug);
    const t = model('bcf-limit-topics'); assert.equal(t.topics.length, 41); assert.equal(t.topics.filter(q => q.drawn).length, 40); assert.deepEqual(t.notDrawn, ['Not drawn as a card (more than 40 topics): T41 Topic 41']);
    assert.equal(t.n.comments, 9); assert.deepEqual(t.unsupported.map(r => [r.t.no, r.a.file]), [[41, 'late.nwd']]); assert.equal(t.rows.thread.at(-1).t.no, 41); assert.equal(t.caption, '41 topics, 9 comments, 0 components, 0 viewpoints, 1 attachment');
    const r = model('bcf-limit-rows'); assert.equal(r.rows.thread.length, 200); assert.equal(r.n.comments, 201); assert.deepEqual(r.notDrawn.length, 1);
    const g = model('bcf-grid'); assert.equal(g.topics.length, 12); assert.equal(g.groups.length, 4);
});
test('the night theme: the cells and cards take the theme\'s repaired fills, the text is repaired against them and the stripe keeps the brand colour', () => {
    const m = checkCase('bcf-dark'); assert.ok(m.dark);
    const paint = slug => { const c = new Map(), t = new Set(); for (const i of items(load(slug))) for (const p of i.primitives) { if (p.kind === 'text') p.runs.forEach(r => t.add(r.style.fill)); else c.set(p.paint.fill, (c.get(p.paint.fill) ?? 0) + 1); } return {c, t}; };
    const night = paint('bcf-dark'), day = paint('bcf-full');
    assert.deepEqual([...day.t], ['#1f2933']); assert.deepEqual([...night.t], ['#f1f5fc']);
    for (const f of ['#ffffff', '#f1f5f9', '#f8fafc']) assert.ok(day.c.has(f) && !night.c.has(f), 'the light fill ' + f + ' is repaired under the night theme');
    assert.equal(night.c.get('#0077b6'), 4); assert.equal(day.c.get('#0077b6'), 4, 'one stripe for each of the four cards, in both themes');
});
