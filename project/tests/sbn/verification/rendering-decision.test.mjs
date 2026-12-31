import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';

// Recomputes the worked example and other cases of standard/presentation/rendering-decision-history.md. The model is written from the chapter, not from the code or from the shared module: it reads the decisions, what they hold and the
// supersessions from the authored data of the case, counts them (section 3), sizes the cards (section 4), places the brackets (section 5) and the table (section 6), then looks for the item, the text and the position of the model in the
// committed scene of the case. The inputs are the conformance cases themselves (tooling/website/conformance-cases.mjs).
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
const STATUSES = ['proposed', 'accepted', 'rejected', 'superseded'];
const LEGAL = 'A file you can edit is a record, not legal proof.', LEGEND = 'An arrow runs from a decision to the older decision it supersedes.';
const LIMIT = {alternative: 6, approval: 6, evidence: 8, change: 8};
// Section 1 and 2: what is read.
export function model(slug) {
    const c = cases.find(x => x.slug === slug), byId = new Map(c.elements.map(e => [e.id, e])), dark = c.view?.style?.theme === 'night';
    const x = e => e.def?.metadata?.x_decision ?? {}, str = v => v === undefined || v === null ? '' : String(v).trim();
    const containers = c.elements.filter(e => e.role === 'container');
    const holder = new Map(); for (const d of containers) for (const m of d.def?.members ?? []) { const id = m.id.replace('conf::', ''); if (byId.get(id)?.role === 'object' && !holder.has(id)) holder.set(id, d.id); }
    const drawn = containers.slice(0, 20), index = new Map(drawn.map((d, i) => [d.id, i]));
    const decisions = drawn.map((d, i) => {
        const kids = (d.def?.members ?? []).map(m => byId.get(m.id.replace('conf::', ''))).filter(e => e && e.role === 'object' && holder.get(e.id) === d.id);
        const of = kind => kids.filter(e => str(x(e).kind) === kind).slice(0, LIMIT[kind]);
        const alternatives = of('alternative').map(e => ({title: str(e.title), reason: str(x(e).reason), chosen: str(x(e).chosen) === 'yes'}));
        const approvals = of('approval').map(e => ({name: str(e.title), role: str(x(e).role), date: str(x(e).date)}));
        const evidence = of('evidence').map(e => str(e.title)).filter(Boolean), changes = of('change').map(e => str(e.title)).filter(Boolean);
        const status = STATUSES.includes(str(x(d).status)) ? str(x(d).status) : '';
        return {el: d, number: i + 1, title: str(d.title), date: str(x(d).date), status, statusWritten: str(x(d).status), question: str(x(d).question), rationale: str(x(d).rationale), alternatives, approvals, evidence, changes, supersedes: [], supersededBy: []};
    });
    // The supersessions that are read: two different drawn decisions, once for each ordered pair, kind supersedes or none, at most 24.
    const pairs = new Set(), links = [];
    for (const r of c.relations ?? []) {
        const f = index.get(r.from), t = index.get(r.to), kind = str(r.def?.metadata?.x_decision?.kind);
        if (f === undefined || t === undefined || f === t || (kind && kind !== 'supersedes') || pairs.has(f + ':' + t) || links.length >= 24) continue;
        pairs.add(f + ':' + t); links.push({from: f, to: t});
    }
    // A link is on a cycle when the closure of the links takes the older decision back to the newer one (Floyd and Warshall, not a search).
    const n = decisions.length, reach = Array.from({length: n}, () => Array(n).fill(false)); for (const l of links) reach[l.from][l.to] = true;
    for (let k = 0; k < n; k++) for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (reach[i][k] && reach[k][j]) reach[i][j] = true;
    for (const l of links) { l.cycle = reach[l.to][l.from]; decisions[l.from].supersedes.push(l.to + 1); decisions[l.to].supersededBy.push(l.from + 1); }
    const sums = {alternatives: decisions.reduce((a, d) => a + d.alternatives.length, 0), approvals: decisions.reduce((a, d) => a + d.approvals.length, 0), evidence: decisions.reduce((a, d) => a + d.evidence.length, 0), changes: decisions.reduce((a, d) => a + d.changes.length, 0)};
    const counts = STATUSES.map(w => decisions.filter(d => d.status === w).length);
    const caption = `${plural(n, 'decision', 'decisions')}, ${plural(sums.alternatives, 'alternative', 'alternatives')}, ${plural(sums.approvals, 'approval', 'approvals')}, ${plural(links.length, 'supersession', 'supersessions')}`;
    // The checks (section 3), in the order of the decisions.
    const checks = [], inCycle = new Set(links.filter(l => l.cycle).flatMap(l => [l.from, l.to]));
    for (const d of decisions) {
        const label = `D${d.number} ${d.title || 'no title'}`;
        if (d.status === 'accepted' && !d.alternatives.some(a => a.chosen)) checks.push(`${label}: no choice`);
        if (d.status === 'accepted' && !d.approvals.length) checks.push(`${label}: no approval`);
        if (d.status === 'superseded' && !d.supersededBy.length) checks.push(`${label}: no successor`);
        if (d.status === 'accepted' && d.supersededBy.length) checks.push(`${label}: status words disagree (accepted, but superseded by ${d.supersededBy.map(v => 'D' + v).join(', ')})`);
    }
    if (inCycle.size) checks.push(`Supersession cycle: ${[...inCycle].sort((a, b) => a - b).map(i => 'D' + (i + 1)).join(', ')}`);
    const out = {c, dark, decisions, links, counts, sums, caption, checks, wrap, estimate, whole, widest, left: 32, top: 64};
    // Section 1: the fixed lines under the caption.
    out.yA = 64 + 28 + 12; out.yC = out.yA + 15 + 12 + (links.length ? 14 + 12 : 0);
    if (!n) return out;
    // Section 4: the cards.
    const stampOf = d => d.status ? d.status : d.statusWritten ? d.statusWritten + ' (not read)' : 'status not written';
    const dateOf = d => d.date ? 'dated ' + d.date : 'no date', questionOf = d => d.question ? 'Question: ' + d.question : 'Question not written', reasonOf = r => r ? 'Reason: ' + r : 'reason not written', cell = v => v || 'not written';
    const need = [440];
    for (const d of decisions) {
        need.push(24 + widest(d.title || 'no title', 13), 24 + whole(stampOf(d), 11) + 16 + 8 + widest(dateOf(d), 11), 24 + widest(questionOf(d), 11), 24 + widest(d.rationale, 11));
        for (const a of d.alternatives) need.push(24 + 60 + Math.max(widest(a.title || 'no text', 12), widest(reasonOf(a.reason), 11)));
        for (const t of d.evidence) need.push(24 + 16 + widest(t, 11));
        for (const t of d.changes) need.push(24 + 18 + widest(t, 11));
        for (const p of d.approvals) need.push(24 + Math.ceil((widest(cell(p.name), 11) + 12) / .4), 24 + Math.ceil((widest(cell(p.role), 11) + 12) / .35), 24 + Math.ceil((widest(cell(p.date), 11) + 12) / .25));
    }
    const W = Math.max(...need), inner = W - 24, cardX = out.left + 40;
    // Section 5: the lanes and the number of ends on each card.
    const lanes = links.map((l, i) => ({l, i})).sort((a, b) => Math.abs(a.l.to - a.l.from) - Math.abs(b.l.to - b.l.from) || a.i - b.i).map(o => o.l);
    const ends = decisions.map(() => 0), rank = []; lanes.forEach((l, k) => { rank[k] = {from: ends[l.from]++, to: ends[l.to]++}; });
    const texts = [], heights = [];
    for (const d of decisions) {
        const t = []; let cur = 8; const x0 = cardX + 12;
        const tl = wrap(d.title || 'no title', inner, 13); tl.forEach((l, k) => t.push([l, x0, cur + 13 + 17 * k])); cur += 17 * tl.length;
        const sw = whole(stampOf(d), 11) + 16, dl = wrap(dateOf(d), inner - sw - 8, 11); t.push([stampOf(d), x0 + 8, cur + 15]); dl.forEach((l, k) => t.push([l, x0 + sw + 8, cur + 15 + 14 * k])); cur += Math.max(22, 4 + 14 * dl.length) + 4;
        const ql = wrap(questionOf(d), inner, 11); ql.forEach((l, k) => t.push([l, x0, cur + 11 + 14 * k])); cur += 14 * ql.length + 6;
        const head = s => { t.push([s, x0, cur + 11]); cur += 16; };
        if (d.alternatives.length) {
            head('Alternatives');
            d.alternatives.forEach((a, i) => {
                const al = wrap(a.title || 'no text', inner - 60, 12), rl = wrap(reasonOf(a.reason), inner - 60, 11), h = Math.max(16, 15 * al.length + 14 * rl.length);
                if (a.chosen) t.push(['chosen', x0 + 26, cur + 12]);
                al.forEach((l, k) => t.push([l, x0 + 60, cur + 12 + 15 * k])); rl.forEach((l, k) => t.push([l, x0 + 60, cur + 15 * al.length + 11 + 14 * k]));
                cur += h + (i < d.alternatives.length - 1 ? 6 : 0);
            }); cur += 6;
        }
        if (d.rationale) { head('Rationale'); const rl = wrap(d.rationale, inner, 11); rl.forEach((l, k) => t.push([l, x0, cur + 11 + 14 * k])); cur += 14 * rl.length + 6; }
        if (d.evidence.length) {
            head('Evidence'); let cx = 0, rowH = 0, rowTop = cur;
            for (const e of d.evidence) {
                const single = whole(e, 11) + 16 <= inner, lines = single ? [e] : wrap(e, inner - 16, 11), cw = single ? whole(e, 11) + 16 : inner, ch = 8 + 14 * lines.length;
                if (cx > 0 && cx + cw > inner) { rowTop += rowH + 6; cx = 0; rowH = 0; }
                lines.forEach((l, k) => t.push([l, x0 + cx + 8, rowTop + 4 + 11 + 14 * k])); cx += cw + 6; rowH = Math.max(rowH, ch);
            }
            cur = rowTop + rowH + 6;
        }
        if (d.changes.length) {
            head('Changes made');
            d.changes.forEach((e, i) => { const cl = wrap(e, inner - 18, 11); t.push([`${i + 1}.`, x0, cur + 11]); cl.forEach((l, k) => t.push([l, x0 + 18, cur + 11 + 14 * k])); cur += 14 * cl.length + (i < d.changes.length - 1 ? 2 : 0); });
            cur += 6;
        }
        if (d.approvals.length) {
            head('Approvals');
            const ca = Math.ceil(inner * .4), cr = Math.ceil(inner * .35), cd = inner - ca - cr, xs = [x0, x0 + ca, x0 + ca + cr], ws = [ca, cr, cd];
            ['Approver', 'Role', 'Date'].forEach((s, k) => t.push([s, xs[k] + 6, cur + 15])); cur += 22;
            for (const p of d.approvals) {
                const cols = [wrap(cell(p.name), ca - 12, 11), wrap(cell(p.role), cr - 12, 11), wrap(cell(p.date), cd - 12, 11)], h = Math.max(24, 12 + 14 * Math.max(...cols.map(v => v.length)));
                cols.forEach((ls, k) => ls.forEach((l, m) => t.push([l, xs[k] + 6, cur + 6 + 11 + 14 * m]))); cur += h;
            }
            cur += 6;
        }
        texts.push(t); heights.push(Math.max(cur + 2, 14 + 8 * Math.max(0, ends[d.number - 1] - 1) + 14));
    }
    const tops = []; let cy = out.yC; heights.forEach(h => { tops.push(cy); cy += h + 16; });
    Object.assign(out, {W, inner, cardX, lanes, rank, texts, heights, tops, yBottom: cy - 16, R: cardX + W, stampOf});
    // Section 6: the table.
    const heads = ['No.', 'Decision', 'Status', 'Alternatives', 'Chosen', 'Approvals', 'Evidence', 'Changes', 'Supersedes', 'Superseded by'], list = a => a.length ? a.map(v => 'D' + v).join(', ') : 'none';
    const rows = [...decisions.map(d => ({cells: ['D' + d.number, d.title || 'no title', stampOf(d), String(d.alternatives.length), d.alternatives.filter(a => a.chosen).map(a => a.title || 'no text').join(', ') || 'none', String(d.approvals.length), String(d.evidence.length), String(d.changes.length), list(d.supersedes), list(d.supersededBy)], heavy: false})),
        {cells: ['', 'All decisions', '', String(sums.alternatives), '', String(sums.approvals), String(sums.evidence), String(sums.changes), '', ''], heavy: true}];
    const mins = [44, 140, 80, 56, 100, 56, 56, 56, 80, 80], cw = heads.map((h, i) => Math.max(mins[i], 12 + Math.max(widest(h, 11), ...rows.map(r => widest(r.cells[i], 12)))));
    const tw = cw.reduce((a, b) => a + b, 0), cx = i => out.left + cw.slice(0, i).reduce((a, b) => a + b, 0);
    const hl = heads.map((h, i) => wrap(h, cw[i] - 12, 11)), hT = Math.max(24, 12 + 14 * Math.max(...hl.map(l => l.length))), yT = out.yBottom + 24;
    let y = yT + 15 + 6 + hT; const rowItems = rows.map(r => { const cl = r.cells.map((v, i) => wrap(v, cw[i] - 12, 12)), h = Math.max(28, 12 + 15 * Math.max(1, ...cl.map(l => l.length))), item = {...r, cl, y, h}; y += h; return item; });
    Object.assign(out, {heads, rows: rowItems, cw, cx, tw, hl, hT, yT, tableEnd: y, wide: Math.max(Math.max(whole(caption, 13) + 16, whole(LEGAL, 12), 360, links.length ? whole(LEGEND, 11) : 0), 40 + W + (lanes.length ? 22 * lanes.length + 2 : 0), tw)});
    return out;
}
const near = (a, b) => Math.abs(a - b) < .6;
const items = scene => scene.items.slice(1);
const textsOf = item => item.primitives.filter(p => p.kind === 'text').flatMap(p => p.runs);
const itemAt = (scene, x, y, w, h) => items(scene).find(i => near(i.bounds.x, x) && near(i.bounds.y, y) && near(i.bounds.width, w) && near(i.bounds.height, h));
function checkCase(slug) {
    const m = model(slug), scene = load(slug);
    assert.ok(items(scene).some(i => textsOf(i).some(r => r.text === m.caption && near(r.x, 40) && near(r.y, 64 + 19))), `${slug}: caption ${m.caption}`);
    assert.ok(items(scene).some(i => textsOf(i).some(r => r.text === LEGAL && near(r.x, m.left) && near(r.y, m.yA + 12))), `${slug}: the fixed note`);
    assert.equal(items(scene).some(i => textsOf(i).some(r => r.text === LEGEND)), m.links.length > 0, `${slug}: the line about the arrows`);
    if (!m.decisions.length) return m;
    m.decisions.forEach((d, i) => {
        const card = itemAt(scene, m.cardX, m.tops[i], m.W, m.heights[i]); assert.ok(card, `${slug}: the card of D${d.number}`);
        assert.deepEqual(textsOf(card).map(r => [r.text, r.x, r.y].join('|')), m.texts[i].map(([s, x, y]) => [s, x, m.tops[i] + y].join('|')), `${slug}: the text of D${d.number}`);
        const palette = m.dark ? {proposed: '#4a3410', accepted: '#1a3d2b', rejected: '#5b1f1f', superseded: '#16233a'} : {proposed: '#fef3c7', accepted: '#dcfce7', rejected: '#fee2e2', superseded: '#e2e8f0'};
        const fills = card.primitives.filter(p => p.paint?.fill).map(p => p.paint.fill);
        assert.ok(fills.includes(palette[d.status] ?? (m.dark ? '#394b63' : '#ffffff')), `${slug}: the stamp of D${d.number}`);
    });
    // The number badges and the spine.
    const spine = itemAt(scene, m.left, m.tops[0] + 6, 28, m.tops[m.decisions.length - 1] + 26 - (m.tops[0] + 6)); assert.ok(spine, `${slug}: the spine`);
    assert.deepEqual(textsOf(spine).map(r => [r.text, r.x, r.y].join('|')), m.decisions.map((d, i) => ['D' + d.number, m.left + 14, m.tops[i] + 6 + 14].join('|')), `${slug}: the badges`);
    // The brackets.
    m.lanes.forEach((l, k) => {
        const lx = m.R + 16 + 22 * k, yf = m.tops[l.from] + 14 + 8 * m.rank[k].from, yt = m.tops[l.to] + 14 + 8 * m.rank[k].to;
        const item = itemAt(scene, m.R, Math.min(yf, yt) - 5, lx - m.R + 2, Math.abs(yt - yf) + 10); assert.ok(item, `${slug}: the bracket ${l.from} to ${l.to}`);
        assert.ok(item.primitives.some(p => p.kind === 'path' && p.d === `M${m.R},${yf}H${lx}V${yt}H${m.R + 10}`), `${slug}: the path of the bracket ${k}`);
        const stroke = item.primitives.find(p => p.kind === 'path' && p.d.startsWith('M'))?.paint?.stroke; assert.equal(stroke, l.cycle ? '#dc2626' : (m.dark ? '#93a8c1' : '#64748b'), `${slug}: the colour of the bracket ${k}`);
        assert.equal(Boolean(item.primitives.find(p => p.kind === 'path' && p.d.startsWith('M'))?.paint?.['stroke-dasharray']), l.cycle, `${slug}: the cycle is dashed`);
    });
    // The table.
    const head = itemAt(scene, m.left, m.yT + 21, m.tw, m.hT); assert.ok(head, `${slug}: the head of the table`);
    assert.deepEqual(textsOf(head).map(r => [r.text, r.x].join('|')), m.heads.flatMap((h, i) => m.hl[i].map(l => [l, m.cx(i) + 6].join('|'))), `${slug}: the headings`);
    for (const r of m.rows) {
        const item = itemAt(scene, m.left, r.y, m.tw, r.h); assert.ok(item, `${slug}: the table row ${r.cells[1]}`);
        const expected = r.cells.flatMap((v, i) => [3, 5, 6, 7].includes(i) ? (v ? [[v, m.cx(i) + m.cw[i] / 2, r.y + r.h / 2 + 4].join('|')] : []) : r.cl[i].map((l, k) => [l, m.cx(i) + 6, r.y + 6 + 12 + 15 * k].join('|')));
        assert.deepEqual(textsOf(item).map(t => [t.text, t.x, t.y].join('|')), expected, `${slug}: the row ${r.cells[1]}`);
    }
    const statusText = 'Status: ' + STATUSES.map((w, i) => `${m.counts[i]} ${w}`).join(', ');
    assert.ok(items(scene).some(i => textsOf(i).some(r => r.text === statusText && near(r.x, m.left) && near(r.y, m.tableEnd + 8 + 12))), `${slug}: the status counts: ${statusText}`);
    const checkItem = items(scene).find(i => textsOf(i)[0]?.text === 'Checks');
    if (m.checks.length) { assert.ok(checkItem, `${slug}: the Checks section`); assert.equal(textsOf(checkItem).slice(1).map(r => r.text).join(' '), m.checks.join(' '), `${slug}: the checks`); }
    else assert.equal(checkItem, undefined, `${slug}: no Checks section`);
    return m;
}
test('the worked example of the chapter: three decisions, one supersession, the counts and no check', () => {
    const m = checkCase('decision-worked');
    assert.equal(m.caption, '3 decisions, 5 alternatives, 3 approvals, 1 supersession');
    assert.deepEqual(m.counts, [1, 1, 0, 1]); assert.deepEqual(m.sums, {alternatives: 5, approvals: 3, evidence: 1, changes: 1});
    assert.deepEqual(m.decisions.map(d => [d.supersedes, d.supersededBy]), [[[], [2]], [[1], []], [[], []]]);
    assert.deepEqual(m.checks, []); assert.equal(m.W, 440); assert.equal(m.lanes.length, 1);
});
test('a full history, one decision, bare decisions, every status, a chain and skipping supersessions', () => { for (const slug of ['decision-full', 'decision-one', 'decision-bare', 'decision-statuses', 'decision-chain', 'decision-skip']) checkCase(slug); });
test('supersessions that skip: shorter spans first, then the order written; two ends on one card are ranked by lane', () => {
    const m = checkCase('decision-skip'); assert.deepEqual(m.lanes.map(l => [l.from, l.to]), [[1, 0], [2, 0], [3, 0]].sort((a, b) => (a[0] - a[1]) - (b[0] - b[1]))); assert.deepEqual(m.rank.map(r => r.to), [0, 1, 2]);
    const c = checkCase('decision-chain'); assert.deepEqual(c.lanes.map(l => [l.from, l.to]), [[3, 2], [2, 1], [1, 0]]);
});
test('evidence chips, changes, approvals, notes, long names, the note element, the large history and the night theme', () => {
    for (const slug of ['decision-evidence', 'decision-changes', 'decision-approvals', 'decision-notes', 'decision-long', 'decision-note-element', 'decision-grid', 'decision-dark']) checkCase(slug);
    const g = model('decision-grid'); assert.equal(g.decisions.length, 8); assert.equal(g.lanes.length, 5); assert.ok(g.decisions.some(d => d.alternatives.length === 3));
});
test('what is wrong is drawn or left out as the chapter says', () => {
    for (const slug of ['decision-kind-decision', 'decision-status-word', 'decision-missing', 'decision-duplicate-title', 'decision-kind-inside', 'decision-outside', 'decision-alt-missing', 'decision-chosen-word', 'decision-two-chosen', 'decision-approval-missing', 'decision-text-missing', 'decision-link-kind', 'decision-link-ends', 'decision-link-twice', 'decision-cycle', 'decision-no-choice', 'decision-no-successor', 'decision-status-disagree', 'decision-limit', 'decision-limit-decisions', 'decision-empty']) checkCase(slug);
    const s = model('decision-status-word'); assert.deepEqual(s.counts, [1, 0, 0, 0]);
    const k = model('decision-link-kind'); assert.equal(k.links.length, 0); const e = model('decision-link-ends'); assert.equal(e.links.length, 0); const t = model('decision-link-twice'); assert.equal(t.links.length, 1);
    const l = model('decision-limit'); assert.deepEqual([l.decisions[0].alternatives.length, l.decisions[0].approvals.length, l.decisions[0].evidence.length, l.decisions[0].changes.length], [6, 6, 8, 8]);
    assert.equal(model('decision-limit-decisions').decisions.length, 20);
    const two = model('decision-two-chosen'); assert.equal(two.decisions[0].alternatives.filter(a => a.chosen).length, 2); assert.equal(model('decision-chosen-word').decisions[0].alternatives.filter(a => a.chosen).length, 0);
});
test('the plain checks are written in their words, a cycle is drawn dashed in red, and every other bracket in the slate colour', () => {
    assert.deepEqual(model('decision-no-choice').checks, ['D1 Use a database: no choice', 'D1 Use a database: no approval']);
    assert.deepEqual(model('decision-no-successor').checks, ['D1 Old: no successor']);
    assert.deepEqual(model('decision-status-disagree').checks, ['D1 Old: status words disagree (accepted, but superseded by D2)']);
    const c = model('decision-cycle'); assert.deepEqual(c.links.map(l => l.cycle), [true, true, true, false]); assert.deepEqual(c.checks, ['Supersession cycle: D1, D2, D3']);
});
test('stamps take the status fills of the chapter under a light theme and the deep ones under a dark theme', () => {
    const fillsOf = slug => new Set(items(load(slug)).flatMap(i => i.primitives.filter(p => p.kind === 'path' && p.paint?.fill).map(p => p.paint.fill)));
    const light = fillsOf('decision-statuses'), dark = fillsOf('decision-dark');
    for (const f of ['#fef3c7', '#dcfce7', '#fee2e2', '#e2e8f0']) assert.ok(light.has(f), 'light: ' + f);
    for (const f of ['#4a3410', '#1a3d2b', '#16233a']) assert.ok(dark.has(f), 'dark: ' + f);
    for (const f of ['#fef3c7', '#fee2e2', '#dcfce7']) assert.ok(!dark.has(f), 'dark: no light status fill is left under the dark theme: ' + f);
});
