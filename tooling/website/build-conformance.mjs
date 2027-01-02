/** Write the rendering conformance set: node tooling/website/build-conformance.mjs [--check] [--measure] [--compiled <dir>].
 *  For each case in conformance-cases.mjs: the SBN text (standard/conformance/sbn/), the scene the reference code draws from it
 *  (standard/conformance/scenes/), and the case list (cases.json, index.md). Text widths come from widths.json, the width of every
 *  string the cases ask to measure, in Inter, measured by the browser the reference viewer uses. --measure measures them again
 *  (needs the browser tooling) and rewrites widths.json; --check writes nothing and fails if any file is out of date.
 *  Every case is opened and drawn by itself, so the cases are shared among SBN_PARTS threads (default: up to 4). The output does not depend on how many. */
import { readFileSync, writeFileSync, mkdirSync, existsSync, readdirSync, rmSync, mkdtempSync } from 'node:fs';
import { availableParallelism, tmpdir } from 'node:os';
import { isMainThread, parentPort, Worker } from 'node:worker_threads';
import { dirname, resolve, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';
import { createHash } from 'node:crypto';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const option = process.argv.indexOf('--compiled');
const compiled = option >= 0 ? resolve(process.argv[option + 1]) : resolve(root, '.work/builds/sbn/sbn/packages');
const check = process.argv.includes('--check'), measureAgain = process.argv.includes('--measure');
const out = join(root, 'standard/conformance');
const { default: cases } = await import(pathToFileURL(join(root, 'tooling/website/conformance-cases.mjs')));
const L = name => import(pathToFileURL(join(compiled, name, 'src/index.js')));
const { createRuntime, createCompleteRuntimeOptions } = await L('runtime');
const { createCompletePresentationPack } = await L('presentation');
const { getProfile } = await L('profiles');
const lang = await L('language');

// ---- SBN text ------------------------------------------------------------------------------------------------
const quote = value => JSON.stringify(value);
const scalar = value => typeof value === 'string' ? quote(value) : String(value);
const pad = n => '    '.repeat(n);
function emitValue(key, value, indent, lines) {
    if (value === undefined) return;
    if (Array.isArray(value)) { lines.push(pad(indent) + key); for (const item of value) emitValue('item', item, indent + 1, lines); }
    else if (value !== null && typeof value === 'object') { lines.push(pad(indent) + key); for (const [k, v] of Object.entries(value)) emitValue(k, v, indent + 1, lines); }
    else lines.push(pad(indent) + key + ' ' + scalar(value));
}
const emitObject = (object, indent, lines) => { for (const [k, v] of Object.entries(object)) emitValue(k, v, indent, lines); };
const NS = 'conf::';
function sbnText(c, index) {
    const view = c.slug, viewId = 'view';
    const lines = ['version sbnd_v1.00', ''];
    for (const e of c.elements ?? []) {
        const eid = e.plain ? e.id : NS + e.id; // a plain id has no namespace: a geography is named by its id, and the namespace delimiter is the delimiter of a file name
        lines.push(`element ${quote(eid)} as ${quote(e.role)}`, '    with', `        id ${quote(eid)}`);
        if (e.title !== undefined) lines.push(`        title ${quote(e.title)}`);
        emitObject(e.def ?? {}, 2, lines); lines.push('');
    }
    for (const r of c.relations ?? []) {
        lines.push(`relation ${quote(NS + r.id)} as ${quote(r.role)}`, '    with', `        id ${quote(NS + r.id)}`);
        if (r.title) lines.push(`        title ${quote(r.title)}`);
        lines.push('        endpoints');
        for (const end of [r.from, r.to]) lines.push('            item', '                definition', `                    id ${quote(NS + end)}`);
        emitObject(r.def ?? {}, 2, lines); lines.push('');
    }
    lines.push(`view ${quote(viewId)} as ${quote(c.profile ?? 'sbn@1')}`, '    with', `        id ${quote(viewId)}`, `        title ${quote(c.title)}`, '        selection', '            include');
    for (const id of [...(c.elements ?? []).filter(e => !e.hidden).map(e => e.id), ...(c.relations ?? []).map(r => r.id)]) lines.push('                item', `                    id ${quote(NS + id)}`);
    emitObject({ layout: c.layout, ...(c.view ?? {}), regions: c.regions?.map(r => ({ ...r, members: r.members.map(m => ({ id: NS + m })) })) }, 2, lines);
    lines.push('        background', '            color "#ffffff"');
    for (const x of [...(c.elements ?? []), ...(c.relations ?? [])]) if (x.app) { lines.push('', `    use ${quote(NS + x.id)} named ${quote('appearance:' + x.id)}`, '        with', `            id ${quote('appearance:' + x.id)}`); emitObject(x.app, 3, lines); }
    // A second view that a panel of the first can embed (composed panels).
    if (c.child) { lines.push('', `view "child" as ${quote(c.child.profile)}`, '    with', '        id "child"', `        title ${quote(c.child.title ?? 'Child')}`, '        selection', '            include empty list'); emitObject({ projection: c.child.projection }, 2, lines); lines.push('        background', '            color "#ffffff"'); }
    return lines.join('\n') + '\n';
}

// ---- drawing -------------------------------------------------------------------------------------------------
const widthKey = r => `${r.fontKey}|${r.constraints?.size ?? ''}|${r.constraints?.weight ?? 400}|${r.text}`;
const options = createCompleteRuntimeOptions(), pack = createCompletePresentationPack();
async function open(text) {
    const files = [{ id: 'main.sbnd', text, revision: '1', encoding: 'utf-8', writable: true }];
    const runtime = createRuntime(options);
    const opened = await runtime.open({ entry: 'main.sbnd', files });
    if (!opened.snapshot) throw new Error('invalid SBN: ' + JSON.stringify(opened.diagnostics ?? opened).slice(0, 700) + '\n' + text);
    const decoded = lang.decodeSources({ entry: 'main.sbnd', files });
    const view = decoded.normalized.files[0].document.views.find(v => v.name === "view"); if (!view) throw new Error("no view in:\n" + text + JSON.stringify(decoded.diagnostics ?? decoded.errors ?? Object.keys(decoded)).slice(0, 600));
    const snapshot = runtime.snapshot(); if (!snapshot) throw new Error("no snapshot for " + text);
    const profile = view?.profile ?? 'sbn@1';
    const definition = pack.registrations.projections.find(p => p.id === getProfile(profile).projection);
    return { runtime, snapshot, definition, view };
}
const context = { checkpoint: async () => {} };
async function requests(c, text) {
    const { runtime, snapshot, definition, view } = await open(text);
    const input = { snapshot, scope: { kind: 'view', target: { file: 'main.sbnd', id: view.id } }, resolvedProperties: {}, fontGeneration: 'f', styleGeneration: 's' };
    const list = await definition.measure(input, context);
    runtime.destroy();
    return list;
}
const round = v => Math.round(v * 1000) / 1000;
const roundDeep = value => JSON.parse(JSON.stringify(value, (k, v) => typeof v === 'number' ? round(v) : v));
const roundPath = d => d.replace(/-?\d+\.\d+/g, n => String(round(Number(n))));
async function scene(c, text, widths) {
    const { runtime, snapshot, definition, view } = await open(text);
    const input = { snapshot, scope: { kind: 'view', target: { file: 'main.sbnd', id: view.id } }, resolvedProperties: {}, fontGeneration: 'f', styleGeneration: 's' };
    const list = await definition.measure(input, context), measurements = {};
    for (const r of list) { const w = widths.get(widthKey(r)); if (w === undefined) throw new Error(`no width for ${JSON.stringify(widthKey(r))} (case ${c.slug}); run with --measure`); measurements[r.id] = { width: w }; }
    const missing = new Map();
    const result = await definition.project(input, { revision: snapshot.revision, versions: snapshot.versions, fingerprint: snapshot.semanticFingerprint, fontGeneration: 'f', coverage: snapshot.coverage, measurements, onMissing: r => { const w = widths.get(widthKey(r)); if (w !== undefined) return w; missing.set(widthKey(r), r); } }, context);
    runtime.destroy();
    return { missing, items: result.upsert.map(item => roundDeep({ target: item.target?.id ?? null, layer: item.layer, bounds: item.bounds, transform: item.transform, ...(item.clip ? { clip: item.clip } : {}), primitives: item.primitives.map(p => p.d ? { ...p, d: roundPath(p.d) } : p) })) };
}

// ---- widths --------------------------------------------------------------------------------------------------
const texts = cases.map(sbnText);
if (process.argv.includes('--validate')) {
    let bad = 0;
    for (let i = 0; i < cases.length; i++) try { (await open(texts[i])).runtime.destroy(); } catch (error) { bad++; console.log(`${i + 1} ${cases[i].slug}: ${String(error.message).split('\n')[0].slice(0, 400)}`); }
    console.log(bad ? `${bad} invalid` : 'all valid'); process.exit(bad ? 1 : 0);
}
const widthsFile = join(out, 'widths.json');
async function measureInBrowser(list) {
    process.env.PLAYWRIGHT_BROWSERS_PATH ??= join(root, '.work/browsers');
    const require = createRequire(join(root, '.work/tools/browser/node_modules/'));
    const { chromium } = require('playwright');
    const font = join(root, 'project/sbn/assets/fonts');
    const manifest = JSON.parse(readFileSync(join(font, 'manifest.json'), 'utf8'));
    const files = Object.fromEntries(manifest.families.map(f => [f.family, f.files.filter(x => x.style === 'normal').map(x => join(font, x.path))]));
    const flags = ['--font-render-hinting=none'], browser = await chromium.launch({ args: flags });
    const page = await browser.newPage();
    const faces = { Inter: ['sans'], 'Source Serif 4': ['serif'], 'JetBrains Mono': ['mono', 'monospace'], Caveat: ['handwriting'] };
    const css = Object.entries(files).map(([family, paths]) => `@font-face{font-family:'${family}';src:url('file://${paths[0]}');font-weight:100 900}`).join('');
    const dir = mkdtempSync(join(tmpdir(), 'sbn-conformance-')), html = join(dir, 'measure.html');
    writeFileSync(html, `<!doctype html><meta charset="utf-8"><style>${css}</style><body></body>`);
    await page.goto('file://' + html);
    const family = { sans: 'Inter, system-ui, sans-serif', serif: "'Source Serif 4', serif", mono: "'JetBrains Mono', monospace", monospace: "'JetBrains Mono', monospace", handwriting: 'Caveat, cursive' };
    const result = await page.evaluate(async ({ list, family }) => {
        const canvas = document.createElement('canvas'), ctx = canvas.getContext('2d'), out = [];
        for (const key of new Set(list.map(r => r.fontKey))) for (const w of [400, 600, 700]) await document.fonts.load(`${w} 16px ${family[key] ?? family.sans}`, 'a');
        for (const r of list) { ctx.font = `${r.weight} ${r.size}px ${family[r.fontKey] ?? family.sans}`; out.push(ctx.measureText(r.text).width); }
        return out;
    }, { list, family });
    const version = browser.version();
    await browser.close(); rmSync(dir, { recursive: true, force: true });
    return { version, flags, widths: result };
}
// A thread answers two questions about the cases it is given: which strings they measure, and what they draw with the widths known.
if (!isMainThread) {
    parentPort.on('message', async ({ task, indices, lookup }) => {
        const answer = [];
        for (const i of indices) answer.push([i, task === 'requests' ? await requests(cases[i], texts[i]) : await scene(cases[i], texts[i], lookup)]);
        parentPort.postMessage(answer);
    });
    await new Promise(() => { }); // until the main thread ends it
}
const parts = Math.max(1, Number(process.env.SBN_PARTS) || Math.min(4, Math.floor(availableParallelism() / 3)));
const workers = Array.from({ length: parts }, () => new Worker(fileURLToPath(import.meta.url), { argv: process.argv.slice(2) }));
/** The answers for these cases, in case order, whichever thread finished first. */
async function share(task, indices, lookup) {
    const answers = await Promise.all(workers.map((worker, part) => new Promise((done, fail) => {
        worker.once('message', answer => { worker.off('error', fail); done(answer); }); worker.once('error', fail);
        worker.postMessage({ task, indices: indices.filter((_, n) => n % parts === part), lookup });
    })));
    const all = answers.flat().sort((a, b) => a[0] - b[0]);
    if (all.length !== indices.length) throw new Error(`${all.length} of ${indices.length} cases were answered`);
    return all;
}
let widths;
const needed = new Map();
for (const [, list] of await share('requests', cases.map((_, i) => i))) for (const r of list) needed.set(widthKey(r), { fontKey: r.fontKey, size: r.constraints?.size ?? 16, weight: r.constraints?.weight ?? 400, text: r.text });
const scenes = new Map();
/** Draw every case with the widths known; returns the strings the drawing measured that have no width (a wrap probe that the real widths made necessary). */
const incomplete = new Set(cases.map((_, i) => i));
async function renderAll(lookup) {
    const missing = new Map();
    for (const [i, r] of await share('draw', [...incomplete], lookup)) { scenes.set(i, r.items); if (r.missing.size) { for (const [k, v] of r.missing) missing.set(k, v); } else incomplete.delete(i); }
    return missing;
}
function widthKey2(r) { return `${r.fontKey}|${r.size}|${r.weight}|${r.text}`; }
let lookup;
if (measureAgain) {
    // The strings of the first pass are measured, the cases are drawn with them, and the strings that this drawing measures in turn (every wrap probe of the real widths) are measured too, until there are none.
    for (let pass = 0; ; pass++) {
        const list = [...needed.values()].sort((a, b) => widthKey2(a).localeCompare(widthKey2(b)));
        const { version, flags, widths: measured } = await measureInBrowser(list);
        const rows = list.map((r, i) => ({ ...r, width: round(measured[i]) }));
        mkdirSync(out, { recursive: true });
    writeFileSync(widthsFile, JSON.stringify({ format: 'sbn-conformance-widths-1', note: 'The width in logical pixels of every string the cases measure, from canvas measureText in the browser named below, with the fonts of project/sbn/assets/fonts (automatic optical size). Hinting is off: with it on, Chromium rounds widths to whole pixels, which is not the sum of the font advances the specification states.', browser: version, browserFlags: flags, fontManifestSha256: createHash('sha256').update(readFileSync(join(root, 'project/sbn/assets/fonts/manifest.json'))).digest('hex'), widths: rows }, null, 1) + '\n');
        widths = new Map(rows.map(r => [widthKey2(r), r.width]));
        lookup = new Map([...needed].map(([k, v]) => [k, widths.get(widthKey2(v))]));
        const missing = await renderAll(lookup);
        if (!missing.size) break;
        if (pass > 8) throw new Error('the measured widths do not settle after nine passes');
        for (const [k, r] of missing) needed.set(k, { fontKey: r.fontKey, size: r.constraints?.size ?? 16, weight: r.constraints?.weight ?? 400, text: r.text });
    }
} else {
    if (!existsSync(widthsFile)) { console.error('widths.json is missing; run with --measure'); process.exit(1); }
    widths = new Map(JSON.parse(readFileSync(widthsFile, 'utf8')).widths.map(r => [widthKey2(r), r.width]));
    lookup = new Map([...needed].map(([k, v]) => [k, widths.get(widthKey2(v))]));
    for (const [k, v] of widths) if (!lookup.has(k)) lookup.set(k, v);
    const missing = await renderAll(lookup);
    if (missing.size) { console.error(`no width for ${JSON.stringify([...missing.keys()][0])} (and ${missing.size - 1} more); run with --measure`); process.exit(1); }
}

await Promise.all(workers.map(worker => worker.terminate()));

// ---- write ---------------------------------------------------------------------------------------------------
const files = new Map();
const number = i => String(i + 1).padStart(3, '0');
const index = [];
for (let i = 0; i < cases.length; i++) {
    const c = cases[i], name = `${number(i)}-${c.slug}`;
    const items = scenes.get(i);
    files.set(`sbn/${name}.sbnd`, texts[i]);
    files.set(`scenes/${name}.scene.json`, JSON.stringify({ case: name, title: c.title, rules: c.rules, items }, null, 1) + '\n');
    index.push({ name, title: c.title, rules: c.rules, items: items.length });
}
files.set('cases.json', JSON.stringify({ format: 'sbn-conformance-cases-1', count: index.length, cases: index }, null, 1) + '\n');
files.set('index.md', `# Conformance cases\n\nGenerated by \`tooling/website/build-conformance.mjs\`; do not edit.\n\n| Case | What it shows | Rules | Items |\n| --- | --- | --- | --- |\n${index.map(c => `| \`${c.name}\` | ${c.title} | ${c.rules.join('; ')} | ${c.items} |`).join('\n')}\n`);
let stale = [];
for (const [rel, content] of files) {
    const path = join(out, rel);
    if (check) { if (!existsSync(path) || readFileSync(path, 'utf8') !== content) stale.push(rel); }
    else { mkdirSync(dirname(path), { recursive: true }); writeFileSync(path, content); }
}
if (check) {
    for (const dir of ['sbn', 'scenes']) if (existsSync(join(out, dir))) for (const f of readdirSync(join(out, dir))) if (!files.has(`${dir}/${f}`)) stale.push(`${dir}/${f} (not a case)`);
    if (stale.length) { console.error('Out of date: ' + stale.slice(0, 10).join(', ') + (stale.length > 10 ? ` and ${stale.length - 10} more` : '') + '. Run: node tooling/website/build-conformance.mjs'); process.exit(1); }
    console.log(`conformance set is current (${index.length} cases)`);
} else {
    for (const dir of ['sbn', 'scenes']) if (existsSync(join(out, dir))) for (const f of readdirSync(join(out, dir))) if (!files.has(`${dir}/${f}`)) rmSync(join(out, dir, f));
    console.log(`wrote ${index.length} cases`);
}
