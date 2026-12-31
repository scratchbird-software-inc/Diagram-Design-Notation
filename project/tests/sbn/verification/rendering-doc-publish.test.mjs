import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';

// Recomputes the worked example and other cases of standard/presentation/rendering-doc-publish.md. The model is written from the chapter, not from the code or from the shared module: it reads the profiles, the topics
// and the references of a case, works out the cell of each topic and profile, the table of the profiles, the blocks and the lists (section 3), lays out the caption and the two tables (sections 4 and 5) and the
// sections (section 6), and then looks for every item of the model (its bounds, its texts with their positions) in the committed scene of the case, and for nothing else.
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
const MAX_PROFILES = 6, MAX_TOPICS = 40;
const same = s => String(s).trim().toLowerCase().replace(/\s+/g, ' ');
const clean = v => typeof v === 'string' ? v.trim() : typeof v === 'number' ? String(v) : '';
// A list of words: the parts between semicolons, trimmed and with white space made one space; blank parts and repeats (ignoring capital letters) dropped.
const list = v => { const out = []; for (const part of clean(v).split(';')) { const t = part.trim().replace(/\s+/g, ' '); if (t && !out.some(w => same(w) === same(t))) out.push(t); } return out; };
const RULE = ['A topic is in a profile when its For list is empty or shares a word with the audiences of the profile, and its Variant list is empty or shares a word with the variants of the profile. Words are compared ignoring capital letters and extra spaces.',
    'This is a plan that was written by hand: nothing is built, published, sent, graded or certified, and a reference is drawn as written and is never opened.'];
export function model(slug) {
    const c = cases.find(x => x.slug === slug), dark = c.view?.style?.theme === 'night';
    const x = e => e.def?.metadata?.x_publish ?? {};
    const profilesIn = c.elements.filter(e => e.role === 'container'), objs = c.elements.filter(e => e.role === 'object'), notesIn = c.elements.filter(e => e.role === 'note');
    const notDrawn = [];
    // Section 1: the topics (an object of another kind is not counted), the profiles and their titles; the first 6 profiles and 40 topics are drawn.
    const kept = objs.filter(o => { const k = clean(x(o).kind); if (k && k !== 'topic') { notDrawn.push(`${clean(o.title) || 'Untitled'}, kind ${k}: not a topic, not counted`); return false; } return true; });
    const profileTitle = new Map(), topicTitle = new Map();
    profilesIn.forEach((p, i) => profileTitle.set(p.id, clean(p.title) || `Profile ${i + 1}`));
    kept.forEach((o, i) => topicTitle.set(o.id, clean(o.title) || `Topic ${i + 1}`));
    profilesIn.forEach((p, i) => { if (i >= MAX_PROFILES) notDrawn.push(`${profileTitle.get(p.id)}, profile number ${i + 1}: beyond the ${MAX_PROFILES} profiles drawn, not drawn`); });
    kept.forEach((o, i) => { if (i >= MAX_TOPICS) notDrawn.push(`${topicTitle.get(o.id)}, topic number ${i + 1}: beyond the ${MAX_TOPICS} topics drawn, not drawn`); });
    const profiles = profilesIn.slice(0, MAX_PROFILES).map(p => ({id: p.id, title: profileTitle.get(p.id), note: clean(x(p).note), audiences: list(x(p).audiences), variants: list(x(p).variants),
        policy: (() => { const w = clean(x(p).policy); if (!w) return {word: '', text: 'not written'}; return ['fail', 'omit'].includes(same(w)) ? {word: same(w), text: same(w)} : {word: '', text: `not read: ${w}`}; })()}));
    const topics = kept.slice(0, MAX_TOPICS).map(o => ({id: o.id, title: topicTitle.get(o.id), note: clean(x(o).note), forWords: list(x(o).for), variantWords: list(x(o).variant),
        required: same(clean(x(o).required)) === 'yes', requiredText: (() => { const w = clean(x(o).required); if (!w || same(w) === 'no') return 'optional'; return same(w) === 'yes' ? 'required' : `not read: ${w}`; })()}));
    const isTopic = id => kept.some(o => o.id === id), topicAt = id => topics.find(t => t.id === id);
    // Section 2: the references, from a topic to another topic, a pair once.
    const refs = [], seen = new Set();
    const nameOf = id => clean(c.elements.find(e => e.id === id)?.title) || 'Untitled';
    for (const l of c.relations) {
        const meta = x(l), kind = clean(meta.kind), detail = `${nameOf(l.from)} to ${nameOf(l.to)}${clean(meta.note) ? ', note ' + clean(meta.note) : ''}`;
        if (kind && kind !== 'ref') { notDrawn.push(`${detail}: kind ${kind}, not a reference, not counted`); continue; }
        if (!isTopic(l.from) || !isTopic(l.to)) { notDrawn.push(`${detail}: not from a topic to a topic, not counted`); continue; }
        if (l.from === l.to) { notDrawn.push(`${detail}: from a topic to itself, not counted`); continue; }
        const a = topicAt(l.from), b = topicAt(l.to);
        if (!a || !b) { notDrawn.push(`${detail}: its source or its target is not drawn, not counted`); continue; }
        if (seen.has(l.from + '|' + l.to)) { notDrawn.push(`${detail}: written twice, counted once`); continue; }
        seen.add(l.from + '|' + l.to); refs.push({a, b, note: clean(meta.note)});
    }
    // Section 3: the cell of each topic in each profile, the table of the profiles and the blocks.
    const has = (ws, w) => ws.some(v => same(v) === same(w));
    const cell = (t, p) => {
        const audience = t.forWords.length === 0 || t.forWords.some(w => has(p.audiences, w)), variant = t.variantWords.length === 0 || t.variantWords.some(w => has(p.variants, w));
        if (audience && variant) return {inside: true, text: `in: ${t.forWords.length ? 'audience ' + t.forWords.filter(w => has(p.audiences, w)).join(', ') : 'all audiences'}; ${t.variantWords.length ? 'variant ' + t.variantWords.filter(w => has(p.variants, w)).join(', ') : 'all variants'}`};
        return {inside: false, text: 'out: ' + [!audience && 'no audience match', !variant && 'no variant match'].filter(Boolean).join('; ') + (t.required ? '; required topic lost' : '')};
    };
    const grid = topics.map(t => profiles.map(p => cell(t, p)));
    const inside = (ti, pi) => grid[ti][pi].inside;
    const matrixHeaders = ['Topic', 'Required', 'For', 'Variant', ...profiles.map(p => p.title)];
    const matrix = topics.map((t, ti) => [t.title, t.requiredText, t.forWords.length ? t.forWords.join('; ') : 'all', t.variantWords.length ? t.variantWords.join('; ') : 'all', ...profiles.map((_, pi) => grid[ti][pi].text)]);
    const profileHeaders = ['Profile', 'Audiences', 'Variants', 'Policy', 'Topics in', 'Required lost', 'Unresolved references'];
    const profileRows = [], blocks = [];
    profiles.forEach((p, pi) => {
        const inT = topics.filter((_, ti) => inside(ti, pi)), lost = topics.filter((t, ti) => t.required && !inside(ti, pi));
        const problems = refs.filter(r => inside(topics.indexOf(r.a), pi) && !inside(topics.indexOf(r.b), pi));
        profileRows.push([p.title, p.audiences.length ? p.audiences.join('; ') : 'not written', p.variants.length ? p.variants.join('; ') : 'none', p.policy.text, `${inT.length} of ${topics.length}`, String(lost.length), String(problems.length)]);
        const lines = [`Topics (${inT.length} of ${topics.length}): ${inT.length ? inT.map(t => t.title).join('; ') : 'none'}`, `Required topics lost: ${lost.length ? lost.map(t => t.title).join('; ') : 'none'}`];
        if (!problems.length) lines.push('Reference problems: none');
        for (const r of problems) lines.push(`Reference problem: ${r.a.title} refers to ${r.b.title}, which is out. Policy ${p.policy.text}: ${p.policy.word === 'fail' ? 'error' : p.policy.word === 'omit' ? 'the reference is dropped, a warning' : 'policy not read, a warning'}.`);
        blocks.push([p.title, lines]);
    });
    const caption = `${plural(topics.length, 'topic', 'topics')}, ${plural(profiles.length, 'profile', 'profiles')}, ${plural(refs.length, 'reference', 'references')}`;
    const referenceLines = refs.map(r => `${r.a.title} to ${r.b.title}${r.note ? ': ' + r.note : ''}`);
    const noteLines = [...topics.filter(t => t.note).map(t => `${t.title}: ${t.note}`), ...profiles.filter(p => p.note).map(p => `${p.title}: ${p.note}`)];
    // Sections 4 to 6: the layout. Every item is {bounds, texts: [[text, x, y]]}.
    const left = 32, expected = [], add = (px, py, width, height, texts) => expected.push({bounds: {x: px, y: py, width, height}, texts});
    const captionW = whole(caption, 13) + 16; add(left, 64, captionW, 28, [[caption, left + 8, 64 + 19]]);
    let y = 64 + 28, tableWidest = 0;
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
    tbl('Topics by profile', matrixHeaders, matrix);
    tbl('Profiles', profileHeaders, profileRows);
    const wide = Math.max(tableWidest, captionW, 360);
    const section = (title, lines) => {
        if (!lines.length) return;
        y += 16;
        const wrapped = lines.map(l => wrap(l, wide - 24, 11)), h = 15 + 6 + wrapped.reduce((a, w) => a + 14 * w.length + 2, 0), texts = [[title, left, y + 15]];
        let ly = y + 15 + 6; for (const w of wrapped) { w.forEach((l, k) => texts.push([l, left + 12, ly + 11 + 14 * k])); ly += 14 * w.length + 2; }
        add(left, y, wide, h, texts); y += h;
    };
    if (topics.length || profiles.length) section('How this was computed', RULE);
    for (const [title, lines] of blocks) section(title, lines);
    section('References', referenceLines); section('Notes', noteLines); section('Not drawn', notDrawn);
    return {caption, matrix, profileRows, blocks, references: referenceLines, notes: noteLines, notDrawn, expected, wide, dark, noteElements: notesIn.length, topics: topics.length, profiles: profiles.length, refs: refs.length, tableWidest};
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
test('the worked example of the chapter: four topics, two profiles, the cell of each and the blocks', () => {
    const m = model('publish-worked');
    assert.equal(m.caption, '4 topics, 2 profiles, 2 references');
    assert.deepEqual(m.matrix.map(r => r.slice(4)), [['in: all audiences; all variants', 'in: all audiences; all variants'], ['in: audience customers; all variants', 'in: audience customers; all variants'],
        ['in: audience customers; variant web', 'out: no variant match'], ['out: no audience match; no variant match', 'in: audience installers; variant print']]);
    assert.deepEqual(m.profileRows, [['Web', 'customers', 'web', 'omit', '3 of 4', '0', '0'], ['Print', 'customers; installers', 'print', 'fail', '3 of 4', '0', '0']]);
    assert.equal(m.blocks[1][1][0], 'Topics (3 of 4): Safety notes; Getting started; Torque table');
    checkCase('publish-worked');
});
test('the full plan: three profiles, eight topics, six references, notes, and nothing lost or unresolved', () => {
    const m = model('publish-full');
    assert.equal(m.caption, '8 topics, 3 profiles, 6 references');
    assert.deepEqual(m.profileRows.map(r => r.slice(4)), [['5 of 8', '0', '0'], ['7 of 8', '0', '0'], ['5 of 8', '0', '0']]);
    assert.equal(m.references.length, 6); assert.equal(m.notes.length, 4);
    checkCase('publish-full'); checkCase('publish-dark');
});
test('the words of a cell: all, the matched words in the order the topic wrote them, case and spaces ignored, and why a topic is out', () => {
    assert.deepEqual(model('publish-all-in').matrix.map(r => r.slice(4)), [['in: all audiences; all variants', 'in: all audiences; all variants'], ['in: all audiences; all variants', 'in: all audiences; all variants']]);
    assert.equal(model('publish-audience-words').matrix[0][4], 'in: audience guests, press; variant web');
    assert.deepEqual(model('publish-case-spaces').matrix.map(r => r[4]), ['in: audience Staff; variant WEB', 'in: audience contract workers; all variants']);
    assert.equal(model('publish-variant-only').matrix[0][4], 'out: no variant match');
    assert.deepEqual(model('publish-no-variants').matrix.map(r => r[4]), ['in: audience customers; all variants', 'out: no variant match']);
    assert.equal(model('publish-words').profileRows[0][1], 'customers; installers');
    for (const slug of ['publish-all-in', 'publish-audience-words', 'publish-case-spaces', 'publish-variant-only', 'publish-no-variants', 'publish-words']) checkCase(slug);
});
test('a required topic that a profile would drop, an unresolved reference under each policy, and a reference whose source is out', () => {
    const lost = model('publish-required-lost'); assert.equal(lost.matrix[0][5], 'out: no audience match; required topic lost'); assert.deepEqual(lost.profileRows.map(r => r[5]), ['0', '1']); assert.equal(lost.blocks[1][1][1], 'Required topics lost: Warranty terms');
    assert.equal(model('publish-unresolved-fail').blocks[0][1].at(-1), 'Reference problem: Getting started refers to Torque table, which is out. Policy fail: error.');
    assert.equal(model('publish-unresolved-omit').blocks[0][1].at(-1), 'Reference problem: Getting started refers to Torque table, which is out. Policy omit: the reference is dropped, a warning.');
    assert.equal(model('publish-unresolved-policy-missing').blocks[0][1].at(-1), 'Reference problem: Getting started refers to Torque table, which is out. Policy not written: policy not read, a warning.');
    assert.equal(model('publish-policy-wrong').blocks[0][1].at(-1), 'Reference problem: Getting started refers to Torque table, which is out. Policy not read: skip: policy not read, a warning.');
    assert.deepEqual(model('publish-unresolved-source-out').blocks.map(b => b[1].at(-1)), ['Reference problems: none', 'Reference problem: Torque table refers to Getting started, which is out. Policy fail: error.']);
    assert.deepEqual(model('publish-unresolved-fail').profileRows.map(r => r[6]), ['1', '0']);
    for (const slug of ['publish-required-ok', 'publish-required-lost', 'publish-unresolved-fail', 'publish-unresolved-omit', 'publish-unresolved-source-out', 'publish-unresolved-policy-missing', 'publish-policy-wrong', 'publish-required-wrong']) checkCase(slug);
});
test('the limits: six profiles and forty topics are drawn, the rest is written under the tables', () => {
    const r = model('publish-limit-profiles'); assert.equal(r.profiles, 6); assert.ok(r.notDrawn.some(l => l.startsWith('Output 7, profile number 7')));
    const p = model('publish-limit-topics'); assert.equal(p.topics, 40); assert.ok(p.notDrawn.some(l => l.startsWith('Topic 41, topic number 41'))); assert.equal(p.refs, 1);
    checkCase('publish-limit-profiles'); checkCase('publish-limit-topics');
});
test('other cases draw what the chapter says: kinds, missing and wrong values, duplicates, nesting, empty plans, notes, wrapping, large', () => {
    for (const slug of ['publish-kind-topic', 'publish-kind-ref', 'publish-missing-topic-title', 'publish-missing-profile-title', 'publish-missing-audiences', 'publish-link-self', 'publish-link-profile', 'publish-duplicate-topic', 'publish-duplicate-ref',
        'publish-unused', 'publish-profile-empty', 'publish-outside-profile', 'publish-outside-topic', 'publish-empty', 'publish-no-profile', 'publish-no-topic', 'publish-single', 'publish-notes', 'publish-notes-element', 'publish-long', 'publish-grid']) checkCase(slug);
});
test('nothing is dropped silently and nothing is run: the lines under the tables say what was not counted', () => {
    assert.deepEqual(model('publish-duplicate-ref').notDrawn, ['Getting started to Mounting, note Second text: written twice, counted once']);
    assert.deepEqual(model('publish-kind-ref').notDrawn, ['Getting started to Mounting, note Whole chapter: kind includes, not a reference, not counted']);
    assert.deepEqual(model('publish-link-self').notDrawn, ['Getting started to Getting started: from a topic to itself, not counted']);
    assert.deepEqual(model('publish-link-profile').notDrawn, ['Getting started to Web, note Published here: not from a topic to a topic, not counted']);
    assert.equal(model('publish-empty').expected.length, 1); assert.equal(model('publish-empty').caption, '0 topics, 0 profiles, 0 references'); assert.equal(model('publish-single').caption, '1 topic, 1 profile, 0 references');
});
