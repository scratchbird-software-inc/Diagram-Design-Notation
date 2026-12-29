import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';

// Recomputes the cases of standard/presentation/rendering-calendar-events.md. The model is written from the chapter, not from the code or from the shared module: it reads the entries and the options of a case, counts days with the
// platform's own date arithmetic (Date.UTC, not the day arithmetic of the module), builds the week rows, the pieces, the lanes, the +k more of a cell, the legend and the lists (sections 2 to 11), and then looks for every item of the model
// (its bounds, its texts with their positions, the kinds of its drawn parts and the colours the chapter fixes) in the committed scene of the case, and for nothing else. The inputs are the conformance cases themselves
// (tooling/website/conformance-cases.mjs), referred to by slug.
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..');
const dir = path.join(root, 'standard/conformance/scenes');
const load = slug => JSON.parse(readFileSync(path.join(dir, readdirSync(dir).find(f => f.endsWith(`-${slug}.scene.json`))), 'utf8'));
const cases = (await import(pathToFileURL(path.join(root, 'tooling/website/conformance-cases.mjs')))).default;
// Section 2: counting text.
const estimate = (text, size) => [...text].reduce((sum, ch) => sum + (/[^\u0000-ɏ]/u.test(ch) ? 1 : /[MW@#%]/.test(ch) ? .9 : /[il.,' :;]/.test(ch) ? .4 : .65) * size, 0) + 8;
const words = text => text.split(/\s+/).filter(Boolean);
function wrap(text, limit, size) {
    const lines = []; let current = '';
    for (const word of words(text)) { if (current && estimate(current + ' ' + word, size) > limit) { lines.push(current); current = word; } else current = current ? current + ' ' + word : word; }
    if (current) lines.push(current);
    return lines;
}
const whole = (text, size) => Math.ceil(estimate(text, size));
const same = s => String(s).trim().toLowerCase().replace(/\s+/g, ' ');
const clean = v => typeof v === 'string' ? v.trim() : typeof v === 'number' ? String(v) : '';
// Dates: a day number is the number of days since 1970-01-01, taken from Date.UTC; a date is real when it survives the round trip.
const DAY = 86400000;
const dayOf = text => {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(typeof text === 'string' ? text.trim() : '');
    if (!m) return undefined;
    const [y, mo, d] = [+m[1], +m[2], +m[3]], t = new Date(0); t.setUTCFullYear(y, mo - 1, d); t.setUTCHours(0, 0, 0, 0);
    return t.getUTCFullYear() === y && t.getUTCMonth() === mo - 1 && t.getUTCDate() === d ? Math.round(t.getTime() / DAY) : undefined;
};
const civil = day => { const t = new Date(day * DAY); return {y: t.getUTCFullYear(), m: t.getUTCMonth() + 1, d: t.getUTCDate()}; };
const iso = day => { const {y, m, d} = civil(day); return `${String(y).padStart(4, '0')}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`; };
const weekday = day => (new Date(day * DAY).getUTCDay() + 6) % 7; // Monday 0
const daysIn = (y, m) => { const t = new Date(0); t.setUTCFullYear(y, m, 0); return t.getUTCDate(); }; // m is 1 to 12: day 0 of the next month
const MONTHS = {en: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'], de: ['Jan', 'Feb', 'Mär', 'Apr', 'Mai', 'Jun', 'Jul', 'Aug', 'Sep', 'Okt', 'Nov', 'Dez']};
const monthLabel = (language, m, y) => language === 'ja' || language === 'zh-Hans' || language === 'zh-Hant' ? `${y}年${m}月` : language === 'ko' ? `${y}년 ${m}월` : `${(MONTHS[language] ?? MONTHS.en)[m - 1]} ${y}`;
const WEEK = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'], NAMES = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const PALETTE = ['#337DB7', '#34976E', '#AC6538', '#8259B1', '#967421', '#347D8E', '#AC5573'], NEUTRAL = '#64748B';
const lighten = hex => '#' + [1, 3, 5].map(i => { const c = parseInt(hex.slice(i, i + 2), 16); return Math.round(c + (255 - c) * 0.8).toString(16).padStart(2, '0'); }).join('');
const darken = hex => '#' + [1, 3, 5].map(i => { const c = parseInt(hex.slice(i, i + 2), 16); return Math.round(c * 0.4).toString(16).padStart(2, '0'); }).join('');
const LEFT = 32, TOP = 64, CW = 120, RH = 86, GRID = 840;
const lc = hex => hex.toLowerCase();
export function model(slug) {
    const c = cases.find(x => x.slug === slug), opts = c.view?.projection?.options ?? {}, theme = c.view?.style?.theme, dark = theme === 'night' || theme === 'dark' || theme === 'high-contrast-dark';
    const xs = e => e.def?.metadata?.x_calevent ?? {};
    const objects = c.elements.filter(e => e.role === 'object'), notesIn = c.elements.filter(e => e.role === 'note');
    // Section 1 and 2: the entries that are counted, placed, and belong to the month.
    const counted = objects.slice(0, 120), notDrawn = [];
    if (objects.length > 120) notDrawn.push(`${objects.length - 120} ${objects.length - 120 === 1 ? 'entry' : 'entries'} past the limit of 120, not drawn`);
    const placed = [];
    counted.forEach((o, i) => {
        const x = xs(o), title = clean(x.title) || clean(o.title) || `Entry ${i + 1}`, sRaw = String(x.start ?? '').trim(), eRaw = String(x.end ?? '').trim();
        let ok = true, start, end;
        if (!sRaw) { notDrawn.push(`${title}: no start written, not drawn`); ok = false; }
        else if ((start = dayOf(x.start)) === undefined) { notDrawn.push(`${title}: the start ${sRaw} is not a date, not drawn`); ok = false; }
        if (eRaw && (end = dayOf(x.end)) === undefined) { notDrawn.push(`${title}: the end ${eRaw} is not a date, not drawn`); ok = false; }
        if (ok && end !== undefined && end <= start) { notDrawn.push(`${title}: the end ${iso(end)} is not after the start ${iso(start)}, not drawn`); ok = false; }
        if (ok) placed.push({o, x, title, start, last: end === undefined ? start : end - 1, number: i + 1});
    });
    const mo = /^(\d{4})-(\d{2})$/.exec(String(opts.month ?? '').trim());
    let month = mo && +mo[2] >= 1 && +mo[2] <= 12 ? {y: +mo[1], m: +mo[2]} : undefined;
    if (!month && placed.length) { const {y, m} = civil(Math.min(...placed.map(p => p.start))); month = {y, m}; }
    const language = opts.language ?? 'en', weekStart = Math.max(0, WEEK.indexOf(opts.week_start ?? 'monday'));
    const todayDay = dayOf(opts.today);
    const expected = [], add = (x, y, width, height, texts, kinds, paint) => expected.push({bounds: {x, y, width, height}, texts, kinds, paint});
    let y = TOP;
    const sections = (lists) => {
        for (const [title, lines] of lists) {
            if (!lines.length) continue;
            y += 16;
            const wrapped = lines.map(l => wrap(l, GRID - 24, 11)), h = 15 + 6 + wrapped.reduce((s, w) => s + 14 * w.length + 2, 0), texts = [[title, LEFT, y + 15]];
            let ly = y + 15 + 6; for (const w of wrapped) { w.forEach((l, k) => texts.push([l, LEFT + 12, ly + 11 + 14 * k])); ly += 14 * w.length + 2; }
            add(LEFT, y, GRID, h, texts); y += h;
        }
    };
    if (!month) {
        const text = 'Nothing to show: no month is written and no entry has a date.';
        add(LEFT, y, whole(text, 14), 20, [[text, LEFT, y + 15]]); y += 20;
        sections([['Not drawn', notDrawn]]);
        return {expected, notesIn: notesIn.length, month: undefined, notDrawn, placed};
    }
    const f = dayOf(`${String(month.y).padStart(4, '0')}-${String(month.m).padStart(2, '0')}-01`), n = daysIn(month.y, month.m), lastOfMonth = f + n - 1;
    const offset = (weekday(f) - weekStart + 7) % 7, rows = Math.ceil((offset + n) / 7);
    const label = monthLabel(language, month.m, month.y);
    add(LEFT, y, whole(label, 18), 24, [[label, LEFT, y + 18]]); y += 36;
    add(LEFT, y, GRID, 24, NAMES.map((_, k) => [NAMES[(weekStart + k) % 7], LEFT + CW * k + 6, y + 16]).map(t => t)); y += 24;
    // Section 6: kinds, colours, marks in order of first appearance among the entries that belong to the month.
    const inMonth = placed.filter(p => p.last >= f && p.start <= lastOfMonth), outside = placed.length - inMonth.length;
    const kinds = [], marks = []; let named = 0;
    const ents = inMonth.map(p => {
        const kindName = clean(p.x.kind), statusName = clean(p.x.status), st = same(statusName);
        const mark = st === '' ? '' : ['planned', 'active', 'done', 'cancelled'].includes(st) ? st : 'other';
        let k = kinds.findIndex(q => kindName === '' ? q.none : !q.none && same(q.name) === same(kindName));
        if (k < 0) { kinds.push(kindName === '' ? {name: 'no kind', colour: NEUTRAL, none: true} : {name: kindName, colour: PALETTE[named++ % 7], none: false}); k = kinds.length - 1; }
        if (mark && !marks.some(q => q.mark === mark && (mark !== 'other' || same(q.name) === st))) marks.push({mark, name: mark === 'other' ? statusName : mark});
        return {...p, kindName, statusName, mark, kind: k};
    });
    const rowTops = [], lines = [];
    const info = {rows: [], marks, kinds};
    for (let r = 0; r < rows; r++) {
        const rowTop = y, first = f - offset + 7 * r; rowTops.push(rowTop);
        // Section 5: pieces and lanes.
        const pieces = [];
        ents.forEach((e, i) => { const a = Math.max(e.start, f, first), b = Math.min(e.last, lastOfMonth, first + 6); if (a <= b) pieces.push({i, c0: a - first, c1: b - first, left: a > e.start, right: b < e.last, len: b - a}); });
        pieces.sort((p, q) => p.c0 - q.c0 || q.len - p.len || p.i - q.i);
        const taken = []; // lane -> set of columns
        for (const p of pieces) { let L = 0; while (taken[L] && [...Array(p.c1 - p.c0 + 1).keys()].some(k => taken[L].has(p.c0 + k))) L++; (taken[L] ??= new Set()); for (let k = p.c0; k <= p.c1; k++) taken[L].add(k); p.lane = L; }
        const needs = taken.length, drawn = pieces.filter(p => needs <= 4 || p.lane <= 2), more = Array(7).fill(0);
        if (needs > 4) for (const p of pieces) if (p.lane >= 3) for (let k = p.c0; k <= p.c1; k++) more[k]++;
        info.rows.push({first, needs, pieces: pieces.map(p => ({entry: p.i, c0: p.c0, c1: p.c1, lane: p.lane, drawn: drawn.includes(p)})), more});
        // Section 4: the row.
        const texts = [], prims = [];
        for (let k = 0; k < 7; k++) {
            const day = first + k;
            texts.push([String(civil(day).d), LEFT + CW * k + 7, rowTop + 15]);
        }
        add(LEFT, rowTop, GRID, RH, texts, undefined, {today: todayDay !== undefined && todayDay >= f && todayDay <= lastOfMonth && todayDay >= first && todayDay <= first + 6 ? todayDay - first : -1, rowFirst: first});
        // Section 6: the pieces.
        for (const p of drawn) {
            const e = ents[p.i], k = kinds[e.kind], cancelled = e.mark === 'cancelled', colour = cancelled ? '#94a3b8' : k.colour;
            const bx = LEFT + CW * p.c0 + 3, by = rowTop + 20 + 16 * p.lane, bw = CW * (p.c1 - p.c0 + 1) - 6;
            const hasMark = e.mark !== '' && e.mark !== 'cancelled', tx = bx + 7 + (hasMark ? 12 : 0), avail = bw - (tx - bx) - 4 - (p.right ? 6 : 0);
            let text = e.title;
            if (whole(text, 11) > avail) { const chars = [...text]; text = ''; for (let q = chars.length - 1; q >= 1; q--) { const s = chars.slice(0, q).join('').trimEnd() + '...'; if (whole(s, 11) <= avail) { text = s; break; } } }
            const kindsList = ['path']; if (p.left) kindsList.push('path'); if (p.right) kindsList.push('path');
            if (hasMark) kindsList.push(e.mark === 'planned' || e.mark === 'active' ? 'ellipse' : e.mark === 'done' ? 'path' : 'rect');
            if (text) { kindsList.push('text'); if (cancelled) kindsList.push('path'); }
            add(bx, by, bw, 14, text ? [[text, tx, by + 11]] : [], kindsList, {fill: cancelled ? (dark ? '#16233a' : '#e5e7eb') : dark ? darken(k.colour) : lighten(k.colour), stroke: colour});
        }
        // Section 7: +k more.
        more.forEach((m, k) => { if (m) { const t = `+${m} more`; add(LEFT + CW * k + 3, rowTop + 20 + 48, whole(t, 11), 14, [[t, LEFT + CW * k + 3 + 4, rowTop + 20 + 48 + 11]]); } });
        y += RH;
    }
    // Section 8: the legend.
    if (ents.length) {
        y += 16; let lx = LEFT, ly = y;
        const item = name => { const w = 16 + whole(name, 11); if (lx > LEFT && lx + w > LEFT + GRID) { lx = LEFT; ly += 20; } add(lx, ly, w, 12, [[name, lx + 16, ly + 9]]); lx += w + 16; };
        kinds.forEach(k => item(k.name)); marks.forEach(m => item(m.name));
        y = ly + 12;
    }
    // Section 9: the note and the lists.
    if (outside) { y += 12; const t = `${outside} ${outside === 1 ? 'entry' : 'entries'} outside ${label}`; add(LEFT, y, whole(t, 11), 14, [[t, LEFT, y + 11]]); y += 14; }
    const entryLines = ents.map(e => `${iso(e.start)}${e.last === e.start ? '' : ' to ' + iso(e.last)}: ${e.title}${e.kindName ? ', kind ' + e.kindName : ''}${e.statusName ? ', ' + e.statusName : ''}${clean(e.x.link) ? ', from ' + clean(e.x.link) : ''}`);
    sections([['Entries', entryLines], ['Not drawn', notDrawn]]);
    return {expected, notesIn: notesIn.length, month, label, rows: info.rows, kinds, marks, ents, outside, notDrawn, entryLines, offset, rowCount: rows, placed, dark};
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
        if (e.kinds) {
            assert.deepEqual(item.primitives.map(p => p.kind), e.kinds, `${slug}: the parts of the item at ${JSON.stringify(e.bounds)}`);
            assert.equal(lc(item.primitives[0].paint.fill), lc(e.paint.fill), `${slug}: fill of the item at ${JSON.stringify(e.bounds)}`);
            assert.equal(lc(item.primitives[0].paint.stroke), lc(e.paint.stroke), `${slug}: outline of the item at ${JSON.stringify(e.bounds)}`);
        }
        if (e.paint && e.paint.rowFirst !== undefined) {
            const rings = item.primitives.filter(p => p.kind === 'ellipse'), cells = item.primitives.filter(p => p.kind === 'rect');
            assert.equal(rings.length, e.paint.today >= 0 ? 1 : 0, `${slug}: the ring of today in the row at ${e.bounds.y}`);
            assert.equal(cells.length, 7, `${slug}: seven day cells in the row at ${e.bounds.y}`);
            if (e.paint.today >= 0) { const r = rings[0].bounds; assert.ok(near(r.x, LEFT + CW * e.paint.today + 3) && near(r.y, e.bounds.y + 2) && near(r.width, 22) && near(r.height, 18), `${slug}: the ring is at the day number`); }
            cells.forEach((cell, k) => { assert.ok(near(cell.bounds.x, LEFT + CW * k) && near(cell.bounds.y, e.bounds.y) && near(cell.bounds.width, CW) && near(cell.bounds.height, RH)); });
        }
    }
    assert.equal(items(scene).length, m.expected.length + m.notesIn, `${slug}: the scene holds exactly the items of the model (and the note elements)`);
    return m;
}
const shape = slug => { const m = model(slug); return m.rows.map(r => ({needs: r.needs, drawn: r.pieces.filter(p => p.drawn).map(p => [m.ents[p.entry].title, p.c0, p.c1, p.lane]), more: r.more.join('')})); };

test('the worked example of the chapter: March 2026 with Monday first has six week rows, the 17th has five entries (three drawn, +2 more), the offsite and the window are split at the end of the week', () => {
    const m = model('calendar-worked');
    assert.equal(m.label, 'Mar 2026'); assert.equal(m.offset, 6); assert.equal(m.rowCount, 6); assert.equal(m.outside, 1);
    assert.deepEqual(m.kinds.map(k => k.name), ['planning', 'task', 'release', 'window', 'licence']); assert.deepEqual(m.kinds.map(k => k.colour), PALETTE.slice(0, 5)); assert.deepEqual(m.marks.map(k => k.name), ['done', 'active', 'planned', 'cancelled']);
    const s = shape('calendar-worked');
    assert.deepEqual(s[0].drawn, [['Offsite', 6, 6, 0]]); assert.deepEqual(s[1].drawn, [['Offsite', 0, 1, 0], ['DB upgrade window', 5, 6, 0]]); assert.deepEqual(s[2].drawn, [['DB upgrade window', 0, 1, 0], ['Licence due', 3, 3, 0]]);
    assert.deepEqual(s[3].needs, 5); assert.deepEqual(s[3].drawn, [['Security review', 0, 3, 0], ['Release 4.2', 1, 1, 1], ['On-call talk', 1, 1, 2]]); assert.equal(s[3].more, '0200000');
    assert.deepEqual(s[4].drawn, [['Old cert expiry', 1, 1, 0]]); assert.deepEqual(s[5].drawn, [['Quarter-end freeze', 0, 1, 0]]);
    assert.deepEqual(m.entryLines[0], '2026-02-26 to 2026-03-03: Offsite, kind planning, done, from NOTE-1'); assert.equal(m.entryLines.length, 10);
    checkCase('calendar-worked');
});
test('the grid: the offset, the number of week rows, the first day of each row and the days of other months, for each first day of the week', () => {
    assert.deepEqual([model('calendar-leap-february').offset, model('calendar-leap-february').rowCount], [1, 5]); assert.deepEqual([model('calendar-four-rows').offset, model('calendar-four-rows').rowCount], [0, 4]);
    assert.deepEqual([model('calendar-week-sunday').offset, model('calendar-week-sunday').rowCount], [0, 5]); assert.deepEqual([model('calendar-week-saturday').offset, model('calendar-week-saturday').rowCount], [1, 5]);
    assert.equal(model('calendar-leap-february').rows.length, 5); assert.equal(iso(model('calendar-leap-february').rows[0].first), '2028-01-31');
    for (const slug of ['calendar-leap-february', 'calendar-four-rows', 'calendar-week-sunday', 'calendar-week-saturday', 'calendar-empty-month', 'calendar-one-day']) checkCase(slug);
});
test('a range is split at the end of each week row and a chevron marks each continuation; an entry across the month edges is clipped', () => {
    assert.deepEqual(shape('calendar-range-split').filter(r => r.drawn.length).map(r => r.drawn), [[['Migration', 5, 6, 0]], [['Migration', 0, 1, 0]]]);
    assert.deepEqual(shape('calendar-range-long').filter(r => r.drawn.length).map(r => r.drawn.map(d => d.slice(1, 3))), [[[2, 6]], [[0, 6], [0, 0]], [[0, 6]], [[0, 1]]]);
    assert.deepEqual(shape('calendar-month-edges').filter(r => r.drawn.length).map(r => r.drawn[0].slice(1, 3)), [[6, 6], [0, 6], [0, 6], [0, 6], [0, 6], [0, 1]]);
    for (const slug of ['calendar-range-split', 'calendar-range-long', 'calendar-month-edges']) checkCase(slug);
});
test('lanes by first fit and +k more: five chips on one day, bars that take lanes, exactly four lanes', () => {
    assert.deepEqual(shape('calendar-more')[3], {needs: 5, drawn: [['Task 1', 1, 1, 0], ['Task 2', 1, 1, 1], ['Task 3', 1, 1, 2]], more: '0200000'});
    const bars = shape('calendar-more-bars')[3]; assert.equal(bars.needs, 6); assert.equal(bars.more, '0231100'); assert.deepEqual(bars.drawn, [['Bar A', 0, 4, 0], ['Bar B', 0, 3, 1], ['Bar C', 0, 2, 2]]);
    assert.deepEqual(shape('calendar-exactly-four')[3], {needs: 4, drawn: [['Task 1', 1, 1, 0], ['Task 2', 1, 1, 1], ['Task 3', 1, 1, 2], ['Task 4', 1, 1, 3]], more: '0000000'});
    for (const slug of ['calendar-more', 'calendar-more-bars', 'calendar-exactly-four']) checkCase(slug);
});
test('the colours of the kinds, the marks of the statuses and the legend', () => {
    assert.deepEqual(model('calendar-kinds-eight').kinds.map(k => k.colour), [...PALETTE, PALETTE[0]]);
    assert.deepEqual(model('calendar-no-kind').kinds.map(k => [k.name, k.colour]), [['no kind', NEUTRAL], ['work', PALETTE[0]]]);
    assert.deepEqual(model('calendar-statuses').marks.map(k => k.name), ['planned', 'active', 'done', 'cancelled', 'blocked']); assert.deepEqual(model('calendar-statuses').ents.map(e => e.mark), ['planned', 'active', 'done', 'cancelled', 'other', '', 'done']);
    for (const slug of ['calendar-kinds-eight', 'calendar-no-kind', 'calendar-statuses']) checkCase(slug);
});
test('the options: the default month, the week start, the language of the month name, today inside and outside the month', () => {
    assert.equal(model('calendar-default-month').label, 'Aug 2026'); assert.equal(model('calendar-language-de').label, 'Mär 2026'); assert.equal(model('calendar-language-ja').label, '2026年3月');
    assert.equal(model('calendar-today').rows.length, 6);
    for (const slug of ['calendar-default-month', 'calendar-language-de', 'calendar-language-ja', 'calendar-today', 'calendar-today-outside']) checkCase(slug);
});
test('the entries of other months are counted in one note line; a title that does not fit is cut and written in full in the list; the title of the entry wins', () => {
    assert.equal(model('calendar-outside-note').outside, 3); assert.equal(model('calendar-outside-one').outside, 1);
    const long = model('calendar-long-title'); assert.ok(long.entryLines[0].includes('Renew the long-term support licence for the build servers')); assert.ok(long.entryLines[0].endsWith('from LIC-2026-0087-RENEWAL'));
    assert.deepEqual(model('calendar-title-written').ents.map(e => e.title), ['Entry title', 'Only the element title']);
    for (const slug of ['calendar-outside-note', 'calendar-outside-one', 'calendar-long-title', 'calendar-title-written']) checkCase(slug);
});
test('what is not drawn: a bad or missing start, a bad end, an end that is not after the start, the limit of 120, no title; nothing to show with no month', () => {
    assert.deepEqual(model('calendar-error-date').notDrawn, ['Bad start: the start 2026-02-30 is not a date, not drawn', 'Bad end: the end 5 March is not a date, not drawn', 'No start: no start written, not drawn']);
    assert.deepEqual(model('calendar-error-order').notDrawn, ['Backwards: the end 2026-03-05 is not after the start 2026-03-10, not drawn', 'Empty: the end 2026-03-12 is not after the start 2026-03-12, not drawn']);
    const limit = model('calendar-error-limit'); assert.equal(limit.ents.length, 120); assert.deepEqual(limit.notDrawn, ['1 entry past the limit of 120, not drawn']);
    assert.deepEqual(model('calendar-warning-name').ents.map(e => e.title), ['Entry 1', 'Same id one', 'Same id two']); assert.equal(model('calendar-nothing').month, undefined);
    for (const slug of ['calendar-error-month', 'calendar-error-date', 'calendar-error-order', 'calendar-error-today', 'calendar-warning-name', 'calendar-error-limit', 'calendar-nothing']) checkCase(slug);
});
test('notes of the drawing stand to the right; the night theme darkens the chips', () => {
    assert.equal(checkCase('calendar-notes').notesIn, 2);
    const m = checkCase('calendar-dark'); assert.equal(m.dark, true);
});
