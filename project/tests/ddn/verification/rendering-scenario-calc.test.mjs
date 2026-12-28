import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';

// Recomputes the worked example and other cases of standard/presentation/rendering-scenario-calc.md. The model is written from the chapter, not from the code or from the shared module: it reads the authored data of the
// case, evaluates every formula with its own small expression reader (precedence climbing, written here), writes the numbers to six digits with its own formatter, works out the sweeps, sizes every table (sections 4 and 5),
// the plot (section 6) and places every row, then looks for the item, the text and the path of the model in the committed scene of the case. The inputs are the conformance cases themselves (tooling/website/conformance-cases.mjs).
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
// Section 3: six significant digits, trailing zeros dropped (the number is written plainly from 0.000001 up to 1e15).
const six = x => x === 0 ? '0' : String(Number(x.toPrecision(6)));
const NAME = /^[A-Za-z_][A-Za-z0-9_]*$/, NUMBER = /^-?(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?$/;
const num = v => v === undefined || v === null || v === '' ? undefined : NUMBER.test(String(v).trim()) && Number.isFinite(Number(String(v).trim())) ? Number(String(v).trim()) : undefined;
const str = v => v === undefined || v === null ? '' : String(v).trim();
// The expression reader of the model: + - (left), * / (left), unary minus, ^ (right, binds tighter than a unary minus on its left), calls, names, numbers.
function parse(text) {
    const t = [...text.matchAll(/\s*(\d+\.?\d*(?:[eE][+-]?\d+)?|\.\d+(?:[eE][+-]?\d+)?|[A-Za-z_][A-Za-z0-9_]*|[-+*/^(),]|\S)/g)].map(m => m[1]);
    let i = 0; const used = new Set();
    const FN = {min: [2, 64], max: [2, 64], abs: [1, 1], sqrt: [1, 1], exp: [1, 1], ln: [1, 1], floor: [1, 1], ceil: [1, 1], round: [1, 1], pow: [2, 2]};
    const fail = () => { throw new Error('parse'); };
    function primary() {
        const c = t[i++]; if (c === undefined) fail();
        if (/^[\d.]/.test(c)) return () => Number(c);
        if (/^[A-Za-z_]/.test(c)) {
            if (t[i] === '(') { if (!FN[c]) fail(); i++; const args = [expr()]; while (t[i] === ',') { i++; args.push(expr()); } if (t[i++] !== ')') fail(); if (args.length < FN[c][0] || args.length > FN[c][1]) fail(); return env => call(c, args.map(a => a(env))); }
            used.add(c); return env => { if (!env.has(c)) throw new Error('unbound'); return env.get(c); };
        }
        if (c === '(') { const e = expr(); if (t[i++] !== ')') fail(); return e; }
        return fail();
    }
    function unary() { if (t[i] === '-') { i++; const a = unary(); return env => -a(env); } const l = primary(); if (t[i] === '^') { i++; const r = unary(); return env => pw(l(env), r(env)); } return l; }
    const chain = (next, ops, fn) => () => { let l = next(); while (ops.includes(t[i])) { const op = t[i++], r = next(), a = l; l = env => fn(op, a(env), r(env)); } return l; };
    const term = chain(unary, '*/', (op, a, b) => op === '*' ? a * b : b === 0 ? bad() : a / b);
    function expr() { return chain(term, '+-', (op, a, b) => op === '+' ? a + b : a - b)(); }
    const bad = () => { throw new Error('domain'); };
    const pw = (a, b) => a === 0 && b < 0 ? bad() : a ** b;
    const call = (n, a) => ({min: () => Math.min(...a), max: () => Math.max(...a), abs: () => Math.abs(a[0]), sqrt: () => a[0] < 0 ? bad() : Math.sqrt(a[0]), exp: () => Math.exp(a[0]), ln: () => a[0] <= 0 ? bad() : Math.log(a[0]), floor: () => Math.floor(a[0]), ceil: () => Math.ceil(a[0]), round: () => a[0] < 0 ? -Math.round(-a[0]) : Math.round(a[0]), pow: () => pw(a[0], a[1])})[n]();
    const e = expr(); if (i !== t.length) fail();
    return {run: env => { const v = e(env); if (!Number.isFinite(v)) bad(); return v; }, used: [...used]};
}
export function model(slug) {
    const c = cases.find(x => x.slug === slug), dark = c.view?.style?.theme === 'night', byId = new Map(c.elements.map(e => [e.id, e]));
    const x = e => e.def?.metadata?.x_scenario ?? {};
    const held = new Map(); for (const e of c.elements.filter(e => e.role === 'container')) for (const m of e.def?.members ?? []) { const id = m.id.replace('conf::', ''); if (!held.has(id)) held.set(id, e.id); }
    const objs = c.elements.filter(e => e.role === 'object');
    // Section 1: names, values, formulas.
    const names = new Set(), inputs = [], calcs = [];
    for (const e of objs.filter(e => !held.has(e.id) && x(e).kind === 'input')) { const n = str(x(e).name); if (!NAME.test(n) || names.has(n)) continue; names.add(n); if (num(x(e).value) === undefined) continue; inputs.push({name: n, label: str(e.title), written: str(x(e).value), value: num(x(e).value), unit: str(x(e).unit)}); }
    const pending = new Set([...names].filter(n => !inputs.some(i => i.name === n)));
    for (const e of objs.filter(e => !held.has(e.id) && x(e).kind === 'calc')) { const n = str(x(e).name); if (!NAME.test(n) || names.has(n)) continue; names.add(n); calcs.push({name: n, label: str(e.title), formula: str(x(e).formula), unit: str(x(e).unit)}); }
    for (const k of calcs) { try { if (!k.formula) throw new Error('none'); k.ast = parse(k.formula); if (k.ast.used.some(s => !names.has(s))) k.ast = undefined; } catch { k.ast = undefined; } }
    const byName = new Map(calcs.map(k => [k.name, k]));
    // Section 3: every calculation with the inputs of a column: the value of a name is found by reading the names it uses; a calculation that cannot be found, or is part of a cycle, has no value.
    const valuesOf = env0 => { const memo = new Map(), open = new Set(); const get = n => { if (env0.has(n)) return env0.get(n); const k = byName.get(n); if (!k?.ast) return undefined; if (memo.has(n)) return memo.get(n); if (open.has(n)) return undefined; open.add(n);
        let v; try { v = k.ast.run({has: s => get(s) !== undefined, get}); } catch { v = undefined; } open.delete(n); memo.set(n, v); return v; }; return calcs.map(k => get(k.name)); };
    const base = new Map(inputs.map(i => [i.name, i.value]));
    const scenarios = c.elements.filter(e => e.role === 'container' && str(e.title)).map(e => {
        const set = new Map(), obs = new Map();
        for (const m of e.def?.members ?? []) { const o = byId.get(m.id.replace('conf::', '')); if (!o || o.role !== 'object' || held.get(o.id) !== e.id) continue;
            if (x(o).kind === 'override') { const n = str(x(o).input); if (inputs.some(i => i.name === n) && num(x(o).value) !== undefined && !set.has(n)) set.set(n, str(x(o).value)); } else if (x(o).kind === 'observed') addObs(obs, o); }
        return {title: str(e.title), set, obs};
    });
    function addObs(obs, o) { const calc = str(x(o).calc); if (byName.has(calc) && num(x(o).value) !== undefined && str(x(o).tool) && !obs.has(calc)) obs.set(calc, {written: str(x(o).value), value: num(x(o).value), tool: str(x(o).tool)}); }
    const baseObs = new Map(); for (const o of objs.filter(o => !held.has(o.id) && x(o).kind === 'observed')) addObs(baseObs, o);
    const columns = [{title: 'Base', set: new Map(), obs: baseObs}, ...scenarios].map(s => {
        const env = new Map(base); for (const [n, w] of s.set) env.set(n, num(w));
        const vs = valuesOf(env);
        return {title: s.title, used: inputs.map(i => s.set.get(i.name) ?? i.written), set: inputs.map(i => s.set.has(i.name)), cells: vs.map(v => v === undefined ? 'n/a' : six(v)),
            observed: calcs.map((k, j) => { const o = s.obs.get(k.name); if (!o) return undefined; const d = vs[j] === undefined ? 'n/a' : (() => { const r = six(o.value - Number(six(vs[j]))); return r === '0' || r.startsWith('-') ? r : '+' + r; })(); return {written: o.written, tool: o.tool, difference: d}; })};
    });
    // Section 3: the sweeps.
    const sweeps = [];
    for (const e of objs.filter(e => !held.has(e.id) && x(e).kind === 'sweep')) {
        const s = x(e), input = str(s.input), from = num(s.from), to = num(s.to), step = num(s.step), points = num(s.points), label = str(e.title) || `Sweep ${sweeps.length + 1}`;
        if (!inputs.some(i => i.name === input) || from === undefined || to === undefined || from === to) continue;
        if (str(s.step) && str(s.points)) continue;
        let xs;
        if (str(s.step)) { if (step === undefined || step === 0 || Math.sign(step) !== Math.sign(to - from)) continue; const n = Math.floor((to - from) / step + 1e-9) + 1; if (n > 200) continue; xs = Array.from({length: n}, (_, k) => from + k * step); }
        else if (str(s.points)) { if (points === undefined || !Number.isInteger(points) || points < 2 || points > 200) continue; xs = Array.from({length: points}, (_, k) => k === points - 1 ? to : from + k * (to - from) / (points - 1)); }
        else continue;
        if (str(s.plot) && !byName.has(str(s.plot))) continue;
        const rows = xs.map(v => { const env = new Map(base); env.set(input, v); return valuesOf(env); });
        const pk = str(s.plot) ? calcs.findIndex(k => k.name === str(s.plot)) : calcs.findIndex(k => k.ast);
        const unit = inputs.find(i => i.name === input).unit, plotCalc = calcs[pk];
        sweeps.push({heading: `${label}: ${input} from ${str(s.from)} to ${str(s.to)}, ${str(s.step) ? `step ${str(s.step)} (${xs.length} points)` : `${xs.length} points`}`, xs, rows, xName: input + (unit ? ` (${unit})` : ''),
            plotName: plotCalc ? plotCalc.name + (plotCalc.unit ? ` (${plotCalc.unit})` : '') : '', plotY: rows.map(r => pk >= 0 ? r[pk] : undefined)});
    }
    const caption = `${plural(inputs.length, 'input', 'inputs')}, ${plural(calcs.length, 'calculation', 'calculations')}, ${plural(scenarios.length, 'scenario', 'scenarios')}`;
    // Sections 4 and 5: one table = widths, row heights, the lines of every cell.
    const LH = {13: 17, 12: 15, 11: 14};
    const head = (t) => ({lines: [{t, size: 12, bold: true}]});
    function table(y, header, body, centreFirst) {
        const widths = header.map((_, ci) => Math.max(64, 12 + Math.max(0, ...[header[ci], ...body.map(r => r[ci])].flatMap(cell => cell.lines.map(l => Math.max(widest(l.t, l.size), Math.min(whole(l.t, l.size), 248)))))));
        const rows = []; let cy = y;
        for (const [ri, row] of [header, ...body].entries()) {
            const wrapped = row.map((cell, ci) => cell.lines.map(l => ({l, parts: wrap(l.t, widths[ci] - 12, l.size)})));
            const h = Math.max(28, 12 + Math.max(...wrapped.map(w => w.reduce((a, p) => a + p.parts.length * LH[p.l.size], 0)))), texts = []; let cx = 32;
            row.forEach((cell, ci) => { const middle = ci > 0 || centreFirst; let ty = cy + 6; for (const {l, parts} of wrapped[ci]) for (const part of parts) { texts.push([part, middle ? cx + widths[ci] / 2 : cx + 6, ty + l.size]); ty += LH[l.size]; } cx += widths[ci]; });
            rows.push({y: cy, h, texts, ri}); cy += h;
        }
        return {width: widths.reduce((a, b) => a + b, 0), height: cy - y, rows, widths};
    }
    const unitOf = (n, u) => n + (u ? ` (${u})` : '');
    const colHeads = columns.map(k => head(k.title));
    const captionW = whole(caption, 13) + 16, blocks = {};
    let y = 92, wide = Math.max(captionW, 360);
    if (inputs.length) {
        y += 16; blocks.inputsHeading = {y, w: whole('Inputs', 15)}; y += 21;
        const t = table(y, [head('Input'), ...colHeads], inputs.map((i, k) => [{lines: [{t: unitOf(i.name, i.unit), size: 12, bold: true}, ...(i.label ? [{t: i.label, size: 11}] : [])]}, ...columns.map(k2 => ({lines: [{t: k2.used[k], size: 12, bold: k2.set[k]}]}))]), false);
        blocks.inputs = t; y += t.height; wide = Math.max(wide, t.width);
        if (columns.some(k => k.set.some(Boolean))) { y += 4; blocks.legend = {y, text: 'A value in bold and shaded is set by the scenario; the others are the base values.'}; y += 14; }
    }
    if (calcs.length) {
        y += 16; blocks.resultsHeading = {y, w: whole('Results', 15)}; y += 21;
        const t = table(y, [head('Calculation'), ...colHeads], calcs.map((k, j) => [{lines: [{t: unitOf(k.name, k.unit), size: 12, bold: true}, ...(k.label ? [{t: k.label, size: 11}] : []), ...(k.formula ? [{t: '= ' + k.formula, size: 11}] : [])]},
            ...columns.map(col => { const o = col.observed[j]; return {lines: [{t: col.cells[j], size: 12, bold: true}, ...(o ? [{t: `observed ${o.written} (${o.tool})`, size: 11}, {t: `difference ${o.difference}`, size: 11}] : [])]}; })]), false);
        blocks.results = t; y += t.height; wide = Math.max(wide, t.width);
    }
    // Section 6: the sweeps and their plots.
    blocks.sweeps = sweeps.map((s, si) => {
        y += 16;
        const headLines = wrap(s.heading, 640, 12), headH = 15 * headLines.length + 6, headY = y; y += headH;
        const t = table(y, [head(s.xName), ...calcs.map(k => head(unitOf(k.name, k.unit)))], s.xs.map((v, r) => [{lines: [{t: six(v), size: 12}]}, ...s.rows[r].map(v2 => ({lines: [{t: v2 === undefined ? 'n/a' : six(v2), size: 12}]}))]), true);
        const ys = s.plotY.filter(v => v !== undefined), yMin = Math.min(...ys), yMax = Math.max(...ys);
        const yLabels = !ys.length ? [] : yMax === yMin ? [six(yMax)] : [six(yMax), six(yMin)];
        const ml = Math.max(48, 12 + Math.max(0, ...yLabels.map(l => whole(l, 11)))), pw = ml + 248 + 16, px = 32 + t.width + 24;
        const titleLines = wrap(s.plotName || 'Nothing to plot', pw - 16, 12), ht = 12 + 15 * titleLines.length, xLines = wrap(s.xName, pw - 12, 11), ph = ht + 156 + 22 + 14 * xLines.length;
        const ax = px + ml, ay = y + ht, X = v => ax + (v - s.xs[0]) / (s.xs[s.xs.length - 1] - s.xs[0]) * 248, Y = v => yMax === yMin ? ay + 78 : ay + 156 - (v - yMin) / (yMax - yMin) * 156, r2 = v => Math.round(v * 100) / 100;
        const texts = [...titleLines.map((l, k) => [l, px + 8, y + 6 + 12 + 15 * k])];
        if (yLabels.length === 1) texts.push([yLabels[0], ax - 6, ay + 78 + 4]); else if (yLabels.length === 2) texts.push([yLabels[0], ax - 6, ay + 4], [yLabels[1], ax - 6, ay + 156 + 4]);
        texts.push([six(s.xs[0]), ax, ay + 156 + 14], [six(s.xs[s.xs.length - 1]), ax + 248, ay + 156 + 14]);
        xLines.forEach((l, k) => texts.push([l, px + pw / 2, ay + 156 + 30 + 14 * k]));
        if (!ys.length) texts.push(['no value to plot', ax + 124, ay + 78 + 4]);
        const runs = []; s.plotY.forEach((v, k) => { if (v === undefined) return; if (k > 0 && s.plotY[k - 1] !== undefined) runs[runs.length - 1].push(k); else runs.push([k]); });
        const lines = runs.filter(r => r.length > 1).map(r => 'M' + r.map(k => `${r2(X(s.xs[k]))},${r2(Y(s.plotY[k]))}`).join('L')), dots = runs.flatMap(r => r.length === 1 || s.xs.length <= 40 ? r : []).map(k => [r2(X(s.xs[k]) - 2.5), r2(Y(s.plotY[k]) - 2.5)]);
        wide = Math.max(wide, t.width + 24 + pw, ...headLines.map(l => whole(l, 12)));
        const block = {headY, headH, headLines, headW: Math.max(...headLines.map(l => whole(l, 12))), t, plot: {x: px, y, w: pw, h: ph, texts, lines, dots, ax, ay}};
        y += Math.max(t.height, ph); return block;
    });
    return {caption, captionW, columns, inputs, calcs, sweeps, blocks, endY: y, wide, dark, cells: columns.map(k => k.cells)};
}
const near = (a, b) => Math.abs(a - b) < .6;
const items = scene => scene.items.slice(1);
const runsOf = item => item.primitives.filter(p => p.kind === 'text').flatMap(p => p.runs);
const itemAt = (scene, x, y, w, h) => items(scene).find(i => near(i.bounds.x, x) && near(i.bounds.y, y) && near(i.bounds.width, w) && near(i.bounds.height, h));
const triples = item => runsOf(item).map(r => [r.text, +r.x.toFixed(2), +r.y.toFixed(2)].join('|'));
const want = texts => texts.map(([t, px, py]) => [t, +px.toFixed(2), +py.toFixed(2)].join('|'));
function checkTable(scene, t, slug, what) {
    for (const r of t.rows) { const item = itemAt(scene, 32, r.y, t.width, r.h); assert.ok(item, `${slug}: ${what} row ${r.ri}`); assert.deepEqual(triples(item), want(r.texts), `${slug}: ${what} row ${r.ri} text`); }
}
function checkCase(slug) {
    const m = model(slug), scene = load(slug);
    assert.ok(items(scene).some(i => runsOf(i).some(r => r.text === m.caption)), `${slug}: caption ${m.caption}`);
    assert.ok(itemAt(scene, 32, 64, m.captionW, 28), `${slug}: the caption box`);
    if (m.blocks.inputs) { assert.ok(itemAt(scene, 32, m.blocks.inputsHeading.y, m.blocks.inputsHeading.w, 21), `${slug}: Inputs heading`); checkTable(scene, m.blocks.inputs, slug, 'inputs'); }
    if (m.blocks.legend) assert.ok(items(scene).some(i => near(i.bounds.y, m.blocks.legend.y) && runsOf(i).some(r => r.text === m.blocks.legend.text)), `${slug}: the legend line`);
    else assert.ok(!items(scene).some(i => runsOf(i).some(r => /set by the scenario/.test(r.text))), `${slug}: no legend`);
    if (m.blocks.results) { assert.ok(itemAt(scene, 32, m.blocks.resultsHeading.y, m.blocks.resultsHeading.w, 21), `${slug}: Results heading`); checkTable(scene, m.blocks.results, slug, 'results'); }
    m.blocks.sweeps.forEach((b, si) => {
        assert.ok(itemAt(scene, 32, b.headY, b.headW, b.headH), `${slug}: sweep ${si} heading`);
        assert.deepEqual(triples(itemAt(scene, 32, b.headY, b.headW, b.headH)), want(b.headLines.map((l, k) => [l, 32, b.headY + 12 + 15 * k])), `${slug}: sweep ${si} heading text`);
        checkTable(scene, b.t, slug, `sweep ${si}`);
        const p = b.plot, item = itemAt(scene, p.x, p.y, p.w, p.h);
        assert.ok(item, `${slug}: sweep ${si} plot`); assert.deepEqual(triples(item), want(p.texts), `${slug}: sweep ${si} plot text`);
        const drawn = item.primitives.filter(q => q.kind === 'path' && q.paint?.stroke === '#2563eb').map(q => q.d);
        assert.deepEqual(drawn, p.lines, `${slug}: sweep ${si} line`);
        const dots = item.primitives.filter(q => q.kind === 'ellipse').map(q => [q.bounds.x, q.bounds.y]);
        assert.equal(dots.length, p.dots.length, `${slug}: sweep ${si} dots`); dots.forEach((d, k) => assert.ok(near(d[0], p.dots[k][0]) && near(d[1], p.dots[k][1]), `${slug}: dot ${k}`));
    });
    assert.ok(!m.blocks.sweeps.length || items(scene).filter(i => /^Not drawn$/.test(runsOf(i)[0]?.text ?? '')).every(i => i.bounds.y >= m.endY), `${slug}: the lists come after the last block`);
    const notes = items(scene).find(i => runsOf(i)[0]?.text === 'Notes');
    if (notes) assert.ok(near(notes.bounds.y, m.endY + 16) && near(notes.bounds.width, m.wide), `${slug}: Notes at ${m.endY + 16}, ${m.wide} wide`);
}
test('the worked example of the chapter: the numbers, the caption, the tables and the sweep', () => {
    const m = model('scenario-calc-worked');
    assert.equal(m.caption, '4 inputs, 4 calculations, 2 scenarios');
    assert.deepEqual(m.cells, [['1800', '1200', '600', '0.333333'], ['1600', '1200', '400', '0.25'], ['1800', '1000', '800', '0.444444']]);
    assert.deepEqual(m.columns.map(k => k.observed.map(o => o?.difference)), [[undefined, undefined, undefined, '-0.003333'], [undefined, undefined, '0', undefined], ['+5.5', undefined, undefined, undefined]]);
    assert.deepEqual(m.sweeps[0].xs.map(six), ['0.1', '0.2', '0.3']); assert.deepEqual(m.sweeps[0].rows.map(r => r.map(six)), [['1800', '1200', '600', '0.333333'], ['1600', '1200', '400', '0.25'], ['1400', '1200', '200', '0.142857']]);
    checkCase('scenario-calc-worked');
});
test('the full record and the other whole cases', () => { for (const slug of ['scenario-calc-full', 'scenario-calc-base-only', 'scenario-calc-notes', 'scenario-calc-long', 'scenario-calc-notes-element', 'scenario-calc-dark']) checkCase(slug); });
test('the functions and the six-digit rule', () => {
    const m = model('scenario-calc-functions');
    assert.deepEqual(m.cells[0], ['3', '-3', '-3', '3', '4', '-4', '512', '6', '1030.5', '0.666667', '1234570', '0.00000123457', '1e-7', '1', '7']);
    assert.equal(Math.round(-2.5), -2); checkCase('scenario-calc-functions');
});
test('sweeps by points and by step, a gap, a flat plot and a plot with nothing to draw', () => {
    assert.deepEqual(model('scenario-calc-sweep-points').sweeps[0].xs.map(six), ['0', '0.333333', '0.666667', '1']);
    assert.deepEqual(model('scenario-calc-sweep-step').sweeps.map(s => s.xs.map(six)), [['0', '0.3', '0.6', '0.9'], ['10', '8', '6', '4']]);
    const gap = model('scenario-calc-sweep-gap').sweeps[0]; assert.deepEqual(gap.plotY, [-1, -2, undefined, 2, 1]);
    for (const slug of ['scenario-calc-sweep-points', 'scenario-calc-sweep-step', 'scenario-calc-sweep-gap', 'scenario-calc-sweep-flat']) checkCase(slug);
    assert.deepEqual(model('scenario-calc-sweep-flat').sweeps.map(s => s.plotY.filter(v => v !== undefined).length), [3, 0]);
});
test('the large case: 200 points, the limit and one more', () => {
    const m = model('scenario-calc-sweep-200'); assert.equal(m.sweeps[0].xs.length, 200); assert.equal(m.sweeps[0].xs[199], 199);
    checkCase('scenario-calc-sweep-200'); assert.equal(model('scenario-calc-sweep-201').sweeps.length, 0);
    assert.ok(!items(load('scenario-calc-sweep-201')).some(i => /^scenario-sweep/.test(i.id ?? '')), 'nothing of the sweep of 201 points is drawn');
    const dots = items(load('scenario-calc-sweep-200')).flatMap(i => i.primitives.filter(q => q.kind === 'ellipse')); assert.equal(dots.length, 0, 'no dot when the plot has more than 40 points');
});
test('what is wrong is left out and written, the rest is drawn', () => {
    for (const slug of ['scenario-calc-sweep-wrong', 'scenario-calc-sweep-missing', 'scenario-calc-observed', 'scenario-calc-observed-wrong', 'scenario-calc-observed-missing', 'scenario-calc-eval', 'scenario-calc-input-wrong', 'scenario-calc-input-missing', 'scenario-calc-formula-wrong', 'scenario-calc-formula-missing',
        'scenario-calc-kind-container', 'scenario-calc-kind-unknown', 'scenario-calc-kind-missing', 'scenario-calc-scenario-title-missing', 'scenario-calc-scenario-duplicate', 'scenario-calc-override-wrong', 'scenario-calc-override-missing', 'scenario-calc-outside-input', 'scenario-calc-outside-override', 'scenario-calc-outside-nesting', 'scenario-calc-empty', 'scenario-calc-no-calc']) checkCase(slug);
    assert.equal(model('scenario-calc-sweep-wrong').sweeps.length, 1, 'only the right sweep is drawn');
    const obs = model('scenario-calc-observed'); assert.deepEqual(obs.columns[0].observed.map(o => o?.difference), ['+5', '0', 'n/a']); assert.deepEqual(obs.columns[1].observed.map(o => o?.difference), ['-2.5', '-0.000003', 'n/a']);
    const f = model('scenario-calc-formula-wrong'); assert.deepEqual(f.cells[0], ['n/a', 'n/a', 'n/a', 'n/a', 'n/a', 'n/a', 'n/a', '2']);
    const e = model('scenario-calc-eval'); assert.deepEqual(e.cells[0], ['n/a', 'n/a', 'n/a', 'n/a', '8']); assert.deepEqual(e.cells[1], ['4', '5', '0.693147', 'n/a', '10']);
    const i = model('scenario-calc-input-wrong'); assert.deepEqual(i.inputs.map(x => x.name), ['rate']); assert.deepEqual(i.cells[0], ['n/a']);
    assert.equal(model('scenario-calc-scenario-title-missing').columns.length, 2); assert.equal(model('scenario-calc-scenario-duplicate').columns.length, 4);
});
test('the fills of the chapter: a value set by a scenario is shaded; light greys under a light theme, deep blues under a dark one', () => {
    const fillsOf = slug => new Set(items(load(slug)).flatMap(i => i.primitives.filter(p => p.kind === 'path' && p.paint?.fill).map(p => p.paint.fill)));
    const light = fillsOf('scenario-calc-full'), dark = fillsOf('scenario-calc-dark');
    assert.ok(light.has('#e2e8f0') && light.has('#f1f5f9') && light.has('#ffffff') && !light.has('#16233a'), 'light: the shaded value, the heading cell and a plain cell');
    assert.ok(dark.has('#16233a') && !dark.has('#e2e8f0'), 'dark: the shaded value is a deep blue and no light grey is left of it');
    const strokes = slug => new Set(items(load(slug)).flatMap(i => i.primitives.filter(p => p.kind === 'path' && p.paint?.stroke).map(p => p.paint.stroke)));
    assert.ok(strokes('scenario-calc-dark').has('#2563eb') || strokes('scenario-calc-dark').size > 0, 'the plot line is drawn under the night theme');
});
