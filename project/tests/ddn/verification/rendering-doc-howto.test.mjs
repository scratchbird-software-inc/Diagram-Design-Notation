import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';

// Recomputes the worked example and other cases of standard/presentation/rendering-doc-howto.md. The model is written from the chapter, not from the code or from the shared module: it reads the goal, the prerequisites, the steps and the
// alternatives from the authored data of the case (section 1), counts what the chapter says (section 3), sizes the column, the goal banner, the checklist, the step cards and the alternative cards (sections 4 and 5), places the arrows
// (section 6) and the counts (section 7), then looks for the item, the text and the position of the model in the committed scene of the case. The inputs are the conformance cases themselves (tooling/website/conformance-cases.mjs).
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
const readNumber = t => /^[1-9]\d?$/.test(t) ? Number(t) : undefined;
const actionOf = s => s.action || 'no action written', checkOf = s => s.check ? 'Check: ' + s.check : '', chipOf = s => s.runbook ? 'Runbook: ' + s.runbook : '';
const chipW = t => whole(t, 11) + 12;
// Section 1 and 2: what is read.
export function model(slug) {
    const c = cases.find(x => x.slug === slug), byId = new Map(c.elements.map(e => [e.id, e])), dark = c.view?.style?.theme === 'night';
    const x = e => e.def?.metadata?.x_howto ?? {}, str = v => v === undefined || v === null ? '' : String(v).trim();
    const containers = c.elements.filter(e => e.role === 'container'), objects = c.elements.filter(e => e.role === 'object');
    const holder = new Map(); for (const k of containers) for (const m of k.def?.members ?? []) { const id = m.id.replace('conf::', ''); if (byId.get(id)?.role === 'object' && !holder.has(id)) holder.set(id, k.id); }
    const readAlts = new Set(containers.filter(k => str(x(k).kind) === 'alternative').map(k => k.id));
    const take = list => {
        const seen = new Set(), out = [];
        for (const e of list) {
            const n = readNumber(str(x(e).order)); if (n === undefined || seen.has(n)) continue; seen.add(n);
            out.push({id: e.id, order: n, action: str(e.title), check: str(x(e).check), runbook: str(x(e).runbook)});
        }
        return out.sort((a, b) => a.order - b.order);
    };
    const kindOf = e => str(x(e).kind);
    const goals = objects.filter(e => !holder.has(e.id) && kindOf(e) === 'goal' && str(e.title)), goal = goals.length ? {text: str(goals[0].title)} : undefined;
    const prereqs = objects.filter(e => !holder.has(e.id) && kindOf(e) === 'prerequisite' && str(e.title)).map(e => str(e.title));
    const steps = take(objects.filter(e => !holder.has(e.id) && kindOf(e) === 'step')).map(s => ({...s, alts: []}));
    for (const k of containers) {
        if (!readAlts.has(k.id)) continue;
        const target = steps.find(s => s.order === readNumber(str(x(k).step))); if (!target) continue;
        const held = (k.def?.members ?? []).map(m => byId.get(m.id.replace('conf::', ''))).filter(e => e && holder.get(e.id) === k.id && kindOf(e) === 'step');
        target.alts.push({name: str(k.title), when: str(x(k).use_when), steps: take(held).slice(0, 5)});
    }
    const allAlts = steps.flatMap(s => s.alts), n = steps.length;
    const withCheck = steps.filter(s => s.check).length, withRunbook = steps.filter(s => s.runbook).length, withAlt = steps.filter(s => s.alts.length).length, altSteps = allAlts.reduce((a, k) => a + k.steps.length, 0);
    const caption = `${plural(prereqs.length, 'prerequisite', 'prerequisites')}, ${plural(n, 'step', 'steps')}, ${plural(allAlts.length, 'alternative', 'alternatives')}`;
    const out = {c, dark, goal, prereqs, steps, allAlts, caption, withCheck, withRunbook, withAlt, altSteps, n};
    // Section 4: the width of the main column.
    const left = 32, top = 64, goalText = goal ? goal.text : 'no goal written', drawGoal = !!goal || n > 0 || prereqs.length > 0;
    const need = []; if (drawGoal) need.push(24 + widest(goalText, 13));
    for (const p of prereqs) need.push(44 + widest(p, 12));
    for (const s of steps) need.push(40 + 24 + Math.max(widest(actionOf(s), 12), widest(checkOf(s), 11), s.runbook ? chipW(chipOf(s)) : 0));
    const colW = Math.max(300, ...need), cardW = colW - 40, textW = cardW - 24;
    const altNeed = [];
    for (const k of allAlts) { altNeed.push(24 + widest(k.name || 'no name written', 12), 24 + widest('Use instead when: ' + (k.when || 'not written'), 11), 24 + widest('no steps written', 11)); for (const t of k.steps) altNeed.push(24 + Math.max(widest(`${t.order}. ${actionOf(t)}`, 11), widest(checkOf(t), 11), t.runbook ? chipW(chipOf(t)) : 0)); }
    const altW = Math.max(240, ...altNeed), altTextW = altW - 24, altX = left + colW + 48, wide = Math.max(whole(caption, 13) + 16, 360, allAlts.length ? colW + 48 + altW : colW);
    Object.assign(out, {left, top, colW, cardW, textW, altW, altTextW, altX, wide, goalText, drawGoal});
    let y = top + 28 + 16, yEnd = top + 28;
    if (drawGoal) { const gl = wrap(goalText, colW - 24, 13), h = 12 + 14 + 4 + 17 * gl.length; out.goalBox = {y, h, gl}; y += h; yEnd = y; }
    out.prereqRows = [];
    if (prereqs.length) { y += 16; out.prereqTitle = y; y += 21; for (const p of prereqs) { const ls = wrap(p, colW - 44, 12), h = 6 + 15 * ls.length; out.prereqRows.push({text: p, ls, y, h}); y += h; } yEnd = y; }
    if (n) {
        y += 16; out.stepsTitle = y; y += 21;
        const cards = steps.map(s => { const a = wrap(actionOf(s), textW, 12), cl = s.check ? wrap(checkOf(s), textW, 11) : [], chip = chipOf(s); return {s, a, cl, chip, h: Math.max(28, 12 + 15 * a.length + (cl.length ? 4 + 14 * cl.length : 0) + (chip ? 26 : 0))}; });
        const alts = steps.map(s => s.alts.map(k => {
            const nm = wrap(k.name || 'no name written', altTextW, 12), wh = wrap('Use instead when: ' + (k.when || 'not written'), altTextW, 11);
            const ts = k.steps.map(t => { const sa = wrap(`${t.order}. ${actionOf(t)}`, altTextW, 11), sc = t.check ? wrap(checkOf(t), altTextW, 11) : [], chip = chipOf(t); return {t, sa, sc, chip, h: 14 * (sa.length + sc.length) + (chip ? 24 : 0)}; });
            return {k, nm, wh, ts, h: 12 + 15 * nm.length + 2 + 14 * wh.length + 4 + (ts.length ? ts.reduce((a, q) => a + q.h, 0) + 4 * (ts.length - 1) : 14)};
        }));
        const stack = alts.map(as => as.length ? as.reduce((a, k) => a + k.h, 0) + 8 * (as.length - 1) : 0), rowH = cards.map((cd, i) => Math.max(cd.h, stack[i])), rowTop = [];
        let ry = y; rowH.forEach(h => { rowTop.push(ry); ry += h + 24; });
        Object.assign(out, {cards, alts, rowH, rowTop}); y = rowTop[n - 1] + rowH[n - 1]; yEnd = y;
    }
    // Section 7: the counts.
    const bandText = wide - 24; out.bandText = bandText;
    const counts = n ? [`Steps with a check: ${withCheck} of ${n}`, `Steps with a runbook reference: ${withRunbook} of ${n}`, `Steps with an alternative: ${withAlt} of ${n}`, `Alternative steps: ${altSteps}`,
        'How this was counted: each number counts what is written here; a step has an alternative when an alternative names its number. Nothing is run, ticked or graded.'] : [];
    out.counts = counts; out.countsY = yEnd + 16; out.countLines = counts.map(l => wrap(l, bandText, 11));
    out.countsH = counts.length ? 15 + 6 + out.countLines.reduce((a, w) => a + 14 * w.length + 2, 0) : 0; out.yEnd = yEnd;
    return out;
}
const near = (a, b) => Math.abs(a - b) < .6;
const items = scene => scene.items.slice(1);
const textsOf = item => item.primitives.filter(p => p.kind === 'text').flatMap(p => p.runs);
const itemAt = (scene, x, y, w, h) => items(scene).find(i => near(i.bounds.x, x) && near(i.bounds.y, y) && near(i.bounds.width, w) && near(i.bounds.height, h));
const row = r => [r.text, r.x, r.y].join('|');
function checkCase(slug) {
    const m = model(slug), scene = load(slug), {left} = m;
    assert.ok(items(scene).some(i => textsOf(i).some(r => r.text === m.caption)), `${slug}: caption ${m.caption}`);
    if (m.drawGoal) {
        const g = itemAt(scene, left, 108, m.colW, m.goalBox.h); assert.ok(g, `${slug}: the goal banner`);
        assert.deepEqual(textsOf(g).map(row), ['Goal|44|' + (108 + 17), ...m.goalBox.gl.map((l, k) => `${l}|44|${108 + 6 + 14 + 4 + 13 + 17 * k}`)], `${slug}: the goal text`);
        assert.equal(g.primitives.some(p => p.paint?.['stroke-dasharray'] === '4 3'), !m.goal, `${slug}: the banner is dashed when no goal is written`);
    }
    if (m.prereqRows.length) {
        assert.ok(itemAt(scene, left, m.prereqTitle, whole('Prerequisites', 13), 15), `${slug}: the heading of the checklist`);
        for (const r of m.prereqRows) {
            const item = itemAt(scene, left, r.y, m.colW, r.h); assert.ok(item, `${slug}: the prerequisite ${r.text}`);
            assert.deepEqual(textsOf(item).map(row), r.ls.map((l, k) => `${l}|64|${r.y + 3 + 12 + 15 * k}`), `${slug}: the text of ${r.text}`);
            assert.ok(item.primitives.some(p => p.kind === 'rect' && near(p.bounds.x, 44) && near(p.bounds.y, r.y + 3) && near(p.bounds.width, 12) && near(p.bounds.height, 12)), `${slug}: the empty box of ${r.text}`);
        }
    }
    if (m.n) {
        assert.ok(itemAt(scene, left, m.stepsTitle, whole('Procedure', 13), 15), `${slug}: the heading of the procedure`);
        m.steps.forEach((s, i) => {
            const t = m.rowTop[i], cd = m.cards[i], circle = itemAt(scene, left, t, 28, 28); assert.ok(circle, `${slug}: the number of step ${s.order}`);
            assert.deepEqual(textsOf(circle).map(row), [`${s.order}|46|${t + 18}`], `${slug}: the number ${s.order}`);
            const card = itemAt(scene, left + 40, t, m.cardW, cd.h); assert.ok(card, `${slug}: the card of step ${s.order}`);
            let ty = t + 6; const expected = [];
            cd.a.forEach((l, k) => expected.push(`${l}|84|${ty + 12 + 15 * k}`)); ty += 15 * cd.a.length;
            if (cd.cl.length) { ty += 4; cd.cl.forEach((l, k) => expected.push(`${l}|84|${ty + 11 + 14 * k}`)); ty += 14 * cd.cl.length; }
            if (cd.chip) { ty += 6; expected.push(`${cd.chip}|90|${ty + 14}`); }
            assert.deepEqual(textsOf(card).map(row), expected, `${slug}: the text of the card of step ${s.order}`);
            if (i < m.n - 1) {
                const ya = t + 28, tip = m.rowTop[i + 1], spine = itemAt(scene, 42, ya, 8, tip - ya); assert.ok(spine, `${slug}: the arrow after step ${s.order}`);
                assert.ok(spine.primitives.some(p => p.kind === 'path' && p.d === `M46,${ya}L46,${tip - 10}`), `${slug}: the line of the arrow after step ${s.order}`);
            }
            let ay = t;
            m.alts[i].forEach((k, j) => {
                const card = itemAt(scene, m.altX, ay, m.altW, k.h); assert.ok(card, `${slug}: the alternative ${k.k.name} of step ${s.order}`);
                let y = ay + 6; const exp = [];
                k.nm.forEach((l, q) => exp.push(`${l}|${m.altX + 12}|${y + 12 + 15 * q}`)); y += 15 * k.nm.length + 2;
                k.wh.forEach((l, q) => exp.push(`${l}|${m.altX + 12}|${y + 11 + 14 * q}`)); y += 14 * k.wh.length + 4;
                if (!k.ts.length) exp.push(`no steps written|${m.altX + 12}|${y + 11}`);
                for (const q of k.ts) {
                    q.sa.forEach((l, r) => exp.push(`${l}|${m.altX + 12}|${y + 11 + 14 * r}`)); y += 14 * q.sa.length;
                    q.sc.forEach((l, r) => exp.push(`${l}|${m.altX + 12}|${y + 11 + 14 * r}`)); y += 14 * q.sc.length;
                    if (q.chip) { y += 4; exp.push(`${q.chip}|${m.altX + 18}|${y + 14}`); y += 20; }
                    y += 4;
                }
                assert.deepEqual(textsOf(card).map(row), exp, `${slug}: the text of the alternative ${k.k.name}`);
                const sy = t + 14, ey = ay + 14, cardRight = left + m.colW, br = itemAt(scene, cardRight, Math.min(sy, ey) - 5, 48, Math.abs(ey - sy) + 10); assert.ok(br, `${slug}: the branch to ${k.k.name}`);
                assert.ok(br.primitives.some(p => p.kind === 'path' && p.d === `M${cardRight},${sy}H${cardRight + 24}V${ey}H${m.altX - 10}`), `${slug}: the path of the branch to ${k.k.name}`);
                ay += k.h + 8;
            });
        });
    }
    if (m.counts.length) {
        const item = itemAt(scene, left, m.countsY, m.wide, m.countsH); assert.ok(item, `${slug}: the counts`);
        let ly = m.countsY + 15 + 6; const exp = [`Counts|32|${m.countsY + 15}`];
        m.countLines.forEach(w => { w.forEach((l, k) => exp.push(`${l}|44|${ly + 11 + 14 * k}`)); ly += 14 * w.length + 2; });
        assert.deepEqual(textsOf(item).map(row), exp, `${slug}: the counts and how they were counted`);
    } else assert.ok(!items(scene).some(i => textsOf(i).some(r => r.text === 'Counts')), `${slug}: no counts without a step`);
    return m;
}
// The lines of a section ('Notes', 'Not drawn') as the scene has them, joined.
const section = (scene, title) => { const item = items(scene).find(i => textsOf(i).some(r => r.text === title && near(r.x, 32) && r.size !== 0)); return item ? textsOf(item).filter(r => r.text !== title).map(r => r.text).join(' ') : ''; };
test('the worked example of the chapter: Reset a password, two prerequisites, three steps, one alternative', () => {
    const m = checkCase('howto-worked');
    assert.equal(m.caption, '2 prerequisites, 3 steps, 1 alternative');
    assert.deepEqual([m.withCheck, m.withRunbook, m.withAlt, m.altSteps], [1, 1, 1, 2]);
    assert.deepEqual(m.steps.map(s => s.order), [1, 2, 3]); assert.deepEqual(m.steps.map(s => s.alts.length), [0, 1, 0]);
    assert.equal(m.colW, 300); assert.equal(m.cardW, 260); assert.equal(m.altW, 240); assert.equal(m.altX, 380);
    assert.deepEqual(m.cards.map(k => k.h), [28, 45, 68]); assert.equal(m.alts[1][0].h, 12 + 15 + 2 + 14 + 4 + (14 + 14 + 4 + 14 + 14), 'the alternative card');
    assert.equal(m.counts[0], 'Steps with a check: 1 of 3');
});
test('a full how-to, one step, no prerequisites, checks and chips, several alternatives, the order of steps', () => {
    for (const slug of ['howto-full', 'howto-one-step', 'howto-no-prerequisites', 'howto-checks', 'howto-alternatives', 'howto-order']) checkCase(slug);
    const f = model('howto-full'); assert.deepEqual([f.withCheck, f.withRunbook, f.withAlt, f.altSteps], [3, 1, 2, 4]);
    const a = model('howto-alternatives'); assert.deepEqual(a.alts.map(as => as.length), [2, 0, 1]); assert.ok(a.rowH[0] > a.cards[0].h, 'the stack of alternatives is taller than its card'); assert.equal(a.withAlt, 2);
    const o = model('howto-order'); assert.deepEqual(o.steps.map(s => [s.order, s.action]), [[2, 'Count the till'], [5, 'Lock the door'], [9, 'Set the alarm']]);
});
test('notes, long names, the empty plan, the note element, the large plan and the night theme', () => {
    for (const slug of ['howto-notes', 'howto-long', 'howto-no-step', 'howto-empty', 'howto-notes-element', 'howto-big', 'howto-dark']) checkCase(slug);
    const g = model('howto-big'); assert.equal(g.n, 12); assert.equal(g.allAlts.length, 5); assert.ok(g.alts.some(as => as.length === 2));
    const l = model('howto-long'); assert.ok(l.colW > 300); assert.ok(l.altW > 240);
    assert.equal(model('howto-no-step').n, 0); assert.equal(model('howto-empty').caption, '0 prerequisites, 0 steps, 0 alternatives');
});
test('what is wrong is drawn or left out as the chapter says', () => {
    for (const slug of ['howto-goal-twice', 'howto-goal-missing', 'howto-goal-empty', 'howto-prerequisite-empty', 'howto-step-order-missing', 'howto-step-order-bad', 'howto-step-order-twice', 'howto-step-action-missing', 'howto-alt-no-step', 'howto-alt-bad-step',
        'howto-alt-points-nowhere', 'howto-alt-incomplete', 'howto-alt-no-steps', 'howto-alt-too-many', 'howto-alt-step-twice', 'howto-kind-container', 'howto-kind-object', 'howto-outside']) checkCase(slug);
    assert.equal(model('howto-goal-twice').goal.text, 'Make tea'); assert.ok(!model('howto-goal-missing').goal); assert.ok(!model('howto-goal-empty').goal);
    assert.deepEqual(model('howto-prerequisite-empty').prereqs, ['A kettle']);
    assert.deepEqual(model('howto-step-order-missing').steps.map(s => s.order), [1]);
    assert.deepEqual(model('howto-step-order-bad').steps.map(s => s.order), [1, 12]);
    assert.deepEqual(model('howto-step-order-twice').steps.map(s => [s.order, s.action]), [[1, 'Boil the water'], [2, 'Warm the pot']]);
    assert.deepEqual(model('howto-step-order-twice').allAlts[0].steps.map(t => t.order), [1, 2]);
    assert.equal(model('howto-alt-no-step').allAlts.length, 0); assert.equal(model('howto-alt-bad-step').allAlts.length, 0);
    assert.deepEqual(model('howto-alt-points-nowhere').allAlts.map(k => k.name), ['No kettle']);
    assert.deepEqual(model('howto-alt-too-many').allAlts[0].steps.map(t => t.order), [1, 2, 3, 4, 5]);
    assert.deepEqual(model('howto-alt-step-twice').allAlts[0].steps.map(t => t.order), [1, 2]);
    assert.equal(model('howto-kind-container').allAlts.length, 0); assert.deepEqual(model('howto-kind-object').steps.map(s => s.order), [1]);
    assert.equal(model('howto-alt-incomplete').allAlts[0].name, ''); assert.equal(model('howto-alt-no-steps').allAlts[0].steps.length, 0);
    // What the lists under the picture say (written from the chapter, section 8).
    const lines = (slug, title) => section(load(slug), title);
    assert.match(lines('howto-goal-twice', 'Not drawn'), /Goal left out \(a goal is already written\): Make coffee/);
    assert.match(lines('howto-goal-empty', 'Not drawn'), /Goal with no text: To be written/);
    assert.match(lines('howto-prerequisite-empty', 'Not drawn'), /Prerequisite with no text/);
    assert.match(lines('howto-step-order-missing', 'Not drawn'), /Step left out \(no order written\): Pour the water; check: It is steaming/);
    for (const [w, why] of [['Zero', '0'], ['Hundred', '100'], ['Words', 'two'], ['Half', '2.5'], ['Leading zero', '01']]) assert.match(lines('howto-step-order-bad', 'Not drawn'), new RegExp(`Step left out \\(order not read: ${why.replace('.', '\\.')}\\): ${w}`));
    assert.match(lines('howto-step-order-twice', 'Not drawn'), /Step left out \(same order as an earlier step: 2\): Pour the water/);
    assert.match(lines('howto-alt-no-step', 'Not drawn'), /Alternative left out \(no step written\): No kettle \(use instead when: You have no kettle\) In the alternative left out: Heat a pan/);
    assert.match(lines('howto-alt-bad-step', 'Not drawn'), /Alternative left out \(step not read: first\): No kettle/);
    assert.match(lines('howto-alt-points-nowhere', 'Not drawn'), /Alternative left out \(points at no step: 7\): No cups/);
    assert.match(lines('howto-alt-too-many', 'Not drawn'), /Step left out \(more than 5 in the alternative No kettle\): Pour it.*Step left out \(more than 5 in the alternative No kettle\): Wipe the hob/);
    assert.match(lines('howto-kind-container', 'Not drawn'), /Container not read \(kind written: branch\): Odd one.*In the container not read: Heat a pan.*Container not read \(no kind written\): Unfinished/);
    assert.match(lines('howto-kind-object', 'Not drawn'), /A task \(kind written: task\).*No kind written: No kind written: Nothing else.*Odd \(kind written: task\)/);
    assert.match(lines('howto-outside', 'Not drawn'), /Inside an alternative, not read as a goal: A goal in the wrong place/);
});
test('notes are listed in the order of the chapter: goal, prerequisites, steps, then each alternative with its steps', () => {
    checkCase('howto-notes');
    assert.equal(section(load('howto-notes'), 'Notes'), 'Goal: For a loaf of about 800 grams An oven that reaches 220 degrees: A fan oven needs 20 degrees less Step 1: Use cold water No oven: The crust is paler No oven, step 1: Keep the lid on');
    assert.equal(section(load('howto-full'), 'Notes'), 'Step 5: Keep the restored copy for a week. No permission: Ask the help desk to run the restore for you.');
});
test('the goal banner and the number circles take their deep fill under a dark theme and the light fill under a light one', () => {
    const fillsOf = slug => new Set(items(load(slug)).flatMap(i => i.primitives.filter(p => (p.kind === 'path' || p.kind === 'ellipse') && p.paint?.fill).map(p => p.paint.fill)));
    const light = fillsOf('howto-full'), dark = fillsOf('howto-dark');
    assert.ok(light.has('#e2e8f0') && light.has('#ffffff') && light.has('#f1f5f9'), 'light fills');
    assert.ok(dark.has('#16233a'), 'dark: the deep fill'); assert.ok(!dark.has('#e2e8f0'), 'dark: no light banner fill is left under the dark theme');
});
